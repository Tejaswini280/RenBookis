import { PrismaClient } from '@prisma/client';

export async function seedIntegrations(prisma: PrismaClient, companyId: string) {
  console.log('🔗 Seeding integrations...');

  const integrations = [
    {
      name: 'GitHub Integration',
      provider: 'github',
      category: 'development',
      status: 'active',
      config: {
        repository: 'renbooks/expense-management',
        webhookSecret: 'gh_webhook_secret_123',
        events: ['push', 'pull_request', 'issues']
      },
      settings: {
        autoSync: true,
        syncFrequency: 3600000, // 1 hour
        notifications: true
      },
      description: 'Sync project repositories and track development activity',
      icon: 'github',
      version: '2.1.0',
      lastSyncAt: new Date(Date.now() - 30 * 60 * 1000) // 30 minutes ago
    },
    {
      name: 'Slack Workspace',
      provider: 'slack',
      category: 'communication',
      status: 'active',
      config: {
        teamId: 'T123456789',
        botToken: 'xoxb-slack-token',
        channels: ['expense-approvals', 'system-notifications']
      },
      settings: {
        autoPost: true,
        mentionUsers: true,
        includeDetails: false
      },
      description: 'Send notifications and updates to Slack channels',
      icon: 'slack',
      version: '1.8.3',
      lastSyncAt: new Date(Date.now() - 15 * 60 * 1000) // 15 minutes ago
    },
    {
      name: 'QuickBooks Online',
      provider: 'quickbooks',
      category: 'accounting',
      status: 'connected',
      config: {
        realmId: '12345678901234567890',
        accessToken: 'QB_ACCESS_TOKEN',
        refreshToken: 'QB_REFRESH_TOKEN',
        environment: 'sandbox'
      },
      settings: {
        syncExpenses: true,
        syncInvoices: true,
        syncVendors: true,
        autoCategorize: false
      },
      description: 'Sync financial data with QuickBooks Online',
      icon: 'quickbooks',
      version: '3.2.1',
      lastSyncAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
    },
    {
      name: 'Stripe Payments',
      provider: 'stripe',
      category: 'payments',
      status: 'active',
      config: {
        publishableKey: 'pk_test_stripe_key',
        secretKey: 'sk_test_stripe_key',
        webhookSecret: 'whsec_stripe_webhook_secret'
      },
      settings: {
        autoSync: true,
        createInvoices: true,
        sendReceipts: false
      },
      description: 'Process payments and sync transaction data',
      icon: 'stripe',
      version: '2.0.5',
      lastSyncAt: new Date(Date.now() - 1 * 60 * 60 * 1000) // 1 hour ago
    },
    {
      name: 'Microsoft Teams',
      provider: 'microsoft_teams',
      category: 'communication',
      status: 'inactive',
      config: {
        tenantId: 'teams-tenant-id',
        clientId: 'teams-client-id',
        clientSecret: 'teams-client-secret'
      },
      settings: {
        channels: ['approvals', 'notifications'],
        autoCreateChannels: false
      },
      description: 'Send notifications to Microsoft Teams channels',
      icon: 'teams',
      version: '1.5.2'
    }
  ];

  for (const integration of integrations) {
    await prisma.integration.upsert({
      where: {
        companyId_provider_name: {
          companyId,
          provider: integration.provider,
          name: integration.name
        }
      },
      update: integration,
      create: {
        ...integration,
        companyId
      }
    });
  }

  console.log(`✅ Integrations seeded: ${integrations.length} integrations`);
}