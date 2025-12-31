import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Comprehensive test data fixtures for all modules
 */
export const TEST_DATA = {
  companies: [
    {
      name: 'TechCorp Inc',
      domain: 'techcorp.test.com',
      taxId: 'TC123456789',
      address: '123 Tech Street, Silicon Valley, CA 94043',
      currency: 'USD',
      timezone: 'America/Los_Angeles',
      industry: 'Technology'
    },
    {
      name: 'Global Services Ltd',
      domain: 'globalservices.test.com',
      taxId: 'GS987654321',
      address: '456 Business Ave, New York, NY 10001',
      currency: 'USD',
      timezone: 'America/New_York',
      industry: 'Consulting'
    }
  ],

  users: [
    {
      email: 'superadmin@test.com',
      name: 'Super Admin',
      role: 'SuperAdmin'
    },
    {
      email: 'admin@test.com',
      name: 'Company Admin',
      role: 'Admin'
    },
    {
      email: 'manager@test.com',
      name: 'Department Manager',
      role: 'Manager'
    },
    {
      email: 'employee@test.com',
      name: 'Regular Employee',
      role: 'Employee'
    },
    {
      email: 'hr@test.com',
      name: 'HR Manager',
      role: 'HR'
    }
  ],

  employees: [
    {
      name: 'John Smith',
      email: 'john.smith@techcorp.test.com',
      position: 'Senior Software Engineer',
      department: 'Engineering',
      salary: 120000,
      hireDate: '2023-01-15',
      phone: '+1-555-0101',
      address: '123 Engineer St, Tech City, TC 12345',
      dateOfBirth: '1990-05-15',
      nationality: 'American',
      maritalStatus: 'Married',
      emergencyContactName: 'Jane Smith',
      emergencyContactPhone: '+1-555-0102'
    },
    {
      name: 'Sarah Johnson',
      email: 'sarah.johnson@techcorp.test.com',
      position: 'Product Manager',
      department: 'Product',
      salary: 135000,
      hireDate: '2022-03-20',
      phone: '+1-555-0103',
      address: '456 Product Ave, Innovation City, IC 67890',
      dateOfBirth: '1985-08-22',
      nationality: 'American',
      maritalStatus: 'Single',
      emergencyContactName: 'Mike Johnson',
      emergencyContactPhone: '+1-555-0104'
    },
    {
      name: 'David Chen',
      email: 'david.chen@techcorp.test.com',
      position: 'UX Designer',
      department: 'Design',
      salary: 95000,
      hireDate: '2023-06-01',
      phone: '+1-555-0105',
      address: '789 Design Blvd, Creative City, CC 54321',
      dateOfBirth: '1992-11-30',
      nationality: 'Canadian',
      maritalStatus: 'Married',
      emergencyContactName: 'Lisa Chen',
      emergencyContactPhone: '+1-555-0106'
    }
  ],

  expenses: [
    {
      description: 'Office Supplies - Notebooks and Pens',
      amount: 45.99,
      category: 'Office Supplies',
      date: '2024-01-15',
      paymentMethod: 'Corporate Card',
      merchant: 'Staples',
      notes: 'Monthly office supplies purchase'
    },
    {
      description: 'Team Lunch Meeting',
      amount: 125.50,
      category: 'Meals',
      date: '2024-01-18',
      paymentMethod: 'Corporate Card',
      merchant: 'Local Restaurant',
      notes: 'Client presentation lunch'
    },
    {
      description: 'Conference Travel',
      amount: 850.00,
      category: 'Travel',
      date: '2024-01-20',
      paymentMethod: 'Personal Card - Reimbursement',
      merchant: 'United Airlines',
      notes: 'Tech conference attendance - to be reimbursed'
    },
    {
      description: 'Software License',
      amount: 299.99,
      category: 'Software',
      date: '2024-01-22',
      paymentMethod: 'Corporate Card',
      merchant: 'Adobe',
      notes: 'Creative Suite annual license'
    },
    {
      description: 'Home Office Equipment',
      amount: 450.00,
      category: 'Office Supplies',
      date: '2024-01-25',
      paymentMethod: 'Corporate Card',
      merchant: 'Best Buy',
      notes: 'Monitor and keyboard for home office'
    }
  ],

  projects: [
    {
      name: 'Website Redesign',
      description: 'Complete redesign of company website with modern UI/UX',
      budget: 50000,
      startDate: '2024-01-01',
      endDate: '2024-06-30',
      status: 'In Progress'
    },
    {
      name: 'Mobile App Development',
      description: 'Native mobile application for iOS and Android',
      budget: 75000,
      startDate: '2024-02-01',
      endDate: '2024-08-31',
      status: 'Planning'
    },
    {
      name: 'Database Migration',
      description: 'Migrate legacy database to cloud infrastructure',
      budget: 30000,
      startDate: '2024-01-15',
      endDate: '2024-04-15',
      status: 'In Progress'
    }
  ],

  categories: [
    { name: 'Office Supplies', type: 'expense' },
    { name: 'Travel', type: 'expense' },
    { name: 'Meals', type: 'expense' },
    { name: 'Software', type: 'expense' },
    { name: 'Hardware', type: 'expense' },
    { name: 'Professional Services', type: 'expense' },
    { name: 'Training', type: 'expense' },
    { name: 'Marketing', type: 'expense' }
  ],

  clients: [
    {
      name: 'Acme Corporation',
      email: 'billing@acme.com',
      phone: '+1-555-0201',
      address: '123 Business Ave, Suite 100, Business City, BC 12345',
      taxId: 'ACME123456789',
      paymentTerms: 30,
      status: 'Active'
    },
    {
      name: 'Global Enterprises Inc',
      email: 'accounts@globalent.com',
      phone: '+1-555-0202',
      address: '456 Corporate Blvd, Enterprise City, EC 67890',
      taxId: 'GEI987654321',
      paymentTerms: 45,
      status: 'Active'
    }
  ],

  vendors: [
    {
      name: 'Tech Supplies Co',
      email: 'sales@techsupplies.com',
      phone: '+1-555-0301',
      address: '789 Supplier St, Supply City, SC 54321',
      category: 'Office Supplies',
      paymentTerms: 30,
      status: 'Active'
    },
    {
      name: 'Cloud Services Inc',
      email: 'billing@cloudservices.com',
      phone: '+1-555-0302',
      address: '321 Cloud Ave, Cloud City, CC 13579',
      category: 'Technology Services',
      paymentTerms: 15,
      status: 'Active'
    }
  ]
};

