import { Router, Request, Response } from 'express';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';
import { getAIProjectManagementService } from '../services/aiProjectManagementService.js';
import { prisma } from '../config/prisma.js';

const router = Router();

// AI Project Assistant - Generate comprehensive project plans
router.post('/project-plan', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const service = getAIProjectManagementService(prisma);

    const plan = await service.generateProjectPlan({
      ...req.body,
      companyId,
    });

    res.json(plan);
  } catch (error) {
    console.error('Failed to generate project plan:', error);
    res.status(500).json({
      error: 'Failed to generate project plan',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Smart Risk Assessment - ML-based risk prediction
router.get('/projects/:projectId/risks', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { projectId } = req.params;

    // Verify project belongs to company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const service = getAIProjectManagementService(prisma);
    const risks = await service.assessRisks(projectId);

    res.json({ risks });
  } catch (error) {
    console.error('Failed to assess project risks:', error);
    res.status(500).json({
      error: 'Failed to assess project risks',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Automated Progress Tracking - AI velocity analysis
router.get('/projects/:projectId/progress', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { projectId } = req.params;

    // Verify project belongs to company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const service = getAIProjectManagementService(prisma);
    const analysis = await service.analyzeProgress(projectId);

    res.json(analysis);
  } catch (error) {
    console.error('Failed to analyze project progress:', error);
    res.status(500).json({
      error: 'Failed to analyze project progress',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Resource Optimization - AI team composition recommendations
router.get('/projects/:projectId/team-optimization', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { projectId } = req.params;

    // Verify project belongs to company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const service = getAIProjectManagementService(prisma);
    const optimization = await service.optimizeTeam(projectId);

    res.json(optimization);
  } catch (error) {
    console.error('Failed to optimize team:', error);
    res.status(500).json({
      error: 'Failed to optimize team',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get AI insights for all projects (dashboard)
router.get('/projects/insights', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const service = getAIProjectManagementService(prisma);

    // Get all active projects
    const projects = await prisma.project.findMany({
      where: {
        companyId,
        status: { in: ['Active', 'Planning'] }
      },
      select: { id: true, name: true }
    });

    // Analyze each project
    const insights = await Promise.all(
      projects.map(async (project) => {
        try {
          const progress = await service.analyzeProgress(project.id);
          const risks = await service.assessRisks(project.id);
          const optimization = await service.optimizeTeam(project.id);

          return {
            projectId: project.id,
            projectName: project.name,
            progress,
            risks: risks.slice(0, 3), // Top 3 risks
            teamOptimization: {
              workloadBalance: optimization.workloadBalance.overallBalance,
              skillGaps: optimization.skillGaps.length,
              recommendations: optimization.recommendedChanges.length
            }
          };
        } catch (error) {
          console.warn(`Failed to analyze project ${project.id}:`, error);
          return null;
        }
      })
    );

    res.json({
      insights: insights.filter(Boolean),
      summary: {
        totalProjects: projects.length,
        analyzedProjects: insights.filter(Boolean).length,
        highRiskProjects: insights.filter(i => i && i.progress.riskLevel === 'high').length,
        projectsNeedingOptimization: insights.filter(i => i && i.teamOptimization.recommendations > 0).length
      }
    });
  } catch (error) {
    console.error('Failed to get AI insights:', error);
    res.status(500).json({
      error: 'Failed to get AI insights',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
