import { PrismaClient } from '@prisma/client';

export async function seedTaskDependency(prisma: PrismaClient, companyId: string) {
  console.log('🔗 Seeding task dependencies...');

  const tasks = await prisma.projectTask.findMany({
    where: {
      project: {
        companyId: companyId
      }
    }
  });
  if (tasks.length < 10) {
    console.log('⚠️ Not enough tasks found, skipping task dependencies seeding');
    return;
  }

  const dependencies: any[] = [];
  const dependencyTypes = ['finish_to_start', 'start_to_start', 'finish_to_finish', 'start_to_finish'];

  // Create dependencies between tasks within the same project
  const projects = [...new Set(tasks.map(task => task.projectId))];

  projects.forEach(projectId => {
    const projectTasks = tasks.filter(task => task.projectId === projectId);

    if (projectTasks.length >= 3) {
      // Create dependencies for each task (except the first one)
      projectTasks.slice(1).forEach((task, index) => {
        const predecessorTasks = projectTasks.slice(0, index + 1);

        // Each task depends on 1-2 predecessor tasks
        const numDependencies = Math.min(Math.floor(Math.random() * 2) + 1, predecessorTasks.length);

        for (let i = 0; i < numDependencies; i++) {
          const predecessorIndex = Math.floor(Math.random() * predecessorTasks.length);
          const predecessorTask = predecessorTasks[predecessorIndex];

          // Avoid self-dependencies and duplicates
          if (predecessorTask.id !== task.id) {
            const existingDep = dependencies.find(
              dep => dep.taskId === task.id && dep.dependsOnId === predecessorTask.id
            );

            if (!existingDep) {
            dependencies.push({
              taskId: task.id,
              dependsOnId: predecessorTask.id,
              dependencyType: dependencyTypes[Math.floor(Math.random() * dependencyTypes.length)],
              lag: Math.floor(Math.random() * 24), // 0-24 hours lag
              isActive: true
            });
            }
          }
        }
      });
    }
  });

  if (dependencies.length > 0) {
    await prisma.taskDependency.createMany({
      data: dependencies,
      skipDuplicates: true
    });
  }

  console.log(`✅ Task dependencies: created ${dependencies.length} dependency relationships`);
}
