import { PrismaClient } from '@prisma/client';

export async function seedIntegrationSyncLogs(prisma: PrismaClient) {
  console.log('🔄 Seeding integration sync logs...');

  const integrations = await prisma.integration.findMany();
  if (integrations.length === 0) {
    console.log('⚠️ No integrations found, skipping integration sync log seeding');
    return;
  }

  const syncLogs: any[] = [];
  const statuses = ['success', 'partial_success', 'failed', 'timeout', 'auth_error'];
  const syncTypes = ['full_sync', 'incremental', 'manual', 'scheduled', 'webhook'];

  integrations.forEach(integration => {
    // Create 5-15 sync logs per integration
    const numLogs = Math.floor(Math.random() * 11) + 5;

    for (let i = 0; i < numLogs; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const syncType = syncTypes[Math.floor(Math.random() * syncTypes.length)];
      const startedAt = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000); // Within 30 days
      const completedAt = new Date(startedAt.getTime() + Math.floor(Math.random() * 300 + 30) * 1000); // 30-330 seconds later

      syncLogs.push({
        integrationId: integration.id,
        syncType,
        status,
        startedAt,
        completedAt,
        recordsProcessed: status === 'success' || status === 'partial_success' ?
                         Math.floor(Math.random() * 1000) + 10 : 0,
        recordsCreated: Math.floor(Math.random() * 100) + 1,
        recordsUpdated: Math.floor(Math.random() * 200) + 5,
        recordsFailed: status === 'partial_success' || status === 'failed' ?
                      Math.floor(Math.random() * 50) + 1 : 0,
        error: status === 'failed' || status === 'auth_error' || status === 'timeout' ?
                     `Sync ${status.replace('_', ' ')}: ${['Connection timeout', 'Authentication failed', 'API rate limit exceeded', 'Invalid response format'][Math.floor(Math.random() * 4)]}` : null,
        metadata: {
          apiVersion: 'v2.1',
          endpoint: `/api/${integration.category}/sync`,
          requestId: Math.random().toString(36).substr(2, 16),
          retryCount: status === 'failed' ? Math.floor(Math.random() * 3) : 0,
          bandwidthUsed: Math.floor(Math.random() * 1000000) + 100000 // bytes
        },
      });
    }
  });

  if (syncLogs.length > 0) {
    await prisma.integrationSyncLog.createMany({
      data: syncLogs,
      skipDuplicates: true
    });
  }

  console.log(`✅ Integration sync logs: created ${syncLogs.length} sync log records`);
}