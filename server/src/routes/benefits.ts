import { Router, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';

const router = Router();

// Validation schemas
const employeeBenefitSchema = z.object({
  employeeId: z.string(),
  benefitType: z.string(),
  provider: z.string().optional(),
  policyNumber: z.string().optional(),
  coverageAmount: z.number().optional(),
  employeeContribution: z.number().optional(),
  employerContribution: z.number().optional(),
  startDate: z.string(),
  endDate: z.string().optional(),
  notes: z.string().optional(),
});

const benefitPlanSchema = z.object({
  name: z.string(),
  type: z.string(),
  description: z.string().optional(),
  planDetails: z.any().optional(),
});

// Get all employee benefits for the company
router.get('/employee-benefits',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const { companyId } = req.user as { companyId: string };
      const { employeeId, benefitType, isActive } = req.query;

      const where: any = {
        employee: { companyId },
      };

      if (employeeId) where.employeeId = employeeId;
      if (benefitType) where.benefitType = benefitType;
      if (isActive !== undefined) where.isActive = isActive === 'true';

      const benefits = await prisma.employeeBenefit.findMany({
        where,
        include: {
          employee: {
            select: {
              name: true,
              email: true,
              department: true,
            },
          },
        },
        orderBy: { startDate: 'desc' },
      });

      res.json({ benefits });
    } catch (error) {
      console.error('Failed to get employee benefits:', error);
      res.status(500).json({
        error: 'Failed to get employee benefits',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Create employee benefit
router.post('/employee-benefits',
  enhancedAuthMiddleware(undefined, ['employees:create']),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const { companyId } = req.user as { companyId: string };
      const data = employeeBenefitSchema.parse(req.body);

      // Verify employee belongs to company
      const employee = await prisma.employee.findFirst({
        where: { id: data.employeeId, companyId },
      });

      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      const benefit = await prisma.employeeBenefit.create({
        data: {
          ...data,
          startDate: new Date(data.startDate),
          endDate: data.endDate ? new Date(data.endDate) : null,
        },
        include: {
          employee: {
            select: {
              name: true,
              email: true,
              department: true,
            },
          },
        },
      });

      res.json(benefit);
    } catch (error) {
      console.error('Failed to create employee benefit:', error);
      res.status(500).json({
        error: 'Failed to create employee benefit',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Update employee benefit
router.patch('/employee-benefits/:benefitId',
  enhancedAuthMiddleware(undefined, ['employees:update']),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const { companyId } = req.user as { companyId: string };
      const { benefitId } = req.params;
      const data = req.body;

      // Verify benefit belongs to company
      const existingBenefit = await prisma.employeeBenefit.findFirst({
        where: {
          id: benefitId,
          employee: { companyId },
        },
      });

      if (!existingBenefit) {
        return res.status(404).json({ error: 'Benefit not found' });
      }

      const benefit = await prisma.employeeBenefit.update({
        where: { id: benefitId },
        data: {
          ...data,
          startDate: data.startDate ? new Date(data.startDate) : undefined,
          endDate: data.endDate ? new Date(data.endDate) : null,
        },
        include: {
          employee: {
            select: {
              name: true,
              email: true,
              department: true,
            },
          },
        },
      });

      res.json(benefit);
    } catch (error) {
      console.error('Failed to update employee benefit:', error);
      res.status(500).json({
        error: 'Failed to update employee benefit',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Delete employee benefit
router.delete('/employee-benefits/:benefitId',
  enhancedAuthMiddleware(undefined, ['employees:delete']),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const { companyId } = req.user as { companyId: string };
      const { benefitId } = req.params;

      // Verify benefit belongs to company
      const existingBenefit = await prisma.employeeBenefit.findFirst({
        where: {
          id: benefitId,
          employee: { companyId },
        },
      });

      if (!existingBenefit) {
        return res.status(404).json({ error: 'Benefit not found' });
      }

      await prisma.employeeBenefit.delete({
        where: { id: benefitId },
      });

      res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete employee benefit:', error);
      res.status(500).json({
        error: 'Failed to delete employee benefit',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Get benefit plans for the company
router.get('/plans',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const { companyId } = req.user as { companyId: string };

      const plans = await prisma.benefitPlan.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
      });

      res.json({ plans });
    } catch (error) {
      console.error('Failed to get benefit plans:', error);
      res.status(500).json({
        error: 'Failed to get benefit plans',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Create benefit plan
router.post('/plans',
  enhancedAuthMiddleware(undefined, ['employees:create']),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const { companyId } = req.user as { companyId: string };
      const data = benefitPlanSchema.parse(req.body);

      const plan = await prisma.benefitPlan.create({
        data: {
          ...data,
          companyId,
        },
      });

      res.json(plan);
    } catch (error) {
      console.error('Failed to create benefit plan:', error);
      res.status(500).json({
        error: 'Failed to create benefit plan',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Update benefit plan
router.patch('/plans/:planId',
  enhancedAuthMiddleware(undefined, ['employees:update']),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const { companyId } = req.user as { companyId: string };
      const { planId } = req.params;

      // Verify plan belongs to company
      const existingPlan = await prisma.benefitPlan.findFirst({
        where: { id: planId, companyId },
      });

      if (!existingPlan) {
        return res.status(404).json({ error: 'Benefit plan not found' });
      }

      const plan = await prisma.benefitPlan.update({
        where: { id: planId },
        data: req.body,
      });

      res.json(plan);
    } catch (error) {
      console.error('Failed to update benefit plan:', error);
      res.status(500).json({
        error: 'Failed to update benefit plan',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Get employee benefits summary
router.get('/employee-benefits-summary/:employeeId',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const { companyId } = req.user as { companyId: string };
      const { employeeId } = req.params;

      const benefits = await prisma.employeeBenefit.findMany({
        where: {
          employeeId,
          employee: { companyId },
          isActive: true,
        },
        orderBy: { startDate: 'desc' },
      });

      const summary = {
        totalBenefits: benefits.length,
        monthlyEmployeeCost: benefits.reduce((sum, b) => sum + Number(b.employeeContribution || 0), 0),
        monthlyEmployerCost: benefits.reduce((sum, b) => sum + Number(b.employerContribution || 0), 0),
        totalCoverage: benefits.reduce((sum, b) => sum + Number(b.coverageAmount || 0), 0),
        benefitsByType: benefits.reduce((acc, benefit) => {
          acc[benefit.benefitType] = (acc[benefit.benefitType] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        benefits,
      };

      res.json(summary);
    } catch (error) {
      console.error('Failed to get employee benefits summary:', error);
      res.status(500).json({
        error: 'Failed to get employee benefits summary',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

export default router;
