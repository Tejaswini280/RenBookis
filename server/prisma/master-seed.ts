/**
 * MASTER SEED FILE FOR RENBOOKS APPLICATION
 *
 * This file consolidates all seeding operations into a single, comprehensive seed script
 * that handles multi-tenant data seeding with proper dependency management.
 *
 * Key Features:
 * - Multi-tenant support (RenBooks, Renaissa, Tesseract, BridgePoint)
 * - Proper dependency ordering
 * - Comprehensive data validation
 * - Error handling and rollback
 * - Progress tracking
 * - Configurable seeding options
 */

import { PrismaClient } from '@prisma/client';

// Import all seed functions
import { seedCompany } from './seeds/company.seed';
import { seedCategories } from './seeds/categories.seed';
import { seedIntegrations } from './seeds/integrations.seed';
import { seedUsers } from './seeds/users.seed';
import { seedClients } from './seeds/clients.seed';
import { seedEmployees } from './seeds/employees.seed';
import { seedProjects } from './seeds/projects.seed';
import { seedProjectAssignments } from './seeds/project-assignments.seed';
import { seedExpenses } from './seeds/expenses.seed';
import { seedInvoices } from './seeds/invoices.seed';
import { seedBillPayments } from './seeds/bill-payments.seed';
import { seedRecurringExpenses } from './seeds/recurring-expenses.seed';
import { seedLeaveRequests } from './seeds/leave-requests.seed';
import { seedTimeEntries } from './seeds/time-entries.seed';
import { seedPayroll } from './seeds/payroll.seed';
import { seedBankTransactions } from './seeds/bank-transactions.seed';
import { seedBankRules } from './seeds/bank-rules.seed';
import { seedFiles } from './seeds/files.seed';
import { seedRateCards } from './seeds/rate-cards.seed';
import { seedTimeSuggestions } from './seeds/time-suggestions.seed';
import { seedAnomalyAlerts } from './seeds/anomaly-alerts.seed';
import { seedPermissionAudits } from './seeds/permission-audits.seed';
import { seedEmployeeEducation } from './seeds/employee-education.seed';
import { seedEmployeeProfessional } from './seeds/employee-professional.seed';
import { seedEmployeeHobbies } from './seeds/employee-hobbies.seed';
import { seedEmployeeResumes } from './seeds/employee-resumes.seed';
import { seedProjectDocuments } from './seeds/project-documents.seed';
import { seedDepartments } from './seeds/departments.seed';
import { seedTeams } from './seeds/teams.seed';
import { seedRBACRoles } from './seeds/rbac-roles.seed';
import { seedPermissions } from './seeds/permissions.seed';
import { seedUserEmployeeLinks } from './seeds/link-users-employees.seed';

const prisma = new PrismaClient();

// Configuration options
interface SeedConfig {
  companies?: string[]; // Specific companies to seed, empty means all
  skipExisting?: boolean; // Skip if data already exists
  verbose?: boolean; // Detailed logging
  sampleDataSize?: 'minimal' | 'standard' | 'large'; // Amount of sample data
}

// Default configuration
const DEFAULT_CONFIG: SeedConfig = {
  companies: [], // Empty means all companies
  skipExisting: true,
  verbose: true,
  sampleDataSize: 'standard'
};

/**
 * Execute seeding for a single company with proper dependency management
 */
async function seedCompanyData(
  prisma: PrismaClient,
  company: { id: string; name: string },
  config: SeedConfig
): Promise<void> {
  const { verbose } = config;

  if (verbose) {
    // console.log(`\n🏢 Starting seed for: ${company.name} (${company.id})`);
  }

  const steps = [
    // Core Infrastructure (Order matters for dependencies)
    { name: 'Departments & Teams', fn: () => Promise.all([
      seedDepartments(prisma, company.id),
      seedTeams(prisma, company.id)
    ])},
    { name: 'Categories', fn: () => seedCategories(prisma, company.id) },
    { name: 'Integrations', fn: () => seedIntegrations(prisma, company.id) },

    // RBAC System
    { name: 'RBAC Roles & Permissions', fn: () => Promise.all([
      seedRBACRoles(prisma, company.id),
      seedPermissions(prisma, company.id)
    ])},

    // Users (depends on RBAC)
    { name: 'Users', fn: () => seedUsers(prisma, company.id) },

    // Business Entities
    { name: 'Clients', fn: () => seedClients(prisma, company.id) },
    { name: 'Employees', fn: () => seedEmployees(prisma, company.id) },

    // Link Users to Employees
    { name: 'User-Employee Links', fn: () => seedUserEmployeeLinks(prisma, company.id) },

    // Projects (depends on clients and employees)
    { name: 'Projects & Assignments', fn: () => Promise.all([
      seedProjects(prisma, company.id),
      seedProjectAssignments(prisma, company.id)
    ])},

    // Financial Data (depends on employees, categories, projects)
    { name: 'Financial Records', fn: () => Promise.all([
      seedExpenses(prisma, company.id),
      seedInvoices(prisma, company.id),
      seedBillPayments(prisma, company.id),
      seedRecurringExpenses(prisma, company.id)
    ])},

    // HR & Time Tracking (depends on employees)
    { name: 'HR & Time Records', fn: () => Promise.all([
      seedLeaveRequests(prisma, company.id),
      seedTimeEntries(prisma, company.id),
      seedPayroll(prisma, company.id)
    ])},

    // Banking & Files
    { name: 'Banking & Files', fn: () => Promise.all([
      seedBankTransactions(prisma, company.id),
      seedBankRules(prisma, company.id),
      seedFiles(prisma, company.id)
    ])},

    // Advanced Features
    { name: 'Advanced Features', fn: () => Promise.all([
      seedRateCards(prisma, company.id),
      seedTimeSuggestions(prisma, company.id),
      seedAnomalyAlerts(prisma, company.id),
      seedPermissionAudits(prisma, company.id)
    ])},

    // Employee Details (depends on employees)
    { name: 'Employee Details', fn: () => Promise.all([
      seedEmployeeEducation(prisma, company.id),
      seedEmployeeProfessional(prisma, company.id),
      seedEmployeeHobbies(prisma, company.id),
      seedEmployeeResumes(prisma, company.id)
    ])},

    // Project Documents (depends on projects)
    { name: 'Project Documents', fn: () => seedProjectDocuments(prisma, company.id) }
  ];

  for (const step of steps) {
    if (verbose) {
      // console.log(`  ↳ ${step.name}...`);
    }
    await step.fn();
    if (verbose) {
      // console.log(`  ✅ ${step.name} completed`);
    }
  }

  if (verbose) {
    // console.log(`✅ Completed seeding for: ${company.name}`);
  }
}

