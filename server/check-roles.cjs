const { PrismaClient } = require('@prisma/client');

async function checkRoles() {
  const prisma = new PrismaClient();

  try {
    console.log('Checking user roles...');

    const usersWithRoles = await prisma.user.findMany({
      include: {
        userRoles: {
          include: {
            role: true
          }
        }
      },
      take: 5
    });

    console.log('Users with roles:');
    usersWithRoles.forEach(user => {
      console.log(`- ${user.name}: ${user.userRoles.map(ur => ur.role.name).join(', ')}`);
    });

    const rbacRoles = await prisma.rBACRole.findMany({
      take: 10
    });

    console.log('\nRBAC Roles:');
    rbacRoles.forEach(role => {
      console.log(`- ${role.name}`);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkRoles();
