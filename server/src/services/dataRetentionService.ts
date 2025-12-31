import { PrismaClient } from '@prisma/client';

export class DataRetentionService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Clean up old session data based on retention policies
   * - Sessions older than 7 years are deleted (GDPR requirement)
   * - Audit logs older than 7 years are deleted
   */
  async cleanupExpiredData(): Promise<{
    sessionsDeleted: number;
    auditLogsDeleted: number;
    consentsRevoked: number;
  }> {
    const sevenYearsAgo = new Date();
    sevenYearsAgo.setFullYear(sevenYearsAgo.getFullYear() - 7);

    const results = {
      sessionsDeleted: 0,
      auditLogsDeleted: 0,
      consentsRevoked: 0,
    };

    // Delete old user sessions
    const sessionResult = await this.prisma.userSession.deleteMany({
      where: {
        loginTime: {
          lt: sevenYearsAgo,
        },
      },
    });
    results.sessionsDeleted = sessionResult.count;

    // Delete old audit logs
    const auditResult = await this.prisma.auditLog.deleteMany({
      where: {
        createdAt: {
          lt: sevenYearsAgo,
        },
      },
    });
    results.auditLogsDeleted = auditResult.count;

    // Revoke old consents that haven't been renewed
    const consentResult = await this.prisma.userConsent.updateMany({
      where: {
        consented: true,
        consentedAt: {
          lt: sevenYearsAgo,
        },
      },
      data: {
        consented: false,
        revokedAt: new Date(),
      },
    });
    results.consentsRevoked = consentResult.count;

    return results;
  }

  /**
   * Anonymize data for users who have requested deletion
   * This replaces personal data with hashed/anonymized versions
   */
  async processDeletionRequests(): Promise<{
    usersAnonymized: number;
    sessionsAnonymized: number;
  }> {
    const results = {
      usersAnonymized: 0,
      sessionsAnonymized: 0,
    };

    // Find users who have requested deletion (via audit logs)
    const deletionRequests = await this.prisma.auditLog.findMany({
      where: {
        action: 'gdpr:deletion_requested',
        createdAt: {
          // Process requests older than 30 days
          lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        },
      },
      select: {
        userId: true,
      },
      distinct: ['userId'],
    });

    for (const request of deletionRequests) {
      try {
        // Check if user has confirmed deletion (you might want to add a confirmation mechanism)
        const confirmations = await this.prisma.auditLog.findMany({
          where: {
            userId: request.userId,
            action: 'gdpr:deletion_confirmed',
            createdAt: {
              gt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Within last 30 days
            },
          },
        });

        if (confirmations.length > 0) {
          // Anonymize user data
          await this.anonymizeUserData(request.userId as string);
          results.usersAnonymized++;
        }
      } catch (error) {
        console.error(`Failed to process deletion for user ${request.userId}:`, error);
      }
    }

    return results;
  }

  /**
   * Anonymize user data while preserving necessary records for compliance
   */
  private async anonymizeUserData(userId: string): Promise<void> {
    // Generate anonymous identifiers
    const anonymousId = `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Update user record with anonymized data
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: `Anonymous User ${anonymousId}`,
        email: `anonymous${anonymousId}@deleted.local`,
        // Keep the record but remove personal data
      },
    });

    // Anonymize session data (remove sensitive location/device info)
    await this.prisma.userSession.updateMany({
      where: { userId },
      data: {
        ipAddress: 'anonymized',
        geoLocation: undefined,
        endGeoLocation: undefined,
        deviceInfo: undefined,
        userAgent: 'anonymized',
      },
    });

    // Remove all consents
    await this.prisma.userConsent.deleteMany({
      where: { userId },
    });

    // Log the anonymization
    await this.prisma.auditLog.create({
      data: {
        userId,
        companyId: 'system', // You'll need to get the actual company ID
        action: 'gdpr:data_anonymized',
        resource: 'user_data',
        severity: 'CRITICAL',
        details: {
          anonymizedId: anonymousId,
          anonymizedAt: new Date().toISOString(),
        },
        ipAddress: 'system',
        userAgent: 'data-retention-service',
      },
    });
  }

  /**
   * Get data retention statistics
   */
  async getRetentionStats(): Promise<{
    totalSessions: number;
    sessionsOlderThan7Years: number;
    totalAuditLogs: number;
    auditLogsOlderThan7Years: number;
    pendingDeletionRequests: number;
  }> {
    const sevenYearsAgo = new Date();
    sevenYearsAgo.setFullYear(sevenYearsAgo.getFullYear() - 7);

    const [
      totalSessions,
      sessionsOlderThan7Years,
      totalAuditLogs,
      auditLogsOlderThan7Years,
      pendingDeletionRequests,
    ] = await Promise.all([
      this.prisma.userSession.count(),
      this.prisma.userSession.count({
        where: { loginTime: { lt: sevenYearsAgo } },
      }),
      this.prisma.auditLog.count(),
      this.prisma.auditLog.count({
        where: { createdAt: { lt: sevenYearsAgo } },
      }),
      this.prisma.auditLog.count({
        where: {
          action: 'gdpr:deletion_requested',
          createdAt: {
            lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    return {
      totalSessions,
      sessionsOlderThan7Years,
      totalAuditLogs,
      auditLogsOlderThan7Years,
      pendingDeletionRequests,
    };
  }

  /**
   * Run all retention cleanup tasks
   */
  async runRetentionCleanup(): Promise<{
    cleanup: Awaited<ReturnType<DataRetentionService['cleanupExpiredData']>>;
    deletions: Awaited<ReturnType<DataRetentionService['processDeletionRequests']>>;
  }> {
    console.log('Starting data retention cleanup...');

    const cleanup = await this.cleanupExpiredData();
    const deletions = await this.processDeletionRequests();

    console.log('Data retention cleanup completed:', { cleanup, deletions });

    return { cleanup, deletions };
  }
}
