import { PrismaClient } from '@prisma/client';

export async function seedTemplateTaskDependency(prisma: PrismaClient, companyId: string) {
  console.log('🔗 Seeding template task dependencies...');

  const templateTasks = await prisma.templateTask.findMany({ where: { template: { companyId } } });
  if (templateTasks.length < 5) {
    console.log('⚠️ Not enough template tasks found, skipping template task dependencies seeding');
    return;
  }

  const dependencies: any[] = [];

  // Group tasks by template
  const templateGroups = templateTasks.reduce((acc, task) => {
    if (!acc[task.templateId]) acc[task.templateId] = [];
    acc[task.templateId].push(task);
    return acc;
  }, {});

  for (const tasks of Object.values(templateGroups)) {
    // Sort tasks by sequence
    tasks.sort((a: any, b: any) => a.sequence - b.sequence);

    // Create dependencies between consecutive tasks
    for (let i = 1; i < tasks.length; i++) {
      const currentTask = tasks[i];
      const previousTask = tasks[i - 1];

      dependencies.push({
        taskId: currentTask.id,
        dependsOnId: previousTask.id,
        dependencyType: 'finish_to_start',
        lag: 0, // No lag time
      });
    }

    // Add some parallel dependencies
    if (tasks.length >= 4) {
      // Make testing depend on both development tasks
      const devTasks = tasks.filter((task: any) => task.category === 'development');
      const testTasks = tasks.filter((task: any) => task.category === 'testing');

      if (devTasks.length > 0 && testTasks.length > 0) {
        for (const testTask of testTasks as any[]) {
          for (const devTask of devTasks) {
            dependencies.push({
              taskId: testTask.id,
              dependsOnId: devTask.id,
              dependencyType: 'finish_to_start',
              lag: 1, // 1 day lag
            });
          }
        }
      }
    }
  }

  if (dependencies.length > 0) {
    await prisma.templateTaskDependency.createMany({
      data: dependencies,
      skipDuplicates: true
    });
  }

  console.log(`✅ Template task dependencies: created ${dependencies.length} dependency relationships`);
}
