import { seedCompany } from './prisma/seeds/company.seed.ts';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testSeed() {
  try {
    console.log('🌱 Testing company seeding...');
    const companies = await seedCompany(prisma);
    console.log('✅ Companies seeded:', companies.length);
    console.log('Companies:', companies.map(c => c.name));
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testSeed();
