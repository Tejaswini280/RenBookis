#!/usr/bin/env node

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://renbooks_staging_user:%25%7BvP41%3DDT%7B%21Sd%2CT2%7BM%7C7@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?schema=public&sslmode=require'
    }
  }
});

async function checkDatabaseDirectly() {
  try {
    console.log('🔍 Directly checking staging database...\n');

    // Test connection
    console.log('1️⃣ Testing database connection...');
    await prisma.$connect();
    console.log('✅ Database connected successfully\n');

    // Check companies
    console.log('2️⃣ Checking companies...');
    const companies = await prisma.company.findMany();
    console.log(`   Found ${companies.length} companies:`);
    companies.forEach(company => {
      console.log(`   - ${company.name} (ID: ${company.id})`);
    });

    // Check users
    console.log('\n3️⃣ Checking users...');
    const users = await prisma.user.findMany({
      include: { company: true }
    });
    console.log(`   Found ${users.length} users:`);
    users.forEach(user => {
      console.log(`   - ${user.email} (${user.role}) - Company: ${user.company?.name} (${user.companyId})`);
    });

    // Check expenses
    console.log('\n4️⃣ Checking expenses...');
    const expenses = await prisma.expense.findMany({
      include: { company: true }
    });
    console.log(`   Found ${expenses.length} total expenses`);
    
    const targetCompanyId = 'cmey2mkla000013kt0bejxfu6';
    const companyExpenses = await prisma.expense.findMany({
      where: { companyId: targetCompanyId }
    });
    console.log(`   Found ${companyExpenses.length} expenses for company ${targetCompanyId}`);

    if (companyExpenses.length > 0) {
      console.log('   Sample expenses:');
      companyExpenses.slice(0, 3).forEach(expense => {
        console.log(`   - ${expense.description} ($${expense.amount}) - Status: ${expense.status}`);
      });
    }

    // Check categories
    console.log('\n5️⃣ Checking categories...');
    const categories = await prisma.category.findMany({
      where: { companyId: targetCompanyId }
    });
    console.log(`   Found ${categories.length} categories for company ${targetCompanyId}:`);
    categories.forEach(category => {
      console.log(`   - ${category.name} (${category.type})`);
    });

    // Check if there are any expenses without proper company association
    console.log('\n6️⃣ Checking for orphaned expenses...');
    const orphanedExpenses = await prisma.expense.findMany({
      where: {
        OR: [
          { companyId: null },
          { companyId: '' }
        ]
      }
    });
    console.log(`   Found ${orphanedExpenses.length} expenses without company ID`);

    // Check the specific user's company
    const adminUser = await prisma.user.findFirst({
      where: { email: 'admin@renbooks.com' },
      include: { company: true }
    });

    if (adminUser) {
      console.log(`\n7️⃣ Admin user details:`);
      console.log(`   - Email: ${adminUser.email}`);
      console.log(`   - Company ID: ${adminUser.companyId}`);
      console.log(`   - Company Name: ${adminUser.company?.name}`);
      
      // Check expenses for this specific company
      const userCompanyExpenses = await prisma.expense.findMany({
        where: { companyId: adminUser.companyId }
      });
      console.log(`   - Expenses for this company: ${userCompanyExpenses.length}`);
    }

  } catch (error) {
    console.error('❌ Database check failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabaseDirectly();
