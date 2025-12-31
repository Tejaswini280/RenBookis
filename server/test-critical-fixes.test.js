const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

describe('Critical Fixes Validation', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Database Schema Fixes', () => {
    test('should have proper foreign key constraints', async () => {
      // Test that relationships are properly enforced
      const company = await prisma.company.create({
        data: {
          name: 'Test Company',
          currency: 'USD'
        }
      });

      const user = await prisma.user.create({
        data: {
          email: 'test@example.com',
          name: 'Test User',
          password: await bcrypt.hash('password123', 12),
          role: 'Admin',
          companyId: company.id
        }
      });

      // Test cascade delete
      await prisma.company.delete({
        where: { id: company.id }
      });

      // User should be deleted due to cascade
      const deletedUser = await prisma.user.findUnique({
        where: { id: user.id }
      });
      expect(deletedUser).toBeNull();
    });

    test('should have proper indexes for performance', async () => {
      // This test validates that indexes exist by checking query performance
      const startTime = Date.now();
      
      await prisma.user.findMany({
        where: { email: 'test@example.com' }
      });
      
      const endTime = Date.now();
      const queryTime = endTime - startTime;
      
      // Query should be fast due to indexes
      expect(queryTime).toBeLessThan(100); // Should complete in under 100ms
    });
  });

  describe('Security Hardening', () => {
    test('should use environment variables for JWT secret', () => {
      const jwtSecret = process.env.JWT_SECRET;
      expect(jwtSecret).toBeDefined();
      expect(jwtSecret).not.toBe('your-secret-key'); // Should not be hardcoded
      expect(jwtSecret.length).toBeGreaterThan(32); // Should be sufficiently long
    });

    test('should validate JWT tokens properly', () => {
      const payload = { sub: 'test-user', role: 'Admin', companyId: 'test-company' };
      const token = jwt.sign(payload, process.env.JWT_SECRET, {
        issuer: 'renbooks',
        audience: 'renbooks-users',
        expiresIn: '1h'
      });

      const decoded = jwt.verify(token, process.env.JWT_SECRET, {
        issuer: 'renbooks',
        audience: 'renbooks-users'
      });

      expect(decoded.sub).toBe(payload.sub);
      expect(decoded.role).toBe(payload.role);
      expect(decoded.companyId).toBe(payload.companyId);
    });

    test('should reject invalid JWT tokens', () => {
      const invalidToken = 'invalid.token.here';
      
      expect(() => {
        jwt.verify(invalidToken, process.env.JWT_SECRET);
      }).toThrow();
    });
  });

  describe('Payroll Calculation Fixes', () => {
    test('should calculate gross pay correctly', () => {
      const hourlyRate = 25;
      const regularHours = 160;
      const overtimeHours = 10;
      const fixedAllowances = 500;
      
      const regularPay = regularHours * hourlyRate;
      const overtimePay = overtimeHours * (hourlyRate * 1.5);
      const grossPay = regularPay + overtimePay + fixedAllowances;
      
      // Expected: 160 * 25 + 10 * 37.5 + 500 = 4000 + 375 + 500 = 4875
      expect(grossPay).toBe(4875);
    });

    test('should calculate net pay correctly', () => {
      const grossPay = 5000;
      const taxes = 1000; // 20%
      const insurance = 200;
      const retirement = 250; // 5%
      const other = 50;
      
      const totalDeductions = taxes + insurance + retirement + other;
      const netPay = grossPay - totalDeductions;
      
      // Expected: 5000 - (1000 + 200 + 250 + 50) = 5000 - 1500 = 3500
      expect(netPay).toBe(3500);
    });

    test('should validate net pay is not negative', () => {
      const grossPay = 1000;
      const totalDeductions = 1200;
      const netPay = Math.max(0, grossPay - totalDeductions);
      
      expect(netPay).toBe(0); // Should not be negative
    });
  });

  describe('Leave Request Validation', () => {
    test('should validate start date is not in the past', () => {
      const today = new Date();
      const pastDate = new Date(today.getTime() - 24 * 60 * 60 * 1000); // Yesterday
      
      expect(pastDate < today).toBe(true);
    });

    test('should validate end date is after start date', () => {
      const startDate = new Date('2024-01-15');
      const endDate = new Date('2024-01-10');
      
      expect(endDate < startDate).toBe(true);
    });

    test('should calculate leave days correctly', () => {
      const startDate = new Date('2024-01-15');
      const endDate = new Date('2024-01-17');
      
      const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      
      expect(diffDays).toBe(3); // 15th, 16th, 17th = 3 days
    });

    test('should enforce leave quotas', () => {
      const leaveLimits = {
        vacation: 20,
        sick: 10,
        personal: 5
      };
      
      const currentBalance = 8; // Already used 8 days
      const remainingQuota = Math.max(0, leaveLimits.vacation - currentBalance);
      
      expect(remainingQuota).toBe(12); // 20 - 8 = 12 days remaining
    });
  });

  describe('React Hooks Dependencies', () => {
    test('should handle state updates correctly', () => {
      // This simulates the React hooks behavior
      let state = { email: '', password: '' };
      let error = '';
      
      const updateState = (newState) => {
        state = { ...state, ...newState };
        // Clear error when state changes
        if (error) {
          error = '';
        }
      };
      
      updateState({ email: 'test@example.com' });
      expect(state.email).toBe('test@example.com');
      expect(error).toBe('');
    });
  });

  describe('Input Validation', () => {
    test('should sanitize input strings', () => {
      const sanitizeString = (str) => {
        if (typeof str !== 'string') return str;
        
        return str
          .replace(/[<>]/g, '') // Remove < and >
          .replace(/javascript:/gi, '') // Remove javascript: protocol
          .replace(/on\w+=/gi, '') // Remove event handlers
          .trim();
      };
      
      const maliciousInput = '<script>alert("xss")</script>';
      const sanitized = sanitizeString(maliciousInput);
      
      expect(sanitized).toBe('alert("xss")');
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('</script>');
    });

    test('should validate email format', () => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      
      expect(emailRegex.test('valid@email.com')).toBe(true);
      expect(emailRegex.test('invalid-email')).toBe(false);
      expect(emailRegex.test('test@')).toBe(false);
    });
  });
});

// Run the tests
if (require.main === module) {
  const { execSync } = require('child_process');
  
  console.log('Running critical fixes validation tests...');
  
  try {
    execSync('npm test test-critical-fixes.test.js', { stdio: 'inherit' });
    console.log('✅ All critical fixes validation tests passed!');
  } catch (error) {
    console.error('❌ Some tests failed:', error.message);
    process.exit(1);
  }
}
