import { PrismaClient } from '@prisma/client';

export async function seedBenefitPlans(prisma: PrismaClient, companyId: string) {
  console.log('🌱 Seeding benefit plans...');

  const benefitPlans = [
    {
      name: 'Gold Health Plan',
      type: 'health',
      description: 'Comprehensive health insurance with low deductibles',
      isActive: true,
      planDetails: {
        coverageLevels: ['Employee Only', 'Employee + Spouse', 'Employee + Family'],
        deductibles: { individual: 1500, family: 3000 },
        premiums: { individual: 450, family: 1200 },
        network: 'PPO',
        preventiveCare: '100% covered'
      },
      companyId
    },
    {
      name: 'Standard Dental Plan',
      type: 'dental',
      description: 'Basic dental coverage for preventive and major procedures',
      isActive: true,
      planDetails: {
        coverageLevels: ['Employee Only', 'Employee + Family'],
        annualMaximum: 2000,
        preventiveCoverage: '100%',
        basicCoverage: '80%',
        majorCoverage: '50%'
      },
      companyId
    },
    {
      name: 'Vision Care Plan',
      type: 'vision',
      description: 'Annual eye exams and eyewear coverage',
      isActive: true,
      planDetails: {
        examFrequency: 'Annual',
        frameAllowance: 150,
        lensAllowance: 100,
        contactLensCoverage: true
      },
      companyId
    },
    {
      name: '401k Retirement Plan',
      type: 'retirement',
      description: 'Employer-matched retirement savings plan',
      isActive: true,
      planDetails: {
        employerMatch: '4%',
        vestingSchedule: 'Immediate',
        loanProvision: true,
        hardshipWithdrawals: true
      },
      companyId
    },
    {
      name: 'PTO Policy 2024',
      type: 'time_off',
      description: 'Paid time off accrual policy',
      isActive: true,
      planDetails: {
        accrualRate: '10 hours per month',
        maximumCarryover: '80 hours',
        sickLeave: '40 hours per year',
        personalDays: '5 days per year'
      },
      companyId
    }
  ];

  for (const plan of benefitPlans) {
    await prisma.benefitPlan.upsert({
      where: {
        companyId_name: {
          companyId,
          name: plan.name
        }
      },
      update: plan,
      create: plan
    });
  }

  console.log(`✅ Benefit plans seeded: ${benefitPlans.length} plans`);
}
