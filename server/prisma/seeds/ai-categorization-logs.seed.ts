import { PrismaClient } from '@prisma/client';

export async function seedAICategorizationLog(prisma: PrismaClient) {
  console.log('🤖 Seeding AI categorization logs...');

  const expenses = await prisma.expense.findMany();
  if (expenses.length === 0) {
    console.log('⚠️ No expenses found, skipping AI categorization log seeding');
    return;
  }

  const logs: any[] = [];
  const categories = ['office_supplies', 'travel', 'software', 'marketing', 'utilities', 'meals', 'equipment'];

  expenses.forEach(expense => {
    // Log entry for each expense categorization
    const category = categories[Math.floor(Math.random() * categories.length)];

    logs.push({
      expenseId: expense.id,
      companyId: expense.companyId,
      suggestedCategories: [category],
      selectedCategory: category,
      accepted: Math.random() > 0.3, // 70% acceptance rate
      responseTime: Math.floor(Math.random() * 500) + 100, // 100-600ms
      createdAt: expense.createdAt
    });
  });

  if (logs.length > 0) {
    await prisma.aICategorizationLog.createMany({
      data: logs,
      skipDuplicates: true
    });
  }

  console.log(`✅ AI categorization logs: created ${logs.length} log records`);
}