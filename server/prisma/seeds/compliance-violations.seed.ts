import { PrismaClient } from '@prisma/client';

export async function seedComplianceViolations(prisma: PrismaClient) {
  console.log('⚖️ Seeding compliance violations...');

  const companies = await prisma.company.findMany();
  const users = await prisma.user.findMany();
  const rules = await prisma.complianceRule.findMany();

  if (companies.length === 0 || users.length === 0 || rules.length === 0) {
    console.log('⚠️ No companies, users, or compliance rules found, skipping compliance violation seeding');
    return;
  }

  const violations: any[] = [];
  const violationTypes = [
    'data_retention_policy', 'access_control', 'audit_logging', 'password_policy',
    'data_encryption', 'privacy_consent', 'regulatory_reporting', 'security_incident'
  ];

  const severities = ['low', 'medium', 'high', 'critical'];
  const statuses = ['open', 'resolved', 'dismissed'];

    companies.forEach(company => {
    // Create 1-5 violations per company
    const numViolations = Math.floor(Math.random() * 5) + 1;

    for (let i = 0; i < numViolations; i++) {
      const violationType = violationTypes[Math.floor(Math.random() * violationTypes.length)];
      const severity = severities[Math.floor(Math.random() * severities.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const user = users[Math.floor(Math.random() * users.length)];
      const rule = rules[Math.floor(Math.random() * rules.length)];

      violations.push({
        ruleId: rule.id,
        title: `${violationType.replace('_', ' ')} violation`,
        description: `${violationType.replace('_', ' ')} violation detected`,
        severity,
        status,
        entityType: 'company',
        entityId: company.id,
        violationData: {
          violationType,
          detectedAt: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
          reportedBy: user.id
        },
        resolvedBy: status !== 'open' ? users[Math.floor(Math.random() * users.length)].id : undefined,
        resolvedAt: status !== 'open' ? new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) : undefined,
        resolution: status !== 'open' ? `Resolved ${violationType} violation` : undefined
      });
    }
  });

  if (violations.length > 0) {
    await prisma.complianceViolation.createMany({
      data: violations,
      skipDuplicates: true
    });
  }

  console.log(`✅ Compliance violations: created ${violations.length} violation records`);
}