/**
 * Generate dynamic test data based on patterns
 */
export class TestDataGenerator {
  private static counter = 0;

  static generateUniqueEmail(baseName: string): string {
    this.counter++;
    return `${baseName}${this.counter}@test.com`;
  }

  static generateExpense(overrides: Partial<typeof TEST_DATA.expenses[0]> = {}): typeof TEST_DATA.expenses[0] {
    const base = { ...TEST_DATA.expenses[0] };
    return { ...base, ...overrides };
  }

  static generateEmployee(overrides: Partial<typeof TEST_DATA.employees[0]> = {}): typeof TEST_DATA.employees[0] {
    const base = { ...TEST_DATA.employees[0] };
    const uniqueId = this.counter++;
    return {
      ...base,
      ...overrides,
      email: overrides.email || this.generateUniqueEmail('employee'),
      name: overrides.name || `Test Employee ${uniqueId}`
    };
  }

  static generateProject(overrides: Partial<typeof TEST_DATA.projects[0]> = {}): typeof TEST_DATA.projects[0] {
    const base = { ...TEST_DATA.projects[0] };
    const uniqueId = this.counter++;
    return {
      ...base,
      ...overrides,
      name: overrides.name || `Test Project ${uniqueId}`
    };
  }
}

/**
 * Test data cleanup utilities
 */
