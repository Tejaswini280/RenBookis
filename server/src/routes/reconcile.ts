import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';

const router = Router();

// Suggest matches: simple heuristic by amount and date proximity
router.get('/suggest/:transactionId', authMiddleware(['Admin','Accountant','Manager']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const { transactionId } = req.params as { transactionId: string };
  const txn = await (prisma as any).bankTransaction.findFirst({ where: { id: transactionId, companyId } });
  if (!txn) return res.status(404).json({ error: 'Transaction not found' });
  const date = new Date(txn.date);
  const start = new Date(date); start.setDate(start.getDate() - 7);
  const end = new Date(date); end.setDate(end.getDate() + 7);
  const amount = Number(txn.amount);
  const expenses = await prisma.expense.findMany({
    where: { companyId, date: { gte: start, lte: end }, amount: { gte: amount - 0.01, lte: amount + 0.01 }, status: { in: ['Pending','Approved'] } },
    take: 10,
  });
  res.json(expenses);
});

// Match
router.post('/match', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const { transactionId, expenseId } = req.body || {};
  const txn = await (prisma as any).bankTransaction.findFirst({ where: { id: transactionId, companyId } });
  if (!txn) return res.status(404).json({ error: 'Transaction not found' });
  const expense = await prisma.expense.findFirst({ where: { id: expenseId, companyId } });
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  const updated = await (prisma as any).bankTransaction.update({ where: { id: transactionId }, data: { status: 'Matched', matchedExpenseId: expenseId } });
  try { req.io.to(`company:${companyId}`).emit('bank:matched', updated); } catch {}
  res.json(updated);
});

// Unmatch
router.post('/unmatch', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const { transactionId } = req.body || {};
  const txn = await (prisma as any).bankTransaction.findFirst({ where: { id: transactionId, companyId } });
  if (!txn) return res.status(404).json({ error: 'Transaction not found' });
  const updated = await (prisma as any).bankTransaction.update({ where: { id: transactionId }, data: { status: 'Unreconciled', matchedExpenseId: null } });
  try { req.io.to(`company:${companyId}`).emit('bank:unmatched', updated); } catch {}
  res.json(updated);
});

export default router;


