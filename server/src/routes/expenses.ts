import { Router } from 'express';
import { authMiddleware } from './auth.js';
import { authorizeAction } from '../middleware/security.js';
import type { PrismaClient } from '@prisma/client';
import { AnomalyDetectionService } from '../services/anomalyDetectionService.js';
import { cacheUtils, cacheKeys } from '../middleware/cache.js';
// Removed getQueryOptimizer import - simplified caching logic

const router = Router();

// Validation helper functions
const validateExpenseData = (payload: any) => {
  const errors: string[] = [];
  
  // Validate amount
  const amount = Number(payload.amount);
  if (isNaN(amount) || amount <= 0) {
    errors.push('Amount must be a positive number');
  }
  
  // Validate description
  if (!payload.description || typeof payload.description !== 'string' || payload.description.trim().length === 0) {
    errors.push('Description is required and cannot be empty');
  }
  
  // Validate category
  if (!payload.category || typeof payload.category !== 'string' || payload.category.trim().length === 0) {
    errors.push('Category is required and cannot be empty');
  }
  
  // Validate date
  if (payload.date) {
    const dateValue = new Date(payload.date);
    if (isNaN(dateValue.getTime())) {
      errors.push('Invalid date format');
    }
  }
  
  // Validate employeeId (optional in payload, will use current user if not provided)
  if (payload.employeeId && typeof payload.employeeId !== 'string') {
    errors.push('Employee ID must be a string');
  }
  
  // Validate currency
  if (payload.currency && typeof payload.currency !== 'string') {
    errors.push('Currency must be a string');
  }
  
  // Validate fxRate
  if (payload.fxRate !== undefined) {
    const fxRate = Number(payload.fxRate);
    if (isNaN(fxRate) || fxRate <= 0) {
      errors.push('FX Rate must be a positive number');
    }
  }
  
  return errors;
};

router.get('/', authMiddleware(), authorizeAction('expense:read'), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  
  // Parse query parameters with defaults
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100); // Max 100 items per page
  const offset = (page - 1) * limit;
  const {status} = req.query;
  const {category} = req.query;
  const {search} = req.query;
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc';

  // Build where clause
  const where: any = { companyId };

  if (status) {
    where.status = status;
  }

  if (category) {
    where.category = category;
  }

  if (search) {
    where.OR = [
      { description: { contains: search, mode: 'insensitive' } },
      { merchant: { contains: search, mode: 'insensitive' } },
      { employee: { name: { contains: search, mode: 'insensitive' } } }
    ];
  }

  // Build order by clause
  const orderBy: any = {};
  orderBy[sortBy] = sortOrder;

  // Create cache key based on query parameters
  const cacheKey = cacheKeys.expenseList(companyId, { page, limit, status, category, search, sortBy, sortOrder });

  try {
    // Check cache first to avoid complex nested logic
    const cachedResult = await cacheUtils.get(cacheKey);
    let items: any[], totalCount: number;

    if (cachedResult) {
      [items, totalCount] = cachedResult as [any[], number];
    } else {
      // Execute queries without nested caching logic
      const [data, count] = await Promise.all([
        prisma.expense.findMany({
          where,
          orderBy,
          take: limit,
          skip: offset,
          select: {
            id: true,
            amount: true,
            amountBase: true,
            category: true,
            description: true,
            date: true,
            paymentMethod: true,
            status: true,
            currency: true,
            fxRate: true,
            createdAt: true,
            updatedAt: true,
            employee: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            project: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }),
        prisma.expense.count({ where })
      ]);

      items = data;
      totalCount = count;

      // Cache the result
      await cacheUtils.set(cacheKey, [items, totalCount], 300); // 5 minutes TTL
    }

    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      data: items,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);

    // Fallback to direct query if cache fails
    try {
      const [items, totalCount] = await Promise.all([
        prisma.expense.findMany({
          where,
          orderBy,
          take: limit,
          skip: offset,
          select: {
            id: true,
            amount: true,
            amountBase: true,
            category: true,
            description: true,
            date: true,
            paymentMethod: true,
            status: true,
            currency: true,
            fxRate: true,
            createdAt: true,
            updatedAt: true,
            employee: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            project: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }),
        prisma.expense.count({ where })
      ]);

      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        data: items,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      });
    } catch (fallbackError) {
      console.error('Fallback query also failed:', fallbackError);
      res.status(500).json({ error: 'Failed to fetch expenses' });
    }
  }
});

