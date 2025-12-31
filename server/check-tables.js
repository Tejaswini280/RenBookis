import { PrismaClient } from '@prisma/client';

async function checkTables() {
  const prisma = new PrismaClient();

  try {
    console.log('🔍 Checking database tables and row counts...\n');

    // List of all models from schema
    const models = [
      'Company',
      'User',
      'UserSession',
      'Expense',
      'RecurringExpense',
      'Category',
      'Client',
      'Invoice',
      'InvoiceItem',
      'Vendor',
      'Bill',
      'BillPayment',
      'Employee',
      'EmployeeResume',
      'ProjectDocument',
      'LeaveRequest',
      'Payroll',
      'EmployeeEducation',
      'EmployeeProfessional',
      'EmployeeHobby',
      'Integration',
      'BankAccount',
      'BankTransaction',
      'BankRule',
      'File',
      'Project',
      'ProjectAssignment',
      'TimeEntry',
      'AnomalyAlert',
      'RateCard',
      'TimeSuggestion',
      'PermissionAudit',
      'AuditLog',
      'RBACRole',
      'Permission',
      'SuperAdminPermission',
      'Department',
      'Team',
      'UserRole',
      'RolePermission',
      'ReportConfiguration',
      'ScheduledReport',
      'Notification',
      'NotificationTemplate',
      'NotificationPreference',
      'PricingCard',
      'Subscription'
    ];

    const results = [];

    for (const model of models) {
      try {
        const count = await prisma[model.toLowerCase()].count();
        results.push({ model, count });
      } catch (error) {
        results.push({ model, count: 'ERROR', error: error.message });
      }
    }

    // Display results in a nice format
    console.log('📊 Database Tables Status:');
    console.log('=' .repeat(50));

    let totalRows = 0;
    results.forEach(({ model, count, error }) => {
      if (error) {
        console.log(`❌ ${model.padEnd(25)}: ${count} (${error})`);
      } else {
        console.log(`✅ ${model.padEnd(25)}: ${String(count).padStart(4)} rows`);
        if (typeof count === 'number') totalRows += count;
      }
    });

    console.log('=' .repeat(50));
    console.log(`📈 Total rows across all tables: ${totalRows.toLocaleString()}`);

    // Summary by company
    console.log('\n🏢 Company Breakdown:');
    const companies = await prisma.company.findMany();
    for (const company of companies) {
      const users = await prisma.user.count({ where: { companyId: company.id } });
      const employees = await prisma.employee.count({ where: { companyId: company.id } });
      const expenses = await prisma.expense.count({ where: { companyId: company.id } });
      const projects = await prisma.project.count({ where: { companyId: company.id } });

      console.log(`  ${company.name}: ${users} users, ${employees} employees, ${expenses} expenses, ${projects} projects`);
    }

  } catch (error) {
    console.error('❌ Error checking tables:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkTables();
