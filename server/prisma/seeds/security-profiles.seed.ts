import { PrismaClient } from '@prisma/client';

export async function seedSecurityProfiles(prisma: PrismaClient) {
  console.log('🛡️ Seeding security profiles...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping security profile seeding');
    return;
  }

  const securityProfiles: any[] = [];
  const profileTypes = ['standard', 'strict', 'lenient', 'custom'];

  companies.forEach(company => {
    profileTypes.forEach(profileType => {
      const isActive = profileType === 'standard' || Math.random() > 0.3;

      securityProfiles.push({
        companyId: company.id,
        name: `${company.name} ${profileType.charAt(0).toUpperCase() + profileType.slice(1)} Security`,
        profileType,
        isActive,
        passwordPolicy: {
          minLength: profileType === 'strict' ? 12 : profileType === 'lenient' ? 6 : 8,
          requireUppercase: profileType !== 'lenient',
          requireLowercase: profileType !== 'lenient',
          requireNumbers: profileType !== 'lenient',
          requireSymbols: profileType === 'strict',
          preventReuse: profileType === 'strict' ? 5 : profileType === 'standard' ? 3 : 0,
          expiryDays: profileType === 'strict' ? 90 : profileType === 'standard' ? 180 : 365
        },
        sessionPolicy: {
          maxConcurrentSessions: profileType === 'strict' ? 1 : profileType === 'standard' ? 3 : 5,
          sessionTimeout: profileType === 'strict' ? 30 : profileType === 'standard' ? 60 : 120, // minutes
          extendOnActivity: true,
          requireMfa: profileType === 'strict',
          allowRememberMe: profileType !== 'strict'
        },
        accessPolicy: {
          ipWhitelist: profileType === 'strict' ? ['192.168.1.0/24'] : [],
          allowedCountries: profileType === 'strict' ? ['US', 'CA'] : [],
          blockKnownMalicious: true,
          riskBasedAuth: profileType === 'strict' || profileType === 'standard',
          deviceFingerprinting: profileType !== 'lenient'
        },
        monitoring: {
          logAllActivities: profileType === 'strict',
          alertOnSuspicious: true,
          auditTrail: profileType !== 'lenient',
          realTimeAlerts: profileType === 'strict' || profileType === 'standard',
          complianceReporting: true
        },
        createdAt: new Date(company.createdAt.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000), // Within 30 days of company creation
        updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Within a week
      });
    });
  });

  if (securityProfiles.length > 0) {
    await prisma.securityProfile.createMany({
      data: securityProfiles,
      skipDuplicates: true
    });
  }

  console.log(`✅ Security profiles: created ${securityProfiles.length} security profile records`);
}