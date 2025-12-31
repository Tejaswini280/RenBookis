import { PrismaClient } from '@prisma/client';

export async function seedRecurringExpenses(prisma: PrismaClient, companyId: string) {
  console.log('🔄 Seeding recurring expenses...');

  const existingRecurring = await prisma.recurringExpense.findMany({ where: { companyId } });
  if (existingRecurring.length === 0) {
    await prisma.recurringExpense.createMany({
      data: [
        { amount: 299.99, currency: 'USD', fxRate: 1, category: 'Software', description: 'Adobe Creative Cloud', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 7*24*60*60*1000), companyId },
        { amount: 50, currency: 'USD', fxRate: 1, category: 'Office Supplies', description: 'Water delivery', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 14*24*60*60*1000), companyId },
        { amount: 1500, currency: 'USD', fxRate: 1, category: 'Utilities', description: 'Office rent', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 1*24*60*60*1000), companyId },
        { amount: 200, currency: 'USD', fxRate: 1, category: 'Utilities', description: 'Internet service', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 5*24*60*60*1000), companyId },
        { amount: 150, currency: 'USD', fxRate: 1, category: 'Software', description: 'Slack Pro subscription', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 10*24*60*60*1000), companyId },
        { amount: 500, currency: 'USD', fxRate: 1, category: 'Professional Development', description: 'Team training subscription', cadence: 'QUARTERLY', nextRunDate: new Date(Date.now() + 30*24*60*60*1000), companyId },
      ] as any
    });
  }
  console.log(`✅ Recurring Expenses: ${existingRecurring.length} existing, created ${6 - existingRecurring.length} new`);
}
