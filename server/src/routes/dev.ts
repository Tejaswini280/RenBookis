import { Router } from 'express';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';
// import bcrypt from 'bcryptjs'; // Temporarily commented out

const router = Router();

// Simple test endpoint
router.get('/test', (req, res) => {
  res.json({ message: 'Dev routes are working!', timestamp: new Date().toISOString() });
});

router.post('/seed', async (req: any, res) => {
  // Allow seeding in non-prod, or in prod only if explicitly enabled via env
  const enableSeed = process.env.ENABLE_SEED === 'true';
  if (process.env.NODE_ENV === 'production' && !enableSeed) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  // Require auth unless explicitly enabled to run without auth
  if (!enableSeed) {
    return authMiddleware()(req, res, () => seedHandler(req, res));
  }
  return seedHandler(req, res);
});

// GET fallback for environments where POST may be blocked by CDN behaviors
router.get('/seed', async (req: any, res) => {
  const enableSeed = process.env.ENABLE_SEED === 'true';
  if (process.env.NODE_ENV === 'production' && !enableSeed) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  if (!enableSeed) {
    return authMiddleware()(req, res, () => seedHandler(req, res));
  }
  return seedHandler(req, res);
});

router.post('/comprehensive-seed', async (req: any, res) => {
  // Allow comprehensive seeding in non-prod, or in prod only if explicitly enabled via env
  const enableSeed = process.env.ENABLE_SEED === 'true';
  if (process.env.NODE_ENV === 'production' && !enableSeed) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  // In development, allow without auth for convenience
  if (process.env.NODE_ENV !== 'production') {
    return comprehensiveSeedHandler(req, res);
  }
  // Require auth unless explicitly enabled to run without auth
  if (!enableSeed) {
    return authMiddleware()(req, res, () => comprehensiveSeedHandler(req, res));
  }
  return comprehensiveSeedHandler(req, res);
});

// GET fallback for environments where POST may be blocked by CDN behaviors
router.get('/comprehensive-seed', async (req: any, res) => {
  const enableSeed = process.env.ENABLE_SEED === 'true';
  if (process.env.NODE_ENV === 'production' && !enableSeed) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  // In development, allow without auth for convenience
  if (process.env.NODE_ENV !== 'production') {
    return comprehensiveSeedHandler(req, res);
  }
  if (!enableSeed) {
    return authMiddleware()(req, res, () => comprehensiveSeedHandler(req, res));
  }
  return comprehensiveSeedHandler(req, res);
});

router.post('/create-company', async (req: any, res) => {
  // Allow company creation in non-prod, or in prod only if explicitly enabled via env
  const enableSeed = process.env.ENABLE_SEED === 'true';
  if (process.env.NODE_ENV === 'production' && !enableSeed) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  // Require auth unless explicitly enabled to run without auth
  if (!enableSeed) {
    return authMiddleware()(req, res, () => createCompanyHandler(req, res));
  }
  return createCompanyHandler(req, res);
});

// Simple seeding endpoint that doesn't require authentication in staging
router.post('/seed-staging', async (req: any, res) => {
  // Allow seeding in staging environment
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_SEED !== 'true') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  return seedStagingHandler(req, res);
});

// GET fallback for staging where POST may be blocked by CDN behaviors
router.get('/seed-staging', async (req: any, res) => {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_SEED !== 'true') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  return seedStagingHandler(req, res);
});

