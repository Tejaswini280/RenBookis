import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from './auth';
import { authorizeAction, validateRequest } from '../middleware/security';
import { asyncHandler } from '../utils/errors';
import { z } from 'zod';
import type { Budget, Expense } from '@prisma/client';

const router = Router();

// Validation schemas
const createBudgetSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    budgetedAmount: z.number().positive(),
    categoryId: z.string().optional(),
    projectId: z.string().optional(),
    period: z.enum(['monthly', 'quarterly', 'yearly']),
    startDate: z.string().refine(date => !isNaN(Date.parse(date)), 'Invalid date'),
    endDate: z.string().refine(date => !isNaN(Date.parse(date)), 'Invalid date'),
  })
});

const updateBudgetSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    budgetedAmount: z.number().positive().optional(),
    spentAmount: z.number().min(0).optional(),
    isActive: z.boolean().optional(),
  })
});

// GET /api/budgets - List budgets for company
router.get('/', authMiddleware(), authorizeAction('budgets:view'), asyncHandler(async (req: any, res: Response): Promise<void> => {
  const { prisma, user } = req;
  const { page = 1, limit = 20, categoryId, projectId, period, isActive } = req.query;

  const pageNum = Math.max(parseInt(String(page), 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(String(limit), 10) || 20, 1), 100);

  const where: any = { companyId: user.companyId };

  if (categoryId) where.categoryId = categoryId;
  if (projectId) where.projectId = projectId;
  if (period) where.period = period;
  if (isActive !== undefined) where.isActive = isActive === 'true';

  const [budgets, total] = await Promise.all([
    prisma.budget.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, type: true } },
        project: { select: { id: true, name: true } },
        expenses: {
          select: { amount: true, status: true },
          where: { status: 'Approved' }
        }
      },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.budget.count({ where })
  ]);

  // Calculate actual spent amounts from expenses
  const budgetsWithSpent = budgets.map((budget: any) => {
    const actualSpent = budget.expenses.reduce((sum: number, expense: any) => sum + Number(expense.amount), 0);
    return {
      ...budget,
      spentAmount: actualSpent,
      expenses: undefined // Remove expenses array from response
    };
  });

  res.json({
    budgets: budgetsWithSpent,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    }
  });
}));

// GET /api/budgets/:id - Get budget by ID
router.get('/:id', authMiddleware(), authorizeAction('budgets:view'), asyncHandler(async (req: any, res: Response): Promise<void> => {
  const { prisma, user } = req;
  const { id } = req.params;

  const budget = await prisma.budget.findFirst({
    where: {
      id,
      companyId: user.companyId
    },
    include: {
      category: { select: { id: true, name: true, type: true } },
      project: { select: { id: true, name: true } },
      expenses: {
        select: {
          id: true,
          amount: true,
          description: true,
          date: true,
          status: true,
          employee: { select: { id: true, name: true } }
        },
        where: { status: 'Approved' },
        orderBy: { date: 'desc' }
      }
    }
  });

  if (!budget) {
    res.status(404).json({ error: 'Budget not found' });
    return;
  }

  // Calculate actual spent amounts from expenses
  const actualSpent = budget.expenses.reduce((sum: number, expense: any) => sum + Number(expense.amount), 0);

  res.json({
    ...budget,
    spentAmount: actualSpent
  });
}));

// POST /api/budgets - Create new budget
router.post('/', authMiddleware(), authorizeAction('budgets:create'), validateRequest(createBudgetSchema), asyncHandler(async (req: any, res: Response): Promise<void> => {
  const { prisma, user } = req;
  const { name, budgetedAmount, categoryId, projectId, period, startDate, endDate } = req.body;

  // Validate that category/project belongs to company if provided
  if (categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, companyId: user.companyId }
    });
    if (!category) {
      res.status(400).json({ error: 'Category not found in your company' });
      return;
    }
  }

  if (projectId) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, companyId: user.companyId }
    });
    if (!project) {
      res.status(400).json({ error: 'Project not found in your company' });
      return;
    }
  }

  const budget = await prisma.budget.create({
    data: {
      name,
      budgetedAmount,
      categoryId,
      projectId,
      period,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      companyId: user.companyId
    },
    include: {
      category: { select: { id: true, name: true, type: true } },
      project: { select: { id: true, name: true } }
    }
  });

  res.status(201).json(budget);
}));

// PATCH /api/budgets/:id - Update budget
router.patch('/:id', authMiddleware(), authorizeAction('budgets:update'), validateRequest(updateBudgetSchema), asyncHandler(async (req: any, res: Response): Promise<void> => {
  const { prisma, user } = req;
  const { id } = req.params;
  const updates = req.body;

  // Verify budget belongs to company
  const existingBudget = await prisma.budget.findFirst({
    where: { id, companyId: user.companyId }
  });

  if (!existingBudget) {
    res.status(404).json({ error: 'Budget not found' });
    return;
  }

  const updatedBudget = await prisma.budget.update({
    where: { id },
    data: updates,
    include: {
      category: { select: { id: true, name: true, type: true } },
      project: { select: { id: true, name: true } }
    }
  });

  res.json(updatedBudget);
}));

// DELETE /api/budgets/:id - Delete budget
router.delete('/:id', authMiddleware(), authorizeAction('budgets:delete'), asyncHandler(async (req: any, res: Response): Promise<void> => {
  const { prisma, user } = req;
  const { id } = req.params;

  // Verify budget belongs to company
  const budget = await prisma.budget.findFirst({
    where: { id, companyId: user.companyId }
  });

  if (!budget) {
    res.status(404).json({ error: 'Budget not found' });
    return;
  }

  await prisma.budget.delete({ where: { id } });
  res.json({ message: 'Budget deleted successfully' });
}));

// GET /api/budgets/analytics/summary - Budget analytics
router.get('/analytics/summary', authMiddleware(), authorizeAction('budgets:view'), asyncHandler(async (req: any, res: Response): Promise<void> => {
  const { prisma, user } = req;

  const budgets = await prisma.budget.findMany({
    where: { companyId: user.companyId, isActive: true },
    include: {
      expenses: {
        select: { amount: true },
        where: { status: 'Approved' }
      }
    }
  });

  const summary = budgets.reduce((acc: any, budget: any) => {
    const spent = budget.expenses.reduce((sum: number, expense: any) => sum + Number(expense.amount), 0);
    const budgeted = Number(budget.budgetedAmount);
    const variance = budgeted - spent;

    acc.totalBudgeted += budgeted;
    acc.totalSpent += spent;
    acc.totalVariance += variance;

    if (spent > budgeted) {
      acc.overBudget += 1;
    } else if (spent > budgeted * 0.8) {
      acc.nearLimit += 1;
    } else {
      acc.healthy += 1;
    }

    return acc;
  }, {
    totalBudgeted: 0,
    totalSpent: 0,
    totalVariance: 0,
    overBudget: 0,
    nearLimit: 0,
    healthy: 0,
    budgetCount: budgets.length
  });

  res.json(summary);
}));

export default router;
