import { PrismaClient } from '@prisma/client';
import { seedCompany } from './company.seed.ts';
import { seedDepartments } from './departments.seed.ts';
import { seedTeams } from './teams.seed.ts';
import { seedRBACRoles } from './rbac-roles.seed.ts';
import { seedPermissions } from './permissions.seed.ts';
import { seedUsers } from './users.seed.ts';
import { seedCategories } from './categories.seed.ts';
import { seedClients } from './clients.seed.ts';
import { seedEmployees } from './employees.seed.ts';
import { seedEmployeeEducation } from './employee-education.seed.ts';
import { seedEmployeeProfessional } from './employee-professional.seed.ts';
import { seedEmployeeHobbies } from './employee-hobbies.seed.ts';
import { seedEmployeeResumes } from './employee-resumes.seed.ts';
import { seedProjects } from './projects.seed.ts';
import { seedProjectAssignments } from './project-assignments.seed.ts';
import { seedProjectDocuments } from './project-documents.seed.ts';
import { seedExpenses } from './expenses.seed.ts';
import { seedInvoices } from './invoices.seed.ts';
import { seedVendors } from './vendors.seed.ts';
import { seedBills } from './bills.seed.ts';
import { seedBillPayments } from './bill-payments.seed.ts';
import { seedTimeEntries } from './time-entries.seed.ts';
import { seedLeaveRequests } from './leave-requests.seed.ts';
import { seedPayroll } from './payroll.seed.ts';
import { seedFiles } from './files.seed.ts';
import { seedIntegrations } from './integrations.seed.ts';
// import seedUserRoles from './user-roles.seed.ts';
import { seedRecurringExpenses } from './recurring-expenses.seed.ts';
import { seedBankTransactions } from './bank-transactions.seed.ts';
import { seedBankRules } from './bank-rules.seed.ts';
import { seedRateCards } from './rate-cards.seed.ts';
import { seedTimeSuggestions } from './time-suggestions.seed.ts';
import { seedAnomalyAlerts } from './anomaly-alerts.seed.ts';
import { seedPermissionAudits } from './permission-audits.seed.ts';
import { seedUserSessions } from './user-sessions.seed.ts';
import { seedBankAccounts } from './bank-accounts.seed.ts';
import { seedAuditLogs } from './audit-logs.seed.ts';
import { seedSuperAdminPermissions } from './superadmin-permissions.seed.ts';
import { seedPricingCards } from './pricing-cards.seed.ts';
import { seedSubscriptions } from './subscriptions.seed.ts';
import { seedThirdPartyIntegrations } from './third-party-integrations.seed.ts';
import { seedThirdPartyIntegrationLogs } from './third-party-integration-logs.seed.ts';
import { seedReportConfigurations } from './report-configurations.seed.ts';
import { seedScheduledReports } from './scheduled-reports.seed.ts';
import { seedNotificationTemplates } from './notification-templates.seed.ts';
import { seedNotificationPreferences } from './notification-preferences.seed.ts';
import { seedNotifications } from './notifications.seed.ts';
import { seedCompanyRelationships } from './company-relationships.seed.ts';
import { seedSharedResources } from './shared-resources.seed.ts';
import { seedInterCompanyTransactions } from './inter-company-transactions.seed.ts';
import { seedCompanyHierarchies } from './company-hierarchies.seed.ts';
import { seedAICategorizationFeedback } from './ai-categorization-feedbacks.seed.ts';
import { seedAICategorizationLog } from './ai-categorization-logs.seed.ts';
import { seedEmployeeBenefits } from './employee-benefits.seed.ts';
import { seedBenefitPlans } from './benefit-plans.seed.ts';
import { seedUserSegments } from './user-segments.seed.ts';
import { seedRevenueOpportunities } from './revenue-opportunities.seed.ts';
import { seedThreatIndicators } from './threat-indicators.seed.ts';
import { seedSecurityEvents } from './security-events.seed.ts';
import { seedSecurityProfiles } from './security-profiles.seed.ts';
import { seedChurnPredictions } from './churn-predictions.seed.ts';
import { seedUserRiskProfiles } from './user-risk-profiles.seed.ts';
import { seedRemediationRules } from './remediation-rules.seed.ts';
import { seedMarketData } from './market-data.seed.ts';
import { seedBIMetrics } from './bi-metrics.seed.ts';
import { seedCompetitorAnalysis } from './competitor-analysis.seed.ts';
import { seedCountryConfig } from './country-config.seed.ts';
import { seedPredictiveModels } from './predictive-models.seed.ts';
import { seedCustomDashboards } from './custom-dashboards.seed.ts';
import { seedWebhooks } from './webhooks.seed.ts';
import { seedWebhookLogs } from './webhook-logs.seed.ts';
import { seedComplianceViolations } from './compliance-violations.seed.ts';
import { seedComplianceRules } from './compliance-rules.seed.ts';
import { seedProjectTask } from './project-task.seed.ts';
import { seedProjectTemplate } from './project-template.seed.ts';
import { seedRemediationAction } from './remediation-action.seed.ts';
import { seedRolePermission } from './role-permission.seed.ts';
import { seedUserRole } from './user-role.seed.ts';
import { seedWorkflowRule } from './workflow-rule.seed.ts';
import { seedBudgets } from './budgets.seed.ts';
import { seedCompanyCountry } from './company-country.seed.ts';
import { seedEmployeeTimeline } from './employee-timeline.seed.ts';
import { seedPredictions } from './predictions.seed.ts';
import { seedTaskDependency } from './task-dependencies.seed.ts';
import { seedTemplateMilestone } from './template-milestones.seed.ts';
import { seedTemplatePhase } from './template-phases.seed.ts';
import { seedTemplateRole } from './template-roles.seed.ts';
import { seedTemplateTask } from './template-tasks.seed.ts';
import { seedTemplateTaskDependency } from './template-task-dependencies.seed.ts';
import { seedUserConsent } from './user-consents.seed.ts';
import { seedCurrencyExchanges } from './currency-exchanges.seed.ts';
import { seedHolidayCalendars } from './holiday-calendars.seed.ts';
import { seedIntegrationMappings } from './integration-mappings.seed.ts';
import { seedIntegrationSyncLogs } from './integration-sync-logs.seed.ts';
import { seedWebhookLogs } from './webhook-logs.seed.ts';
import { seedTaxRules } from './tax-rules.seed.ts';
import { seedWorkRegulations } from './work-regulations.seed.ts';

