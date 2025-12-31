import { PrismaClient } from '@prisma/client';

export async function seedWebhookLogs(prisma: PrismaClient) {
  console.log('📝 Seeding webhook logs...');

  const webhooks = await prisma.webhook.findMany();
  if (webhooks.length === 0) {
    console.log('⚠️ No webhooks found, skipping webhook log seeding');
    return;
  }

  const webhookLogs: any[] = [];
  const statuses = ['success', 'failed', 'timeout', 'retry', 'pending'];
  const events = ['project.created', 'invoice.paid', 'user.updated', 'expense.approved'];

  webhooks.forEach(webhook => {
    // Create 10-30 logs per webhook
    const numLogs = Math.floor(Math.random() * 21) + 10;

    for (let i = 0; i < numLogs; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const event = events[Math.floor(Math.random() * events.length)];
      const sentAt = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000); // Within 30 days
      const responseTime = Math.floor(Math.random() * 5000) + 100; // 100-5100ms

      webhookLogs.push({
        webhookId: webhook.id,
        event,
        payload: {
          id: Math.random().toString(36).substr(2, 16),
          type: event,
          timestamp: sentAt.toISOString(),
          data: {
            name: 'Sample Data',
            value: Math.random() * 1000,
            status: 'active'
          }
        },
        status,
        httpStatus: status === 'success' ? 200 :
                   status === 'failed' ? 500 :
                   status === 'timeout' ? 408 : 202,
        responseTime,
        sentAt,
        responseReceivedAt: new Date(sentAt.getTime() + responseTime),
        responseBody: status === 'success' ?
                     { success: true, message: 'Event processed' } :
                     { error: 'Internal server error', code: 500 },
        errorMessage: status === 'failed' || status === 'timeout' ?
                     `Webhook ${status}: ${['Connection timeout', 'Invalid signature', 'Rate limit exceeded'][Math.floor(Math.random() * 3)]}` : null,
        retryCount: status === 'retry' ? Math.floor(Math.random() * 3) + 1 : 0,
        nextRetryAt: status === 'retry' ?
                    new Date(Date.now() + Math.random() * 3600 * 1000) : null, // Within 1 hour
        metadata: {
          userAgent: 'RenBooks-Webhook/1.0',
          contentType: 'application/json',
          contentLength: Math.floor(Math.random() * 10000) + 1000,
          ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
        }
      });
    }
  });

  if (webhookLogs.length > 0) {
    await prisma.webhookLog.createMany({
      data: webhookLogs,
      skipDuplicates: true
    });
  }

  console.log(`✅ Webhook logs: created ${webhookLogs.length} webhook log records`);
}