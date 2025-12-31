import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import {
  Target,
  CheckCircle,
  Plus,
  Calendar,
  BarChart3,
  DollarSign,
  FileText,
  Download
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface BudgetCategory {
  id: string;
  name: string;
  budgetedAmount: number;
  actualAmount: number;
  variance: number;
  variancePercentage: number;
  subcategories?: BudgetCategory[];
}

interface BudgetPeriod {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  status: 'draft' | 'active' | 'completed' | 'archived';
  totalBudget: number;
  totalSpent: number;
  categories: BudgetCategory[];
}

interface BudgetGoal {
  id: string;
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  deadline: Date;
  category: string;
  priority: 'low' | 'medium' | 'high';
  status: 'on-track' | 'at-risk' | 'behind' | 'achieved';
}

export const BudgetPlanning: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>('current-quarter');
  const [showCreateBudget, setShowCreateBudget] = useState(false);
  const [showVarianceAnalysis, setShowVarianceAnalysis] = useState(false);

  // Mock budget periods
  const budgetPeriods: BudgetPeriod[] = useMemo(() => [
    {
      id: 'current-quarter',
      name: 'Q4 2024',
      startDate: new Date('2024-10-01'),
      endDate: new Date('2024-12-31'),
      status: 'active',
      totalBudget: 250000,
      totalSpent: 187500,
      categories: [
        {
          id: '1',
          name: 'Personnel',
          budgetedAmount: 150000,
          actualAmount: 118000,
          variance: 32000,
          variancePercentage: 21.3,
          subcategories: [
            { id: '1a', name: 'Salaries', budgetedAmount: 120000, actualAmount: 95000, variance: 25000, variancePercentage: 20.8 },
            { id: '1b', name: 'Benefits', budgetedAmount: 25000, actualAmount: 20000, variance: 5000, variancePercentage: 20.0 },
            { id: '1c', name: 'Training', budgetedAmount: 5000, actualAmount: 3000, variance: 2000, variancePercentage: 40.0 }
          ]
        },
        {
          id: '2',
          name: 'Marketing',
          budgetedAmount: 45000,
          actualAmount: 32000,
          variance: 13000,
          variancePercentage: 28.9,
          subcategories: [
            { id: '2a', name: 'Digital Ads', budgetedAmount: 20000, actualAmount: 18000, variance: 2000, variancePercentage: 10.0 },
            { id: '2b', name: 'Content Creation', budgetedAmount: 15000, actualAmount: 12000, variance: 3000, variancePercentage: 20.0 },
            { id: '2c', name: 'Events', budgetedAmount: 10000, actualAmount: 2000, variance: 8000, variancePercentage: 80.0 }
          ]
        },
        {
          id: '3',
          name: 'Operations',
          budgetedAmount: 35000,
          actualAmount: 28500,
          variance: 6500,
          variancePercentage: 18.6
        },
        {
          id: '4',
          name: 'Technology',
          budgetedAmount: 20000,
          actualAmount: 9000,
          variance: 11000,
          variancePercentage: 55.0
        }
      ]
    },
    {
      id: 'next-quarter',
      name: 'Q1 2025',
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-03-31'),
      status: 'draft',
      totalBudget: 280000,
      totalSpent: 0,
      categories: []
    }
  ], []);

  // Mock budget goals
  const budgetGoals: BudgetGoal[] = useMemo(() => [
    {
      id: '1',
      title: 'Reduce Marketing Spend',
      description: 'Decrease marketing budget by 15% while maintaining lead quality',
      targetAmount: 38250, // 15% reduction from 45K
      currentAmount: 32000,
      deadline: new Date('2024-12-31'),
      category: 'Marketing',
      priority: 'high',
      status: 'on-track'
    },
    {
      id: '2',
      title: 'Optimize Personnel Costs',
      description: 'Maintain personnel budget under 140K for Q4',
      targetAmount: 140000,
      currentAmount: 118000,
      deadline: new Date('2024-12-31'),
      category: 'Personnel',
      priority: 'high',
      status: 'on-track'
    },
    {
      id: '3',
      title: 'Technology Investment',
      description: 'Complete planned technology upgrades within budget',
      targetAmount: 20000,
      currentAmount: 9000,
      deadline: new Date('2024-12-15'),
      category: 'Technology',
      priority: 'medium',
      status: 'at-risk'
    }
  ], []);

  const currentBudget = budgetPeriods.find(p => p.id === selectedPeriod);
  const budgetUtilization = currentBudget ? (currentBudget.totalSpent / currentBudget.totalBudget) * 100 : 0;
  const daysRemaining = currentBudget ? Math.max(0, Math.ceil((currentBudget.endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))) : 0;

  const getVarianceColor = (variance: number) => {
    if (variance > 0) return 'text-green-600';
    if (variance < -5000) return 'text-red-600';
    return 'text-yellow-600';
  };

  const getStatusColor = (status: BudgetGoal['status']) => {
    switch (status) {
      case 'achieved':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'on-track':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'at-risk':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'behind':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const handleCreateBudget = () => {
    // Implementation for creating new budget
    toast('Budget Created', 'success');
    setShowCreateBudget(false);
  };

  const handleSaveBudget = (_budget: BudgetPeriod) => {
    // Implementation for saving budget changes
    toast('Budget Saved', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Target className="h-6 w-6 text-blue-500" />
            Budget Planning & Analysis
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Comprehensive budget management and variance analysis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod} options={budgetPeriods.map((period) => ({ label: period.name, value: period.id }))}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {budgetPeriods.map((period) => (
                <SelectItem key={period.id} value={period.id} >
                  {period.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="secondary" onClick={() => setShowVarianceAnalysis(true)}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Variance Analysis
          </Button>
          <Button variant="secondary" onClick={() => setShowCreateBudget(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Budget
          </Button>
        </div>
      </div>

      {/* Budget Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Budget</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ${currentBudget?.totalBudget.toLocaleString() || 0}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {currentBudget?.name}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Spent to Date</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ${currentBudget?.totalSpent.toLocaleString() || 0}
                </p>
                <div className="mt-2">
                  <Progress value={budgetUtilization} className="h-2" />
                </div>
              </div>
              <BarChart3 className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Remaining</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ${((currentBudget?.totalBudget || 0) - (currentBudget?.totalSpent || 0)).toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {daysRemaining} days left
                </p>
              </div>
              <Calendar className="h-8 w-8 text-purple-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Budget Health</p>
                <p className="text-2xl font-bold text-green-600">Good</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  On track overall
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

        <Tabs value="categories" onValueChange={(value) => setSelectedTab(value as 'categories' | 'goals' | 'forecasting' | 'reports')} className="space-y-6">
        <TabsList>
          <TabsTrigger value="categories">Budget Categories</TabsTrigger>
          <TabsTrigger value="goals">Budget Goals</TabsTrigger>
          <TabsTrigger value="forecasting">Budget Forecasting</TabsTrigger>
          <TabsTrigger value="reports">Budget Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-6">
          {/* Budget Categories Table */}
          <Card>
            <CardHeader>
              <CardTitle>Budget vs Actual by Category</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Budgeted</TableHead>
                    <TableHead className="text-right">Actual</TableHead>
                    <TableHead className="text-right">Variance</TableHead>
                    <TableHead className="text-right">% Used</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentBudget?.categories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell className="font-medium">{category.name}</TableCell>
                      <TableCell className="text-right">${category.budgetedAmount.toLocaleString()}</TableCell>
                      <TableCell className="text-right">${category.actualAmount.toLocaleString()}</TableCell>
                      <TableCell className={`text-right font-medium ${getVarianceColor(category.variance)}`}>
                        {category.variance >= 0 ? '+' : ''}${category.variance.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {((category.actualAmount / category.budgetedAmount) * 100).toFixed(1)}%
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          category.variance > 0 ? 'success' :
                          category.variance < -5000 ? 'danger' : 'warning'
                        }>
                          {category.variance > 0 ? 'Under Budget' :
                           category.variance < -5000 ? 'Over Budget' : 'On Track'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Subcategory Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Detailed Category Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {currentBudget?.categories.filter(cat => cat.subcategories?.length).map((category) => (
                  <div key={category.id}>
                    <h4 className="font-medium text-lg mb-4">{category.name} Subcategories</h4>
                    <div className="space-y-3">
                      {category.subcategories?.map((sub) => (
                        <div key={sub.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{sub.name}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Budget: ${sub.budgetedAmount.toLocaleString()} | Actual: ${sub.actualAmount.toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className={`font-medium ${getVarianceColor(sub.variance)}`}>
                              {sub.variance >= 0 ? '+' : ''}${sub.variance.toLocaleString()}
                            </p>
                            <p className="text-sm text-gray-500">
                              {sub.variancePercentage.toFixed(1)}% variance
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="goals" className="space-y-6">
          {/* Budget Goals */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {budgetGoals.map((goal) => {
              const progress = (goal.currentAmount / goal.targetAmount) * 100;
              const daysLeft = Math.max(0, Math.ceil((goal.deadline.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));

              return (
                <Card key={goal.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{goal.title}</CardTitle>
                      <Badge variant={getStatusColor(goal.status) as any}>
                        {goal.status.replace('-', ' ')}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{goal.description}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Progress</span>
                          <span>{progress.toFixed(1)}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600 dark:text-gray-400">Current</p>
                          <p className="font-medium">${goal.currentAmount.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-600 dark:text-gray-400">Target</p>
                          <p className="font-medium">${goal.targetAmount.toLocaleString()}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">
                          {daysLeft} days remaining
                        </span>
                        <Badge variant="secondary">
                          {goal.priority} priority
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Add New Goal */}
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Set New Budget Goal</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Create specific financial targets to track progress and maintain budget discipline.
                </p>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Budget Goal
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="forecasting" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Budget Forecasting</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Predict future budget requirements based on historical trends and growth projections
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Forecast Scenarios */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Conservative Growth</h4>
                    <p className="text-2xl font-bold text-blue-600">$265K</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">5% annual growth</p>
                    <div className="mt-2">
                      <Progress value={75} className="h-2" />
                    </div>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Moderate Growth</h4>
                    <p className="text-2xl font-bold text-green-600">$290K</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">12% annual growth</p>
                    <div className="mt-2">
                      <Progress value={85} className="h-2" />
                    </div>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Aggressive Growth</h4>
                    <p className="text-2xl font-bold text-purple-600">$320K</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">20% annual growth</p>
                    <div className="mt-2">
                      <Progress value={60} className="h-2" />
                    </div>
                  </div>
                </div>

                {/* Forecast Recommendations */}
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">AI Recommendations</h4>
                  <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
                    <li>• Increase marketing budget by 8% to support 15% revenue growth target</li>
                    <li>• Technology budget on track; consider accelerating cloud migration</li>
                    <li>• Personnel costs trending under budget; monitor for Q1 hiring needs</li>
                    <li>• Consider contingency budget of 5% for economic uncertainty</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Budget Performance Report</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Generated</span>
                    <span className="text-sm font-medium">Today, 9:30 AM</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Period</span>
                    <span className="text-sm font-medium">{currentBudget?.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Overall Variance</span>
                    <span className="text-sm font-medium text-green-600">+12.5%</span>
                  </div>
                  <Button className="w-full">
                    <Download className="h-4 w-4 mr-2" />
                    Download Report
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Variance Analysis Report</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Generated</span>
                    <span className="text-sm font-medium">Today, 9:30 AM</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Key Findings</span>
                    <span className="text-sm font-medium">3 categories</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Risk Level</span>
                    <Badge variant="warning">Medium</Badge>
                  </div>
                  <Button className="w-full">
                    <FileText className="h-4 w-4 mr-2" />
                    View Analysis
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create Budget Dialog */}
      <Dialog open={showCreateBudget} onOpenChange={setShowCreateBudget}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Budget</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Budget Name</label>
              <Input placeholder="e.g., Q1 2025 Budget" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Period</label>
              <Select options={[{ label: 'Quarterly', value: 'quarterly' }, { label: 'Annual', value: 'annual' }, { label: 'Monthly', value: 'monthly' }]} defaultValue="quarterly">
                <SelectTrigger>
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                <SelectItem value="quarterly" >Quarterly</SelectItem>
                  <SelectItem value="annual" >Annual</SelectItem>
                  <SelectItem value="monthly" >Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Total Budget Amount</label>
              <Input type="number" placeholder="Enter amount" />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="secondary" onClick={() => setShowCreateBudget(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateBudget}>
                Create Budget
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Variance Analysis Dialog */}
      <Dialog open={showVarianceAnalysis} onOpenChange={setShowVarianceAnalysis}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Variance Analysis - {currentBudget?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-3">Favorable Variances</h4>
                <div className="space-y-2">
                  <div className="flex justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded">
                    <span className="text-sm">Personnel Costs</span>
                    <span className="text-sm font-medium text-green-600">+$32K (21% under budget)</span>
                  </div>
                  <div className="flex justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded">
                    <span className="text-sm">Marketing Spend</span>
                    <span className="text-sm font-medium text-green-600">+$13K (29% under budget)</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3">Unfavorable Variances</h4>
                <div className="space-y-2">
                  <div className="flex justify-between p-2 bg-red-50 dark:bg-red-900/20 rounded">
                    <span className="text-sm">Technology Budget</span>
                    <span className="text-sm font-medium text-red-600">-$11K (55% remaining)</span>
                  </div>
                  <div className="flex justify-between p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                    <span className="text-sm">Event Marketing</span>
                    <span className="text-sm font-medium text-yellow-600">-$8K (80% remaining)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Analysis Summary</h4>
              <p className="text-sm text-blue-800 dark:text-blue-200">
                Overall budget performance is strong with significant savings in personnel and marketing.
                However, technology investments are lagging behind schedule. Consider reallocating
                savings to accelerate technology initiatives or adjust project timelines.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
