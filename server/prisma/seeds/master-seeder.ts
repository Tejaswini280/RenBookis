import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

// Load environment variables
config({ path: '../../.env' });
config({ path: '../.env' });
config();
import { seedCompany } from './company.seed.ts';
import { seedDepartments } from './departments.seed.ts';
import { seedTeams } from './teams.seed.ts';
import { seedRBACRoles } from './rbac-roles.seed.ts';
import { seedPermissions } from './permissions.seed.ts';
import { seedUsers } from './users.seed.ts';
import { seedCategories } from './categories.seed.ts';
import { seedClients } from './clients.seed.ts';
import { seedEmployees } from './employees.seed.ts';
// Additional employee data seeds available but not included in main seeding
// import { seedEmployeeEducation } from './employee-education.seed.ts';
// import { seedEmployeeProfessional } from './employee-professional.seed.ts';
// import { seedEmployeeHobbies } from './employee-hobbies.seed.ts';
// import { seedEmployeeResumes } from './employee-resumes.seed.ts';
import { seedProjects } from './projects.seed.ts';
import { seedProjectAssignments } from './project-assignments.seed.ts';
// import { seedProjectDocuments } from './project-documents.seed.ts'; // Optional
import { seedBudgets } from './budgets.seed.ts';
import { seedExpenses } from './expenses.seed.ts';
import { seedInvoices } from './invoices.seed.ts';
import { seedVendors } from './vendors.seed';
// import { seedBillPayments } from './bill-payments.seed.ts'; // Available but not included in main seeding
import { seedTimeEntries } from './time-entries.seed.ts';
import { seedLeaveRequests } from './leave-requests.seed.ts';
import { seedPayroll } from './payroll.seed.ts';
import { seedEmployeeTimeline } from './employee-timeline.seed.ts';
import { seedFiles } from './files.seed.ts';
import { seedIntegrations } from './integrations.seed.ts';
import { seedSuperAdminPermissions } from './superadmin-permissions.seed.ts';
import { seedUserRole } from './user-role.seed.ts';
import { seedRolePermission } from './role-permission.seed.ts';
import { seedUserSessions } from './user-sessions.seed.ts';
import { seedUserConsent } from './user-consents.seed.ts';
import { seedEmployeeEducation } from './employee-education.seed.ts';
import { seedEmployeeProfessional } from './employee-professional.seed.ts';
import { seedEmployeeHobbies } from './employee-hobbies.seed.ts';
import { seedEmployeeResumes } from './employee-resumes.seed.ts';
import { seedEmployeeBenefits } from './employee-benefits.seed.ts';
import { seedBenefitPlans } from './benefit-plans.seed.ts';
import { seedProjectDocuments } from './project-documents.seed.ts';
import { seedProjectTask } from './project-task.seed.ts';
import { seedTaskDependency } from './task-dependencies.seed.ts';
import { seedProjectTemplate } from './project-template.seed.ts';
import { seedTemplatePhase } from './template-phases.seed.ts';
import { seedTemplateMilestone } from './template-milestones.seed.ts';
import { seedTemplateTask } from './template-tasks.seed.ts';
import { seedTemplateTaskDependency } from './template-task-dependencies.seed.ts';
import { seedTemplateRole } from './template-roles.seed.ts';
import { seedWorkflowRule } from './workflow-rule.seed.ts';
import { seedRecurringExpenses } from './recurring-expenses.seed.ts';
import { seedBills } from './bills.seed.ts';
import { seedBillPayments } from './bill-payments.seed.ts';
import { seedBankAccounts } from './bank-accounts.seed.ts';
import { seedBankTransactions } from './bank-transactions.seed.ts';
import { seedBankRules } from './bank-rules.seed.ts';
import { seedTimeSuggestions } from './time-suggestions.seed.ts';
import { seedRateCards } from './rate-cards.seed.ts';
import { seedAnomalyAlerts } from './anomaly-alerts.seed.ts';
import { seedReportConfigurations } from './report-configurations.seed.ts';
import { seedScheduledReports } from './scheduled-reports.seed.ts';
import { seedNotificationTemplates } from './notification-templates.seed.ts';
import { seedNotificationPreferences } from './notification-preferences.seed.ts';
import { seedNotifications } from './notifications.seed.ts';
import { seedThirdPartyIntegrations } from './third-party-integrations.seed.ts';
import { seedThirdPartyIntegrationLogs } from './third-party-integration-logs.seed.ts';
import { seedIntegrationMappings } from './integration-mappings.seed.ts';
import { seedIntegrationSyncLogs } from './integration-sync-logs.seed.ts';
import { seedWebhooks } from './webhooks.seed.ts';
import { seedWebhookLogs } from './webhook-logs.seed.ts';
import { seedAICategorizationFeedback } from './ai-categorization-feedbacks.seed.ts';
import { seedAICategorizationLog } from './ai-categorization-logs.seed.ts';
import { seedPredictiveModels } from './predictive-models.seed.ts';
import { seedPredictions } from './predictions.seed.ts';
import { seedAuditLogs } from './audit-logs.seed.ts';
import { seedPermissionAudits } from './permission-audits.seed.ts';
import { seedSecurityEvents } from './security-events.seed.ts';
import { seedSecurityProfiles } from './security-profiles.seed.ts';
import { seedThreatIndicators } from './threat-indicators.seed.ts';
import { seedChurnPredictions } from './churn-predictions.seed.ts';
import { seedUserRiskProfiles } from './user-risk-profiles.seed.ts';
import { seedUserSegments } from './user-segments.seed.ts';
import { seedRevenueOpportunities } from './revenue-opportunities.seed.ts';
import { seedMarketData } from './market-data.seed.ts';
import { seedBIMetrics } from './bi-metrics.seed.ts';
import { seedCompetitorAnalysis } from './competitor-analysis.seed.ts';
import { seedRemediationRules } from './remediation-rules.seed.ts';
import { seedRemediationAction } from './remediation-action.seed.ts';
import { seedCustomDashboards } from './custom-dashboards.seed.ts';
import { seedComplianceRules } from './compliance-rules.seed.ts';
import { seedComplianceViolations } from './compliance-violations.seed.ts';
import { seedCompanyRelationships } from './company-relationships.seed.ts';
import { seedSharedResources } from './shared-resources.seed.ts';
import { seedInterCompanyTransactions } from './inter-company-transactions.seed.ts';
import { seedCompanyHierarchies } from './company-hierarchies.seed.ts';
import { seedCountryConfig } from './country-config.seed.ts';
import { seedCompanyCountry } from './company-country.seed.ts';
import { seedCurrencyExchanges } from './currency-exchanges.seed.ts';
import { seedTaxRules } from './tax-rules.seed.ts';
import { seedHolidayCalendars } from './holiday-calendars.seed.ts';
import { seedWorkRegulations } from './work-regulations.seed.ts';
import { seedPricingCards } from './pricing-cards.seed.ts';
import { seedSubscriptions } from './subscriptions.seed.ts';

