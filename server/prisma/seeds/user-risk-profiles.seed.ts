import { PrismaClient } from '@prisma/client';

export async function seedUserRiskProfiles(prisma: PrismaClient) {
  console.log('⚠️ Seeding user risk profiles...');

  const users = await prisma.user.findMany();
  if (users.length === 0) {
    console.log('⚠️ No users found, skipping user risk profile seeding');
    return;
  }

  const riskProfiles: any[] = [];
  const riskLevels = ['low', 'medium', 'high', 'critical'];
  const riskFactors = [
    'weak_password',
    'shared_account',
    'unusual_login_times',
    'multiple_failed_attempts',
    'suspicious_ip',
    'privilege_misuse',
    'data_access_patterns'
  ];

  users.forEach(user => {
    // 60% chance of having a risk profile
    if (Math.random() < 0.6) {
      const riskLevel = riskLevels[Math.floor(Math.random() * riskLevels.length)];
      const riskScore = riskLevel === 'low' ? Math.random() * 30 :
                       riskLevel === 'medium' ? Math.random() * 30 + 30 :
                       riskLevel === 'high' ? Math.random() * 30 + 60 : Math.random() * 10 + 90;

      const activeRiskFactors = riskFactors
        .filter(() => Math.random() < 0.4) // 40% chance each factor is active
        .slice(0, Math.floor(Math.random() * 4) + 1); // 1-4 factors

      riskProfiles.push({
        userId: user.id,
        riskScore,
        riskLevel,
        riskFactors: activeRiskFactors,
        behavioralMetrics: {
          loginFrequency: Math.random() * 100,
          sessionDuration: Math.random() * 480 + 30, // 30-510 minutes
          dataAccessPatterns: {
            readOperations: Math.floor(Math.random() * 1000) + 100,
            writeOperations: Math.floor(Math.random() * 500) + 50,
            exportOperations: Math.floor(Math.random() * 50) + 5
          },
          deviceVariety: Math.floor(Math.random() * 5) + 1,
          locationVariety: Math.floor(Math.random() * 10) + 1
        },
        securityEvents: {
          failedLogins: Math.floor(Math.random() * 10),
          passwordChanges: Math.floor(Math.random() * 5),
          mfaChallenges: Math.floor(Math.random() * 20),
          suspiciousActivities: Math.floor(Math.random() * 5)
        },
        recommendations: [
          'enable_mfa',
          'change_password',
          'review_permissions',
          'monitor_activity',
          'security_training'
        ].filter(() => Math.random() < 0.6), // 60% chance each recommendation
        aiModelVersion: 'risk-v1.0.0',
        lastAssessed: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Within a week
        nextAssessment: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000) // Within 30 days
      });
    }
  });

  if (riskProfiles.length > 0) {
    await prisma.userRiskProfile.createMany({
      data: riskProfiles,
      skipDuplicates: true
    });
  }

  console.log(`✅ User risk profiles: created ${riskProfiles.length} risk profile records`);
}