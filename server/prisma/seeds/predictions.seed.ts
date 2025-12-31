import { PrismaClient } from '@prisma/client';

export async function seedPredictions(prisma: PrismaClient) {
  console.log('🔮 Seeding general predictions...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping prediction seeding');
    return;
  }

  const predictions: any[] = [];
  const predictionTypes = [
    'revenue_forecast',
    'expense_trend',
    'project_completion',
    'resource_utilization',
    'budget_variance',
    'client_retention'
  ];

  companies.forEach(company => {
    // Create 5-10 predictions per company
    const numPredictions = Math.floor(Math.random() * 6) + 5;

    for (let i = 0; i < numPredictions; i++) {
      const type = predictionTypes[Math.floor(Math.random() * predictionTypes.length)];
      const confidence = Math.random() * 0.4 + 0.6; // 0.6 to 1.0

      let predictedValue, actualValue, accuracy;
      switch (type) {
        case 'revenue_forecast':
          predictedValue = (Math.random() * 100000 + 50000).toString();
          actualValue = Math.random() > 0.7 ? null : (Math.random() * 100000 + 50000).toString();
          break;
        case 'expense_trend':
          predictedValue = (Math.random() * 30000 + 10000).toString();
          actualValue = Math.random() > 0.7 ? null : (Math.random() * 30000 + 10000).toString();
          break;
        case 'project_completion':
          predictedValue = Math.floor(Math.random() * 100).toString(); // percentage
          actualValue = Math.random() > 0.7 ? null : Math.floor(Math.random() * 100).toString();
          break;
        default:
          predictedValue = (Math.random() * 1000 + 100).toString();
          actualValue = Math.random() > 0.7 ? null : (Math.random() * 1000 + 100).toString();
      }

      if (actualValue) {
        const predicted = parseFloat(predictedValue);
        const actual = parseFloat(actualValue);
        accuracy = Math.max(0, 1 - Math.abs(predicted - actual) / Math.max(predicted, actual));
      }

      predictions.push({
        companyId: company.id,
        type,
        predictedValue,
        actualValue,
        confidence,
        accuracy,
        timeFrame: ['weekly', 'monthly', 'quarterly', 'yearly'][Math.floor(Math.random() * 4)],
        aiModelVersion: 'predictive-v1.3.0',
        features: {
          historicalData: Math.random() * 100,
          marketConditions: Math.random() * 100,
          seasonalFactors: Math.random() * 100,
          externalFactors: Math.random() * 100
        },
        metadata: {
          dataQuality: Math.random() * 100,
          sampleSize: Math.floor(Math.random() * 1000) + 100,
          lastRetrained: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
        },
        predictedAt: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000), // Within 60 days
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
      });
    }
  });

  if (predictions.length > 0) {
    await prisma.prediction.createMany({
      data: predictions,
      skipDuplicates: true
    });
  }

  console.log(`✅ Predictions: created ${predictions.length} prediction records`);
}