#!/usr/bin/env node

/**
 * Comprehensive Database Data Validation
 * Checks for data integrity, consistency, and logical errors
 */

import { PrismaClient } from '@prisma/client';

async function comprehensiveDataValidation() {
  const prisma = new PrismaClient();

  console.log('🔍 Comprehensive Database Data Validation');
  console.log('==========================================');

  try {
    const companies = await prisma.company.findMany();
    console.log(`Found ${companies.length} companies: ${companies.map(c => c.name).join(', ')}`);

    let totalIssues = 0;

    // 1. Check for orphaned records (records with invalid companyId)
    console.log('\n1️⃣ Checking for Orphaned Records');
    console.log('================================');

    const tablesWithCompanyId = [
      'user', 'expense', 'recurringExpense', 'category', 'client', 'invoice',
      'vendor', 'bill', 'billPayment', 'employee', 'employeeResume', 'projectDocument',
      'leaveRequest', 'payroll', 'employeeEducation', 'employeeProfessional', 'employeeHobby',
      'integration', 'bankAccount', 'bankTransaction', 'thirdPartyIntegration', 'bankRule',
      'file', 'project', 'timeEntry', 'anomalyAlert', 'rateCard', 'timeSuggestion',
      'permissionAudit', 'auditLog', 'rBACRole', 'permission', 'department', 'team',
      'reportConfiguration', 'scheduledReport', 'notification', 'notificationTemplate',
      'notificationPreference', 'subscription', 'companyRelationship', 'sharedResource',
      'interCompanyTransaction', 'aICategorizationFeedback', 'aICategorizationLog', 'userSession'
    ];

    for (const table of tablesWithCompanyId) {
      try {
        const records = await prisma[table].findMany({
          select: { id: true, companyId: true }
        });

        const orphanedRecords = records.filter(record =>
          !companies.some(company => company.id === record.companyId)
        );

        if (orphanedRecords.length > 0) {
          console.log(`❌ ${table}: ${orphanedRecords.length} orphaned records`);
          totalIssues += orphanedRecords.length;
        } else {
          console.log(`✅ ${table}: No orphaned records`);
        }
      } catch (error) {
        console.log(`⚠️  Could not check ${table}: ${error.message}`);
      }
    }

    // 2. Check for duplicate emails within companies
    console.log('\n2️⃣ Checking for Duplicate Emails');
    console.log('================================');

    for (const company of companies) {
      const users = await prisma.user.findMany({
        where: { companyId: company.id },
        select: { email: true }
      });

      const emailCounts = {};
      users.forEach(user => {
        emailCounts[user.email] = (emailCounts[user.email] || 0) + 1;
      });

      const duplicates = Object.entries(emailCounts)
        .filter(([email, count]) => count > 1)
        .map(([email, count]) => ({ email, count }));

      if (duplicates.length > 0) {
        console.log(`❌ ${company.name}: ${duplicates.length} duplicate emails found`);
        duplicates.forEach(dup => {
          console.log(`   - ${dup.email}: ${dup.count} occurrences`);
        });
        totalIssues += duplicates.length;
      } else {
        console.log(`✅ ${company.name}: No duplicate emails`);
      }
    }

    // 3. Check for employees without users (potential data inconsistency)
    console.log('\n3️⃣ Checking Employee-User Relationships');
    console.log('======================================');

    for (const company of companies) {
      const employees = await prisma.employee.findMany({
        where: { companyId: company.id },
        select: { id: true, email: true, user: true }
      });

      const employeesWithoutUsers = employees.filter(emp => !emp.user);
      const usersWithoutEmployees = await prisma.user.findMany({
        where: {
          companyId: company.id,
          employeeId: null
        },
        select: { email: true }
      });

      if (employeesWithoutUsers.length > 0) {
        console.log(`ℹ️  ${company.name}: ${employeesWithoutUsers.length} employees without user accounts`);
      }

      if (usersWithoutEmployees.length > 0) {
        console.log(`ℹ️  ${company.name}: ${usersWithoutEmployees.length} users without employee profiles`);
      }

      console.log(`✅ ${company.name}: Employee-user relationships checked`);
    }

    // 4. Check for expenses with invalid employee references
    console.log('\n4️⃣ Checking Expense-Employee Relationships');
    console.log('=========================================');

    for (const company of companies) {
      const expenses = await prisma.expense.findMany({
        where: { companyId: company.id },
        select: { id: true, employeeId: true }
      });

      const employeeIds = new Set(
        (await prisma.employee.findMany({
          where: { companyId: company.id },
          select: { id: true }
        })).map(emp => emp.id)
      );

      const invalidExpenses = expenses.filter(exp =>
        exp.employeeId && !employeeIds.has(exp.employeeId)
      );

      if (invalidExpenses.length > 0) {
        console.log(`❌ ${company.name}: ${invalidExpenses.length} expenses reference non-existent employees`);
        totalIssues += invalidExpenses.length;
      } else {
        console.log(`✅ ${company.name}: All expenses reference valid employees`);
      }
    }

    // 5. Check for negative amounts in financial tables
    console.log('\n5️⃣ Checking Financial Data Integrity');
    console.log('====================================');

    const financialTables = [
      { name: 'expense', field: 'amount' },
      { name: 'recurringExpense', field: 'amount' },
      { name: 'invoice', field: 'total' },
      { name: 'bill', field: 'total' },
      { name: 'billPayment', field: 'amount' },
      { name: 'timeEntry', field: 'hours' }
    ];

    for (const table of financialTables) {
      try {
        const records = await prisma[table.name].findMany({
          select: { id: true, [table.field]: true, companyId: true }
        });

        const negativeRecords = records.filter(record => record[table.field] < 0);

        if (negativeRecords.length > 0) {
          console.log(`❌ ${table.name}: ${negativeRecords.length} records with negative ${table.field}`);
          totalIssues += negativeRecords.length;
        } else {
          console.log(`✅ ${table.name}: No negative ${table.field} values`);
        }
      } catch (error) {
        console.log(`⚠️  Could not check ${table.name}: ${error.message}`);
      }
    }

    // 6. Check for future dates in inappropriate places
    console.log('\n6️⃣ Checking Date Validity');
    console.log('========================');

    const now = new Date();
    const tablesWithPastDates = [
      { name: 'expense', field: 'date' },
      { name: 'timeEntry', field: 'date' },
      { name: 'leaveRequest', field: 'startDate' },
      { name: 'payroll', field: 'payDate' }
    ];

    for (const table of tablesWithPastDates) {
      try {
        const records = await prisma[table.name].findMany({
          select: { id: true, [table.field]: true, companyId: true }
        });

        const futureRecords = records.filter(record =>
          record[table.field] && new Date(record[table.field]) > now
        );

        if (futureRecords.length > 0) {
          console.log(`⚠️  ${table.name}: ${futureRecords.length} records with future ${table.field} dates`);
          // Not necessarily an error, just a warning
        } else {
          console.log(`✅ ${table.name}: All ${table.field} dates are in the past`);
        }
      } catch (error) {
        console.log(`⚠️  Could not check ${table.name}: ${error.message}`);
      }
    }

    // 7. Check for email domain consistency
    console.log('\n7️⃣ Checking Email Domain Consistency');
    console.log('===================================');

    for (const company of companies) {
      const users = await prisma.user.findMany({
        where: { companyId: company.id },
        select: { email: true }
      });

      const expectedDomain = company.domain;
      const usersWithWrongDomain = users.filter(user => {
        const domain = user.email.split('@')[1];
        return domain !== expectedDomain;
      });

      if (usersWithWrongDomain.length > 0) {
        console.log(`❌ ${company.name}: ${usersWithWrongDomain.length} users with incorrect email domain (expected: @${expectedDomain})`);
        usersWithWrongDomain.slice(0, 5).forEach(user => {
          console.log(`   - ${user.email}`);
        });
        if (usersWithWrongDomain.length > 5) {
          console.log(`   ... and ${usersWithWrongDomain.length - 5} more`);
        }
        totalIssues += usersWithWrongDomain.length;
      } else {
        console.log(`✅ ${company.name}: All user emails use correct domain (@${expectedDomain})`);
      }
    }

    // 8. Check for data redundancy (duplicate expenses, etc.)
    console.log('\n8️⃣ Checking for Data Redundancy');
    console.log('===============================');

    for (const company of companies) {
      // Check for duplicate expense descriptions on same date
      const expenses = await prisma.expense.findMany({
        where: { companyId: company.id },
        select: { description: true, date: true, amount: true, employeeId: true }
      });

      const expenseSignatures = new Map();
      let duplicateExpenses = 0;

      expenses.forEach(expense => {
        const signature = `${expense.description}-${expense.date.toISOString().split('T')[0]}-${expense.amount}-${expense.employeeId}`;
        if (expenseSignatures.has(signature)) {
          duplicateExpenses++;
        } else {
          expenseSignatures.set(signature, true);
        }
      });

      if (duplicateExpenses > 0) {
        console.log(`⚠️  ${company.name}: ${duplicateExpenses} potentially duplicate expenses found`);
      } else {
        console.log(`✅ ${company.name}: No duplicate expenses detected`);
      }
    }

    // Summary
    console.log('\n🎉 Data Validation Complete!');
    console.log('============================');
    console.log(`Total issues found: ${totalIssues}`);

    if (totalIssues === 0) {
      console.log('✅ All data appears to be consistent and valid!');
    } else {
      console.log('❌ Data issues found that need attention.');
    }

  } catch (error) {
    console.error('❌ Data validation failed:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the validation
comprehensiveDataValidation().catch(console.error);
