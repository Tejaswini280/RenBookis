import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkUsers() {
  try {
    console.log('🔍 Checking users in database...');
    
    const allUsers = await prisma.user.findMany({
      include: {
        company: true
      }
    });
    
    console.log(`Total users: ${allUsers.length}`);
    
    allUsers.forEach(user => {
      console.log(`- ${user.email} (${user.role}) - Company: ${user.company?.name || 'No company'} (${user.companyId})`);
    });
    
    const targetCompanyId = 'cmey2mkla000013kt0bejxfu6';
    const companyUsers = await prisma.user.findMany({
      where: { companyId: targetCompanyId }
    });
    
    console.log(`\nUsers for company ${targetCompanyId}: ${companyUsers.length}`);
    companyUsers.forEach(user => {
      console.log(`- ${user.email} (${user.role})`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();
