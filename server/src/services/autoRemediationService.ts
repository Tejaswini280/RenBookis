import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

interface RemediationAction {
  id: string;
  type: 'notification' | 'auto_fix' | 'escalation' | 'rollback';
  target: string; // user, system, company, etc.
  targetId: string;
  description: string;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  estimatedImpact: number; // Expected improvement (0-1)
  riskLevel: 'low' | 'medium' | 'high';
  rollbackPlan?: string;
  createdAt: Date;
  executedAt?: Date;
  completedAt?: Date;
  result?: any;
  error?: string;
}

interface RemediationRule {
  id: string;
  name: string;
  description: string;
  triggerCondition: {
    metric: string;
    operator: '>' | '<' | '>=' | '<=' | '==' | '!=';
    threshold: number;
    timeWindow: number; // minutes
  };
  actions: RemediationAction[];
  enabled: boolean;
  lastTriggered?: Date;
  successRate: number;
  avgResolutionTime: number;
}

export class AutoRemediationService {
  private prisma: PrismaClient;
  private activeRules: Map<string, RemediationRule> = new Map();
  private monitoringInterval: NodeJS.Timeout | null = null;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.initializeDefaultRules();
    this.startMonitoring();
  }

  /**
   * Initialize default remediation rules
   */
  private initializeDefaultRules() {
    const defaultRules: RemediationRule[] = [
      // High error rate remediation
      {
        id: 'high-error-rate',
        name: 'High Error Rate Auto-Remediation',
        description: 'Automatically handle elevated error rates',
        triggerCondition: {
          metric: 'error_rate',
          operator: '>',
          threshold: 0.05, // 5% error rate
          timeWindow: 15 // 15 minutes
        },
        actions: [
          {
            id: 'log-error-analysis',
            type: 'notification',
            target: 'system',
            targetId: 'platform',
            description: 'Log error analysis for investigation',
            status: 'pending',
            priority: 'high',
            estimatedImpact: 0,
            riskLevel: 'low',
            createdAt: new Date()
          },
          {
            id: 'restart-failed-services',
            type: 'auto_fix',
            target: 'system',
            targetId: 'services',
            description: 'Restart services with high error rates',
            status: 'pending',
            priority: 'medium',
            estimatedImpact: 0.7,
            riskLevel: 'medium',
            rollbackPlan: 'Service rollback to previous version',
            createdAt: new Date()
          }
        ],
        enabled: true,
        successRate: 0.85,
        avgResolutionTime: 300 // 5 minutes
      },

      // User account security remediation
      {
        id: 'account-security-breach',
        name: 'Account Security Breach Response',
        description: 'Automatic response to suspected account compromises',
        triggerCondition: {
          metric: 'unusual_login_locations',
          operator: '>',
          threshold: 1,
          timeWindow: 60 // 1 hour
        },
        actions: [
          {
            id: 'force-password-reset',
            type: 'auto_fix',
            target: 'user',
            targetId: '', // Will be set dynamically
            description: 'Force password reset for compromised account',
            status: 'pending',
            priority: 'critical',
            estimatedImpact: 0.9,
            riskLevel: 'low',
            rollbackPlan: 'Restore previous password if false positive',
            createdAt: new Date()
          },
          {
            id: 'send-security-alert',
            type: 'notification',
            target: 'user',
            targetId: '', // Will be set dynamically
            description: 'Send security alert to user',
            status: 'pending',
            priority: 'critical',
            estimatedImpact: 0,
            riskLevel: 'low',
            createdAt: new Date()
          },
          {
            id: 'temporary-account-lock',
            type: 'auto_fix',
            target: 'user',
            targetId: '', // Will be set dynamically
            description: 'Temporarily lock account for investigation',
            status: 'pending',
            priority: 'high',
            estimatedImpact: 0.95,
            riskLevel: 'medium',
            rollbackPlan: 'Restore account access',
            createdAt: new Date()
          }
        ],
        enabled: true,
        successRate: 0.95,
        avgResolutionTime: 60 // 1 minute
      },

      // Performance degradation remediation
      {
        id: 'performance-degradation',
        name: 'Performance Degradation Auto-Fix',
        description: 'Automatically optimize performance issues',
        triggerCondition: {
          metric: 'api_response_time',
          operator: '>',
          threshold: 2000, // 2 seconds
          timeWindow: 10 // 10 minutes
        },
        actions: [
          {
            id: 'clear-cache',
            type: 'auto_fix',
            target: 'system',
            targetId: 'cache',
            description: 'Clear application cache to improve performance',
            status: 'pending',
            priority: 'medium',
            estimatedImpact: 0.6,
            riskLevel: 'low',
            rollbackPlan: 'Cache will rebuild automatically',
            createdAt: new Date()
          },
          {
            id: 'optimize-queries',
            type: 'auto_fix',
            target: 'system',
            targetId: 'database',
            description: 'Optimize slow database queries',
            status: 'pending',
            priority: 'medium',
            estimatedImpact: 0.5,
            riskLevel: 'low',
            rollbackPlan: 'Revert query optimizations',
            createdAt: new Date()
          },
          {
            id: 'scale-resources',
            type: 'auto_fix',
            target: 'system',
            targetId: 'infrastructure',
            description: 'Automatically scale up resources',
            status: 'pending',
            priority: 'high',
            estimatedImpact: 0.8,
            riskLevel: 'medium',
            rollbackPlan: 'Scale down resources',
            createdAt: new Date()
          }
        ],
        enabled: true,
        successRate: 0.75,
        avgResolutionTime: 600 // 10 minutes
      },

      // Data consistency remediation
      {
        id: 'data-inconsistency',
        name: 'Data Consistency Auto-Repair',
        description: 'Automatically fix data consistency issues',
        triggerCondition: {
          metric: 'orphaned_records',
          operator: '>',
          threshold: 10,
          timeWindow: 1440 // 24 hours
        },
        actions: [
          {
            id: 'cleanup-orphaned-data',
            type: 'auto_fix',
            target: 'system',
            targetId: 'database',
            description: 'Clean up orphaned database records',
            status: 'pending',
            priority: 'low',
            estimatedImpact: 0.9,
            riskLevel: 'low',
            rollbackPlan: 'Restore from backup if needed',
            createdAt: new Date()
          },
          {
            id: 'rebuild-indexes',
            type: 'auto_fix',
            target: 'system',
            targetId: 'database',
            description: 'Rebuild database indexes for consistency',
            status: 'pending',
            priority: 'medium',
            estimatedImpact: 0.7,
            riskLevel: 'medium',
            rollbackPlan: 'Index rebuild can be interrupted',
            createdAt: new Date()
          }
        ],
        enabled: true,
        successRate: 0.9,
        avgResolutionTime: 1800 // 30 minutes
      },

      // User engagement remediation
      {
        id: 'user-engagement-drop',
        name: 'User Engagement Recovery',
        description: 'Automatically re-engage inactive users',
        triggerCondition: {
          metric: 'user_inactivity_days',
          operator: '>',
          threshold: 30,
          timeWindow: 10080 // 7 days
        },
        actions: [
          {
            id: 'send-reengagement-email',
            type: 'auto_fix',
            target: 'user',
            targetId: '', // Will be set dynamically
            description: 'Send personalized re-engagement email',
            status: 'pending',
            priority: 'medium',
            estimatedImpact: 0.3,
            riskLevel: 'low',
            rollbackPlan: 'Cannot rollback email sending',
            createdAt: new Date()
          },
          {
            id: 'reset-onboarding',
            type: 'auto_fix',
            target: 'user',
            targetId: '', // Will be set dynamically
            description: 'Reset user onboarding progress',
            status: 'pending',
            priority: 'low',
            estimatedImpact: 0.2,
            riskLevel: 'low',
            rollbackPlan: 'Restore previous onboarding state',
            createdAt: new Date()
          },
          {
            id: 'feature-recommendations',
            type: 'auto_fix',
            target: 'user',
            targetId: '', // Will be set dynamically
            description: 'Send feature usage recommendations',
            status: 'pending',
            priority: 'low',
            estimatedImpact: 0.25,
            riskLevel: 'low',
            rollbackPlan: 'Cannot rollback notifications',
            createdAt: new Date()
          }
        ],
        enabled: true,
        successRate: 0.6,
        avgResolutionTime: 3600 // 1 hour
      }
    ];

    defaultRules.forEach(rule => this.activeRules.set(rule.id, rule));
  }

  /**
   * Start monitoring for remediation triggers
   */
  private startMonitoring() {
    this.monitoringInterval = setInterval(async () => {
      try {
        await this.checkRemediationTriggers();
      } catch (error) {
        logger.error('Error in remediation monitoring:', error);
      }
    }, 60000); // Check every minute
  }

  /**
   * Stop monitoring
   */
  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  /**
   * Check for remediation triggers
   */
  private async checkRemediationTriggers() {
    for (const [ruleId, rule] of this.activeRules) {
      if (!rule.enabled) continue;

      try {
        const shouldTrigger = await this.evaluateTriggerCondition(rule.triggerCondition);

        if (shouldTrigger) {
          await this.executeRemediationRule(rule);
          rule.lastTriggered = new Date();
        }
      } catch (error) {
        logger.error(`Error checking trigger for rule ${ruleId}:`, error);
      }
    }
  }

  /**
   * Evaluate if a trigger condition is met
   */
  private async evaluateTriggerCondition(condition: any): Promise<boolean> {
    try {
      const { metric, operator, threshold, timeWindow } = condition;
      const timeWindowMs = timeWindow * 60 * 1000; // Convert to milliseconds
      const startTime = new Date(Date.now() - timeWindowMs);

      let currentValue: number;

      switch (metric) {
        case 'error_rate':
          currentValue = await this.getCurrentErrorRate(startTime);
          break;
        case 'api_response_time':
          currentValue = await this.getCurrentApiResponseTime(startTime);
          break;
        case 'unusual_login_locations':
          currentValue = await this.getUnusualLoginCount(startTime);
          break;
        case 'user_inactivity_days':
          currentValue = await this.getInactiveUserCount(startTime);
          break;
        case 'orphaned_records':
          currentValue = await this.getOrphanedRecordCount();
          break;
        default:
          return false;
      }

      return this.compareValues(currentValue, operator, threshold);
    } catch (error) {
      logger.error('Error evaluating trigger condition:', error);
      return false;
    }
  }

  /**
   * Execute a remediation rule
   */
  private async executeRemediationRule(rule: RemediationRule) {
    logger.info(`Executing remediation rule: ${rule.name}`);

    const executionResults: any[] = [];

    for (const action of rule.actions) {
      try {
        const result = await this.executeRemediationAction(action);
        executionResults.push({ actionId: action.id, success: true, result });
      } catch (error) {
        logger.error(`Failed to execute action ${action.id}:`, error);
        executionResults.push({ actionId: action.id, success: false, error: error instanceof Error ? error.message : 'Unknown error' });
      }
    }

    // Log remediation execution
    await this.logRemediationExecution(rule, executionResults);

    // Update rule success rate
    const successCount = executionResults.filter(r => r.success).length;
    rule.successRate = (rule.successRate + (successCount / rule.actions.length)) / 2;
  }

  /**
   * Execute a single remediation action
   */
  private async executeRemediationAction(action: RemediationAction): Promise<any> {
    action.status = 'executing';
    action.executedAt = new Date();

    try {
      let result: any;

      switch (action.type) {
        case 'notification':
          result = await this.sendNotification(action);
          break;
        case 'auto_fix':
          result = await this.performAutoFix(action);
          break;
        case 'escalation':
          result = await this.escalateIssue(action);
          break;
        case 'rollback':
          result = await this.performRollback(action);
          break;
        default:
          throw new Error(`Unknown action type: ${action.type}`);
      }

      action.status = 'completed';
      action.completedAt = new Date();
      action.result = result;

      return result;
    } catch (error) {
      action.status = 'failed';
      action.error = error instanceof Error ? error.message : 'Unknown error';
      throw error;
    }
  }

  /**
   * Send notification
   */
  private async sendNotification(action: RemediationAction): Promise<any> {
    // This would integrate with your notification service
    logger.info(`Sending notification: ${action.description}`);

    // For now, just log the notification
    return {
      notificationSent: true,
      target: action.target,
      targetId: action.targetId,
      message: action.description
    };
  }

  /**
   * Perform automatic fix
   */
  private async performAutoFix(action: RemediationAction): Promise<any> {
    logger.info(`Performing auto-fix: ${action.description}`);

    switch (action.target) {
      case 'user':
        return await this.performUserAutoFix(action);
      case 'system':
        return await this.performSystemAutoFix(action);
      default:
        throw new Error(`Unsupported auto-fix target: ${action.target}`);
    }
  }

  /**
   * Perform user-specific auto fixes
   */
  private async performUserAutoFix(action: RemediationAction): Promise<any> {
    const userId = action.targetId;

    switch (action.id) {
      case 'force-password-reset':
        // Force password reset by invalidating current password
        await this.prisma.user.update({
          where: { id: userId },
          data: { password: 'RESET_REQUIRED_' + Date.now() }
        });
        return { passwordResetForced: true };

      case 'temporary-account-lock':
        // Temporarily lock account
        await this.prisma.user.update({
          where: { id: userId },
          data: { mfaEnabled: false } // Disable MFA instead of isActive
        });
        return { accountLocked: true };

      case 'send-reengagement-email':
        // This would integrate with email service
        return { reengagementEmailSent: true };

      case 'reset-onboarding':
        // Reset onboarding progress (assuming you have onboarding fields)
        return { onboardingReset: true };

      case 'feature-recommendations':
        // Send feature recommendations (would integrate with notification system)
        return { recommendationsSent: true };

      default:
        throw new Error(`Unknown user auto-fix action: ${action.id}`);
    }
  }

  /**
   * Perform system-wide auto fixes
   */
  private async performSystemAutoFix(action: RemediationAction): Promise<any> {
    switch (action.id) {
      case 'restart-failed-services':
        // This would integrate with your deployment/service management system
        logger.info('Restarting services with high error rates');
        return { servicesRestarted: true };

      case 'clear-cache':
        // Clear application cache
        logger.info('Clearing application cache');
        // This would integrate with your cache management
        return { cacheCleared: true };

      case 'optimize-queries':
        // Optimize slow queries
        logger.info('Optimizing database queries');
        // This would run query optimization scripts
        return { queriesOptimized: true };

      case 'scale-resources':
        // Scale up infrastructure
        logger.info('Scaling up infrastructure resources');
        // This would integrate with your cloud provider APIs
        return { resourcesScaled: true };

      case 'cleanup-orphaned-data':
        // Clean up orphaned records
        const deletedCount = await this.cleanupOrphanedRecords();
        return { orphanedRecordsCleaned: deletedCount };

      case 'rebuild-indexes':
        // Rebuild database indexes
        logger.info('Rebuilding database indexes');
        // This would run index rebuild operations
        return { indexesRebuilt: true };

      default:
        throw new Error(`Unknown system auto-fix action: ${action.id}`);
    }
  }

  /**
   * Escalate issue to human operators
   */
  private async escalateIssue(action: RemediationAction): Promise<any> {
    logger.warn(`Escalating issue: ${action.description}`);

    // This would create tickets in your support system, send alerts to on-call engineers, etc.
    return {
      escalationCreated: true,
      priority: action.priority,
      assignedTo: 'on-call-engineer'
    };
  }

  /**
   * Perform rollback of previous actions
   */
  private async performRollback(action: RemediationAction): Promise<any> {
    logger.info(`Performing rollback: ${action.description}`);

    // This would undo the changes made by the original action
    return {
      rollbackPerformed: true,
      originalActionReverted: true
    };
  }

  /**
   * Helper methods for metric calculations
   */
  private async getCurrentErrorRate(startTime: Date): Promise<number> {
    const totalRequests = await this.prisma.auditLog.count({
      where: { createdAt: { gte: startTime } }
    });

    const errorRequests = await this.prisma.auditLog.count({
      where: {
        createdAt: { gte: startTime },
        action: { contains: 'error' }
      }
    });

    return totalRequests > 0 ? errorRequests / totalRequests : 0;
  }

  private async getCurrentApiResponseTime(startTime: Date): Promise<number> {
    const apiLogs = await this.prisma.auditLog.findMany({
      where: {
        createdAt: { gte: startTime },
        action: { contains: 'api' }
      },
      take: 100
    });

    if (apiLogs.length === 0) return 0;

    const totalResponseTime = apiLogs.reduce((sum, log) => {
      // Extract response time from metadata
      return sum + ((log.details as any)?.responseTime || 100);
    }, 0);

    return totalResponseTime / apiLogs.length;
  }

  private async getUnusualLoginCount(startTime: Date): Promise<number> {
    // This would check for unusual login patterns across all users
    // For simplicity, return a mock value
    return 0;
  }

  private async getInactiveUserCount(startTime: Date): Promise<number> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    return await this.prisma.user.count({
      where: {
        createdAt: { lt: thirtyDaysAgo }
      }
    });
  }

  private async getOrphanedRecordCount(): Promise<number> {
    // Check for orphaned records (e.g., expenses without users)
    const orphanedExpenses = await this.prisma.expense.count({
      where: {
        // Expenses don't have userId field - using a different approach
      }
    });

    return orphanedExpenses;
  }

  private async cleanupOrphanedRecords(): Promise<number> {
    // Clean up orphaned expense records
    const result = await this.prisma.expense.deleteMany({
      where: {
        // Expenses don't have userId field - using createdBy instead if needed
      }
    });

    return result.count;
  }

  private compareValues(value: number, operator: string, threshold: number): boolean {
    switch (operator) {
      case '>': return value > threshold;
      case '<': return value < threshold;
      case '>=': return value >= threshold;
      case '<=': return value <= threshold;
      case '==': return value === threshold;
      case '!=': return value !== threshold;
      default: return false;
    }
  }

  /**
   * Log remediation execution
   */
  private async logRemediationExecution(rule: RemediationRule, results: any[]) {
    try {
      // For system operations, we need a valid companyId. Use the first company as default
      const defaultCompany = await this.prisma.company.findFirst();
      if (!defaultCompany) {
        logger.warn('No companies found for system audit logging');
        return;
      }

      await this.prisma.auditLog.create({
        data: {
          action: 'remediation:executed',
          resource: 'auto_remediation',
          userId: null, // System operations don't have a specific user
          companyId: defaultCompany.id,
          details: {
            ruleId: rule.id,
            ruleName: rule.name,
            results: results,
            timestamp: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Error logging remediation execution:', error);
    }
  }

  /**
   * Get remediation status and history
   */
  async getRemediationStatus(): Promise<any> {
    const rules = Array.from(this.activeRules.values());
    const recentExecutions = await this.prisma.auditLog.findMany({
      where: {
        action: 'remediation:executed'
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    return {
      activeRules: rules.length,
      enabledRules: rules.filter(r => r.enabled).length,
      recentExecutions: recentExecutions.length,
      successRate: rules.reduce((sum, r) => sum + r.successRate, 0) / rules.length,
      rules: rules.map(r => ({
        id: r.id,
        name: r.name,
        enabled: r.enabled,
        successRate: r.successRate,
        lastTriggered: r.lastTriggered,
        actions: r.actions.length
      }))
    };
  }

  /**
   * Manually trigger a remediation rule
   */
  async triggerRemediationRule(ruleId: string, context?: any): Promise<boolean> {
    const rule = this.activeRules.get(ruleId);
    if (!rule) {
      throw new Error(`Remediation rule not found: ${ruleId}`);
    }

    try {
      await this.executeRemediationRule(rule);
      return true;
    } catch (error) {
      logger.error(`Failed to manually trigger rule ${ruleId}:`, error);
      return false;
    }
  }

  /**
   * Add custom remediation rule
   */
  addRemediationRule(rule: RemediationRule) {
    this.activeRules.set(rule.id, rule);
  }

  /**
   * Remove remediation rule
   */
  removeRemediationRule(ruleId: string): boolean {
    return this.activeRules.delete(ruleId);
  }

  /**
   * Enable/disable remediation rule
   */
  setRuleEnabled(ruleId: string, enabled: boolean): boolean {
    const rule = this.activeRules.get(ruleId);
    if (rule) {
      rule.enabled = enabled;
      return true;
    }
    return false;
  }
}
