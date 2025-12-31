import { PrismaClient } from '@prisma/client';

export async function seedWorkflowRules(prisma: PrismaClient) {
  console.log('🔄 Seeding workflow rules...');

  const projects = await prisma.project.findMany();
  const users = await prisma.user.findMany();

  if (projects.length === 0 || users.length === 0) {
    console.log('⚠️ No projects or users found, skipping workflow rule seeding');
    return;
  }

  const workflowRules: any[] = [];
  const triggerEvents = [
    'project.created', 'project.updated', 'task.completed', 'expense.submitted',
    'invoice.created', 'client.added', 'deadline.approaching', 'budget.exceeded'
  ];

  const actions = [
    'send_notification', 'assign_task', 'update_status', 'create_followup',
    'escalate_issue', 'generate_report', 'approve_request', 'send_reminder'
  ];

  const conditions = [
    'amount > 1000', 'priority = high', 'department = finance',
    'status = pending', 'days_until_deadline < 7', 'budget_used > 80%'
  ];

  projects.forEach(project => {
    // Create 2-5 workflow rules per project
    const numRules = Math.floor(Math.random() * 4) + 2;

    for (let i = 0; i < numRules; i++) {
      const trigger = triggerEvents[Math.floor(Math.random() * triggerEvents.length)];
      const selectedActions = actions
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.floor(Math.random() * 3) + 1); // 1-3 actions
      const selectedConditions = conditions
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.floor(Math.random() * 2) + 1); // 1-2 conditions

      workflowRules.push({
        projectId: project.id,
        name: `${trigger.replace('.', ' ')} automation`,
        trigger,
        conditions: selectedConditions,
        actions: selectedActions,
        isActive: Math.random() > 0.2, // 80% active
        priority: Math.floor(Math.random() * 5) + 1,
        cooldownPeriod: Math.floor(Math.random() * 3600) + 300, // 5 minutes to 1 hour
        maxExecutions: Math.floor(Math.random() * 100) + 10,
        executionCount: Math.floor(Math.random() * 50),
        lastExecuted: Math.random() > 0.5 ?
                    new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) : null,
        createdBy: users[Math.floor(Math.random() * users.length)].id,
        metadata: {
          version: '1.0',
          category: trigger.split('.')[0],
          automationLevel: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
          successRate: Math.random() * 0.4 + 0.6, // 0.6 to 1.0
          lastModified: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
        },
        description: `Automated workflow for ${trigger} events with ${selectedActions.length} actions`,
        createdAt: new Date(project.createdAt.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000), // Within 30 days of project creation
        updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Within a week
      });
    }
  });

  if (workflowRules.length > 0) {
    await prisma.workflowRule.createMany({
      data: workflowRules,
      skipDuplicates: true
    });
  }

  console.log(`✅ Workflow rules: created ${workflowRules.length} workflow rule records`);
}
