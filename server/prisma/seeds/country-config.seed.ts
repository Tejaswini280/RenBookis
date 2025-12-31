import { PrismaClient } from '@prisma/client';

export async function seedCountryConfig(prisma: PrismaClient) {
  console.log('🌍 Seeding country configurations...');

  const countries = [
    {
      countryCode: 'US',
      countryName: 'United States',
      currencyCode: 'USD',
      currencySymbol: '$',
      timezone: 'America/New_York',
      taxSystem: {
        type: 'progressive',
        brackets: [
          { min: 0, max: 11000, rate: 0.10 },
          { min: 11000, max: 44725, rate: 0.12 },
          { min: 44725, max: 95375, rate: 0.22 },
          { min: 95375, max: 182100, rate: 0.24 },
          { min: 182100, max: 231250, rate: 0.32 },
          { min: 231250, max: 578125, rate: 0.35 },
          { min: 578125, rate: 0.37 }
        ]
      },
      socialSecurity: {
        employeeRate: 6.2,
        employerRate: 6.2,
        wageBase: 160200,
        description: 'Social Security and Medicare taxes'
      },
      payFrequency: 'semi-monthly',
      overtimeRate: 1.5,
      maxWorkHours: 40,
      annualLeaveDays: 10,
      sickLeaveDays: 10,
      publicHolidays: 10,
      noticePeriod: 14,
      probationPeriod: 90,
      dateFormat: 'MM/dd/yyyy',
      numberFormat: 'en-US',
      gdprCompliant: false,
      dataRetention: 2555,
      addressFormat: {
        fields: ['street', 'city', 'state', 'zipCode'],
        format: '{{street}}\n{{city}}, {{state}} {{zipCode}}'
      }
    },
    {
      countryCode: 'GB',
      countryName: 'United Kingdom',
      currencyCode: 'GBP',
      currencySymbol: '£',
      timezone: 'Europe/London',
      taxSystem: {
        type: 'progressive',
        brackets: [
          { min: 0, max: 12570, rate: 0.0 },
          { min: 12570, max: 50270, rate: 0.20 },
          { min: 50270, max: 125140, rate: 0.40 },
          { min: 125140, rate: 0.45 }
        ]
      },
      socialSecurity: {
        employeeRate: 8.0,
        employerRate: 8.0,
        wageBase: 50270,
        description: 'National Insurance contributions'
      },
      payFrequency: 'monthly',
      overtimeRate: 1.5,
      maxWorkHours: 48,
      annualLeaveDays: 25,
      sickLeaveDays: 0,
      publicHolidays: 8,
      noticePeriod: 30,
      probationPeriod: 90,
      dateFormat: 'dd/MM/yyyy',
      numberFormat: 'en-GB',
      gdprCompliant: true,
      dataRetention: 2555
    },
    {
      countryCode: 'IN',
      countryName: 'India',
      currencyCode: 'INR',
      currencySymbol: '₹',
      timezone: 'Asia/Kolkata',
      taxSystem: {
        type: 'progressive',
        brackets: [
          { min: 0, max: 250000, rate: 0.0 },
          { min: 250000, max: 500000, rate: 0.05 },
          { min: 500000, max: 1000000, rate: 0.20 },
          { min: 1000000, rate: 0.30 }
        ]
      },
      socialSecurity: {
        employeeRate: 12.0,
        employerRate: 12.0,
        wageBase: 21000,
        description: 'Provident Fund contributions'
      },
      payFrequency: 'monthly',
      overtimeRate: 2.0,
      maxWorkHours: 48,
      annualLeaveDays: 12,
      sickLeaveDays: 6,
      publicHolidays: 15,
      noticePeriod: 30,
      probationPeriod: 180,
      dateFormat: 'dd/MM/yyyy',
      numberFormat: 'en-IN',
      gdprCompliant: false,
      dataRetention: 2555
    },
    {
      countryCode: 'AU',
      countryName: 'Australia',
      currencyCode: 'AUD',
      currencySymbol: 'A$',
      timezone: 'Australia/Sydney',
      taxSystem: {
        type: 'progressive',
        brackets: [
          { min: 0, max: 18200, rate: 0.0 },
          { min: 18200, max: 45000, rate: 0.19 },
          { min: 45000, max: 120000, rate: 0.325 },
          { min: 120000, max: 180000, rate: 0.37 },
          { min: 180000, rate: 0.45 }
        ]
      },
      socialSecurity: {
        employeeRate: 0,
        employerRate: 9.5,
        wageBase: 0,
        description: 'Superannuation guarantee'
      },
      payFrequency: 'fortnightly',
      overtimeRate: 1.5,
      maxWorkHours: 38,
      annualLeaveDays: 20,
      sickLeaveDays: 10,
      publicHolidays: 12,
      noticePeriod: 14,
      probationPeriod: 90,
      dateFormat: 'dd/MM/yyyy',
      numberFormat: 'en-AU',
      gdprCompliant: false,
      dataRetention: 2555
    }
  ];

  for (const country of countries) {
    await prisma.countryConfig.upsert({
      where: { countryCode: country.countryCode },
      update: country,
      create: country
    });
  }

  console.log(`✅ Country configurations seeded: ${countries.length} countries`);
}
