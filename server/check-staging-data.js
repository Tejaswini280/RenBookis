#!/usr/bin/env node

// Script to check current data in staging database
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://renbooks_staging_user:9Fr%3AkkJI%238%2C6%26nP%3Cmc2.@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?schema=public&sslmode=require'
    }
  }
});

async function checkStagingData() {
  try {
    console.log('🔍 Checking staging database data...');

    // Check each table
    const companyCount = await prisma.company.count();
    const userCount = await prisma.user.count();
    const employeeCount = await prisma.employee.count();
    const clientCount = await prisma.client.count();
    const projectCount = await prisma.project.count();
    const expenseCount = await prisma.expense.count();
    const invoiceCount = await prisma.invoice.count();
    const timeEntryCount = await prisma.timeEntry.count();
    const recurringExpenseCount = await prisma.recurringExpense.count();
    const billPaymentCount = await prisma.billPayment.count();
    const leaveRequestCount = await prisma.leaveRequest.count();
    const payrollCount = await prisma.payroll.count();
    const categoryCount = await prisma.category.count();
    const integrationCount = await prisma.integration.count();
    const projectAssignmentCount = await prisma.projectAssignment.count();

    console.log('\n📊 Staging Database Status:');
    console.log(`   Company: ${companyCount}`);
    console.log(`   Users: ${userCount}`);
    console.log(`   Employees: ${employeeCount}`);
    console.log(`   Clients: ${clientCount}`);
    console.log(`   Projects: ${projectCount}`);
    console.log(`   Expenses: ${expenseCount}`);
    console.log(`   Invoices: ${invoiceCount}`);
    console.log(`   Time Entries: ${timeEntryCount}`);
    console.log(`   Recurring Expenses: ${recurringExpenseCount}`);
    console.log(`   Bill Payments: ${billPaymentCount}`);
    console.log(`   Leave Requests: ${leaveRequestCount}`);
    console.log(`   Payroll: ${payrollCount}`);
    console.log(`   Categories: ${categoryCount}`);
    console.log(`   Integrations: ${integrationCount}`);
    console.log(`   Project Assignments: ${projectAssignmentCount}`);

    // Check if we have any data at all
    const totalRecords = companyCount + userCount + employeeCount + clientCount + projectCount + 
                        expenseCount + invoiceCount + timeEntryCount + recurringExpenseCount + 
                        billPaymentCount + leaveRequestCount + payrollCount + categoryCount + 
                        integrationCount + projectAssignmentCount;

    if (totalRecords === 0) {
      console.log('\n❌ No data found in staging database!');
      console.log('💡 Run the staging seeding script to populate the database.');
    } else if (totalRecords < 50) {
      console.log('\n⚠️  Limited data found in staging database.');
      console.log('💡 Consider running the comprehensive seeding script.');
    } else {
      console.log('\n✅ Staging database appears to have sufficient data.');
    }

    // Check for specific company
    const companies = await prisma.company.findMany();
    if (companies.length > 0) {
      console.log(`\n🏢 Companies found: ${companies.map(c => c.name).join(', ')}`);
    }

  } catch (error) {
    console.error('❌ Error checking staging data:', error.message);
    
    if (error.message.includes('Can\'t reach database server')) {
      console.log('\n💡 This error is expected when running locally.');
      console.log('   The staging database is only accessible from the staging environment.');
      console.log('   To seed the staging database, run the script in the staging environment.');
    }
  } finally {
    await prisma.$disconnect();
  }
}

checkStagingData();
