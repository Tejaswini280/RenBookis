import { PrismaClient } from '@prisma/client';

export async function seedTeams(prisma: PrismaClient, companyId: string) {
  // console.log('👥 Seeding teams...');

  const existingTeams = await prisma.team.findMany({ where: { companyId } });
  if (existingTeams.length === 0) {
    // Get departments
    const engineeringDept = await prisma.department.findFirst({
      where: { companyId, name: 'Engineering' }
    });

    const financeDept = await prisma.department.findFirst({
      where: { companyId, name: 'Finance' }
    });

    // Get team leaders
    const engineeringManager = await prisma.employee.findFirst({
      where: { companyId, position: 'Engineering Manager' }
    });

    const accountant = await prisma.employee.findFirst({
      where: {
        companyId,
        position: 'Accountant'
      },
    });

    await prisma.team.createMany({
      data: [
        {
          name: 'Frontend Development',
          description: 'User interface and experience development',
          departmentId: engineeringDept!.id,
          leaderId: engineeringManager?.id,
          budget: 200000,
          companyId
        },
        {
          name: 'Backend Development',
          description: 'Server-side development and APIs',
          departmentId: engineeringDept!.id,
          leaderId: engineeringManager?.id,
          budget: 180000,
          companyId
        },
        {
          name: 'DevOps',
          description: 'Infrastructure and deployment',
          departmentId: engineeringDept!.id,
          leaderId: engineeringManager?.id,
          budget: 120000,
          companyId
        },
        {
          name: 'Accounting',
          description: 'Financial reporting and compliance',
          departmentId: financeDept!.id,
          leaderId: accountant?.id,
          budget: 100000,
          companyId
        },
        {
          name: 'Quality Assurance',
          description: 'Testing and quality control',
          departmentId: engineeringDept!.id,
          leaderId: engineeringManager?.id,
          budget: 80000,
          companyId
        },
        {
          name: 'Design',
          description: 'UI/UX design and creative services',
          departmentId: engineeringDept!.id,
          leaderId: engineeringManager?.id,
          budget: 90000,
          companyId
        }
      ]
    });
  }

  // console.log(`✅ Teams: ${existingTeams.length} existing, created ${6 - existingTeams.length} new`);
}