const prisma = new PrismaClient();

// Enhanced seeding with proper error handling and rollback
interface SeedResult {
  entity: string;
  status: 'success' | 'skipped' | 'error';
  message: string;
  duration: number;
}

interface SeedContext {
  prisma: PrismaClient;
  companyId: string;
  results: SeedResult[];
  startTime: Date;
}

class DatabaseSeeder {
  private prisma: PrismaClient;
  private results: SeedResult[] = [];
  private startTime: Date;

  constructor() {
    this.prisma = prisma;
    this.startTime = new Date();
  }

  async seedAll(): Promise<void> {
    console.log('🚀 Starting Enhanced Database Seeding');
    console.log('='.repeat(50));

    try {
      // 1. Seed Companies (Foundation)
      await this.seedCompanies();

      // Get all companies and seed each one
      const companies = await this.prisma.company.findMany();

      for (const company of companies) {
        console.log(`\n🏢 Processing company: ${company.name}`);
        await this.seedCompanyData(company.id);
      }

      this.printSummary();

    } catch (error) {
      console.error('❌ Seeding failed:', error);
      await this.rollback();
      throw error;
    } finally {
      await this.prisma.$disconnect();
    }
  }

  private async seedCompanies(): Promise<void> {
    const result = await this.executeSeed('Companies', async () => {
      await seedCompany(this.prisma);
    });
    this.results.push(result);
  }