const prisma = new PrismaClient();

async function seedRolesAndPermissions(prisma: PrismaClient, companyId: string) {
  // console.log('🌱 Seeding roles and permissions...');

  // Define comprehensive permission sets for each role
  const rolePermissions = {
    SuperAdmin: {
      description: 'Full system access with no restrictions',
      color: '#DC2626',
      permissions: [
        // All permissions - SuperAdmin gets everything
        'dashboard:view', 'dashboard:stats', 'dashboard:recent', 'dashboard:charts', 'dashboard:quick-actions',
        'expense:view', 'expense:list', 'expense:search', 'expense:create', 'expense:edit', 'expense:delete', 'expense:approve', 'expense:view-receipts', 'expense:upload-receipts', 'expense:export', 'expense:import', 'expense:bulk-actions', 'expense:categories', 'expense:reports',
        'employees:view', 'employees:list', 'employees:create', 'employees:edit', 'employees:delete', 'employees:view-profile', 'employees:view-salary', 'employees:edit-salary', 'employees:leave-management', 'employees:leave-approve', 'employees:leave-create', 'employees:payroll', 'employees:payroll-process', 'employees:org-chart', 'employees:departments', 'employees:teams', 'employees:export',
        'projects:view', 'projects:list', 'projects:create', 'projects:edit', 'projects:delete', 'projects:view-details', 'projects:assignments', 'projects:budget', 'projects:timeline', 'projects:status', 'projects:export', 'projects:gantt',
        'time-tracking:view', 'time-tracking:list', 'time-tracking:create', 'time-tracking:edit', 'time-tracking:delete', 'time-tracking:approve', 'time-tracking:view-others', 'time-tracking:reports', 'time-tracking:export', 'time-tracking:bulk-approve',
        'reports:view', 'reports:expense', 'reports:financial', 'reports:employee', 'reports:project', 'reports:aging', 'reports:export-pdf', 'reports:export-excel', 'reports:schedule', 'reports:custom',
        'billing:view', 'billing:invoices', 'billing:create-invoice', 'billing:edit-invoice', 'billing:delete-invoice', 'billing:send-invoice', 'billing:update-status', 'billing:clients', 'billing:create-client', 'billing:edit-client', 'billing:delete-client', 'billing:payments', 'billing:mark-paid', 'billing:export',
        'analytics:view', 'analytics:dashboard', 'analytics:charts', 'analytics:financial', 'analytics:operational', 'analytics:forecasting', 'analytics:export', 'analytics:custom-queries', 'analytics:real-time',
        'recurring:view', 'recurring:list', 'recurring:create', 'recurring:edit', 'recurring:delete', 'recurring:run-now', 'recurring:schedule', 'recurring:export',
        'documents:view', 'documents:list', 'documents:upload', 'documents:download', 'documents:preview', 'documents:edit', 'documents:delete', 'documents:share', 'documents:organize', 'documents:search', 'documents:export',
        'settings:view', 'settings:company', 'settings:financial', 'settings:preferences', 'settings:notifications', 'settings:security', 'settings:permissions', 'settings:organization', 'settings:update', 'settings:export-config', 'settings:import-config',
        'integrations:view', 'integrations:list', 'integrations:connect', 'integrations:disconnect', 'integrations:configure', 'integrations:webhooks',
        'bank-feeds:view', 'bank-feeds:list', 'bank-feeds:connect', 'bank-feeds:disconnect', 'bank-feeds:sync', 'bank-feeds:reconcile',
        'accounting-sync:view', 'accounting-sync:configure', 'accounting-sync:sync-now', 'accounting-sync:view-logs',
        'export:data', 'import:data', 'delete:records', 'audit:logs', 'bulk:operations', 'advanced:search', 'data:backup', 'data:restore', 'system:maintenance', 'user:management'
      ]
    },
    Admin: {
      description: 'Full administrative access with some restrictions',
      color: '#2563EB',
      permissions: [
        // All permissions except system maintenance
        'dashboard:view', 'dashboard:stats', 'dashboard:recent', 'dashboard:charts', 'dashboard:quick-actions',
        'expense:view', 'expense:list', 'expense:search', 'expense:create', 'expense:edit', 'expense:delete', 'expense:approve', 'expense:view-receipts', 'expense:upload-receipts', 'expense:export', 'expense:import', 'expense:bulk-actions', 'expense:categories', 'expense:reports',
        'employees:view', 'employees:list', 'employees:create', 'employees:edit', 'employees:delete', 'employees:view-profile', 'employees:view-salary', 'employees:edit-salary', 'employees:leave-management', 'employees:leave-approve', 'employees:leave-create', 'employees:payroll', 'employees:payroll-process', 'employees:org-chart', 'employees:departments', 'employees:teams', 'employees:export',
        'projects:view', 'projects:list', 'projects:create', 'projects:edit', 'projects:delete', 'projects:view-details', 'projects:assignments', 'projects:budget', 'projects:timeline', 'projects:status', 'projects:export', 'projects:gantt',
        'time-tracking:view', 'time-tracking:list', 'time-tracking:create', 'time-tracking:edit', 'time-tracking:delete', 'time-tracking:approve', 'time-tracking:view-others', 'time-tracking:reports', 'time-tracking:export', 'time-tracking:bulk-approve',
        'reports:view', 'reports:expense', 'reports:financial', 'reports:employee', 'reports:project', 'reports:aging', 'reports:export-pdf', 'reports:export-excel', 'reports:schedule', 'reports:custom',
        'billing:view', 'billing:invoices', 'billing:create-invoice', 'billing:edit-invoice', 'billing:delete-invoice', 'billing:send-invoice', 'billing:update-status', 'billing:clients', 'billing:create-client', 'billing:edit-client', 'billing:delete-client', 'billing:payments', 'billing:mark-paid', 'billing:export',
        'analytics:view', 'analytics:dashboard', 'analytics:charts', 'analytics:financial', 'analytics:operational', 'analytics:forecasting', 'analytics:export', 'analytics:custom-queries', 'analytics:real-time',
        'recurring:view', 'recurring:list', 'recurring:create', 'recurring:edit', 'recurring:delete', 'recurring:run-now', 'recurring:schedule', 'recurring:export',
        'documents:view', 'documents:list', 'documents:upload', 'documents:download', 'documents:preview', 'documents:edit', 'documents:delete', 'documents:share', 'documents:organize', 'documents:search', 'documents:export',
        'settings:view', 'settings:company', 'settings:financial', 'settings:preferences', 'settings:notifications', 'settings:security', 'settings:permissions', 'settings:organization', 'settings:update', 'settings:export-config', 'settings:import-config',
        'integrations:view', 'integrations:list', 'integrations:connect', 'integrations:disconnect', 'integrations:configure', 'integrations:webhooks',
        'bank-feeds:view', 'bank-feeds:list', 'bank-feeds:connect', 'bank-feeds:disconnect', 'bank-feeds:sync', 'bank-feeds:reconcile',
        'accounting-sync:view', 'accounting-sync:configure', 'accounting-sync:sync-now', 'accounting-sync:view-logs',
        'export:data', 'import:data', 'delete:records', 'audit:logs', 'bulk:operations', 'advanced:search', 'user:management'
      ]
    },
    FinanceManager: {
      description: 'Financial operations and reporting access',
      color: '#059669',
      permissions: [
        'dashboard:view', 'dashboard:stats', 'dashboard:recent', 'dashboard:charts',
        'expense:view', 'expense:list', 'expense:search', 'expense:create', 'expense:edit', 'expense:delete', 'expense:approve', 'expense:view-receipts', 'expense:upload-receipts', 'expense:export', 'expense:import', 'expense:bulk-actions', 'expense:categories', 'expense:reports',
        'billing:view', 'billing:invoices', 'billing:create-invoice', 'billing:edit-invoice', 'billing:delete-invoice', 'billing:send-invoice', 'billing:update-status', 'billing:clients', 'billing:create-client', 'billing:edit-client', 'billing:delete-client', 'billing:payments', 'billing:mark-paid', 'billing:export',
        'analytics:view', 'analytics:dashboard', 'analytics:charts', 'analytics:financial', 'analytics:operational', 'analytics:export',
        'reports:view', 'reports:expense', 'reports:financial', 'reports:aging', 'reports:export-pdf', 'reports:export-excel',
        'recurring:view', 'recurring:list', 'recurring:create', 'recurring:edit', 'recurring:delete', 'recurring:run-now', 'recurring:schedule', 'recurring:export',
        'documents:view', 'documents:list', 'documents:upload', 'documents:download', 'documents:preview', 'documents:edit', 'documents:delete', 'documents:share', 'documents:organize', 'documents:search', 'documents:export',
        'settings:view', 'settings:company', 'settings:financial', 'settings:preferences', 'settings:notifications', 'settings:update',
        'export:data', 'import:data', 'delete:records', 'audit:logs', 'bulk:operations', 'advanced:search'
      ]
    },
    HRManager: {
      description: 'Human resources and employee management access',
      color: '#7C3AED',
      permissions: [
        'dashboard:view', 'dashboard:stats', 'dashboard:recent',
        'employees:view', 'employees:list', 'employees:create', 'employees:edit', 'employees:delete', 'employees:view-profile', 'employees:view-salary', 'employees:edit-salary', 'employees:leave-management', 'employees:leave-approve', 'employees:leave-create', 'employees:payroll', 'employees:payroll-process', 'employees:org-chart', 'employees:departments', 'employees:teams', 'employees:export',
        'time-tracking:view', 'time-tracking:list', 'time-tracking:create', 'time-tracking:edit', 'time-tracking:delete', 'time-tracking:approve', 'time-tracking:view-others', 'time-tracking:reports', 'time-tracking:export', 'time-tracking:bulk-approve',
        'projects:view', 'projects:list', 'projects:view-details', 'projects:assignments', 'projects:export',
        'reports:view', 'reports:employee', 'reports:project', 'reports:export-pdf', 'reports:export-excel',
        'documents:view', 'documents:list', 'documents:upload', 'documents:download', 'documents:preview', 'documents:edit', 'documents:delete', 'documents:share', 'documents:organize', 'documents:search', 'documents:export',
        'settings:view', 'settings:company', 'settings:preferences', 'settings:notifications', 'settings:organization', 'settings:update',
        'export:data', 'audit:logs', 'bulk:operations', 'advanced:search'
      ]
    },
    ProjectManager: {
      description: 'Project and time tracking management access',
      color: '#EA580C',
      permissions: [
        'dashboard:view', 'dashboard:stats', 'dashboard:recent', 'dashboard:charts',
        'projects:view', 'projects:list', 'projects:create', 'projects:edit', 'projects:delete', 'projects:view-details', 'projects:assignments', 'projects:budget', 'projects:timeline', 'projects:status', 'projects:export', 'projects:gantt',
        'time-tracking:view', 'time-tracking:list', 'time-tracking:create', 'time-tracking:edit', 'time-tracking:delete', 'time-tracking:approve', 'time-tracking:view-others', 'time-tracking:reports', 'time-tracking:export', 'time-tracking:bulk-approve',
        'expense:view', 'expense:list', 'expense:search', 'expense:create', 'expense:edit', 'expense:view-receipts', 'expense:upload-receipts', 'expense:export',
        'employees:view', 'employees:list', 'employees:view-profile', 'employees:org-chart',
        'reports:view', 'reports:project', 'reports:export-pdf', 'reports:export-excel',
        'documents:view', 'documents:list', 'documents:upload', 'documents:download', 'documents:preview', 'documents:edit', 'documents:delete', 'documents:share', 'documents:organize', 'documents:search', 'documents:export',
        'export:data', 'bulk:operations', 'advanced:search'
      ]
    },
    Accountant: {
      description: 'Financial data and reporting access',
      color: '#0891B2',
      permissions: [
        'dashboard:view', 'dashboard:stats', 'dashboard:recent', 'dashboard:charts',
        'expense:view', 'expense:list', 'expense:search', 'expense:create', 'expense:edit', 'expense:delete', 'expense:approve', 'expense:view-receipts', 'expense:upload-receipts', 'expense:export', 'expense:import', 'expense:categories', 'expense:reports',
        'billing:view', 'billing:invoices', 'billing:create-invoice', 'billing:edit-invoice', 'billing:delete-invoice', 'billing:send-invoice', 'billing:update-status', 'billing:clients', 'billing:create-client', 'billing:edit-client', 'billing:delete-client', 'billing:payments', 'billing:mark-paid', 'billing:export',
        'analytics:view', 'analytics:dashboard', 'analytics:charts', 'analytics:financial', 'analytics:operational', 'analytics:export',
        'reports:view', 'reports:expense', 'reports:financial', 'reports:aging', 'reports:export-pdf', 'reports:export-excel',
        'recurring:view', 'recurring:list', 'recurring:create', 'recurring:edit', 'recurring:delete', 'recurring:run-now', 'recurring:schedule', 'recurring:export',
        'documents:view', 'documents:list', 'documents:upload', 'documents:download', 'documents:preview', 'documents:edit', 'documents:delete', 'documents:share', 'documents:organize', 'documents:search', 'documents:export',
        'export:data', 'import:data', 'bulk:operations', 'advanced:search'
      ]
    },
    Manager: {
      description: 'Team management and approval access',
      color: '#16A34A',
      permissions: [
        'dashboard:view', 'dashboard:stats', 'dashboard:recent', 'dashboard:charts',
        'expense:view', 'expense:list', 'expense:search', 'expense:create', 'expense:edit', 'expense:approve', 'expense:view-receipts', 'expense:upload-receipts', 'expense:export',
        'employees:view', 'employees:list', 'employees:view-profile', 'employees:leave-approve', 'employees:leave-create', 'employees:org-chart',
        'time-tracking:view', 'time-tracking:list', 'time-tracking:create', 'time-tracking:edit', 'time-tracking:approve', 'time-tracking:view-others', 'time-tracking:reports', 'time-tracking:export',
        'projects:view', 'projects:list', 'projects:view-details', 'projects:assignments', 'projects:export',
        'reports:view', 'reports:expense', 'reports:project', 'reports:export-pdf', 'reports:export-excel',
        'documents:view', 'documents:list', 'documents:upload', 'documents:download', 'documents:preview', 'documents:edit', 'documents:delete', 'documents:share', 'documents:organize', 'documents:search', 'documents:export',
        'export:data', 'bulk:operations', 'advanced:search'
      ]
    },
    Employee: {
      description: 'Basic user access with limited permissions',
      color: '#6B7280',
      permissions: [
        'dashboard:view', 'dashboard:stats', 'dashboard:recent',
        'expense:view', 'expense:list', 'expense:search', 'expense:create', 'expense:edit', 'expense:view-receipts', 'expense:upload-receipts', 'expense:export',
        'time-tracking:view', 'time-tracking:list', 'time-tracking:create', 'time-tracking:edit', 'time-tracking:delete',
        'projects:view', 'projects:list', 'projects:view-details',
        'documents:view', 'documents:list', 'documents:upload', 'documents:download', 'documents:preview', 'documents:edit', 'documents:share', 'documents:search',
        'export:data'
      ]
    },
    Viewer: {
      description: 'Read-only access to assigned areas',
      color: '#9CA3AF',
      permissions: [
        'dashboard:view', 'dashboard:stats',
        'expense:view', 'expense:list', 'expense:search',
        'employees:view', 'employees:list', 'employees:view-profile',
        'projects:view', 'projects:list', 'projects:view-details',
        'time-tracking:view', 'time-tracking:list',
        'reports:view', 'reports:export-pdf', 'reports:export-excel',
        'documents:view', 'documents:list', 'documents:preview', 'documents:search'
      ]
    },
    Auditor: {
      description: 'Audit and compliance review access',
      color: '#8B5CF6',
      permissions: [
        'dashboard:view', 'dashboard:stats',
        'expense:view', 'expense:list', 'expense:search', 'expense:view-receipts',
        'employees:view', 'employees:list', 'employees:view-profile',
        'projects:view', 'projects:list', 'projects:view-details',
        'time-tracking:view', 'time-tracking:list',
        'reports:view', 'reports:expense', 'reports:financial', 'reports:employee', 'reports:project', 'reports:aging', 'reports:export-pdf', 'reports:export-excel',
        'documents:view', 'documents:list', 'documents:preview', 'documents:search',
        'audit:logs'
      ]
    }
  };

  // Update company with comprehensive RBAC configuration
  const rbacConfig = {
    actions: {} as Record<string, string[]>,
    pages: {} as Record<string, string[]>,
    departments: ['Engineering', 'Finance', 'HR', 'Sales', 'Marketing', 'Operations'],
    teams: ['Frontend', 'Backend', 'DevOps', 'QA', 'Design', 'Product'],
    roles: rolePermissions
  };

  // Separate permissions into actions and pages
  Object.entries(rolePermissions).forEach(([roleId, config]) => {
    const actions: string[] = [];
    const pages: string[] = [];

    config.permissions.forEach(permission => {
      if (permission.includes(':') && (permission.includes('create') || permission.includes('edit') || permission.includes('delete') || permission.includes('approve') || permission.includes('upload') || permission.includes('export') || permission.includes('import') || permission.includes('bulk') || permission.includes('manage') || permission.includes('update') || permission.includes('send') || permission.includes('mark') || permission.includes('run') || permission.includes('schedule') || permission.includes('configure') || permission.includes('connect') || permission.includes('disconnect') || permission.includes('sync') || permission.includes('reconcile'))) {
        actions.push(permission);
      } else {
        pages.push(permission);
      }
    });

    rbacConfig.actions[roleId] = actions;
    rbacConfig.pages[roleId] = pages;
  });

  // Create RolePermission relationships in the database
  for (const [roleName, config] of Object.entries(rolePermissions)) {
    const role = await prisma.rBACRole.findFirst({
      where: { companyId, name: roleName }
    });

    if (role) {
      for (const permissionName of config.permissions) {
        const permission = await prisma.permission.findFirst({
          where: { companyId, name: permissionName }
        });

        if (permission) {
          // Create the relationship if it doesn't exist
          await prisma.rolePermission.upsert({
            where: {
              roleId_permissionId: {
                roleId: role.id,
                permissionId: permission.id
              }
            },
            update: {},
            create: {
              roleId: role.id,
              permissionId: permission.id
            }
          });
        }
      }
    }
  }

  // Update company with RBAC configuration (keep for backward compatibility)
  await prisma.company.update({
    where: { id: companyId },
    data: { rbac: rbacConfig }
  });

  console.log('✅ Role-permission relationships created successfully');
}