async function seedHandler(req: any, res: any) {
  const {prisma} = req;
  const companyId = req.user?.companyId || (await prisma.company.findFirst())?.id;
  if (!companyId) return res.status(400).json({ error: 'No company found to seed' });

  // Categories
  const existingCats = await prisma.category.findMany({ where: { companyId } });
  if (existingCats.length === 0) {
    await prisma.category.createMany({ data: [
      { name: 'Travel', type: 'Travel', companyId },
      { name: 'Office Supplies', type: 'Office Supplies', companyId },
      { name: 'Marketing', type: 'Marketing', companyId },
      { name: 'Software', type: 'Software', companyId },
      { name: 'Equipment', type: 'Equipment', companyId },
    ] });
  }

  // Expenses
  const expCount = await prisma.expense.count({ where: { companyId } });
  if (expCount < 30) {
    const cats = ['Travel','Office Supplies','Marketing','Software','Equipment'];
    const many: any[] = [];
    for (let i = 0; i < 30; i++) {
      const cat = cats[i % cats.length];
      const amt = Math.round((Math.random() * 900 + 50) * 100) / 100;
      const d = new Date(); d.setDate(d.getDate() - (i % 20));
      many.push({ amount: amt, amountBase: amt, currency: 'USD', fxRate: 1, category: cat, description: `${cat} expense #${i+1}`, date: d, status: (i % 3 === 0 ? 'Pending' : 'Approved'), employeeId: 'seed', employeeName: 'Seeder', companyId });
    }
    await prisma.expense.createMany({ data: many as any });
  }

  // Clients
  const clientCount = await prisma.client.count({ where: { companyId } });
  if (clientCount < 2) {
    await prisma.client.createMany({ data: [
      { name: 'Acme Corporation', email: 'billing@acme.com', paymentTerms: 30, status: 'Active', totalBilled: 0, totalPaid: 0, companyId },
      { name: 'Globex LLC', email: 'ap@globex.com', paymentTerms: 15, status: 'Active', totalBilled: 0, totalPaid: 0, companyId },
    ] });
  }

  // Bills
  const billCount = await prisma.billPayment.count({ where: { companyId } });
  if (billCount < 15) {
    const vendors = ['Office Supplies Co.','Cloud Services Inc.','Legal Services LLC','Cleaning Services','IT Support'];
    const billData: any[] = [];
    for (let i = 0; i < 15; i++) {
      const vendorName = vendors[i % vendors.length];
      const amount = Math.round((Math.random() * 1200 + 100) * 100) / 100;
      const due = new Date(); due.setDate(due.getDate() + (i % 12) - 6);
      billData.push({ vendorId: `v${i+1}`, vendorName, amount, dueDate: due, description: `${vendorName} bill #${i+1}`, category: 'Operating', status: (i % 4 === 0 ? 'Overdue' : (i % 3 === 0 ? 'Paid' : 'Pending')), paymentDate: (i % 3 === 0 ? new Date() : null), paymentMethod: (i % 3 === 0 ? 'Bank Transfer' : null), companyId });
    }
    await prisma.billPayment.createMany({ data: billData as any });
  }

  // Recurring
  const recCount = await prisma.recurringExpense.count({ where: { companyId } });
  if (recCount < 2) {
    await prisma.recurringExpense.createMany({ data: [
      { amount: 299.99, currency: 'USD', fxRate: 1, category: 'Software', description: 'Adobe Creative Cloud', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 7*24*60*60*1000), companyId },
      { amount: 50, currency: 'USD', fxRate: 1, category: 'Office Supplies', description: 'Water delivery', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 14*24*60*60*1000), companyId },
    ] as any });
  }

  // Employees (minimal)
  const empCount = await prisma.employee.count({ where: { companyId } });
  if (empCount < 3) {
    await prisma.employee.createMany({ data: [
      { name: 'John Smith', email: 'john@acme.com', role: 'Admin', department: 'Management', position: 'CEO', salary: 150000, hireDate: new Date('2022-01-15'), status: 'Active', companyId },
      { name: 'Sarah Johnson', email: 'sarah@acme.com', role: 'Accountant', department: 'Finance', position: 'Senior Accountant', salary: 90000, hireDate: new Date('2023-03-01'), status: 'Active', companyId },
      { name: 'Mike Chen', email: 'mike@acme.com', role: 'Employee', department: 'Engineering', position: 'Software Engineer', salary: 120000, hireDate: new Date('2023-06-10'), status: 'Active', companyId },
    ] as any });
  }

  // Leave
  const anyEmp = await prisma.employee.findFirst({ where: { companyId } });
  if (anyEmp) {
    const countLeaves = await prisma.leaveRequest.count({ where: { employeeId: anyEmp.id } });
    if (countLeaves === 0) {
      const start = new Date(); start.setDate(start.getDate() + 3);
      const end = new Date(start); end.setDate(start.getDate() + 1);
      await prisma.leaveRequest.create({ data: { employeeId: anyEmp.id, employeeName: anyEmp.name, type: 'Vacation', startDate: start, endDate: end, days: 2, reason: 'Personal', status: 'Pending' } });
    }
  }

  res.json({ ok: true });
}



