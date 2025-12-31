import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdvancedAnalyticsService } from '../../server/src/services/advancedAnalyticsService.js';

// Mock Prisma client
const mockPrisma = {
  $queryRaw: vi.fn(),
  expense: {
    aggregate: vi.fn()
  }
};

describe('N+1 Query Performance Tests', () => {
  let service: AdvancedAnalyticsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AdvancedAnalyticsService(mockPrisma as any);
  });

  describe('AdvancedAnalyticsService Query Optimization', () => {
    it('should use parameterized queries to prevent SQL injection', async () => {
      // Mock successful query execution
      mockPrisma.$queryRaw.mockResolvedValue([
        { month: '2024-01-01', total: 1000 },
        { month: '2024-02-01', total: 1200 }
      ]);

      const companyId = 'company-123';
      await (service as any).getMonthlyTrend(companyId);

      // Verify that $queryRaw was called with proper parameterization
      expect(mockPrisma.$queryRaw).toHaveBeenCalledWith(
        expect.stringContaining('WHERE "companyId" = $1'),
        companyId
      );

      // Verify that the query does NOT contain template literal interpolation
      const [query] = mockPrisma.$queryRaw.mock.calls[0];
      expect(query).not.toContain(`WHERE "companyId" = ${companyId}`);
      expect(query).toContain('WHERE "companyId" = $1');
    });

    it('should handle malicious input safely through parameters', async () => {
      const maliciousCompanyId = "'; DROP TABLE \"Expense\"; --";

      mockPrisma.$queryRaw.mockResolvedValue([]);

      await (service as any).getMonthlyTrend(maliciousCompanyId);

      // Verify the malicious input is passed as a parameter
      expect(mockPrisma.$queryRaw).toHaveBeenCalledWith(
        expect.any(String),
        maliciousCompanyId
      );

      // Verify the SQL structure is maintained
      const [query] = mockPrisma.$queryRaw.mock.calls[0];
      expect(query).toContain('SELECT');
      expect(query).toContain('FROM "Expense"');
      expect(query).toContain('WHERE "companyId" = $1');
      expect(query).toContain('GROUP BY');
      expect(query).toContain('ORDER BY');
    });

    it('should use proper date filtering in queries', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      await (service as any).getMonthlyTrend('test-company');

      const [query] = mockPrisma.$queryRaw.mock.calls[0];

      // Verify date filtering is properly parameterized and structured
      expect(query).toContain("DATE_TRUNC('month', CURRENT_DATE - INTERVAL '12 months')");
      expect(query).toContain("status IN ('Approved')");
      expect(query).toContain("DATE_TRUNC('month', date)");
    });
  });

  describe('Query Performance Validation', () => {
    it('should execute queries with single parameter binding', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      const companyId = 'company-456';
      await (service as any).getMonthlyTrend(companyId);

      // Verify exactly one parameter is passed
      const calls = mockPrisma.$queryRaw.mock.calls;
      expect(calls).toHaveLength(1);
      expect(calls[0]).toHaveLength(2); // [query, parameter]

      const [query, param] = calls[0];
      expect(typeof query).toBe('string');
      expect(param).toBe(companyId);
    });

    it('should maintain query structure integrity', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      await (service as any).getMonthlyTrend('test');

      const [query] = mockPrisma.$queryRaw.mock.calls[0];

      // Verify query has proper SQL structure
      expect(query.trim().startsWith('SELECT')).toBe(true);
      expect(query).toContain('FROM "Expense"');
      expect(query).toContain('WHERE "companyId" = $1');
      expect(query).toContain('AND status IN');
      expect(query).toContain('AND date >=');
      expect(query).toContain('GROUP BY');
      expect(query).toContain('ORDER BY');

      // Verify no dangerous patterns
      expect(query).not.toMatch(/\$\{.*\}/); // No template literals
      expect(query).not.toContain('DROP TABLE');
      expect(query).not.toContain('DELETE FROM');
    });
  });
});
