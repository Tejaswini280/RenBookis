import { PrismaClient } from '@prisma/client';

export async function seedBankTransactions(prisma: PrismaClient, companyId: string) {
  console.log('🏦 Seeding bank transactions...');

  const existingBankTransactions = await (prisma as any)['bankTransaction'].findMany({ where: { companyId } });
  if (existingBankTransactions.length === 0) {
    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      throw new Error(`Company ${companyId} not found`);
    }

    const merchants = ['Amazon', 'Office Depot', 'Uber', 'Adobe', 'Apple Store', 'Microsoft', 'Google', 'AWS', 'Stripe', 'PayPal'];
    const descriptions = ['Office Supplies', 'Business Travel', 'Software License', 'Hardware Purchase', 'Cloud Services', 'Marketing', 'Consulting', 'Training', 'Insurance', 'Utilities'];
    const validStatuses = ['Unreconciled', 'Matched', 'PartiallyMatched', 'Cleared'];

    const bankTransactionData: any[] = [];
    for (let i = 0; i < 25; i++) {
      const amount = Math.round((Math.random() * 500 + 10) * 100) / 100;
      const date = new Date();
      date.setDate(date.getDate() - (i % 30));
      const merchant = merchants[i % merchants.length];
      const description = descriptions[i % descriptions.length];

      bankTransactionData.push({
        date,
        description: `${merchant} - ${description}`,
        amount,
        currency: company.currency || 'USD',
        merchant,
        account: `Checking Account ${i % 3 + 1}`,
        status: validStatuses[i % validStatuses.length],
        companyId
      });
    }

    await (prisma as any)['bankTransaction'].createMany({ data: bankTransactionData });
  }
  console.log(`✅ Bank Transactions: ${existingBankTransactions.length} existing, created ${25 - existingBankTransactions.length} new`);
}