async function comprehensiveSeedHandler(req: any, res: any) {
  const {prisma} = req;
  
  try {
    console.log('🌱 Starting comprehensive database seeding...');

    // 1. Create or get company (prefer the authenticated user's company)
    let company = null as any;
    const userCompanyId = req.user?.companyId;
    if (userCompanyId) {
      company = await prisma.company.findUnique({ where: { id: userCompanyId } });
    }
    if (!company) {
      company = await prisma.company.findFirst();
    }
    if (!company) {
      console.log('📊 Creating company...');
      company = await prisma.company.create({ 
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
    }
    console.log(`✅ Company: ${company.name}`);

    // 2. Create categories
    const existingCategories = await prisma.category.findMany({ where: { companyId: company.id } });
    if (existingCategories.length === 0) {
      console.log('📂 Creating categories...');
      await prisma.category.createMany({ 
        data: [
          { name: 'Travel', type: 'Travel', budgetLimit: 5000, companyId: company.id },
          { name: 'Office Supplies', type: 'Office Supplies', budgetLimit: 2000, companyId: company.id },
          { name: 'Marketing', type: 'Marketing', budgetLimit: 10000, companyId: company.id },
          { name: 'Software', type: 'Software', budgetLimit: 15000, companyId: company.id },
          { name: 'Equipment', type: 'Equipment', budgetLimit: 8000, companyId: company.id },
          { name: 'Meals & Entertainment', type: 'Meals & Entertainment', budgetLimit: 3000, companyId: company.id },
          { name: 'Professional Development', type: 'Professional Development', budgetLimit: 5000, companyId: company.id },
          { name: 'Utilities', type: 'Utilities', budgetLimit: 4000, companyId: company.id },
        ] 
      });
    }

    // 3. Create users
    const existingUsers = await prisma.user.findMany({ where: { companyId: company.id } });
    if (existingUsers.length === 0) {
      console.log('👥 Creating users...');
      // password: demo123 - using static hash for now
      const hash = '$2a$12$4LOYILH8dp/hKFEjn0fzrORLtziilvJan0tqqWBtGNyNuAZf5XQ56';

      // Get RBAC roles for users
      const adminRole = await prisma.rBACRole.findFirst({ where: { name: 'Admin', companyId: company.id } });
      const accountantRole = await prisma.rBACRole.findFirst({ where: { name: 'Accountant', companyId: company.id } });
      const employeeRole = await prisma.rBACRole.findFirst({ where: { name: 'Employee', companyId: company.id } });
      const managerRole = await prisma.rBACRole.findFirst({ where: { name: 'Manager', companyId: company.id } });

      await prisma.user.createMany({
        data: [
          { email: 'admin@renbooks.com', name: 'Rounie Samel', roleId: adminRole?.id, password: hash, companyId: company.id },
          { email: 'accountant@renbooks.com', name: 'Sarah Johnson', roleId: accountantRole?.id, password: hash, companyId: company.id },
          { email: 'employee@renbooks.com', name: 'Mike Chen', roleId: employeeRole?.id, password: hash, companyId: company.id },
          { email: 'manager@renbooks.com', name: 'Emma Wilson', roleId: managerRole?.id, password: hash, companyId: company.id },
        ]
      });
    }

    // 4. Create employees with hierarchy
    const existingEmployees = await prisma.employee.findMany({ where: { companyId: company.id } });
    if (existingEmployees.length === 0) {
      console.log('👨‍💼 Creating employees with hierarchy...');
      
      // Get the Admin RBAC role first
      const adminRole = await prisma.rBACRole.findFirst({
        where: { name: 'Admin', companyId: company.id }
      });

      // Create CEO first (no manager)
      const ceo = await prisma.employee.create({
        data: {
          name: 'John Smith',
          email: 'john@acme.com',
          phone: '+1-555-0101',
          roleId: adminRole?.id,
          department: 'Management',
          position: 'CEO',
          salary: 150000,
          hireDate: new Date('2022-01-15'),
          status: 'Active',
          companyId: company.id
        }
      });

      // Get the Manager RBAC role
      const managerRole = await prisma.rBACRole.findFirst({
        where: { name: 'Manager', companyId: company.id }
      });

      // Create Engineering Manager (reports to CEO)
      const engineeringManager = await prisma.employee.create({
        data: {
          name: 'Emma Wilson',
          email: 'emma@acme.com',
          phone: '+1-555-0104',
          roleId: managerRole?.id,
          department: 'Engineering',
          position: 'Engineering Manager',
          salary: 135000,
          hireDate: new Date('2022-09-05'),
          status: 'Active',
          managerId: ceo.id,
          companyId: company.id
        }
      });

      // Get other RBAC roles
      const accountantRole = await prisma.rBACRole.findFirst({
        where: { name: 'Accountant', companyId: company.id }
      });
      const employeeRole = await prisma.rBACRole.findFirst({
        where: { name: 'Employee', companyId: company.id }
      });

      // Create other employees
      await prisma.employee.createMany({
        data: [
          {
            name: 'Sarah Johnson',
            email: 'sarah@acme.com',
            phone: '+1-555-0102',
            roleId: accountantRole?.id,
            department: 'Finance',
            position: 'Senior Accountant',
            salary: 90000,
            hireDate: new Date('2023-03-01'),
            status: 'Active',
            managerId: ceo.id,
            companyId: company.id
          },
          {
            name: 'Mike Chen',
            email: 'mike@acme.com',
            phone: '+1-555-0103',
            roleId: employeeRole?.id,
            department: 'Engineering',
            position: 'Software Engineer',
            salary: 120000,
            hireDate: new Date('2023-06-10'),
            status: 'Active',
            managerId: engineeringManager.id,
            companyId: company.id
          },
          {
            name: 'David Brown',
            email: 'david@acme.com',
            phone: '+1-555-0105',
            roleId: employeeRole?.id,
            department: 'Sales',
            position: 'Sales Representative',
            salary: 75000,
            hireDate: new Date('2023-08-20'),
            status: 'Active',
            managerId: ceo.id,
            companyId: company.id
          }
        ] as any
      });
    }

    // 5. Create expenses
    const existingExpenses = await prisma.expense.findMany({ where: { companyId: company.id } });
    if (existingExpenses.length === 0) {
      console.log('💰 Creating expenses...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const categories = await prisma.category.findMany({ where: { companyId: company.id } });
      
      const expenseData: any[] = [];
      const catNames = categories.map((c: any) => c.name);
      
      for (let i = 0; i < 50; i++) {
        const cat = catNames[i % catNames.length];
        const amt = Math.round((Math.random() * 900 + 50) * 100) / 100;
        const d = new Date(); 
        d.setDate(d.getDate() - (i % 30));
        const employee = employees[i % employees.length];
        const statuses = ['Draft', 'Pending', 'Approved', 'Rejected'];
        const status = statuses[i % statuses.length];
        
        expenseData.push({ 
          amount: amt, 
          amountBase: amt, 
          currency: 'USD', 
          fxRate: 1, 
          category: cat, 
          subcategory: `${cat} Subcategory`,
          description: `${cat} expense #${i+1} - ${['Office supplies', 'Business travel', 'Client meeting', 'Software license', 'Equipment purchase'][i % 5]}`, 
          date: d, 
          merchant: ['Amazon', 'Staples', 'Uber', 'Adobe', 'Apple Store'][i % 5],
          status, 
          receiptUrl: i % 3 === 0 ? `https://receipts.example.com/receipt-${i+1}.pdf` : null,
          employeeId: employee.id, 
          employeeName: employee.name, 
          paymentMethod: ['Company Card', 'Personal Card', 'Cash', 'Bank Transfer'][i % 4],
          notes: i % 4 === 0 ? 'Additional notes for this expense' : null,
          companyId: company.id 
        });
      }
      await prisma.expense.createMany({ data: expenseData });
    }

    console.log('🎉 Comprehensive database seeding completed successfully!');
    res.json({ 
      ok: true, 
      message: 'Database seeded successfully',
      company: company.name,
      categories: await prisma.category.count({ where: { companyId: company.id } }),
      users: await prisma.user.count({ where: { companyId: company.id } }),
      employees: await prisma.employee.count({ where: { companyId: company.id } }),
      expenses: await prisma.expense.count({ where: { companyId: company.id } })
    });
  } catch (error) {
    console.error('❌ Comprehensive seeding failed:', error);
    res.status(500).json({ error: 'Seeding failed', details: error instanceof Error ? error.message : 'Unknown error' });
  }
}

async function createCompanyHandler(req: any, res: any) {
  const {prisma} = req;
  
  try {
    // Check if company already exists
    const existingCompany = await prisma.company.findFirst();
    if (existingCompany) {
      return res.json({ 
        ok: true, 
        message: 'Company already exists',
        company: existingCompany
      });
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

    console.log('✅ Company created successfully:', company.name);
    res.json({ 
      ok: true, 
      message: 'Company created successfully',
      company
    });
  } catch (error) {
    console.error('❌ Company creation failed:', error);
    res.status(500).json({ error: 'Company creation failed', details: error instanceof Error ? error.message : 'Unknown error' });
  }
}

async function seedStagingHandler(req: any, res: any) {
  const {prisma} = req;
  
  try {
    console.log('🌱 Starting staging database seeding...');

    // 1. Create or get company (prefer the authenticated user's company)
    let company = null as any;
    const userCompanyId = req.user?.companyId;
    if (userCompanyId) {
      company = await prisma.company.findUnique({ where: { id: userCompanyId } });
    }
    if (!company) {
      company = await prisma.company.findFirst();
    }
    if (!company) {
      console.log('📊 Creating company...');
      company = await prisma.company.create({ 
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
    }
    console.log(`✅ Company: ${company.name}`);

    // 2. Create categories
    const existingCategories = await prisma.category.findMany({ where: { companyId: company.id } });
    if (existingCategories.length === 0) {
      console.log('📂 Creating categories...');
      await prisma.category.createMany({ 
        data: [
          { name: 'Travel', type: 'Travel', budgetLimit: 5000, companyId: company.id },
          { name: 'Office Supplies', type: 'Office Supplies', budgetLimit: 2000, companyId: company.id },
          { name: 'Marketing', type: 'Marketing', budgetLimit: 10000, companyId: company.id },
          { name: 'Software', type: 'Software', budgetLimit: 15000, companyId: company.id },
          { name: 'Equipment', type: 'Equipment', budgetLimit: 8000, companyId: company.id },
        ] 
      });
    }

    // 3. Create users
    const existingUsers = await prisma.user.findMany({ where: { companyId: company.id } });
    if (existingUsers.length === 0) {
      console.log('👥 Creating users...');
      // password: demo123 - using static hash for now
      const hash = '$2a$12$4LOYILH8dp/hKFEjn0fzrORLtziilvJan0tqqWBtGNyNuAZf5XQ56';
      await prisma.user.createMany({ 
        data: [
          { email: 'admin@renbooks.com', name: 'Rounie Samel', role: 'Admin', password: hash, companyId: company.id },
          { email: 'accountant@renbooks.com', name: 'Sarah Johnson', role: 'Accountant', password: hash, companyId: company.id },
          { email: 'employee@renbooks.com', name: 'Mike Chen', role: 'Employee', password: hash, companyId: company.id },
          { email: 'manager@renbooks.com', name: 'Emma Wilson', role: 'Manager', password: hash, companyId: company.id },
        ] 
      });
    }

    // 4. Create employees
    const existingEmployees = await prisma.employee.findMany({ where: { companyId: company.id } });
    if (existingEmployees.length === 0) {
      console.log('👨‍💼 Creating employees...');
      await prisma.employee.createMany({ 
        data: [
          { name: 'John Smith', email: 'john@acme.com', role: 'Admin', department: 'Management', position: 'CEO', salary: 150000, hireDate: new Date('2022-01-15'), status: 'Active', companyId: company.id },
          { name: 'Sarah Johnson', email: 'sarah@acme.com', role: 'Accountant', department: 'Finance', position: 'Senior Accountant', salary: 90000, hireDate: new Date('2023-03-01'), status: 'Active', companyId: company.id },
          { name: 'Mike Chen', email: 'mike@acme.com', role: 'Employee', department: 'Engineering', position: 'Software Engineer', salary: 120000, hireDate: new Date('2023-06-10'), status: 'Active', companyId: company.id },
        ] as any
      });
    }

    // 5. Create expenses
    const existingExpenses = await prisma.expense.findMany({ where: { companyId: company.id } });
    if (existingExpenses.length === 0) {
      console.log('💰 Creating expenses...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const categories = await prisma.category.findMany({ where: { companyId: company.id } });
      
      const expenseData = [];
      const catNames = categories.map((c: any) => c.name);
      
      for (let i = 0; i < 30; i++) {
        const cat = catNames[i % catNames.length];
        const amt = Math.round((Math.random() * 900 + 50) * 100) / 100;
        const d = new Date(); 
        d.setDate(d.getDate() - (i % 20));
        const employee = employees[i % employees.length];
        const statuses = ['Pending', 'Approved', 'Rejected'] as const;
        const status = statuses[i % statuses.length];
        
        expenseData.push({ 
          amount: amt, 
          amountBase: amt, 
          currency: 'USD', 
          fxRate: 1, 
          category: cat, 
          description: `${cat} expense #${i+1}`, 
          date: d, 
          status, 
          employeeId: employee.id, 
          employeeName: employee.name, 
          companyId: company.id 
        });
      }
      await prisma.expense.createMany({ data: expenseData as any  });
    }

    console.log('🎉 Staging database seeding completed successfully!');
    
    // Log summary
    const summary = {
      company: company.name,
      categories: await prisma.category.count({ where: { companyId: company.id } }),
      users: await prisma.user.count({ where: { companyId: company.id } }),
      employees: await prisma.employee.count({ where: { companyId: company.id } }),
      expenses: await prisma.expense.count({ where: { companyId: company.id } })
    };
    
    console.log('📊 Summary:', summary);
    
    res.json({ 
      ok: true, 
      message: 'Staging database seeded successfully',
      summary
    });
  } catch (error) {
    console.error('❌ Staging seeding failed:', error);
    res.status(500).json({ error: 'Seeding failed', details: error instanceof Error ? error.message : 'Unknown error' });
  }
}

export default router;


