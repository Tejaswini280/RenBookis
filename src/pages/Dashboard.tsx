import React from 'react';
import { DollarSign, Receipt, Users, TrendingUp, Plus, Calendar, BarChart3, Target, FileText, Briefcase } from 'lucide-react';
import { LoadingSpinner } from '../components/ui/LoadingStates';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { StatsCard } from '../components/dashboard/StatsCard';
import { ExpenseChart } from '../components/dashboard/ExpenseChart';
import { RecentExpenses } from '../components/dashboard/RecentExpenses';
import { Button } from '../components/ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { useExpenses } from '../hooks/useExpenses';
import { useAnalytics } from '../hooks/useAnalytics';
import { useEmployees } from '../hooks/useEmployees';
import { useProjects } from '../hooks/useProjects';
import { useBilling } from '../hooks/useBilling';
import { ExpenseForm } from '../components/expenses/ExpenseForm';
import { UnifiedBusinessPlatform } from '../components/business/UnifiedBusinessPlatform';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Line, Bar, Pie } from 'react-chartjs-2';
import { createChartData, createPieChartData, lineChartOptions, barChartOptions, chartColors, pieChartOptions, getChartColorOffset } from '../lib/chart-theme';
import 'chart.js/auto';
import { ChartData } from 'chart.js/auto';


