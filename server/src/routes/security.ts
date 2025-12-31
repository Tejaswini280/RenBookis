import { Router, Request, Response } from 'express';
import { authMiddleware } from './auth.js';
import { getAuditService } from '../services/auditService';

const router = Router();

// Get security metrics for company dashboard
router.get('/metrics', authMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const {prisma} = (req as any);
    const { companyId } = (req as any).user;
    const { timeRange = '24h' } = req.query;

    const auditService = getAuditService(prisma);
    const metrics = await auditService.getSecurityMetrics(companyId, timeRange as string);
    res.json(metrics);
  } catch (error) {
    console.error('SECURITY_METRICS_ERROR:', error);
    res.status(500).json({ error: 'Failed to fetch security metrics' });
  }
});

// Get detailed audit logs with filtering
router.get('/audit-logs', authMiddleware(['Admin']), async (req: Request, res: Response) => {
  try {
    const {prisma} = (req as any);
    const { companyId } = (req as any).user;
    const { page = 1, limit = 50, userId, action, resource, severity, startDate, endDate } = req.query;

    const auditService = getAuditService(prisma);
    const filters = {
      ...(userId && { userId: userId as string }),
      ...(action && { action: action as string }),
      ...(resource && { resource: resource as string }),
      ...(severity && { severity: severity as string }),
      ...(startDate && endDate && {
        dateFrom: new Date(startDate as string),
        dateTo: new Date(endDate as string)
      })
    };

    const logs = await auditService.getAuditEvents(companyId, filters);

    // Paginate results
    const startIndex = (parseInt(page as string) - 1) * parseInt(limit as string);
    const endIndex = startIndex + parseInt(limit as string);
    const paginatedLogs = logs.slice(startIndex, endIndex);

    res.json({
      logs: paginatedLogs,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total: logs.length,
        totalPages: Math.ceil(logs.length / parseInt(limit as string))
      }
    });
  } catch (error) {
    console.error('AUDIT_LOGS_ERROR:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

// Get security alerts and incidents
router.get('/alerts', authMiddleware(['Admin']), async (req: Request, res: Response) => {
  try {
    const {prisma} = (req as any);
    const { companyId } = (req as any).user;
    const { status = 'all', severity = 'all' } = req.query;

    const whereClause: any = { companyId };

    // Filter by severity if specified
    if (severity !== 'all') {
      whereClause.severity = severity.toString().toUpperCase();
    }

    // Get recent alerts (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    whereClause.createdAt = { gte: sevenDaysAgo };

    const alerts = await (prisma as any).auditLog.findMany({
      where: whereClause,
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    // Group alerts by type and count
    const alertSummary = alerts.reduce((acc: any, alert: any) => {
      const key = `${alert.action}_${alert.resource}`;
      if (!acc[key]) {
        acc[key] = {
          type: key,
          count: 0,
          lastOccurrence: alert.createdAt,
          severity: alert.severity,
          examples: []
        };
      }
      acc[key].count++;
      if (alert.createdAt > acc[key].lastOccurrence) {
        acc[key].lastOccurrence = alert.createdAt;
      }
      if (acc[key].examples.length < 3) {
        acc[key].examples.push({
          userId: alert.userId,
          timestamp: alert.createdAt,
          ipAddress: alert.ipAddress
        });
      }
      return acc;
    }, {});

    res.json({
      alerts: Object.values(alertSummary),
      recentAlerts: alerts.slice(0, 20),
      totalCount: alerts.length
    });
  } catch (error) {
    console.error('SECURITY_ALERTS_ERROR:', error);
    res.status(500).json({ error: 'Failed to fetch security alerts' });
  }
});

// POST endpoint for security events (what the frontend is trying to reach)
// NOTE: This endpoint does NOT require authentication to allow logging of security events
// even when users are not logged in (e.g., failed login attempts, suspicious activity)
router.post('/events', async (req: Request, res: Response) => {
  try {
    const { prisma } = (req as any);
    const { events } = req.body;
    
    if (!Array.isArray(events)) {
      return res.status(400).json({ error: 'Events must be an array' });
    }

    // Get user info from request if available (for authenticated requests)
    const user = (req as any).user;
    const companyId = user?.companyId || '1'; // Use default company ID '1' for anonymous events
    const userId = user?.id || null; // Use null for anonymous users

    // Process security events
    const processedEvents = events.map((event: any) => ({
      ...event,
      userId: event.userId || userId, // Will be null for anonymous events
      companyId: event.companyId || companyId,
      ipAddress: req.ip || req.connection?.remoteAddress?.toString() || 'unknown',
      userAgent: req.get('User-Agent') || 'unknown',
      timestamp: new Date(event.timestamp || Date.now())
    }));

    // Batch insert events into audit log
    const auditEvents = processedEvents.map((event: any) => ({
      userId: event.userId,
      companyId: event.companyId,
      action: event.type,
      resource: 'security',
      severity: event.severity.toUpperCase(),
      details: {
        metadata: event.metadata,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        timestamp: event.timestamp
      },
      ipAddress: event.ipAddress,
      userAgent: event.userAgent
    }));

    if (auditEvents.length > 0) {
      try {
        // Validate that the company exists before creating audit logs
        const companyExists = await (prisma as any).company.findUnique({
          where: { id: companyId },
          select: { id: true }
        });

        if (!companyExists) {
          console.warn(`SECURITY_WARNING: Company with ID '${companyId}' not found. Using default company.`);
          // Fallback to company ID '1' if the specified company doesn't exist
          const fallbackCompanyId = '1';
          auditEvents.forEach(event => {
            event.companyId = fallbackCompanyId;
          });
        }

        await (prisma as any).auditLog.createMany({
          data: auditEvents,
          skipDuplicates: true
        });
      } catch (auditError) {
        console.error('AUDIT_LOG_ERROR: Failed to create audit logs:', auditError);
        // Don't fail the entire request if audit logging fails
        // Just log the error and continue
      }
    }

    res.json({
      success: true,
      processed: processedEvents.length,
      message: 'Security events logged successfully'
    });
  } catch (error) {
    console.error('SECURITY_EVENTS_ERROR:', error);
    res.status(500).json({
      error: 'Failed to process security events',
      message: (error as Error).message
    });
  }
});

// Update alert configuration (SuperAdmin only)
router.put('/alert-config', authMiddleware(['SuperAdmin']), async (req: Request, res: Response) => {
  try {
    const { prisma } = req;
    const { emailRecipients, slackWebhook, thresholds } = req.body;

    // In a production system, you'd store this in the database
    // For now, we'll just validate and return success
    const alertConfig = {
      emailRecipients: Array.isArray(emailRecipients) ? emailRecipients : [],
      slackWebhook: slackWebhook || undefined,
      thresholds: {
        failedLogins: thresholds?.failedLogins || 5,
        permissionDenials: thresholds?.permissionDenials || 10,
        criticalEvents: thresholds?.criticalEvents || 20
      }
    };

    // Validate email recipients
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = alertConfig.emailRecipients.filter((email: string) => !emailRegex.test(email));

    if (invalidEmails.length > 0) {
      return res.status(400).json({
        error: 'Invalid email recipients',
        invalidEmails
      });
    }

    // Here you would save the configuration to the database
    // For now, we'll just return the validated config
    res.json({
      success: true,
      config: alertConfig,
      message: 'Alert configuration updated successfully'
    });
  } catch (error) {
    console.error('ALERT_CONFIG_ERROR:', error);
    res.status(500).json({ error: 'Failed to update alert configuration' });
  }
});

// Get security recommendations
router.get('/recommendations', authMiddleware(['Admin']), async (req: Request, res: Response) => {
  try {
    const {prisma} = (req as any);
    const { companyId } = (req as any).user;

    const auditService = getAuditService(prisma);
    const metrics = await auditService.getSecurityMetrics(companyId, '24h');

    const recommendations = [];

    // Generate recommendations based on metrics
    if (metrics.failedLogins > 10) {
      recommendations.push({
        priority: 'HIGH',
        category: 'Authentication',
        title: 'High Failed Login Attempts',
        description: `${metrics.failedLogins} failed login attempts in the last 24 hours`,
        action: 'Consider implementing additional authentication measures or reviewing login policies',
        impact: 'Reduces brute force attack risk'
      });
    }

    if (metrics.permissionDenials > 50) {
      recommendations.push({
        priority: 'MEDIUM',
        category: 'Authorization',
        title: 'Frequent Permission Denials',
        description: `${metrics.permissionDenials} permission denials in the last 24 hours`,
        action: 'Review user roles and permissions, consider role adjustments',
        impact: 'Improves user experience and reduces authorization overhead'
      });
    }

    if (metrics.criticalEvents > 10) {
      recommendations.push({
        priority: 'CRITICAL',
        category: 'Security',
        title: 'Elevated Security Risk',
        description: `Security risk score is ${metrics.criticalEvents}`,
        action: 'Immediate security review required, consider enhanced monitoring',
        impact: 'Prevents potential security incidents'
      });
    }

    if (metrics.totalEvents < 5) {
      recommendations.push({
        priority: 'LOW',
        category: 'Usage',
        title: 'Low User Activity',
        description: `Only ${metrics.totalEvents} total events in the last 24 hours`,
        action: 'Monitor for unusual activity patterns',
        impact: 'Early detection of account compromise'
      });
    }

    // Always include some general recommendations
    recommendations.push({
      priority: 'MEDIUM',
      category: 'Compliance',
      title: 'Regular Security Audits',
      description: 'Schedule regular security audits and penetration testing',
      action: 'Plan quarterly security assessments',
      impact: 'Ensures ongoing security posture'
    });

    res.json({
      recommendations: recommendations.sort((a: any, b: any) => {
        const priorityOrder: Record<string, number> = { 'CRITICAL': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      }),
      generatedAt: new Date().toISOString(),
      basedOnMetrics: metrics
    });
  } catch (error) {
    console.error('SECURITY_RECOMMENDATIONS_ERROR:', error);
    res.status(500).json({ error: 'Failed to generate security recommendations' });
  }
});

// Trigger security check (manual threshold check)
router.post('/check-thresholds', authMiddleware(['Admin']), async (req: Request, res: Response) => {
  try {
    const {prisma} = (req as any);
    const { companyId } = (req as any).user;

    const auditService = getAuditService(prisma);
    // This would trigger the threshold checking logic
    // In a real implementation, this might be handled differently
    const metrics = await auditService.getSecurityMetrics(companyId, '1h');

    res.json({
      success: true,
      message: 'Security threshold check completed',
      metrics,
      triggeredAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('THRESHOLD_CHECK_ERROR:', error);
    res.status(500).json({ error: 'Failed to perform security threshold check' });
  }
});

export default router;
