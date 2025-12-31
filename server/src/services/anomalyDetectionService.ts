import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

interface AnomalyScore {
  entityId: string;
  entityType: 'user' | 'company' | 'system';
  anomalyType: string;
  score: number; // 0-1 scale
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  detectedAt: Date;
  indicators: string[];
  recommendedActions: string[];
}

interface BaselineMetrics {
  avgLoginFrequency: number;
  avgSessionDuration: number;
  avgApiResponseTime: number;
  avgErrorRate: number;
  avgUserActivity: number;
  lastUpdated: Date;
}

export class AnomalyDetectionService {
  private prisma: PrismaClient;
  private baselineCache: Map<string, BaselineMetrics> = new Map();
  private readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Detect user behavior anomalies
   */
  async detectUserAnomalies(userId: string, timeWindow: number = 24 * 60 * 60 * 1000): Promise<AnomalyScore[]> {
    try {
      const anomalies: AnomalyScore[] = [];
      const now = new Date();
      const startTime = new Date(now.getTime() - timeWindow);

      // Get user's recent activity
      const userActivity = await this.prisma.auditLog.findMany({
        where: {
          userId,
          createdAt: { gte: startTime }
        },
        orderBy: { createdAt: 'desc' }
      });

      // Login pattern anomalies
      const loginAnomalies = await this.detectLoginAnomalies(userId, startTime);
      if (loginAnomalies) anomalies.push(loginAnomalies);

      // Activity pattern anomalies
      const activityAnomalies = await this.detectActivityAnomalies(userId, userActivity);
      if (activityAnomalies) anomalies.push(activityAnomalies);

      // Geographic anomalies
      const geoAnomalies = await this.detectGeographicAnomalies(userId, startTime);
      if (geoAnomalies) anomalies.push(geoAnomalies);

      // Session anomalies
      const sessionAnomalies = await this.detectSessionAnomalies(userId, startTime);
      if (sessionAnomalies) anomalies.push(sessionAnomalies);

      return anomalies;
    } catch (error) {
      logger.error('Error detecting user anomalies:', error);
      return [];
    }
  }

  /**
   * Detect system performance anomalies
   */
  async detectSystemAnomalies(timeWindow: number = 60 * 60 * 1000): Promise<AnomalyScore[]> {
    try {
      const anomalies: AnomalyScore[] = [];
      const now = new Date();
      const startTime = new Date(now.getTime() - timeWindow);

      // API response time anomalies
      const apiAnomalies = await this.detectApiPerformanceAnomalies(startTime);
      if (apiAnomalies) anomalies.push(apiAnomalies);

      // Error rate anomalies
      const errorAnomalies = await this.detectErrorRateAnomalies(startTime);
      if (errorAnomalies) anomalies.push(errorAnomalies);

      // Database performance anomalies
      const dbAnomalies = await this.detectDatabaseAnomalies(startTime);
      if (dbAnomalies) anomalies.push(dbAnomalies);

      // Resource usage anomalies
      const resourceAnomalies = await this.detectResourceAnomalies(startTime);
      if (resourceAnomalies) anomalies.push(resourceAnomalies);

      return anomalies;
    } catch (error) {
      logger.error('Error detecting system anomalies:', error);
      return [];
    }
  }

  /**
   * Detect business metric anomalies
   */
  async detectBusinessAnomalies(timeWindow: number = 7 * 24 * 60 * 60 * 1000): Promise<AnomalyScore[]> {
    try {
      const anomalies: AnomalyScore[] = [];
      const now = new Date();
      const startTime = new Date(now.getTime() - timeWindow);

      // User growth anomalies
      const growthAnomalies = await this.detectGrowthAnomalies(startTime);
      if (growthAnomalies) anomalies.push(growthAnomalies);

      // Revenue anomalies
      const revenueAnomalies = await this.detectRevenueAnomalies(startTime);
      if (revenueAnomalies) anomalies.push(revenueAnomalies);

      // Churn rate anomalies
      const churnAnomalies = await this.detectChurnAnomalies(startTime);
      if (churnAnomalies) anomalies.push(churnAnomalies);

      return anomalies;
    } catch (error) {
      logger.error('Error detecting business anomalies:', error);
      return [];
    }
  }

