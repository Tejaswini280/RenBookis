import { PrismaClient } from '@prisma/client';

export async function seedBankAccounts(prisma: PrismaClient, companyId: string) {
  console.log('🏦 Seeding bank accounts...');

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    console.log('⚠️ Company not found, skipping bank accounts seeding');
    return;
  }

  // Create 1-3 bank accounts per company
  const accountCount = company.name === 'Tesseract AI' ? 3 : Math.floor(Math.random() * 3) + 1;
  const accounts = [];

  const bankNames = ['Chase', 'Bank of America', 'Wells Fargo', 'HSBC', 'Barclays', 'Santander', 'Lloyds', 'NatWest'];
  const accountTypes = ['checking', 'savings', 'credit_card'];

  for (let i = 0; i < accountCount; i++) {
    const accountType = accountTypes[i % accountTypes.length];
    const bankName = bankNames[i % bankNames.length];
    const balance = Math.round((Math.random() * 100000 + 10000) * 100) / 100;

    accounts.push({
      companyId,
      name: `${company.name} ${accountType.charAt(0).toUpperCase() + accountType.slice(1)} Account`,
      accountNumber: `****${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
      accountType,
      institutionName: bankName,
      institutionId: `INST_${String(i + 1).padStart(3, '0')}`,
      connectionId: `CONN_${companyId.slice(-8)}_${i + 1}`,
      accessToken: `encrypted_token_${companyId.slice(-8)}_${i + 1}`, // In real app, this would be encrypted
      lastSyncAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Last 7 days
      balance,
      currency: company.currency,
      isActive: Math.random() > 0.1 // 90% active
    });
  }

  await prisma.bankAccount.createMany({ data: accounts });
  console.log(`✅ Bank accounts: created ${accounts.length} accounts`);
}
