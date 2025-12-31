import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

interface MarketAnalysis {
  marketSize: number;
  growthRate: number;
  competitorAnalysis: CompetitorMetrics[];
  trendAnalysis: TrendData[];
  opportunityScore: number;
  recommendations: MarketRecommendation[];
}

interface CompetitorMetrics {
  competitorId: string;
  name: string;
  marketShare: number;
  growthRate: number;
  strengths: string[];
  weaknesses: string[];
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
}

interface TrendData {
  trend: string;
  category: 'technology' | 'market' | 'user_behavior' | 'regulatory';
  impact: 'low' | 'medium' | 'high' | 'transformative';
  timeHorizon: 'short' | 'medium' | 'long';
  confidence: number;
  description: string;
}

interface MarketRecommendation {
  type: 'expansion' | 'innovation' | 'partnership' | 'defensive';
  priority: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  expectedROI: number;
  riskLevel: 'low' | 'medium' | 'high';
  timeline: string;
  requiredResources: string[];
}

interface UserSegmentation {
  segments: UserSegment[];
  totalUsers: number;
  segmentDistribution: Record<string, number>;
  insights: SegmentationInsight[];
}

interface UserSegment {
  id: string;
  name: string;
  size: number;
  percentage: number;
  characteristics: {
    industry?: string;
    companySize?: string;
    usageFrequency?: string;
    featureAdoption?: string[];
    engagementScore?: number;
  };
  valueScore: number; // Revenue potential
  retentionRisk: 'low' | 'medium' | 'high';
  growthPotential: 'low' | 'medium' | 'high';
}

interface SegmentationInsight {
  insight: string;
  impact: 'low' | 'medium' | 'high';
  confidence: number;
  recommendation: string;
  affectedSegments: string[];
}

interface RevenueOptimization {
  currentRevenue: number;
  projectedRevenue: number;
  optimizationOpportunities: RevenueOpportunity[];
  pricingInsights: PricingInsight[];
  churnPreventionValue: number;
}

interface RevenueOpportunity {
  type: 'upsell' | 'cross_sell' | 'retention' | 'expansion';
  description: string;
  potentialValue: number;
  successProbability: number;
  effort: 'low' | 'medium' | 'high';
  targetSegments: string[];
}

interface PricingInsight {
  segment: string;
  currentPrice: number;
  optimalPrice: number;
  priceElasticity: number;
  recommendedAction: 'increase' | 'decrease' | 'maintain';
  expectedImpact: number;
}

export class BusinessIntelligenceService {
  private prisma: PrismaClient;
  private marketDataCache: Map<string, any> = new Map();
  private cacheExpiry: Map<string, Date> = new Map();

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Generate comprehensive market analysis
   */
  async generateMarketAnalysis(timeframe: '6m' | '1y' | '2y' = '1y'): Promise<MarketAnalysis> {
    try {
      const cacheKey = `market_analysis_${timeframe}`;
      const cached = this.getCachedData(cacheKey);
      if (cached) return cached;

      const analysis: MarketAnalysis = {
        marketSize: await this.calculateMarketSize(timeframe),
        growthRate: await this.calculateMarketGrowth(timeframe),
        competitorAnalysis: await this.analyzeCompetitors(),
        trendAnalysis: await this.analyzeMarketTrends(),
        opportunityScore: 0,
        recommendations: []
      };

      // Calculate opportunity score based on various factors
      analysis.opportunityScore = this.calculateOpportunityScore(analysis);

      // Generate recommendations
      analysis.recommendations = this.generateMarketRecommendations(analysis);

      this.setCachedData(cacheKey, analysis);
      return analysis;
    } catch (error) {
      logger.error('Error generating market analysis:', error);
      throw error;
    }
  }

