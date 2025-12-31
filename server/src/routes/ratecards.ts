import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';

const router = Router();

// List rate cards
router.get('/', authMiddleware(['Admin','Manager','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const items = await (prisma as any).rateCard.findMany({ where: { companyId }, orderBy: { role: 'asc' } });
  res.json(items);
});

// Create rate card
router.post('/', authMiddleware(['Admin','Manager','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const body = req.body || {};
  const created = await (prisma as any).rateCard.create({ data: {
    companyId,
    role: String(body.role || '').trim(),
    hourlyRate: Number(body.hourlyRate || 0),
    effectiveFrom: body.effectiveFrom ? new Date(body.effectiveFrom) : null,
    effectiveTo: body.effectiveTo ? new Date(body.effectiveTo) : null,
  }});
  res.json(created);
});

// Update rate card
router.patch('/:id', authMiddleware(['Admin','Manager','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const { id } = req.params as { id: string };
  const existing = await (prisma as any).rateCard.findFirst({ where: { id, companyId } });
  if (!existing) return res.status(404).json({ error: 'Rate card not found' });
  const body = req.body || {};
  const updated = await (prisma as any).rateCard.update({ where: { id }, data: {
    role: body.role != null ? String(body.role) : undefined,
    hourlyRate: body.hourlyRate != null ? Number(body.hourlyRate) : undefined,
    effectiveFrom: body.effectiveFrom ? new Date(body.effectiveFrom) : undefined,
    effectiveTo: body.effectiveTo ? new Date(body.effectiveTo) : undefined,
  }});
  res.json(updated);
});

// Delete rate card
router.delete('/:id', authMiddleware(['Admin','Manager','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const { id } = req.params as { id: string };
  const existing = await (prisma as any).rateCard.findFirst({ where: { id, companyId } });
  if (!existing) return res.status(404).json({ error: 'Rate card not found' });
  await (prisma as any).rateCard.delete({ where: { id } });
  res.json({ ok: true });
});

export default router;


