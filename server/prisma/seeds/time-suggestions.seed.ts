import { PrismaClient } from '@prisma/client';

export async function seedTimeSuggestions(prisma: PrismaClient, companyId: string) {
  console.log('⏱️ Seeding time suggestions...');

  const existingTimeSuggestions = await (prisma as any)['timeSuggestion'].findMany({ where: { companyId } });
  if (existingTimeSuggestions.length === 0) {
    const timeSuggestionEmployees = await prisma.employee.findMany({ where: { companyId } });
    const timeSuggestionProjects = await prisma.project.findMany({ where: { companyId } });
    const timeSuggestionData: any[] = [];

    for (let i = 0; i < 10; i++) {
      const employee = timeSuggestionEmployees[i % timeSuggestionEmployees.length];
      const project = timeSuggestionProjects[i % timeSuggestionProjects.length];
      const date = new Date();
      date.setDate(date.getDate() - (i % 7));

      timeSuggestionData.push({
        employeeId: employee.id,
        date,
        hours: Math.round((Math.random() * 6 + 2) * 100) / 100, // 2-8 hours
        description: `Suggested time entry for ${project.name}`,
        source: ['Calendar Integration', 'Email Analysis', 'Meeting Detection', 'Project Tracking'][i % 4],
        status: 'Pending',
        companyId
      });
    }

    await (prisma as any)['timeSuggestion'].createMany({ data: timeSuggestionData });
  }
  console.log(`✅ Time Suggestions: ${existingTimeSuggestions.length} existing, created ${10 - existingTimeSuggestions.length} new`);
}
