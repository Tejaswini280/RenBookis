import { PrismaClient } from '@prisma/client';
import { BankTxnStatus } from '@prisma/client';

export interface BankConnectionConfig {
  provider: 'plaid' | 'stripe' | 'manual';
  accessToken?: string;
  clientId?: string;
  publicToken?: string;
  institutionId?: string;
}

export interface BankTransactionData {
  transactionId: string;
  date: Date;
  description: string;
  amount: number;
  currency: string;
  merchant?: string;
  category?: string;
  location?: {
    address?: string;
    city?: string;
    region?: string;
    postal_code?: string;
    country?: string;
    lat?: number;
    lon?: number;
  };
  pending: boolean;
}

export interface ReconciliationMatch {
  bankTransactionId: string;
  expenseId: string;
  confidence: number;
  matchReason: string;
  discrepancies?: string[];
}

export class BankIntegrationService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Connect a bank account
   */
  async connectBankAccount(
    companyId: string,
    accountData: {
      name: string;
      accountType: string;
      institutionName: string;
      accountNumber?: string;
      connectionConfig?: BankConnectionConfig;
    }
  ) {
    const bankAccount = await this.prisma.bankAccount.create({
      data: {
        companyId,
        name: accountData.name,
        accountType: accountData.accountType,
        institutionName: accountData.institutionName,
        accountNumber: accountData.accountNumber,
        connectionId: accountData.connectionConfig?.accessToken,
        accessToken: accountData.connectionConfig?.accessToken,
        institutionId: accountData.connectionConfig?.institutionId,
        isActive: true
      }
    });

    return bankAccount;
  }

  /**
   * Sync transactions from connected bank account
   */
  async syncBankTransactions(
    bankAccountId: string,
    transactions: BankTransactionData[]
  ) {
    const bankAccount = await this.prisma.bankAccount.findUnique({
      where: { id: bankAccountId }
    });

    if (!bankAccount) {
      throw new Error('Bank account not found');
    }

    const transactionData = transactions.map(txn => ({
      companyId: bankAccount.companyId,
      bankAccountId,
      transactionId: txn.transactionId,
      date: txn.date,
      description: txn.description,
      amount: txn.amount,
      currency: txn.currency,
      merchant: txn.merchant,
      category: txn.category,
      status: BankTxnStatus.Unreconciled,
      location: txn.location ? JSON.stringify(txn.location) : null
    }));

    // Use createMany with skipDuplicates to avoid conflicts
    const result = await this.prisma.bankTransaction.createMany({
      data: transactionData as any,
      skipDuplicates: true
    });

    // Update last sync time
    await this.prisma.bankAccount.update({
      where: { id: bankAccountId },
      data: { lastSyncAt: new Date() }
    });

    return result;
  }

  /**
   * Find potential matches for bank transactions
   */
  async findTransactionMatches(
    bankTransactionId: string,
    options: {
      dateRange?: number; // days
      amountTolerance?: number; // percentage
      merchantMatching?: boolean;
    } = {}
  ): Promise<ReconciliationMatch[]> {
    const {
      dateRange = 7,
      amountTolerance = 0.05, // 5%
      merchantMatching = true
    } = options;

    const bankTxn = await this.prisma.bankTransaction.findUnique({
      where: { id: bankTransactionId }
    });

    if (!bankTxn) {
      throw new Error('Bank transaction not found');
    }

    // Calculate date range
    const startDate = new Date(bankTxn.date);
    startDate.setDate(startDate.getDate() - dateRange);

    const endDate = new Date(bankTxn.date);
    endDate.setDate(endDate.getDate() + dateRange);

    // Calculate amount range
    const amountMin = Number(bankTxn.amount) * (1 - amountTolerance);
    const amountMax = Number(bankTxn.amount) * (1 + amountTolerance);

    // Find potential expense matches
    const potentialMatches = await this.prisma.expense.findMany({
      where: {
        companyId: bankTxn.companyId,
        date: {
          gte: startDate,
          lte: endDate
        },
        amount: {
          gte: amountMin,
          lte: amountMax
        },
        status: {
          in: ['Pending', 'Approved']
        }
      },
      select: {
        id: true,
        amount: true,
        date: true,
        description: true,
        merchant: true,
        category: true
      }
    });

    const matches: ReconciliationMatch[] = [];

    for (const expense of potentialMatches) {
      let confidence = 0.5; // Base confidence for amount/date match
      const reasons: string[] = ['Amount and date match'];
      const discrepancies: string[] = [];

      // Merchant matching
      if (merchantMatching && bankTxn.merchant && expense.merchant) {
        const bankMerchant = bankTxn.merchant.toLowerCase();
        const expenseMerchant = expense.merchant.toLowerCase();

        if (bankMerchant.includes(expenseMerchant) || expenseMerchant.includes(bankMerchant)) {
          confidence += 0.3;
          reasons.push('Merchant name matches');
        }
      }

      // Description similarity
      if (bankTxn.description && expense.description) {
        const bankDesc = bankTxn.description.toLowerCase();
        const expenseDesc = expense.description.toLowerCase();

        // Simple keyword matching
        const bankWords = bankDesc.split(/\s+/);
        const expenseWords = expenseDesc.split(/\s+/);
        const commonWords = bankWords.filter(word =>
          word.length > 2 && expenseWords.includes(word)
        );

        if (commonWords.length > 0) {
          confidence += Math.min(0.2, commonWords.length * 0.05);
          reasons.push(`${commonWords.length} matching keywords`);
        }
      }

      // Category matching
      if (bankTxn.category && expense.category) {
        const bankCategory = bankTxn.category.toLowerCase();
        const expenseCategory = expense.category.toLowerCase();

        if (bankCategory.includes(expenseCategory) || expenseCategory.includes(bankCategory)) {
          confidence += 0.1;
          reasons.push('Category matches');
        }
      }

      // Amount discrepancy check
      const amountDiff = Math.abs(Number(bankTxn.amount) - Number(expense.amount));
      if (amountDiff > 0.01) {
        discrepancies.push(`Amount difference: $${amountDiff.toFixed(2)}`);
        confidence -= 0.1;
      }

      // Date difference
      const dateDiff = Math.abs(bankTxn.date.getTime() - expense.date.getTime());
      const daysDiff = dateDiff / (1000 * 60 * 60 * 24);
      if (daysDiff > 1) {
        discrepancies.push(`Date difference: ${daysDiff.toFixed(1)} days`);
        confidence -= Math.min(0.1, daysDiff * 0.02);
      }

      confidence = Math.max(0, Math.min(1, confidence));

      if (confidence >= 0.3) { // Only include matches with reasonable confidence
        matches.push({
          bankTransactionId,
          expenseId: expense.id,
          confidence,
          matchReason: reasons.join(', '),
          discrepancies: discrepancies.length > 0 ? discrepancies : undefined
        });
      }
    }

    // Sort by confidence descending
    return matches.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Auto-match transactions based on rules and ML
   */
  async autoMatchTransactions(companyId: string, options: {
    minConfidence?: number;
    dryRun?: boolean;
  } = {}): Promise<{
    matched: number;
    skipped: number;
    errors: string[];
    matches: ReconciliationMatch[];
  }> {
    const { minConfidence = 0.8, dryRun = false } = options;

    const unmatchedTransactions = await this.prisma.bankTransaction.findMany({
      where: {
        companyId,
        status: BankTxnStatus.Unreconciled,
        matchedExpenseId: null
      },
      take: 100 // Process in batches
    });

    const results = {
      matched: 0,
      skipped: 0,
      errors: [] as string[],
      matches: [] as ReconciliationMatch[]
    };

    for (const transaction of unmatchedTransactions) {
      try {
        const matches = await this.findTransactionMatches(transaction.id, {
          dateRange: 14, // 2 weeks
          amountTolerance: 0.1, // 10%
          merchantMatching: true
        });

        const bestMatch = matches.find(match => match.confidence >= minConfidence);

        if (bestMatch) {
          results.matches.push(bestMatch);

          if (!dryRun) {
            await this.matchTransaction(bestMatch.bankTransactionId, bestMatch.expenseId);
          }
          results.matched++;
        } else {
          results.skipped++;
        }
      } catch (error: any) {
        results.errors.push(`Error processing transaction ${transaction.id}: ${error.message}`);
        results.skipped++;
      }
    }

    return results;
  }

  /**
   * Manually match a bank transaction to an expense
   */
  async matchTransaction(bankTransactionId: string, expenseId: string): Promise<void> {
    const bankTxn = await this.prisma.bankTransaction.findUnique({
      where: { id: bankTransactionId }
    });

    const expense = await this.prisma.expense.findUnique({
      where: { id: expenseId }
    });

    if (!bankTxn || !expense) {
      throw new Error('Bank transaction or expense not found');
    }

    if (bankTxn.companyId !== expense.companyId) {
      throw new Error('Bank transaction and expense must belong to the same company');
    }

    // Check for amount discrepancies
    const amountDiff = Math.abs(Number(bankTxn.amount) - Number(expense.amount));
    const status = amountDiff > 0.01 ? BankTxnStatus.PartiallyMatched : BankTxnStatus.Matched;

    await this.prisma.bankTransaction.update({
      where: { id: bankTransactionId },
      data: {
        status,
        matchedExpenseId: expenseId,
        confidence: amountDiff > 0.01 ? 0.9 : 1.0, // High confidence for manual matches
        updatedAt: new Date()
      }
    });
  }

  /**
   * Unmatch a bank transaction
   */
  async unmatchTransaction(bankTransactionId: string): Promise<void> {
    await this.prisma.bankTransaction.update({
      where: { id: bankTransactionId },
      data: {
        status: BankTxnStatus.Unreconciled,
        matchedExpenseId: null,
        confidence: null,
        updatedAt: new Date()
      }
    });
  }

  /**
   * Get reconciliation summary for a company
   */
  async getReconciliationSummary(companyId: string): Promise<{
    totalTransactions: number;
    matchedTransactions: number;
    unmatchedTransactions: number;
    partiallyMatchedTransactions: number;
    totalAmount: number;
    matchedAmount: number;
    lastSyncDate?: Date;
  }> {
    const [
      transactionStats,
      amountStats,
      lastSync
    ] = await Promise.all([
      this.prisma.bankTransaction.groupBy({
        by: ['status'],
        where: { companyId },
        _count: { status: true }
      }),
      this.prisma.bankTransaction.aggregate({
        where: { companyId },
        _sum: { amount: true }
      }),
      this.prisma.bankAccount.findFirst({
        where: { companyId },
        orderBy: { lastSyncAt: 'desc' },
        select: { lastSyncAt: true }
      })
    ]);

    const stats = {
      totalTransactions: 0,
      matchedTransactions: 0,
      unmatchedTransactions: 0,
      partiallyMatchedTransactions: 0,
      totalAmount: Number(amountStats._sum.amount || 0),
      matchedAmount: 0,
      lastSyncDate: lastSync?.lastSyncAt
    };

    for (const stat of transactionStats) {
      stats.totalTransactions += stat._count.status;
      switch (stat.status) {
        case BankTxnStatus.Matched:
          stats.matchedTransactions = stat._count.status;
          break;
        case BankTxnStatus.Unreconciled:
          stats.unmatchedTransactions = stat._count.status;
          break;
        case BankTxnStatus.PartiallyMatched:
          stats.partiallyMatchedTransactions = stat._count.status;
          break;
      }
    }

    // Calculate matched amount
    const matchedAmount = await this.prisma.bankTransaction.aggregate({
      where: {
        companyId,
        status: BankTxnStatus.Matched
      },
      _sum: { amount: true }
    });

    stats.matchedAmount = Number(matchedAmount._sum.amount || 0);

    return stats as any;
  }

  /**
   * Bulk reconcile transactions based on rules
   */
  async bulkReconcile(
    companyId: string,
    rules: Array<{
      pattern: string;
      category: string;
      merchant?: string;
    }>
  ): Promise<{
    processed: number;
    matched: number;
    errors: string[];
  }> {
    const result = {
      processed: 0,
      matched: 0,
      errors: [] as string[]
    };

    const transactions = await this.prisma.bankTransaction.findMany({
      where: {
        companyId,
        status: BankTxnStatus.Unreconciled,
        matchedExpenseId: null
      },
      take: 500 // Process in batches
    });

    for (const transaction of transactions) {
      try {
        result.processed++;

        // Try to match against rules
        const matchingRule = rules.find(rule => {
          const pattern = new RegExp(rule.pattern, 'i');
          return pattern.test(transaction.description) ||
                 (transaction.merchant && pattern.test(transaction.merchant));
        });

        if (matchingRule) {
          // Create a corresponding expense for the transaction
          const expense = await this.prisma.expense.create({
            data: {
              amount: Math.abs(Number(transaction.amount)), // Ensure positive for expenses
              category: matchingRule.category,
              description: transaction.description,
              date: transaction.date,
              merchant: transaction.merchant,
              status: 'Approved',
              employeeId: 'system', // System-generated expense
              employeeName: 'Bank Integration',
              companyId,
              amountBase: Math.abs(Number(transaction.amount)),
              currency: transaction.currency
            }
          });

          await this.matchTransaction(transaction.id, expense.id);
          result.matched++;
        }
      } catch (error: any) {
        result.errors.push(`Error processing transaction ${transaction.id}: ${error.message}`);
      }
    }

    return result;
  }

  /**
   * Get bank account balance and transaction summary
   */
  async getAccountSummary(bankAccountId: string): Promise<{
    account: any;
    recentTransactions: any[];
    reconciliationStats: any;
  }> {
    const [account, transactions, stats] = await Promise.all([
      this.prisma.bankAccount.findUnique({
        where: { id: bankAccountId },
        include: { transactions: { take: 10, orderBy: { date: 'desc' } } }
      }),
      this.prisma.bankTransaction.findMany({
        where: { bankAccountId },
        orderBy: { date: 'desc' },
        take: 20
      }),
      this.prisma.bankTransaction.groupBy({
        by: ['status'],
        where: { bankAccountId },
        _count: { status: true }
      })
    ]);

    if (!account) {
      throw new Error('Bank account not found');
    }

    return {
      account,
      recentTransactions: transactions,
      reconciliationStats: stats
    };
  }
}
