import { PrismaClient } from '@prisma/client';

export async function seedBIMetrics(prisma: PrismaClient) {
  console.log('📈 Seeding BI metrics...');

  const biMetrics = [
    {
      metricType: 'market_analysis',
      data: {
        totalMarketSize: 3200000000,
        growthRate: 15.2,
        segmentAnalysis: {
          enterprise: { size: 1200000000, growth: 18.5, opportunity: 'high' },
          midMarket: { size: 800000000, growth: 12.3, opportunity: 'medium' },
          smb: { size: 550000000, growth: 8.7, opportunity: 'low' }
        },
        competitivePosition: 'leader',
        marketShare: 8.5
      },
      generatedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      confidence: 0.85
    },
    {
      metricType: 'user_segmentation',
      data: {
        totalUsers: 6750,
        segments: [
          { name: 'Power Users', count: 1350, percentage: 20, value: 'high', retention: 0.95 },
          { name: 'Regular Users', count: 2700, percentage: 40, value: 'medium', retention: 0.82 },
          { name: 'Casual Users', count: 2025, percentage: 30, value: 'low', retention: 0.65 },
          { name: 'At Risk', count: 675, percentage: 10, value: 'low', retention: 0.35 }
        ],
        insights: [
          'Power users drive 60% of revenue',
          'Casual users have highest churn risk',
          'Enterprise segment shows strongest growth'
        ]
      },
      generatedAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      confidence: 0.92
    },
    {
      metricType: 'revenue_optimization',
      data: {
        currentRevenue: 12500000,
        projectedRevenue: 15800000,
        growthRate: 26.4,
        optimizationOpportunities: [
          { type: 'upsell', potential: 2100000, probability: 0.75, effort: 'medium' },
          { type: 'retention', potential: 1800000, probability: 0.85, effort: 'high' },
          { type: 'expansion', potential: 3200000, probability: 0.65, effort: 'high' }
        ],
        pricingInsights: [
          { segment: 'Enterprise', currentPrice: 299, optimalPrice: 349, elasticity: -1.2 },
          { segment: 'Mid-Market', currentPrice: 149, optimalPrice: 179, elasticity: -0.8 },
          { segment: 'SMB', currentPrice: 49, optimalPrice: 59, elasticity: -0.5 }
        ]
      },
      generatedAt: new Date(),
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
      confidence: 0.78
    },
    {
      metricType: 'churn_insights',
      data: {
        overallChurnRate: 0.12,
        churnBySegment: {
          enterprise: 0.05,
          midMarket: 0.08,
          smb: 0.22
        },
        churnReasons: [
          { reason: 'Competitor switching', percentage: 35 },
          { reason: 'Cost concerns', percentage: 28 },
          { reason: 'Feature gaps', percentage: 20 },
          { reason: 'Poor support', percentage: 12 },
          { reason: 'Other', percentage: 5 }
        ],
        preventionValue: 2850000,
        interventions: [
          { type: 'onboarding', impact: 0.4, cost: 25000 },
          { type: 'feature_training', impact: 0.6, cost: 45000 },
          { type: 'account_management', impact: 0.8, cost: 120000 }
        ]
      },
      generatedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      confidence: 0.88
    }
  ];

  for (const metric of biMetrics) {
    await prisma.bIMetrics.create({
      data: metric
    });
  }

  console.log(`✅ BI metrics seeded: ${biMetrics.length} metrics`);
}
