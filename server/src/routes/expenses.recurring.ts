import { Router } from 'express';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';

const router = Router();

router.get('/', authMiddleware(['Admin','Accountant','Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const items = await prisma.recurringExpense.findMany({ where: { companyId }, orderBy: { nextRunDate: 'asc' } });
  res.json(items);
});

router.post('/', authMiddleware(['Admin','Accountant','Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const payload = req.body;
  const amount = Number(payload.amount);
  const fxRate = Number(payload.fxRate || 1);
  const currency = payload.currency || 'USD';
  const created = await prisma.recurringExpense.create({ data: { ...payload, amount, fxRate, currency, companyId } });
  res.json(created);
});

export default router;


