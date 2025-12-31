const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

async function createTestUser() {
  const prisma = new PrismaClient();

  try {
    // Hash the password 'password123'
    const hashedPassword = await bcrypt.hash('password123', 12);
    console.log('Creating test user...');

    // Get the first company
    let company = await prisma.company.findFirst();
    if (!company) {
      console.log('No company found. Creating one...');
      company = await prisma.company.create({
        data: { name: 'Test Company' }
      });
    }

    // Create or update test user
    const user = await prisma.user.upsert({
      where: { email: 'test@example.com' },
      update: {
        password: hashedPassword,
        name: 'Test User'
      },
      create: {
        email: 'test@example.com',
        name: 'Test User',
        password: hashedPassword,
        companyId: company.id
      }
    });

    console.log('✅ Test user created/updated successfully!');
    console.log('Email: test@example.com');
    console.log('Password: [REDACTED - Check environment variables or database]');
    console.log('User ID:', user.id);
    console.log('Company ID:', company.id);

  } catch (error) {
    console.error('❌ Error creating test user:', error.message);
    console.error('Full error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();
