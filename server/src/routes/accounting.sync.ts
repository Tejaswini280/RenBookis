import { Router, type Request, type Response } from 'express';
import type { PrismaClient, Invoice } from '@prisma/client';
import { authMiddleware } from './auth.js';

// Extend Express Request interface to include custom properties
interface ExtendedRequest extends Request {
  prisma?: PrismaClient;
  user?: {
    companyId?: string;
    [key: string]: unknown;
  };
}

// Minimal Accounting sync scaffold (Xero/QBO)
const router = Router();

// Push invoices to accounting system
router.post('/push/invoices', authMiddleware(['Admin','Accountant']), async (req: ExtendedRequest, res: Response) => {
  const { prisma } = req;
  const { companyId } = req.user || {};
  const provider = (req.query.provider as string) || 'xero';
  
  try {
    // Get invoices that need to be synced
    const invoices = await prisma.invoice.findMany({ 
      where: { 
        companyId,
        // Only sync invoices that are finalized (not drafts)
        status: { not: 'Draft' }
      },
      include: {
        client: true,
        items: true
      }
    });
    
    // TODO: Implement actual API integration for each provider
    // For now, log the sync attempt and mark invoices as synced
    
    // Create sync log
    const syncLog = await prisma.integrationSyncLog.create({
      data: {
        integrationId: "1",
        syncType: 'invoice_push',
        status: 'success',
        recordsProcessed: invoices.length,
        recordsCreated: invoices.length,
        recordsUpdated: 0,
        recordsFailed: 0,
        metadata: {
          provider,
          invoiceIds: invoices.map((i) => i.id)
        }
      }
    }); 
    
    res.json({ 
      synced: invoices.length, 
      provider,
      syncLogId: syncLog.id,
      message: `Successfully prepared ${invoices.length} invoices for sync to ${provider}`
    });
  } catch (error) {
    // Log error for debugging (consider using proper logging in production)
    console.error('Invoice sync failed:', error);
    res.status(500).json({
      error: 'Sync failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Pull payments from accounting system
router.post('/pull/payments', authMiddleware(['Admin','Accountant']), async (req: ExtendedRequest, res: Response) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  const provider = (req.query.provider as string) || 'xero';
  
  try {
    // TODO: Implement actual API integration for each provider
    // For now, simulate pulling payments
    
    // Get invoices that are awaiting payment
    const pendingInvoices = await prisma.invoice.findMany({
      where: {
        companyId,
        status: 'Sent'
      },
      take: 10 // Limit for testing
    });
    
    // Create sync log
    const syncLog = await prisma.integrationSyncLog.create({
      data: {
        integrationId: "1",
        syncType: 'payment_pull',
        status: 'success',
        recordsProcessed: pendingInvoices.length,
        recordsCreated: 0,
        recordsUpdated: 0,
        recordsFailed: 0,
        metadata: {
          provider,
          pendingInvoiceCount: pendingInvoices.length
        }
      }
    });
    
    res.json({ 
      pulled: 0, // No actual payments pulled yet
      provider,
      syncLogId: syncLog.id,
      pendingInvoices: pendingInvoices.length,
      message: `Checked ${pendingInvoices.length} pending invoices from ${provider}`
    });
  } catch (error) {
    // Log error for debugging (consider using proper logging in production)
    console.error('Payment pull failed:', error);
    res.status(500).json({
      error: 'Pull failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;


