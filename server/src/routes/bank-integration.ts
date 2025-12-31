import { Router, type Request, type Response, type NextFunction } from 'express';
import { BankIntegrationService } from '../services/bankIntegrationService';
import { authMiddleware } from './auth';
import { authorizeAction } from '../middleware/security';
import multer from 'multer';
import Papa from 'papaparse';
import type { PrismaClient } from '@prisma/client';

const router = Router();
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

// Initialize service
let bankService: BankIntegrationService;
let prisma: PrismaClient;

function getBankService() {
  if (!bankService) {
    bankService = new BankIntegrationService(prisma);
  }
  return bankService;
}

// Middleware to inject prisma
router.use((req: any, res: Response, next: NextFunction) => {
  prisma = req.prisma;
  next();
});

/**
 * GET /api/bank/accounts
 * Get all bank accounts for the company
 */
router.get('/accounts', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const accounts = await prisma.bankAccount.findMany({
      where: {
        companyId: user.companyId,
        isActive: true
      },
      include: {
        transactions: {
          take: 5,
          orderBy: { date: 'desc' },
          select: {
            id: true,
            date: true,
            description: true,
            amount: true,
            status: true
          }
        },
        _count: {
          select: { transactions: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(accounts);
  } catch (error: any) {
    console.error('Error fetching bank accounts:', error);
    res.status(500).json({ error: 'Failed to fetch bank accounts' });
  }
});

/**
 * POST /api/bank/accounts
 * Connect a new bank account
 */
router.post('/accounts', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:create'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const {
      name,
      accountType,
      institutionName,
      accountNumber,
      connectionConfig
    } = req.body;

    if (!name || !accountType || !institutionName) {
      return res.status(400).json({
        error: 'Name, account type, and institution name are required'
      });
    }

    const bankService = getBankService();
    const account = await bankService.connectBankAccount(user.companyId, {
      name,
      accountType,
      institutionName,
      accountNumber,
      connectionConfig
    });

    res.json(account);
  } catch (error: any) {
    console.error('Error connecting bank account:', error);
    res.status(500).json({ error: 'Failed to connect bank account' });
  }
});

/**
 * GET /api/bank/accounts/:accountId
 * Get detailed information about a specific bank account
 */
router.get('/accounts/:accountId', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { accountId } = req.params;

    const bankService = getBankService();
    const summary = await bankService.getAccountSummary(accountId);

    // Verify the account belongs to the user's company
    if (summary.account.companyId !== user.companyId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(summary);
  } catch (error: any) {
    console.error('Error fetching account summary:', error);
    res.status(500).json({ error: 'Failed to fetch account summary' });
  }
});

/**
 * POST /api/bank/accounts/:accountId/sync
 * Sync transactions from a connected bank account
 */
router.post('/accounts/:accountId/sync', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:sync'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { accountId } = req.params;
    const { transactions } = req.body;

    if (!Array.isArray(transactions)) {
      return res.status(400).json({ error: 'Transactions must be an array' });
    }

    // Verify the account belongs to the user's company
    const account = await prisma.bankAccount.findFirst({
      where: { id: accountId, companyId: user.companyId }
    });

    if (!account || account.companyId !== user.companyId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const bankService = getBankService();
    const result = await bankService.syncBankTransactions(accountId, transactions);

    res.json({
      message: `Successfully synced ${result.count} transactions`,
      count: result.count
    });
  } catch (error: any) {
    console.error('Error syncing transactions:', error);
    res.status(500).json({ error: 'Failed to sync transactions' });
  }
});

/**
 * GET /api/bank/transactions
 * Get bank transactions with filtering and pagination
 */
