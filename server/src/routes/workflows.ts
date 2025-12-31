import { Router, Request, Response } from 'express';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';
import { createWorkflowService, WorkflowRule } from '../services/workflowService.js';
import { prisma } from '../config/prisma.js';

const router = Router();
const workflowService = createWorkflowService(prisma);

// Create a workflow rule
router.post('/rules', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const userId = (req.user as any).id;
    const ruleData: Omit<WorkflowRule, 'id' | 'createdAt'> = req.body;

    // Validate the project belongs to the company
    const project = await prisma.project.findFirst({
      where: { id: ruleData.projectId, companyId },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Validate the rule
    const validation = workflowService.validateWorkflowRule(ruleData);
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Invalid workflow rule',
        details: validation.errors,
      });
    }

    const rule = await workflowService.createWorkflowRule(ruleData.projectId, {
      ...ruleData,
      createdBy: userId,
    });

    res.status(201).json(rule);
  } catch (error) {
    console.error('Failed to create workflow rule:', error);
    res.status(500).json({
      error: 'Failed to create workflow rule',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get workflow rules for a project
router.get('/projects/:projectId/rules', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Validate the project belongs to the company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const rules = await workflowService.getProjectWorkflowRules(projectId);

    res.json({ rules });
  } catch (error) {
    console.error('Failed to get workflow rules:', error);
    res.status(500).json({
      error: 'Failed to get workflow rules',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Execute workflow rules (typically called by system events)
router.post('/projects/:projectId/trigger/:trigger', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { projectId, trigger } = req.params;
    const { companyId } = req.user as { companyId: string };
    const context = req.body.context || {};

    // Validate the project belongs to the company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const results = await workflowService.executeWorkflowRules(projectId, trigger, {
      ...context,
      projectId,
      companyId,
    });

    res.json({
      trigger,
      executedRules: results.filter(r => r.executed),
      skippedRules: results.filter(r => !r.executed),
    });
  } catch (error) {
    console.error('Failed to execute workflow rules:', error);
    res.status(500).json({
      error: 'Failed to execute workflow rules',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Calculate critical path for a project
router.get('/projects/:projectId/critical-path', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Validate the project belongs to the company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const analysis = await workflowService.calculateCriticalPath(projectId);

    res.json(analysis);
  } catch (error) {
    console.error('Failed to calculate critical path:', error);
    res.status(500).json({
      error: 'Failed to calculate critical path',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update workflow rule
router.put('/rules/:ruleId', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const updates = req.body;

    // Find the rule and validate ownership
    const existingRule = await prisma.workflowRule.findUnique({
      where: { id: ruleId },
      include: {
        project: {
          select: { companyId: true },
        },
      },
    });

    if (!existingRule || existingRule.project.companyId !== companyId) {
      return res.status(404).json({ error: 'Workflow rule not found' });
    }

    // Validate the updated rule
    const validation = workflowService.validateWorkflowRule({ ...existingRule, ...updates });
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Invalid workflow rule',
        details: validation.errors,
      });
    }

    const updatedRule = await prisma.workflowRule.update({
      where: { id: ruleId },
      data: updates,
    });

    res.json({
      ...updatedRule,
      conditions: updatedRule.conditions as any,
      actions: updatedRule.actions as any,
    });
  } catch (error) {
    console.error('Failed to update workflow rule:', error);
    res.status(500).json({
      error: 'Failed to update workflow rule',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete workflow rule
router.delete('/rules/:ruleId', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Find the rule and validate ownership
    const existingRule = await prisma.workflowRule.findUnique({
      where: { id: ruleId },
      include: {
        project: {
          select: { companyId: true },
        },
      },
    });

    if (!existingRule || existingRule.project.companyId !== companyId) {
      return res.status(404).json({ error: 'Workflow rule not found' });
    }

    await prisma.workflowRule.delete({
      where: { id: ruleId },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete workflow rule:', error);
    res.status(500).json({
      error: 'Failed to delete workflow rule',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get workflow execution history
router.get('/projects/:projectId/history', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const limit = parseInt(req.query.limit as string) || 50;

    // Validate the project belongs to the company
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const history = await workflowService.getWorkflowExecutionHistory(projectId, limit);

    res.json({ history });
  } catch (error) {
    console.error('Failed to get workflow history:', error);
    res.status(500).json({
      error: 'Failed to get workflow history',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get workflow templates/suggestions
router.get('/templates', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    // Return predefined workflow templates that users can customize
    const templates = [
      {
        id: 'task-completion-notification',
        name: 'Task Completion Notifications',
        description: 'Automatically notify stakeholders when tasks are completed',
        trigger: 'task_completed',
        conditions: [
          {
            type: 'task_status',
            operator: 'equals',
            value: 'completed',
          },
        ],
        actions: [
          {
            type: 'send_notification',
            message: 'Task "{{taskName}}" has been completed',
          },
        ],
      },
      {
        id: 'milestone-auto-assignment',
        name: 'Milestone Task Assignment',
        description: 'Automatically assign tasks when milestones are reached',
        trigger: 'milestone_reached',
        conditions: [
          {
            type: 'field_value',
            field: 'milestoneName',
            operator: 'equals',
            value: 'Design Complete',
          },
        ],
        actions: [
          {
            type: 'create_task',
            value: {
              name: 'Begin Development',
              description: 'Start development phase',
              priority: 'high',
              estimatedHours: 40,
            },
          },
        ],
      },
      {
        id: 'dependency-chain',
        name: 'Dependency Chain Automation',
        description: 'Automatically update dependent tasks when prerequisites are met',
        trigger: 'task_completed',
        conditions: [
          {
            type: 'dependency_status',
            operator: 'equals',
            value: 'all_completed',
          },
        ],
        actions: [
          {
            type: 'update_task',
            field: 'status',
            value: 'in_progress',
          },
        ],
      },
    ];

    res.json({ templates });
  } catch (error) {
    console.error('Failed to get workflow templates:', error);
    res.status(500).json({
      error: 'Failed to get workflow templates',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
