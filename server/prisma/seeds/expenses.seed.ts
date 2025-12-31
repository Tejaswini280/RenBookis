import { PrismaClient } from '@prisma/client';

export async function seedExpenses(prisma: PrismaClient, companyId: string) {
  console.log('💰 Seeding expenses...');

  const existingExpenses = await prisma.expense.findMany({ where: { companyId } });
  if (existingExpenses.length === 0) {
    const employees = await prisma.employee.findMany({ where: { companyId } });
    const categories = await prisma.category.findMany({ where: { companyId } });
    const projects = await prisma.project.findMany({ where: { companyId } });
    const company = await prisma.company.findUnique({ where: { id: companyId } });

    if (!company) {
      throw new Error(`Company ${companyId} not found`);
    }

    const expenseData: any[] = [];
    const catNames = categories.map(c => c.name);

    // For Tesseract AI (test company), create 200 expenses instead of 50
    const expenseCount = company.name === 'Tesseract AI' ? 200 : 50;

    for (let i = 0; i < expenseCount; i++) {
      const cat = catNames[i % catNames.length];
      const amt = Math.round((Math.random() * 900 + 50) * 100) / 100;
      const d = new Date();
      d.setDate(d.getDate() - (i % 30));
      const employee = employees[i % employees.length];
      const project = projects[i % projects.length];
      const statuses = ['Draft', 'Pending', 'Approved', 'Rejected'];
      const status = statuses[i % statuses.length];

      // Introduce some multi-currency rows
      const currencies = ['USD','EUR','GBP','INR'];
      const cur = currencies[i % currencies.length];
      const fx = cur === 'USD' ? 1 : (cur === 'EUR' ? 1.1 : (cur === 'GBP' ? 1.25 : 0.012));

      expenseData.push({
        amount: amt,
        amountBase: Math.round(amt * fx * 100) / 100,
        currency: cur,
        fxRate: fx,
        category: cat,
        subcategory: `${cat} Subcategory`,
        description: `${cat} expense #${i+1} - ${['Office supplies', 'Business travel', 'Client meeting', 'Software license', 'Equipment purchase'][i % 5]}`,
        date: d,
        merchant: ['Amazon', 'Staples', 'Uber', 'Adobe', 'Apple Store'][i % 5],
        status,
        receiptUrl: i % 3 === 0 ? `https://receipts.example.com/receipt-${i+1}.pdf` : null,
        employeeId: employee.id,
        employeeName: employee.name,
        projectId: project?.id,
        paymentMethod: ['Company Card', 'Personal Card', 'Cash', 'Bank Transfer'][i % 4],
        notes: i % 4 === 0 ? 'Additional notes for this expense' : null,
        companyId
      });
    }
    await prisma.expense.createMany({ data: expenseData });
    console.log(`✅ Expenses: ${existingExpenses.length} existing, created ${expenseCount - existingExpenses.length} new`);
  }
}
