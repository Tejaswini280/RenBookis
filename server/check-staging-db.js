#!/usr/bin/env node

// Script to check if staging database has been seeded
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://renbooks_staging_user:9Fr%3AkkJI%238%2C6%26nP%3Cmc2.@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?schema=public&sslmode=require'
    }
  }
});

async function checkStagingDatabase() {
  try {
    console.log('🔍 Checking staging database seeding status...\n');

    // Check if database is accessible
    console.log('📊 Database Connection Test:');
    await prisma.$connect();
    console.log('✅ Database connection successful\n');

    // Check company data
    console.log('🏢 Company Data:');
    const companies = await prisma.company.findMany();
    if (companies.length > 0) {
      console.log(`✅ Found ${companies.length} company(ies):`);
      companies.forEach(company => {
        console.log(`   - ${company.name} (ID: ${company.id})`);
      });
    } else {
      console.log('❌ No companies found - database not seeded');
    }
    console.log('');

    // Check users
    console.log('👥 Users:');
    const users = await prisma.user.findMany();
    console.log(`📈 Found ${users.length} users`);
    if (users.length > 0) {
      users.forEach(user => {
        console.log(`   - ${user.name} (${user.email}) - ${user.role}`);
      });
    }
    console.log('');

    // Check categories
    console.log('📂 Categories:');
    const categories = await prisma.category.findMany();
    console.log(`📈 Found ${categories.length} categories`);
    if (categories.length > 0) {
      categories.forEach(category => {
        console.log(`   - ${category.name} (${category.type})`);
      });
    }
    console.log('');

    // Check clients
    console.log('🏢 Clients:');
    const clients = await prisma.client.findMany();
    console.log(`📈 Found ${clients.length} clients`);
    if (clients.length > 0) {
      clients.forEach(client => {
        console.log(`   - ${client.name} (${client.email})`);
      });
    }
    console.log('');

    // Check projects
    console.log('📋 Projects:');
    const projects = await prisma.project.findMany();
    console.log(`📈 Found ${projects.length} projects`);
    if (projects.length > 0) {
      projects.forEach(project => {
        console.log(`   - ${project.name} (${project.status})`);
      });
    }
    console.log('');

    // Check expenses
    console.log('💰 Expenses:');
    const expenses = await prisma.expense.findMany();
    console.log(`📈 Found ${expenses.length} expenses`);
    console.log('');

    // Check invoices
    console.log('🧾 Invoices:');
    const invoices = await prisma.invoice.findMany();
    console.log(`📈 Found ${invoices.length} invoices`);
    console.log('');

    // Check time entries
    console.log('⏰ Time Entries:');
    const timeEntries = await prisma.timeEntry.findMany();
    console.log(`📈 Found ${timeEntries.length} time entries`);
    console.log('');

    // Check employees
    console.log('👨‍💼 Employees:');
    const employees = await prisma.employee.findMany();
    console.log(`📈 Found ${employees.length} employees`);
    if (employees.length > 0) {
      employees.forEach(employee => {
        console.log(`   - ${employee.name} (${employee.email}) - ${employee.position}`);
      });
    }
    console.log('');

    // Summary
    console.log('📊 SEEDING STATUS SUMMARY:');
    console.log('========================');
    
    const summary = {
      companies: companies.length,
      users: users.length,
      categories: categories.length,
      clients: clients.length,
      projects: projects.length,
      expenses: expenses.length,
      invoices: invoices.length,
      timeEntries: timeEntries.length,
      employees: employees.length
    };

    console.log(`🏢 Companies: ${summary.companies}`);
    console.log(`👥 Users: ${summary.users}`);
    console.log(`📂 Categories: ${summary.categories}`);
    console.log(`🏢 Clients: ${summary.clients}`);
    console.log(`📋 Projects: ${summary.projects}`);
    console.log(`💰 Expenses: ${summary.expenses}`);
    console.log(`🧾 Invoices: ${summary.invoices}`);
    console.log(`⏰ Time Entries: ${summary.timeEntries}`);
    console.log(`👨‍💼 Employees: ${summary.employees}`);

    // Determine seeding status
    const expectedData = {
      companies: 1,
      users: 4,
      categories: 8,
      clients: 2,
      projects: 3,
      expenses: 20,
      invoices: 10,
      timeEntries: 50,
      employees: 4
    };

    console.log('\n🎯 EXPECTED DATA:');
    console.log('================');
    Object.entries(expectedData).forEach(([key, expected]) => {
      const actual = summary[key];
      const status = actual >= expected ? '✅' : '❌';
      console.log(`${status} ${key}: ${actual}/${expected}`);
    });

    // Overall status
    const isSeeded = Object.entries(expectedData).every(([key, expected]) => summary[key] >= expected);
    
    console.log('\n🎉 FINAL STATUS:');
    console.log('===============');
    if (isSeeded) {
      console.log('✅ DATABASE IS FULLY SEEDED!');
      console.log('   All expected data has been created successfully.');
    } else {
      console.log('⚠️  DATABASE IS PARTIALLY SEEDED');
      console.log('   Some data is missing or incomplete.');
    }

  } catch (error) {
    console.error('❌ Error checking staging database:', error);
    console.error('Error details:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkStagingDatabase();
