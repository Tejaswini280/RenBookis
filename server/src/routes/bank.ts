import { Router } from 'express';
import multer from 'multer';
import Papa from 'papaparse';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';

const router = Router();
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

// CSV import: columns: date, description, amount, currency, merchant, account
router.post('/import', authMiddleware(['Admin','Accountant']), upload.single('file') as any, async (req: any, res) => {
  try {
    const { prisma } = req as { prisma: PrismaClient };
    const { companyId } = req.user || {};
    if (!req.file) return res.status(400).json({ error: 'No file' });
    const text = req.file.buffer.toString('utf-8');
    const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
    const rows = (parsed.data as any[]).slice(0, 50000);
    const toNum = (v: any) => Number(String(v || '').replace(/[$,]/g, ''));
    const toDate = (v: any) => new Date(v);
    const batch = rows.map((r) => ({
      date: toDate(r.date || r.Date),
      description: String(r.description || r.Description || r.memo || '').slice(0, 512),
      amount: toNum(r.amount || r.Amount),
      currency: String(r.currency || r.Currency || 'USD'),
      merchant: (r.merchant || r.Merchant || '').slice(0, 256) || null,
      account: (r.account || r.Account || '').slice(0, 128) || null,
      status: 'Unreconciled',
      companyId,
    }));
    // Simple chunking to avoid exceeding query limits
    const chunkSize = 1000;
    for (let i = 0; i < batch.length; i += chunkSize) {
      const slice = batch.slice(i, i + chunkSize) as any[];
      if (slice.length) await (prisma as any).bankTransaction.createMany({ data: slice });
    }
    const count = await (prisma as any).bankTransaction.count({ where: { companyId } });
    res.json({ imported: batch.length, total: count });
  } catch (e) {
    console.error('Bank CSV import failed:', e);
    res.status(500).json({ error: 'Import failed' });
  }
});

// List transactions (paged)
router.get('/transactions', authMiddleware(), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
  const pageSize = Math.min(200, Math.max(1, parseInt(String(req.query.pageSize || '50'), 10)));
  const where: any = { companyId };
  if (req.query.status) where.status = String(req.query.status);
  const [items, total] = await Promise.all([
    (prisma as any).bankTransaction.findMany({ where, orderBy: { date: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    (prisma as any).bankTransaction.count({ where }),
  ]);
  res.setHeader('X-Total-Count', String(total));
  res.json(items);
});

// Rules CRUD
router.get('/rules', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const rules = await (prisma as any).bankRule.findMany({ where: { companyId }, orderBy: { priority: 'asc' } });
  res.json(rules);
});

router.post('/rules', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const body = req.body || {};
  const rule = await (prisma as any).bankRule.create({ data: { companyId, priority: Number(body.priority || 100), matchText: String(body.matchText || '').slice(0, 256), category: body.category || null, projectId: body.projectId || null } });
  res.json(rule);
});

router.patch('/rules/:id', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const { id } = req.params as { id: string };
  const existing = await (prisma as any).bankRule.findFirst({ where: { id, companyId } });
  if (!existing) return res.status(404).json({ error: 'Rule not found' });
  const body = req.body || {};
  const rule = await (prisma as any).bankRule.update({ where: { id, companyId }, data: { priority: body.priority != null ? Number(body.priority) : existing.priority, matchText: body.matchText != null ? String(body.matchText) : existing.matchText, category: body.category ?? existing.category, projectId: body.projectId ?? existing.projectId } });
  res.json(rule);
});

router.delete('/rules/:id', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const { id } = req.params as { id: string };
  const existing = await (prisma as any).bankRule.findFirst({ where: { id, companyId } });
  if (!existing) return res.status(404).json({ error: 'Rule not found' });
  await (prisma as any).bankRule.delete({ where: { id, companyId } });
  res.json({ ok: true });
});

export default router;


