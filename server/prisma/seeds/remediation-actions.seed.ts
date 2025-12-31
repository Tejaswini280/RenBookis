import { PrismaClient } from '@prisma/client';

export async function seedRemediationActions(prisma: PrismaClient, companyId: string) {
  console.log('🔧 Seeding remediation actions...');

  const threatIndicators = await prisma.threatIndicator.findMany();
  const users = await prisma.user.findMany();

  if (threatIndicators.length === 0 || users.length === 0) {
    console.log('⚠️ No threat indicators or users found, skipping remediation action seeding');
    return;
  }

  const actions: any[] = [];
  const actionTypes = ['block_ip', 'reset_password', 'disable_account', 'update_permissions', 'send_notification'];
  const statuses = ['pending', 'in_progress', 'completed', 'failed', 'cancelled'];

  threatIndicators.forEach(threat => {
    // Create 1-3 remediation actions per threat
    const numActions = Math.floor(Math.random() * 3) + 1;

    for (let i = 0; i < numActions; i++) {
      const actionType = actionTypes[Math.floor(Math.random() * actionTypes.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const user = users[Math.floor(Math.random() * users.length)];

      actions.push({
        threatIndicatorId: threat.id,
        actionType,
        status,
        description: `Automated remediation: ${actionType.replace('_', ' ')} for threat ${threat.type}`,
        initiatedBy: user.id,
        initiatedAt: new Date(threat.firstSeen.getTime() + Math.random() * 60 * 60 * 1000), // Within 1 hour of detection
        completedAt: status === 'completed' ?
                    new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000) : null,
        result: status === 'completed' ? 'Action executed successfully' :
                status === 'failed' ? 'Action failed due to permissions' : null,
        metadata: {
          automated: Math.random() > 0.3, // 70% automated
          priority: threat.severity,
          affectedSystems: ['authentication', 'database', 'api', 'frontend'][Math.floor(Math.random() * 4)],
          rollbackAvailable: Math.random() > 0.5,
          estimatedImpact: threat.severity === 'critical' ? 'high' :
                          threat.severity === 'high' ? 'medium' : 'low'
        },
        notes: status === 'failed' ? 'Manual intervention required' :
               status === 'completed' ? 'Remediation completed automatically' : null
      });
    }
  });

  if (actions.length > 0) {
    await prisma.remediationAction.createMany({
      data: actions,
      skipDuplicates: true
    });
  }

  console.log(`✅ Remediation actions: created ${actions.length} action records`);
}
