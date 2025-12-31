import { PrismaClient } from '@prisma/client';

export async function seedAICategorizationFeedback(prisma: PrismaClient) {
  console.log('🤖 Seeding AI categorization feedbacks...');

  const users = await prisma.user.findMany();
  if (users.length === 0) {
    console.log('⚠️ No users found, skipping AI categorization feedback seeding');
    return;
  }

  const expenses = await prisma.expense.findMany({
    select: {
      id: true,
      description: true,
      merchant: true,
      amount: true,
      paymentMethod: true,
      companyId: true,
      createdAt: true
    }
  });
  if (expenses.length === 0) {
    console.log('⚠️ No expenses found, skipping AI categorization feedback seeding');
    return;
  }

  const feedbacks: any[] = [];
  const feedbackTypes = ['helpful', 'incorrect', 'needs_improvement', 'excellent'];
  const categories = ['office_supplies', 'travel', 'software', 'marketing', 'utilities'];

  expenses.slice(0, 20).forEach(expense => {
    // 30% chance of having feedback
    if (Math.random() < 0.3) {
      const user = users[Math.floor(Math.random() * users.length)];
      const originalCategory = categories[Math.floor(Math.random() * categories.length)];
      const correctedCategory = categories[Math.floor(Math.random() * categories.length)];
      const feedbackType = feedbackTypes[Math.floor(Math.random() * feedbackTypes.length)];

      feedbacks.push({
        userId: user.id,
        companyId: expense.companyId,
        expenseDescription: expense.description,
        expenseMerchant: expense.merchant || undefined,
        expenseAmount: expense.amount,
        expensePaymentMethod: expense.paymentMethod || undefined,
        selectedCategory: correctedCategory,
        createdAt: new Date(expense.createdAt.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000) // Within a week
      });
    }
  });

  if (feedbacks.length > 0) {
    await prisma.aICategorizationFeedback.createMany({
      data: feedbacks,
      skipDuplicates: true
    });
  }

  console.log(`✅ AI categorization feedbacks: created ${feedbacks.length} feedback records`);
}