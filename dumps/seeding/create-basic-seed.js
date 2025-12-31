const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createBasicSeed() {
  try {
    console.log('🌱 Creating basic seed data...');

    // Create a company
    const company = await prisma.company.create({
      data: {
        name: 'Acme Corporation',
        domain: 'acme.com',
        settings: {
          currency: 'USD',
          timezone: 'America/New_York'
        }
      }
    });

    console.log('✅ Company created:', company.name);

    // Create some basic categories
    const categories = await Promise.all([
      prisma.expenseCategory.create({ data: { name: 'Office Supplies', type: 'Office Supplies', companyId: company.id } }),
      prisma.expenseCategory.create({ data: { name: 'Travel', type: 'Travel', companyId: company.id } }),
      prisma.expenseCategory.create({ data: { name: 'Meals', type: 'Meals', companyId: company.id } }),
      prisma.expenseCategory.create({ data: { name: 'Software', type: 'Software', companyId: company.id } })
    ]);

    console.log('✅ Categories created:', categories.length);

    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 10);

    // Create a test user
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        name: 'Test User',
        password: hashedPassword,
        companyId: company.id
      }
    });

    console.log('✅ User created:', user.email);

    console.log('🎉 Basic seed data created successfully!');
    console.log('📧 Test login: test@example.com / password123');

  } catch (error) {
    console.error('❌ Seed failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createBasicSeed();
