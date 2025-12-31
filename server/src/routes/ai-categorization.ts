import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AICategorizationService } from '../services/aiCategorizationService';
import { authMiddleware } from './auth';

const router = Router();

// Initialize services
let aiService: AICategorizationService;
let prisma: PrismaClient;

function getAIService() {
  if (!aiService) {
    aiService = new AICategorizationService(prisma);
  }
  return aiService;
}

// Middleware to inject prisma
router.use((req: any, res, next) => {
  prisma = req.prisma;
  next();
});

/**
 * POST /api/ai/categorize
 * Get AI-powered category suggestions for an expense
 */
router.post('/categorize', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const {
      description,
      merchant,
      amount,
      date,
      paymentMethod,
      notes,
      expenseId // Optional - for existing expenses
    } = req.body;

    if (!description) {
      return res.status(400).json({
        error: 'Description is required for categorization'
      });
    }

    const aiService = getAIService();

    const startTime = Date.now();
    const suggestions = await aiService.suggestCategories({
      description,
      merchant,
      amount: amount ? parseFloat(amount) : undefined,
      date: date ? new Date(date) : undefined,
      paymentMethod,
      notes
    }, user.companyId);

    const responseTime = Date.now() - startTime;

    // Log the AI categorization request
    await (prisma as any).aICategorizationLog.create({
      data: {
        companyId: user.companyId,
        userId: user.id,
        expenseId,
        suggestedCategories: suggestions,
        responseTime
      }
    });

    res.json({
      suggestions,
      responseTime,
      cached: false // Could implement caching later
    });

  } catch (error: any) {
    console.error('AI Categorization Error:', error);

    // Return fallback suggestions
    const aiService = getAIService();
    const fallbackSuggestions = aiService['fallbackCategorization']({
      description: req.body.description || '',
      merchant: req.body.merchant
    }, []);

    res.status(500).json({
      error: 'AI categorization temporarily unavailable',
      suggestions: fallbackSuggestions,
      fallback: true
    });
  }
});

/**
 * POST /api/ai/feedback
 * Record user feedback on AI categorization suggestions
 */
router.post('/feedback', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const {
      expenseDescription,
      expenseMerchant,
      expenseAmount,
      expensePaymentMethod,
      selectedCategory,
      expenseId
    } = req.body;

    if (!selectedCategory || !expenseDescription) {
      return res.status(400).json({
        error: 'Selected category and expense description are required'
      });
    }

    const aiService = getAIService();

    // Record the feedback for learning
    await aiService.learnFromFeedback({
      description: expenseDescription,
      merchant: expenseMerchant,
      amount: expenseAmount ? parseFloat(expenseAmount) : undefined,
      paymentMethod: expensePaymentMethod
    }, selectedCategory, user.companyId, user.id);

    // Update the categorization log if expenseId is provided
    if (expenseId) {
      await (prisma as any).aICategorizationLog.updateMany({
        where: {
          expenseId,
          companyId: user.companyId,
          accepted: false
        },
        data: {
          selectedCategory,
          accepted: true
        }
      });
    }

    res.json({
      success: true,
      message: 'Feedback recorded successfully'
    });

  } catch (error: any) {
    console.error('AI Feedback Error:', error);
    res.status(500).json({
      error: 'Failed to record feedback',
      details: error.message
    });
  }
});

/**
 * GET /api/ai/analytics
 * Get AI categorization analytics for the company
 */
router.get('/analytics', authMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { timeRange = '30d' } = req.query;

    const aiService = getAIService();
    const analytics = await aiService.getCategorizationAnalytics(user.companyId, timeRange as string);

    res.json(analytics);

  } catch (error: any) {
    console.error('AI Analytics Error:', error);
    res.status(500).json({
      error: 'Failed to fetch AI analytics',
      details: error.message
    });
  }
});

/**
 * POST /api/ai/batch-categorize
 * Batch categorize multiple expenses
 */
router.post('/batch-categorize', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const { expenses } = req.body;

    if (!Array.isArray(expenses) || expenses.length === 0) {
      return res.status(400).json({
        error: 'Expenses array is required and must not be empty'
      });
    }

    if (expenses.length > 50) {
      return res.status(400).json({
        error: 'Maximum 50 expenses can be processed at once'
      });
    }

    const aiService = getAIService();

    const startTime = Date.now();
    const suggestions = await aiService.batchCategorize(expenses, user.companyId);
    const responseTime = Date.now() - startTime;

    // Log batch categorization
    await (prisma as any).aICategorizationLog.createMany({
      data: expenses.map((expense, index) => ({
        companyId: user.companyId,
        userId: user.id,
        suggestedCategories: suggestions[index],
        responseTime: Math.floor(responseTime / expenses.length) // Average per expense
      }))
    });

    res.json({
      suggestions,
      totalProcessed: expenses.length,
      averageResponseTime: Math.floor(responseTime / expenses.length)
    });

  } catch (error: any) {
    console.error('AI Batch Categorization Error:', error);
    res.status(500).json({
      error: 'Batch categorization failed',
      details: error.message
    });
  }
});

/**
 * GET /api/ai/suggestions/:expenseId
 * Get AI suggestions for a specific expense
 */
router.get('/suggestions/:expenseId', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { expenseId } = req.params;

    // Get the expense
    const expense = await (prisma as any).expense.findFirst({
      where: {
        id: expenseId,
        companyId: user.companyId
      }
    });

    if (!expense) {
      return res.status(404).json({
        error: 'Expense not found'
      });
    }

    // Get previous AI suggestions for this expense
    const previousSuggestions = await (prisma as any).aICategorizationLog.findMany({
      where: {
        expenseId,
        companyId: user.companyId
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 5
    });

    // If we have recent suggestions (within last hour), return them
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentSuggestion = previousSuggestions.find((log: any) => log.createdAt > oneHourAgo);

    if (recentSuggestion && recentSuggestion.suggestedCategories) {
      return res.json({
        suggestions: recentSuggestion.suggestedCategories,
        cached: true,
        cachedAt: recentSuggestion.createdAt
      });
    }

    // Generate new suggestions
    const aiService = getAIService();
    const suggestions = await aiService.suggestCategories({
      description: expense.description,
      merchant: expense.merchant,
      amount: Number(expense.amount),
      date: expense.date,
      paymentMethod: expense.paymentMethod,
      notes: expense.notes || undefined
    }, user.companyId);

    // Log the new suggestions
    await (prisma as any).aICategorizationLog.create({
      data: {
        companyId: user.companyId,
        userId: user.id,
        expenseId,
        suggestedCategories: suggestions
      }
    });

    res.json({
      suggestions,
      cached: false
    });

  } catch (error: any) {
    console.error('AI Suggestions Error:', error);
    res.status(500).json({
      error: 'Failed to get AI suggestions',
      details: error.message
    });
  }
});

export default router;
