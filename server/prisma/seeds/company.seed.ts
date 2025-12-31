import { PrismaClient } from '@prisma/client';

const TENANT_COMPANIES = [
  {
    id: '1',
    name: 'RenBooks',
    domain: 'renbooks.ai',
    taxId: '12-3456789',
    address: '123 Business St, San Francisco, CA 94105',
    industry: 'Financial Technology',
    foundedYear: 2020,
    currency: 'USD',
    fiscalYearStart: 'January',
    timezone: 'America/Los_Angeles',
    requireApproval: true,
    autoApproveUnder: false,
    requireReceipts: true,
    // Add missing fields from schema
    autoApproveThreshold: 100.00, // Small amounts auto-approved
    security: {
      mfaRequired: false,
      sessionTimeout: 480, // 8 hours
      passwordPolicy: 'strong',
      ipWhitelist: [],
      auditLogging: true
    },
    rbac: null // Will be set during seeding
  },
  {
    id: '2',
    name: 'Renaissa AI Labs Pvt LTD.',
    domain: 'renaissa.ai',
    taxId: '98-7654321',
    address: '456 Innovation Dr, Bangalore, Karnataka 560001',
    industry: 'Artificial Intelligence',
    foundedYear: 2019,
    currency: 'INR',
    fiscalYearStart: 'April',
    timezone: 'Asia/Kolkata',
    requireApproval: true,
    autoApproveUnder: false,
    requireReceipts: true,
    // Add missing fields from schema
    autoApproveThreshold: 5000.00, // INR equivalent
    security: {
      mfaRequired: true,
      sessionTimeout: 240, // 4 hours
      passwordPolicy: 'strong',
      ipWhitelist: [],
      auditLogging: true
    },
    rbac: null
  },
  {
    id: '3',
    name: 'Tesseract AI',
    domain: 'tesseract.ai',
    taxId: 'GB123456789',
    address: '789 Tech Park, London, UK EC2A 4DP',
    industry: 'Machine Learning',
    foundedYear: 2021,
    currency: 'GBP',
    fiscalYearStart: 'April',
    timezone: 'Europe/London',
    requireApproval: true,
    autoApproveUnder: false,
    requireReceipts: true,
    // Add missing fields from schema
    autoApproveThreshold: 50.00, // GBP equivalent
    security: {
      mfaRequired: true,
      sessionTimeout: 360, // 6 hours
      passwordPolicy: 'strong',
      ipWhitelist: [],
      auditLogging: true
    },
    rbac: null
  },
  {
    id: '4',
    name: 'Bridgepoint',
    domain: 'bridgepoint.com',
    taxId: 'AU123456789',
    address: '321 Enterprise Blvd, Sydney, NSW 2000',
    industry: 'Consulting',
    foundedYear: 2018,
    currency: 'AUD',
    fiscalYearStart: 'July',
    timezone: 'Australia/Sydney',
    requireApproval: true,
    autoApproveUnder: false,
    requireReceipts: true,
    // Add missing fields from schema
    autoApproveThreshold: 75.00, // AUD equivalent
    security: {
      mfaRequired: false,
      sessionTimeout: 480, // 8 hours
      passwordPolicy: 'strong',
      ipWhitelist: [],
      auditLogging: true
    },
    rbac: null
  }
];

export async function seedCompany(prisma: PrismaClient, companyName?: string) {
  // console.log('🌱 Seeding companies...');

  let companies: any[] = [];

  if (companyName) {
    // Seed specific company
    const companyData = TENANT_COMPANIES.find(c => c.name === companyName);
    if (!companyData) {
      throw new Error(`Company ${companyName} not found in tenant configuration`);
    }

    let company = await prisma.company.findFirst({ where: { id: companyData.id } });
    if (!company) {
      company = await prisma.company.create({ data: companyData as any });
    }
    companies = [company as never];
  } else {
    // Seed all tenant companies
    for (const companyData of TENANT_COMPANIES) {
      let company = await prisma.company.findFirst({ where: { id: companyData.id } });
      if (!company) {
        company = await prisma.company.create({ data: companyData as any });
      }
      companies.push(company as never);
    }
  }

  // console.log(`✅ Companies seeded: ${companies.map(c => c.name).join(', ')}`);
  return companies;
}
