import { PrismaClient } from '@prisma/client';

export async function seedIntegrationMappings(prisma: PrismaClient, companyId: string) {
  console.log('🔗 Seeding integration mappings...');

  const integrations = await prisma.integration.findMany({ where: { companyId } });
  if (integrations.length === 0) {
    console.log('⚠️ No integrations found, skipping integration mapping seeding');
    return;
  }

  const mappings: any[] = [];
  const fieldTypes = ['string', 'number', 'date', 'boolean', 'json'];
  const mappingTypes = ['direct', 'transform', 'lookup', 'concatenate'];

  integrations.forEach(integration => {
    // Create 3-8 entity mappings per integration
    const numMappings = Math.floor(Math.random() * 6) + 3;
    const entityTypes = ['project', 'task', 'user', 'invoice', 'client'];
    const mappingTypes = ['bidirectional', 'import_only', 'export_only'];
    const syncStatuses = ['synced', 'pending', 'failed'];

    for (let i = 0; i < numMappings; i++) {
      mappings.push({
        integrationId: integration.id,
        entityType: entityTypes[Math.floor(Math.random() * entityTypes.length)],
        externalId: `EXT-${Math.random().toString(36).substr(2, 8)}`,
        internalId: Math.random().toString(36).substr(2, 8),
        mappingType: mappingTypes[Math.floor(Math.random() * mappingTypes.length)],
        lastSyncedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Within a week
        syncStatus: syncStatuses[Math.floor(Math.random() * syncStatuses.length)]
      });
    }
  });

  if (mappings.length > 0) {
    await prisma.integrationMapping.createMany({
      data: mappings,
      skipDuplicates: true
    });
  }

  console.log(`✅ Integration mappings: created ${mappings.length} mapping records`);
}