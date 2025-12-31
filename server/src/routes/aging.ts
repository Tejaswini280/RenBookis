import { Router } from 'express';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';

const router = Router();

const bucketize = (date: Date) => {
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diff <= 30) return '0-30';
  if (diff <= 60) return '31-60';
  if (diff <= 90) return '61-90';
  return '90+';
};

router.get('/ar', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const invoices = await prisma.invoice.findMany({ where: { companyId, status: { not: 'Paid' } } });
  const buckets: Record<string, number> = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
  for (const inv of invoices) {
    const due = new Date(inv.dueDate as any);
    buckets[bucketize(due)] += Number(inv.total);
  }
  res.json(buckets);
});

router.get('/ap', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const bills = await prisma.bill.findMany({ where: { companyId, status: { not: 'Paid' } } });
  const buckets: Record<string, number> = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
  for (const bill of bills) {
    const due = new Date(bill.dueDate);
    buckets[bucketize(due)] += Number(bill.total);
  }
  res.json(buckets);
});

router.get('/ar/list', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const bucket = (req.query.bucket as string) || '';
  const invoices = await prisma.invoice.findMany({ where: { companyId, status: { not: 'Paid' } } });
  const filtered = invoices.filter((inv: any) => bucket ? bucketize(new Date(inv.dueDate as any)) === bucket : true);
  res.json(filtered);
});

router.get('/ap/list', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const bucket = (req.query.bucket as string) || '';
  const bills = await prisma.bill.findMany({ where: { companyId, status: { not: 'Paid' } } });
  const filtered = bills.filter((b: any) => bucket ? bucketize(new Date(b.dueDate)) === bucket : true);
  res.json(filtered);
});

export default router;


