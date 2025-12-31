const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createRBACRoles() {
  try {
    console.log('🔧 Creating RBAC roles...');

    const company = await prisma.company.findFirst();
    if (!company) {
      console.log('❌ No company found');
      return;
    }

    console.log('Company:', company.name, '(ID:', company.id + ')');

    // Check existing roles
    const existingRoles = await prisma.rBACRole.findMany({
      where: { companyId: company.id }
    });

    console.log('Existing roles:', existingRoles.map(r => r.name));

    // Create missing roles
    const rolesToCreate = [
      { name: 'SuperAdmin', description: 'System Super Administrator with full access' },
      { name: 'Admin', description: 'Company Administrator' },
      { name: 'Manager', description: 'Department Manager' },
      { name: 'Accountant', description: 'Finance and Accounting' },
      { name: 'Auditor', description: 'Audit and Compliance' },
      { name: 'Viewer', description: 'Read-only access' }
    ];

    for (const roleData of rolesToCreate) {
      const existing = existingRoles.find(r => r.name === roleData.name);
      if (!existing) {
        const newRole = await prisma.rBACRole.create({
          data: {
            name: roleData.name,
            description: roleData.description,
            companyId: company.id
          }
        });
        console.log('✅ Created role:', newRole.name, '(ID:', newRole.id + ')');
      } else {
        console.log('⚠️ Role already exists:', existing.name);
      }
    }

    // Update SuperAdmin user to have SuperAdmin role
    const superAdminRole = await prisma.rBACRole.findFirst({
      where: { name: 'SuperAdmin', companyId: company.id }
    });

    if (superAdminRole) {
      const updatedUser = await prisma.user.update({
        where: { email: 'superadmin@renbooks.com' },
        data: { roleId: superAdminRole.id },
        include: { role: true }
      });
      console.log('✅ Updated SuperAdmin user role:', updatedUser.role?.name);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

createRBACRoles();
