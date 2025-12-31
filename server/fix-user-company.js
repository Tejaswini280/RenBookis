import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixUserCompany() {
  try {
    console.log('🔧 Fixing user company associations...');
    
    const targetCompanyId = 'cmey2mkla000013kt0bejxfu6';
    const oldCompanyId = 'cmey6mpls000010j15aji0lhk';
    
    // Update all users to be associated with the correct company
    const result = await prisma.user.updateMany({
      where: { companyId: oldCompanyId },
      data: { companyId: targetCompanyId }
    });
    
    console.log(`✅ Updated ${result.count} users to company ${targetCompanyId}`);
    
    // Verify the update
    const users = await prisma.user.findMany({
      where: { companyId: targetCompanyId },
      include: { company: true }
    });
    
    console.log(`\nUsers now associated with company ${targetCompanyId}:`);
    users.forEach(user => {
      console.log(`- ${user.email} (${user.role}) - Company: ${user.company?.name}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixUserCompany();
