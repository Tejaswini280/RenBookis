import { describe, it, expect } from 'vitest';
import {
  isValidDate,
  isPastDate,
  isFutureDate,
  isAfterDate,
  isValidTaxId,
  phonePattern,
  namePattern,
  timePattern,
  domainPattern,
  timezonePattern,
  isValidAge,
  isStrongPassword,
  isValidInvoiceNumber,
  isValidBudgetAmount,
  isValidTimeEntry,
  validDate,
  validPastDate,
  validTaxId,
  endDateAfterStartDate,
  timeEntryValid
} from '../../src/utils/validationSchemas';

describe('Validation Functions', () => {
  describe('Date Validation', () => {
    describe('isValidDate', () => {
      it('should validate correct date strings', () => {
        expect(isValidDate('2025-01-15')).toBe(true);
        expect(isValidDate('2025-12-31')).toBe(true);
        expect(isValidDate('2024-02-29')).toBe(true); // 2024 is a leap year
      });

      it('should reject invalid date strings', () => {
        expect(isValidDate('')).toBe(false);
        expect(isValidDate('invalid')).toBe(false);
        expect(isValidDate('2025-13-01')).toBe(false);
        expect(isValidDate('2025-01-32')).toBe(false);
        expect(isValidDate('2025-02-30')).toBe(false);
        expect(isValidDate('2025-02-29')).toBe(false); // 2025 is not a leap year
      });
    });

    describe('isPastDate', () => {
      it('should validate past dates', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayString = yesterday.toISOString().split('T')[0];

        expect(isPastDate(yesterdayString)).toBe(true);
      });

      it('should reject future dates', () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowString = tomorrow.toISOString().split('T')[0];

        expect(isPastDate(tomorrowString)).toBe(false);
      });

      it('should reject invalid dates', () => {
        expect(isPastDate('invalid')).toBe(false);
      });
    });

    describe('isFutureDate', () => {
      it('should validate future dates', () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowString = tomorrow.toISOString().split('T')[0];

        expect(isFutureDate(tomorrowString)).toBe(true);
      });

      it('should reject past dates', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayString = yesterday.toISOString().split('T')[0];

        expect(isFutureDate(yesterdayString)).toBe(false);
      });
    });

    describe('isAfterDate', () => {
      it('should validate date order', () => {
        expect(isAfterDate('2025-01-16', '2025-01-15')).toBe(true);
        expect(isAfterDate('2025-01-15', '2025-01-16')).toBe(false);
      });

      it('should handle invalid dates', () => {
        expect(isAfterDate('invalid', '2025-01-15')).toBe(false);
        expect(isAfterDate('2025-01-15', 'invalid')).toBe(false);
      });
    });
  });

  describe('Tax ID Validation', () => {
    describe('isValidTaxId', () => {
      it('should validate EIN format', () => {
        expect(isValidTaxId('12-3456789')).toBe(true); // Valid EIN prefix
        expect(isValidTaxId('123456789')).toBe(true);
        expect(isValidTaxId('00-1234567')).toBe(false); // Invalid EIN prefix
      });

      it('should validate SSN format', () => {
        expect(isValidTaxId('123-45-6789')).toBe(true);
        expect(isValidTaxId('123456789')).toBe(true);
        expect(isValidTaxId('000-00-0000')).toBe(false); // Invalid SSN (all zeros)
      });

      it('should validate VAT format', () => {
        expect(isValidTaxId('GB123456789')).toBe(true);
        expect(isValidTaxId('DE123456789012')).toBe(true);
        expect(isValidTaxId('VAT123')).toBe(false); // Too short
      });

      it('should reject invalid formats', () => {
        expect(isValidTaxId('')).toBe(false);
        expect(isValidTaxId('invalid')).toBe(false);
        expect(isValidTaxId('123')).toBe(false); // Too short
      });
    });
  });

  describe('Pattern Validation', () => {
    describe('phonePattern', () => {
      it('should validate E.164 phone numbers', () => {
        expect(phonePattern.test('+12345678901')).toBe(true);
        expect(phonePattern.test('12345678901')).toBe(true);
        expect(phonePattern.test('+447911123456')).toBe(true);
      });

      it('should reject invalid phone numbers', () => {
        expect(phonePattern.test('')).toBe(false);
        expect(phonePattern.test('abc')).toBe(false);
        expect(phonePattern.test('+02345678901')).toBe(false); // Can't start with 0
      });
    });

    describe('namePattern', () => {
      it('should validate names', () => {
        expect(namePattern.test('John Doe')).toBe(true);
        expect(namePattern.test("Mary O'Connor")).toBe(true);
        expect(namePattern.test('Jean-Paul')).toBe(true);
      });

      it('should reject invalid names', () => {
        expect(namePattern.test('')).toBe(false);
        expect(namePattern.test('A')).toBe(false); // Too short
        expect(namePattern.test('John123')).toBe(false); // Numbers not allowed
      });
    });

    describe('timePattern', () => {
      it('should validate time format', () => {
        expect(timePattern.test('09:30')).toBe(true);
        expect(timePattern.test('23:59')).toBe(true);
        expect(timePattern.test('00:00')).toBe(true);
      });

      it('should reject invalid times', () => {
        expect(timePattern.test('25:00')).toBe(false);
        expect(timePattern.test('09:60')).toBe(false);
        expect(timePattern.test('9:30')).toBe(false); // Missing leading zero
      });
    });

    describe('domainPattern', () => {
      it('should validate domains', () => {
        expect(domainPattern.test('example.com')).toBe(true);
        expect(domainPattern.test('sub.example.com')).toBe(true);
        expect(domainPattern.test('example')).toBe(true);
      });

      it('should reject invalid domains', () => {
        expect(domainPattern.test('')).toBe(false);
        expect(domainPattern.test('-example.com')).toBe(false);
        expect(domainPattern.test('example..com')).toBe(false);
      });
    });

    describe('timezonePattern', () => {
      it('should validate IANA timezones', () => {
        expect(timezonePattern.test('America/New_York')).toBe(true);
        expect(timezonePattern.test('Europe/London')).toBe(true);
        expect(timezonePattern.test('Asia/Tokyo')).toBe(true);
      });

      it('should reject invalid timezones', () => {
        expect(timezonePattern.test('')).toBe(false);
        expect(timezonePattern.test('America')).toBe(false);
        expect(timezonePattern.test('America/New York')).toBe(false); // Space not allowed
      });
    });
  });

  describe('Business Logic Validation', () => {
    describe('isValidAge', () => {
      it('should validate age range', () => {
        const adultDate = new Date();
        adultDate.setFullYear(adultDate.getFullYear() - 25);
        const adultDateString = adultDate.toISOString().split('T')[0];

        expect(isValidAge(adultDateString)).toBe(true);
      });

      it('should reject underage', () => {
        const childDate = new Date();
        childDate.setFullYear(childDate.getFullYear() - 16);
        const childDateString = childDate.toISOString().split('T')[0];

        expect(isValidAge(childDateString)).toBe(false);
      });

      it('should reject invalid dates', () => {
        expect(isValidAge('invalid')).toBe(false);
      });
    });

    describe('isStrongPassword', () => {
      it('should validate strong passwords', () => {
        expect(isStrongPassword('StrongP@ss123')).toBe(true);
        expect(isStrongPassword('P@ssw0rd!')).toBe(true);
      });

      it('should reject weak passwords', () => {
        expect(isStrongPassword('weak')).toBe(false); // Too short
        expect(isStrongPassword('password')).toBe(false); // No uppercase/special/number
        expect(isStrongPassword('PASSWORD')).toBe(false); // No lowercase/special/number
      });
    });

    describe('isValidInvoiceNumber', () => {
      it('should validate invoice numbers', () => {
        expect(isValidInvoiceNumber('INV-001')).toBe(true);
        expect(isValidInvoiceNumber('ABC123')).toBe(true);
      });

      it('should reject invalid invoice numbers', () => {
        expect(isValidInvoiceNumber('')).toBe(false);
        expect(isValidInvoiceNumber('INV@001')).toBe(false); // Invalid character
      });
    });

    describe('isValidBudgetAmount', () => {
      it('should validate budget amounts', () => {
        expect(isValidBudgetAmount(1000)).toBe(true);
        expect(isValidBudgetAmount(99999999.99)).toBe(true);
        expect(isValidBudgetAmount(0)).toBe(true);
      });

      it('should reject invalid amounts', () => {
        expect(isValidBudgetAmount(-100)).toBe(false);
        expect(isValidBudgetAmount(100000000)).toBe(false); // Too large
      });
    });

    describe('isValidTimeEntry', () => {
      it('should validate time entries with end time', () => {
        expect(isValidTimeEntry('09:00', '17:00', 8)).toBe(true);
        expect(isValidTimeEntry('09:00', '09:30', 0.5)).toBe(true);
      });

      it('should reject invalid time entries', () => {
        expect(isValidTimeEntry('17:00', '09:00', 8)).toBe(false); // End before start
        expect(isValidTimeEntry('09:00', null, 25)).toBe(false); // Hours too high
      });
    });
  });

  describe('Zod Refinement Functions', () => {
    describe('validDate', () => {
      it('should work with Zod refinement', () => {
        expect(validDate('2025-01-15')).toBe(true);
        expect(validDate('invalid')).toBe(false);
      });
    });

    describe('validPastDate', () => {
      it('should work with Zod refinement', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayString = yesterday.toISOString().split('T')[0];

        expect(validPastDate(yesterdayString)).toBe(true);
      });
    });

    describe('validTaxId', () => {
      it('should work with Zod refinement', () => {
        expect(validTaxId('12-3456789')).toBe(true);
        expect(validTaxId('invalid')).toBe(false);
      });
    });
  });

  describe('Cross-field Validation', () => {
    describe('endDateAfterStartDate', () => {
      it('should validate date ranges', () => {
        expect(endDateAfterStartDate('2025-01-15', '2025-01-16')).toBe(true);
        expect(endDateAfterStartDate('2025-01-16', '2025-01-15')).toBe(false);
      });
    });

    describe('timeEntryValid', () => {
      it('should validate complete time entries', () => {
        expect(timeEntryValid({
          startTime: '09:00',
          endTime: '17:00',
          hours: 8
        })).toBe(true);

        expect(timeEntryValid({
          startTime: '09:00',
          hours: 8
        })).toBe(true); // Manual entry without end time
      });
    });
  });
});
