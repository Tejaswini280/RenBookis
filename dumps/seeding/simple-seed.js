import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function simpleSeed() {
  try {
    console.log('🌱 Simple seeding test...');
    
    // Create a basic company
    const company = await prisma.company.create({
      data: {
        name: 'Test Company',
        taxId: 'TEST123',
        address: '123 Test St',
        industry: 'Technology',
        currency: 'USD',
        fiscalYearStart: 'January',
        timezone: 'America/Los_Angeles',
        requireApproval: true,
        autoApproveUnder: false,
        requireReceipts: true
      }
    });
    
    console.log('✅ Company created:', company.name);
    console.log('📊 Total companies:', await prisma.company.count());
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

simpleSeed();
