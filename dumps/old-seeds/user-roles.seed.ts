import { PrismaClient } from '@prisma/client';

export default async function seedUserRoles(prisma: PrismaClient, companyId: string) {
  // console.log('👤 Seeding user roles...');

  const existingUserRoles = await prisma.userRole.findMany({
    where: { user: { companyId } }
  });

  if (existingUserRoles.length === 0) {
    // Get users with their role relationships
    const users = await prisma.user.findMany({
      where: { companyId },
      include: { role: true }
    });

    const userRoles: Array<{ userId: string; roleId: string }> = [];

    // Create UserRole junction records for users that have RBAC roles assigned
    for (const user of users) {
      if (user.roleId) {
        // Check if UserRole junction already exists
        const existingJunction = await prisma.userRole.findUnique({
          where: {
            userId_roleId: {
              userId: user.id,
              roleId: user.roleId
            }
          }
        });

        if (!existingJunction) {
          userRoles.push({
            userId: user.id,
            roleId: user.roleId
          });
        }
      }
    }

    if (userRoles.length > 0) {
      await prisma.userRole.createMany({ data: userRoles });
    }
  }

  // console.log(`✅ User Roles: ${existingUserRoles.length} existing, created ${10 - existingUserRoles.length} new`);
}
