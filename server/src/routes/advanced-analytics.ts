import { Router, Request, Response } from 'express';
import { cache, CACHE_TTL } from '../middleware/cache.js';
import { AdvancedAnalyticsService } from '../services/advancedAnalyticsService';
import { authMiddleware } from './auth';
import { authorizeAction } from '../middleware/security';
import type { PrismaClient } from '@prisma/client';

const router = Router();

// Initialize service
let analyticsService: AdvancedAnalyticsService;
let prisma: PrismaClient;

function getAnalyticsService() {
  if (!analyticsService) {
    analyticsService = new AdvancedAnalyticsService(prisma);
  }
  return analyticsService;
}

// Middleware to inject prisma
router.use((req: any, res, next) => {
  prisma = req.prisma;
  next();
});

/**
 * GET /api/analytics/dashboard
 * Get comprehensive analytics dashboard data
 */
router.get('/dashboard', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('dashboard:view'), cache({ ttl: CACHE_TTL.SHORT }), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const analyticsService = getAnalyticsService();
    const dashboardData = await analyticsService.generateAnalyticsDashboard(user.companyId);

    res.json(dashboardData);
  } catch (error: any) {
    console.error('Error generating analytics dashboard:', error);
    res.status(500).json({ error: 'Failed to generate analytics dashboard' });
  }
});

/**
 * GET /api/analytics/forecast
 * Generate expense forecasting data
 */
router.get('/forecast', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('dashboard:view'), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { category, months = 6 } = req.query;

    const analyticsService = getAnalyticsService();
    const forecastData = await analyticsService.generateExpenseForecast(
      user.companyId,
      category as string,
      parseInt(months as string, 10)
    );

    res.json({
      forecast: forecastData,
      category: category || 'all',
      months: parseInt(months as string, 10)
    });
  } catch (error: any) {
    console.error('Error generating forecast:', error);
    res.status(500).json({ error: 'Failed to generate forecast' });
  }
});

/**
 * GET /api/analytics/trends
 * Analyze spending trends
 */
router.get('/trends', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('dashboard:view'), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { period = 'monthly', months = 12 } = req.query;

    const analyticsService = getAnalyticsService();
    const trends = await analyticsService.analyzeTrends(
      user.companyId,
      period as 'monthly' | 'quarterly' | 'yearly',
      parseInt(months as string, 10)
    );

    res.json({
      trends,
      period,
      months: parseInt(months as string, 10)
    });
  } catch (error: any) {
    console.error('Error analyzing trends:', error);
    res.status(500).json({ error: 'Failed to analyze trends' });
  }
});

/**
 * POST /api/analytics/budget-analysis
 * Perform budget vs actual analysis
 */
router.post('/budget-analysis', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('analytics:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { budgetData, period } = req.body;

    if (!budgetData || !Array.isArray(budgetData)) {
      return res.status(400).json({ error: 'Budget data is required and must be an array' });
    }

    if (!period || !period.start || !period.end) {
      return res.status(400).json({ error: 'Period with start and end dates is required' });
    }

    const analyticsService = getAnalyticsService();
    const analysis = await analyticsService.analyzeBudgetVariance(
      user.companyId,
      budgetData,
      {
        start: new Date(period.start),
        end: new Date(period.end)
      }
    );

    res.json({
      analysis,
      period,
      totalCategories: analysis.length
    });
  } catch (error: any) {
    console.error('Error analyzing budget variance:', error);
    res.status(500).json({ error: 'Failed to analyze budget variance' });
  }
});

/**
 * GET /api/analytics/cash-flow
 * Generate cash flow projections
 */
router.get('/cash-flow', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('analytics:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { months = 12 } = req.query;

    const analyticsService = getAnalyticsService();
    const projections = await analyticsService.generateCashFlowProjection(
      user.companyId,
      parseInt(months as string, 10)
    );

    res.json({
      projections,
      months: parseInt(months as string, 10)
    });
  } catch (error: any) {
    console.error('Error generating cash flow projection:', error);
    res.status(500).json({ error: 'Failed to generate cash flow projection' });
  }
});

/**
 * GET /api/analytics/anomalies
 * Detect spending anomalies
 */
router.get('/anomalies', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('analytics:read'), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { days = 30 } = req.query;

    const analyticsService = getAnalyticsService();
    const anomalies = await analyticsService.detectAnomalies(
      user.companyId,
      parseInt(days as string, 10)
    );

    res.json({
      anomalies,
      period: `${days} days`,
      totalAnomalies: anomalies.length
    });
  } catch (error: any) {
    console.error('Error detecting anomalies:', error);
    res.status(500).json({ error: 'Failed to detect anomalies' });
  }
});

