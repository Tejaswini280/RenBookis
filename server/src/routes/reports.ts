import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { validateRequest } from '../middleware/security.js';

const router = Router();

router.get('/expense-summary.pdf', authMiddleware(), async (req: any, res) => {
  res.setHeader('Content-Type', 'application/pdf');
  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);
  doc.fontSize(20).text('Expense Summary', { underline: true });
  doc.moveDown();
  doc.fontSize(12).text(`Generated: ${new Date().toLocaleString()}`);

  // @ts-ignore
  const prisma = req.prisma as any;
  const { companyId } = req.user;
  const { start, end, status, category, employeeId } = req.query as any;
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  doc.moveDown();
  doc.fontSize(14).text(company?.name || 'Company', { continued: false });
  doc.fontSize(10).text(company?.address || '');

  // Aggregate totals
  const where: any = { companyId };
  if (start || end) {
    where.date = {};
    if (start) where.date.gte = new Date(start);
    if (end) where.date.lte = new Date(end);
  }
  if (status) where.status = status;
  if (category) where.category = category;
  if (employeeId) where.employeeId = employeeId;
  const expenses = await prisma.expense.findMany({ where });
  const total = expenses.reduce((sum: number, e: any) => sum + Number(e.amount), 0);
  const byStatus: Record<string, number> = {};
  for (const e of expenses) byStatus[e.status] = (byStatus[e.status] || 0) + Number(e.amount);

  doc.moveDown();
  doc.fontSize(12).text(`Total Expenses: $${total.toFixed(2)}`);
  doc.moveDown();
  doc.text('By Status:');
  Object.entries(byStatus).forEach(([k, v]) => doc.text(` - ${k}: $${v.toFixed(2)}`));

  doc.end();
});

export default router;

// CSV helpers
function toCSV(rows: any[], headers: string[]): string {
  const escape = (v: any) => {
    if (v == null) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('\n') || s.includes('"')) {
      return `"${  s.replace(/"/g, '""')  }"`;
    }
    return s;
  };
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map(h => escape(row[h])).join(','));
  }
  return lines.join('\n');
}

const reportQuerySchema = z.object({
  query: z.object({
    start: z.string().optional(),
    end: z.string().optional(),
    status: z.string().optional(),
    category: z.string().optional(),
    employeeId: z.string().optional(),
  }),
});

router.get('/expense-summary.csv', authMiddleware(), validateRequest(reportQuerySchema), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { start, end, status, category, employeeId } = req.query as any;
  const page = Math.max(1, parseInt((req.query as any).page || '1', 10));
  const pageSize = Math.min(1000, Math.max(1, parseInt((req.query as any).pageSize || '1000', 10)));
  const where: any = { companyId };
  if (start || end) {
    where.date = {};
    if (start) where.date.gte = new Date(start);
    if (end) where.date.lte = new Date(end);
  }
  if (status) where.status = status;
  if (category) where.category = category;
  if (employeeId) where.employeeId = employeeId;
  const expenses = await prisma.expense.findMany({ where });
  const rows = expenses.map((e: any) => ({
    date: new Date(e.date).toISOString().slice(0, 10),
    description: e.description,
    category: e.category,
    amount: Number(e.amount).toFixed(2),
    status: e.status,
  }));
  const total = rows.length;
  const startIndex = (page - 1) * pageSize;
  const pageRows = rows.slice(startIndex, startIndex + pageSize);
  const csv = toCSV(pageRows, ['date','description','category','amount','status']);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('X-Total-Count', String(total));
  res.setHeader('X-Page-Count', String(Math.ceil(total / pageSize)));
  res.setHeader('Content-Disposition', 'attachment; filename="expense-summary.csv"');
  res.send(csv);
});

