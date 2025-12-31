import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkTableCounts() {
  console.log('🔍 Checking table counts...\n');

  const models = [
    // Core models
    'company',
    'user',
    'userSession',
    'userConsent',
    'expense',
    'recurringExpense',
    'category',
    'budget',
    'client',
    'invoice',
    'invoiceItem',
    'vendor',
    'bill',
    'billPayment',
    'employee',
    'employeeResume',
    'projectDocument',
    'leaveRequest',
    'payroll',
    'employeeEducation',
    'employeeProfessional',
    'employeeHobby',
    'bankTransaction',
    'thirdPartyIntegration',
    'thirdPartyIntegrationLog',
    'bankRule',
    'file',
    'project',
    'projectTemplate',
    'templatePhase',
    'templateMilestone',
    'templateTask',
    'templateTaskDependency',
    'templateRole',
    'projectTask',
    'taskDependency',
    'workflowRule',
    'projectAssignment',
    'timeEntry',
    'anomalyAlert',
    'rateCard',
    'timeSuggestion',
    'permissionAudit',
    'auditLog',
    'rBACRole',
    'permission',
    'superAdminPermission',
    'department',
    'team',
    'userRole',
    'rolePermission',
    'employeeBenefit',
    'benefitPlan',
    'reportConfiguration',
    'scheduledReport',
    'notification',
    'notificationTemplate',
    'notificationPreference',
    'pricingCard',
    'subscription',
    'companyRelationship',
    'sharedResource',
    'interCompanyTransaction',
    'companyHierarchy',
    'aICategorizationFeedback',
    'aICategorizationLog',
    'threatIndicator',
    'securityEvent',
    'securityProfile',
    'churnPrediction',
    'userRiskProfile',
    'remediationRule',
    'remediationAction',
    'userSegment',
    'marketData',
    'bIMetrics',
    'competitorAnalysis',
    'revenueOpportunity',
    'employeeTimeline',
    'countryConfig',
    'companyCountry',
    'currencyExchange',
    'taxRule',
    'holidayCalendar',
    'workRegulation',
    'integration',
    'webhook',
    'webhookLog',
    'integrationSyncLog',
    'predictiveModel',
    'prediction',
    'customDashboard',
    'complianceRule',
    'complianceViolation',
    'integrationMapping',
    'bankAccount'
  ];

  let totalTables = models.length;
  let populatedTables = 0;
  let emptyTables = 0;

  console.log(`📊 Checking ${totalTables} tables...\n`);

  for (const model of models) {
    try {
      const count = await prisma[model].count();
      const displayName = model.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
      if (count > 0) {
        console.log(`✅ ${displayName}: ${count} records`);
        populatedTables++;
      } else {
        console.log(`❌ ${displayName}: 0 records`);
        emptyTables++;
      }
    } catch (error) {
      const displayName = model.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
      console.log(`⚠️  ${displayName}: Error - ${error.message}`);
    }
  }

  console.log(`\n📈 SUMMARY:`);
  console.log(`   Total Tables: ${totalTables}`);
  console.log(`   Populated: ${populatedTables}`);
  console.log(`   Empty: ${emptyTables}`);
  console.log(`   Coverage: ${((populatedTables / totalTables) * 100).toFixed(1)}%`);

  await prisma.$disconnect();

  if (emptyTables > 0) {
    console.log(`\n⚠️  WARNING: ${emptyTables} tables are empty. Some seed files may be missing.`);
    process.exit(1);
  } else {
    console.log(`\n🎉 SUCCESS: All ${totalTables} tables are populated!`);
    process.exit(0);
  }
}

checkTableCounts().catch(console.error);