  /**
   * Perform user segmentation analysis
   */
  async performUserSegmentation(): Promise<UserSegmentation> {
    try {
      const cacheKey = 'user_segmentation';
      const cached = this.getCachedData(cacheKey);
      if (cached) return cached;

      // Get user data for segmentation
      const users = await this.prisma.user.findMany({
        include: {
          company: {
            select: {
              industry: true,
              name: true
            }
          },
          userSessions: {
            take: 10,
            orderBy: { loginTime: 'desc' }
          }
        }
      });

      // Get expense counts separately (through employee relationship)
      const employeeIds = users.map(u => u.employeeId).filter(Boolean);
      const expenseCounts = await this.prisma.expense.groupBy({
        by: ['employeeId'],
        _count: { id: true },
        where: {
          employeeId: { in: employeeIds as string[] }
        }
      });

      // Merge expense counts with users
      const expenseCountMap = new Map();
      expenseCounts.forEach(ec => {
        const user = users.find(u => u.employeeId === ec.employeeId);
        if (user) {
          expenseCountMap.set(user.id, ec._count?.id || 0);
        }
      });
      users.forEach(user => {
        (user as any)._count = { expenses: expenseCountMap.get(user.id) || 0 };
      });

      const segments = this.performClusteringAnalysis(users);
      const insights = this.generateSegmentationInsights(segments);

      const segmentation: UserSegmentation = {
        segments,
        totalUsers: users.length,
        segmentDistribution: this.calculateSegmentDistribution(segments),
        insights
      };

      this.setCachedData(cacheKey, segmentation);
      return segmentation;
    } catch (error) {
      logger.error('Error performing user segmentation:', error);
      throw error;
    }
  }

  /**
   * Generate revenue optimization recommendations
   */
  async generateRevenueOptimization(): Promise<RevenueOptimization> {
    try {
      const cacheKey = 'revenue_optimization';
      const cached = this.getCachedData(cacheKey);
      if (cached) return cached;

      const currentRevenue = await this.calculateCurrentRevenue();
      const projectedRevenue = await this.calculateProjectedRevenue();

      const optimization: RevenueOptimization = {
        currentRevenue,
        projectedRevenue,
        optimizationOpportunities: await this.identifyRevenueOpportunities(),
        pricingInsights: await this.generatePricingInsights(),
        churnPreventionValue: await this.calculateChurnPreventionValue()
      };

      this.setCachedData(cacheKey, optimization);
      return optimization;
    } catch (error) {
      logger.error('Error generating revenue optimization:', error);
      throw error;
    }
  }

  /**
   * Calculate market size estimation
   */
  private async calculateMarketSize(timeframe: string): Promise<number> {
    try {
      // Estimate market size based on platform growth and industry data
      const platformGrowth = await this.calculatePlatformGrowth(timeframe);

      // SaaS expense management market is ~$15B globally (2024 estimate)
      // Our platform's addressable market based on user growth
      const baseMarketSize = 15000000000; // $15B

      // Adjust based on our growth trajectory
      const marketShare = Math.min(platformGrowth / 100, 0.001); // Conservative estimate
      return baseMarketSize * marketShare;
    } catch (error) {
      logger.error('Error calculating market size:', error);
      return 0;
    }
  }

  /**
   * Calculate market growth rate
   */
  private async calculateMarketGrowth(timeframe: string): Promise<number> {
    try {
      const months = timeframe === '6m' ? 6 : timeframe === '1y' ? 12 : 24;
      const startDate = new Date(Date.now() - months * 30 * 24 * 60 * 60 * 1000);

      const currentUsers = await this.prisma.user.count();
      const pastUsers = await this.prisma.user.count({
        where: { createdAt: { lt: startDate } }
      });

      if (pastUsers === 0) return 0;

      const growthRate = ((currentUsers - pastUsers) / pastUsers) * 100;
      return growthRate / (months / 12); // Annualized growth rate
    } catch (error) {
      logger.error('Error calculating market growth:', error);
      return 0;
    }
  }

  /**
   * Analyze competitors
   */
  private async analyzeCompetitors(): Promise<CompetitorMetrics[]> {
    try {
      // This would integrate with market research data
      // For now, return mock competitor analysis
      return [
        {
          competitorId: 'comp_1',
          name: 'Expensify',
          marketShare: 15.2,
          growthRate: 8.5,
          strengths: ['Mobile app', 'Receipt scanning', 'Large user base'],
          weaknesses: ['Limited integrations', 'Basic reporting'],
          threatLevel: 'high'
        },
        {
          competitorId: 'comp_2',
          name: 'Zoho Expense',
          marketShare: 12.8,
          growthRate: 12.3,
          strengths: ['Affordable pricing', 'Zoho ecosystem integration'],
          weaknesses: ['Limited AI features', 'Smaller user base'],
          threatLevel: 'medium'
        },
        {
          competitorId: 'comp_3',
          name: 'QuickBooks Online',
          marketShare: 22.1,
          growthRate: 6.7,
          strengths: ['Accounting integration', 'Established brand'],
          weaknesses: ['Complex interface', 'Higher pricing'],
          threatLevel: 'high'
        },
        {
          competitorId: 'comp_4',
          name: 'SAP Concur',
          marketShare: 18.5,
          growthRate: 4.2,
          strengths: ['Enterprise features', 'Global presence'],
          weaknesses: ['High cost', 'Steep learning curve'],
          threatLevel: 'medium'
        }
      ];
    } catch (error) {
      logger.error('Error analyzing competitors:', error);
      return [];
    }
  }

