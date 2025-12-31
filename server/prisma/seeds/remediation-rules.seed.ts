import { PrismaClient } from '@prisma/client';

export async function seedRemediationRules(prisma: PrismaClient, companyId: string) {
  console.log('📋 Seeding remediation rules...');

  const companies = await prisma.company.findMany({ where: { companyId } });
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping remediation rule seeding');
    return;
  }

  const rules: any[] = [];
  const ruleTypes = ['threat_detection', 'anomaly_response', 'compliance_enforcement', 'access_control'];
  const severities = ['low', 'medium', 'high', 'critical'];
  const actions = ['alert', 'block', 'quarantine', 'disable', 'notify'];

  companies.forEach(company => {
    ruleTypes.forEach(ruleType => {
      severities.forEach(severity => {
        // Create rules for each combination
        const numActions = Math.floor(Math.random() * 3) + 1;
        const selectedActions = actions
          .sort(() => Math.random() - 0.5)
          .slice(0, numActions);

        rules.push({
          companyId: company.id,
          name: `${ruleType.replace('_', ' ')} - ${severity} severity`,
          ruleType,
          severity,
          conditions: {
            threatType: ruleType === 'threat_detection' ?
                       ['suspicious_login', 'unusual_activity', 'malware_detection'][Math.floor(Math.random() * 3)] : null,
            threshold: {
              count: Math.floor(Math.random() * 10) + 1,
              timeWindow: Math.floor(Math.random() * 3600) + 300 // 5 minutes to 1 hour
            },
            filters: {
              ipRange: Math.random() > 0.7 ? '192.168.0.0/16' : null,
              userRole: Math.random() > 0.8 ? 'admin' : null,
              location: Math.random() > 0.6 ? ['US', 'EU', 'ASIA'][Math.floor(Math.random() * 3)] : null
            }
          },
          actions: selectedActions,
          isActive: Math.random() > 0.2, // 80% active
          priority: severity === 'critical' ? 1 :
                   severity === 'high' ? 2 :
                   severity === 'medium' ? 3 : 4,
          cooldownPeriod: Math.floor(Math.random() * 3600) + 300, // 5 minutes to 1 hour
          metadata: {
            createdBy: 'system',
            version: '1.0',
            lastTriggered: Math.random() > 0.5 ?
                         new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) : null,
            triggerCount: Math.floor(Math.random() * 100),
            successRate: Math.random() * 0.4 + 0.6 // 0.6 to 1.0
          },
          createdAt: new Date(company.createdAt.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000), // Within 30 days
          updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Within a week
        });
      });
    });
  });

  if (rules.length > 0) {
    await prisma.remediationRule.createMany({
      data: rules,
      skipDuplicates: true
    });
  }

  console.log(`✅ Remediation rules: created ${rules.length} rule records`);
}