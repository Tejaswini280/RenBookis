import { PrismaClient } from '@prisma/client';

export async function seedInvoices(prisma: PrismaClient, companyId: string) {
  console.log('📄 Seeding invoices...');

  const existingInvoices = await prisma.invoice.findMany({ where: { companyId } });
  if (existingInvoices.length === 0) {
    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      throw new Error(`Company ${companyId} not found`);
    }

    const clients = await prisma.client.findMany({ where: { companyId } });
    if (clients.length < 2) {
      console.log('⚠️  Not enough clients to create invoices');
      return;
    }

    const client1 = clients[0];
    const client2 = clients[1];

    const inv1 = await prisma.invoice.create({
      data: {
        invoiceNumber: `${company.currency === 'INR' ? 'INV-IN' : company.currency === 'GBP' ? 'INV-UK' : company.currency === 'AUD' ? 'INV-AU' : 'INV'}-2025-001`,
        clientId: client1.id,
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 30*24*60*60*1000),
        subtotal: company.currency === 'INR' ? 500000 : company.currency === 'GBP' ? 6000 : company.currency === 'AUD' ? 12000 : 8400,
        taxRate: company.currency === 'INR' ? 18 : 8.5,
        taxAmount: company.currency === 'INR' ? 90000 : company.currency === 'GBP' ? 510 : company.currency === 'AUD' ? 1020 : 714,
        total: company.currency === 'INR' ? 590000 : company.currency === 'GBP' ? 6510 : company.currency === 'AUD' ? 13020 : 9114,
        status: 'Sent',
        paymentMethod: 'Bank Transfer',
        notes: 'Payment due within 30 days',
        companyId,
        items: {
          create: company.currency === 'INR' ? [
            { description: 'AI Development Services', quantity: 100, rate: 4000, amount: 400000 },
            { description: 'Machine Learning Consulting', quantity: 25, rate: 4000, amount: 100000 }
          ] : company.currency === 'GBP' ? [
            { description: 'Web Development Services', quantity: 40, rate: 100, amount: 4000 },
            { description: 'UI/UX Design', quantity: 20, rate: 100, amount: 2000 }
          ] : company.currency === 'AUD' ? [
            { description: 'Web Development Services', quantity: 80, rate: 100, amount: 8000 },
            { description: 'UI/UX Design', quantity: 40, rate: 100, amount: 4000 }
          ] : [
            { description: 'Web Development Services', quantity: 40, rate: 150, amount: 6000 },
            { description: 'UI/UX Design', quantity: 20, rate: 120, amount: 2400 }
          ]
        }
      }
    });

    await prisma.invoice.create({
      data: {
        invoiceNumber: `${company.currency === 'INR' ? 'INV-IN' : company.currency === 'GBP' ? 'INV-UK' : company.currency === 'AUD' ? 'INV-AU' : 'INV'}-2025-002`,
        clientId: client2.id,
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 15*24*60*60*1000),
        subtotal: company.currency === 'INR' ? 300000 : company.currency === 'GBP' ? 3500 : company.currency === 'AUD' ? 7000 : 5000,
        taxRate: company.currency === 'INR' ? 18 : 8.5,
        taxAmount: company.currency === 'INR' ? 54000 : company.currency === 'GBP' ? 297.5 : company.currency === 'AUD' ? 595 : 425,
        total: company.currency === 'INR' ? 354000 : company.currency === 'GBP' ? 3797.5 : company.currency === 'AUD' ? 7595 : 5425,
        status: 'Paid',
        paidDate: new Date(),
        paymentMethod: 'Credit Card',
        notes: 'Payment received on time',
        companyId,
        items: {
          create: company.currency === 'INR' ? [
            { description: 'AI Consulting Services', quantity: 1, rate: 300000, amount: 300000 }
          ] : company.currency === 'GBP' ? [
            { description: 'Monthly Consulting', quantity: 1, rate: 3500, amount: 3500 }
          ] : company.currency === 'AUD' ? [
            { description: 'Monthly Consulting', quantity: 1, rate: 7000, amount: 7000 }
          ] : [
            { description: 'Monthly Consulting', quantity: 1, rate: 5000, amount: 5000 }
          ]
        }
      }
    });
  }
  console.log(`✅ Invoices: ${existingInvoices.length} existing, created ${2 - existingInvoices.length} new`);
}