  /**
   * Analyze market trends
   */
  private async analyzeMarketTrends(): Promise<TrendData[]> {
    try {
      return [
        {
          trend: 'AI-Powered Expense Management',
          category: 'technology',
          impact: 'high',
          timeHorizon: 'medium',
          confidence: 0.85,
          description: 'Integration of AI for automatic categorization, fraud detection, and predictive analytics'
        },
        {
          trend: 'Mobile-First Expense Tracking',
          category: 'user_behavior',
          impact: 'medium',
          timeHorizon: 'short',
          confidence: 0.9,
          description: 'Shift towards mobile apps for expense capture and approval workflows'
        },
        {
          trend: 'Real-time Compliance Monitoring',
          category: 'regulatory',
          impact: 'high',
          timeHorizon: 'medium',
          confidence: 0.8,
          description: 'Increasing demand for real-time compliance checking and automated reporting'
        },
        {
          trend: 'API-First Architecture',
          category: 'technology',
          impact: 'medium',
          timeHorizon: 'short',
          confidence: 0.75,
          description: 'Growing need for extensive API integrations with ERP and accounting systems'
        },
        {
          trend: 'Privacy-First Expense Solutions',
          category: 'regulatory',
          impact: 'transformative',
          timeHorizon: 'long',
          confidence: 0.7,
          description: 'Emerging privacy regulations driving demand for data protection and compliance features'
        }
      ];
    } catch (error) {
      logger.error('Error analyzing market trends:', error);
      return [];
    }
  }

  /**
   * Calculate opportunity score
   */
  private calculateOpportunityScore(analysis: MarketAnalysis): number {
    let score = 50; // Base score

    // Growth rate impact
    score += Math.min(analysis.growthRate * 2, 20);

    // Market position vs competitors
    const avgCompetitorGrowth = analysis.competitorAnalysis.reduce((sum, comp) => sum + comp.growthRate, 0) / analysis.competitorAnalysis.length;
    if (analysis.growthRate > avgCompetitorGrowth) {
      score += 15;
    }

    // Trend alignment
    const highImpactTrends = analysis.trendAnalysis.filter(t => t.impact === 'high' || t.impact === 'transformative').length;
    score += highImpactTrends * 5;

    return Math.min(Math.max(score, 0), 100);
  }

  /**
   * Generate market recommendations
   */
  private generateMarketRecommendations(analysis: MarketAnalysis): MarketRecommendation[] {
    const recommendations: MarketRecommendation[] = [];

    // AI feature development
    if (analysis.trendAnalysis.some(t => t.trend.includes('AI'))) {
      recommendations.push({
        type: 'innovation',
        priority: 'high',
        description: 'Accelerate AI feature development for expense categorization and fraud detection',
        expectedROI: 2.5,
        riskLevel: 'medium',
        timeline: '6-9 months',
        requiredResources: ['AI/ML Engineer', 'Data Scientist', 'UX Researcher']
      });
    }

    // Mobile app enhancement
    if (analysis.trendAnalysis.some(t => t.trend.includes('Mobile'))) {
      recommendations.push({
        type: 'innovation',
        priority: 'medium',
        description: 'Enhance mobile app with advanced camera features and offline capabilities',
        expectedROI: 1.8,
        riskLevel: 'low',
        timeline: '3-6 months',
        requiredResources: ['Mobile Developer', 'UX Designer']
      });
    }

    // Compliance features
    if (analysis.trendAnalysis.some(t => t.trend.includes('Compliance'))) {
      recommendations.push({
        type: 'expansion',
        priority: 'high',
        description: 'Develop comprehensive compliance monitoring and automated reporting',
        expectedROI: 3.2,
        riskLevel: 'medium',
        timeline: '6-12 months',
        requiredResources: ['Compliance Specialist', 'Backend Developer', 'Legal Counsel']
      });
    }

    // Partnership opportunities
    if (analysis.opportunityScore > 70) {
      recommendations.push({
        type: 'partnership',
        priority: 'medium',
        description: 'Form strategic partnerships with accounting software providers',
        expectedROI: 2.1,
        riskLevel: 'low',
        timeline: '3-6 months',
        requiredResources: ['Business Development Manager', 'Integration Engineer']
      });
    }

    return recommendations;
  }

