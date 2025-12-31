import { Router, Request, Response } from 'express';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';
import { PredictiveAnalyticsService } from '../services/predictiveAnalyticsService.js';
import { prisma } from '../config/prisma.js';

const router = Router();
const analyticsService = new PredictiveAnalyticsService(prisma);

// Make prediction
router.post('/predict', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const predictionInput = req.body;

    // Verify entity belongs to company
    const entityCompanyId = await getEntityCompanyId(predictionInput.entityType, predictionInput.entityId);
    if (entityCompanyId !== companyId) {
      return res.status(403).json({ error: 'Entity not accessible' });
    }

    const result = await analyticsService.predict(predictionInput);

    res.json(result);
  } catch (error) {
    console.error('Failed to make prediction:', error);
    res.status(500).json({
      error: 'Failed to make prediction',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get predictive insights for dashboard
router.get('/insights', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };

    const insights = await analyticsService.getPredictiveInsights(companyId);

    res.json(insights);
  } catch (error) {
    console.error('Failed to get predictive insights:', error);
    res.status(500).json({
      error: 'Failed to get predictive insights',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get model performance metrics
router.get('/models/performance', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };

    const performance = await analyticsService.getModelPerformance(companyId);

    res.json({ models: performance });
  } catch (error) {
    console.error('Failed to get model performance:', error);
    res.status(500).json({
      error: 'Failed to get model performance',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Train a new predictive model
router.post('/models/train', enhancedAuthMiddleware(['Admin']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { modelType, trainingData } = req.body;

    const performance = await analyticsService.trainModel(companyId, modelType, trainingData);

    res.status(201).json({
      message: 'Model training completed',
      performance,
    });
  } catch (error) {
    console.error('Failed to train model:', error);
    res.status(500).json({
      error: 'Failed to train model',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get prediction history
router.get('/predictions/history', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const limit = parseInt(req.query.limit as string) || 50;
    const entityType = req.query.entityType as string;
    const entityId = req.query.entityId as string;

    let whereClause: any = {
      model: {
        companyId,
      },
    };

    if (entityType && entityId) {
      whereClause.entityType = entityType;
      whereClause.entityId = entityId;
    }

    const predictions = await prisma.prediction.findMany({
      where: whereClause,
      include: {
        model: {
          select: { name: true, type: true, accuracy: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    res.json({ predictions });
  } catch (error) {
    console.error('Failed to get prediction history:', error);
    res.status(500).json({
      error: 'Failed to get prediction history',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Specific prediction endpoints
router.get('/projects/:projectId/duration', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify project belongs to company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await analyticsService.predictProjectDuration(projectId);
    res.json(result);
  } catch (error) {
    console.error('Failed to predict project duration:', error);
    res.status(500).json({
      error: 'Failed to predict project duration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/projects/:projectId/cost', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify project belongs to company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await analyticsService.predictProjectCost(projectId);
    res.json(result);
  } catch (error) {
    console.error('Failed to predict project cost:', error);
    res.status(500).json({
      error: 'Failed to predict project cost',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/projects/:projectId/risk', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify project belongs to company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await analyticsService.predictProjectRisk(projectId);
    res.json(result);
  } catch (error) {
    console.error('Failed to predict project risk:', error);
    res.status(500).json({
      error: 'Failed to predict project risk',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/employees/:employeeId/utilization', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { employeeId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const timeframe = req.query.timeframe as 'week' | 'month' | 'quarter' || 'month';

    // Verify employee belongs to company
    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, companyId },
    });

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    const result = await analyticsService.predictEmployeeUtilization(employeeId, timeframe);
    res.json(result);
  } catch (error) {
    console.error('Failed to predict employee utilization:', error);
    res.status(500).json({
      error: 'Failed to predict employee utilization',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/budgets/:budgetId/forecast', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { budgetId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const months = parseInt(req.query.months as string) || 6;

    // Verify budget belongs to company
    const budget = await prisma.budget.findFirst({
      where: { id: budgetId, companyId },
    });

    if (!budget) {
      return res.status(404).json({ error: 'Budget not found' });
    }

    const result = await analyticsService.forecastBudgetUtilization(budgetId, months);
    res.json(result);
  } catch (error) {
    console.error('Failed to forecast budget utilization:', error);
    res.status(500).json({
      error: 'Failed to forecast budget utilization',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Helper function to get company ID for entity
async function getEntityCompanyId(entityType: string, entityId: string): Promise<string> {
  switch (entityType) {
    case 'project':
      const project = await prisma.project.findUnique({
        where: { id: entityId },
        select: { companyId: true },
      });
      return project?.companyId || '';

    case 'employee':
      const employee = await prisma.employee.findUnique({
        where: { id: entityId },
        select: { companyId: true },
      });
      return employee?.companyId || '';

    case 'task':
      const task = await prisma.projectTask.findUnique({
        where: { id: entityId },
        select: {
          project: { select: { companyId: true } },
        },
      });
      return task?.project.companyId || '';

    case 'budget':
      const budget = await prisma.budget.findUnique({
        where: { id: entityId },
        select: { companyId: true },
      });
      return budget?.companyId || '';

    default:
      throw new Error(`Unsupported entity type: ${entityType}`);
  }
}

export default router;
