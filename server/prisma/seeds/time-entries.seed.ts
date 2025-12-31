import { PrismaClient } from '@prisma/client';

export async function seedTimeEntries(prisma: PrismaClient, companyId: string) {
  console.log('⏰ Seeding time entries...');

  const existingTimeEntries = await prisma.timeEntry.findMany({ where: { companyId } });
  if (existingTimeEntries.length === 0) {
    const timeEmployees = await prisma.employee.findMany({ where: { companyId } });
    const timeProjects = await prisma.project.findMany({ where: { companyId } });

    if (timeEmployees.length > 0 && timeProjects.length > 0) {
      const timeData: any[] = [];

      for (let i = 0; i < 50; i++) {
        const emp = timeEmployees[i % timeEmployees.length];
        const proj = timeProjects[i % timeProjects.length];
        const date = new Date();
        date.setDate(date.getDate() - (i % 14));
        const startTime = new Date(date);
        startTime.setHours(9, 0, 0, 0);
        const endTime = new Date(date);
        endTime.setHours(17, 0, 0, 0);

        timeData.push({
          employeeId: emp.id,
          projectId: proj.id,
          date,
          startTime,
          endTime,
          hours: 8,
          description: `Work on ${proj.name} - ${['Development', 'Design', 'Testing', 'Documentation', 'Meeting'][i % 5]}`,
          category: ['Development', 'Design', 'Testing', 'Documentation', 'Meeting'][i % 5],
          billable: true,
          approved: true,
          companyId
        });
      }

      await prisma.timeEntry.createMany({ data: timeData });
    }
  }
  console.log(`✅ Time Entries: ${existingTimeEntries.length} existing, created ${50 - existingTimeEntries.length} new`);
}
