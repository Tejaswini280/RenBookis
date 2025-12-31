import { PrismaClient } from '@prisma/client';

export async function seedUserEmployeeLinks(prisma: PrismaClient, companyId: string) {
  console.log('🔗 Linking users to employees...');

  // Get all users and employees for the company
  const users = await prisma.user.findMany({
    where: { companyId }
  });

  const employees = await prisma.employee.findMany({
    where: { companyId }
  });

  let linkedCount = 0;

  // Link users to employees by email
  for (const user of users) {
    const matchingEmployee = employees.find(emp => emp.email === user.email);

    if (matchingEmployee && !user.employeeId) {
      // Update user to link to employee
      await prisma.user.update({
        where: { id: user.id },
        data: { employeeId: matchingEmployee.id }
      });

      linkedCount++;
      console.log(`  ✅ Linked ${user.email} to employee ${matchingEmployee.name}`);
    }
  }

  console.log(`✅ User-Employee links: ${linkedCount} new links created`);

  // Report on any unlinked users or employees
  const linkedUsers = await prisma.user.count({
    where: { companyId, employeeId: { not: null } }
  });

  const totalUsers = users.length;
  const totalEmployees = employees.length;
  const unlinkedUsers = totalUsers - linkedUsers;

  console.log(`📊 Summary for ${companyId}:`);
  console.log(`  - Total users: ${totalUsers}`);
  console.log(`  - Linked users: ${linkedUsers}`);
  console.log(`  - Unlinked users: ${unlinkedUsers}`);
  console.log(`  - Total employees: ${totalEmployees}`);
  console.log(`  - Employees without user accounts: ${totalEmployees - linkedUsers}`);

  if (unlinkedUsers > 0) {
    console.log('⚠️  Note: Some users are not linked to employees. This is normal for system accounts.');
  }
}