  /**
   * Perform user clustering analysis
   */
  private performClusteringAnalysis(users: any[]): UserSegment[] {
    try {
      // Simple rule-based segmentation (in production, use ML clustering)
      const segments: UserSegment[] = [];

      // Segment by industry
      const industryGroups = this.groupByIndustry(users);
      for (const [industry, groupUsers] of Object.entries(industryGroups)) {
        if (groupUsers.length >= 5) { // Minimum segment size
          segments.push(this.createIndustrySegment(industry, groupUsers));
        }
      }

      // Segment by usage frequency
      const usageSegments = this.createUsageSegments(users);
      segments.push(...usageSegments);

      // Segment by company size
      const companySizeSegments = this.createCompanySizeSegments(users);
      segments.push(...companySizeSegments);

      return segments.slice(0, 10); // Limit to top 10 segments
    } catch (error) {
      logger.error('Error performing clustering analysis:', error);
      return [];
    }
  }

  private groupByIndustry(users: any[]): Record<string, any[]> {
    const groups: Record<string, any[]> = {};
    users.forEach(user => {
      const industry = user.company?.industry || 'Unknown';
      if (!groups[industry]) groups[industry] = [];
      groups[industry].push(user);
    });
    return groups;
  }

  private createIndustrySegment(industry: string, users: any[]): UserSegment {
    const totalUsers = users.length;
    const avgExpenses = users.reduce((sum, user) => sum + user._count.expenses, 0) / totalUsers;
    const avgSessions = users.reduce((sum, user) => sum + user.userSessions.length, 0) / totalUsers;

    return {
      id: `industry_${industry.toLowerCase().replace(/\s+/g, '_')}`,
      name: `${industry} Companies`,
      size: totalUsers,
      percentage: 0, // Will be calculated later
      characteristics: {
        industry,
        engagementScore: avgSessions > 5 ? 'high' : avgSessions > 2 ? 'medium' : 'low' as any
      },
      valueScore: avgExpenses * 100, // Revenue potential based on expense volume
      retentionRisk: avgSessions < 2 ? 'high' : avgSessions < 5 ? 'medium' : 'low',
      growthPotential: totalUsers < 20 ? 'high' : totalUsers < 50 ? 'medium' : 'low',
      segmentType: 'industry'
    } as any;
  }

  private createUsageSegments(users: any[]): UserSegment[] {
    const segments: UserSegment[] = [];

    // Power users (high activity)
    const powerUsers = users.filter(u => u.userSessions.length > 10 && u._count.expenses > 20);
    if (powerUsers.length > 0) {
      segments.push({
        id: 'power_users',
        name: 'Power Users',
        size: powerUsers.length,
        percentage: 0,
        characteristics: {
          usageFrequency: 'daily',
          featureAdoption: ['advanced_reporting', 'bulk_operations', 'integrations']
        },
        valueScore: 5000,
        retentionRisk: 'low',
        growthPotential: 'medium',
        segmentType: 'usage'
      } as any);
    }

    // Casual users (low activity)
    const casualUsers = users.filter(u => u.userSessions.length < 3 && u._count.expenses < 10);
    if (casualUsers.length > 0) {
      segments.push({
        id: 'casual_users',
        name: 'Casual Users',
        size: casualUsers.length,
        percentage: 0,
        characteristics: {
          usageFrequency: 'weekly',
          featureAdoption: ['basic_expense_tracking']
        },
        valueScore: 500,
        retentionRisk: 'high',
        growthPotential: 'high',
        segmentType: 'usage'
      } as any);
    }

    return segments;
  }