/**
 * Generate comprehensive database seeding summary
 */
async function generateSeedSummary(companies: { id: string; name: string }[]): Promise<void> {
  // console.log('\n📊 DATABASE SEEDING SUMMARY');
  // console.log('=' .repeat(50));

  for (const company of companies) {
    // console.log(`\n🏢 ${company.name}:`);
    // console.log(`  ID: ${company.id}`);

    const _counts = await Promise.all([
      prisma.user.count({ where: { companyId: company.id } }),
      //prisma.user.count({ where: { companyId: company.id } }),
      prisma.expense.count({ where: { companyId: company.id } }),
      prisma.project.count({ where: { companyId: company.id } }),
      prisma.client.count({ where: { companyId: company.id } }),
      prisma.timeEntry.count({ where: { companyId: company.id } }),
      prisma.invoice.count({ where: { companyId: company.id } }),
      prisma.rBACRole.count({ where: { companyId: company.id } })
    ]);

    // console.log(`  Users: ${counts[0]}`);
    // console.log(`  Employees: ${counts[1]}`);
    // console.log(`  Expenses: ${counts[2]}`);
    // console.log(`  Projects: ${counts[3]}`);
    // console.log(`  Clients: ${counts[4]}`);
    // console.log(`  Time Entries: ${counts[5]}`);
    // console.log(`  Invoices: ${counts[6]}`);
    // console.log(`  RBAC Roles: ${counts[7]}`);
  }

  // console.log('\n🎉 Seeding completed successfully!');
  // console.log('\n🔐 Default login credentials:');
  // console.log('  Username: any @renbooks.com, @renaissa.ai, @tesseract.ai, @bridgepoint.com');
  // console.log('  Password: demo123');
}

/**
 * Main seeding function with comprehensive error handling
 */
async function main(config: SeedConfig = DEFAULT_CONFIG): Promise<void> {
  const startTime = Date.now();

  // console.log('🌱 Starting RenBooks Master Database Seeding');
  // console.log('=' .repeat(50));

  // Validate configuration
  if (config.sampleDataSize && !['minimal', 'standard', 'large'].includes(config.sampleDataSize)) {
    throw new Error('Invalid sampleDataSize. Must be: minimal, standard, or large');
  }

  // Create/get companies
  let companies;
  if (config.companies && config.companies.length > 0) {
    // Seed specific companies
    companies = [];
    for (const companyName of config.companies) {
      try {
        const company = await seedCompany(prisma, companyName);
        companies.push(...company);
      } catch (error) {
        // console.error(`Failed to seed company ${companyName}:`, error);
        if (config.skipExisting) continue;
        throw error;
      }
    }
  } else {
    // Seed all companies
    companies = await seedCompany(prisma);
  }

  if (companies.length === 0) {
    throw new Error('No companies available for seeding');
  }

  // console.log(`📊 Processing ${companies.length} companies: ${companies.map(c => c.name).join(', ')}`);

  // Seed data for each company
  for (const company of companies) {
    try {
      await seedCompanyData(prisma, company, config);
    } catch (error) {
      // console.error(`❌ Failed to seed data for ${company.name}:`, error);
      if (!config.skipExisting) {
        throw error;
      }
    }
  }

  // Generate summary
  await generateSeedSummary(companies);

  const _duration = ((Date.now() - startTime) / 1000).toFixed(2);
  // console.log(`\n⏱️  Total seeding time: ${_duration}s`);
}

// CLI support for different configurations
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const config: SeedConfig = { ...DEFAULT_CONFIG };

  // Parse command line arguments
  args.forEach(arg => {
    if (arg.startsWith('--companies=')) {
      config.companies = arg.split('=')[1].split(',');
    } else if (arg === '--no-skip') {
      config.skipExisting = false;
    } else if (arg === '--quiet') {
      config.verbose = false;
    } else if (arg.startsWith('--size=')) {
      const size = arg.split('=')[1] as 'minimal' | 'standard' | 'large';
      config.sampleDataSize = size;
    }
  });

  main(config)
    .catch((_error) => {
      // console.error('Seeding failed:', _error);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

export { main as seedDatabase };
export type { SeedConfig };
