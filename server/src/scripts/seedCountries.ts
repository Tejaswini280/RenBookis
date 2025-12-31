import { PrismaClient } from '@prisma/client';
import { GlobalizationService } from '../services/globalizationService.js';

const prisma = new PrismaClient();

async function seedCountries() {
  try {
    console.log('🌍 Seeding country configurations...');

    // Initialize country configurations
    await GlobalizationService.initializeCountries();

    // Create sample tax rules for US
    await prisma.taxRule.create({
      data: {
        countryId: 'US',
        taxType: 'income',
        taxYear: 2024,
        brackets: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 11000, rate: 0.10 },
            { min: 11001, max: 44725, rate: 0.12 },
            { min: 44726, max: 95375, rate: 0.22 },
            { min: 95376, max: 182100, rate: 0.24 },
            { min: 182101, max: 231250, rate: 0.32 },
            { min: 231251, max: 578125, rate: 0.35 },
            { min: 578126, rate: 0.37 }
          ]
        },
        deductions: {
          standardDeduction: 13850,
          personalExemption: 0
        }
      }
    });

    // Create sample holidays for US
    const usHolidays2024 = [
      { name: 'New Year\'s Day', date: '2024-01-01' },
      { name: 'Martin Luther King Jr. Day', date: '2024-01-15' },
      { name: 'Presidents\' Day', date: '2024-02-19' },
      { name: 'Memorial Day', date: '2024-05-27' },
      { name: 'Juneteenth', date: '2024-06-19' },
      { name: 'Independence Day', date: '2024-07-04' },
      { name: 'Labor Day', date: '2024-09-02' },
      { name: 'Columbus Day', date: '2024-10-14' },
      { name: 'Veterans Day', date: '2024-11-11' },
      { name: 'Thanksgiving Day', date: '2024-11-28' },
      { name: 'Christmas Day', date: '2024-12-25' }
    ];

    for (const holiday of usHolidays2024) {
      await prisma.holidayCalendar.create({
        data: {
          countryId: 'US',
          holidayName: holiday.name,
          holidayDate: new Date(holiday.date),
          holidayType: 'public'
        }
      });
    }

    // Create sample work regulations for US
    await prisma.workRegulation.create({
      data: {
        countryId: 'US',
        regulationType: 'minimum_wage',
        title: 'Federal Minimum Wage',
        description: 'Federal minimum wage requirement under FLSA',
        requirements: {
          hourlyRate: 7.25,
          effectiveDate: '2010-07-24',
          exceptions: ['tipped workers', 'students', 'disabled workers']
        },
        effectiveDate: new Date('2010-07-24')
      }
    });

    await prisma.workRegulation.create({
      data: {
        countryId: 'US',
        regulationType: 'working_hours',
        title: 'Fair Labor Standards Act (FLSA)',
        description: 'Federal overtime requirements',
        requirements: {
          maxRegularHours: 40,
          overtimeRate: 1.5,
          overtimeThreshold: 40
        },
        effectiveDate: new Date('1938-06-25')
      }
    });

    console.log('✅ Country configurations seeded successfully!');
  } catch (error) {
    console.error('❌ Error seeding countries:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function
seedCountries()
  .then(() => {
    console.log('🌍 Country seeding completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('🌍 Country seeding failed:', error);
    process.exit(1);
  });
