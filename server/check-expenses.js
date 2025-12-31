import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkExpenses() {
  try {
    console.log('🔍 Checking expenses in database...');
    
    const targetCompanyId = 'cmey2mkla000013kt0bejxfu6';
    
    const allExpenses = await prisma.expense.findMany({
      include: {
        company: true
      }
    });
    
    console.log(`Total expenses: ${allExpenses.length}`);
    
    if (allExpenses.length > 0) {
      console.log('\nFirst 5 expenses:');
      allExpenses.slice(0, 5).forEach(expense => {
        console.log(`- ${expense.description} ($${expense.amount}) - Company: ${expense.company?.name || 'No company'} (${expense.companyId})`);
      });
    }
    
    const companyExpenses = await prisma.expense.findMany({
      where: { companyId: targetCompanyId }
    });
    
    console.log(`\nExpenses for company ${targetCompanyId}: ${companyExpenses.length}`);
    
    if (companyExpenses.length > 0) {
      console.log('\nFirst 5 company expenses:');
      companyExpenses.slice(0, 5).forEach(expense => {
        console.log(`- ${expense.description} ($${expense.amount}) - Status: ${expense.status}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkExpenses();
