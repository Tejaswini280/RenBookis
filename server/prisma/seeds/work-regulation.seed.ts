import { PrismaClient } from '@prisma/client';

export async function seedWorkRegulation(prisma: PrismaClient) {
  console.log('⚖️ Seeding work regulations...');

  const workRegulations: any[] = [
    // US Regulations
    {
      country: 'US',
      state: 'CA',
      regulationType: 'overtime',
      name: 'California Overtime Law',
      description: 'Overtime pay required after 8 hours per day or 40 hours per week',
      standardHoursPerWeek: 40,
      standardHoursPerDay: 8,
      overtimeMultiplier: 1.5,
      doubleTimeHours: 12,
      doubleTimeMultiplier: 2.0,
      minimumWage: 16.90,
      effectiveFrom: new Date('2020-01-01'),
      isActive: true
    },
    {
      country: 'US',
      state: 'NY',
      regulationType: 'overtime',
      name: 'New York Overtime Law',
      description: 'Overtime pay required after 40 hours per week',
      standardHoursPerWeek: 40,
      standardHoursPerDay: 8,
      overtimeMultiplier: 1.5,
      doubleTimeHours: 60,
      doubleTimeMultiplier: 2.0,
      minimumWage: 15.00,
      effectiveFrom: new Date('2020-01-01'),
      isActive: true
    },

    // UK Regulations
    {
      country: 'GB',
      regulationType: 'working_time',
      name: 'UK Working Time Regulations',
      description: 'Maximum 48 hours per week, minimum rest periods',
      standardHoursPerWeek: 48,
      standardHoursPerDay: 8,
      overtimeMultiplier: 1.5,
      doubleTimeHours: 48,
      doubleTimeMultiplier: 2.0,
      minimumWage: 10.33,
      effectiveFrom: new Date('1998-10-01'),
      isActive: true
    },

    // India Regulations
    {
      country: 'IN',
      regulationType: 'overtime',
      name: 'India Overtime Rules',
      description: 'Overtime pay for hours worked beyond normal working hours',
      standardHoursPerWeek: 48,
      standardHoursPerDay: 8,
      overtimeMultiplier: 2.0,
      minimumWage: 178.00, // Daily minimum wage in INR
      effectiveFrom: new Date('2017-01-01'),
      isActive: true
    },

    // Australia Regulations
    {
      country: 'AU',
      regulationType: 'fair_work',
      name: 'Fair Work Act 2009',
      description: 'National workplace relations system',
      standardHoursPerWeek: 38,
      standardHoursPerDay: 7.6,
      overtimeMultiplier: 1.5,
      doubleTimeHours: 76,
      doubleTimeMultiplier: 2.0,
      minimumWage: 21.38,
      effectiveFrom: new Date('2009-07-01'),
      isActive: true
    },

    // Leave entitlements
    {
      country: 'US',
      regulationType: 'leave',
      name: 'US FMLA Leave',
      description: 'Family and Medical Leave Act - 12 weeks unpaid leave',
      annualLeaveDays: 0, // Unpaid
      sickLeaveDays: 0,
      maternityLeaveWeeks: 12,
      paternityLeaveWeeks: 0,
      effectiveFrom: new Date('1993-01-01'),
      isActive: true
    },
    {
      country: 'GB',
      regulationType: 'leave',
      name: 'UK Statutory Leave',
      description: 'Minimum statutory leave entitlements',
      annualLeaveDays: 28,
      sickLeaveDays: 0, // SSP - Statutory Sick Pay
      maternityLeaveWeeks: 52,
      paternityLeaveWeeks: 2,
      effectiveFrom: new Date('1998-01-01'),
      isActive: true
    },
    {
      country: 'AU',
      regulationType: 'leave',
      name: 'Australian Leave Entitlements',
      description: 'National Employment Standards leave entitlements',
      annualLeaveDays: 20,
      sickLeaveDays: 10,
      maternityLeaveWeeks: 18,
      paternityLeaveWeeks: 2,
      effectiveFrom: new Date('2010-01-01'),
      isActive: true
    }
  ];

  await prisma.workRegulation.createMany({
    data: workRegulations,
    skipDuplicates: true
  });

  console.log(`✅ Work regulations: created ${workRegulations.length} regulation records`);
}
