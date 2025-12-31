import { PrismaClient } from '@prisma/client';

export async function seedRolePermission(prisma: PrismaClient, companyId: string) {
  console.log('🔐 Seeding role permissions...');

  const roles = await prisma.rBACRole.findMany({ where: { companyId } });
  const permissions = await prisma.permission.findMany({ where: { companyId } });

  if (roles.length === 0) {
    console.log('⚠️ No roles found, skipping role permissions seeding');
    return;
  }

  if (permissions.length === 0) {
    console.log('⚠️ No permissions found, skipping role permissions seeding');
    return;
  }

  const rolePermissions: any[] = [];

  roles.forEach(role => {
    // Assign random permissions to each role
    const numPermissions = Math.floor(Math.random() * permissions.length) + 1;
    const selectedPermissions = permissions
      .sort(() => Math.random() - 0.5)
      .slice(0, numPermissions);

    selectedPermissions.forEach(permission => {
      rolePermissions.push({
        roleId: role.id,
        permissionId: permission.id
      });
    });
  });

  await prisma.rolePermission.createMany({
    data: rolePermissions,
    skipDuplicates: true
  });

  console.log(`✅ Role permissions: created ${rolePermissions.length} role-permission records`);
}
