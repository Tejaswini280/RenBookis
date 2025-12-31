import { PrismaClient } from '@prisma/client';

export async function seedPermissionAudits(prisma: PrismaClient, companyId: string) {
  console.log('🔐 Seeding permission audits...');

  const users = await prisma.user.findMany({ where: { companyId } });
  const roles = await prisma.rBACRole.findMany({ where: { companyId } });
  const permissions = await prisma.permission.findMany({ where: { companyId } });

  if (users.length === 0 || roles.length === 0 || permissions.length === 0) {
    console.log('⚠️ Missing users, roles, or permissions, skipping permission audit seeding');
    return;
  }

  const permissionAudits: any[] = [];
  const actions = ['granted', 'revoked', 'modified', 'inherited', 'expired'];

  // Create 50-100 permission audit records
  const totalAudits = Math.floor(Math.random() * 51) + 50;

  for (let i = 0; i < totalAudits; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const role = roles[Math.floor(Math.random() * roles.length)];
    const permission = permissions[Math.floor(Math.random() * permissions.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];

    permissionAudits.push({
      companyId,
      changedById: users[Math.floor(Math.random() * users.length)].id,
      roleId: role.id,
      oldPermissions: action === 'modified' ? [permissions[Math.floor(Math.random() * permissions.length)].name] : null,
      newPermissions: [permission.name],
      changeType: action,
      reason: action === 'granted' ? 'Role assignment' :
              action === 'revoked' ? 'Role removal' :
              action === 'modified' ? 'Permission update' :
              action === 'inherited' ? 'Parent role inheritance' : 'Permission expired'
    });
  }

  if (permissionAudits.length > 0) {
    await prisma.permissionAudit.createMany({
      data: permissionAudits,
      skipDuplicates: true
    });
  }

  console.log(`✅ Permission audits: created ${permissionAudits.length} audit records`);
}