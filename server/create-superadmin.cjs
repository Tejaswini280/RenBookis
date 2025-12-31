const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

async function createSuperAdmin() {
  const prisma = new PrismaClient();

  try {
    console.log('👑 Creating SuperAdmin user...');

    // Hash the password
    const hashedPassword = await bcrypt.hash('superadmin123', 12);

    // Get the first company
    const company = await prisma.company.findFirst();
    if (!company) {
      console.log('❌ No company found. Creating a default company...');
      const newCompany = await prisma.company.create({
        data: { name: 'RenBooks' }
      });
      console.log('✅ Created company:', newCompany.id);
      return await createSuperAdmin(); // Retry with the new company
    }

    // Create superadmin user
    const superAdmin = await prisma.user.upsert({
      where: { email: 'superadmin@renbooks.com' },
      update: {
        password: hashedPassword,
        name: 'System SuperAdmin',
        isSuperAdmin: true
      },
      create: {
        email: 'superadmin@renbooks.com',
        name: 'System SuperAdmin',
        password: hashedPassword,
        companyId: company.id,
        isSuperAdmin: true
      }
    });

    console.log('✅ SuperAdmin user created successfully!');
    console.log('Email: superadmin@renbooks.com');
    console.log('Password: superadmin123');
    console.log('User ID:', superAdmin.id);
    console.log('Is SuperAdmin:', superAdmin.isSuperAdmin);

  } catch (error) {
    console.error('❌ Error creating SuperAdmin:', error.message);
    console.error('Full error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createSuperAdmin();
