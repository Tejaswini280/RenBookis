import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function promoteUserToSuperAdmin() {
  try {
    // Find the user
    const user = await prisma.user.findUnique({
      where: { email: 'prashant.bhatt@renaissa.ai' },
      include: { role: true, company: true }
    });

    if (!user) {
      console.log('User not found');
      return;
    }

    console.log('Current user role:', user.role?.name);
    console.log('Company ID:', user.companyId);

    // Find or create Super Administrator role for this company
    let superAdminRole = await prisma.rBACRole.findFirst({
      where: {
        name: 'Super Administrator',
        companyId: user.companyId
      }
    });

    if (!superAdminRole) {
      console.log('Creating Super Administrator role...');
      superAdminRole = await prisma.rBACRole.create({
        data: {
          name: 'Super Administrator',
          description: 'Full system access with no restrictions',
          color: '#DC2626',
          companyId: user.companyId
        }
      });
      console.log('Super Administrator role created');
    } else {
      console.log('Super Administrator role already exists');
    }

    // Update user's role
    console.log('Updating user role...');
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { roleId: superAdminRole.id },
      include: { role: true }
    });

    console.log('✅ User promoted to Super Administrator!');
    console.log('New role:', updatedUser.role?.name);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

promoteUserToSuperAdmin();
