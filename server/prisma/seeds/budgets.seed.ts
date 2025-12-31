import { PrismaClient } from '@prisma/client';

export async function seedBudgets(prisma: PrismaClient, companyId: string) {
  console.log('💰 Seeding budgets...');

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    console.log('⚠️ No company found, skipping budgets seeding');
    return;
  }

  const categories = await prisma.category.findMany({ where: { companyId } });
  if (categories.length === 0) {
    console.log('⚠️ No categories found, skipping budgets seeding');
    return;
  }

  const budgets: any[] = [];
  const currentYear = new Date().getFullYear();

  // Create quarterly budgets for different categories
  const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
  const budgetTypes = ['operating', 'capital', 'marketing', 'personnel'];

  categories.slice(0, 6).forEach((category, categoryIndex) => {
    budgetTypes.forEach((budgetType, typeIndex) => {
      quarters.forEach((quarter, quarterIndex) => {
        const baseAmount = budgetType === 'operating' ? 50000 :
                          budgetType === 'capital' ? 100000 :
                          budgetType === 'marketing' ? 25000 : 75000;

        const variance = (Math.random() - 0.5) * 0.4; // ±20% variance
        const allocatedAmount = Math.round(baseAmount * (1 + variance));

        budgets.push({
          name: `${category.name} ${budgetType} ${quarter} ${currentYear}`,
          categoryId: category.id,
          period: `${currentYear}-${quarter}`,
          budgetedAmount: allocatedAmount.toString(),
          spentAmount: Math.round(allocatedAmount * (Math.random() * 0.8)).toString(), // 0-80% spent
          startDate: new Date(currentYear, quarterIndex * 3, 1),
          endDate: new Date(currentYear, (quarterIndex + 1) * 3, 0),
          isActive: Math.random() > 0.3, // 70% active
          companyId
        });
      });
    });
  });

  await prisma.budget.createMany({
    data: budgets,
    skipDuplicates: true
  });

  console.log(`✅ Budgets: created ${budgets.length} budget records`);
}
