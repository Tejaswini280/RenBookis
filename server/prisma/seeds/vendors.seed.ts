import { PrismaClient } from '@prisma/client';

export async function seedVendors(prisma: PrismaClient, companyId: string) {
  console.log('🏪 Seeding vendors...');

  const existingVendors = await prisma.vendor.findMany({ where: { companyId } });
  if (existingVendors.length > 0) {
    console.log(`ℹ️  Vendors already exist (${existingVendors.length} found), skipping...`);
    return;
  }

  const vendors = [
    {
      name: 'Office Supplies Co.',
      email: 'orders@officesupplies.com',
      phone: '+1-555-0101',
      address: '123 Supply St, Business City, BC 12345',
      taxId: '12-3456789',
      website: 'https://officesupplies.com',
      services: ['Office Supplies', 'Stationery'],
      paymentTerms: 30,
      status: 'Active',
      companyId
    },
    {
      name: 'Tech Solutions Inc.',
      email: 'billing@techsolutions.com',
      phone: '+1-555-0202',
      address: '456 Tech Blvd, Silicon Valley, CA 94043',
      taxId: '98-7654321',
      website: 'https://techsolutions.com',
      services: ['IT Support', 'Software Development'],
      paymentTerms: 15,
      status: 'Active',
      companyId
    },
    {
      name: 'Professional Services LLC',
      email: 'admin@proservices.com',
      phone: '+1-555-0303',
      address: '789 Service Ave, Consulting City, CC 67890',
      taxId: '87-6543210',
      website: 'https://proservices.com',
      services: ['Consulting', 'Business Development'],
      paymentTerms: 30,
      status: 'Active',
      companyId
    }
  ];

  await prisma.vendor.createMany({
    data: vendors as any
  });

  console.log(`✅ Created ${vendors.length} vendors`);
}
