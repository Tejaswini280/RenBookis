import { PrismaClient } from '@prisma/client';

export async function seedHolidayCalendars(prisma: PrismaClient) {
  console.log('🎄 Seeding holiday calendars...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping holiday calendar seeding');
    return;
  }

  const holidays: any[] = [];
  const holidayData = [
    { name: 'New Year\'s Day', date: '2024-01-01', type: 'federal' },
    { name: 'Martin Luther King Jr. Day', date: '2024-01-15', type: 'federal' },
    { name: 'Presidents\' Day', date: '2024-02-19', type: 'federal' },
    { name: 'Memorial Day', date: '2024-05-27', type: 'federal' },
    { name: 'Independence Day', date: '2024-07-04', type: 'federal' },
    { name: 'Labor Day', date: '2024-09-02', type: 'federal' },
    { name: 'Columbus Day', date: '2024-10-14', type: 'federal' },
    { name: 'Veterans Day', date: '2024-11-11', type: 'federal' },
    { name: 'Thanksgiving Day', date: '2024-11-28', type: 'federal' },
    { name: 'Christmas Day', date: '2024-12-25', type: 'federal' },
    { name: 'Company Founders Day', date: '2024-03-15', type: 'company' },
    { name: 'Summer Friday', date: '2024-07-05', type: 'company' }
  ];

  // Get country configs to link holidays
  const countryConfigs = await prisma.countryConfig.findMany();
  if (countryConfigs.length === 0) {
    console.log('⚠️ No country configs found, skipping holiday calendar seeding');
    return;
  }

  companies.forEach(company => {
    holidayData.forEach(holiday => {
      // Link to a random country config
      const countryConfig = countryConfigs[Math.floor(Math.random() * countryConfigs.length)];

      holidays.push({
        countryId: countryConfig.id,
        holidayName: holiday.name,
        holidayDate: new Date(holiday.date),
        isObserved: true,
        holidayType: holiday.type === 'federal' ? 'public' : 'cultural'
      });
    });
  });

  if (holidays.length > 0) {
    await prisma.holidayCalendar.createMany({
      data: holidays,
      skipDuplicates: true
    });
  }

  console.log(`✅ Holiday calendars: created ${holidays.length} holiday records`);
}
