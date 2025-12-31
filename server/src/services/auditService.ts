import { PrismaClient } from '@prisma/client';

interface AuditEvent {
  userId: string;
  companyId: string;
  action: string;
  resource: string;
  severity: string;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
}

interface SecurityMetrics {
  totalEvents: number;
  failedLogins: number;
  permissionDenials: number;
  criticalEvents: number;
  suspiciousActivities: number;
  uniqueUsers: number;
  topActions: Array<{ action: string; count: number }>;
  timeRange: string;
}

interface AuditFilters {
  userId?: string;
  action?: string;
  resource?: string;
  severity?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

class AuditService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async logAuditEvent(event: AuditEvent): Promise<void> {
    try {
      await (this.prisma as any).auditLog.create({
        data: {
          userId: event.userId,
          companyId: event.companyId,
          action: event.action,
          resource: event.resource,
          severity: event.severity as any,
          details: event.details || {},
          ipAddress: event.ipAddress || 'unknown',
          userAgent: event.userAgent || 'unknown'
        }
      });
    } catch (error) {
      console.error('Failed to log audit event:', error);
    }
  }

  async getAuditEvents(companyId: string, filters: AuditFilters = {}): Promise<any[]> {
    try {
      const whereClause: any = {
        companyId,
        ...(filters.userId && { userId: filters.userId }),
        ...(filters.action && { action: { contains: filters.action, mode: 'insensitive' } }),
        ...(filters.resource && { resource: { contains: filters.resource, mode: 'insensitive' } }),
        ...(filters.severity && { severity: filters.severity.toUpperCase() }),
        ...(filters.dateFrom && filters.dateTo && {
          createdAt: {
            gte: filters.dateFrom,
            lte: filters.dateTo
          }
        })
      };

      const events = await (this.prisma as any).auditLog.findMany({
        where: whereClause,
        include: {
          user: {
            select: { id: true, name: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return events;
    } catch (error) {
      console.error('Failed to fetch audit events:', error);
      return [];
    }
  }

  async getSecurityMetrics(companyId: string, timeRange: string = '24h'): Promise<SecurityMetrics> {
    try {
      // Parse time range
      const now = new Date();
      let hoursBack = 24;

      if (timeRange.endsWith('h')) {
        hoursBack = parseInt(timeRange.replace('h', ''));
      } else if (timeRange.endsWith('d')) {
        hoursBack = parseInt(timeRange.replace('d', '')) * 24;
      }

      const startDate = new Date(now.getTime() - hoursBack * 60 * 60 * 1000);

      const events = await (this.prisma as any).auditLog.findMany({
        where: {
          companyId,
          createdAt: { gte: startDate }
        },
        select: {
          action: true,
          severity: true,
          userId: true
        }
      });

      // Calculate metrics
      const metrics: SecurityMetrics = {
        totalEvents: events.length,
        failedLogins: events.filter((e: any) => e.action === 'failed_login').length,
        permissionDenials: events.filter((e: any) => e.action === 'permission_denied').length,
        criticalEvents: events.filter((e: any) => e.severity === 'CRITICAL').length,
        suspiciousActivities: events.filter((e: any) => e.action === 'suspicious_activity').length,
        uniqueUsers: new Set(events.map((e: any) => e.userId)).size,
        topActions: [],
        timeRange
      };

      // Calculate top actions
      const actionCounts: Record<string, number> = {};
      events.forEach((event: any)    => {
        actionCounts[event.action] = (actionCounts[event.action] || 0) + 1;
      });

      metrics.topActions = Object.entries(actionCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([action, count]) => ({ action, count }));

      return metrics;
    } catch (error) {
      console.error('Failed to get security metrics:', error);
      return {
        totalEvents: 0,
        failedLogins: 0,
        permissionDenials: 0,
        criticalEvents: 0,
        suspiciousActivities: 0,
        uniqueUsers: 0,
        topActions: [],
        timeRange
      };
    }
  }

  async logSecurityEvent(
    companyId: string,
    userId: string | null,
    action: string,
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
    details: any = {},
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    if (!userId) return;

    await this.logAuditEvent({
      userId,
      companyId,
      action,
      resource: 'security',
      severity,
      details,
      ipAddress,
      userAgent
    });
  }
}

// Singleton instance factory
let auditServiceInstance: AuditService | null = null;

export function getAuditService(prisma: PrismaClient): AuditService {
  if (!auditServiceInstance) {
    auditServiceInstance = new AuditService(prisma);
  }
  return auditServiceInstance;
}

export { AuditService, type AuditEvent, type SecurityMetrics, type AuditFilters };
