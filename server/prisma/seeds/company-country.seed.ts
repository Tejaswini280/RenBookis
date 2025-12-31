import { PrismaClient } from '@prisma/client';

export async function seedCompanyCountry(prisma: PrismaClient, companyId: string) {
  console.log('🌍 Seeding company country configurations...');

  // First, ensure we have country configurations
  const existingCountries = await prisma.countryConfig.findMany();
  if (existingCountries.length === 0) {
    const countries = [
      {
        countryCode: 'US',
        countryName: 'United States',
        currencyCode: 'USD',
        currencySymbol: '$',
        timezone: 'America/New_York',
        taxSystem: { federalRate: 0.22, stateAvgRate: 0.065 },
        socialSecurity: { employeeRate: 0.062, employerRate: 0.062 },
        payFrequency: 'bi-weekly',
        overtimeRate: 1.5,
        maxWorkHours: 40,
        annualLeaveDays: 10,
        sickLeaveDays: 10,
        publicHolidays: 10,
        minWage: 7.25,
        noticePeriod: 14,
        probationPeriod: 90,
        dateFormat: 'MM/dd/yyyy',
        numberFormat: 'en-US'
      },
      {
        countryCode: 'GB',
        countryName: 'United Kingdom',
        currencyCode: 'GBP',
        currencySymbol: '£',
        timezone: 'Europe/London',
        taxSystem: { basicRate: 0.20, higherRate: 0.40 },
        socialSecurity: { employeeRate: 0.08, employerRate: 0.08 },
        payFrequency: 'monthly',
        overtimeRate: 1.5,
        maxWorkHours: 48,
        annualLeaveDays: 25,
        sickLeaveDays: 0,
        publicHolidays: 8,
        minWage: 10.42,
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'en-GB'
      },
      {
        countryCode: 'IN',
        countryName: 'India',
        currencyCode: 'INR',
        currencySymbol: '₹',
        timezone: 'Asia/Kolkata',
        taxSystem: { slabs: [0.05, 0.20, 0.30] },
        socialSecurity: null,
        payFrequency: 'monthly',
        overtimeRate: 2.0,
        maxWorkHours: 48,
        annualLeaveDays: 15,
        sickLeaveDays: 7,
        publicHolidays: 15,
        minWage: 0.18,
        noticePeriod: 30,
        probationPeriod: 180,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'en-IN'
      },
      {
        countryCode: 'AU',
        countryName: 'Australia',
        currencyCode: 'AUD',
        currencySymbol: 'A$',
        timezone: 'Australia/Sydney',
        taxSystem: { progressive: true },
        socialSecurity: null,
        payFrequency: 'fortnightly',
        overtimeRate: 1.5,
        maxWorkHours: 38,
        annualLeaveDays: 20,
        sickLeaveDays: 10,
        publicHolidays: 12,
        minWage: 21.38,
        noticePeriod: 14,
        probationPeriod: 90,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'en-AU'
      },
      {
        countryCode: 'CA',
        countryName: 'Canada',
        currencyCode: 'CAD',
        currencySymbol: 'C$',
        timezone: 'America/Toronto',
        taxSystem: { federal: true, provincial: true },
        socialSecurity: { cpp: 0.0495, ei: 0.0163 },
        payFrequency: 'bi-weekly',
        overtimeRate: 1.5,
        maxWorkHours: 44,
        annualLeaveDays: 10,
        sickLeaveDays: 10,
        publicHolidays: 9,
        minWage: 16.90,
        noticePeriod: 14,
        probationPeriod: 90,
        dateFormat: 'yyyy-MM-dd',
        numberFormat: 'en-CA'
      },
      {
        countryCode: 'DE',
        countryName: 'Germany',
        currencyCode: 'EUR',
        currencySymbol: '€',
        timezone: 'Europe/Berlin',
        taxSystem: { incomeTax: true, vat: 0.19 },
        socialSecurity: { pension: 0.093, health: 0.073, unemployment: 0.012 },
        payFrequency: 'monthly',
        overtimeRate: 1.25,
        maxWorkHours: 48,
        annualLeaveDays: 25,
        sickLeaveDays: 0,
        publicHolidays: 12,
        minWage: 12.41,
        noticePeriod: 30,
        probationPeriod: 180,
        dateFormat: 'dd.MM.yyyy',
        numberFormat: 'de-DE'
      }
    ];

    await prisma.countryConfig.createMany({
      daa: countries,
      skipDuplicates: true
    });
    console.log(`✅ Country configurations: created ${countries.length} country configs`);
  }

  // Now create company-country relationships
  const countries = await prisma.countryConfig.findMany();
  const companyCountries: any[] = [];

  countries.forEach(country => {
    companyCountries.push({
      companyId,
      countryId: country.id,
      localTaxId: `${country.countryCode}-TAX-${Math.random().toString().slice(2, 8)}`,
      localCurrency: Math.random() > 0.7 ? country.currencyCode : null, // 30% have local currency override
      branchAddress: Math.random() > 0.8 ? `${Math.floor(Math.random() * 999) + 1} Business St, ${country.countryName}` : null,
      localManager: Math.random() > 0.6 ? `Manager ${Math.floor(Math.random() * 100)}` : null,
      gdprOfficer: (country.countryCode === 'GB' || country.countryCode === 'DE') && Math.random() > 0.5 ?
                   `GDPR Officer ${Math.floor(Math.random() * 100)}` : null,
      dataProtection: Math.random() > 0.2 // 80% have data protection enabled
    });
  });

  await prisma.companyCountry.createMany({
    data: companyCountries,
    skipDuplicates: true
  });

  console.log(`✅ Company countries: created ${companyCountries.length} company-country relationships`);
}