router.get('/categories', authMiddleware(), authorizeAction('expense:read'), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const categories = await prisma.category.findMany({ 
    where: { companyId }, 
    orderBy: { name: 'asc' } 
  });
  res.json(categories);
});

router.get('/:id', authMiddleware(), authorizeAction('expense:read'), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  
  try {
    const expense = await prisma.expense.findFirst({ 
      where: { id, companyId } 
    });
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    res.json(expense);
  } catch (e) {
    // console.error('Failed to fetch expense:', e);
    res.status(500).json({ error: 'Failed to fetch expense' });
  }
});

// Create category
router.post('/categories', authMiddleware(['Admin','Accountant','Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const payload = req.body || {};
  const data: any = {
    name: String(payload.name || '').trim(),
    type: String(payload.type || 'Other'),
    budgetLimit: payload.budgetLimit != null ? Number(payload.budgetLimit) : undefined,
    companyId,
  };
  if (!data.name) return res.status(400).json({ error: 'Name is required' });
  const existing = await prisma.category.findFirst({ where: { companyId, name: data.name } });
  if (existing) return res.status(400).json({ error: 'Category with this name already exists' });
  const created = await prisma.category.create({ data });
  res.json(created);
});

// Update category
router.patch('/categories/:id', authMiddleware(['Admin','Accountant','Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const {id} = req.params;
  const payload = req.body || {};
  const updates: any = {};
  if (payload.name != null) updates.name = String(payload.name).trim();
  if (payload.type != null) updates.type = String(payload.type);
  if (payload.budgetLimit !== undefined) updates.budgetLimit = payload.budgetLimit === null ? null : Number(payload.budgetLimit);
  try {
    // Ensure category belongs to company
    const existing = await prisma.category.findFirst({ where: { id, companyId } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    const updated = await prisma.category.update({ where: { id, companyId }, data: updates });
    res.json(updated);
  } catch (e) {
    res.status(400).json({ error: 'Failed to update category' });
  }
});

// Delete category
router.delete('/categories/:id', authMiddleware(['Admin','Accountant','Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const {id} = req.params;
  try {
    const existing = await prisma.category.findFirst({ where: { id, companyId } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    await prisma.category.delete({ where: { id, companyId } });
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: 'Failed to delete category' });
  }
});

router.post('/', authMiddleware(['Admin','Accountant','Employee','Manager']), authorizeAction('expense:create'), async (req: any, res) => {
  const {prisma} = req;
  const { companyId, sub, role } = req.user;
  const payload = req.body;
  
  // Validate input data
  const validationErrors = validateExpenseData(payload);
  if (validationErrors.length > 0) {
    return res.status(400).json({ 
      error: 'Validation failed', 
      details: validationErrors 
    });
  }
  
  // Sanitize and process data
  const amount = Number(payload.amount);
  const fxRate = Number(payload.fxRate || 1);
  const currency = payload.currency || 'USD';
  const amountBase = amount * fxRate;
  const dateValue = payload.date ? new Date(payload.date) : new Date();
  
  // Ensure employeeId and employeeName are set (use current user if not provided)
  let {employeeId} = payload;
  let employeeName = payload.employeeName || req.user.name || 'Unknown Employee';
  
  // If no employeeId provided or if employeeId is actually a User ID, find the employee record for the current user
  if (!employeeId || employeeId === req.user.sub) {
    // console.log('🔍 No employeeId provided or employeeId is User ID, looking up employee for user:', req.user.email, 'companyId:', companyId);
    try {
      const employee = await prisma.employee.findFirst({
        where: { email: req.user.email, companyId }
      });
      if (employee) {
        employeeId = employee.id;
        employeeName = employee.name;
        // console.log('✅ Found employee:', employee.id, employee.name);
      } else {
        // Auto-create employee record for the user
        console.log('🔄 No employee found for user, auto-creating employee record:', req.user.email);
        try {
          const newEmployee = await prisma.employee.create({
            data: {
              name: req.user.name || 'Unknown Employee',
              email: req.user.email,
              department: 'General',
              position: 'Employee',
              salary: 0, // Default salary as Decimal
              hireDate: new Date(),
              status: 'Active',
              companyId
            }
          });
          employeeId = newEmployee.id;
          employeeName = newEmployee.name;
          console.log('✅ Auto-created employee:', newEmployee.id, newEmployee.name);

          // Update user record to link to the employee
          await prisma.user.update({
            where: { id: req.user.sub },
            data: { employeeId: newEmployee.id }
          });
        } catch (createError) {
          console.error('Failed to auto-create employee record:', createError);
          return res.status(500).json({
            error: 'Failed to create employee record',
            message: 'Unable to create an employee record for your account. Please contact your administrator.'
          });
        }
      }
    } catch (e) {
      console.error('Failed to find employee record:', e);
      return res.status(500).json({
        error: 'Failed to find employee record',
        message: 'An error occurred while looking up your employee record.'
      });
    }
  }
  
  // Validate that employee belongs to the same company (only if employeeId was provided and is different from what we found)
  if (payload.employeeId && payload.employeeId !== employeeId && payload.employeeId !== req.user.sub) {
    try {
      const employee = await prisma.employee.findFirst({
        where: { id: payload.employeeId, companyId }
      });
      if (!employee) {
        return res.status(403).json({ error: 'Employee not found in your company' });
      }
    } catch (e) {
      return res.status(403).json({ error: 'Invalid employee ID' });
    }
  }
  
  try {
    // console.log('🔍 Creating expense with employeeId:', employeeId, 'employeeName:', employeeName);
    
    const expenseData = {
      amount,
      amountBase,
      currency,
      fxRate,
      category: payload.category,
      description: payload.description,
      date: dateValue,
      merchant: payload.merchant || null,
      status: payload.status || 'Draft',
      receiptUrl: payload.receiptUrl || null,
      employeeId,
      employeeName,
      paymentMethod: payload.paymentMethod || null,
      notes: payload.notes || null,
      projectId: payload.projectId || null,
      companyId
    };
    
    // Filter out undefined values
    const cleanData = Object.fromEntries(
      Object.entries(expenseData).filter(([_, value]) => value !== undefined)
    );
    
    // console.log('🔍 Clean expense data:', cleanData);
    
    const created = await prisma.expense.create({ data: cleanData as any });

    // Run basic anomaly detection asynchronously (don't block response)
    setImmediate(async () => {
      try {
        // Simple anomaly detection: check for unusual amounts
        const recentExpenses = await prisma.expense.findMany({
          where: {
            companyId,
            userId: created.userId,
            createdAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
            }
          },
          select: { amount: true }
        });

        if (recentExpenses.length > 5) {
          const amounts = recentExpenses.map((e: { amount: any }) => Number(e.amount));
          const avgAmount = amounts.reduce((a: number, b: number) => a + b, 0) / amounts.length;
          const stdDev = Math.sqrt(amounts.reduce((a: number, b: number) => a + Math.pow(b - avgAmount, 2), 0) / amounts.length);

          const currentAmount = Number(created.amount);
          const zScore = Math.abs(currentAmount - avgAmount) / stdDev;

          if (zScore > 2.5) { // More than 2.5 standard deviations
            console.log(`🚨 Amount anomaly detected for expense ${created.id}: $${currentAmount} vs avg $${avgAmount.toFixed(2)}`);
            try {
              (req as any).io.to(`company:${companyId}`).emit('expense:anomaly', {
                expenseId: created.id,
                type: 'amount_outlier',
                amount: currentAmount,
                average: avgAmount,
                severity: zScore > 3.5 ? 'high' : 'medium'
              });
            } catch {}
          }
        }
      } catch (error) {
        // Silently fail anomaly detection - don't break expense creation
      }
    });

    // realtime broadcast (company scoped)
    try { req.io.to(`company:${companyId}`).emit('expense:created', created); } catch {}
    res.json(created);
  } catch (e: any) {
    // console.error('Failed to create expense:', e);
    // console.error('Error details:', {
    //   code: e.code,
    //   meta: e.meta,
    //   message: e.message
    // });
    res.status(500).json({ 
      error: 'Failed to create expense',
      details: e.message,
      code: e.code
    });
  }
});

router.patch('/:id', authMiddleware(['Admin','Accountant','Manager','Employee']), authorizeAction('expense:edit'), async (req: any, res) => {
  const {prisma} = req;
  const { companyId, role, sub } = req.user;
  const {id} = req.params;
  const data = { ...req.body } as any;
  
  // First, verify the expense belongs to the user's company
  try {
    const existingExpense = await prisma.expense.findFirst({
      where: { id, companyId }
    });
    
    if (!existingExpense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    // Employees can only update their own expenses
    if (role === 'Employee' && existingExpense.employeeId !== sub) {
      return res.status(403).json({ error: 'You can only update your own expenses' });
    }
  } catch (e) {
    return res.status(500).json({ error: 'Failed to verify expense ownership' });
  }
  
  if (data.status && !['Admin','Accountant','Manager'].includes(role)) {
    // Check RBAC action for status change
    const ok = await (async () => {
      try { return await (await import('../middleware/security.js')).canPerformAction(req, 'expense:approve'); } catch { return false; }
    })();
    if (!ok) return res.status(403).json({ error: 'Forbidden' });
  }
  
  // Validate updates if provided
  if (data.amount !== undefined || data.description !== undefined || data.category !== undefined) {
    const validationErrors = validateExpenseData(data);
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validationErrors 
      });
    }
  }
  
  // Coerce and sanitize updates
  const updates: any = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    updates[k] = v;
  }
  if (updates.date) updates.date = new Date(updates.date);
  if (updates.amount != null) updates.amount = Number(updates.amount);
  if (updates.fxRate != null) updates.fxRate = Number(updates.fxRate);
  if (updates.amount != null && (updates.fxRate != null || updates.currency || true)) {
    const fx = updates.fxRate != null ? updates.fxRate : 1;
    updates.amountBase = Number(updates.amount) * Number(fx);
  }
  
  try {
    const updated = await prisma.expense.update({ 
      where: { id, companyId }, 
      data: updates 
    });
    try { req.io.to(`company:${companyId}`).emit('expense:updated', updated); } catch {}
    res.json(updated);
  } catch (e) {
    // console.error('Failed to update expense:', e);
    res.status(500).json({ error: 'Failed to update expense' });
  }
});

router.delete('/:id', authMiddleware(['Admin','Accountant','Manager']), authorizeAction(['delete:records']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const {id} = req.params;
  
  try {
    // Verify the expense belongs to the user's company
    const existingExpense = await prisma.expense.findFirst({
      where: { id, companyId }
    });
    
    if (!existingExpense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    await prisma.expense.delete({ where: { id, companyId } });
    try { req.io.to(`company:${companyId}`).emit('expense:deleted', { id }); } catch {}
    res.json({ ok: true });
  } catch (e) {
    // console.error('Failed to delete expense:', e);
    res.status(400).json({ error: 'Failed to delete expense' });
  }
});

// Bulk operations endpoint
router.post('/bulk', authMiddleware(), authorizeAction('expenses:edit'), async (req: any, res) => {
  const { prisma } = req;
  const { companyId, userId } = req.user;
  const { action, expenseIds, data } = req.body;

  if (!Array.isArray(expenseIds) || expenseIds.length === 0) {
    return res.status(400).json({ error: 'No expenses selected' });
  }

  if (expenseIds.length > 100) {
    return res.status(400).json({ error: 'Cannot process more than 100 expenses at once' });
  }

  try {
    // Verify all expenses belong to the company and get their current data
    const expenses = await prisma.expense.findMany({
      where: {
        id: { in: expenseIds },
        companyId
      },
      select: {
        id: true,
        status: true,
        category: true,
        employeeId: true,
        amount: true,
        description: true
      }
    });

    if (expenses.length !== expenseIds.length) {
      return res.status(404).json({ error: 'Some expenses not found or not accessible' });
    }

    let updatedExpenses: any[] = [];
    const results: any[] = [];

    switch (action) {
      case 'approve':
        if (!req.permissions.includes('expenses:approve')) {
          return res.status(403).json({ error: 'Insufficient permissions to approve expenses' });
        }

        updatedExpenses = await prisma.expense.updateMany({
          where: {
            id: { in: expenseIds },
            companyId,
            status: { in: ['pending', 'submitted'] }
          },
          data: {
            status: 'approved',
            approvedBy: userId,
            approvedAt: new Date()
          }
        });

        results.push({
          action: 'approve',
          success: (updatedExpenses as any).count,
          total: expenseIds.length
        });
        break;

      case 'reject':
        if (!req.permissions.includes('expenses:approve')) {
          return res.status(403).json({ error: 'Insufficient permissions to reject expenses' });
        }

        updatedExpenses = await prisma.expense.updateMany({
          where: {
            id: { in: expenseIds },
            companyId,
            status: { in: ['pending', 'submitted', 'approved'] }
          },
          data: {
            status: 'rejected',
            approvedBy: userId,
            approvedAt: new Date()
          }
        });

        results.push({
          action: 'reject',
          success: (updatedExpenses as any).count,
          total: expenseIds.length
        });
        break;

      case 'delete':
        if (!req.permissions.includes('expenses:delete')) {
          return res.status(403).json({ error: 'Insufficient permissions to delete expenses' });
        }

        const deletedExpenses = await prisma.expense.deleteMany({
          where: {
            id: { in: expenseIds },
            companyId
          }
        });

        results.push({
          action: 'delete',
          success: deletedExpenses.count,
          total: expenseIds.length
        });
        break;

      case 'update_category':
        if (!req.permissions.includes('expenses:edit')) {
          return res.status(403).json({ error: 'Insufficient permissions to update expenses' });
        }

        if (!data?.category) {
          return res.status(400).json({ error: 'Category is required for update' });
        }

        updatedExpenses = await prisma.expense.updateMany({
          where: {
            id: { in: expenseIds },
            companyId
          },
          data: {
            category: data.category
          }
        });

        results.push({
          action: 'update_category',
          success: (updatedExpenses as any).count,
          total: expenseIds.length,
          data: { category: data.category }
        });
        break;

      case 'update_status':
        if (!req.permissions.includes('expenses:edit')) {
          return res.status(403).json({ error: 'Insufficient permissions to update expenses' });
        }

        if (!data?.status) {
          return res.status(400).json({ error: 'Status is required for update' });
        }

        const validStatuses = ['pending', 'submitted', 'approved', 'rejected', 'paid'];
        if (!validStatuses.includes(data.status)) {
          return res.status(400).json({ error: 'Invalid status' });
        }

        updatedExpenses = await prisma.expense.updateMany({
          where: {
            id: { in: expenseIds },
            companyId
          },
          data: {
            status: data.status
          }
        });

        results.push({
          action: 'update_status',
          success: (updatedExpenses as any).count,
          total: expenseIds.length,
          data: { status: data.status }
        });
        break;

      default:
        return res.status(400).json({ error: 'Invalid bulk action' });
    }

    // Log bulk operation for audit
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: `bulk_${action}`,
        resource: 'expense',
        resourceId: expenseIds.join(','),
        details: {
          expenseIds,
          count: expenseIds.length,
          action,
          data
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    // Emit real-time update
    if (req.io && req.companyId) {
      req.io.to(`company-${companyId}`).emit('expenses:updated', {
        action: 'bulk_update',
        expenseIds,
        updatedAction: action,
        data
      });
    }

    // Clear relevant caches
    await cacheUtils.invalidateOnChange('expense', expenseIds.join(','), companyId);

    res.json({
      success: true,
      results,
      message: `Successfully processed ${results[0]?.success || 0} of ${expenseIds.length} expenses`
    });

  } catch (error) {
    console.error('Bulk expense operation error:', error);
    res.status(500).json({
      error: 'Failed to process bulk operation',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;


