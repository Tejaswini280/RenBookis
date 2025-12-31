import { PrismaClient } from '@prisma/client';

export async function seedSubscriptions(prisma: PrismaClient) {
  console.log('📧 Seeding subscriptions...');

  const companies = await prisma.company.findMany();
  const users = await prisma.user.findMany();

  if (companies.length === 0 || users.length === 0) {
    console.log('⚠️ No companies or users found, skipping subscription seeding');
    return;
  }

  const subscriptions: any[] = [];
  const serviceTypes = ['software_license', 'cloud_service', 'professional_service', 'maintenance', 'consulting'];
  const billingCycles = ['monthly', 'quarterly', 'annual', 'one_time'];
  const statuses = ['active', 'pending', 'suspended', 'cancelled', 'expired'];

  companies.forEach(company => {
    // Create 2-6 subscriptions per company
    const numSubscriptions = Math.floor(Math.random() * 5) + 2;

    for (let i = 0; i < numSubscriptions; i++) {
      const serviceType = serviceTypes[Math.floor(Math.random() * serviceTypes.length)];
      const billingCycle = billingCycles[Math.floor(Math.random() * billingCycles.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const user = users[Math.floor(Math.random() * users.length)];

      const monthlyAmount = Math.random() * 5000 + 500; // $500-$5500
      const startDate = new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000); // Within 1 year

      let endDate;
      switch (billingCycle) {
        case 'monthly':
          endDate = new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000);
          break;
        case 'quarterly':
          endDate = new Date(startDate.getTime() + 90 * 24 * 60 * 60 * 1000);
          break;
        case 'annual':
          endDate = new Date(startDate.getTime() + 365 * 24 * 60 * 60 * 1000);
          break;
        case 'one_time':
          endDate = null;
          break;
      }

      subscriptions.push({
        companyId: company.id,
        serviceName: `${serviceType.replace('_', ' ')} - ${['Basic', 'Pro', 'Enterprise'][Math.floor(Math.random() * 3)]}`,
        serviceType,
        provider: ['Microsoft', 'AWS', 'Google', 'Adobe', 'Slack', 'Zoom', 'Atlassian'][Math.floor(Math.random() * 7)],
        billingCycle,
        amount: monthlyAmount.toString(),
        currency: 'USD',
        startDate,
        endDate,
        status,
        autoRenew: billingCycle !== 'one_time' && Math.random() > 0.3, // 70% auto-renew for recurring
        contractNumber: `CONTRACT-${company.id.slice(-6).toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
        managedBy: user.id,
        description: `Subscription for ${serviceType} services`,
        terms: {
          cancellationPolicy: '30 days notice',
          paymentTerms: 'Net 30',
          supportLevel: ['Basic', 'Premium', 'Enterprise'][Math.floor(Math.random() * 3)],
          userLimit: Math.floor(Math.random() * 100) + 10
        },
        metadata: {
          category: serviceType,
          priority: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
          department: ['IT', 'Finance', 'Marketing', 'Operations'][Math.floor(Math.random() * 4)]
        },
        createdAt: startDate,
        updatedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) // Within 30 days
      });
    }
  });

  if (subscriptions.length > 0) {
    await prisma.subscription.createMany({
      data: subscriptions,
      skipDuplicates: true
    });
  }

  console.log(`✅ Subscriptions: created ${subscriptions.length} subscription records`);
}