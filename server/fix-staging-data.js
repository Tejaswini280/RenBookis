#!/usr/bin/env node

// Script to check and fix staging database data associations
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://renbooks_staging_user:9Fr%3AkkJI%238%2C6%26nP%3Cmc2.@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?schema=public&sslmode=require'
    }
  }
});

async function fixStagingData() {
  try {
    console.log('🔍 Checking staging database data...');

    // 1. Check all companies
    const companies = await prisma.company.findMany();
    console.log('📊 Companies found:', companies.length);
    companies.forEach(company => {
      console.log(`  - ${company.name} (ID: ${company.id})`);
    });

    // 2. Check all users
    const users = await prisma.user.findMany();
    console.log('👥 Users found:', users.length);
    users.forEach(user => {
      console.log(`  - ${user.email} (Company: ${user.companyId})`);
    });

    // 3. Check expenses by company
    const expensesByCompany = await prisma.expense.groupBy({
      by: ['companyId'],
      _count: { id: true }
    });
    console.log('💰 Expenses by company:');
    expensesByCompany.forEach(group => {
      console.log(`  - Company ${group.companyId}: ${group._count.id} expenses`);
    });

    // 4. Check categories by company
    const categoriesByCompany = await prisma.category.groupBy({
      by: ['companyId'],
      _count: { id: true }
    });
    console.log('📂 Categories by company:');
    categoriesByCompany.forEach(group => {
      console.log(`  - Company ${group.companyId}: ${group._count.id} categories`);
    });

    // 5. If there are multiple companies, consolidate them
    if (companies.length > 1) {
      console.log('⚠️ Multiple companies found. Consolidating data...');
      
      // Get the first company as the target
      const targetCompany = companies[0];
      console.log(`🎯 Using company: ${targetCompany.name} (${targetCompany.id}) as target`);
      
      // Update all users to use the target company
      await prisma.user.updateMany({
        where: { companyId: { not: targetCompany.id } },
        data: { companyId: targetCompany.id }
      });
      
      // Update all expenses to use the target company
      await prisma.expense.updateMany({
        where: { companyId: { not: targetCompany.id } },
        data: { companyId: targetCompany.id }
      });
      
      // Update all categories to use the target company
      await prisma.category.updateMany({
        where: { companyId: { not: targetCompany.id } },
        data: { companyId: targetCompany.id }
      });
      
      // Update all employees to use the target company
      await prisma.employee.updateMany({
        where: { companyId: { not: targetCompany.id } },
        data: { companyId: targetCompany.id }
      });
      
      // Delete other companies
      const otherCompanyIds = companies.slice(1).map(c => c.id);
      await prisma.company.deleteMany({
        where: { id: { in: otherCompanyIds } }
      });
      
      console.log('✅ Data consolidation completed');
    }

    // 6. Final verification
    const finalCompanies = await prisma.company.findMany();
    const finalUsers = await prisma.user.findMany();
    const finalExpenses = await prisma.expense.findMany();
    const finalCategories = await prisma.category.findMany();
    
    console.log('📊 Final database state:');
    console.log(`  - Companies: ${finalCompanies.length}`);
    console.log(`  - Users: ${finalUsers.length}`);
    console.log(`  - Expenses: ${finalExpenses.length}`);
    console.log(`  - Categories: ${finalCategories.length}`);
    
    if (finalCompanies.length > 0) {
      const company = finalCompanies[0];
      console.log(`  - Target company: ${company.name} (${company.id})`);
      
      // Show sample data
      const sampleExpenses = await prisma.expense.findMany({
        where: { companyId: company.id },
        take: 3
      });
      console.log('  - Sample expenses:', sampleExpenses.map(e => ({ id: e.id, amount: e.amount, category: e.category })));
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

fixStagingData();
