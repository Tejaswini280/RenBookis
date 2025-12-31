const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function promoteTestUser() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'test@example.com' }
    });
    
    if (!user) {
      console.log('Test user not found');
      return;
    }
    
    await prisma.user.update({
      where: { id: user.id },
      data: { isSuperAdmin: true }
    });
    
    console.log('✅ Test user promoted to superadmin!');
    console.log('Email: test@example.com');
    console.log('Password: [REDACTED - Check environment variables or database]');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

promoteTestUser();
