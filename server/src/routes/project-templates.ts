import { Router, Request, Response } from 'express';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';
import { createProjectTemplateService, CreateTemplateRequest } from '../services/projectTemplateService.js';
import { prisma } from '../config/prisma.js';

const router = Router();
const templateService = createProjectTemplateService(prisma);

// Create a new project template
router.post('/', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const userId = (req.user as any).id;
    const templateData: CreateTemplateRequest = req.body;

    const template = await templateService.createTemplate(companyId, userId, templateData);

    res.status(201).json(template);
  } catch (error) {
    console.error('Failed to create template:', error);
    res.status(500).json({
      error: 'Failed to create template',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get all templates for company
router.get('/', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const includePublic = req.query.includePublic === 'true';

    const templates = await templateService.getCompanyTemplates(companyId, includePublic);

    res.json({ templates });
  } catch (error) {
    console.error('Failed to get templates:', error);
    res.status(500).json({
      error: 'Failed to get templates',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get a specific template
router.get('/:templateId', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { companyId } = req.user as { companyId: string };

    const template = await templateService.getTemplateWithContent(templateId);

    // Check if template is accessible
    const templateRecord = await prisma.projectTemplate.findUnique({
      where: { id: templateId },
      select: { companyId: true, isPublic: true },
    });

    if (!templateRecord || (templateRecord.companyId !== companyId && !templateRecord.isPublic)) {
      return res.status(403).json({ error: 'Template not accessible' });
    }

    res.json(template);
  } catch (error) {
    console.error('Failed to get template:', error);
    if (error instanceof Error && error.message === 'Template not found') {
      res.status(404).json({ error: 'Template not found' });
    } else {
      res.status(500).json({
        error: 'Failed to get template',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
});

// Apply template to create new project
router.post('/:templateId/apply', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const projectData = req.body;

    const projectId = await templateService.applyTemplate(templateId, {
      ...projectData,
      startDate: new Date(projectData.startDate),
    }, companyId);

    res.status(201).json({ projectId });
  } catch (error) {
    console.error('Failed to apply template:', error);
    res.status(500).json({
      error: 'Failed to create project from template',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete a template
router.delete('/:templateId', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { companyId } = req.user as { companyId: string };

    await templateService.deleteTemplate(templateId, companyId);

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete template:', error);
    if (error instanceof Error && error.message.includes('not found')) {
      res.status(404).json({ error: error.message });
    } else if (error instanceof Error && error.message.includes('being used')) {
      res.status(409).json({ error: error.message });
    } else {
      res.status(500).json({
        error: 'Failed to delete template',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
});

// Get template usage statistics
router.get('/:templateId/stats', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Check if template is accessible
    const template = await prisma.projectTemplate.findUnique({
      where: { id: templateId },
      select: { companyId: true, isPublic: true },
    });

    if (!template || (template.companyId !== companyId && !template.isPublic)) {
      return res.status(403).json({ error: 'Template not accessible' });
    }

    const projectsCount = await prisma.project.count({
      where: { templateId },
    });

    const activeProjects = await prisma.project.count({
      where: {
        templateId,
        status: { in: ['Active', 'Planning'] },
      },
    });

    const completedProjects = await prisma.project.count({
      where: {
        templateId,
        status: 'Completed',
      },
    });

    res.json({
      templateId,
      totalProjects: projectsCount,
      activeProjects,
      completedProjects,
      successRate: projectsCount > 0 ? (completedProjects / projectsCount * 100).toFixed(1) : '0',
    });
  } catch (error) {
    console.error('Failed to get template stats:', error);
    res.status(500).json({
      error: 'Failed to get template statistics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
