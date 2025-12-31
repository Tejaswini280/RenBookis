import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign,
  Receipt,
  CreditCard,
  Building2,
  FileText,
  BarChart3,
  TrendingUp,
  Plus,
  ArrowRight,
  PieChart,
  Wallet
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useExpenses } from '../hooks/useExpenses';
import { useBilling } from '../hooks/useBilling';
import { useVendors } from '../hooks/useVendors';
import { useRealtime } from '../hooks/useRealtime';
import { subscribeExpenses, subscribeBilling } from '../lib/realtime';
import { ExpenseAnalytics } from '../components/analytics/ExpenseAnalytics';
import { PredictiveAnalytics } from '../components/analytics/PredictiveAnalytics';
import { CashFlowForecasting } from '../components/finance/CashFlowForecasting';
import { MultiCurrencySupport } from '../components/finance/MultiCurrencySupport';
import { BudgetPlanning } from '../components/finance/BudgetPlanning';
import { TaxAutomation } from '../components/finance/TaxAutomation';
import { FinancialGoals } from '../components/finance/FinancialGoals';
import { MobileDashboard } from '../components/dashboard/MobileDashboard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';

export const Finance: React.FC = () => {
  const navigate = useNavigate();
  const { expenses } = useExpenses();
  const { invoices, clients: _clients } = useBilling();
  const { vendors } = useVendors();
  const { subscribe } = useRealtime();
  const [activeTab, setActiveTab] = React.useState('overview');
  const [showAllRecent, setShowAllRecent] = React.useState(false);
  const [lastUpdate, setLastUpdate] = React.useState<Date>(new Date());
  const [isMobile, setIsMobile] = React.useState(false);
  const [updateQueue, setUpdateQueue] = React.useState<Set<string>>(new Set());
  const lastRenderTime = React.useRef<number>(Date.now());

  // Mobile detection
  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Performance optimization: Debounced real-time updates
  const debouncedUpdate = React.useCallback(() => {
    const now = Date.now();
    const timeSinceLastRender = now - lastRenderTime.current;

    // Only update if at least 500ms have passed since last render
    if (timeSinceLastRender > 500) {
      setLastUpdate(new Date());
      lastRenderTime.current = now;
    }
  }, []);

  // Batch update mechanism to reduce re-renders
  const batchUpdate = React.useCallback((updateType: string) => {
    setUpdateQueue(prev => new Set(prev).add(updateType));

    // Debounce the actual update
    setTimeout(() => {
      setUpdateQueue(prev => {
        if (prev.size > 0) {
          debouncedUpdate();
          return new Set();
        }
        return prev;
      });
    }, 100);
  }, [debouncedUpdate]);

  // Real-time subscriptions with performance optimization
  React.useEffect(() => {
    const unsubscribeExpenses = subscribeExpenses(
      (expense) => {
        console.log('📊 Real-time: Expense created', expense);
        batchUpdate('expense');
      },
      (expense) => {
        console.log('📊 Real-time: Expense updated', expense);
        batchUpdate('expense');
      },
      (expense) => {
        console.log('📊 Real-time: Expense deleted', expense);
        batchUpdate('expense');
      }
    );

    const unsubscribeInvoices = subscribeBilling(
      (invoice) => {
        console.log('📊 Real-time: Invoice created', invoice);
        batchUpdate('invoice');
      },
      (invoice) => {
        console.log('📊 Real-time: Invoice updated', invoice);
        batchUpdate('invoice');
      },
      (bill) => {
        console.log('📊 Real-time: Bill updated', bill);
        batchUpdate('bill');
      }
    );

    return () => {
      unsubscribeExpenses();
      unsubscribeInvoices();
    };
  }, [batchUpdate]); // Remove subscribe dependency to prevent constant re-connections

  // Keyboard shortcuts implementation
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'e':
            e.preventDefault();
            navigate('/app/expenses');
            break;
          case 'i':
            e.preventDefault();
            navigate('/app/billing');
            break;
          case 'r':
            e.preventDefault();
            navigate('/app/reports');
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  // Performance optimized stats calculation using useMemo
  const financeStats = React.useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

    // Optimize filtering with early returns
    const monthlyExpenses = expenses.reduce((count, exp) => {
      return exp.date.startsWith(currentMonth) ? count + 1 : count;
    }, 0);

    const pendingInvoices = invoices.reduce((count, inv) => {
      return inv.status === 'Draft' ? count + 1 : count;
    }, 0);

    const totalRevenue = invoices.reduce((sum, inv) => {
      return inv.status === 'Paid' ? sum + (inv.total || 0) : sum;
    }, 0);

    const activeVendors = vendors.reduce((count, vendor) => {
      return vendor.status === 'Active' ? count + 1 : count;
    }, 0);

    return {
      monthlyExpenses,
      pendingInvoices,
      totalRevenue,
      activeVendors,
    };
  }, [expenses, invoices, vendors]); // Only recalculate when dependencies change

  const quickActions = [
    {
      title: 'Add Expense',
      description: 'Record a new business expense',
      icon: Plus,
      action: () => navigate('/app/expenses'),
      color: 'bg-blue-500 hover:bg-blue-600',
      shortcut: 'Ctrl+E'
    },
    {
      title: 'Create Invoice',
      description: 'Generate a new invoice',
      icon: FileText,
      action: () => navigate('/app/billing'),
      color: 'bg-green-500 hover:bg-green-600',
      shortcut: 'Ctrl+I'
    },
    {
      title: 'View Reports',
      description: 'Financial reports and analytics',
      icon: BarChart3,
      action: () => navigate('/app/reports'),
      color: 'bg-purple-500 hover:bg-purple-600',
      shortcut: 'Ctrl+R'
    }
  ];

  const financeModules = [
    {
      name: 'Expenses',
      description: 'Track and manage business expenses',
      icon: Receipt,
      href: '/app/expenses',
      status: 'Active',
      stats: `${financeStats.monthlyExpenses?.toLocaleString() || 0} this month`,
      color: 'text-blue-600'
    },
    {
      name: 'Billing',
      description: 'Invoices, clients, and payments',
      icon: CreditCard,
      href: '/app/billing',
      status: 'Active',
      stats: `${invoices.length} invoices`,
      color: 'text-green-600'
    },
    {
      name: 'Vendors',
      description: 'Supplier management and bills',
      icon: Building2,
      href: '/app/vendors',
      status: 'Active',
      stats: `${financeStats.activeVendors} active`,
      color: 'text-orange-600'
    },
    {
      name: 'Bank Reconciliation',
      description: 'Connect accounts and reconcile transactions',
      icon: Wallet,
      href: '/app/bank',
      status: 'Beta',
      stats: 'Bank feeds',
      color: 'text-indigo-600'
    },
    {
      name: 'Financial Reports',
      description: 'Comprehensive financial reporting',
      icon: BarChart3,
      href: '/app/reports',
      status: 'Active',
      stats: 'Multiple formats',
      color: 'text-purple-600'
    }
  ];

  // Mobile dashboard handlers
  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'expense':
        navigate('/app/expenses');
        break;
      case 'invoice':
        navigate('/app/billing');
        break;
      case 'reports':
        navigate('/app/reports');
        break;
    }
  };

  const handleModuleClick = (module: string) => {
    switch (module) {
      case 'expenses':
        navigate('/app/expenses');
        break;
      case 'billing':
        navigate('/app/billing');
        break;
      case 'vendors':
        navigate('/app/vendors');
        break;
      case 'bank reconciliation':
        navigate('/app/bank');
        break;
      case 'financial reports':
        navigate('/app/reports');
        break;
    }
  };

  // Show mobile dashboard on small screens
  if (isMobile) {
    return (
      <MobileDashboard
        monthlyExpenses={financeStats.monthlyExpenses}
        pendingInvoices={financeStats.pendingInvoices}
        totalRevenue={financeStats.totalRevenue}
        activeVendors={financeStats.activeVendors}
        expenses={expenses}
        onQuickAction={handleQuickAction}
        onModuleClick={handleModuleClick}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Finance Hub</h1>
            {/* Real-time indicator */}
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-green-600 dark:text-green-400 font-medium">LIVE</span>
            </div>
          </div>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
            Unified financial operations and business intelligence
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" >
            <DollarSign className="h-4 w-4 mr-1" />
            ${financeStats.monthlyExpenses.toLocaleString()} Expenses
          </Badge>
          <Badge variant="warning" >
            <FileText className="h-4 w-4 mr-1" />
            {financeStats.pendingInvoices} Pending
          </Badge>
          <Badge variant="success" >
            <TrendingUp className="h-4 w-4 mr-1" />
            ${financeStats.totalRevenue.toLocaleString()} Revenue
          </Badge>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {quickActions.map((action, index) => (
          <div key={index} className="cursor-pointer hover:shadow-md transition-all duration-200 hover:border-blue-300" onClick={() => action.action()}>
            <Card>
              <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-lg ${action.color} text-white`}>
                    <action.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100">{action.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{action.description}</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-gray-400" />
              </div>
            </CardContent>
          </Card>
          </div>
        ))}
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <DollarSign className="h-4 w-4 mr-2" />
              Monthly Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {financeStats.monthlyExpenses?.toLocaleString() || '0'}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Current month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <CreditCard className="h-4 w-4 mr-2" />
              Pending Invoices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {financeStats.pendingInvoices}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Awaiting payment
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <TrendingUp className="h-4 w-4 mr-2" />
              Revenue This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              ${financeStats.totalRevenue.toLocaleString()}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Paid invoices
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <Building2 className="h-4 w-4 mr-2" />
              Active Vendors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {financeStats.activeVendors}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Supplier relationships
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Finance Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {financeModules.map((module, index) => (
          <div key={index} className="cursor-pointer hover:shadow-md transition-all duration-200 hover:border-blue-300" onClick={() => navigate(module.href)}>
            <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-lg bg-gray-100 dark:bg-gray-800`}>
                  <module.icon className={`h-6 w-6 ${module.color}`} />
                </div>
                <Badge
                  variant={module.status === 'Active' ? 'success' : module.status === 'Beta' ? 'warning' : 'secondary'}
                >
                  {module.status}
                </Badge>
              </div>
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {module.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                {module.description}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {module.stats}
                </span>
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
            </CardContent>
          </Card>
          </div>
        ))}
      </div>

      {/* Main Content Tabs */}
      <Tabs value="overview" onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-9">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">Expense Analytics</TabsTrigger>
          <TabsTrigger value="budget">Budget Planning</TabsTrigger>
          <TabsTrigger value="cashflow">Cash Flow</TabsTrigger>
          <TabsTrigger value="currency">Multi-Currency</TabsTrigger>
          <TabsTrigger value="tax">Tax Automation</TabsTrigger>
          <TabsTrigger value="goals">Financial Goals</TabsTrigger>
          <TabsTrigger value="predictive">AI Predictions</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Financial Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
                  <DollarSign className="h-4 w-4 mr-2" />
                  Monthly Expenses
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {financeStats.monthlyExpenses?.toLocaleString() || '0'}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Current month
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
                  <CreditCard className="h-4 w-4 mr-2" />
                  Pending Invoices
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {financeStats.pendingInvoices}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Awaiting payment
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Revenue This Month
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ${financeStats.totalRevenue.toLocaleString()}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Paid invoices
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
                  <Building2 className="h-4 w-4 mr-2" />
                  Active Vendors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {financeStats.activeVendors}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Supplier relationships
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickActions.map((action, index) => (
              <div key={index} className="cursor-pointer hover:shadow-md transition-all duration-200 hover:border-blue-300" onClick={() => action.action()}>
                <Card>
                  <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`p-3 rounded-lg ${action.color} text-white`}>
                        <action.icon className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100">{action.title}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{action.description}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 text-gray-400" />
                  </div>
                </CardContent>
              </Card>
              </div>
            ))}
          </div>

          {/* Finance Modules Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {financeModules.map((module, index) => (
              <div key={index} className="cursor-pointer hover:shadow-md transition-all duration-200 hover:border-blue-300" onClick={() => navigate(module.href)}>
                <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-lg bg-gray-100 dark:bg-gray-800`}>
                      <module.icon className={`h-6 w-6 ${module.color}`} />
                    </div>
                    <Badge
                      variant={module.status === 'Active' ? 'success' : module.status === 'Beta' ? 'warning' : 'secondary'}
                    >

                      {module.status}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {module.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    {module.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {module.stats}
                    </span>
                    <ArrowRight className="h-4 w-4 text-gray-400" />
                  </div>
                </CardContent>
              </Card>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <ExpenseAnalytics expenses={expenses} />
        </TabsContent>

        <TabsContent value="budget" className="space-y-6">
          <BudgetPlanning />
        </TabsContent>

        <TabsContent value="cashflow" className="space-y-6">
          <CashFlowForecasting />
        </TabsContent>

        <TabsContent value="currency" className="space-y-6">
          <MultiCurrencySupport />
        </TabsContent>

        <TabsContent value="tax" className="space-y-6">
          <TaxAutomation />
        </TabsContent>

        <TabsContent value="goals" className="space-y-6">
          <FinancialGoals />
        </TabsContent>

        <TabsContent value="predictive" className="space-y-6">
          <PredictiveAnalytics
            expenses={expenses}
            invoices={invoices}
          />
        </TabsContent>

        <TabsContent value="activity" className="space-y-6">
          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5" />
                Recent Financial Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(showAllRecent ? expenses : expenses.slice(0, 5)).map((expense, index) => (
                  <div key={expense.id || index} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                        <Receipt className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {expense.description || 'Unknown expense'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {expense.merchant || 'Unknown vendor'} • {expense.category}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        ${expense.amount?.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(expense.date || '').toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}

                {/* View More Button */}
                {expenses.length > 5 && !showAllRecent && (
                  <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                    <button
                      onClick={() => setShowAllRecent(true)}
                      className="w-full text-center text-sm text-blue-600 hover:text-blue-800 font-medium py-2"
                    >
                      View {expenses.length - 5} more expenses
                    </button>
                  </div>
                )}

                {/* No expenses message */}
                {expenses.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Receipt className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No recent expenses</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
