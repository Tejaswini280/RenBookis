import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://renbooks_staging_user:%{vP41=DT{!Sd,T2{M|7@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?schema=public&sslmode=require'
    }
  }
});

async function createCompany() {
  try {
    console.log('Connecting to database...');
    
    // Check if company already exists
    const existingCompany = await prisma.company.findFirst();
    if (existingCompany) {
      console.log('Company already exists:', existingCompany.name);
      return existingCompany;
    }

    // Create a new company
    const company = await prisma.company.create({
      data: {
        name: 'Acme Corporation',
        taxId: '12-3456789',
        address: '123 Business St, San Francisco, CA 94105',
        industry: 'Technology',
        foundedYear: 2020,
        currency: 'USD',
        fiscalYearStart: 'January',
        timezone: 'America/Los_Angeles',
        requireApproval: true,
        autoApproveUnder: false,
        requireReceipts: true
      }
    });

    console.log('Company created successfully:', company.name);
    return company;
  } catch (error) {
    console.error('Error creating company:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

createCompany()
  .then(() => {
    console.log('Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });
