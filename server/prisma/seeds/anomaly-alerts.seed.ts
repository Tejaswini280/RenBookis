import { PrismaClient } from '@prisma/client';

export async function seedAnomalyAlerts(prisma: PrismaClient, companyId: string) {
  console.log('🚨 Seeding anomaly alerts...');

  const existingAnomalyAlerts = await prisma.anomalyAlert.findMany({ where: { companyId } });
  if (existingAnomalyAlerts.length === 0) {
    const expenses = await prisma.expense.findMany({ where: { companyId } });
    const anomalyAlertData: any[] = [];

    // Create alerts for some expenses
    for (let i = 0; i < Math.min(5, expenses.length); i++) {
      const expense = expenses[i];
      const alertTypes = [
        { type: 'High Amount', reason: 'Expense amount exceeds normal range', score: 0.85 },
        { type: 'Duplicate Transaction', reason: 'Similar transaction found within 30 days', score: 0.72 },
        { type: 'Unusual Merchant', reason: 'Merchant not typically used by employee', score: 0.68 },
        { type: 'Weekend Transaction', reason: 'Transaction occurred on weekend', score: 0.55 },
        { type: 'Unusual Category', reason: 'Expense category unusual for employee', score: 0.61 }
      ];

      const alert = alertTypes[i % alertTypes.length];
      anomalyAlertData.push({
        companyId,
        expenseId: expense.id,
        type: alert.type,
        reason: alert.reason,
        score: alert.score,
        status: 'Open'
      });
    }

    await prisma.anomalyAlert.createMany({ data: anomalyAlertData });
  }
  console.log(`✅ Anomaly Alerts: ${existingAnomalyAlerts.length} existing, created ${5 - existingAnomalyAlerts.length} new`);
}
