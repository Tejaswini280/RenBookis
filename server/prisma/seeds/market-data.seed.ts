import { PrismaClient } from '@prisma/client';

export async function seedMarketData(prisma: PrismaClient) {
  console.log('📊 Seeding market data...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping market data seeding');
    return;
  }

  const marketData: any[] = [];
  const sectors = ['technology', 'finance', 'healthcare', 'retail', 'manufacturing', 'consulting'];
  const indicators = ['market_size', 'growth_rate', 'competition_level', 'demand_trend', 'pricing_pressure'];

  companies.forEach(company => {
    // Create market data for each sector
    sectors.forEach(sector => {
      const baseValue = Math.random() * 5000000 + 1000000; // $1M - $6M
      const growthRate = (Math.random() - 0.5) * 20; // -10% to +10%

      marketData.push({
        companyId: company.id,
        sector,
        marketSize: baseValue.toString(),
        growthRate: growthRate.toString(),
        competitionLevel: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
        demandTrend: ['increasing', 'stable', 'decreasing'][Math.floor(Math.random() * 3)],
        pricingPressure: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
        keyIndicators: indicators.reduce((acc, indicator) => {
          acc[indicator] = Math.random() * 100;
          return acc;
        }, {} as Record<string, number>),
        dataSource: 'industry_reports,market_analysis,public_data',
        collectedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Within 30 days
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // 90 days from now
      });
    });
  });

  if (marketData.length > 0) {
    await prisma.marketData.createMany({
      data: marketData,
      skipDuplicates: true
    });
  }

  console.log(`✅ Market data: created ${marketData.length} market data records`);
}