  private createCompanySizeSegments(users: any[]): UserSegment[] {
    const segments: UserSegment[] = [];

    // Enterprise users (based on expense volume and user count)
    const enterpriseUsers = users.filter(u => u._count.expenses > 100 || u.userSessions.length > 20);
    if (enterpriseUsers.length > 0) {
      segments.push({
        id: 'enterprise_users',
        name: 'Enterprise Users',
        size: enterpriseUsers.length,
        percentage: 0,
        characteristics: {
          companySize: 'enterprise' as any,
          featureAdoption: ['advanced_analytics', 'api_integrations', 'custom_workflows']
        },
        valueScore: 10000,
        retentionRisk: 'low',
        growthPotential: 'low',
        segmentType: 'company_size'
      } as any);
    }

    // SMB users (smaller operations)
    const smbUsers = users.filter(u => u._count.expenses <= 100 && u.userSessions.length <= 20);
    if (smbUsers.length > 0) {
      segments.push({
        id: 'smb_users',
        name: 'SMB Users',
        size: smbUsers.length,
        percentage: 0,
        characteristics: {
          companySize: 'small_medium' as any,
          featureAdoption: ['basic_features', 'mobile_app']
        },
        valueScore: 1500,
        retentionRisk: 'medium',
        growthPotential: 'high',
        segmentType: 'company_size'
      } as any);
    }

    return segments;
  }

  /**
   * Generate segmentation insights
   */
  private generateSegmentationInsights(segments: UserSegment[]): SegmentationInsight[] {
    const insights: SegmentationInsight[] = [];

    // Identify high-value segments
    const highValueSegments = segments.filter(s => s.valueScore > 3000);
    if (highValueSegments.length > 0) {
      insights.push({
        insight: `High-value segments identified: ${highValueSegments.map(s => s.name).join(', ')}`,
        impact: 'high',
        confidence: 0.9,
        recommendation: 'Focus retention efforts and premium feature development on these segments',
        affectedSegments: highValueSegments.map(s => s.id)
      });
    }

    // Identify at-risk segments
    const atRiskSegments = segments.filter(s => s.retentionRisk === 'high');
    if (atRiskSegments.length > 0) {
      insights.push({
        insight: `${atRiskSegments.length} segments show high churn risk`,
        impact: 'high',
        confidence: 0.85,
        recommendation: 'Implement targeted retention campaigns for at-risk segments',
        affectedSegments: atRiskSegments.map(s => s.id)
      });
    }

    // Identify growth opportunities
    const growthSegments = segments.filter(s => s.growthPotential === 'high');
    if (growthSegments.length > 0) {
      insights.push({
        insight: `Growth potential in segments: ${growthSegments.map(s => s.name).join(', ')}`,
        impact: 'medium',
        confidence: 0.8,
        recommendation: 'Develop targeted acquisition campaigns for high-growth segments',
        affectedSegments: growthSegments.map(s => s.id)
      });
    }

    return insights;
  }

  /**
   * Calculate segment distribution
   */
  private calculateSegmentDistribution(segments: UserSegment[]): Record<string, number> {
    const totalUsers = segments.reduce((sum, segment) => sum + segment.size, 0);
    const distribution: Record<string, number> = {};

    segments.forEach(segment => {
      segment.percentage = (segment.size / totalUsers) * 100;
      distribution[segment.id] = segment.percentage;
    });

    return distribution;
  }

