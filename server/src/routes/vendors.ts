import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';
import { validateRequest } from '../middleware/security.js';
import { authorizeAction } from '../middleware/security.js';
import { z } from 'zod';
import { cacheUtils } from '../middleware/cache.js';
import { isValidTaxId } from '../utils/validation.js';

const router = Router();

// Validation schemas
const createVendorSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Vendor name is required'),
    email: z.string().email('Valid email is required'),
    phone: z.string().optional(),
    address: z.string().optional(),
    taxId: z.string()
      .max(20, 'Tax ID too long')
      .refine((val) => {
        if (!val || val.trim() === '') return true; // Allow empty values
        return isValidTaxId(val);
      }, 'Invalid Tax ID format (EIN: XX-XXXXXXX, SSN: XXX-XX-XXXX, or VAT ID)')
      .optional(),
    paymentTerms: z.number().int().min(0).max(365).default(30),
    status: z.enum(['Active', 'Inactive']).default('Active'),
    services: z.array(z.string()).default([]),
    payoutTerms: z.string().optional(),
    bankDetails: z.string().optional(),
  }),
});

// Bill/Payable validation schemas
const createBillSchema = z.object({
  body: z.object({
    vendorId: z.string().cuid('Invalid vendor ID'),
    billNumber: z.string().min(1, 'Bill number is required'),
    issueDate: z.string().datetime('Invalid issue date'),
    dueDate: z.string().datetime('Invalid due date'),
    amount: z.number().positive('Amount must be positive'),
    description: z.string().min(1, 'Description is required'),
    category: z.string().min(1, 'Category is required'),
    status: z.enum(['Draft', 'Sent', 'Approved', 'Paid', 'Overdue', 'Cancelled']).default('Draft'),
    notes: z.string().optional(),
    taxRate: z.number().min(0).max(100).default(0),
    taxAmount: z.number().min(0).default(0),
    items: z.array(z.object({
      description: z.string().min(1),
      quantity: z.number().positive(),
      rate: z.number().positive(),
      amount: z.number().positive(),
    })).optional(),
  }),
});

const updateBillSchema = z.object({
  body: z.object({
    billNumber: z.string().optional(),
    issueDate: z.string().datetime().optional(),
    dueDate: z.string().datetime().optional(),
    amount: z.number().positive().optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    status: z.enum(['Draft', 'Sent', 'Approved', 'Paid', 'Overdue', 'Cancelled']).optional(),
    notes: z.string().optional(),
    taxRate: z.number().min(0).max(100).optional(),
    taxAmount: z.number().min(0).optional(),
  }),
  params: z.object({
    id: z.string().cuid('Invalid bill ID'),
  }),
});

// Payment validation schemas
const createPaymentSchema = z.object({
  body: z.object({
    billId: z.string().cuid('Invalid bill ID'),
    amount: z.number().positive('Payment amount must be positive'),
    paymentDate: z.string().datetime('Invalid payment date'),
    paymentMethod: z.enum(['Check', 'Wire Transfer', 'ACH', 'Credit Card', 'Cash', 'Other']),
    reference: z.string().optional(),
    notes: z.string().optional(),
  }),
});

const bulkPaymentSchema = z.object({
  body: z.object({
    payments: z.array(z.object({
      billId: z.string().cuid(),
      amount: z.number().positive(),
      paymentMethod: z.enum(['Check', 'Wire Transfer', 'ACH', 'Credit Card', 'Cash', 'Other']),
      reference: z.string().optional(),
    })),
  }),
});

const updateVendorSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Vendor name is required').optional(),
    email: z.string().email('Valid email is required').optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    taxId: z.string()
      .max(20, 'Tax ID too long')
      .refine((val) => {
        if (!val || val.trim() === '') return true; // Allow empty values
        return isValidTaxId(val);
      }, 'Invalid Tax ID format (EIN: XX-XXXXXXX, SSN: XXX-XX-XXXX, or VAT ID)')
      .optional(),
    paymentTerms: z.number().int().min(0).max(365).optional(),
    status: z.enum(['Active', 'Inactive']).optional(),
    services: z.array(z.string()).optional(),
    payoutTerms: z.string().optional(),
    bankDetails: z.string().optional(),
  }),
  params: z.object({
    id: z.string().cuid('Invalid vendor ID'),
  }),
});

