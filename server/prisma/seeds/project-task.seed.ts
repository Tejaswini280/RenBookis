import { PrismaClient } from '@prisma/client';

export async function seedProjectTask(prisma: PrismaClient, companyId: string) {
  console.log('📋 Seeding project tasks...');

  const projects = await prisma.project.findMany({ where: { companyId } });
  const employees = await prisma.employee.findMany({ where: { companyId } });

  if (projects.length === 0) {
    console.log('⚠️ No projects found, skipping project tasks seeding');
    return;
  }

  if (employees.length === 0) {
    console.log('⚠️ No employees found, skipping project tasks seeding');
    return;
  }

  const tasks: any[] = [];
  const taskStatuses = ['To Do', 'In Progress', 'Review', 'Completed'];
  const priorities = ['Low', 'Medium', 'High', 'Urgent'];

  projects.forEach(project => {
    // Create 3-8 tasks per project
    const numTasks = Math.floor(Math.random() * 6) + 3;

    for (let i = 0; i < numTasks; i++) {
      const assignedTo = employees[Math.floor(Math.random() * employees.length)];
      const createdBy = employees[Math.floor(Math.random() * employees.length)];
      const status = taskStatuses[Math.floor(Math.random() * taskStatuses.length)];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];

      const projectEndDate = project.endDate || new Date(project.startDate.getTime() + 90 * 24 * 60 * 60 * 1000); // Default to 90 days if no end date
      const startDate = new Date(project.startDate.getTime() + Math.random() * (projectEndDate.getTime() - project.startDate.getTime()));
      const dueDate = new Date(startDate.getTime() + (Math.random() * 30 + 1) * 24 * 60 * 60 * 1000); // 1-31 days later

      tasks.push({
        projectId: project.id,
        name: `Task ${i + 1} for ${project.name}`,
        description: `This is a detailed description for task ${i + 1} in project ${project.name}`,
        status,
        priority,
        assignedToId: assignedTo.id,
        assignedById: createdBy.id,
        startDate,
        dueDate,
        estimatedHours: Math.floor(Math.random() * 40) + 1, // 1-40 hours
        actualHours: status === 'Completed' ? Math.floor(Math.random() * 40) + 1 : null,
        progress: status === 'Completed' ? 100 : Math.floor(Math.random() * 100)
      });
    }
  });

  await prisma.projectTask.createMany({
    data: tasks,
    skipDuplicates: true
  });

  console.log(`✅ Project tasks: created ${tasks.length} task records`);
}