export class TestDataCleanup {
  static async cleanupAll(): Promise<void> {
    try {
      // Delete in reverse dependency order
      const deleteOperations = [
        'auditLog',
        'timeEntry',
        'expense',
        'invoiceItem',
        'invoice',
        'bill',
        'projectAssignment',
        'project',
        'leaveRequest',
        'employee',
        'user',
        'client',
        'vendor',
        'category',
        'company'
      ];

      for (const table of deleteOperations) {
        try {
          if (prisma[table as keyof typeof prisma]) {
            await (prisma[table as keyof typeof prisma] as any).deleteMany();
          }
        } catch (error) {
          console.warn(`Failed to cleanup ${table}:`, error);
        }
      }
    } catch (error) {
      console.error('Test data cleanup failed:', error);
      throw error;
    }
  }

  static async cleanupCompanyData(companyId: string): Promise<void> {
    try {
      const tablesWithCompanyId = [
        'auditLog',
        'timeEntry',
        'expense',
        'invoiceItem',
        'invoice',
        'bill',
        'projectAssignment',
        'project',
        'leaveRequest',
        'employee',
        'user',
        'client',
        'vendor',
        'category'
      ];

      for (const table of tablesWithCompanyId) {
        try {
          if (prisma[table as keyof typeof prisma]) {
            await (prisma[table as keyof typeof prisma] as any).deleteMany({
              where: { companyId }
            });
          }
        } catch (error) {
          console.warn(`Failed to cleanup ${table} for company ${companyId}:`, error);
        }
      }
    } catch (error) {
      console.error('Company data cleanup failed:', error);
      throw error;
    }
  }
}

/**
 * Test data seeding utilities
 */
export class TestDataSeeder {
  static async seedBasicData(): Promise<{
    company: any;
    users: any[];
    employees: any[];
    categories: any[];
  }> {
    // Create company
    const company = await prisma.company.create({
      data: TEST_DATA.companies[0]
    });

    // Create users
    const users = [];
    for (const userData of TEST_DATA.users) {
      const user = await prisma.user.create({
        data: {
          email: userData.email,
          name: userData.name,
          password: await import('bcryptjs').then(bcrypt => bcrypt.hash('Test@123456', 10)),
          companyId: company.id
        }
      });
      users.push({ ...user, role: userData.role });
    }

    // Create employees
    const employees = [];
    for (const empData of TEST_DATA.employees) {
      const user = users.find(u => u.email === empData.email);
      if (user) {
        const employee = await prisma.employee.create({
          data: {
            userId: user.id,
            companyId: company.id,
            ...empData
          }
        });
        employees.push(employee);
      }
    }

    // Create categories
    const categories = [];
    for (const catData of TEST_DATA.categories) {
      const category = await prisma.category.create({
        data: {
          ...catData,
          companyId: company.id
        }
      });
      categories.push(category);
    }

    return { company, users, employees, categories };
  }

  static async seedExpenseData(companyId: string, employeeId: string): Promise<any[]> {
    const expenses = [];
    for (const expData of TEST_DATA.expenses.slice(0, 3)) {
      const expense = await prisma.expense.create({
        data: {
          ...expData,
          amount: expData.amount,
          amountBase: expData.amount,
          employeeId,
          companyId,
          currency: 'USD',
          fxRate: 1,
          status: 'Draft'
        }
      });
      expenses.push(expense);
    }
    return expenses;
  }

  static async seedProjectData(companyId: string, managerId: string): Promise<any[]> {
    const projects = [];
    for (const projData of TEST_DATA.projects.slice(0, 2)) {
      const project = await prisma.project.create({
        data: {
          ...projData,
          managerId,
          companyId,
          budget: projData.budget,
          status: projData.status
        }
      });
      projects.push(project);
    }
    return projects;
  }

  static async seedClientData(companyId: string): Promise<any[]> {
    const clients = [];
    for (const clientData of TEST_DATA.clients.slice(0, 2)) {
      const client = await prisma.client.create({
        data: {
          ...clientData,
          companyId,
          totalBilled: 0,
          totalPaid: 0
        }
      });
      clients.push(client);
    }
    return clients;
  }
}
