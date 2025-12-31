import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import {
  DollarSign,
  Receipt,
  CreditCard,
  Building2,
  TrendingUp,
  Plus,
  ArrowRight,
  PieChart,
  BarChart3,
  Zap,
  Menu,
  X
} from 'lucide-react';
import { Expense } from '../../types';

interface MobileDashboardProps {
  monthlyExpenses: number;
  pendingInvoices: number;
  totalRevenue: number;
  activeVendors: number;
  expenses: Expense[];
  onQuickAction: (action: string) => void;
  onModuleClick: (module: string) => void;
}

export const MobileDashboard: React.FC<MobileDashboardProps> = ({
  monthlyExpenses,
  pendingInvoices,
  totalRevenue,
  activeVendors,
  expenses,
  onQuickAction,
  onModuleClick
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const formatCurrency = (amount: number) => `$${amount.toLocaleString()}`;

  const quickActions = [
    {
      title: 'Add Expense',
      action: 'expense',
      icon: Plus,
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    {
      title: 'Create Invoice',
      action: 'invoice',
      icon: CreditCard,
      color: 'bg-green-500 hover:bg-green-600'
    },
    {
      title: 'View Reports',
      action: 'reports',
      icon: BarChart3,
      color: 'bg-purple-500 hover:bg-purple-600'
    }
  ];

  const modules = [
    {
      name: 'Expenses',
      icon: Receipt,
      color: 'text-blue-600',
      stats: `${monthlyExpenses} this month`
    },
    {
      name: 'Billing',
      icon: CreditCard,
      color: 'text-green-600',
      stats: `${pendingInvoices} pending`
    },
    {
      name: 'Vendors',
      icon: Building2,
      color: 'text-orange-600',
      stats: `${activeVendors} active`
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Mobile Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Finance Hub
            </h1>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>

          {/* Mobile Stats Bar */}
          <div className="mt-3 flex gap-2 overflow-x-auto">
            <Badge variant="secondary" className="flex-shrink-0">
              <DollarSign className="h-3 w-3 mr-1" />
              {monthlyExpenses} expenses
            </Badge>
            <Badge variant="warning" className="flex-shrink-0">
              <CreditCard className="h-3 w-3 mr-1" />
              {pendingInvoices} pending
            </Badge>
            <Badge variant="success" className="flex-shrink-0">
              <TrendingUp className="h-3 w-3 mr-1" />
              {formatCurrency(totalRevenue)}
            </Badge>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {isMenuOpen && (
          <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-lg z-50">
            <div className="p-4 space-y-2">
              <Button
                variant="ghost"
                className="w-full justify-start"
                onClick={() => {
                  onQuickAction('expense');
                  setIsMenuOpen(false);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Expense
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start"
                onClick={() => {
                  onQuickAction('invoice');
                  setIsMenuOpen(false);
                }}
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Create Invoice
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start"
                onClick={() => {
                  onQuickAction('reports');
                  setIsMenuOpen(false);
                }}
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                View Reports
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Content */}
      <div className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
            <TabsTrigger value="analytics" className="text-xs">Analytics</TabsTrigger>
            <TabsTrigger value="activity" className="text-xs">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {/* Mobile KPI Cards */}
            <div className="grid grid-cols-2 gap-3">
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate">
                      Monthly Expenses
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {monthlyExpenses}
                    </p>
                  </div>
                  <DollarSign className="h-6 w-6 text-blue-500 flex-shrink-0" />
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate">
                      Pending Invoices
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {pendingInvoices}
                    </p>
                  </div>
                  <CreditCard className="h-6 w-6 text-yellow-500 flex-shrink-0" />
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate">
                      Revenue
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {formatCurrency(totalRevenue)}
                    </p>
                  </div>
                  <TrendingUp className="h-6 w-6 text-green-500 flex-shrink-0" />
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate">
                      Active Vendors
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {activeVendors}
                    </p>
                  </div>
                  <Building2 className="h-6 w-6 text-orange-500 flex-shrink-0" />
                </div>
              </Card>
            </div>

            {/* Mobile Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {quickActions.map((action, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="w-full justify-between h-12"
                    onClick={() => onQuickAction(action.action)}
                  >
                    <div className="flex items-center">
                      <div className={`p-1.5 rounded mr-3 ${action.color} text-white`}>
                        <action.icon className="h-4 w-4" />
                      </div>
                      <span className="font-medium">{action.title}</span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-gray-400" />
                  </Button>
                ))}
              </CardContent>
            </Card>

            {/* Mobile Modules */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Modules</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {modules.map((module, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => onModuleClick(module.name.toLowerCase())}
                  >
                    <div className="flex items-center">
                      <div className="p-2 bg-white dark:bg-gray-700 rounded-lg mr-3">
                        <module.icon className={`h-5 w-5 ${module.color}`} />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-gray-100">
                          {module.name}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {module.stats}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-gray-400" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  AI Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="flex items-start gap-2">
                    <Zap className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        Expense Trend Alert
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        Office supplies spending increased 15% this month
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <div className="flex items-start gap-2">
                    <TrendingUp className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        Cost Saving Success
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        Travel expenses reduced by 22% this quarter
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <PieChart className="h-4 w-4" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {expenses.slice(0, 5).map((expense, index) => (
                    <div key={expense.id || index} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                      <div className="flex items-center space-x-3 min-w-0 flex-1">
                        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                          <Receipt className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                            {expense.description || 'Unknown expense'}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {expense.merchant || 'Unknown vendor'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          ${expense.amount?.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}

                  {expenses.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Receipt className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                      <p className="text-sm">No recent expenses</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};