async function main() {
  console.log('🌱 Starting comprehensive database seeding...');

  // 1. Create all tenant companies
  const companies = await seedCompany(prisma);
  console.log(`📊 Seeding data for ${companies.length} companies: ${companies.map(c => c.name).join(', ')}`);

  // 1.4. Create company country configurations for each company
  for (const company of companies) {
    await seedCompanyCountry(prisma, company.id);
  }

  // 1.5. Create superadmin permissions (global)
  await seedSuperAdminPermissions(prisma);

  // 1.6. Create pricing cards (global)
  await seedPricingCards(prisma);

  // Seed data for each company
  for (const company of companies) {
    try {
      console.log(`\n🏢 Seeding data for: ${company.name} (${company.id})`);

      // 2. Create departments and teams
      await seedDepartments(prisma, company.id);
      await seedTeams(prisma, company.id);

      // 3. Create categories
      await seedCategories(prisma, company.id);

      // 4. Create integrations
      await seedIntegrations(prisma, company.id);

      // 5. Create RBAC roles and permissions (must be before users)
      await seedRBACRoles(prisma, company.id);
      await seedPermissions(prisma, company.id);

      // 6. Create users (depends on RBAC roles)
      await seedUsers(prisma, company.id);
      await seedUserRole(prisma, company.id);
      await seedRolePermission(prisma, company.id);
      await seedUserConsent(prisma, company.id);
      await seedRolesAndPermissions(prisma, company.id);

      // 7. Create clients
      await seedClients(prisma, company.id);

      // 7.5. Create project templates
      await seedProjectTemplate(prisma, company.id);

      // 7.6. Create template milestones (depends on project templates)
      await seedTemplateMilestone(prisma, company.id);

      // 7.7. Create template phases (depends on project templates)
      await seedTemplatePhase(prisma, company.id);

      // 7.8. Create template roles (depends on project templates)
      await seedTemplateRole(prisma, company.id);

      // 7.9. Create template tasks (depends on templates, phases, and roles)
      await seedTemplateTask(prisma, company.id);

      // 7.10. Create template task dependencies (depends on template tasks)
      await seedTemplateTaskDependency(prisma, company.id);

      // 8. Create employees (depends on departments, teams, and users)
      await seedEmployees(prisma, company.id);

      // 8.5. Create employee timelines (depends on employees)
      await seedEmployeeTimeline(prisma, company.id);

      // 9. Create projects (depends on clients and employees)
      await seedProjects(prisma, company.id);

      // 10. Create project assignments (depends on projects and employees)
      await seedProjectAssignments(prisma, company.id);

      // 11. Create project tasks (depends on projects)
      await seedProjectTask(prisma, company.id);

      // 11.5. Create task dependencies (depends on project tasks)
      await seedTaskDependency(prisma, company.id);

      // 12. Create expenses (depends on employees, categories, projects)
      await seedExpenses(prisma, company.id);

      // 13. Create invoices (depends on clients)
      await seedInvoices(prisma, company.id);

      // 14. Create vendors (needed for bills)
      await seedVendors(prisma, company.id);

      // 15. Create bills (depends on vendors and categories)
      await seedBills(prisma, company.id);

      // 16. Create bill payments (depends on bills)
      await seedBillPayments(prisma, company.id);

      // 17. Create budgets (depends on categories)
      await seedBudgets(prisma, company.id);

      // 18. Create recurring expenses (depends on categories)
      await seedRecurringExpenses(prisma, company.id);

      // 19. Create leave requests (depends on employees)
      await seedLeaveRequests(prisma, company.id);

      // 20. Create time entries (depends on employees and projects)
      await seedTimeEntries(prisma, company.id);

      // 21. Create payroll entries (depends on employees)
      await seedPayroll(prisma, company.id);

      // 19. Create bank transactions
      await seedBankTransactions(prisma, company.id);

      // 20. Create bank rules
      await seedBankRules(prisma, company.id);

      // 21. Create files
      await seedFiles(prisma, company.id);

      // 22. Create rate cards
      await seedRateCards(prisma, company.id);

      // 23. Create time suggestions (depends on employees)
      await seedTimeSuggestions(prisma, company.id);

      // 24. Create anomaly alerts (depends on expenses)
      await seedAnomalyAlerts(prisma, company.id);

      // 25. Create permission audits
      await seedPermissionAudits(prisma, company.id);

      // 26. Create user sessions (depends on users)
      await seedUserSessions(prisma, company.id);

      // 27. Create bank accounts (depends on company)
      await seedBankAccounts(prisma, company.id);

      // 28. Create audit logs (depends on users and company)
      await seedAuditLogs(prisma, company.id);

      // 29. Create employee education records (depends on employees)
      await seedEmployeeEducation(prisma, company.id);

      // 30. Create employee professional experience records (depends on employees)
      await seedEmployeeProfessional(prisma, company.id);

      // 31. Create employee hobby records (depends on employees)
      await seedEmployeeHobbies(prisma, company.id);

      // 32. Create employee resumes (depends on employees)
      await seedEmployeeResumes(prisma, company.id);  

      // 33. Create project documents (depends on projects)
      await seedProjectDocuments(prisma, company.id);

      // 34. Create bill payments (depends on bills)
      await seedBillPayments(prisma, company.id);

      // 36. Create third party integrations (depends on company)
      await seedThirdPartyIntegrations(prisma, company.id);

      // 37. Create third party integration logs (depends on integrations)
      await seedThirdPartyIntegrationLogs(prisma, company.id);

      // 38. Create report configurations (depends on company)
      await seedReportConfigurations(prisma, company.id);

      // 39. Create scheduled reports (depends on report configs)
      await seedScheduledReports(prisma, company.id);

      // 40. Create notification templates (depends on company)
      await seedNotificationTemplates(prisma, company.id);

      // 41. Create notification preferences (depends on users)
      await seedNotificationPreferences(prisma, company.id);

      // 42. Create notifications (depends on users and templates)
      await seedNotifications(prisma, company.id);

      // 43. Create holiday calendars (depends on company)
      await seedHolidayCalendars(prisma, company.id);

      // 44. Create tax rules (depends on company)
      await seedTaxRules(prisma, company.id);

      // 45. Create work regulations (depends on company)
      await seedWorkRegulations(prisma, company.id);

      // 46. Create integration mappings (depends on integrations)
      await seedIntegrationMappings(prisma, company.id);

      // 47. Create integration sync logs (depends on integrations)
      await seedIntegrationSyncLogs(prisma, company.id);

      // 48. Create webhook logs (depends on webhooks)
      await seedWebhookLogs(prisma, company.id);

      // 43. Create AI categorization feedbacks (depends on users and expenses)
      await seedAICategorizationFeedback(prisma, company.id);

      // 44. Create AI categorization logs (depends on users and expenses)
      await seedAICategorizationLog(prisma, company.id);

      // 45. Create employee benefits (depends on employees)
      await seedEmployeeBenefits(prisma, company.id);

      // 46. Create benefit plans (company-wide)
      await seedBenefitPlans(prisma, company.id);

      // 47. Create predictive models (depends on company)
      await seedPredictiveModels(prisma, company.id);

      // 48. Create custom dashboards (depends on company)
      await seedCustomDashboards(prisma, company.id);

      // 49. Create compliance rules (depends on company)
      await seedComplianceRules(prisma, company.id);

      await seedWorkflowRule(prisma, company.id);

      // 50. Seed roles and permissions configuration
      await seedRolesAndPermissions(prisma, company.id);

      console.log(`✅ Completed seeding for: ${company.name}`);
    } catch (error) {
      console.error(`❌ Error seeding company ${company.name}:`, error);
      // Continue with next company instead of stopping
    }
  }

  // 46. Create company relationships (global - between companies)
  await seedCompanyRelationships(prisma);

  // 47. Create shared resources (depends on company relationships)
  await seedSharedResources(prisma);

  // 48. Create inter-company transactions (depends on company relationships)
  await seedInterCompanyTransactions(prisma);

  // 49. Create company hierarchies (global - company organizational structure)
  await seedCompanyHierarchies(prisma);

  // 50. Create subscriptions (depends on companies and pricing cards)
  await seedSubscriptions(prisma);

  // Global seeds (not company-specific)
  console.log('\n🌍 Seeding global data...');

  // 50.5. Create AI predictions (global AI data)
  await seedPredictions(prisma);

  // 51. Create user segments (global BI data)
  await seedUserSegments(prisma);

  // 52. Create revenue opportunities (global BI data)
  await seedRevenueOpportunities(prisma);

  // 53. Create threat indicators (global security data)
  await seedThreatIndicators(prisma);

  // 54. Create security events (global security data)
  await seedSecurityEvents(prisma);

  // 55. Create security profiles (global security data)
  await seedSecurityProfiles(prisma);

  // 56. Create churn predictions (global AI data)
  await seedChurnPredictions(prisma);

  // 57. Create user risk profiles (global AI data)
  await seedUserRiskProfiles(prisma);

  // 58. Create remediation rules (global automation)
  await seedRemediationRules(prisma, companyId);

  // 58.5. Create remediation actions (global automation)
  await seedRemediationAction(prisma);

  // 59. Create market data (global BI data)
  await seedMarketData(prisma);

  // 60. Create BI metrics (global analytics)
  await seedBIMetrics(prisma);

  // 61. Create competitor analysis (global BI data)
  await seedCompetitorAnalysis(prisma);

  // 62. Create country configurations (global)
  await seedCountryConfig(prisma);

  // 63. Create currency exchanges (global)
  await seedCurrencyExchanges(prisma);

  // 64. Create webhooks (global)
  await seedWebhooks(prisma);

  // 65. Create webhook logs (depends on webhooks)
  await seedWebhookLogs(prisma);

  // 66. Create compliance violations (global)
  await seedComplianceViolations(prisma);

  console.log('🎉 Comprehensive database seeding completed successfully!');
  // console.log('\n📊 Database Summary:');

  // Get employee IDs for related tables
  const _allEmployees = await prisma.employee.findMany({ where: { companyId: companies[0].id } });

  // console.log(`   Company: 1`);
  // console.log(`   Departments: ${await prisma.department.count({ where: { companyId: company.id } })}`);
  // console.log(`   Teams: ${await prisma.team.count({ where: { companyId: company.id } })}`);
  // console.log(`   RBAC Roles: ${await prisma.rBACRole.count({ where: { companyId: company.id } })}`);
  // console.log(`   Permissions: ${await prisma.permission.count({ where: { companyId: company.id } })}`);
  // console.log(`   User Roles: ${await prisma.userRole.count({ where: { user: { companyId: company.id } } })}`);
  // console.log(`   Role Permissions: ${await prisma.rolePermission.count({ where: { role: { companyId: company.id } } })}`);
  // console.log(`   Categories: ${await prisma.category.count({ where: { companyId: company.id } })}`);
  // console.log(`   Users: ${await prisma.user.count({ where: { companyId: company.id } })}`);
  // console.log(`   Employees: ${await prisma.employee.count({ where: { companyId: company.id } })}`);
  // console.log(`   Employee Education: ${await prisma.employeeEducation.count({ where: { companyId: company.id } })}`);
  // console.log(`   Employee Professional: ${await prisma.employeeProfessional.count({ where: { companyId: company.id } })}`);
  // console.log(`   Employee Hobbies: ${await prisma.employeeHobby.count({ where: { companyId: company.id } })}`);
  // console.log(`   Employee Resumes: ${await prisma.employeeResume.count({ where: { companyId: company.id } })}`);
  // console.log(`   Clients: ${await prisma.client.count({ where: { companyId: company.id } })}`);
  // console.log(`   Projects: ${await prisma.project.count({ where: { companyId: company.id } })}`);
  // console.log(`   Project Assignments: ${await prisma.projectAssignment.count({ where: { project: { companyId: company.id } } })}`);
  // console.log(`   Project Documents: ${await prisma.projectDocument.count({ where: { companyId: company.id } })}`);
  // console.log(`   Expenses: ${await prisma.expense.count({ where: { companyId: company.id } })}`);
  // console.log(`   Invoices: ${await prisma.invoice.count({ where: { companyId: company.id } })}`);
  // console.log(`   Bill Payments: ${await prisma.billPayment.count({ where: { companyId: company.id } })}`);
  // console.log(`   Recurring Expenses: ${await prisma.recurringExpense.count({ where: { companyId: company.id } })}`);
  // console.log(`   Leave Requests: ${await prisma.leaveRequest.count({ where: { employeeId: { in: _allEmployees.map(e => e.id) } } })}`);
  // console.log(`   Time Entries: ${await prisma.timeEntry.count({ where: { companyId: company.id } })}`);
  // console.log(`   Payroll: ${await prisma.payroll.count({ where: { employeeId: { in: _allEmployees.map(e => e.id) } } })}`);
  // console.log(`   Integrations: ${await prisma.integration.count({ where: { companyId: company.id } })}`);
  // console.log(`   Bank Transactions: ${await prisma.bankTransaction.count({ where: { companyId: company.id } })}`);
  // console.log(`   Bank Rules: ${await prisma.bankRule.count({ where: { companyId: company.id } })}`);
  // console.log(`   Files: ${await prisma.file.count({ where: { companyId: company.id } })}`);
  // console.log(`   Rate Cards: ${await prisma.rateCard.count({ where: { companyId: company.id } })}`);
  // console.log(`   Time Suggestions: ${await prisma.timeSuggestion.count({ where: { companyId: company.id } })}`);
  // console.log(`   Anomaly Alerts: ${await prisma.anomalyAlert.count({ where: { companyId: company.id } })}`);
  // console.log(`   Permission Audits: ${await prisma.permissionAudit.count({ where: { companyId: company.id } })}`);
}

main()
  .catch((_e) => {
    // console.error('❌ Seeding failed:', _e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
