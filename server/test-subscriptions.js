const { PrismaClient } = require('@prisma/client');
const { seedSubscriptions } = require('./prisma/seeds/subscriptions.seed.ts');

async function testSubscriptions() {
  const prisma = new PrismaClient();

  try {
    console.log('Testing subscriptions seeding...');
    await seedSubscriptions(prisma);
    console.log('Subscriptions seeding completed');

    const count = await prisma.subscription.count();
    console.log(`Subscriptions count: ${count}`);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testSubscriptions();
