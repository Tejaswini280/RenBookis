import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

interface ChurnRisk {
  userId: string;
  riskScore: number; // 0-1 scale
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  predictedChurnDate: Date | null;
  confidence: number;
  riskFactors: string[];
  recommendedActions: string[];
  lastActivity: Date;
  engagementScore: number;
  retentionProbability: number;
}

interface ChurnPrediction {
  userId: string;
  churnProbability: number;
  predictedChurnDays: number;
  riskFactors: string[];
  interventions: RetentionStrategy[];
  lastUpdated: Date;
}

interface RetentionStrategy {
  type: 'email' | 'feature' | 'discount' | 'support' | 'engagement';
  description: string;
  expectedImpact: number; // Expected reduction in churn probability
  cost: number;
  priority: 'low' | 'medium' | 'high';
}

export class PredictiveChurnService {
  private prisma: PrismaClient;
  private modelCache: Map<string, any> = new Map();

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Analyze churn risk for a specific user
   */
  async analyzeUserChurnRisk(userId: string): Promise<ChurnRisk> {
    try {
      const user: any = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          userSessions: {
            orderBy: { loginTime: 'desc' },
            take: 30
          }
          
        }
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Calculate engagement metrics
      const engagementScore = await this.calculateEngagementScore(userId);
      const activityPatterns = await this.analyzeActivityPatterns(userId);
      const usagePatterns = await this.analyzeUsagePatterns(userId);

      // Calculate risk factors
      const riskFactors = await this.identifyRiskFactors(user, engagementScore, activityPatterns, usagePatterns);

      // Calculate overall risk score
      const riskScore = this.calculateRiskScore(riskFactors, engagementScore);

      // Predict churn timeline
      const churnPrediction = await this.predictChurnTimeline(userId, riskScore, activityPatterns);

      // Generate recommendations
      const recommendedActions = this.generateRetentionRecommendations(riskFactors, riskScore);

      return {
        userId,
        riskScore,
        riskLevel: this.getRiskLevel(riskScore),
        predictedChurnDate: churnPrediction.predictedChurnDate,
        confidence: churnPrediction.confidence,
        riskFactors: riskFactors.map(f => f.description),
        recommendedActions,
        lastActivity: user.userSessions[0].loginTime || user.createdAt,
        engagementScore,
        retentionProbability: 1 - riskScore
      };
    } catch (error) {
      logger.error('Error analyzing user churn risk:', error);
      throw error;
    }
  }

  /**
   * Get churn predictions for all users
   */
  async getChurnPredictions(limit: number = 100): Promise<ChurnPrediction[]> {
    try {
      const users = await this.prisma.user.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { userSessions: { select: { loginTime: true } } }
      });

      const predictions: ChurnPrediction[] = [];

      for (const user of users) {
        try {
          const risk = await this.analyzeUserChurnRisk(user.id);
          predictions.push({
            userId: user.id,
            churnProbability: risk.riskScore,
            predictedChurnDays: risk.predictedChurnDate ?
              Math.max(0, Math.floor((risk.predictedChurnDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))) :
              999,
            riskFactors: risk.riskFactors,
            interventions: risk.recommendedActions.map(action => ({
              type: 'engagement' as const,
              description: action,
              expectedImpact: 0.1,
              cost: 0,
              priority: risk.riskLevel === 'high' || risk.riskLevel === 'critical' ? 'high' : 'medium'
            })),
            lastUpdated: new Date()
          });
        } catch (error) {
          logger.error(`Error predicting churn for user ${user.id}:`, error);
        }
      }

      return predictions.sort((a, b) => b.churnProbability - a.churnProbability);
    } catch (error) {
      logger.error('Error getting churn predictions:', error);
      return [];
    }
  }

  /**
   * Calculate user engagement score (0-1 scale)
   */
  private async calculateEngagementScore(userId: string): Promise<number> {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      // Login frequency (last 30 days)
      const loginCount30d = await this.prisma.userSession.count({
        where: {
          userId,
          loginTime: { gte: thirtyDaysAgo }
        }
      });

      // Login frequency (last 7 days)
      const loginCount7d = await this.prisma.userSession.count({
        where: {
          userId,
          loginTime: { gte: sevenDaysAgo }
        }
      });

      // Activity level
      const activityCount30d = await this.prisma.auditLog.count({
        where: {
          userId,
          createdAt: { gte: thirtyDaysAgo }
        }
      });

      // Feature usage diversity
      const uniqueActions = await this.prisma.auditLog.findMany({
        where: {
          userId,
          createdAt: { gte: thirtyDaysAgo }
        },
        select: { action: true },
        distinct: ['action']
      });

      // Calculate engagement score
      const loginScore = Math.min(loginCount30d / 15, 1); // Max score at 15 logins/month
      const recentActivityScore = Math.min(loginCount7d / 7, 1); // Max score at daily logins
      const activityScore = Math.min(activityCount30d / 100, 1); // Max score at 100 actions/month
      const diversityScore = Math.min(uniqueActions.length / 20, 1); // Max score at 20 different actions

      const engagementScore = (loginScore * 0.3 + recentActivityScore * 0.3 + activityScore * 0.2 + diversityScore * 0.2);

      return Math.max(0, Math.min(1, engagementScore));
    } catch (error) {
      logger.error('Error calculating engagement score:', error);
      return 0.5; // Default neutral score
    }
  }

  /**
   * Analyze user activity patterns
   */
  private async analyzeActivityPatterns(userId: string): Promise<any> {
    try {
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const sessions90d = await this.prisma.userSession.findMany({
        where: {
          userId,
          loginTime: { gte: ninetyDaysAgo }
        },
        orderBy: { loginTime: 'asc' }
      });

      const sessions30d = sessions90d.filter(s => s.loginTime >= thirtyDaysAgo);

      // Calculate session frequency trends
      const monthlyFrequency = sessions90d.length / 3; // Sessions per month over 3 months
      const recentFrequency = sessions30d.length; // Sessions in last month

      const frequencyDecline = monthlyFrequency > 0 ? (monthlyFrequency - recentFrequency) / monthlyFrequency : 0;

      // Calculate session duration trends
      const avgDuration90d = sessions90d.length > 0 ?
        sessions90d.reduce((sum, s) => {
          const duration = s.logoutTime ?
            new Date(s.logoutTime).getTime() - new Date(s.loginTime).getTime() :
            30 * 60 * 1000; // Default 30 minutes
          return sum + duration;
        }, 0) / sessions90d.length : 0;

      const avgDuration30d = sessions30d.length > 0 ?
        sessions30d.reduce((sum, s) => {
          const duration = s.logoutTime ?
            new Date(s.logoutTime).getTime() - new Date(s.loginTime).getTime() :
            30 * 60 * 1000;
          return sum + duration;
        }, 0) / sessions30d.length : 0;

      const durationDecline = avgDuration90d > 0 ? (avgDuration90d - avgDuration30d) / avgDuration90d : 0;

      return {
        sessionFrequency: recentFrequency,
        frequencyTrend: frequencyDecline,
        avgSessionDuration: avgDuration30d,
        durationTrend: durationDecline,
        totalSessions90d: sessions90d.length,
        totalSessions30d: sessions30d.length
      };
    } catch (error) {
      logger.error('Error analyzing activity patterns:', error);
      return {
        sessionFrequency: 0,
        frequencyTrend: 0,
        avgSessionDuration: 0,
        durationTrend: 0,
        totalSessions90d: 0,
        totalSessions30d: 0
      };
    }
  }

  /**
   * Analyze feature usage patterns
   */
  private async analyzeUsagePatterns(userId: string): Promise<any> {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

      // Feature usage in last 30 days
      const recentUsage = await this.prisma.auditLog.groupBy({
        by: ['action'],
        where: {
          userId,
          createdAt: { gte: thirtyDaysAgo }
        },
        _count: { action: true }
      });

      // Feature usage in previous 60 days (31-90 days ago)
      const previousUsage = await this.prisma.auditLog.groupBy({
        by: ['action'],
        where: {
          userId,
          createdAt: {
            gte: ninetyDaysAgo,
            lt: thirtyDaysAgo
          }
        },
        _count: { action: true }
      });

      // Calculate usage decline for each feature
      const usageTrends: Record<string, number> = {};
      const allFeatures = new Set([...recentUsage.map(u => u.action), ...previousUsage.map(u => u.action)]);

      for (const feature of allFeatures) {
        const recent = recentUsage.find(u => u.action === feature)?._count.action || 0;
        const previous = previousUsage.find(u => u.action === feature)?._count.action || 0;

        if (previous > 0) {
          usageTrends[feature] = (recent - previous) / previous;
        } else if (recent > 0) {
          usageTrends[feature] = 1; // New feature usage
        } else {
          usageTrends[feature] = 0;
        }
      }

      // Calculate overall usage decline
      const usageDeclines = Object.values(usageTrends).filter(trend => trend < 0);
      const avgUsageDecline = usageDeclines.length > 0 ?
        usageDeclines.reduce((sum, decline) => sum + decline, 0) / usageDeclines.length : 0;

      return {
        featureUsageTrends: usageTrends,
        avgUsageDecline,
        totalFeaturesUsed: Object.keys(usageTrends).length,
        decliningFeatures: usageDeclines.length
      };
    } catch (error) {
      logger.error('Error analyzing usage patterns:', error);
      return {
        featureUsageTrends: {},
        avgUsageDecline: 0,
        totalFeaturesUsed: 0,
        decliningFeatures: 0
      };
    }
  }

  /**
   * Identify risk factors for churn
   */
  private async identifyRiskFactors(user: any, engagementScore: number, activityPatterns: any, usagePatterns: any): Promise<Array<{description: string, weight: number}>> {
    const riskFactors: Array<{description: string, weight: number}> = [];

    // Low engagement
    if (engagementScore < 0.3) {
      riskFactors.push({
        description: 'Very low engagement score',
        weight: 0.3
      });
    } else if (engagementScore < 0.5) {
      riskFactors.push({
        description: 'Low engagement score',
        weight: 0.2
      });
    }

    // Declining activity
    if (activityPatterns.frequencyTrend > 0.3) {
      riskFactors.push({
        description: 'Significant decline in login frequency',
        weight: 0.25
      });
    }

    if (activityPatterns.durationTrend > 0.3) {
      riskFactors.push({
        description: 'Decreasing session duration',
        weight: 0.2
      });
    }

    // Feature usage decline
    if (usagePatterns.avgUsageDecline < -0.3) {
      riskFactors.push({
        description: 'Significant decline in feature usage',
        weight: 0.25
      });
    }

    // Low feature diversity
    if (usagePatterns.totalFeaturesUsed < 3) {
      riskFactors.push({
        description: 'Limited feature usage diversity',
        weight: 0.15
      });
    }

    // Recent inactivity
    const daysSinceLastActivity = user.lastLogin ?
      (Date.now() - new Date(user.lastLogin).getTime()) / (1000 * 60 * 60 * 24) : 999;

    if (daysSinceLastActivity > 30) {
      riskFactors.push({
        description: `No activity for ${Math.floor(daysSinceLastActivity)} days`,
        weight: Math.min(daysSinceLastActivity / 90, 0.4) // Max weight 0.4 for 90+ days
      });
    }

    // Low data volume
    if (user._count.expenses < 5) {
      riskFactors.push({
        description: 'Very low expense data',
        weight: 0.1
      });
    }

    return riskFactors;
  }

  /**
   * Calculate overall risk score
   */
  private calculateRiskScore(riskFactors: Array<{description: string, weight: number}>, engagementScore: number): number {
    let riskScore = 0;

    // Base risk from factors
    for (const factor of riskFactors) {
      riskScore += factor.weight;
    }

    // Adjust based on engagement (inverse relationship)
    riskScore += (1 - engagementScore) * 0.3;

    // Ensure score is between 0 and 1
    return Math.max(0, Math.min(1, riskScore));
  }

  /**
   * Predict churn timeline
   */
  private async predictChurnTimeline(userId: string, riskScore: number, activityPatterns: any): Promise<{predictedChurnDate: Date | null, confidence: number}> {
    try {
      // Simple predictive model based on risk score and activity patterns
      if (riskScore < 0.2) {
        return { predictedChurnDate: null, confidence: 0.8 }; // Low risk, no prediction
      }

      if (riskScore > 0.8) {
        // High risk - predict churn within 30 days
        const predictedDate = new Date(Date.now() + (30 - riskScore * 20) * 24 * 60 * 60 * 1000);
        return { predictedChurnDate: predictedDate, confidence: 0.9 };
      }

      if (riskScore > 0.5) {
        // Medium risk - predict churn within 60 days
        const predictedDate = new Date(Date.now() + (60 - riskScore * 30) * 24 * 60 * 60 * 1000);
        return { predictedChurnDate: predictedDate, confidence: 0.7 };
      }

      // Medium-low risk - predict churn within 90 days
      const predictedDate = new Date(Date.now() + (90 - riskScore * 60) * 24 * 60 * 60 * 1000);
      return { predictedChurnDate: predictedDate, confidence: 0.6 };
    } catch (error) {
      logger.error('Error predicting churn timeline:', error);
      return { predictedChurnDate: null, confidence: 0.5 };
    }
  }

  /**
   * Generate retention recommendations
   */
  private generateRetentionRecommendations(riskFactors: Array<{description: string, weight: number}>, riskScore: number): string[] {
    const recommendations: string[] = [];

    if (riskScore > 0.7) {
      recommendations.push('Immediate: Schedule personal outreach call');
      recommendations.push('Send personalized reactivation email campaign');
      recommendations.push('Offer temporary discount or extended trial');
    } else if (riskScore > 0.5) {
      recommendations.push('Send feature highlight emails');
      recommendations.push('Offer guided product tour');
      recommendations.push('Provide personalized onboarding resources');
    } else if (riskScore > 0.3) {
      recommendations.push('Send weekly engagement reminders');
      recommendations.push('Highlight new features and improvements');
      recommendations.push('Offer peer success stories');
    }

    // Specific recommendations based on risk factors
    if (riskFactors.some(f => f.description.includes('login frequency'))) {
      recommendations.push('Implement login streak rewards');
      recommendations.push('Send re-engagement notifications');
    }

    if (riskFactors.some(f => f.description.includes('feature usage'))) {
      recommendations.push('Provide personalized feature recommendations');
      recommendations.push('Create usage goal challenges');
    }

    if (riskFactors.some(f => f.description.includes('session duration'))) {
      recommendations.push('Improve user experience to increase engagement');
      recommendations.push('Add gamification elements');
    }

    if (riskFactors.some(f => f.description.includes('activity'))) {
      recommendations.push('Send win-back campaign');
      recommendations.push('Offer account review and optimization');
    }

    return [...new Set(recommendations)]; // Remove duplicates
  }

  /**
   * Get risk level from score
   */
  private getRiskLevel(score: number): 'low' | 'medium' | 'high' | 'critical' {
    if (score >= 0.8) return 'critical';
    if (score >= 0.6) return 'high';
    if (score >= 0.4) return 'medium';
    return 'low';
  }

  /**
   * Get churn insights and recommendations
   */
  async getChurnInsights(): Promise<any> {
    try {
      const predictions = await this.getChurnPredictions(50);

      const insights = {
        summary: {
          totalUsers: predictions.length,
          highRiskUsers: predictions.filter(p => p.churnProbability > 0.6).length,
          mediumRiskUsers: predictions.filter(p => p.churnProbability > 0.4 && p.churnProbability <= 0.6).length,
          avgChurnRisk: predictions.reduce((sum, p) => sum + p.churnProbability, 0) / predictions.length
        },
        topRiskFactors: this.analyzeCommonRiskFactors(predictions),
        recommendedCampaigns: this.generateCampaignRecommendations(predictions),
        retentionOpportunities: this.calculateRetentionROI(predictions)
      };

      return insights;
    } catch (error) {
      logger.error('Error getting churn insights:', error);
      return null;
    }
  }

  private analyzeCommonRiskFactors(predictions: ChurnPrediction[]): Array<{factor: string, count: number, avgRisk: number}> {
    const factorCounts: Record<string, {count: number, totalRisk: number}> = {};

    for (const prediction of predictions) {
      for (const factor of prediction.riskFactors) {
        if (!factorCounts[factor]) {
          factorCounts[factor] = { count: 0, totalRisk: 0 };
        }
        factorCounts[factor].count++;
        factorCounts[factor].totalRisk += prediction.churnProbability;
      }
    }

    return Object.entries(factorCounts)
      .map(([factor, data]) => ({
        factor,
        count: data.count,
        avgRisk: data.totalRisk / data.count
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  private generateCampaignRecommendations(predictions: ChurnPrediction[]): Array<{type: string, targetUsers: number, expectedImpact: number, priority: string}> {
    const highRiskUsers = predictions.filter(p => p.churnProbability > 0.6).length;
    const mediumRiskUsers = predictions.filter(p => p.churnProbability > 0.4 && p.churnProbability <= 0.6).length;

    return [
      {
        type: 'Personal Outreach',
        targetUsers: highRiskUsers,
        expectedImpact: 0.25, // 25% reduction in churn probability
        priority: 'Critical'
      },
      {
        type: 'Re-engagement Campaign',
        targetUsers: mediumRiskUsers,
        expectedImpact: 0.15,
        priority: 'High'
      },
      {
        type: 'Feature Education',
        targetUsers: predictions.filter(p => p.riskFactors.some(f => f.includes('feature'))).length,
        expectedImpact: 0.20,
        priority: 'Medium'
      },
      {
        type: 'Onboarding Refresh',
        targetUsers: Math.floor(predictions.length * 0.3), // 30% of users
        expectedImpact: 0.10,
        priority: 'Low'
      }
    ];
  }

  private calculateRetentionROI(predictions: ChurnPrediction[]): any {
    const highRiskValue = predictions
      .filter(p => p.churnProbability > 0.6)
      .length * 500; // Assume $500 ARR per high-risk user

    const mediumRiskValue = predictions
      .filter(p => p.churnProbability > 0.4 && p.churnProbability <= 0.6)
      .length * 300; // Assume $300 ARR per medium-risk user

    const potentialSavings = (highRiskValue * 0.25) + (mediumRiskValue * 0.15); // Expected retention impact

    return {
      potentialMonthlySavings: potentialSavings,
      potentialAnnualSavings: potentialSavings * 12,
      recommendedInvestment: potentialSavings * 0.1, // 10% of potential savings
      expectedROI: (potentialSavings * 12) / (potentialSavings * 0.1) // Annual savings / investment
    };
  }
}
