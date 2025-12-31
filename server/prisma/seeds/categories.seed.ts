import { PrismaClient } from '@prisma/client';

export async function seedCategories(prisma: PrismaClient, companyId: string) {
  console.log('📂 Seeding categories...');

  const existingCategories = await prisma.category.findMany({ where: { companyId } });
  if (existingCategories.length === 0) {
    await prisma.category.createMany({
      data: [
        { name: 'Travel', type: 'Travel', budgetLimit: 5000, companyId },
        { name: 'Office Supplies', type: 'Office Supplies', budgetLimit: 2000, companyId },
        { name: 'Marketing', type: 'Marketing', budgetLimit: 10000, companyId },
        { name: 'Software', type: 'Software', budgetLimit: 15000, companyId },
        { name: 'Equipment', type: 'Equipment', budgetLimit: 8000, companyId },
        { name: 'Meals & Entertainment', type: 'Meals & Entertainment', budgetLimit: 3000, companyId },
        { name: 'Professional Development', type: 'Professional Development', budgetLimit: 5000, companyId },
        { name: 'Utilities', type: 'Utilities', budgetLimit: 4000, companyId },
      ]
    });
  }

  console.log(`✅ Categories: ${existingCategories.length} existing, created ${8 - existingCategories.length} new`);
}
