import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

export async function seedEmployeeBenefits(prisma: PrismaClient, companyId: string) {
  console.log('🌱 Seeding employee benefits...');

  // Get all employees for this company
  const employees = await prisma.employee.findMany({
    where: { companyId },
    include: {
      benefits: true
    }
  });

  // Get benefit plans for this company
  const benefitPlans = await prisma.benefitPlan.findMany({
    where: { companyId }
  });

  const benefits: Array<{
    employeeId: string;
    benefitType: string;
    provider?: string;
    policyNumber?: string;
    coverageAmount?: Decimal;
    employeeContribution?: Decimal;
    employerContribution?: Decimal;
    startDate: Date;
    isActive: boolean;
    benefitPlanId?: string;
  }> = [];

  for (const employee of employees) {
    // Health Insurance
    if (Math.random() > 0.3) { // 70% have health insurance
      benefits.push({
        employeeId: employee.id,
        benefitType: 'health_insurance',
        provider: 'Blue Cross Blue Shield',
        policyNumber: `BCBS-${employee.id.slice(0, 8)}`,
        coverageAmount: new Decimal(500000),
        employeeContribution: new Decimal(150.00),
        employerContribution: new Decimal(300.00),
        startDate: new Date('2024-01-01'),
        isActive: true
      });
    }

    // Dental Insurance
    if (Math.random() > 0.4) { // 60% have dental insurance
      benefits.push({
        employeeId: employee.id,
        benefitType: 'dental',
        provider: 'Delta Dental',
        policyNumber: `DD-${employee.id.slice(0, 8)}`,
        coverageAmount: new Decimal(2000),
        employeeContribution: new Decimal(25.00),
        employerContribution: new Decimal(50.00),
        startDate: new Date('2024-01-01'),
        isActive: true
      });
    }

    // Retirement 401k
    if (Math.random() > 0.2) { // 80% have 401k
      benefits.push({
        employeeId: employee.id,
        benefitType: 'retirement_401k',
        provider: 'Fidelity Investments',
        coverageAmount: new Decimal(0),
        employeeContribution: new Decimal(employee.salary.toNumber() * 0.06), // 6% contribution
        employerContribution: new Decimal(employee.salary.toNumber() * 0.04), // 4% match
        startDate: employee.hireDate,
        isActive: true
      });
    }

    // Paid Time Off
    benefits.push({
      employeeId: employee.id,
      benefitType: 'paid_time_off',
      coverageAmount: new Decimal(employee.paidTimeOff || 120), // hours
      employeeContribution: new Decimal(0),
      employerContribution: new Decimal(0),
      startDate: employee.hireDate,
      isActive: true
    });

    // Link to benefit plans if they exist
    if (benefitPlans.length > 0) {
      const randomPlan = benefitPlans[Math.floor(Math.random() * benefitPlans.length)];
      if (Math.random() > 0.5) {
        const benefitIndex = benefits.length - 1;
        if (benefits[benefitIndex]) {
          benefits[benefitIndex].benefitPlanId = randomPlan.id;
        }
      }
    }
  }

  // Bulk create benefits
  if (benefits.length > 0) {
    await prisma.employeeBenefit.createMany({
      data: benefits,
      skipDuplicates: true
    });
  }

  console.log(`✅ Employee benefits seeded: ${benefits.length} benefits`);
}
