import { PrismaClient } from '@prisma/client';

export async function seedSuperAdminPermissions(prisma: PrismaClient) {
  console.log('👑 Seeding superadmin permissions...');

  const existingPermissions = await prisma.superAdminPermission.findMany();
  if (existingPermissions.length > 0) {
    console.log('✅ Superadmin permissions already exist');
    return;
  }

  const permissions = [
    {
      name: 'companies:manage',
      description: 'Create, update, delete, and manage all companies',
      resource: 'companies',
      action: 'manage'
    },
    {
      name: 'companies:view',
      description: 'View all companies and their data',
      resource: 'companies',
      action: 'view'
    },
    {
      name: 'users:manage',
      description: 'Manage all users across companies',
      resource: 'users',
      action: 'manage'
    },
    {
      name: 'users:view',
      description: 'View all users and their data',
      resource: 'users',
      action: 'view'
    },
    {
      name: 'platform:manage',
      description: 'Manage platform-wide settings and configurations',
      resource: 'platform',
      action: 'manage'
    },
    {
      name: 'platform:view',
      description: 'View platform analytics and metrics',
      resource: 'platform',
      action: 'view'
    },
    {
      name: 'subscriptions:manage',
      description: 'Manage all company subscriptions and billing',
      resource: 'subscriptions',
      action: 'manage'
    },
    {
      name: 'integrations:manage',
      description: 'Configure and manage third-party integrations',
      resource: 'integrations',
      action: 'manage'
    },
    {
      name: 'security:manage',
      description: 'Manage security settings and audit logs',
      resource: 'security',
      action: 'manage'
    },
    {
      name: 'reports:view',
      description: 'Access all platform and company reports',
      resource: 'reports',
      action: 'view'
    },
    {
      name: 'system:maintenance',
      description: 'Perform system maintenance and updates',
      resource: 'system',
      action: 'maintenance'
    },
    {
      name: 'support:manage',
      description: 'Manage support tickets and help requests',
      resource: 'support',
      action: 'manage'
    }
  ];

  await prisma.superAdminPermission.createMany({ data: permissions });
  console.log(`✅ Superadmin permissions: created ${permissions.length} permissions`);
}
