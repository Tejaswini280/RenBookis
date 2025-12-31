import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';
import { validateRequest } from '../middleware/security.js';
import { z } from 'zod';
import puppeteer from 'puppeteer';
// Note: Avoid Node ESM utilities that may not be available in test runners

const router = Router();

// Validation schemas
const createBillSchema = z.object({
  body: z.object({
    billNumber: z.string().min(1, 'Bill number is required'),
    vendorId: z.string().cuid('Valid vendor ID is required'),
    amount: z.number().positive('Amount must be positive'),
    dueDate: z.string().refine((date) => !isNaN(Date.parse(date)), 'Valid date required'),
    description: z.string().min(1, 'Description is required'),
    category: z.string().min(1, 'Category is required'),
    status: z.enum(['Pending', 'Paid', 'Overdue', 'Cancelled']).default('Pending'),
    paymentDate: z.string().optional(),
    paymentMethod: z.string().optional(),
    notes: z.string().optional(),
  }),
});

const updateBillSchema = z.object({
  body: z.object({
    billNumber: z.string().min(1, 'Bill number is required').optional(),
    vendorId: z.string().cuid('Valid vendor ID is required').optional(),
    amount: z.number().positive('Amount must be positive').optional(),
    dueDate: z.string().refine((date) => !isNaN(Date.parse(date)), 'Valid date required').optional(),
    description: z.string().min(1, 'Description is required').optional(),
    category: z.string().min(1, 'Category is required').optional(),
    status: z.enum(['Pending', 'Paid', 'Overdue', 'Cancelled']).optional(),
    paymentDate: z.string().optional(),
    paymentMethod: z.string().optional(),
    notes: z.string().optional(),
  }),
  params: z.object({
    id: z.string().cuid('Invalid bill ID'),
  }),
});

