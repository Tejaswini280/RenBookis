import { PrismaClient } from '@prisma/client';

export async function seedRBACRoles(prisma: PrismaClient, companyId: string) {
  console.log('🎭 Seeding RBAC roles with permissions...');

  // First ensure permissions exist
  const permissions = await prisma.permission.findMany({ where: { companyId } });
  if (permissions.length === 0) {
    console.log('⚠️  No permissions found for company, skipping role seeding');
    return;
  }

  // Create permission lookup map
  const permissionMap = new Map();
  permissions.forEach(perm => {
    permissionMap.set(perm.name, perm.id);
  });

  // Define role permission mappings
  const roleDefinitions = [
    {
      name: 'Super Administrator',
      description: 'Full system access with no restrictions',
      color: '#DC2626',
      permissions: [
        // All permissions for SuperAdmin
        ...permissions.map(p => p.name)
      ]
    },
    {
      name: 'Administrator',
      description: 'Full administrative access with some restrictions',
      color: '#2563EB',
      permissions: [
        // Dashboard permissions
        'dashboard:view', 'dashboard:stats', 'dashboard:charts', 'dashboard:export',
        // Expenses permissions
        'expense:view', 'expense:list', 'expense:create', 'expense:edit', 'expense:delete',
        'expense:approve', 'expense:export', 'expense:view_receipts', 'expense:upload_receipts',
        // Employees permissions
        'employees:view', 'employees:list', 'employees:create', 'employees:edit', 'employees:delete',
        'employees:view_payroll', 'employees:manage_payroll', 'employees:view_documents', 'employees:upload_documents',
        // Projects permissions
        'projects:view', 'projects:list', 'projects:create', 'projects:edit', 'projects:delete',
        'projects:manage_team', 'projects:view_budget', 'projects:manage_budget',
        // Time tracking permissions
        'time:view', 'time:list', 'time:create', 'time:edit', 'time:delete', 'time:approve', 'time:export',
        // Billing permissions
        'billing:view', 'billing:invoices_view', 'billing:invoices_create', 'billing:invoices_edit',
        'billing:invoices_delete', 'billing:invoices_send', 'billing:clients_view', 'billing:clients_create',
        'billing:clients_edit', 'billing:clients_delete',
        // Reports permissions
        'reports:view', 'reports:financial', 'reports:hr', 'reports:project', 'reports:time',
        'reports:export', 'reports:create', 'reports:schedule',
        // Settings permissions
        'settings:view', 'settings:company', 'settings:billing', 'settings:integrations', 'settings:notifications',
        // RBAC permissions
        'rbac:view', 'rbac:manage', 'rbac:roles_create', 'rbac:roles_edit', 'rbac:roles_delete',
        'rbac:users_manage', 'rbac:audit_view',
        // Vendors permissions
        'vendors:view', 'vendors:list', 'vendors:create', 'vendors:edit', 'vendors:delete',
        'vendors:bills_view', 'vendors:bills_create', 'vendors:bills_pay',
        // File permissions
        'files:view', 'files:upload', 'files:download', 'files:delete', 'files:share',
        // Audit permissions
        'audit:view', 'audit:export',
        // Leave permissions
        'leave:view', 'leave:create', 'leave:update', 'leave:approve', 'leave:delete', 'leave:export',
        // Session permissions
        'session:read', 'session:admin'
      ]
    },
    {
      name: 'Finance Manager',
      description: 'Financial operations and reporting access',
      color: '#059669',
      permissions: [
        'finance:view',
        'dashboard:view', 'dashboard:stats', 'dashboard:charts',
        'expense:view', 'expense:list', 'expense:create', 'expense:edit', 'expense:approve',
        'expense:export', 'expense:view_receipts', 'expense:upload_receipts',
        'billing:view', 'billing:invoices_view', 'billing:invoices_create', 'billing:invoices_edit',
        'billing:invoices_send', 'billing:clients_view', 'billing:clients_create', 'billing:clients_edit',
        'reports:view', 'reports:financial', 'reports:export',
        'vendors:view', 'vendors:list', 'vendors:create', 'vendors:edit', 'vendors:bills_view', 'vendors:bills_pay',
        'settings:view', 'settings:billing'
      ]
    },
    {
      name: 'HR Manager',
      description: 'Human resources and employee management access',
      color: '#7C3AED',
      permissions: [
        'people:view',
        'dashboard:view', 'dashboard:stats',
        'employees:view', 'employees:list', 'employees:create', 'employees:edit', 'employees:delete',
        'employees:view_payroll', 'employees:manage_payroll', 'employees:view_documents', 'employees:upload_documents',
        'leave:view', 'leave:create', 'leave:update', 'leave:approve', 'leave:delete', 'leave:export',
        'reports:view', 'reports:hr', 'reports:export',
        'settings:view', 'settings:notifications'
      ]
    },
    {
      name: 'Project Manager',
      description: 'Project and time tracking management access',
      color: '#EA580C',
      permissions: [
        'projects:view',
        'dashboard:view', 'dashboard:stats',
        'projects:view', 'projects:list', 'projects:create', 'projects:edit', 'projects:manage_team',
        'projects:view_budget', 'projects:manage_budget',
        'time:view', 'time:list', 'time:create', 'time:edit', 'time:approve',
        'employees:view', 'employees:list',
        'reports:view', 'reports:project', 'reports:time', 'reports:export'
      ]
    },
    {
      name: 'Accountant',
      description: 'Financial data and reporting access',
      color: '#0891B2',
      permissions: [
        'finance:view',
        'dashboard:view', 'dashboard:stats',
        'expense:view', 'expense:list', 'expense:create', 'expense:edit', 'expense:export',
        'billing:view', 'billing:invoices_view', 'billing:invoices_create', 'billing:invoices_edit',
        'billing:invoices_send', 'billing:clients_view', 'billing:clients_create', 'billing:clients_edit',
        'reports:view', 'reports:financial', 'reports:export',
        'vendors:view', 'vendors:list', 'vendors:bills_view'
      ]
    },
    {
      name: 'Manager',
      description: 'Team management and approval access',
      color: '#16A34A',
      permissions: [
        'dashboard:view', 'dashboard:stats',
        'expense:view', 'expense:list', 'expense:create', 'expense:edit', 'expense:approve',
        'employees:view', 'employees:list',
        'projects:view', 'projects:list', 'projects:edit', 'projects:manage_team',
        'time:view', 'time:list', 'time:create', 'time:edit', 'time:approve',
        'leave:view', 'leave:create', 'leave:update', 'leave:approve',
        'reports:view', 'reports:export'
      ]
    },
    {
      name: 'Employee',
      description: 'Basic user access with limited permissions',
      color: '#6B7280',
      permissions: [
        'dashboard:view',
        'expense:view', 'expense:list', 'expense:create', 'expense:edit', 'expense:upload_receipts',
        'time:view', 'time:list', 'time:create', 'time:edit',
        'leave:view', 'leave:create', 'leave:update',
        'files:view', 'files:upload', 'files:download',
        'session:read'
      ]
    },
    {
      name: 'Viewer',
      description: 'Read-only access to assigned areas',
      color: '#9CA3AF',
      permissions: [
        'dashboard:view',
        'expense:view', 'expense:list', 'expense:view_receipts',
        'employees:view', 'employees:list',
        'projects:view', 'projects:list',
        'time:view', 'time:list',
        'billing:view', 'billing:invoices_view', 'billing:clients_view',
        'reports:view',
        'files:view', 'files:download'
      ]
    },
    {
      name: 'Auditor',
      description: 'Audit and compliance review access',
      color: '#8B5CF6',
      permissions: [
        'dashboard:view', 'dashboard:stats',
        'expense:view', 'expense:list', 'expense:view_receipts',
        'employees:view', 'employees:list', 'employees:view_payroll', 'employees:view_documents',
        'projects:view', 'projects:list', 'projects:view_budget',
        'time:view', 'time:list',
        'billing:view', 'billing:invoices_view', 'billing:clients_view',
        'reports:view', 'reports:financial', 'reports:hr', 'reports:project', 'reports:time',
        'audit:view', 'audit:export',
        'rbac:audit_view'
      ]
    }
  ];

  const existingRoles = await prisma.rBACRole.findMany({
    where: { companyId },
    include: { rolePermissions: { include: { permission: true } } }
  });

  if (existingRoles.length === 0) {
    // Create roles with permissions
    for (const roleDef of roleDefinitions) {
      const role = await prisma.rBACRole.create({
        data: {
      name: roleDef.name,
      description: roleDef.description,
      color: roleDef.color,
      companyId
        }
      });

      // Assign permissions to role
      const permissionIds = roleDef.permissions
        .map(permName => permissionMap.get(permName))
        .filter(id => id !== undefined);

      if (permissionIds.length > 0) {
        await prisma.rolePermission.createMany({
          data: permissionIds.map(permissionId => ({
            roleId: role.id,
            permissionId: permissionId as string
          })),
          skipDuplicates: true
        });
      }
    }
  } else {
      // Update existing roles with missing permissions
    for (const roleDef of roleDefinitions) {
      const existingRole = existingRoles.find(r => r.name === roleDef.name);
      if (existingRole) {
        // Ensure role has all defined permissions
        const currentPermissionIds = existingRole.rolePermissions.map(rp => rp.permission.id);
        const requiredPermissionIds = roleDef.permissions
          .map(permName => permissionMap.get(permName))
          .filter(id => id !== undefined) as string[];

        const missingPermissionIds = requiredPermissionIds.filter(
          id => !currentPermissionIds.includes(id)
        );

        if (missingPermissionIds.length > 0) {
          await prisma.rolePermission.createMany({
            data: missingPermissionIds.map(permissionId => ({
              roleId: existingRole.id,
              permissionId
            })),
            skipDuplicates: true
          });
        }
      }
    }
  }

  const finalRoles = await prisma.rBACRole.findMany({
    where: { companyId },
    include: { _count: { select: { rolePermissions: true } } }
  });

  console.log(`✅ RBAC Roles: ${finalRoles.length} roles configured with permissions`);
}