/**
 * GET /api/analytics/kpis
 * Get key performance indicators
 */
router.get('/kpis', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('analytics:read'), cache({ ttl: CACHE_TTL.SHORT }), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const analyticsService = getAnalyticsService();
    const dashboard = await analyticsService.generateAnalyticsDashboard(user.companyId);

    res.json(dashboard.kpis);
  } catch (error: any) {
    console.error('Error fetching KPIs:', error);
    res.status(500).json({ error: 'Failed to fetch KPIs' });
  }
});

/**
 * GET /api/analytics/category-breakdown
 * Get expense breakdown by category
 */
router.get('/category-breakdown', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('analytics:read'), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { startDate, endDate } = req.query;

    const where: any = {
      companyId: user.companyId,
      status: { in: ['Approved'] }
    };

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }

    const categoryBreakdown = await prisma.expense.groupBy({
      by: ['category'],
      where,
      _sum: {
        amount: true
      },
      _count: {
        category: true
      },
      orderBy: {
        _sum: {
          amount: 'desc'
        }
      }
    });

    const totalAmount = categoryBreakdown.reduce((sum: number, cat: any) => sum + Number(cat._sum.amount || 0), 0);

    const breakdown = categoryBreakdown.map((cat: any) => ({
      category: cat.category,
      amount: Number(cat._sum.amount || 0),
      count: cat._count.category,
      percentage: totalAmount > 0 ? (Number(cat._sum.amount || 0) / totalAmount) * 100 : 0
    }));

    res.json({
      breakdown,
      totalAmount,
      totalCategories: breakdown.length,
      period: startDate && endDate ? { startDate, endDate } : null
    });
  } catch (error: any) {
    console.error('Error fetching category breakdown:', error);
    res.status(500).json({ error: 'Failed to fetch category breakdown' });
  }
});

/**
 * GET /api/analytics/monthly-comparison
 * Compare expenses month over month
 */
router.get('/monthly-comparison', authMiddleware(['Admin', 'Manager', 'Accountant']), authorizeAction('analytics:read'), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { months = 6 } = req.query;

    const monthlyData = await prisma.$queryRaw<Array<{ month: string; total: number; count: number }>>`
      SELECT
        DATE_TRUNC('month', date) as month,
        SUM(COALESCE("amountBase", amount)) as total,
        COUNT(*) as count
      FROM "Expense"
      WHERE "companyId" = ${user.companyId}
        AND status IN ('Approved')
        AND date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '${months} months')
      GROUP BY DATE_TRUNC('month', date)
      ORDER BY month
    `;

    const comparison = monthlyData.map((item: any, index: number) => {
      const previousMonth = index > 0 ? monthlyData[index - 1] : null;
      const change = previousMonth
        ? ((Number(item.total) - Number(previousMonth.total)) / Number(previousMonth.total)) * 100
        : 0;

      return {
        month: item.month,
        amount: Number(item.total),
        count: Number(item.count),
        changePercent: change,
        trend: change > 5 ? 'up' : change < -5 ? 'down' : 'stable'
      };
    });

    res.json({
      comparison,
      months: parseInt(months as string, 10)
    });
  } catch (error: any) {
    console.error('Error generating monthly comparison:', error);
    res.status(500).json({ error: 'Failed to generate monthly comparison' });
  }
});

/**
 * GET /api/analytics/employee-spending
 * Analyze spending by employee
 */
router.get('/employee-spending', authMiddleware(['Admin', 'Manager']), authorizeAction('analytics:read'), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;
    const { startDate, endDate, limit = 20 } = req.query;

    const where: any = {
      companyId: user.companyId,
      status: { in: ['Approved'] }
    };

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }

    const employeeSpending = await prisma.expense.groupBy({
      by: ['employeeId', 'employeeName'],
      where,
      _sum: {
        amount: true
      },
      _count: {
        employeeId: true
      },
      orderBy: {
        _sum: {
          amount: 'desc'
        }
      },
      take: parseInt(limit as string, 10)
    });

    const totalAmount = employeeSpending.reduce((sum: number, emp: any) => sum + Number(emp._sum.amount || 0), 0);

    const spending = employeeSpending.map((emp: any) => ({
      employeeId: emp.employeeId,
      employeeName: emp.employeeName,
      amount: Number(emp._sum.amount || 0),
      count: emp._count.employeeId,
      percentage: totalAmount > 0 ? (Number(emp._sum.amount || 0) / totalAmount) * 100 : 0,
      averageExpense: emp._count.employeeId > 0
        ? Number(emp._sum.amount || 0) / emp._count.employeeId
        : 0
    }));

    res.json({
      spending,
      totalAmount,
      totalEmployees: spending.length,
      period: startDate && endDate ? { startDate, endDate } : null
    });
  } catch (error: any) {
    console.error('Error analyzing employee spending:', error);
    res.status(500).json({ error: 'Failed to analyze employee spending' });
  }
});

