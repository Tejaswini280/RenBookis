import { PrismaClient } from '@prisma/client';

export async function seedHolidayCalendar(prisma: PrismaClient) {
  console.log('🎄 Seeding holiday calendar...');

  const currentYear = new Date().getFullYear();
  const holidays: any[] = [];

  // US Holidays
  const usHolidays = [
    { name: 'New Year\'s Day', month: 1, day: 1, type: 'federal' },
    { name: 'Martin Luther King Jr. Day', month: 1, day: null, type: 'federal', monday: 3 }, // 3rd Monday in January
    { name: 'Presidents\' Day', month: 2, day: null, type: 'federal', monday: 3 }, // 3rd Monday in February
    { name: 'Memorial Day', month: 5, day: null, type: 'federal', monday: -1 }, // Last Monday in May
    { name: 'Independence Day', month: 7, day: 4, type: 'federal' },
    { name: 'Labor Day', month: 9, day: null, type: 'federal', monday: 1 }, // 1st Monday in September
    { name: 'Columbus Day', month: 10, day: null, type: 'federal', monday: 2 }, // 2nd Monday in October
    { name: 'Veterans Day', month: 11, day: 11, type: 'federal' },
    { name: 'Thanksgiving Day', month: 11, day: null, type: 'federal', thursday: 4 }, // 4th Thursday in November
    { name: 'Christmas Day', month: 12, day: 25, type: 'federal' }
  ];

  // UK Holidays
  const ukHolidays = [
    { name: 'New Year\'s Day', month: 1, day: 1, type: 'bank' },
    { name: 'Good Friday', month: null, day: null, type: 'bank', easter: -2 },
    { name: 'Easter Monday', month: null, day: null, type: 'bank', easter: 1 },
    { name: 'Early May Bank Holiday', month: 5, day: null, type: 'bank', monday: 1 }, // 1st Monday in May
    { name: 'Spring Bank Holiday', month: 5, day: null, type: 'bank', monday: -1 }, // Last Monday in May
    { name: 'Summer Bank Holiday', month: 8, day: null, type: 'bank', monday: -1 }, // Last Monday in August
    { name: 'Christmas Day', month: 12, day: 25, type: 'bank' },
    { name: 'Boxing Day', month: 12, day: 26, type: 'bank' }
  ];

  // India Holidays
  const indiaHolidays = [
    { name: 'Republic Day', month: 1, day: 26, type: 'national' },
    { name: 'Independence Day', month: 8, day: 15, type: 'national' },
    { name: 'Gandhi Jayanti', month: 10, day: 2, type: 'national' },
    { name: 'Christmas Day', month: 12, day: 25, type: 'national' }
  ];

  // Australia Holidays
  const australiaHolidays = [
    { name: 'New Year\'s Day', month: 1, day: 1, type: 'public' },
    { name: 'Australia Day', month: 1, day: 26, type: 'public' },
    { name: 'Good Friday', month: null, day: null, type: 'public', easter: -2 },
    { name: 'Easter Monday', month: null, day: null, type: 'public', easter: 1 },
    { name: 'ANZAC Day', month: 4, day: 25, type: 'public' },
    { name: 'Christmas Day', month: 12, day: 25, type: 'public' },
    { name: 'Boxing Day', month: 12, day: 26, type: 'public' }
  ];

  const countries = [
    { code: 'US', name: 'United States', holidays: usHolidays },
    { code: 'GB', name: 'United Kingdom', holidays: ukHolidays },
    { code: 'IN', name: 'India', holidays: indiaHolidays },
    { code: 'AU', name: 'Australia', holidays: australiaHolidays }
  ];

  countries.forEach(country => {
    country.holidays.forEach(holiday => {
      let holidayDate = new Date(currentYear, holiday.month - 1, holiday.day);

      // Handle special cases
      if (holiday.monday !== undefined) {
        holidayDate = getNthMonday(currentYear, holiday.month, holiday.monday);
      } else if (holiday.thursday !== undefined) {
        holidayDate = getNthThursday(currentYear, holiday.month, holiday.thursday);
      } else if (holiday.easter !== undefined) {
        const easterDate = getEasterDate(currentYear);
        holidayDate = new Date(easterDate);
        holidayDate.setDate(easterDate.getDate() + holiday.easter);
      }

      holidays.push({
        country: country.code,
        name: holiday.name,
        date: holidayDate,
        type: holiday.type,
        isObserved: true,
        description: `${holiday.name} - ${country.name} ${holiday.type} holiday`
      });
    });
  });

  await prisma.holidayCalendar.createMany({
    data: holidays,
    skipDuplicates: true
  });

  console.log(`✅ Holiday calendar: created ${holidays.length} holiday records`);
}

// Helper functions for calculating special holiday dates
function getNthMonday(year: number, month: number, n: number): Date {
  const firstDay = new Date(year, month - 1, 1);
  const firstMonday = new Date(firstDay);
  firstMonday.setDate(firstDay.getDate() + (8 - firstDay.getDay()) % 7);

  if (n > 0) {
    // nth Monday from start
    firstMonday.setDate(firstMonday.getDate() + (n - 1) * 7);
  } else {
    // nth Monday from end (negative n means from end)
    const lastDay = new Date(year, month, 0);
    const lastMonday = new Date(lastDay);
    lastMonday.setDate(lastDay.getDate() - (lastDay.getDay() - 1) % 7);
    lastMonday.setDate(lastMonday.getDate() + (n + 1) * 7);
    return lastMonday;
  }

  return firstMonday;
}

function getNthThursday(year: number, month: number, n: number): Date {
  const firstDay = new Date(year, month - 1, 1);
  const firstThursday = new Date(firstDay);
  firstThursday.setDate(firstDay.getDate() + (11 - firstDay.getDay()) % 7);

  firstThursday.setDate(firstThursday.getDate() + (n - 1) * 7);
  return firstThursday;
}

function getEasterDate(year: number): Date {
  // Meeus/Jones/Butcher algorithm for calculating Easter date
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;

  return new Date(year, month - 1, day);
}
