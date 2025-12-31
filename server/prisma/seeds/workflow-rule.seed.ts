import { PrismaClient } from '@prisma/client';

export async function seedWorkflowRule(prisma: PrismaClient, companyId: string) {
  console.log('⚙️ Seeding workflow rules...');

  const projects = await prisma.project.findMany({ where: { companyId }, take: 5 });
  const user = await prisma.user.findFirst({ where: { companyId } });

  if (projects.length === 0) {
    console.log('⚠️ No projects found, skipping workflow rules seeding');
    return;
  }

  if (!user) {
    console.log('⚠️ No users found, skipping workflow rules seeding');
    return;
  }

  const workflowRules: any[] = [];

  projects.forEach((project, index) => {
    workflowRules.push(
      {
        name: `Expense Approval Workflow - ${project.name}`,
        description: 'Automated approval process for expense submissions',
        trigger: 'expense.submitted',
        conditions: {
          amount: {
            operator: 'greater_than',
            value: 100
          }
        },
        actions: [
          {
            type: 'notify',
            target: 'manager',
            message: 'New expense requires approval'
          },
          {
            type: 'auto_approve',
            condition: {
              amount: {
                operator: 'less_than',
                value: 50
              }
            }
          }
        ],
        isActive: true,
        priority: 1,
        projectId: project.id,
        createdBy: user.id
      },
      {
        name: `Time Entry Validation - ${project.name}`,
        description: 'Validate time entries for accuracy',
        trigger: 'time_entry.created',
        conditions: {
          hours: {
            operator: 'greater_than',
            value: 12
          }
        },
        actions: [
          {
            type: 'flag',
            reason: 'Excessive hours logged'
          },
          {
            type: 'notify',
            target: 'hr',
            message: 'Review time entry for potential overtime'
          }
        ],
        isActive: true,
        priority: 2,
        projectId: project.id,
        createdBy: user.id
      },
      {
        name: `Project Completion Notification - ${project.name}`,
        description: 'Notify stakeholders when projects are completed',
        trigger: 'project.completed',
        conditions: {},
        actions: [
          {
            type: 'notify',
            target: 'team',
            message: 'Project has been completed'
          },
          {
            type: 'notify',
            target: 'client',
            message: 'Your project is now complete'
          }
        ],
        isActive: true,
        priority: 3,
        projectId: project.id,
        createdBy: user.id
      }
    );
  });

  await prisma.workflowRule.createMany({
    data: workflowRules,
    skipDuplicates: true
  });

  console.log(`✅ Workflow rules: created ${workflowRules.length} workflow rule records`);
}