/**
 * GET /api/analytics/predictive-insights
 * Generate predictive insights based on patterns
 */
router.get('/predictive-insights', authMiddleware(['Admin', 'Manager']), authorizeAction('analytics:read'), cache({ ttl: CACHE_TTL.SHORT }), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { user } = req as any;

    const analyticsService = getAnalyticsService();

    // Get various insights
    const [
      trends,
      anomalies,
      forecast,
      monthlyComparison
    ] = await Promise.all([
      analyticsService.analyzeTrends(user.companyId, 'monthly', 3),
      analyticsService.detectAnomalies(user.companyId, 14),
      analyticsService.generateExpenseForecast(user.companyId, undefined, 1),
      // Simple monthly comparison
      prisma.$queryRaw<Array<{ month: string; total: number }>>`
        SELECT DATE_TRUNC('month', date) as month, SUM(amount) as total
        FROM "Expense"
        WHERE "companyId" = ${user.companyId}
          AND status IN ('Approved')
          AND date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '2 months')
        GROUP BY DATE_TRUNC('month', date)
        ORDER BY month DESC
        LIMIT 2
      `
    ]);

    const insights = [];

    // Trend insights
    trends.slice(0, 3).forEach(trend => {
      if (Math.abs(trend.changePercent) > 10) {
        insights.push({
          type: 'trend',
          title: `${trend.category} spending ${trend.trend}`,
          description: `${trend.category} expenses have ${trend.trend === 'increasing' ? 'increased' : 'decreased'} by ${Math.abs(trend.changePercent).toFixed(1)}% in the last 3 months`,
          severity: Math.abs(trend.changePercent) > 25 ? 'high' : 'medium',
          category: trend.category,
          changePercent: trend.changePercent
        });
      }
    });

    // Anomaly insights
    anomalies.slice(0, 3).forEach(anomaly => {
      insights.push({
        type: 'anomaly',
        title: `Unusual ${anomaly.type} detected`,
        description: `${anomaly.type === 'spike' ? 'Higher than usual' : 'Lower than usual'} expense of $${anomaly.affectedAmount.toLocaleString()} in ${anomaly.category}`,
        severity: anomaly.severity,
        category: anomaly.category,
        amount: anomaly.affectedAmount,
        confidence: anomaly.confidence
      });
    });

    // Forecast insights
    if (forecast.length > 0) {
      const nextMonthForecast = forecast[0];
      insights.push({
        type: 'forecast',
        title: 'Spending forecast for next month',
        description: `Expected total expenses: $${nextMonthForecast.predictedAmount.toLocaleString()} (${(nextMonthForecast.confidence * 100).toFixed(0)}% confidence)`,
        severity: 'info',
        predictedAmount: nextMonthForecast.predictedAmount,
        confidence: nextMonthForecast.confidence
      });
    }

    // Monthly comparison insights
    if (monthlyComparison.length >= 2) {
      const currentMonth = Number(monthlyComparison[0].total);
      const previousMonth = Number(monthlyComparison[1].total);
      const changePercent = ((currentMonth - previousMonth) / previousMonth) * 100;

      if (Math.abs(changePercent) > 15) {
        insights.push({
          type: 'comparison',
          title: 'Monthly spending change',
          description: `This month's expenses are ${Math.abs(changePercent).toFixed(1)}% ${changePercent > 0 ? 'higher' : 'lower'} than last month`,
          severity: Math.abs(changePercent) > 30 ? 'high' : 'medium',
          changePercent,
          currentMonth,
          previousMonth
        });
      }
    }

    res.json({
      insights: insights.sort((a, b) => {
        const severityOrder = { high: 3, medium: 2, info: 1 };
        return severityOrder[b.severity as keyof typeof severityOrder] - severityOrder[a.severity as keyof typeof severityOrder];
      }),
      generatedAt: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Error generating predictive insights:', error);
    res.status(500).json({ error: 'Failed to generate predictive insights' });
  }
});

export default router;
