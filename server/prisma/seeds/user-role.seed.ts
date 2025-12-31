import { PrismaClient } from '@prisma/client';

export async function seedUserRole(prisma: PrismaClient, companyId: string) {
  console.log('👤 Seeding user roles...');

  const users = await prisma.user.findMany({ where: { companyId } });
  const roles = await prisma.rBACRole.findMany({ where: { companyId } });

  if (users.length === 0) {
    console.log('⚠️ No users found, skipping user roles seeding');
    return;
  }

  if (roles.length === 0) {
    console.log('⚠️ No roles found, skipping user roles seeding');
    return;
  }

  const userRoles: any[] = [];

  users.forEach(user => {
    // Assign 1-2 roles per user
    const numRoles = Math.floor(Math.random() * 2) + 1;
    const selectedRoles = roles
      .sort(() => Math.random() - 0.5)
      .slice(0, numRoles);

    selectedRoles.forEach(role => {
      userRoles.push({
        userId: user.id,
        roleId: role.id
      });
    });
  });

  await prisma.userRole.createMany({
    data: userRoles,
    skipDuplicates: true
  });

  console.log(`✅ User roles: created ${userRoles.length} user-role records`);
}