  /**
   * Calculate current revenue
   */
  private async calculateCurrentRevenue(): Promise<number> {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const revenue = await this.prisma.expense.aggregate({
        where: { createdAt: { gte: thirtyDaysAgo } },
        _sum: { amount: true }
      });

      return revenue._sum.amount ? Number(revenue._sum.amount) : 0;
    } catch (error) {
      logger.error('Error calculating current revenue:', error);
      return 0;
    }
  }

  /**
   * Calculate projected revenue
   */
  private async calculateProjectedRevenue(): Promise<number> {
    try {
      const currentRevenue = await this.calculateCurrentRevenue();
      const growthRate = await this.calculatePlatformGrowth('6m');

      // Simple projection based on recent growth
      const projectedGrowth = Math.max(0.05, growthRate / 100); // At least 5% growth
      return currentRevenue * (1 + projectedGrowth);
    } catch (error) {
      logger.error('Error calculating projected revenue:', error);
      return 0;
    }
  }

  /**
   * Identify revenue optimization opportunities
   */
  private async identifyRevenueOpportunities(): Promise<RevenueOpportunity[]> {
    try {
      const opportunities: RevenueOpportunity[] = [];

      // Upsell opportunities for power users
      const powerUsers = await this.prisma.user.findMany({
        include: {
          _count: {
            select: { expenses: true } as any
          }
        },
        take: 100
      });

      const highUsageUsers = powerUsers.filter(u => (u._count as any).expenses > 50).length;
      if (highUsageUsers > 10) {
        opportunities.push({
          type: 'upsell',
          description: 'Upgrade power users to premium plans with advanced analytics',
          potentialValue: highUsageUsers * 200, // $200/month additional per user
          successProbability: 0.3,
          effort: 'medium',
          targetSegments: ['power_users', 'enterprise_users']
        });
      }

      // Cross-sell opportunities (simplified - integrations not tracked at user level)
      const usersWithoutIntegrations = 0;

      if (usersWithoutIntegrations > 20) {
        opportunities.push({
          type: 'cross_sell',
          description: 'Promote integration add-ons for users without connected systems',
          potentialValue: usersWithoutIntegrations * 50, // $50/month per integration
          successProbability: 0.4,
          effort: 'low',
          targetSegments: ['smb_users', 'casual_users']
        });
      }

      return opportunities;
    } catch (error) {
      logger.error('Error identifying revenue opportunities:', error);
      return [];
    }
  }

  /**
   * Generate pricing insights
   */
  private async generatePricingInsights(): Promise<PricingInsight[]> {
    try {
      // Simplified pricing analysis based on usage patterns
      const insights: PricingInsight[] = [];

      // Analyze different user segments
      const segments = ['smb_users', 'enterprise_users', 'power_users'];

      segments.forEach(segment => {
        let currentPrice = 29; // Base price
        let optimalPrice = 29;
        let elasticity = -0.5; // Price elasticity
        let action: 'increase' | 'decrease' | 'maintain' = 'maintain';
        let impact = 0;

        switch (segment) {
          case 'smb_users':
            // SMBs are price sensitive
            optimalPrice = 19;
            elasticity = -1.2;
            action = 'decrease';
            impact = 25; // 25% increase in conversions
            break;
          case 'enterprise_users':
            // Enterprises value features over price
            optimalPrice = 99;
            elasticity = -0.3;
            action = 'increase';
            impact = 15; // 15% increase in revenue per user
            break;
          case 'power_users':
            // Power users want premium features
            optimalPrice = 79;
            elasticity = -0.4;
            action = 'increase';
            impact = 20; // 20% increase in revenue per user
            break;
        }

        insights.push({
          segment,
          currentPrice,
          optimalPrice,
          priceElasticity: elasticity,
          recommendedAction: action,
          expectedImpact: impact
        });
      });

      return insights;
    } catch (error) {
      logger.error('Error generating pricing insights:', error);
      return [];
    }
  }

  /**
   * Calculate churn prevention value
   */
  private async calculateChurnPreventionValue(): Promise<number> {
    try {
      // Estimate value of preventing churn based on customer lifetime value
      const totalUsers = await this.prisma.user.count();
      const avgRevenuePerUser = 1500; // $1,500 ARR per user estimate
      const churnRate = 0.1; // 10% annual churn
      const retentionImprovement = 0.3; // 30% improvement possible

      const annualChurnValue = totalUsers * avgRevenuePerUser * churnRate;
      return annualChurnValue * retentionImprovement;
    } catch (error) {
      logger.error('Error calculating churn prevention value:', error);
      return 0;
    }
  }

  /**
   * Calculate platform growth rate
   */
  private async calculatePlatformGrowth(timeframe: string): Promise<number> {
    try {
      const months = timeframe === '6m' ? 6 : timeframe === '1y' ? 12 : 24;
      const startDate = new Date(Date.now() - months * 30 * 24 * 60 * 60 * 1000);

      const currentUsers = await this.prisma.user.count();
      const pastUsers = await this.prisma.user.count({
        where: { createdAt: { lt: startDate } }
      });

      if (pastUsers === 0) return 0;

      return ((currentUsers - pastUsers) / pastUsers) * 100;
    } catch (error) {
      logger.error('Error calculating platform growth:', error);
      return 0;
    }
  }

  /**
   * Cache management
   */
  private getCachedData(key: string): any {
    const expiry = this.cacheExpiry.get(key);
    if (expiry && expiry > new Date()) {
      return this.marketDataCache.get(key);
    }
    return null;
  }

  private setCachedData(key: string, data: any): void {
    this.marketDataCache.set(key, data);
    // Cache for 1 hour
    this.cacheExpiry.set(key, new Date(Date.now() + 60 * 60 * 1000));
  }
}