router.get('/transactions', authMiddleware(['Admin', 'Accountant', 'Manager']), authorizeAction('bank:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const {
      page = 1,
      limit = 50,
      status,
      accountId,
      startDate,
      endDate,
      search,
      sortBy = 'date',
      sortOrder = 'desc'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(200, Math.max(1, parseInt(limit as string, 10)));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {
      companyId: user.companyId
    };

    // Add filters
    if (status) {
      where.status = status;
    }

    if (accountId) {
      where.bankAccountId = accountId;
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    if (search) {
      where.OR = [
        { description: { contains: search as string, mode: 'insensitive' } },
        { merchant: { contains: search as string, mode: 'insensitive' } }
      ];
    }

    const [transactions, total] = await Promise.all([
      prisma.bankTransaction.findMany({
        where,
        include: {
          bankAccount: {
            select: { name: true, institutionName: true, accountType: true }
          },
          matchedExpense: {
            select: { id: true, description: true, amount: true, status: true }
          }
        },
        orderBy: { [sortBy as string]: sortOrder },
        skip,
        take: limitNum
      }),
      prisma.bankTransaction.count({ where })
    ]);

    res.json({
      transactions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error: any) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

/**
 * GET /api/bank/transactions/:transactionId/matches
 * Get potential expense matches for a bank transaction
 */
router.get('/transactions/:transactionId/matches', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { transactionId } = req.params;

    // Verify the transaction belongs to the user's company
    const transaction = await prisma.bankTransaction.findFirst({
      where: { id: transactionId, companyId: user.companyId }
    });

    if (!transaction || transaction.companyId !== user.companyId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const bankService = getBankService();
    const matches = await bankService.findTransactionMatches(transactionId);

    res.json(matches);
  } catch (error: any) {
    console.error('Error finding transaction matches:', error);
    res.status(500).json({ error: 'Failed to find matches' });
  }
});

/**
 * POST /api/bank/transactions/match
 * Match a bank transaction to an expense
 */
router.post('/transactions/match', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:match'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { bankTransactionId, expenseId } = req.body;

    if (!bankTransactionId || !expenseId) {
      return res.status(400).json({
        error: 'Bank transaction ID and expense ID are required'
      });
    }

    // Verify both transaction and expense belong to the user's company
    const [transaction, expense] = await Promise.all([
      prisma.bankTransaction.findFirst({ where: { id: bankTransactionId, companyId: user.companyId } }),
      prisma.expense.findFirst({ where: { id: expenseId, companyId: user.companyId } })
    ]);

    if (!transaction || !expense) {
      return res.status(404).json({ error: 'Transaction or expense not found' });
    }

    if (transaction.companyId !== user.companyId || expense.companyId !== user.companyId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const bankService = getBankService();
    await bankService.matchTransaction(bankTransactionId, expenseId);

    res.json({ message: 'Transaction matched successfully' });
  } catch (error: any) {
    console.error('Error matching transaction:', error);
    res.status(500).json({ error: 'Failed to match transaction' });
  }
});

/**
 * POST /api/bank/transactions/unmatch
 * Unmatch a bank transaction
 */
router.post('/transactions/unmatch', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:match'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { bankTransactionId } = req.body;

    if (!bankTransactionId) {
      return res.status(400).json({
        error: 'Bank transaction ID is required'
      });
    }

    // Verify the transaction belongs to the user's company
    const transaction = await prisma.bankTransaction.findFirst({
      where: { id: bankTransactionId, companyId: user.companyId }
    });

    if (!transaction || transaction.companyId !== user.companyId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const bankService = getBankService();
    await bankService.unmatchTransaction(bankTransactionId);

    res.json({ message: 'Transaction unmatched successfully' });
  } catch (error: any) {
    console.error('Error unmatching transaction:', error);
    res.status(500).json({ error: 'Failed to unmatch transaction' });
  }
});

/**
 * POST /api/bank/auto-match
 * Auto-match transactions based on rules and confidence scores
 */
router.post('/auto-match', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:match'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { minConfidence = 0.8, dryRun = true } = req.body;

    const bankService = getBankService();
    const result = await bankService.autoMatchTransactions(user.companyId, {
      minConfidence,
      dryRun
    });

    res.json({
      message: dryRun ? 'Auto-match preview completed' : 'Auto-match completed',
      ...result
    });
  } catch (error: any) {
    console.error('Error in auto-match:', error);
    res.status(500).json({ error: 'Auto-match failed' });
  }
});

/**
 * POST /api/bank/bulk-reconcile
 * Bulk reconcile transactions based on predefined rules
 */
router.post('/bulk-reconcile', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:reconcile'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { rules } = req.body;

    if (!Array.isArray(rules)) {
      return res.status(400).json({ error: 'Rules must be an array' });
    }

    const bankService = getBankService();
    const result = await bankService.bulkReconcile(user.companyId, rules);

    res.json({
      message: 'Bulk reconciliation completed',
      ...result
    });
  } catch (error: any) {
    console.error('Error in bulk reconciliation:', error);
    res.status(500).json({ error: 'Bulk reconciliation failed' });
  }
});

/**
 * GET /api/bank/reconciliation-summary
 * Get reconciliation summary for the company
 */