router.get('/aging.csv', authMiddleware(), validateRequest(reportQuerySchema), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const page = Math.max(1, parseInt((req.query as any).page || '1', 10));
  const pageSize = Math.min(1000, Math.max(1, parseInt((req.query as any).pageSize || '1000', 10)));
  const invoices = await prisma.invoice.findMany({ where: { companyId, status: { not: 'Paid' } }, include: { client: true } as any });
  const rows = invoices.map((inv: any) => ({
    invoiceNumber: inv.invoiceNumber,
    client: inv.client?.name || '',
    dueDate: new Date(inv.dueDate).toISOString().slice(0,10),
    total: Number(inv.total).toFixed(2),
    status: inv.status,
  }));
  const total = rows.length;
  const startIndex = (page - 1) * pageSize;
  const pageRows = rows.slice(startIndex, startIndex + pageSize);
  const csv = toCSV(pageRows, ['invoiceNumber','client','dueDate','total','status']);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('X-Total-Count', String(total));
  res.setHeader('X-Page-Count', String(Math.ceil(total / pageSize)));
  res.setHeader('Content-Disposition', 'attachment; filename="aging.csv"');
  res.send(csv);
});

router.get('/category-analysis.csv', authMiddleware(), validateRequest(reportQuerySchema), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { start, end } = req.query as any;
  const page = Math.max(1, parseInt((req.query as any).page || '1', 10));
  const pageSize = Math.min(1000, Math.max(1, parseInt((req.query as any).pageSize || '1000', 10)));
  const where: any = { companyId };
  if (start || end) {
    where.date = {};
    if (start) where.date.gte = new Date(start);
    if (end) where.date.lte = new Date(end);
  }
  const expenses = await prisma.expense.findMany({ where });
  const totals: Record<string, number> = {};
  for (const e of expenses) totals[e.category] = (totals[e.category] || 0) + Number(e.amount);
  const rows = Object.entries(totals).map(([cat, amt]) => ({ category: cat, total: amt.toFixed(2) }));
  const totalCount = rows.length;
  const startIndex = (page - 1) * pageSize;
  const pageRows = rows.slice(startIndex, startIndex + pageSize);
  const csv = toCSV(pageRows, ['category','total']);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('X-Total-Count', String(totalCount));
  res.setHeader('X-Page-Count', String(Math.ceil(totalCount / pageSize)));
  res.setHeader('Content-Disposition', 'attachment; filename="category-analysis.csv"');
  res.send(csv);
});

router.get('/trend.csv', authMiddleware(), validateRequest(reportQuerySchema), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { start, end } = req.query as any;
  const page = Math.max(1, parseInt((req.query as any).page || '1', 10));
  const pageSize = Math.min(1000, Math.max(1, parseInt((req.query as any).pageSize || '1000', 10)));
  const where: any = { companyId };
  if (start || end) {
    where.date = {};
    if (start) where.date.gte = new Date(start);
    if (end) where.date.lte = new Date(end);
  }
  const expenses = await prisma.expense.findMany({ where });
  const byMonth: Record<string, number> = {};
  for (const e of expenses) {
    const m = new Date(e.date).toISOString().slice(0,7);
    byMonth[m] = (byMonth[m] || 0) + Number(e.amount);
  }
  const rows = Object.entries(byMonth).sort((a,b) => a[0] > b[0] ? 1 : -1).map(([month, total]) => ({ month, total: total.toFixed(2) }));
  const totalCount = rows.length;
  const startIndex = (page - 1) * pageSize;
  const pageRows = rows.slice(startIndex, startIndex + pageSize);
  const csv = toCSV(pageRows, ['month','total']);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('X-Total-Count', String(totalCount));
  res.setHeader('X-Page-Count', String(Math.ceil(totalCount / pageSize)));
  res.setHeader('Content-Disposition', 'attachment; filename="trend.csv"');
  res.send(csv);
});

// GET /api/reports/history - Get report execution history
router.get('/history', authMiddleware(), async (req: any, res) => {
  try {
    // TODO: Implement proper report history storage
    // For now, return empty array to prevent 404 errors
    // In the future, this could track report executions in a dedicated table
    res.json([]);
  } catch (error) {
    console.error('Failed to fetch report history:', error);
    res.status(500).json({ error: 'Failed to fetch report history' });
  }
});