  private async seedCompanyData(companyId: string): Promise<void> {
    // Execute seeding operations in dependency order - COMPREHENSIVE SEEDING
    const seedSteps = [
      // Core Infrastructure
      { name: 'Departments', fn: () => seedDepartments(this.prisma, companyId) },
      { name: 'Teams', fn: () => seedTeams(this.prisma, companyId) },
      { name: 'RBAC Roles', fn: () => seedRBACRoles(this.prisma, companyId) },
      { name: 'Permissions', fn: () => seedPermissions(this.prisma, companyId) },
      { name: 'Super Admin Permissions', fn: () => seedSuperAdminPermissions(this.prisma) },

      // Users & Authentication
      { name: 'Users', fn: () => seedUsers(this.prisma, companyId) },
      { name: 'User Roles', fn: () => seedUserRole(this.prisma, companyId) },
      { name: 'Role Permissions', fn: () => seedRolePermission(this.prisma, companyId) },
      { name: 'User Sessions', fn: () => seedUserSessions(this.prisma, companyId) },
      { name: 'User Consents', fn: () => seedUserConsent(this.prisma, companyId) },

      // Business Data
      { name: 'Categories', fn: () => seedCategories(this.prisma, companyId) },
      { name: 'Clients', fn: () => seedClients(this.prisma, companyId) },
      { name: 'Vendors', fn: () => seedVendors(this.prisma, companyId) },
      { name: 'Employees', fn: () => seedEmployees(this.prisma, companyId) },

      // Employee Details
      { name: 'Employee Education', fn: () => seedEmployeeEducation(this.prisma, companyId) },
      { name: 'Employee Professional', fn: () => seedEmployeeProfessional(this.prisma, companyId) },
      { name: 'Employee Hobbies', fn: () => seedEmployeeHobbies(this.prisma, companyId) },
      { name: 'Employee Resumes', fn: () => seedEmployeeResumes(this.prisma, companyId) },
      { name: 'Employee Benefits', fn: () => seedEmployeeBenefits(this.prisma, companyId) },
      { name: 'Benefit Plans', fn: () => seedBenefitPlans(this.prisma, companyId) },

      // Projects & Work
      { name: 'Projects', fn: () => seedProjects(this.prisma, companyId) },
      { name: 'Project Assignments', fn: () => seedProjectAssignments(this.prisma, companyId) },
      { name: 'Project Documents', fn: () => seedProjectDocuments(this.prisma, companyId) },
      { name: 'Project Tasks', fn: () => seedProjectTask(this.prisma, companyId) },
      { name: 'Task Dependencies', fn: () => seedTaskDependency(this.prisma, companyId) },
      { name: 'Project Templates', fn: () => seedProjectTemplate(this.prisma, companyId) },
      { name: 'Template Phases', fn: () => seedTemplatePhase(this.prisma, companyId) },
      { name: 'Template Milestones', fn: () => seedTemplateMilestone(this.prisma, companyId) },
      { name: 'Template Tasks', fn: () => seedTemplateTask(this.prisma, companyId) },
      { name: 'Template Task Dependencies', fn: () => seedTemplateTaskDependency(this.prisma, companyId) },
      { name: 'Template Roles', fn: () => seedTemplateRole(this.prisma, companyId) },
      { name: 'Workflow Rules', fn: () => seedWorkflowRule(this.prisma, companyId) },

      // Financial Data
      { name: 'Budgets', fn: () => seedBudgets(this.prisma, companyId) },
      { name: 'Expenses', fn: () => seedExpenses(this.prisma, companyId) },
      { name: 'Recurring Expenses', fn: () => seedRecurringExpenses(this.prisma, companyId) },
      { name: 'Invoices', fn: () => seedInvoices(this.prisma, companyId) },
      { name: 'Bills', fn: () => seedBills(this.prisma, companyId) },
      { name: 'Bill Payments', fn: () => seedBillPayments(this.prisma, companyId) },

      // Bank & Transactions
      { name: 'Bank Accounts', fn: () => seedBankAccounts(this.prisma, companyId) },
      { name: 'Bank Transactions', fn: () => seedBankTransactions(this.prisma, companyId) },
      { name: 'Bank Rules', fn: () => seedBankRules(this.prisma, companyId) },

      // Time & HR
      { name: 'Time Entries', fn: () => seedTimeEntries(this.prisma, companyId) },
      { name: 'Time Suggestions', fn: () => seedTimeSuggestions(this.prisma, companyId) },
      { name: 'Leave Requests', fn: () => seedLeaveRequests(this.prisma, companyId) },
      { name: 'Payroll', fn: () => seedPayroll(this.prisma, companyId) },
      { name: 'Employee Timeline', fn: () => seedEmployeeTimeline(this.prisma, companyId) },
      { name: 'Rate Cards', fn: () => seedRateCards(this.prisma, companyId) },

      // Analytics & Reporting
      { name: 'Anomaly Alerts', fn: () => seedAnomalyAlerts(this.prisma, companyId) },
      { name: 'Report Configurations', fn: () => seedReportConfigurations(this.prisma, companyId) },
      { name: 'Scheduled Reports', fn: () => seedScheduledReports(this.prisma, companyId) },

      // Notifications
      { name: 'Notification Templates', fn: () => seedNotificationTemplates(this.prisma, companyId) },
      { name: 'Notification Preferences', fn: () => seedNotificationPreferences(this.prisma, companyId) },
      { name: 'Notifications', fn: () => seedNotifications(this.prisma, companyId) },

      // Integrations
      { name: 'Integrations', fn: () => seedIntegrations(this.prisma, companyId) },
      { name: 'Third Party Integrations', fn: () => seedThirdPartyIntegrations(this.prisma, companyId) },
      { name: 'Third Party Integration Logs', fn: () => seedThirdPartyIntegrationLogs(this.prisma, companyId) },
      { name: 'Integration Mappings', fn: () => seedIntegrationMappings(this.prisma, companyId) },
      { name: 'Integration Sync Logs', fn: () => seedIntegrationSyncLogs(this.prisma, companyId) },
      { name: 'Webhooks', fn: () => seedWebhooks(this.prisma, companyId) },
      { name: 'Webhook Logs', fn: () => seedWebhookLogs(this.prisma, companyId) },

      // AI & ML Features
      { name: 'AI Categorization Feedback', fn: () => seedAICategorizationFeedback(this.prisma, companyId) },
      { name: 'AI Categorization Logs', fn: () => seedAICategorizationLog(this.prisma, companyId) },
      { name: 'Predictive Models', fn: () => seedPredictiveModels(this.prisma, companyId) },
      { name: 'Predictions', fn: () => seedPredictions(this.prisma, companyId) },

      // Security & Audit
      { name: 'Audit Logs', fn: () => seedAuditLogs(this.prisma, companyId) },
      { name: 'Permission Audits', fn: () => seedPermissionAudits(this.prisma, companyId) },
      { name: 'Security Events', fn: () => seedSecurityEvents(this.prisma, companyId) },
      { name: 'Security Profiles', fn: () => seedSecurityProfiles(this.prisma, companyId) },
      { name: 'Threat Indicators', fn: () => seedThreatIndicators(this.prisma) },

      // Business Intelligence
      { name: 'Churn Predictions', fn: () => seedChurnPredictions(this.prisma, companyId) },
      { name: 'User Risk Profiles', fn: () => seedUserRiskProfiles(this.prisma, companyId) },
      { name: 'User Segments', fn: () => seedUserSegments(this.prisma) },
      { name: 'Revenue Opportunities', fn: () => seedRevenueOpportunities(this.prisma) },
      { name: 'Market Data', fn: () => seedMarketData(this.prisma) },
      { name: 'BI Metrics', fn: () => seedBIMetrics(this.prisma) },
      { name: 'Competitor Analysis', fn: () => seedCompetitorAnalysis(this.prisma) },

      // Auto-Remediation
      { name: 'Remediation Rules', fn: () => seedRemediationRules(this.prisma, companyId) },
      { name: 'Remediation Actions', fn: () => seedRemediationAction(this.prisma) },

      // Advanced Features
      { name: 'Custom Dashboards', fn: () => seedCustomDashboards(this.prisma, companyId) },
      { name: 'Compliance Rules', fn: () => seedComplianceRules(this.prisma, companyId) },
      { name: 'Compliance Violations', fn: () => seedComplianceViolations(this.prisma, companyId) },

      // Multi-Company Features
      { name: 'Company Relationships', fn: () => seedCompanyRelationships(this.prisma, companyId) },
      { name: 'Shared Resources', fn: () => seedSharedResources(this.prisma, companyId) },
      { name: 'Inter Company Transactions', fn: () => seedInterCompanyTransactions(this.prisma, companyId) },
      { name: 'Company Hierarchies', fn: () => seedCompanyHierarchies(this.prisma, companyId) },

      // Globalization
      { name: 'Country Config', fn: () => seedCountryConfig(this.prisma) },
      { name: 'Company Countries', fn: () => seedCompanyCountry(this.prisma, companyId) },
      { name: 'Currency Exchanges', fn: () => seedCurrencyExchanges(this.prisma) },
      { name: 'Tax Rules', fn: () => seedTaxRules(this.prisma) },
      { name: 'Holiday Calendars', fn: () => seedHolidayCalendars(this.prisma) },
      { name: 'Work Regulations', fn: () => seedWorkRegulations(this.prisma) },

      // Pricing & Subscriptions
      { name: 'Pricing Cards', fn: () => seedPricingCards(this.prisma) },
      { name: 'Subscriptions', fn: () => seedSubscriptions(this.prisma, companyId) },

      // Supporting Data
      { name: 'Files', fn: () => seedFiles(this.prisma, companyId) }
    ];

    for (const step of seedSteps) {
      const result = await this.executeSeed(step.name, step.fn);
      this.results.push(result);
    }
  }

