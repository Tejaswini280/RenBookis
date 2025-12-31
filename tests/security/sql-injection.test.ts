import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdvancedAnalyticsService } from '../../server/src/services/advancedAnalyticsService.js';

// Mock Prisma client
const mockPrisma = {
  $queryRaw: vi.fn(),
  expense: {
    aggregate: vi.fn()
  }
};

describe('SQL Injection Prevention', () => {
  let service: AdvancedAnalyticsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AdvancedAnalyticsService(mockPrisma as any);
  });

  describe('Parameterized Queries', () => {
    it('should use parameterized queries for companyId filtering', async () => {
      // Mock the raw query to return sample data
      mockPrisma.$queryRaw.mockResolvedValue([
        { month: '2024-01-01', total: 1000 },
        { month: '2024-02-01', total: 1200 }
      ]);

      const companyId = 'company-123';
      await (service as any).getMonthlyTrend(companyId);

      // Verify that $queryRaw was called with parameterized query
      expect(mockPrisma.$queryRaw).toHaveBeenCalledWith(
        expect.stringContaining('WHERE "companyId" = $1'),
        companyId
      );

      // Verify that the query does NOT contain direct string interpolation
      const [query] = mockPrisma.$queryRaw.mock.calls[0];
      expect(query).not.toContain(`WHERE "companyId" = ${companyId}`);
      expect(query).toContain('WHERE "companyId" = $1');
    });

    it('should prevent SQL injection through companyId parameter', async () => {
      // Test with potentially malicious companyId
      const maliciousCompanyId = "'; DROP TABLE \"Expense\"; --";

      mockPrisma.$queryRaw.mockResolvedValue([]);

      await (service as any).getMonthlyTrend(maliciousCompanyId);

      // Verify the malicious input is passed as a parameter, not injected into SQL
      expect(mockPrisma.$queryRaw).toHaveBeenCalledWith(
        expect.any(String),
        maliciousCompanyId
      );

      // Verify the query structure is safe
      const [query] = mockPrisma.$queryRaw.mock.calls[0];
      expect(query).toContain('WHERE "companyId" = $1');
      expect(query).not.toContain(maliciousCompanyId); // Parameter is separate
    });

    it('should handle special characters in companyId safely', async () => {
      const specialCompanyId = 'company-123_with.special:chars@test';

      mockPrisma.$queryRaw.mockResolvedValue([]);

      await (service as any).getMonthlyTrend(specialCompanyId);

      // Verify special characters are handled safely through parameters
      expect(mockPrisma.$queryRaw).toHaveBeenCalledWith(
        expect.any(String),
        specialCompanyId
      );
    });
  });

  describe('Query Structure Validation', () => {
    it('should maintain proper SQL structure with parameters', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      await (service as any).getMonthlyTrend('test-company-id');

      const [query] = mockPrisma.$queryRaw.mock.calls[0];

      // Verify query contains expected SQL structure
      expect(query).toContain('SELECT');
      expect(query).toContain('FROM "Expense"');
      expect(query).toContain('WHERE "companyId" = $1');
      expect(query).toContain('GROUP BY');
      expect(query).toContain('ORDER BY');

      // Verify no template literal interpolation
      expect(query).not.toMatch(/\$\{.*\}/);
    });

    it('should use proper date filtering', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      await (service as any).getMonthlyTrend('test-company');

      const [query] = mockPrisma.$queryRaw.mock.calls[0];

      // Verify date filtering is properly parameterized
      expect(query).toContain("DATE_TRUNC('month', CURRENT_DATE - INTERVAL '12 months')");
      expect(query).toContain("status IN ('Approved')");
    });
  });
});
