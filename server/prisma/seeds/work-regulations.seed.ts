import { PrismaClient } from '@prisma/client';

export async function seedWorkRegulations(prisma: PrismaClient, companyId: string) {
  console.log('⚖️ Seeding work regulations...');

  const countryConfigs = await prisma.countryConfig.findMany();
  if (countryConfigs.length === 0) {
    console.log('⚠️ No country configs found, skipping work regulation seeding');
    return;
  }

  const regulations: any[] = [];
  const regulationTypes = [
    'working_hours', 'overtime_policy', 'leave_policy', 'health_safety',
    'minimum_wage', 'discrimination_policy', 'harassment_policy', 'data_privacy'
  ];

  countryConfigs.forEach(countryConfig => {
    const regTypes = ['minimum_wage', 'working_hours', 'leave', 'overtime'];

    regTypes.forEach(regulationType => {
      let title, requirements;

      switch (regulationType) {
        case 'minimum_wage':
          title = 'Federal Minimum Wage';
          requirements = { hourlyRate: 16.90, effectiveDate: '2024-01-01' };
          break;
        case 'working_hours':
          title = 'Fair Labor Standards Act - Working Hours';
          requirements = {
            maxHoursPerWeek: 40,
            maxHoursPerDay: 8,
            breakRequirements: '30 minutes for shifts over 6 hours'
          };
          break;
        case 'leave':
          title = 'Family and Medical Leave Act';
          requirements = {
            eligibleEmployees: '50+ employees',
            leaveDuration: '12 weeks',
            paidLeave: false
          };
          break;
        case 'overtime':
          title = 'FLSA Overtime Requirements';
          requirements = {
            overtimeRate: 1.5,
            threshold: 84400, // 2024 threshold
            exemptions: ['executive', 'administrative', 'professional']
          };
          break;
      }

      regulations.push({
        countryId: countryConfig.id,
        regulationType,
        title,
        description: `${title} compliance requirements`,
        requirements,
        effectiveDate: new Date('2024-01-01'),
        expiryDate: null,
        isActive: Math.random() > 0.1 // 90% active
      });
    });
  });

  if (regulations.length > 0) {
    await prisma.workRegulation.createMany({
      data: regulations,
      skipDuplicates: true
    });
  }

  console.log(`✅ Work regulations: created ${regulations.length} regulation records`);
}
