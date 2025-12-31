import { PrismaClient } from '@prisma/client';
import { seedPermissions } from './seeds/permissions.seed.js';
import { seedRBACRoles } from './seeds/rbac-roles.seed.js';
import { seedAIPlatform } from './seeds/ai-platform.seed.js';

const prisma = new PrismaClient();

async function main() {
  // seed a default company + integrations if empty (supports deterministic fixtures)
  const deterministic = process.env.DETERMINISTIC === 'true';
  let company = deterministic ? await prisma.company.findFirst({ where: { name: 'Fixture Co' } }) : await prisma.company.findFirst();
  if (!company) {
    company = await prisma.company.create({ data: { name: deterministic ? 'Fixture Co' : 'Acme Corporation', taxId: '12-3456789', address: '123 Business St' } });
  }

  // Seed permissions and RBAC roles first
  await seedPermissions(prisma, company.id);
  await seedRBACRoles(prisma, company.id);
  const existing = await prisma.integration.findMany({ where: { companyId: company.id } });
  if (existing.length === 0) {
    await prisma.integration.createMany({ data: [
      {
        name: 'QuickBooks Online',
        provider: 'quickbooks',
        category: 'Accounting',
        status: 'inactive',
        config: {},
        companyId: company.id
      },
      {
        name: 'Xero',
        provider: 'xero',
        category: 'Accounting',
        status: 'inactive',
        config: {},
        companyId: company.id
      },
      {
        name: 'Plaid',
        provider: 'plaid',
        category: 'Banking',
        status: 'inactive',
        config: {},
        companyId: company.id
      },
      {
        name: 'Gusto',
        provider: 'gusto',
        category: 'Payroll',
        status: 'inactive',
        config: {},
        companyId: company.id
      },
    ] });
  }

  const users = await prisma.user.findMany({ where: { companyId: company.id } });
  if (users.length === 0) {
    // Get role IDs
    const adminRole = await prisma.rBACRole.findFirst({ where: { name: 'Administrator', companyId: company.id } });
    const accountantRole = await prisma.rBACRole.findFirst({ where: { name: 'Accountant', companyId: company.id } });
    const employeeRole = await prisma.rBACRole.findFirst({ where: { name: 'Employee', companyId: company.id } });
    const managerRole = await prisma.rBACRole.findFirst({ where: { name: 'Manager', companyId: company.id } });
    const superAdminRole = await prisma.rBACRole.findFirst({ where: { name: 'Super Administrator', companyId: company.id } });

    // password: demo123
    const hash = '$2a$12$SpJNBTFLdAoanaxSzneiye0zeFDZH/36z3cqGR3o.R7LCFY65Ijyi';
    await prisma.user.createMany({ data: [
      { email: deterministic ? 'fixture.admin@renbooks.com' : 'admin@renbooks.com', name: 'Rounie Admin', roleId: adminRole?.id, password: hash, companyId: company.id, isSuperAdmin: false },
      { email: deterministic ? 'fixture.accountant@renbooks.com' : 'accountant@renbooks.com', name: 'Sarah Johnson', roleId: accountantRole?.id, password: hash, companyId: company.id, isSuperAdmin: false },
      { email: deterministic ? 'fixture.employee@renbooks.com' : 'employee@renbooks.com', name: 'Mike Chen', roleId: employeeRole?.id, password: hash, companyId: company.id, isSuperAdmin: false },
      { email: deterministic ? 'fixture.manager@renbooks.com' : 'manager@renbooks.com', name: 'Emma Wilson', roleId: managerRole?.id, password: hash, companyId: company.id, isSuperAdmin: false },
      { email: 'rounie.samel@renbooks.ai', name: 'Rounie Samel', roleId: superAdminRole?.id, password: hash, companyId: company.id, isSuperAdmin: true },
    ].filter(user => user.roleId) }); // Only create users with valid role IDs
  }

  const clients = await prisma.client.findMany({ where: { companyId: company.id } });
  if (clients.length === 0) {
    await prisma.client.createMany({ data: [
      { name: 'Acme Corporation', email: 'billing@acme.com', paymentTerms: 30, status: 'Active', totalBilled: 0, totalPaid: 0, companyId: company.id },
      { name: 'TechStart Inc.', email: 'finance@techstart.com', paymentTerms: 15, status: 'Active', totalBilled: 0, totalPaid: 0, companyId: company.id },
    ] });
  }

  // Create employees first
  const employees = await prisma.employee.findMany({ where: { companyId: company.id } });
  if (employees.length === 0) {
    // Get role IDs for employees
    const adminRole = await prisma.rBACRole.findFirst({ where: { name: 'Administrator', companyId: company.id } });
    const accountantRole = await prisma.rBACRole.findFirst({ where: { name: 'Accountant', companyId: company.id } });
    const employeeRole = await prisma.rBACRole.findFirst({ where: { name: 'Employee', companyId: company.id } });
    const managerRole = await prisma.rBACRole.findFirst({ where: { name: 'Manager', companyId: company.id } });

    await prisma.employee.createMany({ data: [
      { name: 'John Smith', email: 'john@acme.com', roleId: adminRole?.id, department: 'Management', position: 'CEO', salary: 150000, hireDate: new Date('2022-01-15'), status: 'Active', companyId: company.id },
      { name: 'Sarah Johnson', email: 'sarah@acme.com', roleId: accountantRole?.id, department: 'Finance', position: 'Senior Accountant', salary: 90000, hireDate: new Date('2023-03-01'), status: 'Active', companyId: company.id },
      { name: 'Mike Chen', email: 'mike@acme.com', roleId: employeeRole?.id, department: 'Engineering', position: 'Software Engineer', salary: 120000, hireDate: new Date('2023-06-10'), status: 'Active', companyId: company.id },
      { name: 'Emma Wilson', email: 'emma@acme.com', roleId: managerRole?.id, department: 'Engineering', position: 'Engineering Manager', salary: 135000, hireDate: new Date('2022-09-05'), status: 'Active', companyId: company.id },
    ].filter(emp => emp.roleId) });
  }

  // Get employees for expense creation
  const existingEmployees = await prisma.employee.findMany({ where: { companyId: company.id } });

  const expenses = await prisma.expense.findMany({ where: { companyId: company.id } });
  if (expenses.length === 0 && existingEmployees.length > 0) {
    // Use upsert to handle existing categories gracefully
    const categories = [
      { name: 'Travel', type: 'Travel' },
      { name: 'Office Supplies', type: 'Office Supplies' },
      { name: 'Marketing', type: 'Marketing' },
      { name: 'Software', type: 'Software' },
      { name: 'Equipment', type: 'Equipment' },
    ];

    for (const cat of categories) {
      await prisma.category.upsert({
        where: { companyId_name: { companyId: company.id, name: cat.name } },
        update: {},
        create: { ...cat, companyId: company.id },
      });
    }
    const many: any[] = [];
    const cats = ['Travel','Office Supplies','Marketing','Software','Equipment'];
    for (let i = 0; i < (deterministic ? 5 : 30); i++) {
      const cat = cats[i % cats.length];
      const amt = deterministic ? 100 + i : Math.round((Math.random() * 900 + 50) * 100) / 100;
      const d = deterministic ? new Date(`2024-01-${String(10 + i).padStart(2,'0')}T00:00:00.000Z`) : new Date();
      if (!deterministic) d.setDate(d.getDate() - (i % 20));
      const employee = existingEmployees[i % existingEmployees.length];
      many.push({ 
        amount: amt, 
        amountBase: amt, 
        currency: 'USD', 
        fxRate: 1, 
        category: cat, 
        description: `${cat} expense #${i+1}`, 
        date: d, 
        status: (i % 3 === 0 ? 'Pending' : 'Approved'), 
        employeeId: employee.id, 
        employeeName: employee.name, 
        companyId: company.id 
      });
    }
    await prisma.expense.createMany({ data: many as any });
  }

  const invoices = await prisma.invoice.findMany({ where: { companyId: company.id } });
  if (invoices.length === 0) {
    const acme = await prisma.client.findFirst({ where: { name: 'Acme Corporation', companyId: company.id } });
    const tech = await prisma.client.findFirst({ where: { name: 'TechStart Inc.', companyId: company.id } });
    const inv1 = await prisma.invoice.create({ data: {
      invoiceNumber: 'INV-2025-001', clientId: acme!.id, issueDate: new Date(), dueDate: new Date(Date.now() + 30*24*60*60*1000), subtotal: 8400, taxRate: 8.5, taxAmount: 714, total: 9114, status: 'Sent', companyId: company.id,
      items: { create: [ { description: 'Web Development Services', quantity: 40, rate: 150, amount: 6000 }, { description: 'UI/UX Design', quantity: 20, rate: 120, amount: 2400 } ] }
    } });
    await prisma.invoice.create({ data: {
      invoiceNumber: 'INV-2025-002', clientId: tech!.id, issueDate: new Date(), dueDate: new Date(Date.now() + 15*24*60*60*1000), subtotal: 5000, taxRate: 8.5, taxAmount: 425, total: 5425, status: 'Paid', paidDate: new Date(), companyId: company.id,
      items: { create: [ { description: 'Monthly Consulting', quantity: 1, rate: 5000, amount: 5000 } ] }
    } });
  }

  // Leave Requests
  const anyEmp = await prisma.employee.findFirst({ where: { companyId: company.id } });
  if (anyEmp) {
    const leaves = await prisma.leaveRequest.count({ where: { employeeId: anyEmp.id } });
    if (leaves === 0) {
      const empsAll = await prisma.employee.findMany({ where: { companyId: company.id } });
      const reqs: any[] = [];
      empsAll.slice(0, 3).forEach((emp, idx) => {
        const start = new Date(); start.setDate(start.getDate() + (idx + 1));
        const end = new Date(start); end.setDate(start.getDate() + 2);
        reqs.push({ employeeId: emp.id, employeeName: emp.name, type: 'Vacation', startDate: start, endDate: end, days: 3, reason: 'Family trip', status: 'Pending', companyId: company.id });
      });
      await prisma.leaveRequest.createMany({ data: reqs });
    }
  }

  // Projects
  const projects = await prisma.project.findMany({ where: { companyId: company.id } });
  if (projects.length === 0) {
    const acme = await prisma.client.findFirst({ where: { name: 'Acme Corporation', companyId: company.id } });
    const john = await prisma.employee.findFirst({ where: { name: 'John Smith', companyId: company.id } });
    
    await prisma.project.createMany({ data: [
      { name: 'Website Redesign', description: 'Complete overhaul of company website', startDate: new Date('2024-01-01'), endDate: new Date('2024-06-30'), status: 'Active', budget: 50000, clientId: acme?.id, managerId: john?.id, companyId: company.id },
      { name: 'Mobile App Development', description: 'iOS and Android app for client', startDate: new Date('2024-03-01'), endDate: new Date('2024-12-31'), status: 'Active', budget: 100000, clientId: acme?.id, managerId: john?.id, companyId: company.id },
    ] as any });
  }

  // Time Entries
  const timeEntries = await prisma.timeEntry.findMany({ where: { companyId: company.id } });
  if (timeEntries.length === 0) {
    const empsAll = await prisma.employee.findMany({ where: { companyId: company.id } });
    const projs = await prisma.project.findMany({ where: { companyId: company.id } });
    
    if (empsAll.length > 0 && projs.length > 0) {
      const entries: any[] = [];
      for (let i = 0; i < 20; i++) {
        const emp = empsAll[i % empsAll.length];
        const proj = projs[i % projs.length];
        const date = new Date(); date.setDate(date.getDate() - (i % 10));
        const startTime = new Date(date); startTime.setHours(9, 0, 0, 0);
        const endTime = new Date(date); endTime.setHours(17, 0, 0, 0);
        
        entries.push({
          employeeId: emp.id,
          projectId: proj.id,
          date,
          startTime,
          endTime,
          hours: 8,
          description: `Work on ${proj.name}`,
          category: 'Development',
          billable: true,
          approved: true,
          companyId: company.id
        });
      }
      await prisma.timeEntry.createMany({ data: entries });
    }
  }

  // Seed AI Platform data
  await seedAIPlatform(prisma);

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


