import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://renbooks_dev_user:renbooks@@54321@db:5432/renbooks_dev_db?schema=public'
    }
  }
});

async function seedLocalDatabase() {
  try {
    console.log('🌱 Starting local database seeding...');

    // 1. Create or get company
    let company = await prisma.company.findFirst();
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
      const hash = '$2a$10$cAj5K1hEH/KQdtfHIJlEOOwKXbma0SAa5E4QwGph2VYAJoJi6HxIi';
      await prisma.user.createMany({ 
        data: [
          { email: 'admin@renbooks.com', name: 'Rounie Samel', role: 'Admin', password: hash, companyId: company.id },
          { email: 'accountant@renbooks.com', name: 'Sarah Johnson', role: 'Accountant', password: hash, companyId: company.id },
          { email: 'employee@renbooks.com', name: 'Mike Chen', role: 'Employee', password: hash, companyId: company.id },
          { email: 'manager@renbooks.com', name: 'Emma Wilson', role: 'Manager', password: hash, companyId: company.id },
        ] 
      });
    }

    // 4. Create employees (matching user emails)
    const existingEmployees = await prisma.employee.findMany({ where: { companyId: company.id } });
    if (existingEmployees.length === 0) {
      console.log('👨‍💼 Creating employees...');
      await prisma.employee.createMany({ 
        data: [
          { name: 'Rounie Samel', email: 'admin@renbooks.com', role: 'Admin', department: 'Management', position: 'CEO', salary: 150000, hireDate: new Date('2022-01-15'), status: 'Active', companyId: company.id },
          { name: 'Sarah Johnson', email: 'accountant@renbooks.com', role: 'Accountant', department: 'Finance', position: 'Senior Accountant', salary: 90000, hireDate: new Date('2023-03-01'), status: 'Active', companyId: company.id },
          { name: 'Mike Chen', email: 'employee@renbooks.com', role: 'Employee', department: 'Engineering', position: 'Software Engineer', salary: 120000, hireDate: new Date('2023-06-10'), status: 'Active', companyId: company.id },
          { name: 'Emma Wilson', email: 'manager@renbooks.com', role: 'Manager', department: 'Management', position: 'Project Manager', salary: 110000, hireDate: new Date('2023-04-01'), status: 'Active', companyId: company.id },
        ]
      });
    }

    // 5. Create expenses
    const existingExpenses = await prisma.expense.findMany({ where: { companyId: company.id } });
    if (existingExpenses.length === 0) {
      console.log('💰 Creating expenses...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const categories = await prisma.category.findMany({ where: { companyId: company.id } });
      
      const expenseData = [];
      const catNames = categories.map(c => c.name);
      
      for (let i = 0; i < 30; i++) {
        const cat = catNames[i % catNames.length];
        const amt = Math.round((Math.random() * 900 + 50) * 100) / 100;
        const d = new Date(); 
        d.setDate(d.getDate() - (i % 20));
        const employee = employees[i % employees.length];
        const statuses = ['Pending', 'Approved', 'Rejected'];
        const status = statuses[i % statuses.length];
        
        expenseData.push({ 
          amount: amt, 
          amountBase: amt, 
          currency: 'USD', 
          fxRate: 1, 
          category: cat, 
          description: `${cat} expense #${i+1}`, 
          date: d, 
          status: status, 
          employeeId: employee.id, 
          employeeName: employee.name, 
          companyId: company.id 
        });
      }
      await prisma.expense.createMany({ data: expenseData });
    }

    // 6. Create projects
    const existingProjects = await prisma.project.findMany({ where: { companyId: company.id } });
    if (existingProjects.length === 0) {
      console.log('📋 Creating projects...');
      await prisma.project.createMany({
        data: [
          { name: 'Website Redesign', description: 'Complete overhaul of company website', budget: 25000, startDate: new Date('2024-01-01'), endDate: new Date('2024-06-30'), status: 'Active', companyId: company.id },
          { name: 'Mobile App Development', description: 'iOS and Android app for customers', budget: 50000, startDate: new Date('2024-03-01'), endDate: new Date('2024-12-31'), status: 'Active', companyId: company.id },
          { name: 'Marketing Campaign Q1', description: 'Q1 marketing initiatives', budget: 15000, startDate: new Date('2024-01-01'), endDate: new Date('2024-03-31'), status: 'Completed', companyId: company.id },
        ]
      });
    }

    console.log('🎉 Local database seeding completed successfully!');
    
    // Log summary
    const summary = {
      company: company.name,
      categories: await prisma.category.count({ where: { companyId: company.id } }),
      users: await prisma.user.count({ where: { companyId: company.id } }),
      employees: await prisma.employee.count({ where: { companyId: company.id } }),
      expenses: await prisma.expense.count({ where: { companyId: company.id } }),
      projects: await prisma.project.count({ where: { companyId: company.id } })
    };
    
    console.log('📊 Summary:', summary);
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedLocalDatabase();