// GET /api/bills - List bills
router.get('/', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const {
      page = 1,
      limit = 20,
      search,
      status,
      vendorId,
      category,
      minAmount,
      maxAmount,
      sortBy = 'dueDate',
      sortOrder = 'asc'
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: any = { companyId };

    if (search) {
      where.OR = [
        { billNumber: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
        { vendor: { name: { contains: search as string, mode: 'insensitive' } } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (vendorId) {
      where.vendorId = vendorId;
    }

    if (category) {
      where.category = category;
    }

    if (minAmount || maxAmount) {
      // Schema uses `total` not `amount`
      where.total = {} as any;
      if (minAmount) (where.total as any).gte = parseFloat(minAmount as string);
      if (maxAmount) (where.total as any).lte = parseFloat(maxAmount as string);
    }

    // Get bills with pagination
    const [bills, total] = await Promise.all([
      prisma.bill.findMany({
        where,
        include: {
          vendor: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { [sortBy as string]: sortOrder },
        skip,
        take: limitNum,
      }),
      prisma.bill.count({ where }),
    ]);

    res.json({
      bills,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Error fetching bills:', error);
    res.status(500).json({ error: 'Failed to fetch bills' });
  }
});

// GET /api/bills/:id - Get single bill
router.get('/:id', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const { id } = req.params;

    const bill = await prisma.bill.findFirst({
      where: {
        id,
        companyId,
      },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            paymentTerms: true,
          },
        },
      },
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    res.json({ bill });
  } catch (error) {
    console.error('Error fetching bill:', error);
    res.status(500).json({ error: 'Failed to fetch bill' });
  }
});

// POST /api/bills - Create bill
router.post('/', authMiddleware(), validateRequest(createBillSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const billData = req.body;

    // Verify vendor exists and belongs to company
    const vendor = await prisma.vendor.findFirst({
      where: {
        id: billData.vendorId,
        companyId,
      },
    });

    if (!vendor) {
      return res.status(400).json({
        error: 'Vendor not found or does not belong to your company',
      });
    }

    // Check if bill number already exists for this company
    const existing = await prisma.bill.findFirst({
      where: {
        companyId,
        billNumber: billData.billNumber,
      },
    });

    if (existing) {
      return res.status(400).json({
        error: 'Bill number already exists',
      });
    }

    const bill = await prisma.bill.create({
      data: {
        ...billData,
        companyId,
        dueDate: new Date(billData.dueDate),
        paymentDate: billData.paymentDate ? new Date(billData.paymentDate) : null,
      },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(201).json({ bill });
  } catch (error) {
    console.error('Error creating bill:', error);
    res.status(500).json({ error: 'Failed to create bill' });
  }
});

// PATCH /api/bills/:id - Update bill
router.patch('/:id', authMiddleware(), validateRequest(updateBillSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const { id } = req.params;
    const updateData = req.body;

    // Check if bill exists and belongs to company
    const existing = await prisma.bill.findFirst({
      where: {
        id,
        companyId,
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // If vendorId is being updated, verify vendor exists
    if (updateData.vendorId && updateData.vendorId !== existing.vendorId) {
      const vendor = await prisma.vendor.findFirst({
        where: {
          id: updateData.vendorId,
          companyId,
        },
      });

      if (!vendor) {
        return res.status(400).json({
          error: 'Vendor not found or does not belong to your company',
        });
      }
    }

    // If billNumber is being updated, check for uniqueness
    if (updateData.billNumber && updateData.billNumber !== existing.billNumber) {
      const billExists = await prisma.bill.findFirst({
        where: {
          companyId,
          billNumber: updateData.billNumber,
          id: { not: id },
        },
      });

      if (billExists) {
        return res.status(400).json({
          error: 'Bill number already exists',
        });
      }
    }

    const bill = await prisma.bill.update({
      where: { id },
      data: {
        ...updateData,
        dueDate: updateData.dueDate ? new Date(updateData.dueDate) : undefined,
        paymentDate: updateData.paymentDate ? new Date(updateData.paymentDate) : undefined,
        updatedAt: new Date(),
      },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.json({ bill });
  } catch (error) {
    console.error('Error updating bill:', error);
    res.status(500).json({ error: 'Failed to update bill' });
  }
});

// DELETE /api/bills/:id - Delete bill
router.delete('/:id', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const { id } = req.params;

    // Check if bill exists and belongs to company
    const existing = await prisma.bill.findFirst({
      where: {
        id,
        companyId,
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Only allow deletion of pending bills
    if (existing.status !== 'Pending') {
      return res.status(400).json({
        error: 'Cannot delete bill that is not in pending status',
      });
    }

    await prisma.bill.delete({
      where: { id },
    });

    res.json({ message: 'Bill deleted successfully' });
  } catch (error) {
    console.error('Error deleting bill:', error);
    res.status(500).json({ error: 'Failed to delete bill' });
  }
});

// GET /api/bills/stats/summary - Get bill statistics
router.get('/stats/summary', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const [totalBills, pendingBills, paidBills, overdueBills, upcomingBills] = await Promise.all([
      prisma.bill.count({ where: { companyId } }),
      prisma.bill.count({ where: { companyId, status: 'Pending' } }),
      prisma.bill.count({ where: { companyId, status: 'Paid' } }),
      prisma.bill.count({
        where: {
          companyId,
          status: 'Pending',
          dueDate: { lt: now },
        },
      }),
      prisma.bill.count({
        where: {
          companyId,
          status: 'Pending',
          dueDate: { lte: thirtyDaysFromNow, gte: now },
        },
      }),
    ]);

    // Calculate total amounts
    const amounts = await prisma.bill.aggregate({
      where: { companyId },
      _sum: {
        total: true,
      },
    });

    const pendingAmounts = await prisma.bill.aggregate({
      where: { companyId, status: 'Pending' },
      _sum: {
        total: true,
      },
    });

    res.json({
      totalBills,
      pendingBills,
      paidBills,
      overdueBills,
      upcomingBills,
      totalAmount: amounts._sum.total || 0,
      pendingAmount: pendingAmounts._sum.total || 0,
    });
  } catch (error) {
    console.error('Error fetching bill stats:', error);
    res.status(500).json({ error: 'Failed to fetch bill statistics' });
  }
});

// GET /api/bills/categories - Get bill categories
router.get('/categories/list', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const categories = await prisma.bill.findMany({
      where: { companyId },
      select: {
        category: true,
      },
      distinct: ['category'],
      orderBy: {
        category: 'asc',
      },
    });

    res.json({
      categories: categories.map((c: any) => c.category),
    });
  } catch (error) {
    console.error('Error fetching bill categories:', error);
    res.status(500).json({ error: 'Failed to fetch bill categories' });
  }
});

// GET /api/bills/:id/pdf - Generate PDF for bill
router.get('/:id/pdf', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const { id } = req.params;

    // Get bill with vendor information
    const bill = await prisma.bill.findFirst({
      where: {
        id,
        companyId,
      },
      include: {
        vendor: true,
      },
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Get company information
    const company = await prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    // Generate HTML template for PDF
    const htmlTemplate = generateBillHTML(bill, company);

    // Generate PDF using Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setContent(htmlTemplate);
    await page.setViewport({ width: 800, height: 600 });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm',
      },
    });

    await browser.close();

    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=bill-${bill.billNumber}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

export default router;

// Helper function to generate HTML template for bill PDF
function generateBillHTML(bill: any, company: any) {
  const dueDate = new Date(bill.dueDate).toLocaleDateString();
  const createdDate = new Date(bill.createdAt).toLocaleDateString();

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Bill ${bill.billNumber}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: 'Helvetica', 'Arial', sans-serif;
          font-size: 12px;
          line-height: 1.4;
          color: #333;
        }

        .header {
          border-bottom: 2px solid #2563eb;
          padding: 20px 0;
          margin-bottom: 30px;
        }

        .company-info {
          float: left;
        }

        .bill-info {
          float: right;
          text-align: right;
        }

        .company-name {
          font-size: 24px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 5px;
        }

        .bill-title {
          font-size: 18px;
          font-weight: bold;
          margin-bottom: 10px;
        }

        .bill-number {
          font-size: 16px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 5px;
        }

        .bill-dates {
          margin-top: 10px;
        }

        .bill-dates p {
          margin: 2px 0;
        }

        .clear {
          clear: both;
        }

        .vendor-section {
          margin: 30px 0;
        }

        .section-title {
          font-size: 14px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 10px;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 5px;
        }

        .info-grid {
          display: table;
          width: 100%;
          margin: 10px 0;
        }

        .info-row {
          display: table-row;
        }

        .info-label {
          display: table-cell;
          width: 150px;
          font-weight: bold;
          padding: 5px 0;
        }

        .info-value {
          display: table-cell;
          padding: 5px 0;
        }

        .bill-details {
          margin: 30px 0;
          border: 1px solid #e5e7eb;
          border-radius: 5px;
          overflow: hidden;
        }

        .bill-details table {
          width: 100%;
          border-collapse: collapse;
        }

        .bill-details th,
        .bill-details td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }

        .bill-details th {
          background-color: #f9fafb;
          font-weight: bold;
          color: #374151;
        }

        .amount-cell {
          text-align: right;
          font-weight: bold;
        }

        .total-section {
          background-color: #f9fafb;
          padding: 20px;
          margin-top: 20px;
          border-radius: 5px;
        }

        .total-row {
          display: table;
          width: 100%;
        }

        .total-label {
          display: table-cell;
          font-size: 14px;
          font-weight: bold;
          color: #374151;
        }

        .total-amount {
          display: table-cell;
          text-align: right;
          font-size: 18px;
          font-weight: bold;
          color: #2563eb;
        }

        .status-badge {
          display: inline-block;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: bold;
          text-transform: uppercase;
        }

        .status-pending { background-color: #fef3c7; color: #92400e; }
        .status-paid { background-color: #d1fae5; color: #065f46; }
        .status-overdue { background-color: #fee2e2; color: #991b1b; }
        .status-cancelled { background-color: #f3f4f6; color: #374151; }

        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
          font-size: 10px;
          color: #6b7280;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-info">
          <div class="company-name">${company.name}</div>
          ${company.address ? `<div>${company.address}</div>` : ''}
          ${company.taxId ? `<div>Tax ID: ${company.taxId}</div>` : ''}
        </div>

        <div class="bill-info">
          <div class="bill-title">BILL</div>
          <div class="bill-number">${bill.billNumber}</div>
          <div class="bill-dates">
            <p><strong>Bill Date:</strong> ${createdDate}</p>
            <p><strong>Due Date:</strong> ${dueDate}</p>
          </div>
        </div>

        <div class="clear"></div>
      </div>

      <div class="vendor-section">
        <div class="section-title">Vendor Information</div>
        <div class="info-grid">
          <div class="info-row">
            <div class="info-label">Name:</div>
            <div class="info-value">${bill.vendor.name}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Email:</div>
            <div class="info-value">${bill.vendor.email}</div>
          </div>
          ${bill.vendor.phone ? `
          <div class="info-row">
            <div class="info-label">Phone:</div>
            <div class="info-value">${bill.vendor.phone}</div>
          </div>
          ` : ''}
          ${bill.vendor.address ? `
          <div class="info-row">
            <div class="info-label">Address:</div>
            <div class="info-value">${bill.vendor.address}</div>
          </div>
          ` : ''}
          ${bill.vendor.taxId ? `
          <div class="info-row">
            <div class="info-label">Tax ID:</div>
            <div class="info-value">${bill.vendor.taxId}</div>
          </div>
          ` : ''}
        </div>
      </div>

      <div class="bill-details">
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Category</th>
              <th>Status</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${bill.description}</td>
              <td>${bill.category}</td>
              <td><span class="status-badge status-${bill.status.toLowerCase()}">${bill.status}</span></td>
              <td class="amount-cell">$${bill.amount.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="total-section">
        <div class="total-row">
          <div class="total-label">Total Amount Due:</div>
          <div class="total-amount">$${bill.amount.toFixed(2)}</div>
        </div>
      </div>

      ${bill.notes ? `
      <div class="vendor-section">
        <div class="section-title">Notes</div>
        <p>${bill.notes}</p>
      </div>
      ` : ''}

      <div class="footer">
        <p>This bill was generated by RenBooks on ${new Date().toLocaleDateString()}</p>
        <p>For questions about this bill, please contact your account manager.</p>
      </div>
    </body>
    </html>
  `;
}

// GET /api/bills/payments - List all bill payments
router.get('/payments', authMiddleware(), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const {
      page = '1',
      pageSize = '50',
      startDate,
      endDate,
      vendorId,
      billId,
      paymentMethod,
      sortBy = 'paymentDate',
      sortOrder = 'desc'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const pageSizeNum = Math.min(100, Math.max(1, parseInt(pageSize as string, 10)));

    // Build where clause
    const where: any = { companyId };

    if (startDate || endDate) {
      where.paymentDate = {};
      if (startDate) where.paymentDate.gte = new Date(startDate as string);
      if (endDate) where.paymentDate.lte = new Date(endDate as string);
    }

    if (vendorId) where.vendorId = vendorId;
    if (billId) where.billId = billId;
    if (paymentMethod) where.paymentMethod = paymentMethod;

    // Get total count
    const totalCount = await prisma.billPayment.count({ where });

    // Get payments with vendor and bill info
    const payments = await prisma.billPayment.findMany({
      where,
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        bill: {
          select: {
            id: true,
            billNumber: true,
            amount: true,
            status: true
          }
        }
      },
      orderBy: {
        [sortBy as string]: sortOrder === 'desc' ? 'desc' : 'asc'
      },
      skip: (pageNum - 1) * pageSizeNum,
      take: pageSizeNum
    });

    res.json({
      payments,
      pagination: {
        page: pageNum,
        pageSize: pageSizeNum,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSizeNum)
      }
    });
  } catch (error) {
    console.error('Failed to fetch bill payments:', error);
    res.status(500).json({ error: 'Failed to fetch bill payments' });
  }
});
