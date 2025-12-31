import { PrismaClient } from '@prisma/client';

export async function seedThirdPartyIntegrationLogs(prisma: PrismaClient, companyId: string) {
  console.log('📋 Seeding third party integration logs...');

  const integrations = await prisma.thirdPartyIntegration.findMany({ where: { companyId } });
  if (integrations.length === 0) {
    console.log('⚠️ No third party integrations found, skipping integration logs seeding');
    return;
  }

  const logs: any[] = [];
  const operations = ['sync', 'import', 'export', 'webhook'];
  const statuses = ['Completed', 'Failed', 'Running', 'Pending'];

  for (const integration of integrations) {
    // Create 5-10 log entries per integration
    const numLogs = Math.floor(Math.random() * 6) + 5;

    for (let i = 0; i < numLogs; i++) {
      const operation = operations[Math.floor(Math.random() * operations.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)] as any;
      const recordsProcessed = Math.floor(Math.random() * 100) + 10;
      const recordsFailed = status === 'Failed' || status === 'PartiallyFailed' ?
                           Math.floor(Math.random() * recordsProcessed * 0.1) : 0;

      const startedAt = new Date(Date.now() - (i + 1) * 24 * 60 * 60 * 1000); // One per day
      const completedAt = status !== 'Running' ? new Date(startedAt.getTime() + Math.random() * 300000) : null; // Up to 5 minutes

      logs.push({
        integrationId: integration.id,
        operation,
        status,
        recordsProcessed,
        recordsFailed,
        errorMessage: status === 'Failed' ? 'Connection timeout' : null,
        metadata: {
          operationId: `op_${integration.id.slice(-8)}_${i + 1}`,
          duration: completedAt ? completedAt.getTime() - startedAt.getTime() : null,
          source: operation === 'webhook' ? 'external_api' : 'scheduled_sync'
        },
        startedAt,
        completedAt
      });
    }
  }

  await prisma.thirdPartyIntegrationLog.createMany({ data: logs });
  console.log(`✅ Third party integration logs: created ${logs.length} log entries`);
}
