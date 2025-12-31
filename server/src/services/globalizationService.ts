import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface CountryTaxBracket {
  min: number;
  max?: number;
  rate: number;
  description?: string;
}

export interface CountryTaxSystem {
  type: 'progressive' | 'flat' | 'none';
  brackets: CountryTaxBracket[];
  standardDeduction?: number;
  personalExemption?: number;
  dependentExemption?: number;
}

export interface SocialSecurityConfig {
  employeeRate: number;
  employerRate: number;
  wageBase: number;
  description?: string;
}

export interface CountryConfigData {
  countryCode: string;
  countryName: string;
  currencyCode: string;
  currencySymbol: string;
  timezone: string;
  taxSystem?: CountryTaxSystem;
  socialSecurity?: SocialSecurityConfig;
  payFrequency: string;
  overtimeRate: number;
  maxWorkHours: number;
  annualLeaveDays: number;
  sickLeaveDays: number;
  publicHolidays: number;
  minWage?: number;
  noticePeriod: number;
  probationPeriod: number;
  dateFormat: string;
  numberFormat: string;
  gdprCompliant: boolean;
}

export class GlobalizationService {
  // Initialize country configurations
  static async initializeCountries() {
    const countries: CountryConfigData[] = [
      // United States
      {
        countryCode: 'US',
        countryName: 'United States',
        currencyCode: 'USD',
        currencySymbol: '$',
        timezone: 'America/New_York',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 11000, rate: 0.10, description: '10% on first $11,000' },
            { min: 11001, max: 44725, rate: 0.12, description: '12% on $11,001-$44,725' },
            { min: 44726, max: 95375, rate: 0.22, description: '22% on $44,726-$95,375' },
            { min: 95376, max: 182100, rate: 0.24, description: '24% on $95,376-$182,100' },
            { min: 182101, max: 231250, rate: 0.32, description: '32% on $182,101-$231,250' },
            { min: 231251, max: 578125, rate: 0.35, description: '35% on $231,251-$578,125' },
            { min: 578126, rate: 0.37, description: '37% on $578,126+' }
          ],
          standardDeduction: 13850,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.062,
          employerRate: 0.062,
          wageBase: 168600,
          description: 'Social Security (6.2% employee + 6.2% employer)'
        },
        payFrequency: 'bi-weekly',
        overtimeRate: 1.5,
        maxWorkHours: 40,
        annualLeaveDays: 10,
        sickLeaveDays: 0, // Varies by state
        publicHolidays: 10,
        minWage: 7.25,
        noticePeriod: 14,
        probationPeriod: 90,
        dateFormat: 'MM/dd/yyyy',
        numberFormat: 'en-US',
        gdprCompliant: false
      },

      // United Kingdom
      {
        countryCode: 'GB',
        countryName: 'United Kingdom',
        currencyCode: 'GBP',
        currencySymbol: '£',
        timezone: 'Europe/London',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 12570, rate: 0.0, description: 'Personal Allowance' },
            { min: 12571, max: 50270, rate: 0.20, description: 'Basic rate 20%' },
            { min: 50271, max: 125140, rate: 0.40, description: 'Higher rate 40%' },
            { min: 125141, rate: 0.45, description: 'Additional rate 45%' }
          ],
          standardDeduction: 0,
          personalExemption: 12570,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.08,
          employerRate: 0.08,
          wageBase: 50270,
          description: 'National Insurance (8% employee + 8% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.5,
        maxWorkHours: 48,
        annualLeaveDays: 25,
        sickLeaveDays: 0, // SSP system
        publicHolidays: 8,
        minWage: 10.42,
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'en-GB',
        gdprCompliant: true
      },

      // Canada
      {
        countryCode: 'CA',
        countryName: 'Canada',
        currencyCode: 'CAD',
        currencySymbol: 'C$',
        timezone: 'America/Toronto',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 14297, rate: 0.15, description: '15% on first $14,297' },
            { min: 14298, max: 28979, rate: 0.20, description: '20% on $14,298-$28,979' },
            { min: 28980, max: 57957, rate: 0.26, description: '26% on $28,980-$57,957' },
            { min: 57958, rate: 0.29, description: '29% on $57,958+' }
          ],
          standardDeduction: 0,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.0525,
          employerRate: 0.0495,
          wageBase: 66600,
          description: 'CPP/EI (5.25% employee + 4.95% employer)'
        },
        payFrequency: 'bi-weekly',
        overtimeRate: 1.5,
        maxWorkHours: 40,
        annualLeaveDays: 10,
        sickLeaveDays: 0,
        publicHolidays: 9,
        minWage: 16.90, // Ontario minimum
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'yyyy-MM-dd',
        numberFormat: 'en-CA',
        gdprCompliant: false
      },

      // Australia
      {
        countryCode: 'AU',
        countryName: 'Australia',
        currencyCode: 'AUD',
        currencySymbol: 'A$',
        timezone: 'Australia/Sydney',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 18200, rate: 0.0, description: 'Tax-free threshold' },
            { min: 18201, max: 45000, rate: 0.19, description: '19% on $18,201-$45,000' },
            { min: 45001, max: 120000, rate: 0.325, description: '32.5% on $45,001-$120,000' },
            { min: 120001, max: 180000, rate: 0.37, description: '37% on $120,001-$180,000' },
            { min: 180001, rate: 0.45, description: '45% on $180,001+' }
          ],
          standardDeduction: 0,
          personalExemption: 18200,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.0,
          employerRate: 0.095, // Superannuation
          wageBase: 0,
          description: 'Superannuation Guarantee (9.5% employer only)'
        },
        payFrequency: 'fortnightly',
        overtimeRate: 1.5,
        maxWorkHours: 38,
        annualLeaveDays: 20,
        sickLeaveDays: 10,
        publicHolidays: 12,
        minWage: 23.23,
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'en-AU',
        gdprCompliant: false
      },

      // Singapore
      {
        countryCode: 'SG',
        countryName: 'Singapore',
        currencyCode: 'SGD',
        currencySymbol: 'S$',
        timezone: 'Asia/Singapore',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 20000, rate: 0.0, description: 'No tax on first $20,000' },
            { min: 20001, max: 30000, rate: 0.02, description: '2% on $20,001-$30,000' },
            { min: 30001, max: 40000, rate: 0.035, description: '3.5% on $30,001-$40,000' },
            { min: 40001, max: 80000, rate: 0.07, description: '7% on $40,001-$80,000' },
            { min: 80001, max: 120000, rate: 0.115, description: '11.5% on $80,001-$120,000' },
            { min: 120001, max: 160000, rate: 0.15, description: '15% on $120,001-$160,000' },
            { min: 160001, max: 200000, rate: 0.18, description: '18% on $160,001-$200,000' },
            { min: 200001, max: 320000, rate: 0.19, description: '19% on $200,001-$320,000' },
            { min: 320001, rate: 0.195, description: '19.5% on $320,001+' }
          ],
          standardDeduction: 0,
          personalExemption: 20000,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.20,
          employerRate: 0.17,
          wageBase: 6000,
          description: 'CPF (20% employee + 17% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.5,
        maxWorkHours: 44,
        annualLeaveDays: 7,
        sickLeaveDays: 14,
        publicHolidays: 11,
        minWage: 0, // No federal minimum wage
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'en-SG',
        gdprCompliant: false
      },

      // European Expansion - Germany
      {
        countryCode: 'DE',
        countryName: 'Germany',
        currencyCode: 'EUR',
        currencySymbol: '€',
        timezone: 'Europe/Berlin',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 10908, rate: 0.0, description: 'Tax-free basic allowance' },
            { min: 10909, max: 15999, rate: 0.14, description: '14% on €10,909-€15,999' },
            { min: 16000, max: 62809, rate: 0.24, description: '24% on €16,000-€62,809' },
            { min: 62810, max: 277825, rate: 0.42, description: '42% on €62,810-€277,825' },
            { min: 277826, rate: 0.45, description: '45% on €277,826+' }
          ],
          standardDeduction: 10908,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.186,
          employerRate: 0.186,
          wageBase: 73000,
          description: 'Social Security (18.6% employee + 18.6% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.25,
        maxWorkHours: 48,
        annualLeaveDays: 25,
        sickLeaveDays: 0, // Paid by social security
        publicHolidays: 9, // Varies by state
        minWage: 12.41,
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'dd.MM.yyyy',
        numberFormat: 'de-DE',
        gdprCompliant: true
      },

      // European Expansion - France
      {
        countryCode: 'FR',
        countryName: 'France',
        currencyCode: 'EUR',
        currencySymbol: '€',
        timezone: 'Europe/Paris',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 10777, rate: 0.0, description: 'Tax-free up to €10,777' },
            { min: 10778, max: 27478, rate: 0.11, description: '11% on €10,778-€27,478' },
            { min: 27479, max: 78570, rate: 0.30, description: '30% on €27,479-€78,570' },
            { min: 78571, max: 168994, rate: 0.41, description: '41% on €78,571-€168,994' },
            { min: 168995, rate: 0.45, description: '45% on €168,995+' }
          ],
          standardDeduction: 10777,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.22,
          employerRate: 0.32,
          wageBase: 40000,
          description: 'Social charges (22% employee + 32% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.25, // 25% for first 8 hours, 50% after
        maxWorkHours: 48,
        annualLeaveDays: 25,
        sickLeaveDays: 0, // Social security paid
        publicHolidays: 11,
        minWage: 11.27, // SMIC
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'fr-FR',
        gdprCompliant: true
      },

      // European Expansion - Netherlands
      {
        countryCode: 'NL',
        countryName: 'Netherlands',
        currencyCode: 'EUR',
        currencySymbol: '€',
        timezone: 'Europe/Amsterdam',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 73031, rate: 0.3655, description: '36.55% general rate' },
            { min: 73032, rate: 0.4950, description: '49.5% on €73,032+' }
          ],
          standardDeduction: 0,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.2728,
          employerRate: 0.071,
          wageBase: 36500,
          description: 'Social insurance (27.28% employee + 7.1% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.25,
        maxWorkHours: 40,
        annualLeaveDays: 20,
        sickLeaveDays: 0, // First 2 years fully paid
        publicHolidays: 8,
        minWage: 11.11,
        noticePeriod: 30,
        probationPeriod: 60,
        dateFormat: 'dd-MM-yyyy',
        numberFormat: 'nl-NL',
        gdprCompliant: true
      },

      // European Expansion - Spain
      {
        countryCode: 'ES',
        countryName: 'Spain',
        currencyCode: 'EUR',
        currencySymbol: '€',
        timezone: 'Europe/Madrid',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 12450, rate: 0.19, description: '19% on €0-€12,450' },
            { min: 12451, max: 20200, rate: 0.24, description: '24% on €12,451-€20,200' },
            { min: 20201, max: 35200, rate: 0.30, description: '30% on €20,201-€35,200' },
            { min: 35201, max: 60000, rate: 0.37, description: '37% on €35,201-€60,000' },
            { min: 60001, rate: 0.47, description: '47% on €60,001+' }
          ],
          standardDeduction: 0,
          personalExemption: 5550,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.0635,
          employerRate: 0.2963,
          wageBase: 48000,
          description: 'Social Security (6.35% employee + 29.63% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.75,
        maxWorkHours: 40,
        annualLeaveDays: 22,
        sickLeaveDays: 0, // Social security paid
        publicHolidays: 14,
        minWage: 5.76,
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'es-ES',
        gdprCompliant: true
      },

      // Asian Markets - India
      {
        countryCode: 'IN',
        countryName: 'India',
        currencyCode: 'INR',
        currencySymbol: '₹',
        timezone: 'Asia/Kolkata',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 250000, rate: 0.0, description: 'No tax up to ₹2.5 lakh' },
            { min: 250001, max: 500000, rate: 0.05, description: '5% on ₹2.5L-₹5L' },
            { min: 500001, max: 1000000, rate: 0.20, description: '20% on ₹5L-₹10L' },
            { min: 1000001, rate: 0.30, description: '30% on ₹10L+' }
          ],
          standardDeduction: 50000,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.12,
          employerRate: 0.1833,
          wageBase: 21000,
          description: 'EPF (12% employee + 18.33% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 2.0,
        maxWorkHours: 48,
        annualLeaveDays: 12,
        sickLeaveDays: 7,
        publicHolidays: 15, // Varies by state
        minWage: 0, // State-specific
        noticePeriod: 30,
        probationPeriod: 180,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'en-IN',
        gdprCompliant: false
      },

      // Asian Markets - Japan
      {
        countryCode: 'JP',
        countryName: 'Japan',
        currencyCode: 'JPY',
        currencySymbol: '¥',
        timezone: 'Asia/Tokyo',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 1950000, rate: 0.05, description: '5% up to ¥1.95M' },
            { min: 1950001, max: 3300000, rate: 0.10, description: '10% ¥1.95M-¥3.3M' },
            { min: 3300001, max: 6950000, rate: 0.20, description: '20% ¥3.3M-¥6.95M' },
            { min: 6950001, max: 9000000, rate: 0.23, description: '23% ¥6.95M-¥9M' },
            { min: 9000001, max: 18000000, rate: 0.33, description: '33% ¥9M-¥18M' },
            { min: 18000001, max: 40000000, rate: 0.40, description: '40% ¥18M-¥40M' },
            { min: 40000001, rate: 0.45, description: '45% ¥40M+' }
          ],
          standardDeduction: 0,
          personalExemption: 380000,
          dependentExemption: 380000
        },
        socialSecurity: {
          employeeRate: 0.148,
          employerRate: 0.148,
          wageBase: 6500000,
          description: 'Social Insurance (14.8% employee + 14.8% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.25,
        maxWorkHours: 40,
        annualLeaveDays: 10,
        sickLeaveDays: 0, // Social insurance paid
        publicHolidays: 16,
        minWage: 961, // National minimum
        noticePeriod: 30,
        probationPeriod: 180,
        dateFormat: 'yyyy/MM/dd',
        numberFormat: 'ja-JP',
        gdprCompliant: false
      },

      // Asian Markets - South Korea
      {
        countryCode: 'KR',
        countryName: 'South Korea',
        currencyCode: 'KRW',
        currencySymbol: '₩',
        timezone: 'Asia/Seoul',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 12000000, rate: 0.06, description: '6% up to ₩12M' },
            { min: 12000001, max: 46000000, rate: 0.15, description: '15% ₩12M-₩46M' },
            { min: 46000001, max: 88000000, rate: 0.24, description: '24% ₩46M-₩88M' },
            { min: 88000001, max: 150000000, rate: 0.35, description: '35% ₩88M-₩150M' },
            { min: 150000001, max: 300000000, rate: 0.38, description: '38% ₩150M-₩300M' },
            { min: 300000001, max: 500000000, rate: 0.40, description: '40% ₩300M-₩500M' },
            { min: 500000001, rate: 0.42, description: '42% ₩500M+' }
          ],
          standardDeduction: 0,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.045,
          employerRate: 0.045,
          wageBase: 5300000,
          description: '4 National Pensions (4.5% employee + 4.5% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.5,
        maxWorkHours: 40,
        annualLeaveDays: 15,
        sickLeaveDays: 0, // Social insurance paid
        publicHolidays: 15,
        minWage: 9860,
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'yyyy-MM-dd',
        numberFormat: 'ko-KR',
        gdprCompliant: false
      },

      // Asian Markets - UAE
      {
        countryCode: 'AE',
        countryName: 'United Arab Emirates',
        currencyCode: 'AED',
        currencySymbol: 'د.إ',
        timezone: 'Asia/Dubai',
        taxSystem: {
          type: 'flat',
          brackets: [
            { min: 0, rate: 0.0, description: 'No federal income tax' }
          ],
          standardDeduction: 0,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.0,
          employerRate: 0.0,
          wageBase: 0,
          description: 'No social security system'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.25,
        maxWorkHours: 48,
        annualLeaveDays: 21,
        sickLeaveDays: 90,
        publicHolidays: 11,
        minWage: 0, // No federal minimum wage
        noticePeriod: 30,
        probationPeriod: 180,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'ar-AE',
        gdprCompliant: false
      },

      // Latin America - Mexico
      {
        countryCode: 'MX',
        countryName: 'Mexico',
        currencyCode: 'MXN',
        currencySymbol: '$',
        timezone: 'America/Mexico_City',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 416220, rate: 0.0192, description: '1.92% up to $416,220' },
            { min: 416221, max: 624329, rate: 0.0640, description: '6.4% $416,221-$624,329' },
            { min: 624330, max: 867123, rate: 0.1088, description: '10.88% $624,330-$867,123' },
            { min: 867124, max: 1537728, rate: 0.16, description: '16% $867,124-$1,537,728' },
            { min: 1537729, max: 2577239, rate: 0.1792, description: '17.92% $1,537,729-$2,577,239' },
            { min: 2577240, max: 3642287, rate: 0.2136, description: '21.36% $2,577,240-$3,642,287' },
            { min: 3642288, max: 4628375, rate: 0.2352, description: '23.52% $3,642,288-$4,628,375' },
            { min: 4628376, max: 8333250, rate: 0.30, description: '30% $4,628,376-$8,333,250' },
            { min: 8333251, max: 16666500, rate: 0.32, description: '32% $8,333,251-$16,666,500' },
            { min: 16666501, rate: 0.35, description: '35% $16,666,501+' }
          ],
          standardDeduction: 0,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.01125,
          employerRate: 0.07825,
          wageBase: 0,
          description: 'IMSS (1.125% employee + 7.825% employer)'
        },
        payFrequency: 'bi-weekly',
        overtimeRate: 2.0,
        maxWorkHours: 48,
        annualLeaveDays: 6,
        sickLeaveDays: 0, // Social security paid
        publicHolidays: 8,
        minWage: 248.93, // Federal minimum
        noticePeriod: 30,
        probationPeriod: 180,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'es-MX',
        gdprCompliant: false
      },

      // Latin America - Brazil
      {
        countryCode: 'BR',
        countryName: 'Brazil',
        currencyCode: 'BRL',
        currencySymbol: 'R$',
        timezone: 'America/Sao_Paulo',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 2112, rate: 0.0, description: 'Isento up to R$2,112' },
            { min: 2112.01, max: 2826.65, rate: 0.075, description: '7.5% R$2,112-R$2,827' },
            { min: 2826.66, max: 3751.05, rate: 0.15, description: '15% R$2,827-R$3,751' },
            { min: 3751.06, max: 4664.68, rate: 0.225, description: '22.5% R$3,751-R$4,665' },
            { min: 4664.69, rate: 0.275, description: '27.5% R$4,665+' }
          ],
          standardDeduction: 0,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.0875,
          employerRate: 0.20,
          wageBase: 7087.22,
          description: 'INSS (8.75% employee + 20% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.5,
        maxWorkHours: 44,
        annualLeaveDays: 30,
        sickLeaveDays: 15,
        publicHolidays: 9,
        minWage: 1412,
        noticePeriod: 30,
        probationPeriod: 90,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'pt-BR',
        gdprCompliant: false
      },

      // Latin America - Argentina
      {
        countryCode: 'AR',
        countryName: 'Argentina',
        currencyCode: 'ARS',
        currencySymbol: '$',
        timezone: 'America/Argentina/Buenos_Aires',
        taxSystem: {
          type: 'progressive',
          brackets: [
            { min: 0, max: 173616, rate: 0.05, description: '5% up to $173,616' },
            { min: 173617, max: 346032, rate: 0.09, description: '9% $173,617-$346,032' },
            { min: 346033, max: 519048, rate: 0.12, description: '12% $346,033-$519,048' },
            { min: 519049, max: 692064, rate: 0.15, description: '15% $519,049-$692,064' },
            { min: 692065, max: 865080, rate: 0.19, description: '19% $692,065-$865,080' },
            { min: 865081, max: 1038096, rate: 0.23, description: '23% $865,081-$1,038,096' },
            { min: 1038097, max: 1384128, rate: 0.27, description: '27% $1,038,097-$1,384,128' },
            { min: 1384129, max: 1724160, rate: 0.31, description: '31% $1,384,129-$1,724,160' },
            { min: 1724161, rate: 0.35, description: '35% $1,724,161+' }
          ],
          standardDeduction: 0,
          personalExemption: 0,
          dependentExemption: 0
        },
        socialSecurity: {
          employeeRate: 0.11,
          employerRate: 0.23,
          wageBase: 0,
          description: 'Social Security (11% employee + 23% employer)'
        },
        payFrequency: 'monthly',
        overtimeRate: 1.5,
        maxWorkHours: 48,
        annualLeaveDays: 14,
        sickLeaveDays: 0, // Social security paid
        publicHolidays: 15,
        minWage: 156,
        noticePeriod: 30,
        probationPeriod: 180,
        dateFormat: 'dd/MM/yyyy',
        numberFormat: 'es-AR',
        gdprCompliant: false
      }
    ];

    for (const countryData of countries) {
      await prisma.countryConfig.upsert({
        where: { countryCode: countryData.countryCode },
        update: countryData as any,
        create: countryData as any
      });
    }

    console.log(`Initialized ${countries.length} country configurations`);
  }

  // Get country configuration
  static async getCountryConfig(countryCode: string) {
    return await prisma.countryConfig.findUnique({
      where: { countryCode },
      include: {
        companies: true
      }
    });
  }

  // Get all available countries
  static async getAllCountries() {
    return await prisma.countryConfig.findMany({
      orderBy: { countryName: 'asc' }
    });
  }

  // Calculate tax for a given income and country
  static async calculateTax(income: number, countryCode: string, taxYear?: number) {
    const country = await this.getCountryConfig(countryCode);
    if (!country?.taxSystem) {
      throw new Error(`Tax system not configured for country: ${countryCode}`);
    }

    const taxSystem = country.taxSystem as any;
    if (taxSystem.type !== 'progressive') {
      throw new Error(`Unsupported tax system type: ${taxSystem.type}`);
    }

    let tax = 0;
    let remainingIncome = income;

    // Apply standard deduction
    if (taxSystem.standardDeduction) {
      remainingIncome = Math.max(0, remainingIncome - taxSystem.standardDeduction);
    }

    // Apply personal exemption
    if (taxSystem.personalExemption) {
      remainingIncome = Math.max(0, remainingIncome - taxSystem.personalExemption);
    }

    // Calculate tax based on brackets
    for (const bracket of taxSystem.brackets) {
      if (remainingIncome <= 0) break;

      const bracketMin = bracket.min;
      const bracketMax = bracket.max || Infinity;
      const taxableInBracket = Math.min(remainingIncome, bracketMax - bracketMin);

      if (taxableInBracket > 0) {
        tax += taxableInBracket * bracket.rate;
        remainingIncome -= taxableInBracket;
      }
    }

    return {
      grossIncome: income,
      taxableIncome: income - (taxSystem.standardDeduction || 0) - (taxSystem.personalExemption || 0),
      taxAmount: tax,
      effectiveRate: income > 0 ? tax / income : 0,
      netIncome: income - tax,
      countryCode,
      taxYear: taxYear || new Date().getFullYear()
    };
  }

  // Get currency exchange rate
  static async getExchangeRate(fromCurrency: string, toCurrency: string, date?: Date) {
    const effectiveDate = date || new Date();

    const exchangeRate = await prisma.currencyExchange.findFirst({
      where: {
        fromCurrency,
        toCurrency,
        effectiveDate: {
          lte: effectiveDate
        }
      },
      orderBy: {
        effectiveDate: 'desc'
      }
    });

    return exchangeRate;
  }

  // Convert currency
  static async convertCurrency(amount: number, fromCurrency: string, toCurrency: string, date?: Date) {
    if (fromCurrency === toCurrency) return amount;

    const exchangeRate = await this.getExchangeRate(fromCurrency, toCurrency, date);
    if (!exchangeRate) {
      throw new Error(`Exchange rate not found for ${fromCurrency} to ${toCurrency}`);
    }

    return amount * Number(exchangeRate.rate);
  }

  // Get public holidays for a country and year
  static async getHolidays(countryCode: string, year: number) {
    return await prisma.holidayCalendar.findMany({
      where: {
        countryId: countryCode,
        holidayDate: {
          gte: new Date(year, 0, 1),
          lt: new Date(year + 1, 0, 1)
        }
      },
      orderBy: {
        holidayDate: 'asc'
      }
    });
  }

  // Check if a date is a holiday
  static async isHoliday(date: Date, countryCode: string) {
    const holiday = await prisma.holidayCalendar.findFirst({
      where: {
        countryId: countryCode,
        holidayDate: date,
        isObserved: true
      }
    });

    return !!holiday;
  }

  // Get work regulations for a country
  static async getWorkRegulations(countryCode: string, regulationType?: string) {
    const where: any = {
      countryId: countryCode,
      isActive: true
    };

    if (regulationType) {
      where.regulationType = regulationType;
    }

    return await prisma.workRegulation.findMany({
      where,
      orderBy: {
        effectiveDate: 'desc'
      }
    });
  }

  // Set company country configuration
  static async setCompanyCountry(companyId: string, countryCode: string, overrides?: any) {
    return await prisma.companyCountry.upsert({
      where: {
        companyId_countryId: {
          companyId,
          countryId: countryCode
        }
      },
      update: {
        ...overrides,
        updatedAt: new Date()
      },
      create: {
        companyId,
        countryId: countryCode,
        ...overrides
      }
    });
  }

  // Get company country settings
  static async getCompanyCountrySettings(companyId: string) {
    return await prisma.companyCountry.findMany({
      where: { companyId },
      include: {
        country: true
      }
    });
  }

  // Validate compliance requirements for a country
  static async validateCompliance(countryCode: string, data: any) {
    const country = await this.getCountryConfig(countryCode);
    if (!country) {
      throw new Error(`Country configuration not found: ${countryCode}`);
    }

    const issues = [];

    // Check minimum wage compliance
    if (country.minWage && data.hourlyRate < country.minWage) {
      issues.push({
        type: 'minimum_wage',
        message: `Hourly rate $${data.hourlyRate} is below minimum wage of $${country.minWage}`,
        severity: 'high'
      });
    }

    // Check work hours compliance
    if (country.maxWorkHours && data.weeklyHours > country.maxWorkHours) {
      issues.push({
        type: 'working_hours',
        message: `Weekly hours ${data.weeklyHours} exceed maximum of ${country.maxWorkHours}`,
        severity: 'high'
      });
    }

    // Check leave entitlement
    if (country.annualLeaveDays && data.annualLeave < country.annualLeaveDays) {
      issues.push({
        type: 'leave_entitlement',
        message: `Annual leave ${data.annualLeave} days is below required ${country.annualLeaveDays} days`,
        severity: 'medium'
      });
    }

    return {
      isCompliant: issues.length === 0,
      issues,
      countryCode
    };
  }

  // Multi-State Tax Calculation (US States, Indian States, etc.)
  static async calculateMultiStateTax(
    income: number,
    countryCode: string,
    stateCode?: string,
    taxYear?: number
  ) {
    const country = await this.getCountryConfig(countryCode);
    if (!country) {
      throw new Error(`Country configuration not found: ${countryCode}`);
    }

    const results = {
      federal: { taxAmount: 0, effectiveRate: 0, netIncome: income },
      state: { taxAmount: 0, effectiveRate: 0, netIncome: income },
      total: { taxAmount: 0, effectiveRate: 0, netIncome: income }
    };

    // Calculate federal tax
    const federalTax = await this.calculateTax(income, countryCode, taxYear);
    results.federal = {
      taxAmount: federalTax.taxAmount,
      effectiveRate: federalTax.effectiveRate,
      netIncome: federalTax.netIncome
    };

    // Calculate state tax if applicable
    if (stateCode && countryCode === 'US') {
      const stateTax = await this.calculateStateTax(income, stateCode, taxYear);
      results.state = {
        taxAmount: stateTax.taxAmount,
        effectiveRate: stateTax.effectiveRate,
        netIncome: stateTax.netIncome
      };

      // Apply federal deduction for state taxes paid (simplified)
      const totalTax = federalTax.taxAmount + stateTax.taxAmount;
      results.total = {
        taxAmount: totalTax,
        effectiveRate: income > 0 ? totalTax / income : 0,
        netIncome: income - totalTax
      };
    } else {
      results.total = results.federal;
    }

    return {
      countryCode,
      stateCode,
      income,
      results,
      taxYear: taxYear || new Date().getFullYear()
    };
  }

  // US State Tax Calculation
  static async calculateStateTax(income: number, stateCode: string, taxYear?: number) {
    // Simplified US state tax brackets (2024)
    const stateTaxBrackets: Record<string, CountryTaxBracket[]> = {
      'CA': [
        { min: 0, max: 10099, rate: 0.01 },
        { min: 10100, max: 23942, rate: 0.02 },
        { min: 23943, max: 37788, rate: 0.04 },
        { min: 37789, max: 52455, rate: 0.06 },
        { min: 52456, max: 66295, rate: 0.08 },
        { min: 66296, max: 349137, rate: 0.093 },
        { min: 349138, max: 590742, rate: 0.103 },
        { min: 590743, max: 1000000, rate: 0.113 },
        { min: 1000001, rate: 0.123 }
      ],
      'NY': [
        { min: 0, max: 8500, rate: 0.04 },
        { min: 8501, max: 11700, rate: 0.045 },
        { min: 11701, max: 13900, rate: 0.0525 },
        { min: 13901, max: 21400, rate: 0.059 },
        { min: 21401, max: 80650, rate: 0.0597 },
        { min: 80651, max: 215400, rate: 0.0633 },
        { min: 215401, rate: 0.0685 }
      ],
      'TX': [], // No state income tax
      'FL': [], // No state income tax
      'NV': [], // No state income tax
      // Add more states as needed
    };

    const brackets = stateTaxBrackets[stateCode];
    if (!brackets || brackets.length === 0) {
      return {
        taxAmount: 0,
        effectiveRate: 0,
        netIncome: income,
        stateCode,
        description: 'No state income tax'
      };
    }

    let tax = 0;
    let remainingIncome = income;

    for (const bracket of brackets) {
      if (remainingIncome <= 0) break;

      const bracketMin = bracket.min;
      const bracketMax = bracket.max || Infinity;
      const taxableInBracket = Math.min(remainingIncome, bracketMax - bracketMin);

      if (taxableInBracket > 0) {
        tax += taxableInBracket * bracket.rate;
        remainingIncome -= taxableInBracket;
      }
    }

    return {
      taxAmount: tax,
      effectiveRate: income > 0 ? tax / income : 0,
      netIncome: income - tax,
      stateCode
    };
  }

  // International Assignment Cost Calculator
  static async calculateAssignmentCosts(
    baseSalary: number,
    assignmentCountry: string,
    homeCountry: string,
    durationMonths: number,
    familySize: number = 1
  ) {
    const assignmentConfig = await this.getCountryConfig(assignmentCountry);
    const homeConfig = await this.getCountryConfig(homeCountry);

    if (!assignmentConfig || !homeConfig) {
      throw new Error('Country configuration not found');
    }

    const costs = {
      baseSalary: baseSalary,
      housingAllowance: 0,
      costOfLivingAdjustment: 0,
      hardshipAllowance: 0,
      educationAllowance: 0,
      homeLeave: 0,
      taxEqualization: 0,
      totalAssignmentCost: 0
    };

    // Housing Allowance (30-40% of base salary)
    costs.housingAllowance = baseSalary * 0.35;

    // Cost of Living Adjustment (based on country cost indices)
    const costIndices: Record<string, number> = {
      'CH': 1.4, // Switzerland
      'NO': 1.3, // Norway
      'SG': 1.2, // Singapore
      'AE': 1.1, // UAE
      'US': 1.0, // US baseline
      'IN': 0.6, // India
      'BR': 0.7, // Brazil
      'MX': 0.8, // Mexico
    };

    const assignmentIndex = costIndices[assignmentCountry] || 1.0;
    costs.costOfLivingAdjustment = baseSalary * (assignmentIndex - 1.0) * 0.5;

    // Hardship Allowance (for challenging locations)
    const hardshipLocations = ['AE', 'BR', 'MX', 'IN'];
    if (hardshipLocations.includes(assignmentCountry)) {
      costs.hardshipAllowance = baseSalary * 0.15;
    }

    // Education Allowance (for families with children)
    if (familySize > 1) {
      costs.educationAllowance = Math.min(familySize - 1, 3) * 12000; // $12K per child annually
    }

    // Home Leave (return trips home)
    const homeLeaveFrequency = assignmentCountry === 'AE' ? 3 : 2; // More frequent for UAE
    costs.homeLeave = (durationMonths / 12) * homeLeaveFrequency * 2000; // $2K per trip

    // Tax Equalization (simplified)
    const homeTax = await this.calculateTax(baseSalary, homeCountry);
    const assignmentTax = await this.calculateTax(baseSalary, assignmentCountry);
    costs.taxEqualization = Math.max(0, homeTax.taxAmount - assignmentTax.taxAmount);

    // Total assignment cost
    costs.totalAssignmentCost = baseSalary + Object.values(costs).slice(1, -1).reduce((sum, cost) => sum + cost, 0);

    return {
      assignmentCountry,
      homeCountry,
      durationMonths,
      familySize,
      costs,
      monthlyCost: costs.totalAssignmentCost / durationMonths,
      annualCost: costs.totalAssignmentCost * (12 / durationMonths)
    };
  }

  // Expatriate Benefits Calculator
  static async calculateExpatriateBenefits(
    baseSalary: number,
    assignmentCountry: string,
    familyStatus: 'single' | 'married' | 'family',
    assignmentType: 'short-term' | 'long-term' | 'permanent'
  ) {
    const config = await this.getCountryConfig(assignmentCountry);
    if (!config) {
      throw new Error(`Country configuration not found: ${assignmentCountry}`);
    }

    const benefits = {
      // Core Benefits
      healthInsurance: { monthly: 0, annual: 0 },
      lifeInsurance: { monthly: 0, annual: 0 },
      emergencyEvacuation: { monthly: 0, annual: 0 },

      // Assignment-Specific Benefits
      housing: { monthly: 0, annual: 0 },
      utilities: { monthly: 0, annual: 0 },
      transportation: { monthly: 0, annual: 0 },
      communication: { monthly: 0, annual: 0 },

      // Family Benefits
      education: { monthly: 0, annual: 0 },
      spouseAllowance: { monthly: 0, annual: 0 },
      homeLeave: { monthly: 0, annual: 0 },

      // Total
      totalMonthly: 0,
      totalAnnual: 0
    };

    // Health Insurance (comprehensive international coverage)
    benefits.healthInsurance.monthly = familyStatus === 'family' ? 800 : familyStatus === 'married' ? 600 : 400;
    benefits.healthInsurance.annual = benefits.healthInsurance.monthly * 12;

    // Life Insurance
    benefits.lifeInsurance.monthly = baseSalary * 0.001; // 0.1% of base salary
    benefits.lifeInsurance.annual = benefits.lifeInsurance.monthly * 12;

    // Emergency Evacuation
    benefits.emergencyEvacuation.monthly = 50;
    benefits.emergencyEvacuation.annual = 600;

    // Housing Benefits (furnished accommodation)
    const housingMultiplier = assignmentType === 'short-term' ? 1.2 : assignmentType === 'long-term' ? 1.0 : 0.8;
    benefits.housing.monthly = Math.min(baseSalary * 0.3 * housingMultiplier, 5000);
    benefits.housing.annual = benefits.housing.monthly * 12;

    // Utilities Allowance
    benefits.utilities.monthly = 300;
    benefits.utilities.annual = 3600;

    // Transportation
    benefits.transportation.monthly = 400;
    benefits.transportation.annual = 4800;

    // Communication
    benefits.communication.monthly = 150;
    benefits.communication.annual = 1800;

    // Family Benefits
    if (familyStatus === 'family') {
      // Education (up to 3 children)
      benefits.education.monthly = 800;
      benefits.education.annual = 9600;

      // Spouse Allowance
      benefits.spouseAllowance.monthly = baseSalary * 0.1;
      benefits.spouseAllowance.annual = benefits.spouseAllowance.monthly * 12;

      // Home Leave (2 round trips per year)
      benefits.homeLeave.monthly = 333; // ~$4,000/year
      benefits.homeLeave.annual = 4000;
    } else if (familyStatus === 'married') {
      benefits.spouseAllowance.monthly = baseSalary * 0.05;
      benefits.spouseAllowance.annual = benefits.spouseAllowance.monthly * 12;
    }

    // Calculate totals
    benefits.totalMonthly = Object.values(benefits).slice(0, -2).reduce((sum: number, category: any) => {
      return sum + (typeof category === 'object' && category.monthly ? category.monthly : 0);
    }, 0);

    benefits.totalAnnual = benefits.totalMonthly * 12;

    return {
      baseSalary,
      assignmentCountry,
      familyStatus,
      assignmentType,
      benefits,
      totalCompensation: baseSalary + benefits.totalAnnual,
      benefitsPercentage: (benefits.totalAnnual / baseSalary) * 100
    };
  }

  // Tax Treaty Benefits Calculator
  static async calculateTaxTreatyBenefits(
    income: number,
    homeCountry: string,
    hostCountry: string,
    daysInHostCountry: number
  ) {
    // Simplified tax treaty calculations
    // In reality, this would be much more complex
    const treatyBenefits = {
      withholdingTaxReduction: 0,
      doubleTaxationRelief: 0,
      foreignTaxCredit: 0,
      effectiveTaxRate: 0
    };

    // OECD Model Tax Treaty approximations
    const treatyRates: Record<string, Record<string, number>> = {
      'US': { 'DE': 0.10, 'GB': 0.0, 'FR': 0.0 }, // Dividends, Interest
      'GB': { 'US': 0.0, 'DE': 0.05, 'FR': 0.0 },
      'DE': { 'US': 0.15, 'GB': 0.0, 'FR': 0.0 }
    };

    const homeTreaties = treatyRates[homeCountry];
    if (homeTreaties && homeTreaties[hostCountry] !== undefined) {
      const normalWithholdingRate = 0.30; // Typical withholding rate
      const treatyRate = homeTreaties[hostCountry];

      treatyBenefits.withholdingTaxReduction = (normalWithholdingRate - treatyRate) * income;
      treatyBenefits.foreignTaxCredit = income * treatyRate; // Available for credit in home country
    }

    // Days-based taxation for short-term assignments
    if (daysInHostCountry < 183) { // Less than 6 months
      // May qualify for tax home country only
      treatyBenefits.doubleTaxationRelief = income * 0.5; // Simplified
    }

    return {
      homeCountry,
      hostCountry,
      daysInHostCountry,
      income,
      treatyBenefits,
      netSavings: treatyBenefits.withholdingTaxReduction + treatyBenefits.doubleTaxationRelief
    };
  }

  // Immigration & Work Permit Tracker
  static async getImmigrationRequirements(countryCode: string, employeeType: 'expatriate' | 'local' | 'contractor') {
    const country = await this.getCountryConfig(countryCode);
    if (!country) {
      throw new Error(`Country configuration not found: ${countryCode}`);
    }

    const requirements = {
      workPermit: {
        required: true,
        processingTime: '30-60 days',
        validityPeriod: '1-2 years',
        cost: 500,
        documents: ['passport', 'contract', 'background_check']
      },
      visa: {
        required: employeeType === 'expatriate',
        type: employeeType === 'expatriate' ? 'work_visa' : 'business_visa',
        processingTime: '15-30 days',
        validityPeriod: '90-180 days',
        cost: 200
      },
      healthInsurance: {
        required: true,
        minimumCoverage: 50000,
        localProvider: true
      },
      accommodation: {
        required: employeeType === 'expatriate',
        proofRequired: true
      },
      bankAccount: {
        required: true,
        localBank: true,
        minimumBalance: 1000
      }
    };

    // Country-specific overrides
    if (countryCode === 'AE') {
      requirements.workPermit.processingTime = '1-2 weeks';
      requirements.workPermit.cost = 300;
    } else if (countryCode === 'SG') {
      requirements.workPermit.processingTime = '2-4 weeks';
      requirements.workPermit.cost = 100;
    } else if (countryCode === 'IN') {
      requirements.workPermit.validityPeriod = '1 year';
      requirements.workPermit.cost = 80;
    }

    return {
      countryCode,
      employeeType,
      requirements,
      estimatedTimeline: '45-90 days',
      totalCost: Object.values(requirements).reduce((sum: number, req: any) => sum + (req.cost || 0), 0)
    };
  }
}
