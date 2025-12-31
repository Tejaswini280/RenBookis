import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Progress } from '../ui/Progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart,
  Calendar,
  DollarSign,
  Target,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  Building2,
  Receipt,
  Zap,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { Expense } from '../../types';
import { format, subDays, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { Select, SelectItem, SelectContent, SelectValue, SelectTrigger } from '../ui/Select';

interface ExpenseAnalyticsProps {
  expenses: Expense[];
  className?: string;
}

interface CategoryAnalysis {
  category: string;
  total: number;
  count: number;
  percentage: number;
  trend: 'up' | 'down' | 'stable';
  changePercent: number;
  previousTotal: number;
}

interface SpendingInsight {
  type: 'warning' | 'success' | 'info';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  recommendation?: string;
}

export const ExpenseAnalytics: React.FC<ExpenseAnalyticsProps> = ({
  expenses,
  className = ''
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d' | '1y'>('30d');

  // Calculate period date ranges
  const periodRanges = useMemo(() => {
    const now = new Date();
    return {
      '7d': { start: subDays(now, 7), end: now },
      '30d': { start: subDays(now, 30), end: now },
      '90d': { start: subDays(now, 90), end: now },
      '1y': { start: subDays(now, 365), end: now }
    };
  }, []);

  // Filter expenses by selected period
  const periodExpenses = useMemo(() => {
    const range = periodRanges[selectedPeriod];
    return expenses.filter(expense =>
      isWithinInterval(new Date(expense.date), range)
    );
  }, [expenses, selectedPeriod, periodRanges]);

  // Category analysis with trends
  const categoryAnalysis = useMemo((): CategoryAnalysis[] => {
    const currentRange = periodRanges[selectedPeriod];
    const previousRange = {
      start: subDays(currentRange.start, currentRange.end.getTime() - currentRange.start.getTime()),
      end: currentRange.start
    };

    const currentExpenses = periodExpenses;
    const previousExpenses = expenses.filter(expense =>
      isWithinInterval(new Date(expense.date), previousRange)
    );

    const categoryMap = new Map<string, { current: number; previous: number; count: number }>();

    // Process current period
    currentExpenses.forEach(expense => {
      const category = expense.category || 'Uncategorized';
      const existing = categoryMap.get(category) || { current: 0, previous: 0, count: 0 };
      existing.current += expense.amount;
      existing.count += 1;
      categoryMap.set(category, existing);
    });

    // Process previous period
    previousExpenses.forEach(expense => {
      const category = expense.category || 'Uncategorized';
      const existing = categoryMap.get(category) || { current: 0, previous: 0, count: 0 };
      existing.previous += expense.amount;
      categoryMap.set(category, existing);
    });

    const totalCurrent = currentExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    return Array.from(categoryMap.entries())
      .map(([category, data]) => {
        const changePercent = data.previous > 0
          ? ((data.current - data.previous) / data.previous) * 100
          : data.current > 0 ? 100 : 0;

        let trend: 'up' | 'down' | 'stable' = 'stable';
        if (Math.abs(changePercent) > 10) {
          trend = changePercent > 0 ? 'up' : 'down';
        }

        return {
          category,
          total: data.current,
          count: data.count,
          percentage: totalCurrent > 0 ? (data.current / totalCurrent) * 100 : 0,
          trend,
          changePercent,
          previousTotal: data.previous
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [periodExpenses, expenses, selectedPeriod, periodRanges]);

  // Spending insights and recommendations
  const spendingInsights = useMemo((): SpendingInsight[] => {
    const insights: SpendingInsight[] = [];
    const totalSpent = periodExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const avgPerDay = totalSpent / Math.max(1, periodExpenses.length);

    // High spending categories
    const highSpendingCategories = categoryAnalysis.filter(cat => cat.percentage > 30);
    if (highSpendingCategories.length > 0) {
      insights.push({
        type: 'warning',
        title: 'High Concentration in Few Categories',
        description: `${highSpendingCategories[0].category} represents ${highSpendingCategories[0].percentage.toFixed(1)}% of total spending`,
        impact: 'medium',
        recommendation: 'Consider diversifying spending across more categories for better budget control'
      });
    }

    // Increasing trends
    const increasingCategories = categoryAnalysis.filter(cat => cat.trend === 'up' && cat.changePercent > 20);
    if (increasingCategories.length > 0) {
      insights.push({
        type: 'info',
        title: 'Rising Expense Trends',
        description: `${increasingCategories[0].category} spending increased by ${increasingCategories[0].changePercent.toFixed(1)}%`,
        impact: 'high',
        recommendation: 'Review budget allocations and consider cost-saving measures'
      });
    }

    // Low transaction frequency
    if (periodExpenses.length < 5 && selectedPeriod === '30d') {
      insights.push({
        type: 'info',
        title: 'Low Transaction Volume',
        description: 'Only ${periodExpenses.length} expenses recorded this month',
        impact: 'low',
        recommendation: 'Consider if all business expenses are being properly tracked'
      });
    }

    // Successful cost control
    const decreasingCategories = categoryAnalysis.filter(cat => cat.trend === 'down' && cat.changePercent < -10);
    if (decreasingCategories.length > 0) {
      insights.push({
        type: 'success',
        title: 'Cost Reduction Success',
        description: `${decreasingCategories[0].category} spending decreased by ${Math.abs(decreasingCategories[0].changePercent).toFixed(1)}%`,
        impact: 'medium',
        recommendation: 'Continue implementing successful cost control measures'
      });
    }

    return insights;
  }, [periodExpenses, categoryAnalysis, selectedPeriod]);

  // Key metrics
  const metrics = useMemo(() => {
    const totalSpent = periodExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const avgTransaction = periodExpenses.length > 0 ? totalSpent / periodExpenses.length : 0;
    const largestExpense = Math.max(...periodExpenses.map(exp => exp.amount), 0);
    const uniqueMerchants = new Set(periodExpenses.map(exp => exp.merchant).filter(Boolean)).size;

    return {
      totalSpent,
      transactionCount: periodExpenses.length,
      avgTransaction,
      largestExpense,
      uniqueMerchants,
      dailyAvg: totalSpent / Math.max(1, Math.ceil((periodRanges[selectedPeriod].end.getTime() - periodRanges[selectedPeriod].start.getTime()) / (1000 * 60 * 60 * 24)))
    };
  }, [periodExpenses, selectedPeriod, periodRanges]);

  const formatCurrency = (amount: number) => `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      case 'down': return <ArrowDownRight className="h-4 w-4 text-green-500" />;
      default: return <div className="h-4 w-4" />;
    }
  };

  const getInsightIcon = (type: SpendingInsight['type']) => {
    switch (type) {
      case 'warning': return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'success': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'info': return <Zap className="h-5 w-5 text-blue-500" />;
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header with Period Selector */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Advanced Expense Analytics</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            AI-powered insights and spending patterns analysis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-400">Period:</span>
          <Select
            value={selectedPeriod}
            onValueChange={(value: string) => setSelectedPeriod(value as typeof selectedPeriod)}
            options={[
              { value: "7d", label: "Last 7 days" },
              { value: "30d", label: "Last 30 days" },
              { value: "90d", label: "Last 90 days" },
              { value: "1y", label: "Last year" }
            ]}
            className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800"
          >
            <SelectTrigger>
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Spent</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatCurrency(metrics.totalSpent)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Transactions</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {metrics.transactionCount}
                </p>
              </div>
              <Receipt className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Avg Transaction</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatCurrency(metrics.avgTransaction)}
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Unique Vendors</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {metrics.uniqueMerchants}
                </p>
              </div>
              <Building2 className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value="categories" onValueChange={(value: string) => setSelectedPeriod(value as typeof selectedPeriod)} className="space-y-4">
        <TabsList>
          <TabsTrigger value="categories">Category Analysis</TabsTrigger>
          <TabsTrigger value="insights">AI Insights</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5" />
                Spending by Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {categoryAnalysis.slice(0, 8).map((category) => (
                  <div key={category.category} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {category.category}
                        </span>
                        {getTrendIcon(category.trend)}
                        <Badge variant="secondary">
                          {category.changePercent > 0 ? '+' : ''}{category.changePercent.toFixed(1)}%
                        </Badge>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatCurrency(category.total)}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {category.count} transactions
                        </div>
                      </div>
                    </div>
                    <Progress value={category.percentage} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                AI-Powered Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 md:space-y-4">
                {spendingInsights.length > 0 ? (
                  spendingInsights.map((insight, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 md:p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      {getInsightIcon(insight.type)}
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">
                          {insight.title}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {insight.description}
                        </p>
                        {insight.recommendation && (
                          <p className="text-sm text-blue-600 dark:text-blue-400 mt-2 font-medium">
                            💡 {insight.recommendation}
                          </p>
                        )}
                        <Badge
                          variant={insight.impact === 'high' ? 'danger' : insight.impact === 'medium' ? 'warning' : 'secondary'}
                          mt-2
                        >
                          {insight.impact} impact
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                    <p className="text-lg font-medium">All Clear!</p>
                    <p className="text-sm">No significant insights detected for this period.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Spending Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-4">Category Performance</h4>
                  <div className="space-y-3">
                    {categoryAnalysis.slice(0, 5).map((category) => (
                      <div key={category.category} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {category.category}
                        </span>
                        <div className="flex items-center gap-2">
                          {getTrendIcon(category.trend)}
                          <span className={`text-sm font-medium ${
                            category.trend === 'up' ? 'text-red-600' :
                            category.trend === 'down' ? 'text-green-600' :
                            'text-gray-600'
                          }`}>
                            {category.changePercent > 0 ? '+' : ''}{category.changePercent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-4">Key Metrics</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Daily Average</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrency(metrics.dailyAvg)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Largest Expense</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrency(metrics.largestExpense)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Transactions/Day</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {(metrics.transactionCount / Math.max(1, Math.ceil((periodRanges[selectedPeriod].end.getTime() - periodRanges[selectedPeriod].start.getTime()) / (1000 * 60 * 60 * 24)))).toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
