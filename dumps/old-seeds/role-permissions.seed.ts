import { PrismaClient } from '@prisma/client';

export async function seedRolePermissions(prisma: PrismaClient, companyId: string) {
  console.log('🔐 Seeding role permissions...');

  // Get all roles and permissions for this company
  const roles = await prisma.rBACRole.findMany({
    where: { companyId, isActive: true }
  });

  const permissions = await prisma.permission.findMany({
    where: { companyId, isActive: true }
  });

  if (roles.length === 0 || permissions.length === 0) {
    console.log('⚠️  No roles or permissions found, skipping role permissions seeding');
    return;
  }

  // Define default permissions for each role
  const rolePermissionMap: Record<string, string[]> = {
    'Super Administrator': [
      // All permissions for super admin
      ...permissions.map(p => p.name)
    ],
    'Administrator': [
      // Most permissions except super admin specific ones
      ...permissions.filter(p => !p.name.startsWith('rbac:') && !p.name.startsWith('superadmin:')).map(p => p.name),
      'rbac:view', // Can view RBAC but not manage
    ],
    'Finance Manager': [
      'dashboard:view', 'dashboard:stats', 'dashboard:charts',
      'expenses:view', 'expenses:list', 'expenses:create', 'expenses:edit', 'expenses:delete', 'expenses:approve', 'expenses:export',
      'billing:view', 'billing:invoices_view', 'billing:invoices_create', 'billing:invoices_edit', 'billing:invoices_send', 'billing:clients_view', 'billing:clients_create', 'billing:clients_edit',
      'reports:view', 'reports:financial', 'reports:export',
      'time:view', 'time:list', 'time:approve', 'time:export',
      'employees:view', 'employees:list', 'employees:view_payroll',
      'settings:view', 'settings:billing',
    ],
    'HR Manager': [
      'dashboard:view', 'dashboard:stats',
      'employees:view', 'employees:list', 'employees:create', 'employees:edit', 'employees:view_payroll',
      'time:view', 'time:list', 'time:create', 'time:edit', 'time:approve',
      'reports:view', 'reports:hr', 'reports:export',
      'settings:view', 'settings:notifications',
    ],
    'Project Manager': [
      'dashboard:view', 'dashboard:stats',
      'projects:view', 'projects:list', 'projects:create', 'projects:edit', 'projects:manage_team', 'projects:view_budget',
      'time:view', 'time:list', 'time:create', 'time:edit', 'time:approve',
      'employees:view', 'employees:list',
      'expenses:view', 'expenses:list', 'expenses:create', 'expenses:edit',
      'reports:view', 'reports:project', 'reports:export',
    ],
    'Accountant': [
      'dashboard:view', 'dashboard:stats', 'dashboard:charts',
      'expenses:view', 'expenses:list', 'expenses:create', 'expenses:edit', 'expenses:approve', 'expenses:export',
      'billing:view', 'billing:invoices_view', 'billing:invoices_create', 'billing:invoices_edit', 'billing:invoices_send', 'billing:clients_view',
      'reports:view', 'reports:financial', 'reports:export',
      'time:view', 'time:list', 'time:export',
    ],
    'Manager': [
      'dashboard:view', 'dashboard:stats',
      'expenses:view', 'expenses:list', 'expenses:create', 'expenses:edit', 'expenses:approve',
      'employees:view', 'employees:list', 'employees:edit',
      'time:view', 'time:list', 'time:create', 'time:edit', 'time:approve',
      'projects:view', 'projects:list', 'projects:edit',
      'reports:view',
    ],
    'Employee': [
      'dashboard:view',
      'expenses:view', 'expenses:list', 'expenses:create', 'expenses:edit', 'expenses:view_receipts', 'expenses:upload_receipts',
      'time:view', 'time:list', 'time:create', 'time:edit',
      'projects:view', 'projects:list',
    ],
    'Viewer': [
      'dashboard:view',
      'expenses:view', 'expenses:list',
      'time:view', 'time:list',
      'projects:view', 'projects:list',
      'reports:view',
      'billing:view', 'billing:invoices_view', 'billing:clients_view',
    ]
  };

  // Clear existing role permissions for this company
  await prisma.rolePermission.deleteMany({
    where: {
      role: {
        companyId
      }
    }
  });

  // Assign permissions to each role
  for (const [roleName, permissionNames] of Object.entries(rolePermissionMap)) {
    const role = roles.find(r => r.name === roleName);
    if (!role) {
      console.log(`⚠️  Role "${roleName}" not found, skipping...`);
      continue;
    }

    const rolePermissions = permissionNames
      .map(permName => {
        const permission = permissions.find(p => p.name === permName);
        return permission ? { roleId: role.id, permissionId: permission.id } : null;
      })
      .filter(Boolean);

    if (rolePermissions.length > 0) {
      await prisma.rolePermission.createMany({
        data: rolePermissions as any
      });
      console.log(`✅ Assigned ${rolePermissions.length} permissions to "${roleName}"`);
    }
  }

  console.log('🎉 Role permissions seeding completed!');
}