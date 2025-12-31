import { PrismaClient } from '@prisma/client';

export async function seedPredictiveModels(prisma: PrismaClient, companyId: string) {
  console.log('🔮 Seeding predictive models...');

  const predictiveModels = [
    {
      name: 'Project Duration Predictor',
      type: 'project_duration',
      model: {
        algorithm: 'random_forest',
        parameters: {
          n_estimators: 100,
          max_depth: 10,
          random_state: 42
        },
        feature_importance: {
          team_size: 0.35,
          project_complexity: 0.28,
          budget: 0.20,
          historical_performance: 0.12,
          client_requirements: 0.05
        }
      },
      accuracy: 0.87,
      features: ['team_size', 'project_complexity', 'budget', 'historical_performance', 'client_requirements'],
      target: 'duration_days',
      version: '2.1.0',
      isActive: true,
      trainedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      trainingData: {
        records: 150,
        features: 12,
        test_split: 0.2,
        cross_validation_folds: 5
      },
      lastUsedAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
    },
    {
      name: 'Cost Estimation Model',
      type: 'resource_utilization',
      model: {
        algorithm: 'gradient_boosting',
        parameters: {
          learning_rate: 0.1,
          n_estimators: 200,
          max_depth: 6
        },
        feature_importance: {
          project_scope: 0.32,
          resource_rates: 0.25,
          historical_costs: 0.22,
          complexity_factor: 0.15,
          market_conditions: 0.06
        }
      },
      accuracy: 0.82,
      features: ['project_scope', 'resource_rates', 'historical_costs', 'complexity_factor', 'market_conditions'],
      target: 'total_cost',
      version: '1.8.2',
      isActive: true,
      trainedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
      trainingData: {
        records: 200,
        features: 15,
        test_split: 0.25,
        cross_validation_folds: 4
      },
      lastUsedAt: new Date(Date.now() - 4 * 60 * 60 * 1000) // 4 hours ago
    },
    {
      name: 'Risk Assessment Model',
      type: 'risk_probability',
      model: {
        algorithm: 'neural_network',
        parameters: {
          hidden_layers: [64, 32, 16],
          activation: 'relu',
          optimizer: 'adam',
          epochs: 100
        },
        feature_importance: {
          team_experience: 0.30,
          project_complexity: 0.25,
          timeline_pressure: 0.20,
          budget_constraints: 0.15,
          stakeholder_involvement: 0.10
        }
      },
      accuracy: 0.79,
      features: ['team_experience', 'project_complexity', 'timeline_pressure', 'budget_constraints', 'stakeholder_involvement'],
      target: 'risk_score',
      version: '3.0.1',
      isActive: true,
      trainedAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000), // 21 days ago
      trainingData: {
        records: 300,
        features: 18,
        test_split: 0.3,
        cross_validation_folds: 5
      },
      lastUsedAt: new Date(Date.now() - 1 * 60 * 60 * 1000) // 1 hour ago
    }
  ];

  for (const model of predictiveModels) {
    await prisma.predictiveModel.create({
      data: {
        ...model,
        companyId
      }
    });
  }

  console.log(`✅ Predictive models seeded: ${predictiveModels.length} models`);
}
