import { PrismaClient } from '@prisma/client';

export interface PredictionInput {
  entityType: 'project' | 'employee' | 'task' | 'budget';
  entityId: string;
  predictionType: 'duration' | 'cost' | 'risk' | 'utilization' | 'completion';
  features?: Record<string, any>;
}

export interface PredictionResult {
  prediction: any;
  confidence: number;
  explanation: string;
  factors: Array<{
    feature: string;
    impact: number;
    contribution: number;
  }>;
  recommendations: string[];
}

export interface ModelTrainingData {
  features: string[];
  target: string;
  data: Array<Record<string, any>>;
  algorithm: 'linear_regression' | 'random_forest' | 'neural_network' | 'time_series';
}

export interface ModelPerformance {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  mse?: number;
  mae?: number;
}

export class PredictiveAnalyticsService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Make a prediction using trained models
   */
  async predict(input: PredictionInput): Promise<PredictionResult> {
    const { entityType, entityId, predictionType } = input;

    // Find relevant trained model
    const model = await this.prisma.predictiveModel.findFirst({
      where: {
        companyId: await this.getCompanyId(entityType, entityId),
        type: this.getModelType(predictionType),
        isActive: true,
      },
      orderBy: { accuracy: 'desc' },
    });

    if (!model) {
      throw new Error(`No trained model found for ${predictionType} predictions`);
    }

    // Gather features for prediction
    const features = await this.gatherFeatures(entityType, entityId, model.features);

    // Make prediction using the trained model
    const prediction = await this.executePrediction(model, features);

    // Update model usage
    await this.prisma.predictiveModel.update({
      where: { id: model.id },
      data: { lastUsedAt: new Date() },
    });

    // Store prediction
    await this.prisma.prediction.create({
      data: {
        modelId: model.id,
        input: features,
        output: prediction as any,
        confidence: prediction.confidence,
        entityType,
        entityId,
        predictionType,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    return prediction;
  }

  /**
   * Train a predictive model
   */
  async trainModel(
    companyId: string,
    modelType: string,
    trainingData: ModelTrainingData
  ): Promise<ModelPerformance> {
    try {
      // Prepare training data
      const processedData = await this.processTrainingData(companyId, trainingData);

      // Train the model (simplified - in reality would use ML libraries)
      const performance = await this.trainModelAlgorithm(trainingData.algorithm, processedData);

      // Store the trained model
      await this.prisma.predictiveModel.create({
        data: {
          companyId,
          name: `${modelType} Model v${Date.now()}`,
          type: modelType,
          model: { algorithm: trainingData.algorithm, weights: {} }, // Simplified
          accuracy: performance.accuracy,
          features: trainingData.features,
          target: trainingData.target,
          trainingData: {
            dataPoints: processedData.length,
            trainedAt: new Date(),
          },
        },
      });

      return performance;
    } catch (error) {
      console.error('Model training failed:', error);
      throw new Error('Failed to train predictive model');
    }
  }

  /**
   * Get project duration prediction
   */
  async predictProjectDuration(projectId: string): Promise<PredictionResult> {
    return this.predict({
      entityType: 'project',
      entityId: projectId,
      predictionType: 'duration',
    });
  }

  /**
   * Get project cost prediction
   */
  async predictProjectCost(projectId: string): Promise<PredictionResult> {
    return this.predict({
      entityType: 'project',
      entityId: projectId,
      predictionType: 'cost',
    });
  }

  /**
   * Get employee utilization prediction
   */
  async predictEmployeeUtilization(employeeId: string, timeframe: 'week' | 'month' | 'quarter'): Promise<PredictionResult> {
    return this.predict({
      entityType: 'employee',
      entityId: employeeId,
      predictionType: 'utilization',
      features: { timeframe },
    });
  }

  /**
   * Get project risk assessment
   */
  async predictProjectRisk(projectId: string): Promise<PredictionResult> {
    return this.predict({
      entityType: 'project',
      entityId: projectId,
      predictionType: 'risk',
    });
  }

  /**
   * Forecast budget utilization
   */
  async forecastBudgetUtilization(budgetId: string, months: number = 6): Promise<PredictionResult> {
    return this.predict({
      entityType: 'budget',
      entityId: budgetId,
      predictionType: 'cost',
      features: { forecastMonths: months },
    });
  }

  /**
   * Get predictive insights for dashboard
   */
  async getPredictiveInsights(companyId: string): Promise<{
    projectPredictions: Array<{
      projectId: string;
      projectName: string;
      durationPrediction?: PredictionResult;
      costPrediction?: PredictionResult;
      riskPrediction?: PredictionResult;
    }>;
    employeeUtilization: Array<{
      employeeId: string;
      employeeName: string;
      utilizationPrediction: PredictionResult;
    }>;
    budgetForecasts: Array<{
      budgetId: string;
      budgetName: string;
      forecast: PredictionResult;
    }>;
  }> {
    // Get active projects
    const projects = await this.prisma.project.findMany({
      where: { companyId, status: { in: ['Active', 'Planning'] } },
      select: { id: true, name: true },
    });

    // Get employees
    const employees = await this.prisma.employee.findMany({
      where: { companyId, status: 'Active' },
      select: { id: true, name: true },
    });

    // Get budgets
    const budgets = await this.prisma.budget.findMany({
      where: { companyId },
      select: { id: true, name: true },
    });

    // Generate predictions in parallel
    const projectPredictions = await Promise.all(
      projects.map(async (project) => {
        try {
          const [duration, cost, risk] = await Promise.allSettled([
            this.predictProjectDuration(project.id),
            this.predictProjectCost(project.id),
            this.predictProjectRisk(project.id),
          ]);

          return {
            projectId: project.id,
            projectName: project.name,
            durationPrediction: duration.status === 'fulfilled' ? duration.value : undefined,
            costPrediction: cost.status === 'fulfilled' ? cost.value : undefined,
            riskPrediction: risk.status === 'fulfilled' ? risk.value : undefined,
          };
        } catch (error) {
          return {
            projectId: project.id,
            projectName: project.name,
          };
        }
      })
    );

    const employeeUtilization = await Promise.all(
      employees.slice(0, 10).map(async (employee) => { // Limit to top 10 for performance
        try {
          const prediction = await this.predictEmployeeUtilization(employee.id, 'month');
          return {
            employeeId: employee.id,
            employeeName: employee.name,
            utilizationPrediction: prediction,
          };
        } catch (error) {
          return null;
        }
      })
    ).then(results => results.filter(Boolean));

    const budgetForecasts = await Promise.all(
      budgets.map(async (budget) => {
        try {
          const forecast = await this.forecastBudgetUtilization(budget.id);
          return {
            budgetId: budget.id,
            budgetName: budget.name,
            forecast,
          };
        } catch (error) {
          return null;
        }
      })
    ).then(results => results.filter(Boolean));

    return {
      projectPredictions,
      employeeUtilization: employeeUtilization as any,
      budgetForecasts: budgetForecasts as any,
    };
  }

  /**
   * Get model performance metrics
   */
  async getModelPerformance(companyId: string): Promise<Array<{
    modelId: string;
    modelName: string;
    type: string;
    accuracy: number;
    lastUsedAt?: Date;
    predictionsCount: number;
  }>> {
    const models = await this.prisma.predictiveModel.findMany({
      where: { companyId },
      include: {
        _count: {
          select: { predictions: true },
        },
      },
    });

    return models.map((model: any) => ({
      modelId: model.id,
      modelName: model.name,
      type: model.type,
      accuracy: Number(model.accuracy),
      lastUsedAt: model.lastUsedAt || undefined,
      predictionsCount: model._count.predictions,
    }));
  }

  private async getCompanyId(entityType: string, entityId: string): Promise<string> {
    switch (entityType) {
      case 'project':
        const project = await this.prisma.project.findUnique({
          where: { id: entityId },
          select: { companyId: true },
        });
        return project?.companyId || '';
      case 'employee':
        const employee = await this.prisma.employee.findUnique({
          where: { id: entityId },
          select: { companyId: true },
        });
        return employee?.companyId || '';
      case 'task':
        const task = await this.prisma.projectTask.findUnique({
          where: { id: entityId },
          select: {
            project: { select: { companyId: true } },
          },
        });
        return task?.project.companyId || '';
      default:
        throw new Error(`Unsupported entity type: ${entityType}`);
    }
  }

  private getModelType(predictionType: string): string {
    switch (predictionType) {
      case 'duration':
        return 'project_duration';
      case 'cost':
        return 'cost_forecast';
      case 'risk':
        return 'risk_probability';
      case 'utilization':
        return 'resource_utilization';
      case 'completion':
        return 'task_completion';
      default:
        return predictionType;
    }
  }

  private async gatherFeatures(
    entityType: string,
    entityId: string,
    requiredFeatures: string[]
  ): Promise<Record<string, any>> {
    const features: Record<string, any> = {};

    for (const feature of requiredFeatures) {
      features[feature] = await this.getFeatureValue(entityType, entityId, feature);
    }

    return features;
  }

  private async getFeatureValue(entityType: string, entityId: string, feature: string): Promise<any> {
    switch (entityType) {
      case 'project':
        return this.getProjectFeature(entityId, feature);
      case 'employee':
        return this.getEmployeeFeature(entityId, feature);
      case 'task':
        return this.getTaskFeature(entityId, feature);
      default:
        return null;
    }
  }

  private async getProjectFeature(projectId: string, feature: string): Promise<any> {
    switch (feature) {
      case 'budget':
        const project = await this.prisma.project.findUnique({
          where: { id: projectId },
          select: { budget: true },
        });
        return Number(project?.budget) || 0;

      case 'team_size':
        const assignments = await this.prisma.projectAssignment.count({
          where: { projectId },
        });
        return assignments;

      case 'duration_planned':
        const projectData = await this.prisma.project.findUnique({
          where: { id: projectId },
          select: { startDate: true, endDate: true },
        });
        if (projectData?.startDate && projectData?.endDate) {
          return Math.ceil((projectData.endDate.getTime() - projectData.startDate.getTime()) / (1000 * 60 * 60 * 24));
        }
        return 30; // Default 30 days

      case 'tasks_count':
        const tasks = await this.prisma.projectTask.count({
          where: { projectId },
        });
        return tasks;

      case 'complexity':
        const projectInfo = await this.prisma.project.findUnique({
          where: { id: projectId },
          include: {
            assignments: true,
            tasks: true,
          },
        });
        return (projectInfo?.assignments.length || 0) + (projectInfo?.tasks.length || 0) > 10 ? 'high' : 'medium';

      default:
        return null;
    }
  }

  private async getEmployeeFeature(employeeId: string, feature: string): Promise<any> {
    switch (feature) {
      case 'experience_years':
        const employee = await this.prisma.employee.findUnique({
          where: { id: employeeId },
          select: { hireDate: true },
        });
        if (employee?.hireDate) {
          return Math.floor((Date.now() - employee.hireDate.getTime()) / (1000 * 60 * 60 * 24 * 365));
        }
        return 0;

      case 'current_workload':
        const recentTimeEntries = await this.prisma.timeEntry.findMany({
          where: {
            employeeId,
            date: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        });
        const totalHours = recentTimeEntries.reduce((sum, entry) => sum + Number(entry.hours), 0);
        return Math.min(100, (totalHours / (30 * 8)) * 100); // Assuming 8 hours/day

      case 'skill_count':
        const employeeData = await this.prisma.employee.findUnique({
          where: { id: employeeId },
          include: {
            professional: true,
          },
        });
        return employeeData?.professional.reduce((count, prof) => count + (prof.skills?.length || 0), 0) || 0;

      default:
        return null;
    }
  }

  private async getTaskFeature(taskId: string, feature: string): Promise<any> {
    switch (feature) {
      case 'estimated_hours':
        const task = await this.prisma.projectTask.findUnique({
          where: { id: taskId },
          select: { estimatedHours: true },
        });
        return task?.estimatedHours || 0;

      case 'dependencies_count':
        const dependencies = await this.prisma.taskDependency.count({
          where: { taskId },
        });
        return dependencies;

      case 'priority_score':
        const taskData = await this.prisma.projectTask.findUnique({
          where: { id: taskId },
          select: { priority: true },
        });
        const priorityMap = { low: 1, medium: 2, high: 3, critical: 4 };
        return priorityMap[taskData?.priority as keyof typeof priorityMap] || 2;

      default:
        return null;
    }
  }

  private async executePrediction(
    model: any,
    features: Record<string, any>
  ): Promise<PredictionResult> {
    // Simplified prediction logic - in reality would use trained ML model
    const modelData = model.model as any;

    switch (model.type) {
      case 'project_duration':
        const baseDuration = features.duration_planned || 30;
        const complexityMultiplier = features.complexity === 'high' ? 1.5 : features.complexity === 'low' ? 0.8 : 1;
        const teamMultiplier = Math.max(0.5, Math.min(2, features.team_size / 5));
        const predictedDuration = Math.round(baseDuration * complexityMultiplier * teamMultiplier);

        return {
          prediction: predictedDuration,
          confidence: 0.75,
          explanation: `Predicted duration of ${predictedDuration} days based on team size, complexity, and planned duration.`,
          factors: [
            { feature: 'team_size', impact: teamMultiplier, contribution: (teamMultiplier - 1) * 100 },
            { feature: 'complexity', impact: complexityMultiplier, contribution: (complexityMultiplier - 1) * 100 },
          ],
          recommendations: [
            predictedDuration > baseDuration * 1.2 ? 'Consider adding team members to reduce duration' : 'Duration looks reasonable for current team',
            features.complexity === 'high' ? 'High complexity project - ensure experienced team members' : 'Standard complexity project',
          ],
        };

      case 'cost_forecast':
        const baseBudget = features.budget || 10000;
        const teamCost = features.team_size * 5000; // Rough estimate per team member
        const complexityCost = features.complexity === 'high' ? baseBudget * 0.3 : features.complexity === 'low' ? baseBudget * -0.1 : 0;
        const predictedCost = baseBudget + teamCost + complexityCost;

        return {
          prediction: Math.round(predictedCost),
          confidence: 0.70,
          explanation: `Predicted cost of $${Math.round(predictedCost)} based on budget, team size, and complexity.`,
          factors: [
            { feature: 'team_size', impact: teamCost / baseBudget, contribution: (teamCost / baseBudget) * 100 },
            { feature: 'complexity', impact: complexityCost / baseBudget, contribution: (complexityCost / baseBudget) * 100 },
          ],
          recommendations: [
            predictedCost > baseBudget * 1.5 ? 'Consider scope reduction to control costs' : 'Cost estimate appears reasonable',
          ],
        };

      case 'risk_probability':
        const riskFactors = [
          features.complexity === 'high' ? 0.3 : 0,
          features.team_size < 3 ? 0.2 : 0,
          features.tasks_count > 20 ? 0.15 : 0,
          features.budget > 50000 ? 0.1 : 0,
        ];
        const riskScore = Math.min(1, riskFactors.reduce((sum, factor) => sum + factor, 0));

        return {
          prediction: riskScore > 0.5 ? 'high' : riskScore > 0.3 ? 'medium' : 'low',
          confidence: 0.65,
          explanation: `Risk assessment: ${riskScore > 0.5 ? 'High' : riskScore > 0.3 ? 'Medium' : 'Low'} risk based on project complexity and team composition.`,
          factors: [
            { feature: 'complexity', impact: features.complexity === 'high' ? 0.3 : 0, contribution: features.complexity === 'high' ? 30 : 0 },
            { feature: 'team_size', impact: features.team_size < 3 ? 0.2 : 0, contribution: features.team_size < 3 ? 20 : 0 },
            { feature: 'tasks_count', impact: features.tasks_count > 20 ? 0.15 : 0, contribution: features.tasks_count > 20 ? 15 : 0 },
          ],
          recommendations: riskScore > 0.5
            ? ['Implement risk mitigation strategies', 'Consider adding experienced team members', 'Regular risk assessment reviews']
            : ['Monitor project progress closely', 'Maintain communication with stakeholders'],
        };

      default:
        return {
          prediction: 'unknown',
          confidence: 0,
          explanation: 'Prediction type not supported',
          factors: [],
          recommendations: [],
        };
    }
  }

  private async processTrainingData(companyId: string, trainingData: ModelTrainingData): Promise<Array<Record<string, any>>> {
    // Process and validate training data
    // In a real implementation, this would clean, normalize, and prepare data for ML training
    return trainingData.data.map(row => ({
      ...row,
      // Add any data preprocessing here
    }));
  }

  private async trainModelAlgorithm(
    algorithm: string,
    data: Array<Record<string, any>>
  ): Promise<ModelPerformance> {
    // Simplified training - in reality would use ML libraries like TensorFlow.js or scikit-learn
    // This is just a mock implementation
    const mockAccuracy = Math.random() * 0.3 + 0.7; // 70-100% accuracy

    return {
      accuracy: mockAccuracy,
      precision: mockAccuracy - 0.05,
      recall: mockAccuracy - 0.03,
      f1Score: mockAccuracy - 0.04,
      mse: algorithm === 'linear_regression' ? Math.random() * 1000 : undefined,
      mae: algorithm === 'linear_regression' ? Math.random() * 100 : undefined,
    };
  }
}
