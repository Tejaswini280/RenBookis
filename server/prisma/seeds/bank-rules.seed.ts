import { PrismaClient } from '@prisma/client';

export async function seedBankRules(prisma: PrismaClient, companyId: string) {
  console.log('📋 Seeding bank rules...');

  const existingBankRules = await (prisma as any)['bankRule'].findMany({ where: { companyId } });
  if (existingBankRules.length === 0) {
    const projects = await prisma.project.findMany({ where: { companyId } });

    const bankRuleData: any[] = [
      {
        priority: 1,
        matchText: 'amazon|office depot|staples',
        category: 'Office Supplies',
        companyId
      },
      {
        priority: 2,
        matchText: 'uber|lyft|taxi|flight',
        category: 'Travel',
        companyId
      },
      {
        priority: 3,
        matchText: 'adobe|microsoft|google|aws|stripe',
        category: 'Software',
        companyId
      },
      {
        priority: 4,
        matchText: 'apple|dell|hp|lenovo',
        category: 'Equipment',
        companyId
      },
      {
        priority: 5,
        matchText: 'zoom|slack|teams',
        category: 'Professional Development',
        companyId
      }
    ];

    // Add project-based rules for some transactions
    if (projects.length > 0) {
      bankRuleData.push({
        priority: 6,
        matchText: 'consulting|freelance',
        category: 'Professional Development',
        projectId: projects[0].id,
        companyId
      });
    }

    await (prisma as any)['bankRule'].createMany({ data: bankRuleData });
  }
  console.log(`✅ Bank Rules: ${existingBankRules.length} existing, created ${6 - existingBankRules.length} new`);
}
