// Comprehensive seeding script for staging environment
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function comprehensiveSeedStaging() {
  try {
    console.log('🌱 Starting comprehensive staging database seeding...');

    // Use the company ID that the user is associated with
    const targetCompanyId = 'cmey2mkla000013kt0bejxfu6';
    
    // 1. Get or create company
    let company = await prisma.company.findUnique({
      where: { id: targetCompanyId }
    });
    
    if (!company) {
      console.log('📊 Creating company...');
      company = await prisma.company.create({
        data: {
          id: targetCompanyId,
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
    console.log(`✅ Company: ${company.name} (ID: ${company.id})`);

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
          { name: 'Misc', type: 'Misc', budgetLimit: 1000, companyId: company.id },
        ]
      });
    } else {
      console.log(`📂 Found ${existingCategories.length} existing categories`);
    }

    // 3. Create users (only if they don't exist)
    const existingUsers = await prisma.user.findMany({ where: { companyId: company.id } });
    if (existingUsers.length === 0) {
      console.log('👥 Creating users...');
      // password: demo123
      const hash = '$2a$10$C9b8iKn0r2cYw9yZ0T6o9OaLQEYtq2E9r7wN9H6kB2oKJwZp7J1Uu';
      await prisma.user.createMany({
        data: [
          { email: 'admin@renbooks.com', name: 'Rounie Samel', role: 'Admin', password: hash, companyId: company.id },
          { email: 'accountant@renbooks.com', name: 'Sarah Johnson', role: 'Accountant', password: hash, companyId: company.id },
          { email: 'employee@renbooks.com', name: 'Mike Chen', role: 'Employee', password: hash, companyId: company.id },
          { email: 'manager@renbooks.com', name: 'Emma Wilson', role: 'Manager', password: hash, companyId: company.id },
        ]
      });
    } else {
      console.log(`👥 Found ${existingUsers.length} existing users`);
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
          { name: 'Emma Wilson', email: 'emma@acme.com', role: 'Manager', department: 'Product', position: 'Product Manager', salary: 110000, hireDate: new Date('2023-04-15'), status: 'Active', companyId: company.id },
        ]
      });
    } else {
      console.log(`👨‍💼 Found ${existingEmployees.length} existing employees`);
    }

    // 5. Create clients
    const existingClients = await prisma.client.findMany({ where: { companyId: company.id } });
    if (existingClients.length === 0) {
      console.log('👥 Creating clients...');
      await prisma.client.createMany({
        data: [
          { 
            name: 'TechCorp Inc', 
            email: 'contact@techcorp.com', 
            phone: '+1-555-0101', 
            address: '456 Tech Ave, San Francisco, CA', 
            paymentTerms: 30,
            status: 'Active',
            totalBilled: 0,
            totalPaid: 0,
            companyId: company.id 
          },
          { 
            name: 'StartupXYZ', 
            email: 'hello@startupxyz.com', 
            phone: '+1-555-0102', 
            address: '789 Innovation St, Palo Alto, CA', 
            paymentTerms: 15,
            status: 'Active',
            totalBilled: 0,
            totalPaid: 0,
            companyId: company.id 
          },
          { 
            name: 'Enterprise Solutions', 
            email: 'sales@enterprise.com', 
            phone: '+1-555-0103', 
            address: '321 Business Blvd, New York, NY', 
            paymentTerms: 45,
            status: 'Active',
            totalBilled: 0,
            totalPaid: 0,
            companyId: company.id 
          },
        ]
      });
    } else {
      console.log(`👥 Found ${existingClients.length} existing clients`);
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
          { name: 'Data Migration', description: 'Legacy system data migration', budget: 30000, startDate: new Date('2024-02-01'), endDate: new Date('2024-08-31'), status: 'Active', companyId: company.id },
        ]
      });
    } else {
      console.log(`📋 Found ${existingProjects.length} existing projects`);
    }

    // 7. Create invoices
    const existingInvoices = await prisma.invoice.findMany({ where: { companyId: company.id } });
    if (existingInvoices.length === 0) {
      console.log('🧾 Creating invoices...');
      const clients = await prisma.client.findMany({ where: { companyId: company.id } });

      for (let i = 0; i < 10; i++) {
        const client = clients[i % clients.length];
        const amount = Math.round((Math.random() * 5000 + 500) * 100) / 100;
        const d = new Date();
        d.setDate(d.getDate() - (i * 7));

        await prisma.invoice.create({
          data: {
            invoiceNumber: `INV-${2024}-${String(i + 1).padStart(3, '0')}`,
            clientId: client.id,
            subtotal: amount,
            taxRate: 0,
            taxAmount: 0,
            total: amount,
            issueDate: d,
            dueDate: new Date(d.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days later
            status: ['Draft', 'Sent', 'Paid', 'Overdue'][i % 4],
            notes: `Invoice for services rendered - ${client.name}`,
            companyId: company.id
          }
        });
      }
    } else {
      console.log(`🧾 Found ${existingInvoices.length} existing invoices`);
    }

    // 8. Create expenses
    const existingExpenses = await prisma.expense.findMany({ where: { companyId: company.id } });
    if (existingExpenses.length === 0) {
      console.log('💰 Creating expenses...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const categories = await prisma.category.findMany({ where: { companyId: company.id } });
      const projects = await prisma.project.findMany({ where: { companyId: company.id } });

      const expenseData = [];
      const catNames = categories.map(c => c.name);

      for (let i = 0; i < 30; i++) {
        const cat = catNames[i % catNames.length];
        const amt = Math.round((Math.random() * 900 + 50) * 100) / 100;
        const d = new Date();
        d.setDate(d.getDate() - (i % 20));
        const employee = employees[i % employees.length];
        const project = projects[i % projects.length];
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
          projectId: project.id,
          companyId: company.id
        });
      }
      await prisma.expense.createMany({ data: expenseData });
    } else {
      console.log(`💰 Found ${existingExpenses.length} existing expenses`);
    }

    // 9. Create time entries
    const existingTimeEntries = await prisma.timeEntry.findMany({ where: { companyId: company.id } });
    if (existingTimeEntries.length === 0) {
      console.log('⏰ Creating time entries...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const projects = await prisma.project.findMany({ where: { companyId: company.id } });

      for (let i = 0; i < 50; i++) {
        const employee = employees[i % employees.length];
        const project = projects[i % projects.length];
        const d = new Date();
        d.setDate(d.getDate() - (i % 14));
        const hours = Math.round((Math.random() * 8 + 2) * 10) / 10;

        const startTime = new Date(d);
        startTime.setHours(9, 0, 0, 0); // Start at 9 AM
        const endTime = new Date(startTime);
        endTime.setHours(startTime.getHours() + Math.floor(hours), (hours % 1) * 60, 0, 0);
        
        await prisma.timeEntry.create({
          data: {
            employeeId: employee.id,
            projectId: project.id,
            date: d,
            startTime: startTime,
            endTime: endTime,
            hours: hours,
            description: `Work on ${project.name} - ${['Development', 'Design', 'Testing', 'Planning', 'Review'][i % 5]}`,
            category: ['Development', 'Design', 'Testing', 'Planning', 'Review'][i % 5],
            billable: true,
            approved: true,
            companyId: company.id
          }
        });
      }
    } else {
      console.log(`⏰ Found ${existingTimeEntries.length} existing time entries`);
    }

    // 10. Create integrations
    const existingIntegrations = await prisma.integration.findMany({ where: { companyId: company.id } });
    if (existingIntegrations.length === 0) {
      console.log('🔗 Creating integrations...');
      await prisma.integration.createMany({
        data: [
          { name: 'QuickBooks', type: 'accounting', status: 'Active', companyId: company.id },
          { name: 'Slack', type: 'communication', status: 'Active', companyId: company.id },
          { name: 'Google Workspace', type: 'productivity', status: 'Active', companyId: company.id },
        ]
      });
    } else {
      console.log(`🔗 Found ${existingIntegrations.length} existing integrations`);
    }

    console.log('🎉 Comprehensive staging database seeding completed successfully!');

    // Log summary
    const summary = {
      company: company.name,
      companyId: company.id,
      categories: await prisma.category.count({ where: { companyId: company.id } }),
      users: await prisma.user.count({ where: { companyId: company.id } }),
      employees: await prisma.employee.count({ where: { companyId: company.id } }),
      clients: await prisma.client.count({ where: { companyId: company.id } }),
      projects: await prisma.project.count({ where: { companyId: company.id } }),
      invoices: await prisma.invoice.count({ where: { companyId: company.id } }),
      expenses: await prisma.expense.count({ where: { companyId: company.id } }),
      timeEntries: await prisma.timeEntry.count({ where: { companyId: company.id } }),
      integrations: await prisma.integration.count({ where: { companyId: company.id } })
    };

    console.log('📊 Summary:', summary);

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

comprehensiveSeedStaging();
