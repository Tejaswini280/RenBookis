import { PrismaClient } from '@prisma/client';

export async function seedChurnPredictions(prisma: PrismaClient) {
  console.log('🔮 Seeding churn predictions...');

  const clients = await prisma.client.findMany();
  if (clients.length === 0) {
    console.log('⚠️ No clients found, skipping churn prediction seeding');
    return;
  }

  const predictions: any[] = [];
  const riskLevels = ['low', 'medium', 'high', 'critical'];
  const reasons = [
    'reduced_activity',
    'payment_delays',
    'contract_expiring',
    'competitor_offers',
    'budget_cuts',
    'dissatisfaction',
    'merger_acquisition'
  ];

  clients.forEach(client => {
    // 40% chance of having a churn prediction
    if (Math.random() < 0.4) {
      const riskLevel = riskLevels[Math.floor(Math.random() * riskLevels.length)];
      const probability = riskLevel === 'low' ? Math.random() * 0.3 :
                         riskLevel === 'medium' ? Math.random() * 0.3 + 0.3 :
                         riskLevel === 'high' ? Math.random() * 0.3 + 0.6 : Math.random() * 0.2 + 0.8;

      const primaryReason = reasons[Math.floor(Math.random() * reasons.length)];
      const secondaryReasons = reasons.filter(r => r !== primaryReason)
                                     .sort(() => Math.random() - 0.5)
                                     .slice(0, Math.floor(Math.random() * 3) + 1);

      predictions.push({
        clientId: client.id,
        probability: probability,
        riskLevel,
        predictedChurnDate: new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000), // Within a year
        primaryReason,
        secondaryReasons,
        confidence: Math.random() * 0.3 + 0.7, // 0.7 to 1.0
        aiModelVersion: 'churn-v1.2.0',
        features: {
          activityScore: Math.random() * 100,
          paymentScore: Math.random() * 100,
          engagementScore: Math.random() * 100,
          contractScore: Math.random() * 100,
          marketScore: Math.random() * 100
        },
        mitigationSuggestions: [
          'increase_check_in_frequency',
          'offer_discount',
          'schedule_strategy_meeting',
          'provide_additional_services'
        ].sort(() => Math.random() - 0.5).slice(0, 2),
        createdAt: new Date(client.createdAt.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000) // Within 30 days
      });
    }
  });

  if (predictions.length > 0) {
    await prisma.churnPrediction.createMany({
      data: predictions,
      skipDuplicates: true
    });
  }

  console.log(`✅ Churn predictions: created ${predictions.length} prediction records`);
}