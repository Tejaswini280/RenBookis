import { PrismaClient } from '@prisma/client';

export async function seedProjectAssignments(prisma: PrismaClient, companyId: string) {
  console.log('👥 Seeding project assignments...');

  const existingAssignments = await prisma.projectAssignment.findMany({
    where: {
      project: { companyId }
    }
  });
  const assignmentData: any[] = [];
  if (existingAssignments.length === 0) {
    const assignmentEmployees = await prisma.employee.findMany({ where: { companyId } });
    const projects = await prisma.project.findMany({ where: { companyId } });

    projects.forEach((project, pIdx) => {
      assignmentEmployees.forEach((employee, eIdx) => {
        if (pIdx === eIdx || (pIdx + 1) % assignmentEmployees.length === eIdx) {
          assignmentData.push({
            projectId: project.id,
            employeeId: employee.id,
            role: ['Developer', 'Designer', 'Manager', 'Tester', 'Analyst'][eIdx % 5],
            startDate: project.startDate,
            endDate: project.endDate,
            allocation: Math.round((Math.random() * 50 + 50) * 100) / 100, // 50-100%
            hourlyRate: Number(employee.salary) / 2080, // Annual salary / hours per year
          });
        }
      });
    });

    if (assignmentData.length > 0) {
      await prisma.projectAssignment.createMany({ data: assignmentData });
    }
  }
  console.log(`✅ Project Assignments: ${existingAssignments.length} existing, created ${assignmentData.length} new`);
}
