#!/usr/bin/env node

// Comprehensive script to seed the staging database with demo data
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://renbooks_staging_user:9Fr%3AkkJI%238%2C6%26nP%3Cmc2.@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?schema=public&sslmode=require'
    }
  }
});

async function seedStagingDatabase() {
  try {
    console.log('🌱 Starting comprehensive staging database seeding...');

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
          { name: 'Meals & Entertainment', type: 'Meals & Entertainment', budgetLimit: 3000, companyId: company.id },
          { name: 'Professional Development', type: 'Professional Development', budgetLimit: 5000, companyId: company.id },
          { name: 'Utilities', type: 'Utilities', budgetLimit: 4000, companyId: company.id },
        ] 
      });
    }
    console.log(`✅ Categories: ${existingCategories.length} existing, created ${8 - existingCategories.length} new`);

    // 3. Create integrations
    const existingIntegrations = await prisma.integration.findMany({ where: { companyId: company.id } });
    if (existingIntegrations.length === 0) {
      console.log('🔗 Creating integrations...');
      await prisma.integration.createMany({ 
        data: [
          { name: 'QuickBooks Online', type: 'Accounting', status: 'Disconnected', companyId: company.id },
          { name: 'Xero', type: 'Accounting', status: 'Disconnected', companyId: company.id },
          { name: 'Plaid', type: 'Banking', status: 'Disconnected', companyId: company.id },
          { name: 'Gusto', type: 'Payroll', status: 'Disconnected', companyId: company.id },
          { name: 'Stripe', type: 'Payment Processing', status: 'Connected', companyId: company.id },
          { name: 'Slack', type: 'Communication', status: 'Connected', companyId: company.id },
        ] 
      });
    }
    console.log(`✅ Integrations: ${existingIntegrations.length} existing, created ${6 - existingIntegrations.length} new`);

    // 4. Create users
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
    }
    // Ensure SuperAdmin exists regardless of prior users
    try {
      const hash = '$2a$10$C9b8iKn0r2cYw9yZ0T6o9OaLQEYtq2E9r7wN9H6kB2oKJwZp7J1Uu';
      await prisma.user.upsert({
        where: { email: 'rounie.samel@renbooks.ai' },
        update: { role: 'SuperAdmin', name: 'Rounie Samel', companyId: company.id },
        create: { email: 'rounie.samel@renbooks.ai', name: 'Rounie Samel', role: 'SuperAdmin', password: hash, companyId: company.id }
      });
      console.log('✅ Ensured SuperAdmin user rounie.samel@renbooks.ai exists');
    } catch (e) {
      console.error('❌ Failed to upsert SuperAdmin user on staging:', e?.message || e);
    }
    console.log(`✅ Users: ${existingUsers.length} existing, created ${4 - existingUsers.length} new`);

    // 5. Create clients
    const existingClients = await prisma.client.findMany({ where: { companyId: company.id } });
    if (existingClients.length === 0) {
      console.log('🏢 Creating clients...');
      await prisma.client.createMany({ 
        data: [
          { name: 'Acme Corporation', email: 'billing@acme.com', phone: '+1-555-0123', address: '456 Client Ave, New York, NY 10001', taxId: '98-7654321', paymentTerms: 30, status: 'Active', totalBilled: 25000, totalPaid: 20000, companyId: company.id },
          { name: 'TechStart Inc.', email: 'finance@techstart.com', phone: '+1-555-0456', address: '789 Startup Blvd, San Francisco, CA 94102', taxId: '87-6543210', paymentTerms: 15, status: 'Active', totalBilled: 15000, totalPaid: 12000, companyId: company.id },
          { name: 'Global Solutions LLC', email: 'accounts@globalsolutions.com', phone: '+1-555-0789', address: '321 Corporate Dr, Chicago, IL 60601', taxId: '76-5432109', paymentTerms: 45, status: 'Active', totalBilled: 35000, totalPaid: 30000, companyId: company.id },
        ] 
      });
    }
    console.log(`✅ Clients: ${existingClients.length} existing, created ${3 - existingClients.length} new`);

    // 6. Create employees with hierarchy
    const existingEmployees = await prisma.employee.findMany({ where: { companyId: company.id } });
    if (existingEmployees.length === 0) {
      console.log('👨‍💼 Creating employees with hierarchy...');
      
      // Create CEO first (no manager)
      const ceo = await prisma.employee.create({
        data: {
          name: 'John Smith',
          email: 'john@acme.com',
          phone: '+1-555-0101',
          role: 'Admin',
          department: 'Management',
          position: 'CEO',
          salary: 150000,
          hireDate: new Date('2022-01-15'),
          status: 'Active',
          companyId: company.id
        }
      });

      // Create Engineering Manager (reports to CEO)
      const engineeringManager = await prisma.employee.create({
        data: {
          name: 'Emma Wilson',
          email: 'emma@acme.com',
          phone: '+1-555-0104',
          role: 'Manager',
          department: 'Engineering',
          position: 'Engineering Manager',
          salary: 135000,
          hireDate: new Date('2022-09-05'),
          status: 'Active',
          managerId: ceo.id,
          companyId: company.id
        }
      });

      // Create other employees
      await prisma.employee.createMany({
        data: [
          {
            name: 'Sarah Johnson',
            email: 'sarah@acme.com',
            phone: '+1-555-0102',
            role: 'Accountant',
            department: 'Finance',
            position: 'Senior Accountant',
            salary: 90000,
            hireDate: new Date('2023-03-01'),
            status: 'Active',
            managerId: ceo.id, // Reports to CEO
            companyId: company.id
          },
          {
            name: 'Mike Chen',
            email: 'mike@acme.com',
            phone: '+1-555-0103',
            role: 'Employee',
            department: 'Engineering',
            position: 'Software Engineer',
            salary: 120000,
            hireDate: new Date('2023-06-10'),
            status: 'Active',
            managerId: engineeringManager.id, // Reports to Engineering Manager
            companyId: company.id
          },
          {
            name: 'David Brown',
            email: 'david@acme.com',
            phone: '+1-555-0105',
            role: 'Employee',
            department: 'Sales',
            position: 'Sales Representative',
            salary: 75000,
            hireDate: new Date('2023-08-20'),
            status: 'Active',
            managerId: ceo.id, // Reports to CEO
            companyId: company.id
          }
        ]
      });
    }
    console.log(`✅ Employees: ${existingEmployees.length} existing, created ${5 - existingEmployees.length} new`);

    // 7. Create projects
    const existingProjects = await prisma.project.findMany({ where: { companyId: company.id } });
    if (existingProjects.length === 0) {
      console.log('📋 Creating projects...');
      const acme = await prisma.client.findFirst({ where: { name: 'Acme Corporation', companyId: company.id } });
      const john = await prisma.employee.findFirst({ where: { name: 'John Smith', companyId: company.id } });
      
      await prisma.project.createMany({ 
        data: [
          { name: 'Website Redesign', description: 'Complete overhaul of company website with modern design and improved UX', startDate: new Date('2024-01-01'), endDate: new Date('2024-06-30'), status: 'Active', budget: 50000, clientId: acme?.id, managerId: john?.id, companyId: company.id },
          { name: 'Mobile App Development', description: 'iOS and Android app development for client with backend integration', startDate: new Date('2024-03-01'), endDate: new Date('2024-12-31'), status: 'Active', budget: 100000, clientId: acme?.id, managerId: john?.id, companyId: company.id },
          { name: 'E-commerce Platform', description: 'Full-featured e-commerce platform with payment processing', startDate: new Date('2024-05-01'), endDate: new Date('2025-02-28'), status: 'Planning', budget: 75000, clientId: acme?.id, managerId: john?.id, companyId: company.id },
        ] 
      });
    }
    console.log(`✅ Projects: ${existingProjects.length} existing, created ${3 - existingProjects.length} new`);

    // 8. Create project assignments
    const existingAssignments = await prisma.projectAssignment.findMany({ 
      where: { 
        project: { companyId: company.id } 
      } 
    });
    if (existingAssignments.length === 0) {
      console.log('👥 Creating project assignments...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const projects = await prisma.project.findMany({ where: { companyId: company.id } });
      
      const assignmentData = [];
      
      projects.forEach((project, pIdx) => {
        employees.forEach((employee, eIdx) => {
          if (pIdx === eIdx || (pIdx + 1) % employees.length === eIdx) {
            assignmentData.push({
              projectId: project.id,
              employeeId: employee.id,
              role: ['Developer', 'Designer', 'Manager', 'Tester', 'Analyst'][eIdx % 5],
              startDate: project.startDate,
              endDate: project.endDate,
              allocation: Math.round((Math.random() * 50 + 50) * 100) / 100, // 50-100%
              hourlyRate: Number(employee.salary) / 2080, // Annual salary / hours per year
            });
          }
        });
      });
      
      if (assignmentData.length > 0) {
        await prisma.projectAssignment.createMany({ data: assignmentData });
      }
    }
    console.log(`✅ Project Assignments: ${existingAssignments.length} existing, created ${assignmentData?.length || 0} new`);

    // 9. Create expenses
    const existingExpenses = await prisma.expense.findMany({ where: { companyId: company.id } });
    if (existingExpenses.length === 0) {
      console.log('💰 Creating expenses...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const categories = await prisma.category.findMany({ where: { companyId: company.id } });
      const projects = await prisma.project.findMany({ where: { companyId: company.id } });
      
      const expenseData = [];
      const catNames = categories.map(c => c.name);
      
      for (let i = 0; i < 50; i++) {
        const cat = catNames[i % catNames.length];
        const amt = Math.round((Math.random() * 900 + 50) * 100) / 100;
        const d = new Date(); 
        d.setDate(d.getDate() - (i % 30));
        const employee = employees[i % employees.length];
        const project = projects[i % projects.length];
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
          status: status, 
          receiptUrl: i % 3 === 0 ? `https://receipts.example.com/receipt-${i+1}.pdf` : null,
          employeeId: employee.id, 
          employeeName: employee.name, 
          projectId: project?.id,
          paymentMethod: ['Company Card', 'Personal Card', 'Cash', 'Bank Transfer'][i % 4],
          notes: i % 4 === 0 ? 'Additional notes for this expense' : null,
          companyId: company.id 
        });
      }
      await prisma.expense.createMany({ data: expenseData });
    }
    console.log(`✅ Expenses: ${existingExpenses.length} existing, created ${50 - existingExpenses.length} new`);

    // 10. Create invoices
    const existingInvoices = await prisma.invoice.findMany({ where: { companyId: company.id } });
    if (existingInvoices.length === 0) {
      console.log('📄 Creating invoices...');
      const acme = await prisma.client.findFirst({ where: { name: 'Acme Corporation', companyId: company.id } });
      const tech = await prisma.client.findFirst({ where: { name: 'TechStart Inc.', companyId: company.id } });
      
      const inv1 = await prisma.invoice.create({ 
        data: {
          invoiceNumber: 'INV-2025-001', 
          clientId: acme.id, 
          issueDate: new Date(), 
          dueDate: new Date(Date.now() + 30*24*60*60*1000), 
          subtotal: 8400, 
          taxRate: 8.5, 
          taxAmount: 714, 
          total: 9114, 
          status: 'Sent', 
          paymentMethod: 'Bank Transfer',
          notes: 'Payment due within 30 days',
          companyId: company.id,
          items: { 
            create: [ 
              { description: 'Web Development Services', quantity: 40, rate: 150, amount: 6000 }, 
              { description: 'UI/UX Design', quantity: 20, rate: 120, amount: 2400 } 
            ] 
          }
        } 
      });
      
      await prisma.invoice.create({ 
        data: {
          invoiceNumber: 'INV-2025-002', 
          clientId: tech.id, 
          issueDate: new Date(), 
          dueDate: new Date(Date.now() + 15*24*60*60*1000), 
          subtotal: 5000, 
          taxRate: 8.5, 
          taxAmount: 425, 
          total: 5425, 
          status: 'Paid', 
          paidDate: new Date(), 
          paymentMethod: 'Credit Card',
          notes: 'Payment received on time',
          companyId: company.id,
          items: { 
            create: [ 
              { description: 'Monthly Consulting', quantity: 1, rate: 5000, amount: 5000 } 
            ] 
          }
        } 
      });
    }
    console.log(`✅ Invoices: ${existingInvoices.length} existing, created ${2 - existingInvoices.length} new`);

    // 11. Create bill payments
    const existingBills = await prisma.billPayment.findMany({ where: { companyId: company.id } });
    if (existingBills.length === 0) {
      console.log('💳 Creating bill payments...');
      const vendors = ['Office Supplies Co.', 'Cloud Services Inc.', 'Legal Services LLC', 'Cleaning Services', 'IT Support', 'Marketing Agency', 'Insurance Provider'];
      const billData = [];
      
      for (let i = 0; i < 20; i++) {
        const vendorName = vendors[i % vendors.length];
        const amount = Math.round((Math.random() * 1200 + 100) * 100) / 100;
        const due = new Date(); 
        due.setDate(due.getDate() + (i % 12) - 6);
        const statuses = ['Pending', 'Paid', 'Overdue', 'Cancelled'];
        const status = statuses[i % statuses.length];
        
        billData.push({ 
          vendorId: `v${i+1}`, 
          vendorName, 
          amount, 
          dueDate: due, 
          description: `${vendorName} bill #${i+1} - ${['Monthly service', 'Equipment purchase', 'Legal consultation', 'Cleaning service', 'IT support'][i % 5]}`, 
          category: ['Operating', 'Equipment', 'Professional Services', 'Utilities', 'Insurance'][i % 5], 
          status: status, 
          paymentDate: status === 'Paid' ? new Date() : null, 
          paymentMethod: status === 'Paid' ? ['Bank Transfer', 'Credit Card', 'Check'][i % 3] : null, 
          companyId: company.id 
        });
      }
      await prisma.billPayment.createMany({ data: billData });
    }
    console.log(`✅ Bill Payments: ${existingBills.length} existing, created ${20 - existingBills.length} new`);

    // 12. Create recurring expenses
    const existingRecurring = await prisma.recurringExpense.findMany({ where: { companyId: company.id } });
    if (existingRecurring.length === 0) {
      console.log('🔄 Creating recurring expenses...');
      await prisma.recurringExpense.createMany({ 
        data: [
          { amount: 299.99, currency: 'USD', fxRate: 1, category: 'Software', description: 'Adobe Creative Cloud', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 7*24*60*60*1000), companyId: company.id },
          { amount: 50, currency: 'USD', fxRate: 1, category: 'Office Supplies', description: 'Water delivery', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 14*24*60*60*1000), companyId: company.id },
          { amount: 1500, currency: 'USD', fxRate: 1, category: 'Utilities', description: 'Office rent', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 1*24*60*60*1000), companyId: company.id },
          { amount: 200, currency: 'USD', fxRate: 1, category: 'Utilities', description: 'Internet service', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 5*24*60*60*1000), companyId: company.id },
          { amount: 150, currency: 'USD', fxRate: 1, category: 'Software', description: 'Slack Pro subscription', cadence: 'MONTHLY', nextRunDate: new Date(Date.now() + 10*24*60*60*1000), companyId: company.id },
          { amount: 500, currency: 'USD', fxRate: 1, category: 'Professional Development', description: 'Team training subscription', cadence: 'QUARTERLY', nextRunDate: new Date(Date.now() + 30*24*60*60*1000), companyId: company.id },
        ] 
      });
    }
    console.log(`✅ Recurring Expenses: ${existingRecurring.length} existing, created ${6 - existingRecurring.length} new`);

    // 13. Create leave requests
    const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
    const existingLeaves = await prisma.leaveRequest.findMany({ 
      where: { 
        employeeId: { 
          in: employees.map(e => e.id) 
        } 
      } 
    });
    if (existingLeaves.length === 0) {
      console.log('🏖️ Creating leave requests...');
      const leaveData = [];
      
      employees.slice(0, 3).forEach((emp, idx) => {
        const start = new Date(); 
        start.setDate(start.getDate() + (idx + 1));
        const end = new Date(start); 
        end.setDate(start.getDate() + 2);
        
        leaveData.push({ 
          employeeId: emp.id, 
          employeeName: emp.name, 
          type: ['Vacation', 'Sick Leave', 'Personal'][idx], 
          startDate: start, 
          endDate: end, 
          days: 3, 
          reason: ['Family trip', 'Medical appointment', 'Personal matters'][idx], 
          status: ['Pending', 'Approved', 'Rejected'][idx] 
        });
      });
      
      await prisma.leaveRequest.createMany({ data: leaveData });
    }
    console.log(`✅ Leave Requests: ${existingLeaves.length} existing, created ${3 - existingLeaves.length} new`);

    // 14. Create time entries
    const existingTimeEntries = await prisma.timeEntry.findMany({ where: { companyId: company.id } });
    if (existingTimeEntries.length === 0) {
      console.log('⏰ Creating time entries...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const projects = await prisma.project.findMany({ where: { companyId: company.id } });
      
      if (employees.length > 0 && projects.length > 0) {
        const timeData = [];
        
        for (let i = 0; i < 50; i++) {
          const emp = employees[i % employees.length];
          const proj = projects[i % projects.length];
          const date = new Date(); 
          date.setDate(date.getDate() - (i % 14));
          const startTime = new Date(date); 
          startTime.setHours(9, 0, 0, 0);
          const endTime = new Date(date); 
          endTime.setHours(17, 0, 0, 0);
          
          timeData.push({
            employeeId: emp.id,
            projectId: proj.id,
            date,
            startTime,
            endTime,
            hours: 8,
            description: `Work on ${proj.name} - ${['Development', 'Design', 'Testing', 'Documentation', 'Meeting'][i % 5]}`,
            category: ['Development', 'Design', 'Testing', 'Documentation', 'Meeting'][i % 5],
            billable: true,
            approved: true,
            companyId: company.id
          });
        }
        
        await prisma.timeEntry.createMany({ data: timeData });
      }
    }
    console.log(`✅ Time Entries: ${existingTimeEntries.length} existing, created ${50 - existingTimeEntries.length} new`);

    // 15. Create payroll entries
    const existingPayroll = await prisma.payroll.findMany({ where: { employeeId: { in: employees.map(e => e.id) } } });
    if (existingPayroll.length === 0) {
      console.log('💰 Creating payroll entries...');
      const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
      const payrollData = [];
      
      employees.forEach((emp, idx) => {
        // Convert Decimal to number for calculations
        const baseSalary = Number(emp.salary);
        const grossPay = baseSalary / 12; // Monthly
        const taxRate = 0.25; // 25% tax rate
        const taxAmount = grossPay * taxRate;
        const insurance = grossPay * 0.05; // 5% insurance
        const retirement = grossPay * 0.06; // 6% retirement
        const other = grossPay * 0.02; // 2% other deductions
        const netPay = grossPay - taxAmount - insurance - retirement - other;
        
        payrollData.push({
          employeeId: emp.id,
          employeeName: emp.name,
          period: '2024-12',
          grossPay: grossPay,
          taxes: taxAmount,
          insurance: insurance,
          retirement: retirement,
          other: other,
          netPay: netPay,
          status: 'Paid',
          payDate: new Date()
        });
      });
      
      await prisma.payroll.createMany({ data: payrollData });
    }
    console.log(`✅ Payroll: ${existingPayroll.length} existing, created ${employees.length - existingPayroll.length} new`);

    console.log('🎉 Comprehensive staging database seeding completed successfully!');
    
    // Log summary
    const summary = {
      company: company.name,
      categories: await prisma.category.count({ where: { companyId: company.id } }),
      users: await prisma.user.count({ where: { companyId: company.id } }),
      employees: await prisma.employee.count({ where: { companyId: company.id } }),
      clients: await prisma.client.count({ where: { companyId: company.id } }),
      projects: await prisma.project.count({ where: { companyId: company.id } }),
      projectAssignments: await prisma.projectAssignment.count({ where: { project: { companyId: company.id } } }),
      expenses: await prisma.expense.count({ where: { companyId: company.id } }),
      invoices: await prisma.invoice.count({ where: { companyId: company.id } }),
      billPayments: await prisma.billPayment.count({ where: { companyId: company.id } }),
      recurringExpenses: await prisma.recurringExpense.count({ where: { companyId: company.id } }),
      leaveRequests: await prisma.leaveRequest.count({ where: { employeeId: { in: employees.map(e => e.id) } } }),
      timeEntries: await prisma.timeEntry.count({ where: { companyId: company.id } }),
      payroll: await prisma.payroll.count({ where: { employeeId: { in: employees.map(e => e.id) } } }),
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

seedStagingDatabase();
