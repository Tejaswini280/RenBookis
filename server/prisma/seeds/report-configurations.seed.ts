import { PrismaClient } from '@prisma/client';

export async function seedReportConfigurations(prisma: PrismaClient, companyId: string) {
  console.log('📊 Seeding report configurations...');

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    console.log('⚠️ Company not found, skipping report configurations seeding');
    return;
  }

  const isTesseractAI = company.name === 'Tesseract AI';
  const numReports = isTesseractAI ? 8 : 4; // More reports for test company

  const reportConfigs = [
    {
      name: 'Monthly Expense Summary',
      description: 'Comprehensive monthly expense analysis by category and department',
      config: {
        dateRange: 'monthly',
        filters: { status: ['Approved', 'Pending'], category: 'all' },
        metrics: ['totalAmount', 'count', 'averageAmount', 'categoryBreakdown'],
        groupBy: ['department', 'category'],
        sortBy: 'totalAmount',
        format: 'detailed'
      }
    },
    {
      name: 'Employee Productivity Report',
      description: 'Time tracking and productivity metrics by employee',
      config: {
        dateRange: 'quarterly',
        filters: { department: 'all', billable: true },
        metrics: ['totalHours', 'billableHours', 'productivityScore', 'overtimeHours'],
        groupBy: ['employee', 'project'],
        sortBy: 'totalHours',
        format: 'dashboard'
      }
    },
    {
      name: 'Project Profitability Analysis',
      description: 'Revenue vs expenses analysis for all projects',
      config: {
        dateRange: 'yearly',
        filters: { status: ['Active', 'Completed'] },
        metrics: ['revenue', 'expenses', 'profitMargin', 'roi'],
        groupBy: ['project', 'client'],
        sortBy: 'profitMargin',
        format: 'executive'
      }
    },
    {
      name: 'Vendor Payment Analysis',
      description: 'Vendor payment patterns and outstanding balances',
      config: {
        dateRange: 'monthly',
        filters: { paymentStatus: 'all' },
        metrics: ['totalPaid', 'totalOutstanding', 'averagePaymentTime', 'topVendors'],
        groupBy: ['vendor', 'category'],
        sortBy: 'totalPaid',
        format: 'financial'
      }
    },
    {
      name: 'Budget vs Actual Spending',
      description: 'Budget compliance and variance analysis',
      config: {
        dateRange: 'quarterly',
        filters: { budgetCategory: 'all' },
        metrics: ['budgetAmount', 'actualAmount', 'variance', 'variancePercent'],
        groupBy: ['department', 'category'],
        sortBy: 'variancePercent',
        format: 'variance'
      }
    },
    {
      name: 'Cash Flow Forecast',
      description: '30-day cash flow projection',
      config: {
        dateRange: 'custom',
        filters: { forecastDays: 30 },
        metrics: ['projectedIncome', 'projectedExpenses', 'netCashFlow'],
        groupBy: ['date'],
        sortBy: 'date',
        format: 'forecast'
      }
    },
    {
      name: 'Compliance Audit Report',
      description: 'Expense approval compliance and policy adherence',
      config: {
        dateRange: 'monthly',
        filters: { complianceStatus: 'all' },
        metrics: ['approvalRate', 'policyViolations', 'averageApprovalTime'],
        groupBy: ['department', 'policyType'],
        sortBy: 'policyViolations',
        format: 'compliance'
      }
    },
    {
      name: 'Client Revenue Analysis',
      description: 'Revenue breakdown by client and project',
      config: {
        dateRange: 'yearly',
        filters: { clientStatus: 'active' },
        metrics: ['totalRevenue', 'averageProjectValue', 'clientRetentionRate'],
        groupBy: ['client', 'industry'],
        sortBy: 'totalRevenue',
        format: 'client_analysis'
      }
    }
  ].slice(0, numReports);

  // Delete existing report configurations for this company first
  await prisma.reportConfiguration.deleteMany({ where: { companyId } });

  await prisma.reportConfiguration.createMany({
    data: reportConfigs.map(config => ({
      ...config,
      companyId
    }))
  });

  console.log(`✅ Report configurations: created ${reportConfigs.length} custom reports`);
}
