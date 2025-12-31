import { Router, Request, Response } from 'express';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';
import { ComplianceService } from '../services/complianceService.js';
import { prisma } from '../config/prisma.js';

const router = Router();
const complianceService = new ComplianceService(prisma);

// Get compliance rule templates
router.get('/templates', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const templates = complianceService.getComplianceRuleTemplates();
    res.json({ templates });
  } catch (error) {
    console.error('Failed to get compliance templates:', error);
    res.status(500).json({
      error: 'Failed to get compliance templates',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Install industry compliance rules
router.post('/install/:industry', enhancedAuthMiddleware(['Admin']), async (req: Request, res: Response) => {
  try {
    const { industry } = req.params;
    const { companyId } = req.user as { companyId: string };

    const installedCount = await complianceService.installIndustryComplianceRules(companyId, industry);

    res.json({
      message: `Installed ${installedCount} compliance rules for ${industry}`,
      installedCount,
    });
  } catch (error) {
    console.error('Failed to install compliance rules:', error);
    res.status(500).json({
      error: 'Failed to install compliance rules',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get company compliance rules
router.get('/rules', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };

    const rules = await prisma.complianceRule.findMany({
      where: { companyId },
      include: {
        _count: {
          select: { violations: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ rules });
  } catch (error) {
    console.error('Failed to get compliance rules:', error);
    res.status(500).json({
      error: 'Failed to get compliance rules',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create compliance rule
router.post('/rules', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const ruleConfig = req.body;

    const ruleId = await complianceService.createComplianceRule(companyId, ruleConfig);

    res.status(201).json({ ruleId });
  } catch (error) {
    console.error('Failed to create compliance rule:', error);
    res.status(500).json({
      error: 'Failed to create compliance rule',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update compliance rule
router.put('/rules/:ruleId', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const updates = req.body;

    // Verify ownership
    const rule = await prisma.complianceRule.findFirst({
      where: { id: ruleId, companyId },
    });

    if (!rule) {
      return res.status(404).json({ error: 'Compliance rule not found' });
    }

    const updatedRule = await prisma.complianceRule.update({
      where: { id: ruleId },
      data: updates,
    });

    res.json(updatedRule);
  } catch (error) {
    console.error('Failed to update compliance rule:', error);
    res.status(500).json({
      error: 'Failed to update compliance rule',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete compliance rule
router.delete('/rules/:ruleId', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify ownership
    const rule = await prisma.complianceRule.findFirst({
      where: { id: ruleId, companyId },
    });

    if (!rule) {
      return res.status(404).json({ error: 'Compliance rule not found' });
    }

    await prisma.complianceRule.delete({
      where: { id: ruleId },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete compliance rule:', error);
    res.status(500).json({
      error: 'Failed to delete compliance rule',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Run compliance checks
router.post('/check', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };

    const checks = await complianceService.runComplianceChecks(companyId);

    const summary = {
      totalChecks: checks.length,
      passedChecks: checks.filter(c => c.passed).length,
      failedChecks: checks.filter(c => !c.passed).length,
      criticalViolations: checks.filter(c => !c.passed && c.severity === 'critical').length,
    };

    res.json({
      summary,
      checks: checks.slice(0, 100), // Limit results for performance
    });
  } catch (error) {
    console.error('Failed to run compliance checks:', error);
    res.status(500).json({
      error: 'Failed to run compliance checks',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Check specific entity compliance
router.post('/check/:entityType/:entityId', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { entityType, entityId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify entity belongs to company
    const entityCompanyId = await getEntityCompanyId(entityType, entityId);
    if (entityCompanyId !== companyId) {
      return res.status(403).json({ error: 'Entity not accessible' });
    }

    const checks = await complianceService.checkEntityCompliance(entityType, entityId);

    res.json({ checks });
  } catch (error) {
    console.error('Failed to check entity compliance:', error);
    res.status(500).json({
      error: 'Failed to check entity compliance',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Generate compliance report
router.get('/report', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const startDate = new Date(req.query.startDate as string || Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = new Date(req.query.endDate as string || Date.now());

    const report = await complianceService.generateComplianceReport(companyId, startDate, endDate);

    res.json(report);
  } catch (error) {
    console.error('Failed to generate compliance report:', error);
    res.status(500).json({
      error: 'Failed to generate compliance report',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get compliance violations
router.get('/violations', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const limit = parseInt(req.query.limit as string) || 50;
    const status = req.query.status as string || 'open';

    const violations = await prisma.complianceViolation.findMany({
      where: {
        rule: { companyId },
        status: status === 'all' ? undefined : status,
      },
      include: {
        rule: {
          select: { name: true, category: true, severity: true, regulation: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    res.json({ violations });
  } catch (error) {
    console.error('Failed to get compliance violations:', error);
    res.status(500).json({
      error: 'Failed to get compliance violations',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Resolve compliance violation
router.post('/violations/:violationId/resolve', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { violationId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const userId = (req.user as any).id;
    const { resolution } = req.body;

    // Verify violation belongs to company
    const violation = await prisma.complianceViolation.findFirst({
      where: {
        id: violationId,
        rule: { companyId },
      },
    });

    if (!violation) {
      return res.status(404).json({ error: 'Compliance violation not found' });
    }

    await complianceService.resolveComplianceViolation(violationId, resolution, userId);

    res.json({ message: 'Compliance violation resolved' });
  } catch (error) {
    console.error('Failed to resolve compliance violation:', error);
    res.status(500).json({
      error: 'Failed to resolve compliance violation',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get compliance dashboard data
router.get('/dashboard', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };

    // Get compliance stats
    const totalRules = await prisma.complianceRule.count({
      where: { companyId, isActive: true },
    });

    const activeRules = await prisma.complianceRule.count({
      where: { companyId, isActive: true },
    });

    const violations = await prisma.complianceViolation.findMany({
      where: {
        rule: { companyId },
        status: 'open',
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
        },
      },
      select: {
        severity: true,
        createdAt: true,
      },
    });

    const criticalViolations = violations.filter(v => v.severity === 'critical').length;
    const highViolations = violations.filter(v => v.severity === 'high').length;
    const mediumViolations = violations.filter(v => v.severity === 'medium').length;

    // Calculate compliance score (simplified)
    const complianceScore = Math.max(0, 100 - (criticalViolations * 20 + highViolations * 10 + mediumViolations * 5));

    // Get recent violations
    const recentViolations = await prisma.complianceViolation.findMany({
      where: {
        rule: { companyId },
      },
      include: {
        rule: {
          select: { name: true, category: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    res.json({
      summary: {
        totalRules,
        activeRules,
        openViolations: violations.length,
        criticalViolations,
        complianceScore,
      },
      recentViolations,
      violationsBySeverity: {
        critical: criticalViolations,
        high: highViolations,
        medium: mediumViolations,
        low: violations.filter(v => v.severity === 'low').length,
      },
    });
  } catch (error) {
    console.error('Failed to get compliance dashboard:', error);
    res.status(500).json({
      error: 'Failed to get compliance dashboard',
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

    case 'transaction':
      const expense = await prisma.expense.findUnique({
        where: { id: entityId },
        select: { companyId: true },
      });
      return expense?.companyId || '';

    default:
      throw new Error(`Unsupported entity type: ${entityType}`);
  }
}

export default router;
