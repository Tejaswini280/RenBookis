import { PrismaClient } from '@prisma/client';

export async function seedUserConsent(prisma: PrismaClient, companyId: string) {
  console.log('📜 Seeding user consents...');

  const users = await prisma.user.findMany({ where: { companyId } });
  if (users.length === 0) {
    console.log('⚠️ No users found, skipping user consent seeding');
    return;
  }

  const consents: any[] = [];
  const consentTypes = [
    {
      type: 'gdpr_data_processing',
      title: 'GDPR Data Processing Consent',
      description: 'Consent for processing personal data under GDPR regulations',
      required: true,
      version: '2.1'
    },
    {
      type: 'marketing_emails',
      title: 'Marketing Communications',
      description: 'Consent to receive marketing emails and promotional materials',
      required: false,
      version: '1.3'
    },
    {
      type: 'analytics_tracking',
      title: 'Analytics and Tracking',
      description: 'Consent for website analytics and usage tracking',
      required: false,
      version: '1.2'
    },
    {
      type: 'third_party_sharing',
      title: 'Third Party Data Sharing',
      description: 'Consent for sharing data with trusted third party partners',
      required: false,
      version: '1.1'
    },
    {
      type: 'cookie_policy',
      title: 'Cookie Policy Acceptance',
      description: 'Consent for use of cookies and similar technologies',
      required: true,
      version: '2.0'
    },
    {
      type: 'terms_of_service',
      title: 'Terms of Service',
      description: 'Acceptance of platform terms of service and usage policies',
      required: true,
      version: '3.2'
    }
  ];

  users.forEach(user => {
    consentTypes.forEach(consentType => {
      // Most users consent to required items, some opt-in to optional ones
      const hasConsented = consentType.required || Math.random() > 0.6;

      if (hasConsented) {
        const grantedAt = new Date(user.createdAt.getTime() + Math.random() * (Date.now() - user.createdAt.getTime()));

      consents.push({
        userId: user.id,
        consentType: consentType.type,
        consented: true,
        consentedAt: grantedAt,
        consentVersion: consentType.version,
        ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      });
      }
    });
  });

  await prisma.userConsent.createMany({
    data: consents,
    skipDuplicates: true
  });

  console.log(`✅ User consents: created ${consents.length} consent records`);
}
