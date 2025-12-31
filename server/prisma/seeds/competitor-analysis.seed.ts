import { PrismaClient } from '@prisma/client';

export async function seedCompetitorAnalysis(prisma: PrismaClient) {
  console.log('🏢 Seeding competitor analysis...');

  const competitors = [
    {
      competitorId: 'comp_a',
      name: 'ExpenseFlow Pro',
      marketShare: 15.2,
      growthRate: 8.3,
      strengths: [
        'Strong mobile app',
        'Intuitive user interface',
        'Excellent customer support'
      ],
      weaknesses: [
        'Limited integration options',
        'Higher pricing tier',
        'Fewer advanced features'
      ],
      threatLevel: 'medium',
      lastUpdated: new Date(),
      source: 'market_research'
    },
    {
      competitorId: 'comp_b',
      name: 'BizSpend Analytics',
      marketShare: 12.8,
      growthRate: 14.7,
      strengths: [
        'Advanced analytics capabilities',
        'Strong API ecosystem',
        'Enterprise-grade security'
      ],
      weaknesses: [
        'Complex user interface',
        'Steep learning curve',
        'Higher total cost of ownership'
      ],
      threatLevel: 'high',
      lastUpdated: new Date(),
      source: 'market_research'
    },
    {
      competitorId: 'comp_c',
      name: 'SimpleSpend',
      marketShare: 9.5,
      growthRate: 6.9,
      strengths: [
        'Easy to use',
        'Affordable pricing',
        'Good for small businesses'
      ],
      weaknesses: [
        'Limited scalability',
        'Fewer features',
        'Basic reporting capabilities'
      ],
      threatLevel: 'low',
      lastUpdated: new Date(),
      source: 'market_research'
    },
    {
      competitorId: 'comp_d',
      name: 'EnterpriseExpense',
      marketShare: 18.1,
      growthRate: 11.2,
      strengths: [
        'Comprehensive feature set',
        'Strong compliance features',
        'Excellent for large enterprises'
      ],
      weaknesses: [
        'Very expensive',
        'Complex implementation',
        'Long sales cycles'
      ],
      threatLevel: 'high',
      lastUpdated: new Date(),
      source: 'market_research'
    },
    {
      competitorId: 'comp_e',
      name: 'QuickBooks Expense',
      marketShare: 22.4,
      growthRate: 5.8,
      strengths: [
        'Integrated with QuickBooks',
        'Trusted brand',
        'Wide user base'
      ],
      weaknesses: [
        'Limited customization',
        'Fewer advanced features',
        'Integration limitations'
      ],
      threatLevel: 'high',
      lastUpdated: new Date(),
      source: 'market_research'
    }
  ];

  for (const competitor of competitors) {
    await prisma.competitorAnalysis.upsert({
      where: { competitorId: competitor.competitorId },
      update: competitor,
      create: competitor
    });
  }

  console.log(`✅ Competitor analysis seeded: ${competitors.length} competitors`);
}