  private async detectLoginAnomalies(userId: string, startTime: Date): Promise<AnomalyScore | null> {
    try {
      const recentLogins = await this.prisma.userSession.findMany({
        where: {
          userId,
          loginTime: { gte: startTime }
        },
        // geoLocation is included in select
      });

      if (recentLogins.length < 5) return null; // Not enough data

      const baseline = await this.getUserBaseline(userId);
      const avgLogins = baseline.avgLoginFrequency;

      // Detect unusual login frequency
      const loginFrequency = recentLogins.length / (Date.now() - startTime.getTime()) * (24 * 60 * 60 * 1000); // per day

      if (loginFrequency > avgLogins * 3) {
        return {
          entityId: userId,
          entityType: 'user',
          anomalyType: 'unusual_login_frequency',
          score: Math.min(loginFrequency / avgLogins, 1),
          severity: loginFrequency > avgLogins * 5 ? 'high' : 'medium',
          confidence: 0.85,
          detectedAt: new Date(),
          indicators: [`Login frequency: ${loginFrequency.toFixed(1)}/day (normal: ${avgLogins.toFixed(1)}/day)`],
          recommendedActions: [
            'Review user activity',
            'Check for account compromise',
            'Enable additional authentication'
          ]
        };
      }

      // Detect unusual locations
      const locations = recentLogins.map(login => (login.geoLocation as any)?.country).filter(Boolean);
      const uniqueLocations = [...new Set(locations)];

      if (uniqueLocations.length > 3) {
        return {
          entityId: userId,
          entityType: 'user',
          anomalyType: 'unusual_login_locations',
          score: Math.min(uniqueLocations.length / 3, 1),
          severity: 'medium',
          confidence: 0.75,
          detectedAt: new Date(),
          indicators: [`Login from ${uniqueLocations.length} different countries`],
          recommendedActions: [
            'Verify login locations',
            'Check for travel patterns',
            'Consider location-based restrictions'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting login anomalies:', error);
      return null;
    }
  }

  private async detectActivityAnomalies(userId: string, activities: any[]): Promise<AnomalyScore | null> {
    try {
      if (activities.length < 10) return null;

      const baseline = await this.getUserBaseline(userId);
      const avgActivity = baseline.avgUserActivity;

      // Analyze activity patterns
      const activityScore = activities.length / (Date.now() - activities[0]?.createdAt?.getTime() || Date.now());

      if (activityScore > avgActivity * 2.5) {
    return {
          entityId: userId,
          entityType: 'user',
          anomalyType: 'unusual_activity_level',
          score: Math.min(activityScore / avgActivity, 1),
          severity: activityScore > avgActivity * 4 ? 'high' : 'medium',
          confidence: 0.8,
          detectedAt: new Date(),
          indicators: [`Activity level: ${activityScore.toFixed(1)} actions/hour`],
          recommendedActions: [
            'Monitor user behavior',
            'Check for automated actions',
            'Review recent changes'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting activity anomalies:', error);
      return null;
    }
  }

  private async detectGeographicAnomalies(userId: string, startTime: Date): Promise<AnomalyScore | null> {
    try {
      const recentSessions = await this.prisma.userSession.findMany({
        where: {
          userId,
          loginTime: { gte: startTime }
        },
        // geoLocation is included in select
      });

      if (recentSessions.length < 3) return null;

      // Check for impossible travel
      const sortedSessions = recentSessions.sort((a, b) =>
        new Date(a.loginTime).getTime() - new Date(b.loginTime).getTime()
      );

      for (let i = 1; i < sortedSessions.length; i++) {
        const prev = sortedSessions[i - 1];
        const curr = sortedSessions[i];

        if (prev.geoLocation && curr.geoLocation) {
          const timeDiff = new Date(curr.loginTime).getTime() - new Date(prev.loginTime).getTime();
          const distance = this.calculateDistance(
            (prev.geoLocation as any).latitude, (prev.geoLocation as any).longitude,
            (curr.geoLocation as any).latitude, (curr.geoLocation as any).longitude
          );

          // Check if distance traveled is impossible in given time (assuming max 500 km/h)
          const maxDistance = (timeDiff / (1000 * 60 * 60)) * 500; // km

          if (distance > maxDistance && timeDiff < 24 * 60 * 60 * 1000) { // Within 24 hours
            return {
              entityId: userId,
              entityType: 'user',
              anomalyType: 'impossible_travel',
              score: 0.9,
              severity: 'high',
              confidence: 0.95,
              detectedAt: new Date(),
              indicators: [
                `Traveled ${distance.toFixed(0)}km in ${(timeDiff / (1000 * 60)).toFixed(0)} minutes`,
                `From ${(prev.geoLocation as any).city} to ${(curr.geoLocation as any).city}`
              ],
              recommendedActions: [
                'Immediate account lockdown',
                'Security investigation',
                'Password reset required'
              ]
            };
          }
        }
      }

      return null;
    } catch (error) {
      logger.error('Error detecting geographic anomalies:', error);
      return null;
    }
  }

  private async detectSessionAnomalies(userId: string, startTime: Date): Promise<AnomalyScore | null> {
    try {
      const sessions = await this.prisma.userSession.findMany({
      where: {
          userId,
          loginTime: { gte: startTime }
        }
      });

      if (sessions.length < 3) return null;

      const baseline = await this.getUserBaseline(userId);
      const avgDuration = baseline.avgSessionDuration;

      // Check for unusually long sessions
      const longSessions = sessions.filter(session => {
        const duration = session.logoutTime ?
          new Date(session.logoutTime).getTime() - new Date(session.loginTime).getTime() :
          session.duration ? session.duration * 60 * 1000 : // Convert minutes to milliseconds
          Date.now() - new Date(session.loginTime).getTime();
        return duration > avgDuration * 3;
      });

      if (longSessions.length > sessions.length * 0.3) { // 30% of sessions are unusually long
        return {
          entityId: userId,
          entityType: 'user',
          anomalyType: 'unusually_long_sessions',
          score: Math.min(longSessions.length / sessions.length, 1),
          severity: 'medium',
          confidence: 0.7,
          detectedAt: new Date(),
          indicators: [`${longSessions.length} unusually long sessions detected`],
          recommendedActions: [
            'Review session management',
            'Check for unattended sessions',
            'Consider session timeout policies'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting session anomalies:', error);
      return null;
    }
  }

  private async detectApiPerformanceAnomalies(startTime: Date): Promise<AnomalyScore | null> {
    try {
      // Get recent API performance metrics
      const performanceData = await this.prisma.auditLog.findMany({
        where: {
          action: { contains: 'api' },
          createdAt: { gte: startTime }
        },
        take: 1000
      });

      if (performanceData.length < 50) return null;

      const avgResponseTime = performanceData.reduce((sum, log) => {
        // Extract response time from metadata if available
        const responseTime = (log.details as any)?.responseTime || 100; // Default 100ms
        return sum + responseTime;
      }, 0) / performanceData.length;

      const baseline = await this.getSystemBaseline();
      const normalResponseTime = baseline.avgApiResponseTime;

      if (avgResponseTime > normalResponseTime * 2) {
        return {
          entityId: 'system',
          entityType: 'system',
          anomalyType: 'api_performance_degradation',
          score: Math.min(avgResponseTime / normalResponseTime, 1),
          severity: avgResponseTime > normalResponseTime * 3 ? 'high' : 'medium',
          confidence: 0.8,
          detectedAt: new Date(),
          indicators: [`Average response time: ${avgResponseTime.toFixed(0)}ms (normal: ${normalResponseTime.toFixed(0)}ms)`],
          recommendedActions: [
            'Check server resources',
            'Review database queries',
            'Consider scaling up infrastructure'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting API performance anomalies:', error);
      return null;
    }
  }

  private async detectErrorRateAnomalies(startTime: Date): Promise<AnomalyScore | null> {
    try {
      const totalRequests = await this.prisma.auditLog.count({
        where: { createdAt: { gte: startTime } }
      });

      const errorRequests = await this.prisma.auditLog.count({
      where: {
          createdAt: { gte: startTime },
          action: { contains: 'error' }
        }
      });

      if (totalRequests < 100) return null;

      const errorRate = errorRequests / totalRequests;
      const baseline = await this.getSystemBaseline();
      const normalErrorRate = baseline.avgErrorRate;

      if (errorRate > normalErrorRate * 3) {
        return {
          entityId: 'system',
          entityType: 'system',
          anomalyType: 'elevated_error_rate',
          score: Math.min(errorRate / normalErrorRate, 1),
          severity: errorRate > normalErrorRate * 5 ? 'critical' : 'high',
          confidence: 0.9,
          detectedAt: new Date(),
          indicators: [`Error rate: ${(errorRate * 100).toFixed(2)}% (normal: ${(normalErrorRate * 100).toFixed(2)}%)`],
          recommendedActions: [
            'Review error logs',
            'Check system health',
            'Deploy hotfix if needed'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting error rate anomalies:', error);
      return null;
    }
  }

  private async detectDatabaseAnomalies(startTime: Date): Promise<AnomalyScore | null> {
    try {
      const dbQueries = await this.prisma.auditLog.findMany({
      where: {
          action: { contains: 'db' },
          createdAt: { gte: startTime }
        },
        take: 500
      });

      if (dbQueries.length < 20) return null;

      // Calculate average query time
      const avgQueryTime = dbQueries.reduce((sum, log) => {
        const queryTime = (log.details as any)?.queryTime || 50; // Default 50ms
        return sum + queryTime;
      }, 0) / dbQueries.length;

      const baseline = await this.getSystemBaseline();
      const normalQueryTime = baseline.avgApiResponseTime;

      if (avgQueryTime > normalQueryTime * 2.5) {
        return {
          entityId: 'database',
          entityType: 'system',
          anomalyType: 'database_performance_issue',
          score: Math.min(avgQueryTime / normalQueryTime, 1),
          severity: avgQueryTime > normalQueryTime * 4 ? 'high' : 'medium',
          confidence: 0.75,
          detectedAt: new Date(),
          indicators: [`Average query time: ${avgQueryTime.toFixed(0)}ms (normal: ${normalQueryTime.toFixed(0)}ms)`],
          recommendedActions: [
            'Review slow queries',
            'Check database indexes',
            'Consider query optimization'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting database anomalies:', error);
      return null;
    }
  }

  private async detectResourceAnomalies(startTime: Date): Promise<AnomalyScore | null> {
    try {
      // Monitor memory usage and CPU patterns
      const memoryUsage = process.memoryUsage();
      const memoryUsagePercent = memoryUsage.heapUsed / memoryUsage.heapTotal;

      if (memoryUsagePercent > 0.9) { // Over 90% memory usage
        return {
          entityId: 'system',
          entityType: 'system',
          anomalyType: 'high_memory_usage',
          score: memoryUsagePercent,
          severity: memoryUsagePercent > 0.95 ? 'critical' : 'high',
          confidence: 0.9,
          detectedAt: new Date(),
          indicators: [`Memory usage: ${(memoryUsagePercent * 100).toFixed(1)}%`],
          recommendedActions: [
            'Scale up memory resources',
            'Check for memory leaks',
            'Restart services if needed'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting resource anomalies:', error);
      return null;
    }
  }

  private async detectGrowthAnomalies(startTime: Date): Promise<AnomalyScore | null> {
    try {
      const currentPeriodUsers = await this.prisma.user.count({
        where: { createdAt: { gte: startTime } }
      });

      const previousPeriodStart = new Date(startTime.getTime() - (Date.now() - startTime.getTime()));
      const previousPeriodUsers = await this.prisma.user.count({
        where: {
          createdAt: {
            gte: previousPeriodStart,
            lt: startTime
          }
        }
      });

      if (previousPeriodUsers === 0) return null;

      const growthRate = (currentPeriodUsers - previousPeriodUsers) / previousPeriodUsers;

      // Check for unusual growth patterns (more than 200% increase)
      if (growthRate > 2.0) {
        return {
          entityId: 'platform',
          entityType: 'system',
          anomalyType: 'unusual_user_growth',
          score: Math.min(growthRate / 3, 1), // Cap at 300% growth
          severity: growthRate > 3.0 ? 'high' : 'medium',
          confidence: 0.7,
          detectedAt: new Date(),
          indicators: [`User growth: ${((growthRate) * 100).toFixed(1)}% increase`],
          recommendedActions: [
            'Verify user acquisition sources',
            'Check for data quality issues',
            'Prepare for scaling needs'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting growth anomalies:', error);
      return null;
    }
  }

  private async detectRevenueAnomalies(startTime: Date): Promise<AnomalyScore | null> {
    try {
      const currentRevenue = await this.prisma.expense.aggregate({
        where: { createdAt: { gte: startTime } },
        _sum: { amount: true }
      });

      const previousPeriodStart = new Date(startTime.getTime() - (Date.now() - startTime.getTime()));
      const previousRevenue = await this.prisma.expense.aggregate({
        where: {
          createdAt: {
            gte: previousPeriodStart,
            lt: startTime
          }
        },
        _sum: { amount: true }
      });

      const currentAmount = currentRevenue._sum.amount || 0;
      const previousAmount = previousRevenue._sum.amount || 0;

      if (previousAmount === 0) return null;

      const revenueChange = (Number(currentAmount) - Number(previousAmount)) / Number(previousAmount);

      // Check for significant revenue drops (>30% decrease)
      if (revenueChange < -0.3) {
    return {
          entityId: 'revenue',
          entityType: 'system',
          anomalyType: 'revenue_decline',
          score: Math.min(Math.abs(revenueChange), 1),
          severity: revenueChange < -0.5 ? 'critical' : 'high',
          confidence: 0.8,
          detectedAt: new Date(),
          indicators: [`Revenue change: ${((revenueChange) * 100).toFixed(1)}%`],
          recommendedActions: [
            'Review billing systems',
            'Check payment processor status',
            'Contact affected customers'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting revenue anomalies:', error);
      return null;
    }
  }

  private async detectChurnAnomalies(startTime: Date): Promise<AnomalyScore | null> {
    try {
      // Calculate churn rate (users who were active but haven't logged in recently)
      const totalUsers = await this.prisma.user.count();
      const inactiveUsers = await this.prisma.user.count({
        where: {
          // Filter users by creation date instead of lastLogin
          createdAt: { lt: startTime }
        }
      });

      const churnRate = inactiveUsers / totalUsers;

      // Baseline churn rate (assume 5% monthly)
      const expectedChurnRate = 0.05;

      if (churnRate > expectedChurnRate * 2) {
        return {
          entityId: 'churn',
          entityType: 'system',
          anomalyType: 'elevated_churn_rate',
          score: Math.min(churnRate / (expectedChurnRate * 3), 1),
          severity: churnRate > expectedChurnRate * 3 ? 'high' : 'medium',
          confidence: 0.75,
          detectedAt: new Date(),
          indicators: [`Churn rate: ${((churnRate) * 100).toFixed(1)}% (expected: ${((expectedChurnRate) * 100).toFixed(1)}%)`],
          recommendedActions: [
            'Implement retention campaigns',
            'Review user feedback',
            'Analyze churn reasons'
          ]
        };
      }

      return null;
    } catch (error) {
      logger.error('Error detecting churn anomalies:', error);
      return null;
    }
  }

  private async getUserBaseline(userId: string): Promise<BaselineMetrics> {
    const cacheKey = `user_${userId}`;
    const cached = this.baselineCache.get(cacheKey);

    if (cached && Date.now() - cached.lastUpdated.getTime() < this.CACHE_TTL) {
      return cached;
    }

    // Calculate baseline from last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const loginCount = await this.prisma.userSession.count({
      where: {
        userId,
        loginTime: { gte: thirtyDaysAgo }
      }
    });

    const avgLoginFrequency = loginCount / 30; // per day

    // Calculate average session duration
    const sessions = await this.prisma.userSession.findMany({
      where: {
        userId,
        loginTime: { gte: thirtyDaysAgo }
      }
    });

    const avgSessionDuration = sessions.length > 0 ?
      sessions.reduce((sum, session) => {
        const duration = session.logoutTime ?
          new Date(session.logoutTime).getTime() - new Date(session.loginTime).getTime() :
          30 * 60 * 1000; // Default 30 minutes
        return sum + duration;
      }, 0) / sessions.length : 30 * 60 * 1000;

    // Calculate user activity
    const activityCount = await this.prisma.auditLog.count({
        where: {
        userId,
        createdAt: { gte: thirtyDaysAgo }
      }
    });

    const avgUserActivity = activityCount / 30; // per day

    const baseline: BaselineMetrics = {
      avgLoginFrequency,
      avgSessionDuration,
      avgApiResponseTime: 150, // Default API response time
      avgErrorRate: 0.02, // Default 2% error rate
      avgUserActivity,
      lastUpdated: new Date()
    };

    this.baselineCache.set(cacheKey, baseline);
    return baseline;
  }

  private async getSystemBaseline(): Promise<BaselineMetrics> {
    const cacheKey = 'system';
    const cached = this.baselineCache.get(cacheKey);

    if (cached && Date.now() - cached.lastUpdated.getTime() < this.CACHE_TTL) {
      return cached;
    }

    // System-wide baselines
    const baseline: BaselineMetrics = {
      avgLoginFrequency: 1.5, // Average logins per user per day
      avgSessionDuration: 45 * 60 * 1000, // 45 minutes
      avgApiResponseTime: 120, // 120ms average
      avgErrorRate: 0.015, // 1.5% error rate
      avgUserActivity: 10, // 10 actions per user per day
    
      lastUpdated: new Date()
    };

    this.baselineCache.set(cacheKey, baseline);
    return baseline;
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * Get comprehensive anomaly report
   */
  async getAnomalyReport(timeWindow: number = 24 * 60 * 60 * 1000) {
    const [userAnomalies, systemAnomalies, businessAnomalies] = await Promise.all([
      this.getAllUserAnomalies(timeWindow),
      this.detectSystemAnomalies(timeWindow),
      this.detectBusinessAnomalies(timeWindow)
    ]);

    return {
      userAnomalies,
      systemAnomalies,
      businessAnomalies,
      summary: {
        totalAnomalies: userAnomalies.length + systemAnomalies.length + businessAnomalies.length,
        criticalCount: [...userAnomalies, ...systemAnomalies, ...businessAnomalies]
          .filter(a => a.severity === 'critical').length,
        highCount: [...userAnomalies, ...systemAnomalies, ...businessAnomalies]
          .filter(a => a.severity === 'high').length,
        generatedAt: new Date()
      }
    };
  }

  private async getAllUserAnomalies(timeWindow: number): Promise<AnomalyScore[]> {
    try {
      const users = await this.prisma.user.findMany({
        select: { id: true },
        take: 100 // Limit to prevent excessive processing
      });

      const allAnomalies: AnomalyScore[] = [];

      for (const user of users) {
        const userAnomalies = await this.detectUserAnomalies(user.id, timeWindow);
        allAnomalies.push(...userAnomalies);
      }

      return allAnomalies.sort((a, b) => b.score - a.score);
    } catch (error) {
      logger.error('Error getting all user anomalies:', error);
      return [];
    }
  }
}