  private async executeSeed(entityName: string, seedFunction: () => Promise<any>): Promise<SeedResult> {
    const startTime = Date.now();

    try {
      console.log(`🌱 Seeding ${entityName}...`);
      await seedFunction();
      const duration = Date.now() - startTime;

      console.log(`✅ ${entityName} completed (${duration}ms)`);
      return {
        entity: entityName,
        status: 'success',
        message: 'Seeded successfully',
        duration
      };
    } catch (error: any) {
      const duration = Date.now() - startTime;
      console.error(`❌ ${entityName} failed:`, error.message);

      return {
        entity: entityName,
        status: 'error',
        message: error.message,
        duration
      };
    }
  }

  private async rollback(): Promise<void> {
    console.log('🔄 Rolling back failed seeding operations...');
    // In a production system, you might implement transaction rollback
    // For now, we rely on the idempotent nature of the seed functions
  }

  private printSummary(): void {
    const endTime = new Date();
    const totalDuration = endTime.getTime() - this.startTime.getTime();

    console.log(`\n${  '='.repeat(60)}`);
    console.log('📊 DATABASE SEEDING SUMMARY');
    console.log('='.repeat(60));

    console.log(`\n⏱️  Total Duration: ${(totalDuration / 1000).toFixed(2)}s`);

    const successCount = this.results.filter(r => r.status === 'success').length;
    const errorCount = this.results.filter(r => r.status === 'error').length;
    const skipCount = this.results.filter(r => r.status === 'skipped').length;

    console.log(`\n📈 Results:`);
    console.log(`   ✅ Successful: ${successCount}`);
    console.log(`   ❌ Failed: ${errorCount}`);
    console.log(`   ⏭️  Skipped: ${skipCount}`);

    if (errorCount > 0) {
      console.log(`\n❌ FAILED OPERATIONS:`);
      this.results.filter(r => r.status === 'error').forEach(result => {
        console.log(`   • ${result.entity}: ${result.message}`);
      });
    }

    console.log(`\n🏆 Successfully seeded ${successCount} entities`);
    console.log('='.repeat(60));
  }

  // Utility method to seed specific company
  async seedCompany(companyName: string): Promise<void> {
    try {
      const company = await this.prisma.company.findFirst({
        where: { name: companyName }
      });

      if (!company) {
        throw new Error(`Company '${companyName}' not found. Run full seeding first.`);
      }

      console.log(`🌱 Seeding data for company: ${companyName}`);
      await this.seedCompanyData(company.id);

    } catch (error) {
      console.error('❌ Company seeding failed:', error);
      throw error;
    }
  }

  // Utility method to get seeding status
  getSeedingStatus(): { results: SeedResult[]; summary: any } {
    const successCount = this.results.filter(r => r.status === 'success').length;
    const errorCount = this.results.filter(r => r.status === 'error').length;

    return {
      results: this.results,
      summary: {
        total: this.results.length,
        successful: successCount,
        failed: errorCount,
        successRate: this.results.length > 0 ? (successCount / this.results.length) * 100 : 0
      }
    };
  }
}

// Export for use in scripts
export const seeder = new DatabaseSeeder();

// Main execution function
async function main() {
  try {
    await seeder.seedAll();
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

// Run if called directly (ES module equivalent)
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
