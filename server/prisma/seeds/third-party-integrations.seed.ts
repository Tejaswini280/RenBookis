import { PrismaClient } from '@prisma/client';

export async function seedThirdPartyIntegrations(prisma: PrismaClient, companyId: string) {
  console.log('🔗 Seeding third party integrations...');

  const integrations = [
    {
      provider: 'QuickBooks' as const,
      name: 'QuickBooks Online Accounting',
      status: 'Connected' as const,
      config: {
        realmId: `QB_${companyId.slice(-8)}`,
        environment: 'sandbox',
        webhookUrl: `https://api.renbooks.com/webhooks/quickbooks/${companyId}`
      },
      credentials: {
        accessToken: `encrypted_qb_token_${companyId}`,
        refreshToken: `encrypted_qb_refresh_${companyId}`,
        clientId: 'QB_CLIENT_ID',
        clientSecret: 'QB_CLIENT_SECRET'
      },
      lastSyncAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      syncFrequency: 3600000 // 1 hour
    },
    {
      provider: 'Xero' as const,
      name: 'Xero Accounting',
      status: 'Connected' as const,
      config: {
        tenantId: `XERO_${companyId.slice(-8)}`,
        webhookKey: `xero_webhook_${companyId}`,
        region: 'US'
      },
      credentials: {
        accessToken: `encrypted_xero_token_${companyId}`,
        refreshToken: `encrypted_xero_refresh_${companyId}`,
        clientId: 'XERO_CLIENT_ID',
        clientSecret: 'XERO_CLIENT_SECRET'
      },
      lastSyncAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      syncFrequency: 7200000 // 2 hours
    },
    {
      provider: 'Stripe' as const,
      name: 'Stripe Payment Processing',
      status: 'Connected' as const,
      config: {
        accountId: `stripe_acct_${companyId.slice(-8)}`,
        webhookSecret: `whsec_stripe_${companyId}`,
        supportedCurrencies: ['USD', 'EUR', 'GBP']
      },
      credentials: {
        apiKey: `encrypted_stripe_key_${companyId}`,
        webhookSecret: `encrypted_stripe_webhook_${companyId}`
      },
      lastSyncAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000),
      syncFrequency: 1800000 // 30 minutes
    }
  ];

  await prisma.thirdPartyIntegration.createMany({ data: integrations.map(int => ({ ...int, companyId })) });
  console.log(`✅ Third party integrations: created ${integrations.length} integrations`);
}