export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { getDashboardStats, isLoading: expensesLoading } = useExpenses();
  const {
    cashFlowForecast,
    budgetItems,
    financialKPIs,
    isLoading: analyticsLoading,
    getAnalyticsStats
  } = useAnalytics();
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { projects, isLoading: projectsLoading } = useProjects();
  const { invoices, isLoading: billingLoading } = useBilling();
  const [isExpenseFormOpen, setIsExpenseFormOpen] = React.useState(false);
  const [timeRange, setTimeRange] = React.useState<'30d' | '90d' | '6m' | '1y'>(() => {
    const urlTimeRange = searchParams.get('timeRange');
    return (urlTimeRange as '30d' | '90d' | '6m' | '1y') || '6m';
  });
  const [paletteIndex, setPaletteIndex] = React.useState<number>(() => {
    const saved = localStorage.getItem('dashboard-palette-index');
    return saved ? parseInt(saved, 10) : 0;
  });

  const isLoading = expensesLoading || analyticsLoading || employeesLoading || projectsLoading || billingLoading;

  const handleTimeRangeChange = (newTimeRange: '30d' | '90d' | '6m' | '1y') => {
    setTimeRange(newTimeRange);
    setSearchParams({ timeRange: newTimeRange });
  };

  // Sync component state with URL changes (for browser back/forward navigation)
  React.useEffect(() => {
    const urlTimeRange = searchParams.get('timeRange');
    if (urlTimeRange && urlTimeRange !== timeRange) {
      setTimeRange(urlTimeRange as '30d' | '90d' | '6m' | '1y');
    }
  }, [searchParams, timeRange]);


  // Memoize stats calculations to prevent unnecessary recalculations
  // Compute stats based on live data; no mock values
  const stats = React.useMemo(() => getDashboardStats(), [getDashboardStats]);
  const analyticsStats = React.useMemo(() => getAnalyticsStats(), [getAnalyticsStats]);

  // Prepare chart data using theme-aware colors with gradients
  const monthlyTrendData = React.useMemo(() => {
    return createChartData(
      stats.monthlyTrend?.map(t => t.month) || [],
      [
        {
          label: 'Expenses',
          data: stats.monthlyTrend?.map(t => t.expenses) || [],
          colorIndex: 3, // Error color
          fill: true,
          useGradient: true,
        },
        {
          label: 'Revenue',
          data: stats.monthlyTrend?.map(t => t.revenue) || [],
          colorIndex: 1, // Primary color
          fill: true,
          useGradient: true,
        }
      ],
      paletteIndex + getChartColorOffset('revenue-expenses')
    );
  }, [stats, paletteIndex]);

  const cashFlowData = React.useMemo(() => {
    return createChartData(
      cashFlowForecast.map(item => item.month),
      [
        {
          label: 'Projected Income',
          data: cashFlowForecast.map(item => item.projectedIncome),
          colorIndex: 1, // Primary color
          fill: true,
          useGradient: true,
        },
        {
          label: 'Projected Expenses',
          data: cashFlowForecast.map(item => item.projectedExpenses),
          colorIndex: 2, // Success color
          fill: true,
          useGradient: true,
        }
      ],
      paletteIndex + getChartColorOffset('cash-flow')
    );
  }, [cashFlowForecast, paletteIndex]);

  const budgetData = React.useMemo(() => {
    return createChartData(
      budgetItems.map(item => item.category),
      [
        {
          label: 'Budgeted',
          data: budgetItems.map(item => item.budgetedAmount),
          colorIndex: 4, // Warning color
          useGradient: true,
        },
        {
          label: 'Actual',
          data: budgetItems.map(item => item.actualAmount),
          colorIndex: 5, // Purple color
          useGradient: true,
        }
      ],
      paletteIndex + getChartColorOffset('budget')
    );
  }, [budgetItems, paletteIndex]);


  // Employee distribution by department
  const departmentData = React.useMemo(() => {
    const departmentCount = employees.reduce((acc: Record<string, number>, emp) => {
      acc[emp.department] = (acc[emp.department] || 0) + 1;
      return acc;
    }, {});

    return createPieChartData(
      Object.keys(departmentCount),
      Object.values(departmentCount),
      paletteIndex + getChartColorOffset('employees')
    );
  }, [employees, paletteIndex]);

  // Project status distribution
  const projectStatusData = React.useMemo(() => {
    const statusCount = projects.reduce((acc: Record<string, number>, proj) => {
      acc[proj.status] = (acc[proj.status] || 0) + 1;
      return acc;
    }, {});

    return createPieChartData(
      Object.keys(statusCount),
      Object.values(statusCount),
      paletteIndex + getChartColorOffset('projects')
    );
  }, [projects, paletteIndex]);

  // Invoice status over time
  const invoiceTrendData = React.useMemo(() => {
    const monthlyInvoices = invoices.reduce((acc: Record<string, { total: number; paid: number; pending: number }>, inv) => {
      const month = new Date(inv.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      if (!acc[month]) acc[month] = { total: 0, paid: 0, pending: 0 };

      acc[month].total += inv.total;
      if (inv.status === 'Paid') {
        acc[month].paid += inv.total;
      } else {
        acc[month].pending += inv.total;
      }
      return acc;
    }, {});

    return createChartData(
      Object.keys(monthlyInvoices),
      [
        {
          label: 'Paid Invoices',
          data: Object.values(monthlyInvoices).map(d => d.paid),
          colorIndex: 1, // Primary color
          useGradient: true,
        },
        {
          label: 'Pending Invoices',
          data: Object.values(monthlyInvoices).map(d => d.pending),
          colorIndex: 3, // Error color
          useGradient: true,
        }
      ],
      paletteIndex + getChartColorOffset('invoices')
    );
  }, [invoices, paletteIndex]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64" role="status" aria-live="polite">
        <div
          className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 [data-theme='RedAIssa']:border-[#E50914] "
          aria-hidden="true"
        ></div>
        <span className="sr-only">Loading dashboard data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">Comprehensive insights into your business performance</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:gap-3">
          <Select
            value={timeRange}
            onValueChange={(value: string) => handleTimeRangeChange(value as '30d' | '90d' | '6m' | '1y')}
            options={[
              { value: "30d", label: "Last 30 days" },
              { value: "90d", label: "Last 90 days" },
              { value: "6m", label: "Last 6 months" },
              { value: "1y", label: "Last year" }
            ]}
          >
            <SelectTrigger className="w-40">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="6m">Last 6 months</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={() => setIsExpenseFormOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
            aria-label="Add new expense"
          >
            Add Expense
          </Button>
          <Button
            onClick={() => navigate('expenses')}
            variant="secondary"
            aria-label="View expense approvals"
          >
            View Approvals
          </Button>
          {/* Palette switcher for interactive colors */}
          <div className="flex items-center gap-2 ml-2">
            <span className="text-sm text-gray-500">Palette:</span>
            {chartColors.palette.map((color, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setPaletteIndex(idx);
                  localStorage.setItem('dashboard-palette-index', idx.toString());
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPaletteIndex(idx);
                    localStorage.setItem('dashboard-palette-index', idx.toString());
                  }
                }}
                aria-label={`Select color palette ${idx + 1} of ${chartColors.palette.length}`}
                aria-pressed={paletteIndex === idx}
                role="button"
                tabIndex={0}
                className="focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 3,
                  border: paletteIndex === idx ? '2px solid #111' : '1px solid #ccc',
                  background: color,
                  cursor: 'pointer',
                  minWidth: 24, // Minimum touch target
                  minHeight: 24,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title={`Palette ${idx + 1} - Click or press Enter to select`}
              >
                <span className="sr-only">Color palette {idx + 1}</span>
              </button>
            ))}
          </div>
          {/* Palette switcher ends */}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <StatsCard
          title="Total Expenses"
          value={`$${stats.totalExpenses.toLocaleString()}`}
          icon={<DollarSign className="h-6 w-6" />}
          color="blue"
          trend={{ value: 12.5, isPositive: false }}
        />
        <StatsCard
          title="Monthly Expenses"
          value={`$${stats.monthlyExpenses.toLocaleString()}`}
          icon={<Receipt className="h-6 w-6" />}
          color="green"
          trend={{ value: 8.2, isPositive: true }}
        />
        <StatsCard
          title="Next Month Cash Flow"
          value={`$${analyticsStats.nextMonthCashFlow?.toLocaleString() || '0'}`}
          icon={<TrendingUp className="h-6 w-6" />}
          color="green"
          trend={{ value: 5.3, isPositive: true }}
        />
        <StatsCard
          title="Budget Variance"
          value={`$${Number(analyticsStats.budgetVariance || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
          icon={<Target className="h-6 w-6" />}
          color={Number(analyticsStats.budgetVariance || 0) >= 0 ? "red" : "green"}
          trend={{ value: Math.abs(Number(analyticsStats.budgetVariancePercent || 0)), isPositive: Number(analyticsStats.budgetVariance || 0) < 0 }}
        />
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {financialKPIs.slice(0, 3).map((kpi, index) => (
          <Card key={index}>
            <div className="flex items-center justify-between mb-4 p-6 pb-2">
              <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">{kpi.name}</h3>
              <div className={`flex items-center text-sm ${
                kpi.trend === 'up' ? 'text-green-600' :
                kpi.trend === 'down' ? 'text-red-600' : 'text-gray-600'
              }`}>
                <TrendingUp className={`h-4 w-4 mr-1 ${
                  kpi.trend === 'down' ? 'transform rotate-180' : ''
                }`} />
                {Math.abs(kpi.change)}%
              </div>
            </div>
            <div className="px-6 pb-6">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {kpi.unit === '$' && '$'}{kpi.value.toLocaleString()}{kpi.unit !== '$' && kpi.unit}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Target: {kpi.unit === '$' && '$'}{kpi.target.toLocaleString()}{kpi.unit !== '$' && kpi.unit}
                  </p>
                </div>
                <div className="w-16 h-2 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${
                      kpi.value >= kpi.target ? 'bg-green-500' : 'bg-yellow-500'
                    }`}
                    style={{ width: `${Math.min((kpi.value / kpi.target) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* Monthly Trend Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Revenue vs Expenses Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 sm:h-80 chart-container">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <LoadingSpinner size="lg" className="mx-auto mb-4" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Loading chart data...</p>
                  </div>
                </div>
              ) : (
                <Line data={monthlyTrendData as ChartData<'line'>} options={lineChartOptions} />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Cash Flow Forecast */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Cash Flow Forecast
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 sm:h-80 chart-container">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <LoadingSpinner size="lg" className="mx-auto mb-4" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Loading forecast data...</p>
                  </div>
                </div>
              ) : (
                <Line data={cashFlowData as ChartData<'line'>} options={lineChartOptions} />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Budget vs Actual */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Budget vs Actual Spending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 sm:h-80 chart-container">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <LoadingSpinner size="lg" className="mx-auto mb-4" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Loading budget data...</p>
                  </div>
                </div>
              ) : (
                <Bar data={budgetData as ChartData<'bar'>} options={barChartOptions} />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Employee Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Employees by Department
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 sm:h-80 chart-container">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <LoadingSpinner size="lg" className="mx-auto mb-4" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Loading employee data...</p>
                  </div>
                </div>
              ) : employees.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No employees data available</p>
                  </div>
                </div>
              ) : (
                <Pie data={departmentData as ChartData<'pie'>} options={pieChartOptions} />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Project Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              Project Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 sm:h-80 chart-container">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <LoadingSpinner size="lg" className="mx-auto mb-4" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Loading project data...</p>
                  </div>
                </div>
              ) : projects.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <Briefcase className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No projects data available</p>
                  </div>
                </div>
              ) : (
                <Pie data={projectStatusData as ChartData<'pie'>} options={pieChartOptions} />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Invoice Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Invoice Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 sm:h-80 chart-container">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <LoadingSpinner size="lg" className="mx-auto mb-4" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Loading invoice data...</p>
                  </div>
                </div>
              ) : invoices.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No invoice data available</p>
                  </div>
                </div>
              ) : (
                <Bar data={invoiceTrendData as ChartData<'bar'>} options={barChartOptions} />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expense Distribution - Full Width */}
      <ExpenseChart data={stats} isLoading={isLoading} />

      {/* Recent Expenses */}
      <RecentExpenses expenses={stats.recentExpenses} />

      {/* Unified Business Platform */}
      <UnifiedBusinessPlatform />

      <ExpenseForm isOpen={isExpenseFormOpen} onClose={() => setIsExpenseFormOpen(false)} />
    </div>
  );
};