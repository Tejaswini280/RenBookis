import { describe, it, expect, beforeEach, vi } from 'vitest';
import { canPerformAction, authorizeAction } from '../../server/src/middleware/security.js';
import type { Request, Response } from 'express';

// Mock Prisma client
const mockPrisma = {
  company: {
    findUnique: vi.fn()
  }
};

describe('Authorization Security', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: vi.Mock;

  beforeEach(() => {
    mockReq = {
      user: {
        id: 'user-123',
        role: 'Employee',
        companyId: 'company-123'
      }
    };
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn()
    };
    mockNext = vi.fn();

    // Reset mocks
    vi.clearAllMocks();
    (mockReq as any).prisma = mockPrisma;
  });

  describe('canPerformAction', () => {
    it('should deny access when user has no role', async () => {
      mockReq.user = { id: 'user-123', companyId: 'company-123' };

      const result = await canPerformAction(mockReq as Request, 'expense:create');

      expect(result).toBe(false);
    });

    it('should allow access for SuperAdmin users', async () => {
      mockReq.user = {
        id: 'user-123',
        role: 'SuperAdmin',
        companyId: 'company-123'
      };

      const result = await canPerformAction(mockReq as Request, 'any:action');

      expect(result).toBe(true);
    });

    it('should deny access when Prisma is not available', async () => {
      (mockReq as any).prisma = undefined;

      const result = await canPerformAction(mockReq as Request, 'expense:create');

      expect(result).toBe(false);
    });

    it('should deny access when company is not found', async () => {
      mockPrisma.company.findUnique.mockResolvedValue(null);

      const result = await canPerformAction(mockReq as Request, 'expense:create');

      expect(result).toBe(false);
      expect(mockPrisma.company.findUnique).toHaveBeenCalledWith({
        where: { id: 'company-123' },
        select: { rbac: true }
      });
    });

    it('should deny access when RBAC is not configured for role', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        rbac: {
          roles: {
            Admin: { actions: ['expense:create'] }
            // No config for Employee role
          }
        }
      });

      const result = await canPerformAction(mockReq as Request, 'expense:create');

      expect(result).toBe(false);
    });

    it('should allow access when action is permitted', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        rbac: {
          roles: {
            Employee: { actions: ['expense:create', 'expense:edit'] }
          }
        }
      });

      const result = await canPerformAction(mockReq as Request, 'expense:create');

      expect(result).toBe(true);
    });

    it('should deny access when action is not permitted', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        rbac: {
          roles: {
            Employee: { actions: ['expense:create'] }
          }
        }
      });

      const result = await canPerformAction(mockReq as Request, 'expense:delete');

      expect(result).toBe(false);
    });

    it('should be case insensitive for actions', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        rbac: {
          roles: {
            Employee: { actions: ['EXPENSE:CREATE'] }
          }
        }
      });

      const result = await canPerformAction(mockReq as Request, 'expense:create');

      expect(result).toBe(true);
    });

    it('should deny access on database errors', async () => {
      mockPrisma.company.findUnique.mockRejectedValue(new Error('Database error'));

      const result = await canPerformAction(mockReq as Request, 'expense:create');

      expect(result).toBe(false);
    });
  });

  describe('authorizeAction middleware', () => {
    it('should call next when action is permitted', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        rbac: {
          roles: {
            Employee: { actions: ['expense:create'] }
          }
        }
      });

      const middleware = authorizeAction('expense:create');
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should return 403 when action is not permitted', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        rbac: {
          roles: {
            Employee: { actions: ['expense:create'] }
          }
        }
      });

      const middleware = authorizeAction('expense:delete');
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Forbidden',
        message: 'Not allowed: expense:delete'
      });
    });

    it('should handle multiple required actions', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        rbac: {
          roles: {
            Employee: { actions: ['expense:create', 'expense:edit'] }
          }
        }
      });

      const middleware = authorizeAction(['expense:create', 'expense:edit']);
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should deny access when any required action is not permitted', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        rbac: {
          roles: {
            Employee: { actions: ['expense:create'] }
          }
        }
      });

      const middleware = authorizeAction(['expense:create', 'expense:delete']);
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(403);
    });

    it('should fail closed (403) on internal errors', async () => {
      mockPrisma.company.findUnique.mockRejectedValue(new Error('Database error'));

      const middleware = authorizeAction('expense:create');
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Forbidden',
        message: 'Not allowed: expense:create'
      });
    });
  });
});
