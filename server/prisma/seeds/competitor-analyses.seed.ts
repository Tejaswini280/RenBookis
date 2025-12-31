import { PrismaClient } from '@prisma/client';

export async function seedCompetitorAnalysis(prisma: PrismaClient) {
  console.log('🏢 Seeding competitor analyses...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping competitor analysis seeding');
    return;
  }

  const analyses: any[] = [];
  const competitors = [
    'TechCorp Solutions', 'DataFlow Inc', 'CloudSync Ltd', 'BizMetrics Pro',
    'WorkWise Systems', 'TaskMaster Plus', 'ProjectFlow', 'TeamSync Pro',
    'ReportWise', 'AnalyticsHub', 'WorkflowMax', 'BizIntellect'
  ];

  companies.forEach(company => {
    // Create 3-5 competitor analyses per company
    const numCompetitors = Math.floor(Math.random() * 3) + 3;

    for (let i = 0; i < numCompetitors; i++) {
      const competitor = competitors[Math.floor(Math.random() * competitors.length)];
      const marketShare = Math.random() * 30 + 5; // 5-35%
      const threatLevel = marketShare > 25 ? 'high' :
                         marketShare > 15 ? 'medium' : 'low';

      analyses.push({
        companyId: company.id,
        competitorName: competitor,
        marketShare: marketShare,
        threatLevel,
        strengths: [
          'strong_brand_recognition',
          'extensive_feature_set',
          'large_user_base',
          'aggressive_pricing',
          'good_customer_support'
        ].sort(() => Math.random() - 0.5).slice(0, 3),
        weaknesses: [
          'outdated_ui',
          'limited_integrations',
          'high_cost',
          'poor_mobile_support',
          'slow_updates'
        ].sort(() => Math.random() - 0.5).slice(0, 2),
        opportunities: [
          'expand_to_new_markets',
          'improve_mobile_app',
          'enhance_reporting',
          'add_ai_features'
        ].sort(() => Math.random() - 0.5).slice(0, 2),
        pricing: {
          basic: Math.floor(Math.random() * 20) + 15, // $15-35
          pro: Math.floor(Math.random() * 40) + 35, // $35-75
          enterprise: Math.floor(Math.random() * 100) + 100 // $100-200
        },
        keyFeatures: [
          'project_management',
          'time_tracking',
          'expense_management',
          'reporting',
          'integrations'
        ].sort(() => Math.random() - 0.5).slice(0, 4),
        lastUpdated: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000), // Within 90 days
        dataSource: 'market_research,public_data,industry_reports'
      });
    }
  });

  if (analyses.length > 0) {
    await prisma.competitorAnalysis.createMany({
      data: analyses,
      skipDuplicates: true
    });
  }

  console.log(`✅ Competitor analyses: created ${analyses.length} analysis records`);
}
