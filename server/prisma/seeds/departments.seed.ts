import { PrismaClient } from '@prisma/client';

export async function seedDepartments(prisma: PrismaClient, companyId: string) {
  // console.log('🏢 Seeding departments...');

  const existingDepartments = await prisma.department.findMany({ where: { companyId } });
  if (existingDepartments.length === 0) {
    // Get CEO as department manager
    const ceo = await prisma.employee.findFirst({
      where: {
        companyId,
        position: 'CEO'
      }
    });

    await prisma.department.createMany({
      data: [
        {
          name: 'Engineering',
          description: 'Software development and technical operations',
          managerId: ceo?.id,
          budget: 500000,
          companyId
        },
        {
          name: 'Finance',
          description: 'Financial operations, accounting, and reporting',
          managerId: ceo?.id,
          budget: 200000,
          companyId
        },
        {
          name: 'Human Resources',
          description: 'Employee management and organizational development',
          managerId: ceo?.id,
          budget: 150000,
          companyId
        },
        {
          name: 'Sales',
          description: 'Business development and client relations',
          managerId: ceo?.id,
          budget: 300000,
          companyId
        },
        {
          name: 'Marketing',
          description: 'Brand management and customer acquisition',
          managerId: ceo?.id,
          budget: 250000,
          companyId
        },
        {
          name: 'Operations',
          description: 'Business operations and administrative support',
          managerId: ceo?.id,
          budget: 180000,
          companyId
        }
      ]
    });
  }

  // console.log(`✅ Departments: ${existingDepartments.length} existing, created ${6 - existingDepartments.length} new`);
}
