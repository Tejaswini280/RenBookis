import { PrismaClient } from '@prisma/client';

export async function seedEmployees(prisma: PrismaClient, companyId: string) {
  // console.log('👨‍💼 Seeding employees with hierarchy...');

  const existingEmployees = await prisma.employee.findMany({ where: { companyId } });
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    throw new Error(`Company ${companyId} not found`);
  }

  // For Tesseract AI (test company), create 50+ employees instead of 5
  const isTesseractAI = company.name === 'Tesseract AI';
  const employeeCount = isTesseractAI ? 52 : 5;

  if (existingEmployees.length < employeeCount) {
    // Get role IDs
    const adminRole = await prisma.rBACRole.findFirst({
      where: { companyId, name: 'Administrator' }
    });
    const managerRole = await prisma.rBACRole.findFirst({
      where: { companyId, name: 'Manager' }
    });
    const accountantRole = await prisma.rBACRole.findFirst({
      where: { companyId, name: 'Accountant' }
    });
    const employeeRole = await prisma.rBACRole.findFirst({
      where: { companyId, name: 'Employee' }
    });

    // Get company info for company-specific data
    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      throw new Error(`Company ${companyId} not found`);
    }

    // Get company-specific data
    const getCompanyData = (companyName: string, domain: string) => {
      switch (companyName) {
        case 'RenBooks':
          return {
            ceoName: 'Prashant Bhatt',
            ceoEmail: 'prashant.bhatt@renbooks.com',
            currency: 'USD',
            ceoSalary: 150000
          };
        case 'Renaissa AI Labs Pvt LTD.':
          return {
            ceoName: 'Prashant Bhatt',
            ceoEmail: 'prashant.bhatt@renaissa.ai',
            currency: 'INR',
            ceoSalary: 2000000
          };
        case 'Tesseract AI':
          return {
            ceoName: 'Rounie Samel',
            ceoEmail: 'rounie.samel@tesseract.ai',
            currency: 'GBP',
            ceoSalary: 120000
          };
        case 'BridgePoint Solutions':
          return {
            ceoName: 'Prashant Bhatt',
            ceoEmail: 'prashant.bhatt@bridgepoint.com',
            currency: 'AUD',
            ceoSalary: 180000
          };
        default:
          return {
            ceoName: 'CEO',
            ceoEmail: `ceo@${domain}`,
            currency: 'USD',
            ceoSalary: 150000
          };
      }
    };

    const companyData = getCompanyData(company.name, company.domain || '');

    // Create CEO first (no manager)
    const ceo = await prisma.employee.upsert({
      where: {
        companyId_email: {
          companyId,
          email: companyData.ceoEmail
        }
      },
      update: {
        name: companyData.ceoName,
        phone: '+1-555-0101',
        roleId: adminRole?.id,
        department: 'Management',
        position: 'CEO',
        salary: companyData.ceoSalary,
        hireDate: new Date('2022-01-15'),
        status: 'Active',
      },
      create: {
        name: companyData.ceoName,
        email: companyData.ceoEmail,
        phone: '+1-555-0101',
        roleId: adminRole?.id,
        department: 'Management',
        position: 'CEO',
        salary: companyData.ceoSalary,
        hireDate: new Date('2022-01-15'),
        status: 'Active',
        companyId,
        // Emergency Contact
        emergencyContactName: 'Jane Smith',
        emergencyContactPhone: '+1-555-9999',
        emergencyContactRelationship: 'Spouse',
        emergencyContactEmail: 'jane.smith@email.com',
        emergencyContactAddress: '123 Home St, San Francisco, CA 94105',
        // Benefits
        healthInsurance: true,
        retirement401k: true,
        paidTimeOff: 25,
        // Personal Information
        dateOfBirth: new Date('1985-03-15'),
        nationality: 'US',
        maritalStatus: 'Married',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94105',
        country: 'USA'
      }
    });

    // Create Engineering Manager (reports to CEO)
    const engineeringManager = await prisma.employee.upsert({
      where: {
        companyId_email: {
          companyId,
          email: `emma.wilson@${company.domain}`
        }
      },
      update: {
        name: 'Emma Wilson',
        phone: '+1-555-0104',
        roleId: managerRole?.id,
        department: 'Engineering',
        position: 'Engineering Manager',
        salary: companyData.currency === 'INR' ? 1800000 : companyData.currency === 'GBP' ? 95000 : companyData.currency === 'AUD' ? 140000 : 135000,
        hireDate: new Date('2022-09-05'),
      },
      create: {
        name: 'Emma Wilson',
        email: `emma.wilson@${company.domain}`,
        phone: '+1-555-0104',
        roleId: managerRole?.id,
        department: 'Engineering',
        position: 'Engineering Manager',
        salary: companyData.currency === 'INR' ? 1800000 : companyData.currency === 'GBP' ? 95000 : companyData.currency === 'AUD' ? 140000 : 135000,
        hireDate: new Date('2022-09-05'),
        status: 'Active',
        managerId: ceo.id,
        companyId,
        // Emergency Contact
        emergencyContactName: 'Robert Wilson',
        emergencyContactPhone: '+1-555-8888',
        emergencyContactRelationship: 'Father',
        emergencyContactEmail: 'robert.wilson@email.com',
        emergencyContactAddress: '456 Family Ave, San Francisco, CA 94105',
        // Benefits
        healthInsurance: true,
        retirement401k: true,
        paidTimeOff: 22,
        // Personal Information
        dateOfBirth: new Date('1990-07-22'),
        nationality: 'US',
        maritalStatus: 'Single',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94105',
        country: 'USA'
      }
    });

    // Create other employees with company-specific data
    const getEmployeeData = (baseData: any, companyData: any) => ({
      ...baseData,
      email: baseData.email.replace('@acme.com', `@${company.domain}`),
      salary: companyData.currency === 'INR' ? baseData.salary * 83 :
              companyData.currency === 'GBP' ? Math.round(baseData.salary * 0.78) :
              companyData.currency === 'AUD' ? Math.round(baseData.salary * 1.35) :
              baseData.salary
    });

    // Create additional employees for Tesseract AI
    const additionalEmployeeData: any[] = [];
    if (isTesseractAI) {
      const firstNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Ivy', 'Jack',
                         'Kate', 'Liam', 'Mia', 'Noah', 'Olivia', 'Peter', 'Quinn', 'Ryan', 'Sophia', 'Tyler'];
      const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
                        'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];
      const departments = ['Engineering', 'Finance', 'HR', 'Sales', 'Marketing', 'Operations'];
      const positions = ['Software Engineer', 'Accountant', 'HR Specialist', 'Sales Rep', 'Marketing Manager', 'Operations Lead'];

      for (let i = 0; i < 20; i++) {
        const firstName = firstNames[i % firstNames.length];
        const lastName = lastNames[Math.floor(i / firstNames.length)];
        const dept = departments[i % departments.length];
        const pos = positions[i % positions.length];
        const salary = dept === 'Engineering' ? 110000 : dept === 'Finance' ? 85000 : dept === 'HR' ? 70000 : dept === 'Sales' ? 65000 : dept === 'Marketing' ? 75000 : 80000;

        additionalEmployeeData.push({
          name: `${firstName} ${lastName}`,
          email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${company.domain}`,
          phone: `+44-20-${String(7000000000 + i).slice(-9)}`,
          roleId: employeeRole?.id,
          department: dept,
          position: pos,
          salary: Math.round(salary * (companyData.currency === 'GBP' ? 0.78 : 1)),
          hireDate: new Date(2023, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
          status: 'Active',
          managerId: dept === 'Engineering' ? engineeringManager.id : ceo.id,
          companyId,
          // Emergency Contact
          emergencyContactName: `${firstName} ${lastName} Contact`,
          emergencyContactPhone: `+44-20-${String(8000000000 + i).slice(-9)}`,
          emergencyContactRelationship: 'Parent',
          emergencyContactEmail: `${firstName.toLowerCase()}.${lastName.toLowerCase()}.contact@email.com`,
          emergencyContactAddress: `${i + 1} Test Street, London, UK EC2A 4DP`,
          // Benefits
          healthInsurance: Math.random() > 0.3,
          retirement401k: Math.random() > 0.4,
          paidTimeOff: Math.floor(Math.random() * 10) + 15,
          // Personal Information
          dateOfBirth: new Date(1980 + Math.floor(Math.random() * 25), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
          nationality: 'UK',
          maritalStatus: Math.random() > 0.5 ? 'Single' : 'Married',
          city: 'London',
          state: '',
          zipCode: 'EC2A 4DP',
          country: 'UK'
        });
      }
    }

    // Create other employees
    const baseEmployeeData = [
      getEmployeeData({
        name: 'Sarah Johnson',
        email: 'sarah@acme.com',
        phone: '+1-555-0102',
        roleId: accountantRole?.id,
        department: 'Finance',
        position: 'Senior Accountant',
        salary: 90000,
        hireDate: new Date('2023-03-01'),
        status: 'Active',
        managerId: ceo.id, // Reports to CEO
        companyId,
        // Emergency Contact
        emergencyContactName: 'Michael Johnson',
        emergencyContactPhone: '+1-555-7777',
        emergencyContactRelationship: 'Brother',
        emergencyContactEmail: 'michael.johnson@email.com',
        emergencyContactAddress: '789 Safety St, San Francisco, CA 94105',
        // Benefits
        healthInsurance: true,
        retirement401k: false,
        paidTimeOff: 18,
        // Personal Information
        dateOfBirth: new Date('1992-11-08'),
        nationality: 'US',
        maritalStatus: 'Single',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94105',
        country: 'USA'
      }, companyData),
      getEmployeeData({
        name: 'Mike Chen',
        email: 'mike@acme.com',
        phone: '+1-555-0103',
        roleId: employeeRole?.id,
        department: 'Engineering',
        position: 'Software Engineer',
        salary: 120000,
        hireDate: new Date('2023-06-10'),
        status: 'Active',
        managerId: engineeringManager.id, // Reports to Engineering Manager
        companyId,
        // Emergency Contact
        emergencyContactName: 'Lisa Chen',
        emergencyContactPhone: '+1-555-6666',
        emergencyContactRelationship: 'Sister',
        emergencyContactEmail: 'lisa.chen@email.com',
        emergencyContactAddress: '321 Tech Blvd, San Francisco, CA 94105',
        // Benefits
        healthInsurance: true,
        retirement401k: true,
        paidTimeOff: 20,
        // Personal Information
        dateOfBirth: new Date('1995-04-12'),
        nationality: 'US',
        maritalStatus: 'Single',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94105',
        country: 'USA'
      }, companyData),
      getEmployeeData({
        name: 'David Brown',
        email: 'david@acme.com',
        phone: '+1-555-0105',
        roleId: employeeRole?.id,
        department: 'Sales',
        position: 'Sales Representative',
        salary: 75000,
        hireDate: new Date('2023-08-20'),
        status: 'Active',
        managerId: ceo.id, // Reports to CEO
        companyId,
        // Emergency Contact
        emergencyContactName: 'Jennifer Brown',
        emergencyContactPhone: '+1-555-5555',
        emergencyContactRelationship: 'Wife',
        emergencyContactEmail: 'jennifer.brown@email.com',
        emergencyContactAddress: '654 Sales Way, San Francisco, CA 94105',
        // Benefits
        healthInsurance: false,
        retirement401k: true,
        paidTimeOff: 15,
        // Personal Information
        dateOfBirth: new Date('1988-09-30'),
        nationality: 'US',
        maritalStatus: 'Married',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94105',
        country: 'USA'
      }, companyData)
    ];

    // Check for existing employees to avoid duplicates
    const allEmployeeData = [...baseEmployeeData, ...additionalEmployeeData];
    const existingEmails = await prisma.employee.findMany({
      where: {
        companyId,
        email: {
          in: allEmployeeData.map(emp => emp.email)
        }
      },
      select: { email: true }
    });

    const existingEmailSet = new Set(existingEmails.map(e => e.email));
    const newEmployeeData = allEmployeeData.filter(emp => !existingEmailSet.has(emp.email));

    if (newEmployeeData.length > 0) {
      await prisma.employee.createMany({
        data: newEmployeeData
      });
    }
  }

  // console.log(`✅ Employees: ${existingEmployees.length} existing, created ${employeeCount - existingEmployees.length} new`);
}