router.get('/reconciliation-summary', authMiddleware(['Admin', 'Accountant', 'Manager']), authorizeAction('bank:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const bankService = getBankService();
    const summary = await bankService.getReconciliationSummary(user.companyId);

    res.json(summary);
  } catch (error: any) {
    console.error('Error fetching reconciliation summary:', error);
    res.status(500).json({ error: 'Failed to fetch reconciliation summary' });
  }
});

/**
 * Enhanced CSV import with better error handling and validation
 */
router.post('/import-enhanced', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:import'), upload.single('file'), async (req: any, res: Response) => {
  try {
    const { prisma } = req as { prisma: PrismaClient };
    const { user } = req;
    const { bankAccountId } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Verify bank account if provided
    if (bankAccountId) {
      const account = await prisma.bankAccount.findFirst({
        where: { id: bankAccountId, companyId: user.companyId }
      });

      if (!account || account.companyId !== user.companyId) {
        return res.status(403).json({ error: 'Invalid bank account' });
      }
    }

    const text = req.file.buffer.toString('utf-8');
    const parsed = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header: string) => header.toLowerCase().trim()
    });

    const rows = parsed.data as any[];
    const errors: string[] = [];
    const validTransactions: any[] = [];

    // Process each row with validation
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        const transaction = {
          companyId: user.companyId,
          bankAccountId: bankAccountId || null,
          transactionId: row.transactionid || row.transaction_id || `import-${Date.now()}-${i}`,
          date: new Date(row.date || row.transactiondate || row.postingdate),
          description: String(row.description || row.memo || row.reference || '').slice(0, 512),
          amount: parseFloat(row.amount || row.debit || row.credit || '0'),
          currency: String(row.currency || 'USD'),
          merchant: (row.merchant || row.payee || '').slice(0, 256) || null,
          category: (row.category || '').slice(0, 100) || null,
          status: 'Unreconciled'
        };

        // Validate required fields
        if (!transaction.date || isNaN(transaction.date.getTime())) {
          errors.push(`Row ${i + 1}: Invalid date`);
          continue;
        }

        if (isNaN(transaction.amount)) {
          errors.push(`Row ${i + 1}: Invalid amount`);
          continue;
        }

        validTransactions.push(transaction);
      } catch (error: any) {
        errors.push(`Row ${i + 1}: ${error.message}`);
      }
    }

    // Import valid transactions
    let imported = 0;
    if (validTransactions.length > 0) {
      const result = await prisma.bankTransaction.createMany({
        data: validTransactions,
        skipDuplicates: true
      });
      imported = result.count;
    }

    res.json({
      imported,
      errors: errors.slice(0, 100), // Limit error messages
      totalRows: rows.length,
      validRows: validTransactions.length
    });

  } catch (error: any) {
    console.error('Enhanced bank CSV import failed:', error);
    res.status(500).json({ error: 'Import failed', details: error.message });
  }
});

/**
 * GET /api/bank/reconciliations
 * Get all reconciliations for the company
 */
router.get('/reconciliations', authMiddleware(['Admin', 'Accountant', 'Manager']), authorizeAction('bank:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    // For now, return an empty array as reconciliation feature is under development
    // This prevents 404 errors in the frontend
    res.json([]);
  } catch (error: any) {
    console.error('Error fetching reconciliations:', error);
    res.status(500).json({ error: 'Failed to fetch reconciliations' });
  }
});

/**
 * POST /api/bank/reconciliations/start
 * Start a new reconciliation process
 */
router.post('/reconciliations/start', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:reconcile'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { accountId } = req.body;

    if (!accountId) {
      return res.status(400).json({ error: 'Account ID is required' });
    }

    // Placeholder response for reconciliation start
    res.json({
      id: `recon-${Date.now()}`,
      accountId,
      status: 'in_progress',
      message: 'Reconciliation feature is under development'
    });
  } catch (error: any) {
    console.error('Error starting reconciliation:', error);
    res.status(500).json({ error: 'Failed to start reconciliation' });
  }
});

/**
 * POST /api/bank/reconciliations/:id/complete
 * Complete a reconciliation
 */
router.post('/reconciliations/:id/complete', authMiddleware(['Admin', 'Accountant']), authorizeAction('bank:reconcile'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { id } = req.params;
    const { notes } = req.body;

    // Placeholder response for reconciliation completion
    res.json({
      id,
      status: 'completed',
      completedAt: new Date().toISOString(),
      notes,
      message: 'Reconciliation feature is under development'
    });
  } catch (error: any) {
    console.error('Error completing reconciliation:', error);
    res.status(500).json({ error: 'Failed to complete reconciliation' });
  }
});

export default router;
