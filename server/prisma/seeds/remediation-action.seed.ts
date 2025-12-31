import { PrismaClient } from '@prisma/client';

export async function seedRemediationAction(prisma: PrismaClient) {
  console.log('🔧 Seeding remediation actions...');

  const remediationRules = await prisma.remediationRule.findMany();

  if (remediationRules.length === 0) {
    console.log('⚠️ No remediation rules found, skipping remediation actions seeding');
    return;
  }

  const actions: any[] = [];
  const actionTypes = ['email_notification', 'auto_fix', 'manual_review', 'alert_security', 'block_access'];
  const statuses = ['pending', 'in_progress', 'completed', 'failed'];

  remediationRules.forEach(rule => {
    // Create 1-3 actions per rule
    const numActions = Math.floor(Math.random() * 3) + 1;

    for (let i = 0; i < numActions; i++) {
      actions.push({
        ruleId: rule.id,
        actionType: actionTypes[Math.floor(Math.random() * actionTypes.length)],
        description: `Automated remediation action ${i + 1} for rule: ${rule.name}`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        executedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        result: Math.random() > 0.2 ? 'Action completed successfully' : 'Action failed - manual intervention required',
        metadata: {
          triggeredBy: 'automated_system',
          priority: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)]
        }
      });
    }
  });

  await prisma.remediationAction.createMany({
    data: actions,
    skipDuplicates: true
  });

  console.log(`✅ Remediation actions: created ${actions.length} action records`);
}