// GET /api/vendors - List vendors
router.get('/', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const {
      page = 1,
      limit = 20,
      search,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: any = { companyId };

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
        { services: { hasSome: [search as string] } },
      ];
    }

    if (status) {
      where.status = status;
    }

    // Get vendors with pagination
    const [vendors, total] = await Promise.all([
      prisma.vendor.findMany({
        where,
        orderBy: { [sortBy as string]: sortOrder },
        skip,
        take: limitNum,
        include: {
          _count: {
            select: { bills: true },
          },
        },
      }),
      prisma.vendor.count({ where }),
    ]);

    res.json({
      vendors,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Error fetching vendors:', error);
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

// GET /api/vendors/:id - Get single vendor
// Constrain :id to cuid to avoid swallowing routes like /bills and /dashboard
router.get('/:id([a-z0-9]{25,})', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const { id } = req.params;

    const vendor = await prisma.vendor.findFirst({
      where: {
        id,
        companyId,
      },
      include: {
        bills: {
          orderBy: { dueDate: 'desc' },
          take: 10,
        },
        _count: {
          select: { bills: true },
        },
      },
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    res.json({ vendor });
  } catch (error) {
    console.error('Error fetching vendor:', error);
    res.status(500).json({ error: 'Failed to fetch vendor' });
  }
});

// POST /api/vendors - Create vendor
router.post('/', authMiddleware(), validateRequest(createVendorSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const vendorData = req.body;

    // Check if vendor with this email already exists for this company
    const existing = await prisma.vendor.findFirst({
      where: {
        companyId,
        email: vendorData.email,
      },
    });

    if (existing) {
      return res.status(400).json({
        error: 'Vendor with this email already exists',
      });
    }

    const vendor = await prisma.vendor.create({
      data: {
        ...vendorData,
        companyId,
      },
      include: {
        _count: {
          select: { bills: true },
        },
      },
    });

    res.status(201).json({ vendor });
  } catch (error) {
    console.error('Error creating vendor:', error);
    res.status(500).json({ error: 'Failed to create vendor' });
  }
});

// PATCH /api/vendors/:id - Update vendor
router.patch('/:id([a-z0-9]{25,})', authMiddleware(), validateRequest(updateVendorSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const { id } = req.params;
    const updateData = req.body;

    // Check if vendor exists and belongs to company
    const existing = await prisma.vendor.findFirst({
      where: {
        id,
        companyId,
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // If email is being updated, check for uniqueness
    if (updateData.email && updateData.email !== existing.email) {
      const emailExists = await prisma.vendor.findFirst({
        where: {
          companyId,
          email: updateData.email,
          id: { not: id },
        },
      });

      if (emailExists) {
        return res.status(400).json({
          error: 'Vendor with this email already exists',
        });
      }
    }

    const vendor = await prisma.vendor.update({
      where: { id },
      data: {
        ...updateData,
        updatedAt: new Date(),
      },
      include: {
        _count: {
          select: { bills: true },
        },
      },
    });

    res.json({ vendor });
  } catch (error) {
    console.error('Error updating vendor:', error);
    res.status(500).json({ error: 'Failed to update vendor' });
  }
});

// DELETE /api/vendors/:id - Delete vendor
router.delete('/:id([a-z0-9]{25,})', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const { id } = req.params;

    // Check if vendor exists and belongs to company
    const existing = await prisma.vendor.findFirst({
      where: {
        id,
        companyId,
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Check if vendor has any bills
    const billsCount = await prisma.bill.count({
      where: { vendorId: id },
    });

    if (billsCount > 0) {
      return res.status(400).json({
        error: 'Cannot delete vendor with existing bills. Please delete all bills first.',
      });
    }

    await prisma.vendor.delete({
      where: { id },
    });

    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    console.error('Error deleting vendor:', error);
    res.status(500).json({ error: 'Failed to delete vendor' });
  }
});

// GET /api/vendors/stats - Get vendor statistics
router.get('/stats/summary', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const [totalVendors, activeVendors, totalBills, pendingBills] = await Promise.all([
      prisma.vendor.count({
        where: { companyId },
      }),
      prisma.vendor.count({
        where: { companyId, status: 'Active' },
      }),
      prisma.bill.count({
        where: { companyId },
      }),
      prisma.bill.count({
        where: { companyId, status: 'Pending' },
      }),
    ]);

    res.json({
      totalVendors,
      activeVendors,
      inactiveVendors: totalVendors - activeVendors,
      totalBills,
      pendingBills,
      paidBills: totalBills - pendingBills,
    });
  } catch (error) {
    console.error('Error fetching vendor stats:', error);
    res.status(500).json({ error: 'Failed to fetch vendor statistics' });
  }
});

// ===========================================
// BILL/PAYABLE MANAGEMENT ENDPOINTS
// ===========================================

// GET /api/vendors/bills - List all bills/payables
router.get('/bills', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const {
      page = 1,
      limit = 20,
      status,
      vendorId,
      startDate,
      endDate,
      search
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { companyId };

    if (status) where.status = status;
    if (vendorId) where.vendorId = vendorId;
    if (startDate || endDate) {
      where.dueDate = {};
      if (startDate) where.dueDate.gte = new Date(startDate as string);
      if (endDate) where.dueDate.lte = new Date(endDate as string);
    }
    if (search) {
      where.OR = [
        { description: { contains: search, mode: 'insensitive' } },
        { billNumber: { contains: search, mode: 'insensitive' } },
        { vendor: { name: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const [bills, total] = await Promise.all([
      prisma.bill.findMany({
        where,
        include: {
          vendor: {
            select: { id: true, name: true, email: true }
          },
          payments: {
            select: { amount: true, paymentDate: true },
            orderBy: { paymentDate: 'desc' }
          }
        },
        orderBy: { dueDate: 'asc' },
        skip,
        take: limitNum
      }),
      prisma.bill.count({ where })
    ]);

    res.json({
      bills,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching bills:', error);
    res.status(500).json({ error: 'Failed to fetch bills' });
  }
});

// POST /api/vendors/bills - Create a new bill/payable
router.post('/bills', authMiddleware(), authorizeAction('vendors:bills_create'), validateRequest(createBillSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const billData = req.body;

    // Verify vendor belongs to company
    const vendor = await prisma.vendor.findFirst({
      where: { id: billData.vendorId, companyId }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Calculate totals if items are provided
    let subtotal = billData.amount;
    let taxAmount = billData.taxAmount || 0;

    if (billData.items && billData.items.length > 0) {
      subtotal = billData.items.reduce((sum: number, item: any) => sum + item.amount, 0);
      taxAmount = (subtotal * billData.taxRate) / 100;
    }

    const total = subtotal + taxAmount;

    const bill = await prisma.bill.create({
      data: {
        ...billData,
        companyId,
        subtotal,
        taxAmount,
        total,
        items: billData.items || [],
        createdBy: userId
      },
      include: {
        vendor: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    // Clear cache
    await cacheUtils.invalidateOnChange('bill', bill.id, companyId);

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'vendor:bill:create',
        resource: 'bill',
        resourceId: bill.id,
        details: { billNumber: bill.billNumber, vendorId: bill.vendorId, amount: bill.total },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json(bill);
  } catch (error) {
    console.error('Error creating bill:', error);
    res.status(500).json({ error: 'Failed to create bill' });
  }
});

// PUT /api/vendors/bills/:id - Update a bill
router.put('/bills/:id', authMiddleware(), authorizeAction('vendors:bills_edit'), validateRequest(updateBillSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const { id } = req.params;
    const updateData = req.body;

    // Verify bill belongs to company
    const existingBill = await prisma.bill.findFirst({
      where: { id, companyId }
    });

    if (!existingBill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    const updatedBill = await prisma.bill.update({
      where: { id },
      data: updateData,
      include: {
        vendor: {
          select: { id: true, name: true, email: true }
        },
        payments: {
          select: { amount: true, paymentDate: true },
          orderBy: { paymentDate: 'desc' }
        }
      }
    });

    // Clear cache
    await cacheUtils.invalidateOnChange('bill', id, companyId);

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'vendor:bill:update',
        resource: 'bill',
        resourceId: id,
        details: updateData,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json(updatedBill);
  } catch (error) {
    console.error('Error updating bill:', error);
    res.status(500).json({ error: 'Failed to update bill' });
  }
});

// DELETE /api/vendors/bills/:id - Delete a bill
router.delete('/bills/:id', authMiddleware(), authorizeAction('vendors:bills_delete'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const { id } = req.params;

    // Verify bill belongs to company and check if it has payments
    const bill = await prisma.bill.findFirst({
      where: { id, companyId },
      include: {
        payments: true
      }
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    if (bill.payments.length > 0) {
      return res.status(400).json({ error: 'Cannot delete bill with existing payments' });
    }

    await prisma.bill.delete({
      where: { id }
    });

    // Clear cache
    await cacheUtils.invalidateOnChange('bill', id, companyId);

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'vendor:bill:delete',
        resource: 'bill',
        resourceId: id,
        details: { billNumber: bill.billNumber },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting bill:', error);
    res.status(500).json({ error: 'Failed to delete bill' });
  }
});

// POST /api/vendors/bills/bulk - Bulk operations on bills
router.post('/bills/bulk', authMiddleware(), authorizeAction('vendors:bills_edit'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const { action, billIds, data } = req.body;

    if (!Array.isArray(billIds) || billIds.length === 0) {
      return res.status(400).json({ error: 'No bills selected' });
    }

    if (billIds.length > 50) {
      return res.status(400).json({ error: 'Cannot process more than 50 bills at once' });
    }

    // Verify all bills belong to the company
    const bills = await prisma.bill.findMany({
      where: {
        id: { in: billIds },
        companyId
      }
    });

    if (bills.length !== billIds.length) {
      return res.status(404).json({ error: 'Some bills not found or not accessible' });
    }

    let result;

    switch (action) {
      case 'mark_paid':
        result = await prisma.bill.updateMany({
          where: {
            id: { in: billIds },
            companyId,
            status: { not: 'Paid' }
          },
          data: {
            status: 'Paid',
            paymentDate: new Date()
          }
        });
        break;

      case 'mark_approved':
        result = await prisma.bill.updateMany({
          where: {
            id: { in: billIds },
            companyId,
            status: { in: ['Draft', 'Sent'] }
          },
          data: {
            status: 'Approved'
          }
        });
        break;

      case 'delete':
        result = await prisma.bill.deleteMany({
          where: {
            id: { in: billIds },
            companyId
          }
        });
        break;

      case 'update_category':
        if (!data?.category) {
          return res.status(400).json({ error: 'Category is required for update_category action' });
        }
        result = await prisma.bill.updateMany({
          where: {
            id: { in: billIds },
            companyId
          },
          data: {
            category: data.category
          }
        });
        break;

      default:
        return res.status(400).json({ error: 'Invalid bulk action' });
    }

    // Clear cache
    await cacheUtils.invalidateOnChange('bill', billIds.join(','), companyId);

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: `vendor:bills:bulk_${action}`,
        resource: 'bill',
        resourceId: billIds.join(','),
        details: { action, billCount: billIds.length, data },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json({
      success: true,
      processed: result.count,
      total: billIds.length,
      action
    });

  } catch (error) {
    console.error('Bulk bill operation error:', error);
    res.status(500).json({ error: 'Failed to process bulk operation' });
  }
});

// ===========================================
// PAYMENT MANAGEMENT ENDPOINTS
// ===========================================

// GET /api/vendors/payments - List all payments
router.get('/payments', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const {
      page = 1,
      limit = 20,
      billId,
      startDate,
      endDate
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { companyId };

    if (billId) where.billId = billId;
    if (startDate || endDate) {
      where.paymentDate = {};
      if (startDate) where.paymentDate.gte = new Date(startDate as string);
      if (endDate) where.paymentDate.lte = new Date(endDate as string);
    }

    const [payments, total] = await Promise.all([
      prisma.billPayment.findMany({
        where,
        include: {
          bill: {
            include: {
              vendor: {
                select: { id: true, name: true }
              }
            }
          }
        },
        orderBy: { paymentDate: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.billPayment.count({ where })
    ]);

    res.json({
      payments,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// POST /api/vendors/payments - Create a payment
router.post('/payments', authMiddleware(), authorizeAction('vendors:bills_pay'), validateRequest(createPaymentSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const paymentData = req.body;

    // Verify bill belongs to company
    const bill = await prisma.bill.findFirst({
      where: { id: paymentData.billId, companyId }
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Check if payment amount exceeds remaining balance
    const existingPayments = await prisma.billPayment.findMany({
      where: { billId: paymentData.billId },
      select: { amount: true }
    });

    const totalPaid = existingPayments.reduce((sum: number, payment: any) => sum + payment.amount, 0);
    const remainingBalance = bill.total - totalPaid;

    if (paymentData.amount > remainingBalance) {
      return res.status(400).json({
        error: `Payment amount (${paymentData.amount}) exceeds remaining balance (${remainingBalance})`
      });
    }

    const payment = await prisma.billPayment.create({
      data: {
        ...paymentData,
        companyId,
        createdBy: userId
      },
      include: {
        bill: {
          include: {
            vendor: {
              select: { id: true, name: true }
            }
          }
        }
      }
    });

    // Update bill status if fully paid
    const newTotalPaid = totalPaid + paymentData.amount;
    if (newTotalPaid >= bill.total) {
      await prisma.bill.update({
        where: { id: paymentData.billId },
        data: { status: 'Paid' }
      });
    }

    // Clear cache
    await cacheUtils.invalidateOnChange('payment', payment.id, companyId);
    await cacheUtils.invalidateOnChange('bill', paymentData.billId, companyId);

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'vendor:payment:create',
        resource: 'payment',
        resourceId: payment.id,
        details: {
          billId: paymentData.billId,
          amount: paymentData.amount,
          paymentMethod: paymentData.paymentMethod
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    // Emit real-time update
    if (req.io && companyId) {
      req.io.to(`company-${companyId}`).emit('bill:updated', {
        billId: paymentData.billId,
        action: 'payment_added',
        payment
      });
    }

    res.json(payment);
  } catch (error) {
    console.error('Error creating payment:', error);
    res.status(500).json({ error: 'Failed to create payment' });
  }
});

// POST /api/vendors/payments/bulk - Bulk payments
router.post('/payments/bulk', authMiddleware(), authorizeAction('vendors:bills_pay'), validateRequest(bulkPaymentSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const { payments } = req.body;

    if (!Array.isArray(payments) || payments.length === 0) {
      return res.status(400).json({ error: 'No payments provided' });
    }

    if (payments.length > 50) {
      return res.status(400).json({ error: 'Cannot process more than 50 payments at once' });
    }

    const results = [];
    const errors = [];

    for (const paymentData of payments) {
      try {
        // Verify bill belongs to company
        const bill = await prisma.bill.findFirst({
          where: { id: paymentData.billId, companyId }
        });

        if (!bill) {
          errors.push({ billId: paymentData.billId, error: 'Bill not found' });
          continue;
        }

        // Check balance
        const existingPayments = await prisma.billPayment.findMany({
          where: { billId: paymentData.billId },
          select: { amount: true }
        });

        const totalPaid = existingPayments.reduce((sum: number, payment: any) => sum + payment.amount, 0);
        const remainingBalance = bill.total - totalPaid;

        if (paymentData.amount > remainingBalance) {
          errors.push({
            billId: paymentData.billId,
            error: `Payment amount exceeds remaining balance`
          });
          continue;
        }

        const payment = await prisma.billPayment.create({
          data: {
            billId: paymentData.billId,
            amount: paymentData.amount,
            paymentDate: new Date(),
            paymentMethod: paymentData.paymentMethod,
            reference: paymentData.reference,
            companyId,
            createdBy: userId
          }
        });

        results.push(payment);
      } catch (error) {
        errors.push({ billId: paymentData.billId, error: 'Failed to process payment' });
      }
    }

    // Clear cache for all affected bills
    const billIds = [...new Set(results.map(p => p.billId))];
    await Promise.all(billIds.map(billId =>
      cacheUtils.invalidateOnChange('bill', billId, companyId)
    ));

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'vendor:payment:bulk',
        resource: 'payment',
        resourceId: 'bulk',
        details: { paymentCount: results.length, errorCount: errors.length },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json({
      success: true,
      processed: results.length,
      errors: errors.length,
      results,
    });
  } catch (error) {
    console.error('Error processing bulk payments:', error);
    res.status(500).json({ error: 'Failed to process bulk payments' });
  }
});

// GET /api/vendors/bills/:id/payments - Get payments for a specific bill
router.get('/bills/:id/payments', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const { id } = req.params;

    // Verify bill belongs to company
    const bill = await prisma.bill.findFirst({
      where: { id, companyId }
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    const payments = await prisma.billPayment.findMany({
      where: { billId: id },
      orderBy: { paymentDate: 'desc' }
    });

    res.json({ payments });
  } catch (error) {
    console.error('Error fetching bill payments:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// GET /api/vendors/dashboard - Vendor dashboard data
router.get('/dashboard', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const cacheKey = `vendors:dashboard:${companyId}`;

    const dashboardData = await cacheUtils.getOrSet(cacheKey, async () => {
      const [
        totalVendors,
        activeVendors,
        totalBills,
        pendingBills,
        overdueBills,
        totalPayments,
        monthlySpending,
        topVendors
      ] = await Promise.all([
        // Vendor stats
        prisma.vendor.count({ where: { companyId } }),
        prisma.vendor.count({ where: { companyId, status: 'Active' } }),

        // Bill stats
        prisma.bill.count({ where: { companyId } }),
        prisma.bill.count({ where: { companyId, status: 'Approved' } }),
        prisma.bill.count({
          where: {
            companyId,
            dueDate: { lt: new Date() },
            status: { not: 'Paid' }
          }
        }),

        // Payment stats
        prisma.billPayment.count({ where: { companyId } }),

        // Monthly spending (last 30 days)
        prisma.billPayment.aggregate({
          where: {
            companyId,
            paymentDate: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            }
          },
          _sum: { amount: true }
        }),

        // Top vendors by spending
        prisma.vendor.findMany({
          where: { companyId },
          include: {
            bills: {
              select: { total: true },
              where: { status: 'Paid' }
            }
          },
          take: 5
        })
      ]);

      // Calculate top vendors by total paid
      const vendorsWithTotals = topVendors.map((vendor: any) => ({
        id: vendor.id,
        name: vendor.name,
        totalPaid: vendor.bills.reduce((sum: number, bill: any) => sum + bill.total, 0)
      })).sort((a: any, b: any ) => b.totalPaid - a.totalPaid);

      return {
        vendors: {
          total: totalVendors,
          active: activeVendors,
          inactive: totalVendors - activeVendors
        },
        bills: {
          total: totalBills,
          pending: pendingBills,
          paid: totalBills - pendingBills,
          overdue: overdueBills
        },
        payments: {
          total: totalPayments,
          monthlyAmount: monthlySpending._sum.amount || 0
        },
        topVendors: vendorsWithTotals
      };
    }, 300); // 5 minutes cache

    res.json(dashboardData);
  } catch (error) {
    console.error('Error fetching vendor dashboard:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

export default router;
