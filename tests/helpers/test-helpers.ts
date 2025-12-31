import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

/**
 * Create a test company for testing purposes
 */
export async function createTestCompany(name = 'Test Company') {
  const company = await prisma.company.create({
    data: {
      name,
      domain: `${name.toLowerCase().replace(/\s+/g, '-')}.test.com`,
      taxId: `TAX${Date.now()}`,
      address: '123 Test Street',
      currency: 'USD',
      timezone: 'America/Los_Angeles',
      industry: 'Technology',
    },
  });
  return company;
}

/**
 * Create a test user for testing purposes
 */
export async function createTestUser(companyId: string, _role = 'Employee', emailSuffix = '') {
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const user = await prisma.user.create({
    data: {
      email: `test-user-${uniqueId}${emailSuffix}@test.com`,
      name: 'Test User',
      password: await bcrypt.hash('testpassword', 10),
      roleId: null, // Will be set by RBAC system
      companyId,
    },
  });
  return user;
}

/**
 * Create test RBAC roles for a company
 */
export async function createTestRoles(companyId: string) {
  // Create roles if they don't exist
  const adminRole = await prisma.rBACRole.upsert({
    where: { companyId_name: { companyId, name: 'Admin' } },
    update: {},
    create: { name: 'Admin', description: 'Administrator role', companyId }
  });

  const employeeRole = await prisma.rBACRole.upsert({
    where: { companyId_name: { companyId, name: 'Employee' } },
    update: {},
    create: { name: 'Employee', description: 'Employee role', companyId }
  });

  const superAdminRole = await prisma.rBACRole.upsert({
    where: { companyId_name: { companyId, name: 'SuperAdmin' } },
    update: {},
    create: { name: 'SuperAdmin', description: 'Super Administrator role', companyId }
  });

  return { adminRole, employeeRole, superAdminRole };
}

/**
 * Update user role safely
 */
export async function updateUserRole(userId: string, roleName: string, companyId: string) {
  const role = await prisma.rBACRole.findUnique({
    where: { companyId_name: { companyId, name: roleName } }
  });

  if (!role) {
    throw new Error(`Role ${roleName} not found`);
  }

  return prisma.user.update({
    where: { id: userId },
    data: { roleId: role.id }
  });
}

/**
 * Clean up all test data
 */
export async function cleanupTestData() {
  try {
    // Delete in order to avoid foreign key constraints
    // First delete records that reference other tables
    const modelsToDelete = [
      'anomalyAlert', 'auditLog', 'permissionAudit', 'timeSuggestion',
      'rateCard', 'timeEntry', 'projectAssignment', 'projectDocument', 'project',
      'employeeTimeline', 'employeeResume', 'employeeHobby', 'employeeProfessional', 'employeeBenefit',
      'leaveRequest', 'payroll', 'expense', 'recurringExpense',
      'invoiceItem', 'invoice', 'billPayment', 'bill', 'vendor', 'client', 'category',
      'file', 'bankTransaction', 'bankRule',
      'sharedResource', 'interCompanyTransaction', 'companyRelationship', 'companyHierarchy',
      'userSession', 'employee', 'user', 'rbacRole', 'permission', 'integration',
      'company', 'department', 'team'
    ];

    for (const modelName of modelsToDelete) {
      try {
        if (prisma[modelName as keyof typeof prisma] && typeof prisma[modelName as keyof typeof prisma].deleteMany === 'function') {
          await (prisma[modelName as keyof typeof prisma] as any).deleteMany();
        }
      } catch (error) {
        // Silently ignore errors for individual model deletions
      }
    }
  } catch (error) {
    console.warn('Error during test cleanup:', error);
    // Continue even if cleanup fails
  }
}

/**
 * Generate real JWT token for testing
 */
export function generateMockToken(userId: string, companyId: string, role = 'Employee', email = 'test@example.com', name = 'Test User') {
  const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';
  const payload = {
    sub: userId,
    role: role,
    companyId: companyId,
    email: email,
    name: name
  };
  const token = jwt.sign(payload, JWT_SECRET, {
    expiresIn: '24h',
    issuer: 'renbooks',
    audience: 'renbooks-users'
  });
  return `Bearer ${token}`;
}

/**
 * Setup test database with basic data
 */
export async function setupTestDatabase() {
  // Clean up first
  await cleanupTestData();

  // Create test company and roles
  const company = await createTestCompany();
  const { adminRole, employeeRole, superAdminRole } = await createTestRoles(company.id);

  // Create test users
  const employee = await createTestUser(company.id, 'Employee');
  const manager = await createTestUser(company.id, 'Manager');

  // Update users with role IDs
  await prisma.user.update({
    where: { id: employee.id },
    data: { roleId: employeeRole.id },
  });

  await prisma.user.update({
    where: { id: manager.id },
    data: { roleId: adminRole.id },
  });

  // Create test categories
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        name: 'Office Supplies',
        type: 'expense',
        companyId: company.id,
      },
    }),
    prisma.category.create({
      data: {
        name: 'Travel',
        type: 'expense',
        companyId: company.id,
      },
    }),
    prisma.category.create({
      data: {
        name: 'Meals',
        type: 'expense',
        companyId: company.id,
      },
    }),
  ]);

  return {
    company,
    employee,
    manager,
    employeeRole,
    managerRole: adminRole,
    categories,
  };
}

/**
 * Create test expense for testing
 */
export async function createTestExpense(
  employeeId: string,
  companyId: string,
  categoryName = 'Office Supplies',
  overrides = {}
) {
  const expense = await prisma.expense.create({
    data: {
      amount: 50,
      category: categoryName,
      description: 'Test expense',
      date: new Date('2024-01-15'),
      paymentMethod: 'Corporate Card',
      status: 'Draft',
      employeeId,
      employeeName: 'Test User',
      companyId,
      currency: 'USD',
      fxRate: 1,
      ...overrides,
    },
  });

  return expense;
}

/**
 * Mock authentication middleware for testing
 */
export function mockAuthMiddleware(user: any) {
  return (_req: any, _res: any, next: any) => {
    _req.user = user;
    next();
  };
}

/**
 * Mock RBAC middleware for testing
 */
export function mockRbacMiddleware(permissions: string[] = []) {
  return (_req: any, _res: any, next: any) => {
    _req.user = _req.user || {};
    _req.user.permissions = permissions;
    next();
  };
}
