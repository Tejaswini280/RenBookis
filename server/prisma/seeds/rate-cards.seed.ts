import { PrismaClient } from '@prisma/client';

export async function seedRateCards(prisma: PrismaClient, companyId: string) {
  console.log('💰 Seeding rate cards...');

  const existingRateCards = await (prisma as any)['rateCard'].findMany({ where: { companyId } });
  if (existingRateCards.length === 0) {
    const rateCardData: any[] = [
      {
        role: 'Software Engineer',
        hourlyRate: 75.00,
        effectiveFrom: new Date('2024-01-01'),
        companyId
      },
      {
        role: 'Senior Software Engineer',
        hourlyRate: 95.00,
        effectiveFrom: new Date('2024-01-01'),
        companyId
      },
      {
        role: 'Project Manager',
        hourlyRate: 85.00,
        effectiveFrom: new Date('2024-01-01'),
        companyId
      },
      {
        role: 'Designer',
        hourlyRate: 70.00,
        effectiveFrom: new Date('2024-01-01'),
        companyId
      },
      {
        role: 'Accountant',
        hourlyRate: 65.00,
        effectiveFrom: new Date('2024-01-01'),
        companyId
      },
      {
        role: 'Consultant',
        hourlyRate: 120.00,
        effectiveFrom: new Date('2024-01-01'),
        companyId
      }
    ];

    await (prisma as any)['rateCard'].createMany({ data: rateCardData });
  }
  console.log(`✅ Rate Cards: ${existingRateCards.length} existing, created ${6 - existingRateCards.length} new`);
}
