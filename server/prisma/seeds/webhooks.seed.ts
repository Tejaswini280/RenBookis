import { PrismaClient } from '@prisma/client';

export async function seedWebhooks(prisma: PrismaClient) {
  console.log('🔗 Seeding webhooks...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping webhook seeding');
    return;
  }

  const webhooks: any[] = [];
  const events = [
    'project.created', 'project.updated', 'project.completed',
    'invoice.created', 'invoice.paid', 'invoice.overdue',
    'user.created', 'user.updated', 'user.deleted',
    'expense.created', 'expense.approved', 'expense.rejected'
  ];

  companies.forEach(company => {
    // Create 2-5 webhooks per company
    const numWebhooks = Math.floor(Math.random() * 4) + 2;

    for (let i = 0; i < numWebhooks; i++) {
      const selectedEvents = events
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.floor(Math.random() * 4) + 2); // 2-5 events per webhook

      webhooks.push({
        companyId: company.id,
        name: `Webhook ${i + 1} - ${company.name}`,
        url: `https://api.${company.name.toLowerCase().replace(/\s+/g, '')}.com/webhooks/${Math.random().toString(36).substr(2, 8)}`,
        secret: Math.random().toString(36).substr(2, 32),
        events: selectedEvents,
        isActive: Math.random() > 0.2, // 80% active
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'RenBooks-Webhook/1.0',
          'X-API-Key': Math.random().toString(36).substr(2, 16)
        },
        retryPolicy: {
          maxRetries: Math.floor(Math.random() * 5) + 1,
          backoffMultiplier: 2,
          maxBackoffTime: 300 // 5 minutes
        },
        filters: {
          environment: ['production', 'staging', 'development'][Math.floor(Math.random() * 3)],
          source: 'web_app'
        },
        createdAt: new Date(company.createdAt.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000), // Within 30 days
        updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Within a week
      });
    }
  });

  if (webhooks.length > 0) {
    await prisma.webhook.createMany({
      data: webhooks,
      skipDuplicates: true
    });
  }

  console.log(`✅ Webhooks: created ${webhooks.length} webhook records`);
}