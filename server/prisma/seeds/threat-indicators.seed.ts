import { PrismaClient } from '@prisma/client';

export async function seedThreatIndicators(prisma: PrismaClient) {
  console.log('🛡️ Seeding threat indicators...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping threat indicator seeding');
    return;
  }

  const threatIndicators: any[] = [];
  const threatTypes = [
    'suspicious_login',
    'unusual_activity',
    'data_exfiltration',
    'brute_force_attempt',
    'phishing_attempt',
    'malware_detection',
    'privilege_escalation',
    'unauthorized_access'
  ];

  const severities = ['low', 'medium', 'high', 'critical'];
  const statuses = ['active', 'investigating', 'resolved', 'false_positive'];

  companies.forEach(company => {
    // Create 2-8 threat indicators per company
    const numThreats = Math.floor(Math.random() * 7) + 2;

    for (let i = 0; i < numThreats; i++) {
      const threatType = threatTypes[Math.floor(Math.random() * threatTypes.length)];
      const severity = severities[Math.floor(Math.random() * severities.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];

      const riskScore = severity === 'low' ? Math.random() * 30 :
                       severity === 'medium' ? Math.random() * 30 + 30 :
                       severity === 'high' ? Math.random() * 30 + 60 : Math.random() * 10 + 90;

      threatIndicators.push({
        companyId: company.id,
        threatType,
        severity,
        riskScore,
        status,
        description: `${threatType.replace('_', ' ')} detected from ${['internal_network', 'external_ip', 'user_device', 'third_party'][Math.floor(Math.random() * 4)]}`,
        indicators: {
          ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          location: ['US', 'UK', 'DE', 'FR', 'CA', 'AU'][Math.floor(Math.random() * 6)],
          frequency: Math.floor(Math.random() * 100) + 1
        },
        aiConfidence: Math.random() * 0.3 + 0.7, // 0.7 to 1.0
        aiModelVersion: 'threat-v1.1.0',
        mitigationSteps: [
          'block_ip_address',
          'reset_passwords',
          'enable_mfa',
          'monitor_user_activity',
          'update_security_policies'
        ].sort(() => Math.random() - 0.5).slice(0, 3),
        detectedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Within 30 days
        resolvedAt: status === 'resolved' ? new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) : null
      });
    }
  });

  if (threatIndicators.length > 0) {
    await prisma.threatIndicator.createMany({
      data: threatIndicators,
      skipDuplicates: true
    });
  }

  console.log(`✅ Threat indicators: created ${threatIndicators.length} threat records`);
}