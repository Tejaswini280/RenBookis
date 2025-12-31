const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seedRolePermissions() {
  console.log('🔐 Seeding role permissions...');

  try {
    // Get all roles and permissions for this company
    const roles = await prisma.rBACRole.findMany({
      where: { companyId: '1', isActive: true }
    });

    const permissions = await prisma.permission.findMany({
      where: { companyId: '1', isActive: true }
    });

    if (roles.length === 0 || permissions.length === 0) {
      console.log('⚠️  No roles or permissions found, skipping role permissions seeding');
      return;
    }

    console.log(`Found ${roles.length} roles and ${permissions.length} permissions`);

    // Define default permissions for each role (simplified for key roles)
    const rolePermissionMap = {
      'Super Administrator': permissions.map(p => p.name),
      'Administrator': permissions.filter(p => !p.name.startsWith('rbac:')).map(p => p.name),
      'Finance Manager': [
        'dashboard:view', 'dashboard:stats', 'dashboard:charts',
        'expenses:view', 'expenses:list', 'expenses:create', 'expenses:edit', 'expenses:delete', 'expenses:approve', 'expenses:export',
        'employees:view', 'employees:list', 'employees:view_payroll',
        'reports:view', 'reports:financial', 'reports:export'
      ],
      'HR Manager': [
        'dashboard:view', 'dashboard:stats',
        'employees:view', 'employees:list', 'employees:create', 'employees:edit', 'employees:view_payroll',
        'reports:view', 'reports:hr', 'reports:export'
      ],
      'Employee': [
        'dashboard:view',
        'expenses:view', 'expenses:list', 'expenses:create', 'expenses:edit',
        'employees:view', 'employees:list'
      ]
    };

    // Clear existing role permissions for this company
    await prisma.rolePermission.deleteMany({
      where: {
        role: {
          companyId: '1'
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
          data: rolePermissions
        });
        console.log(`✅ Assigned ${rolePermissions.length} permissions to "${roleName}"`);
      }
    }

    console.log('🎉 Role permissions seeding completed!');
  } catch (error) {
    console.error('Error seeding role permissions:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedRolePermissions();
