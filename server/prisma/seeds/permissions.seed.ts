import { PrismaClient } from '@prisma/client';

export async function seedPermissions(prisma: PrismaClient, companyId: string) {
  console.log('🛡️  Seeding permissions...');

  const permissions = [
    // Hub permissions
    { name: 'finance:view', resource: 'finance', action: 'view', description: 'Access to Finance hub' },
    { name: 'people:view', resource: 'people', action: 'view', description: 'Access to People hub' },
    { name: 'projects:view', resource: 'projects', action: 'view', description: 'Access to Projects hub' },
    { name: 'admin:view', resource: 'admin', action: 'view', description: 'Access to Admin hub' },

    // Dashboard permissions
    { name: 'dashboard:view', resource: 'dashboard', action: 'view', description: 'Access to main dashboard' },
    { name: 'dashboard:stats', resource: 'dashboard', action: 'view', description: 'View dashboard statistics' },
    { name: 'dashboard:charts', resource: 'dashboard', action: 'view', description: 'View dashboard charts' },
    { name: 'dashboard:export', resource: 'dashboard', action: 'export', description: 'Export dashboard data' },

    // Expenses permissions
    { name: 'expense:view', resource: 'expense', action: 'view', description: 'View expenses' },
    { name: 'expense:list', resource: 'expense', action: 'view', description: 'List all expenses' },
    { name: 'expense:create', resource: 'expense', action: 'create', description: 'Create new expenses' },
    { name: 'expense:edit', resource: 'expense', action: 'update', description: 'Edit expenses' },
    { name: 'expense:delete', resource: 'expense', action: 'delete', description: 'Delete expenses' },
    { name: 'expense:approve', resource: 'expense', action: 'approve', description: 'Approve/reject expenses' },
    { name: 'expense:export', resource: 'expense', action: 'export', description: 'Export expenses' },
    { name: 'expense:view_receipts', resource: 'expense', action: 'view', description: 'View expense receipts' },
    { name: 'expense:upload_receipts', resource: 'expense', action: 'upload', description: 'Upload expense receipts' },

    // Employees permissions
    { name: 'employees:view', resource: 'employees', action: 'view', description: 'View employees' },
    { name: 'employees:list', resource: 'employees', action: 'view', description: 'List all employees' },
    { name: 'employees:create', resource: 'employees', action: 'create', description: 'Create new employees' },
    { name: 'employees:edit', resource: 'employees', action: 'update', description: 'Edit employee details' },
    { name: 'employees:delete', resource: 'employees', action: 'delete', description: 'Delete employees' },
    { name: 'employees:view_payroll', resource: 'employees', action: 'view', description: 'View employee payroll' },
    { name: 'employees:manage_payroll', resource: 'employees', action: 'manage', description: 'Manage employee payroll' },
    { name: 'employees:view_documents', resource: 'employees', action: 'view', description: 'View employee documents' },
    { name: 'employees:upload_documents', resource: 'employees', action: 'upload', description: 'Upload employee documents' },

    // Projects permissions
    { name: 'projects:view', resource: 'projects', action: 'view', description: 'View projects' },
    { name: 'projects:list', resource: 'projects', action: 'view', description: 'List all projects' },
    { name: 'projects:create', resource: 'projects', action: 'create', description: 'Create new projects' },
    { name: 'projects:edit', resource: 'projects', action: 'update', description: 'Edit projects' },
    { name: 'projects:delete', resource: 'projects', action: 'delete', description: 'Delete projects' },
    { name: 'projects:manage_team', resource: 'projects', action: 'manage', description: 'Manage project teams' },
    { name: 'projects:view_budget', resource: 'projects', action: 'view', description: 'View project budgets' },
    { name: 'projects:manage_budget', resource: 'projects', action: 'manage', description: 'Manage project budgets' },

    // Time tracking permissions
    { name: 'time:view', resource: 'time', action: 'view', description: 'View time entries' },
    { name: 'time:list', resource: 'time', action: 'view', description: 'List time entries' },
    { name: 'time:create', resource: 'time', action: 'create', description: 'Create time entries' },
    { name: 'time:edit', resource: 'time', action: 'update', description: 'Edit time entries' },
    { name: 'time:delete', resource: 'time', action: 'delete', description: 'Delete time entries' },
    { name: 'time:approve', resource: 'time', action: 'approve', description: 'Approve time entries' },
    { name: 'time:export', resource: 'time', action: 'export', description: 'Export time reports' },

    // Billing permissions
    { name: 'billing:view', resource: 'billing', action: 'view', description: 'View billing information' },
    { name: 'billing:invoices_view', resource: 'billing', action: 'view', description: 'View invoices' },
    { name: 'billing:invoices_create', resource: 'billing', action: 'create', description: 'Create invoices' },
    { name: 'billing:invoices_edit', resource: 'billing', action: 'update', description: 'Edit invoices' },
    { name: 'billing:invoices_delete', resource: 'billing', action: 'delete', description: 'Delete invoices' },
    { name: 'billing:invoices_send', resource: 'billing', action: 'send', description: 'Send invoices' },
    { name: 'billing:clients_view', resource: 'billing', action: 'view', description: 'View clients' },
    { name: 'billing:clients_create', resource: 'billing', action: 'create', description: 'Create clients' },
    { name: 'billing:clients_edit', resource: 'billing', action: 'update', description: 'Edit clients' },
    { name: 'billing:clients_delete', resource: 'billing', action: 'delete', description: 'Delete clients' },

    // Reports permissions
    { name: 'reports:view', resource: 'reports', action: 'view', description: 'View reports' },
    { name: 'reports:financial', resource: 'reports', action: 'view', description: 'View financial reports' },
    { name: 'reports:hr', resource: 'reports', action: 'view', description: 'View HR reports' },
    { name: 'reports:project', resource: 'reports', action: 'view', description: 'View project reports' },
    { name: 'reports:time', resource: 'reports', action: 'view', description: 'View time reports' },
    { name: 'reports:export', resource: 'reports', action: 'export', description: 'Export reports' },
    { name: 'reports:create', resource: 'reports', action: 'create', description: 'Create custom reports' },
    { name: 'reports:schedule', resource: 'reports', action: 'schedule', description: 'Schedule automated reports' },

    // Settings permissions
    { name: 'settings:view', resource: 'settings', action: 'view', description: 'View settings' },
    { name: 'settings:company', resource: 'settings', action: 'manage', description: 'Manage company settings' },
    { name: 'settings:billing', resource: 'settings', action: 'manage', description: 'Manage billing settings' },
    { name: 'settings:integrations', resource: 'settings', action: 'manage', description: 'Manage integrations' },
    { name: 'settings:notifications', resource: 'settings', action: 'manage', description: 'Manage notifications' },

    // RBAC permissions
    { name: 'rbac:view', resource: 'rbac', action: 'view', description: 'View RBAC settings' },
    { name: 'rbac:manage', resource: 'rbac', action: 'manage', description: 'Manage roles and permissions' },
    { name: 'rbac:roles_create', resource: 'rbac', action: 'create', description: 'Create roles' },
    { name: 'rbac:roles_edit', resource: 'rbac', action: 'update', description: 'Edit roles' },
    { name: 'rbac:roles_delete', resource: 'rbac', action: 'delete', description: 'Delete roles' },
    { name: 'rbac:users_manage', resource: 'rbac', action: 'manage', description: 'Manage user roles' },
    { name: 'rbac:audit_view', resource: 'rbac', action: 'view', description: 'View RBAC audit logs' },

    // Vendors permissions
    { name: 'vendors:view', resource: 'vendors', action: 'view', description: 'View vendors' },
    { name: 'vendors:list', resource: 'vendors', action: 'view', description: 'List all vendors' },
    { name: 'vendors:create', resource: 'vendors', action: 'create', description: 'Create new vendors' },
    { name: 'vendors:edit', resource: 'vendors', action: 'update', description: 'Edit vendors' },
    { name: 'vendors:delete', resource: 'vendors', action: 'delete', description: 'Delete vendors' },
    { name: 'vendors:bills_view', resource: 'vendors', action: 'view', description: 'View vendor bills' },
    { name: 'vendors:bills_create', resource: 'vendors', action: 'create', description: 'Create vendor bills' },
    { name: 'vendors:bills_pay', resource: 'vendors', action: 'pay', description: 'Pay vendor bills' },

    // File/Document permissions
    { name: 'files:view', resource: 'files', action: 'view', description: 'View files' },
    { name: 'files:upload', resource: 'files', action: 'upload', description: 'Upload files' },
    { name: 'files:download', resource: 'files', action: 'download', description: 'Download files' },
    { name: 'files:delete', resource: 'files', action: 'delete', description: 'Delete files' },
    { name: 'files:share', resource: 'files', action: 'share', description: 'Share files' },

    // Audit permissions
    { name: 'audit:view', resource: 'audit', action: 'view', description: 'View audit logs' },
    { name: 'audit:export', resource: 'audit', action: 'export', description: 'Export audit logs' },

    // Leave request permissions
    { name: 'leave:view', resource: 'leave', action: 'view', description: 'View leave requests' },
    { name: 'leave:create', resource: 'leave', action: 'create', description: 'Create leave requests' },
    { name: 'leave:update', resource: 'leave', action: 'update', description: 'Update own leave requests' },
    { name: 'leave:approve', resource: 'leave', action: 'approve', description: 'Approve/reject leave requests' },
    { name: 'leave:delete', resource: 'leave', action: 'delete', description: 'Delete leave requests' },
    { name: 'leave:export', resource: 'leave', action: 'export', description: 'Export leave reports' },

    // Session/Work tracking permissions
    { name: 'session:read', resource: 'session', action: 'view', description: 'View own session history' },
    { name: 'session:admin', resource: 'session', action: 'manage', description: 'Manage user sessions and work tracking' },

    // API/Integration permissions
    { name: 'api:view', resource: 'api', action: 'view', description: 'View API integrations' },
    { name: 'api:manage', resource: 'api', action: 'manage', description: 'Manage API integrations' },
    { name: 'webhooks:view', resource: 'webhooks', action: 'view', description: 'View webhooks' },
    { name: 'webhooks:manage', resource: 'webhooks', action: 'manage', description: 'Manage webhooks' },
  ];

  // Create permissions individually to handle unique constraints properly
  let createdCount = 0;
  let skippedCount = 0;

  for (const permissionData of permissions) {
    try {
      // Use upsert to handle existing permissions gracefully
      const existingPermission = await prisma.permission.findFirst({
        where: {
          companyId,
          resource: permissionData.resource,
          action: permissionData.action
        }
      });

      if (!existingPermission) {
        await prisma.permission.create({
          data: {
            ...permissionData,
            companyId,
            isActive: true
          }
        });
        createdCount++;
      } else {
        // Update if description or other fields have changed
        if (existingPermission.description !== permissionData.description) {
          await prisma.permission.update({
            where: { id: existingPermission.id },
            data: {
              description: permissionData.description,
              isActive: true
            }
          });
        }
        skippedCount++;
      }
    } catch (error: any) {
      console.warn(`⚠️  Failed to create permission ${permissionData.name}:`, error.message);
    }
  }

  console.log(`✅ Created ${createdCount} new permissions, skipped ${skippedCount} existing`);

  return permissions;
}