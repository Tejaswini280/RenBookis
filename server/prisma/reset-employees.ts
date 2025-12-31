import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Resetting employees with proper hierarchy...');

  // Get company
  const company = await prisma.company.findFirst();
  if (!company) {
    console.log('❌ No company found');
    return;
  }

  // Delete existing employees (this will cascade to related records)
  console.log('🗑️ Deleting existing employees...');
  await prisma.employee.deleteMany({
    where: { companyId: company.id }
  });

  console.log('👨‍💼 Creating employees with hierarchy...');
  
  // Create CEO first (no manager)
  const ceo = await prisma.employee.create({
    data: {
      name: 'John Smith',
      email: 'john@acme.com',
      phone: '+1-555-0101',
      roleId: 'Admin',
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
      roleId: 'Manager',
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
    ] as any
  });

  console.log('✅ Employees created with hierarchy!');
  console.log('\n📊 Hierarchy Structure:');
  console.log('   CEO (John Smith)');
  console.log('   ├── Engineering Manager (Emma Wilson)');
  console.log('   │   └── Software Engineer (Mike Chen)');
  console.log('   ├── Senior Accountant (Sarah Johnson)');
  console.log('   └── Sales Representative (David Brown)');
}

main()
  .catch((e) => {
    console.error('❌ Failed to reset employees:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
