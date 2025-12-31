import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';

// Minimal Stripe scaffold (no external SDK binding here; webhooks simulated)
const router = Router();

// Webhook receiver stub
router.post('/stripe/webhook', async (req: any, res) => {
  try {
    const event = req.body || {};
    // Simulate handling of payment_intent.succeeded
    if (event.type === 'payment_intent.succeeded') {
      const { prisma } = req as { prisma: PrismaClient };
      const invoiceId = event.data?.object?.metadata?.invoiceId;
      if (invoiceId) {
        try {
          const invoice = await prisma.invoice.update({ where: { id: String(invoiceId) }, data: { status: 'Paid', paidDate: new Date() } });
          try { req.io.emit('invoice:updated', invoice); } catch {}
        } catch {}
      }
    }
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Webhook error' });
  }
});

// Create a payment intent stub (returns client secret placeholder)
router.post('/stripe/payment_intents', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const { amount, currency = 'usd', invoiceId } = req.body || {};
  // return a fake client secret for FE sandbox
  res.json({ id: `pi_${Date.now()}`, client_secret: `secret_${Date.now()}`, amount, currency, invoiceId });
});

export default router;


