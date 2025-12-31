import { PrismaClient } from '@prisma/client';

async function checkDatabase() {
  const prisma = new PrismaClient();
  
  try {
    const companies = await prisma.company.count();
    const users = await prisma.user.count();
    const permissions = await prisma.permission.count();
    const roles = await prisma.rBACRole.count();

    console.log('Database Status:');
    console.log('Companies:', companies);
    console.log('Users:', users);
    console.log('Permissions:', permissions);
    console.log('Roles:', roles);

    if (companies > 0) {
      const sampleCompany = await prisma.company.findFirst();
      console.log('Sample Company:', sampleCompany?.name);
    }

    if (users > 0) {
      const sampleUser = await prisma.user.findFirst();
      console.log('Sample User:', sampleUser?.name, sampleUser?.email);
    }

  } catch (error) {
    console.error('Database check failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabase();