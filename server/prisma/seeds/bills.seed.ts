import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

export async function seedBills(prisma: PrismaClient, companyId: string) {
  console.log('💰 Seeding bills...');

  const vendors = await prisma.vendor.findMany({ where: { companyId } });
  const users = await prisma.user.findMany({ where: { companyId } });

  if (vendors.length === 0 || users.length === 0) {
    console.log('⚠️ No vendors or users found, skipping bill seeding');
    return;
  }

  const bills: any[] = [];
  const statuses = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];

  vendors.forEach(vendor => {
    // Create 1-3 bills per vendor
    const numBills = Math.floor(Math.random() * 3) + 1;

    for (let i = 0; i < numBills; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const user = users[Math.floor(Math.random() * users.length)];
      const billDate = new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000); // Within 90 days
      const dueDate = new Date(billDate.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000); // Up to 30 days after bill date

      const subtotal = Math.random() * 5000 + 500;
      const taxAmount = Math.random() * 500 + 50;
      const total = subtotal + taxAmount;

      bills.push({
        vendorId: vendor.id,
        billNumber: `BILL-${vendor.id.slice(-6).toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
        issueDate: billDate,
        dueDate,
        status,
        subtotal: new Decimal(subtotal.toFixed(2)),
        taxAmount: new Decimal(taxAmount.toFixed(2)),
        total: new Decimal(total.toFixed(2)),
        description: `Bill for services - ${vendor.name}`,
        category: 'services',
        notes: `Bill for services - ${vendor.name}`,
        createdBy: user.id,
        companyId
      });
    }
  });

  if (bills.length > 0) {
    await prisma.bill.createMany({
      data: bills,
      skipDuplicates: true
    });
  }

  console.log(`✅ Bills: created ${bills.length} bill records`);
}