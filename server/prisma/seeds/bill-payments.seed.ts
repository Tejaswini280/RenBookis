import { PrismaClient } from '@prisma/client';

export async function seedBillPayments(prisma: PrismaClient, companyId: string) {
  console.log('💳 Seeding bill payments...');

  const bills = await prisma.bill.findMany({ where: { companyId } });
  const users = await prisma.user.findMany({ where: { companyId } });

  if (bills.length === 0) {
    console.log('⚠️ No bills found, skipping bill payments seeding');
    return;
  }

  if (users.length === 0) {
    console.log('⚠️ No users found, skipping bill payments seeding');
    return;
  }

  const payments: any[] = [];
  const paymentMethods = ['Check', 'Wire Transfer', 'ACH', 'Credit Card', 'Cash'];

  for (const bill of bills) {
    // Create 1-2 payments per bill (some bills might be partially paid)
    const numPayments = Math.floor(Math.random() * 2) + 1;
    let remainingAmount = Number(bill.total);

    for (let i = 0; i < numPayments; i++) {
      if (remainingAmount <= 0) break;

      const paymentAmount = i === numPayments - 1 ? remainingAmount :
                           Math.round((remainingAmount * (0.5 + Math.random() * 0.5)) * 100) / 100;

      const paymentDate = new Date(bill.dueDate.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000);
      const createdByUser = users[Math.floor(Math.random() * users.length)];

      payments.push({
        billId: bill.id,
        vendorId: bill.vendorId,
        amount: paymentAmount,
        paymentDate,
        paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)] as any,
        reference: `REF-${companyId.slice(-6)}-${bill.id.slice(-6)}-${i + 1}`,
        notes: Math.random() > 0.7 ? `Payment for ${bill.description}` : null,
        createdBy: createdByUser.id,
        companyId
      });

      remainingAmount -= paymentAmount;
    }
  }

  await prisma.billPayment.createMany({ data: payments });
  console.log(`✅ Bill payments: created ${payments.length} payments`);
}