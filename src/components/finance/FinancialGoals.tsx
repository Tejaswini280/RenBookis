import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import {
  Target,
  TrendingUp,
  Calendar,
  Plus,
  Edit,
  CheckCircle,
  AlertTriangle,
  DollarSign,
  BarChart3
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface FinancialGoal {
  id: string;
  title: string;
  description: string;
  category: 'revenue' | 'profit' | 'savings' | 'investment' | 'debt_reduction' | 'expense_control';
  targetAmount: number;
  currentAmount: number;
  targetDate: Date;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'achieved' | 'overdue' | 'cancelled';
  milestones: GoalMilestone[];
  createdAt: Date;
  updatedAt: Date;
}

interface GoalMilestone {
  id: string;
  description: string;
  targetAmount: number;
  achievedDate?: Date;
  isAchieved: boolean;
}

export const FinancialGoals: React.FC = () => {
  const [showCreateGoal, setShowCreateGoal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<FinancialGoal | null>(null);

  // Mock financial goals
  const financialGoals: FinancialGoal[] = useMemo(() => [
    {
      id: '1',
      title: 'Q4 Revenue Target',
      description: 'Achieve $500K in quarterly revenue',
      category: 'revenue',
      targetAmount: 500000,
      currentAmount: 387500,
      targetDate: new Date('2024-12-31'),
      priority: 'high',
      status: 'active',
      milestones: [
        { id: '1a', description: 'October target: $150K', targetAmount: 150000, isAchieved: true, achievedDate: new Date('2024-10-31') },
        { id: '1b', description: 'November target: $175K', targetAmount: 175000, isAchieved: true, achievedDate: new Date('2024-11-30') },
        { id: '1c', description: 'December target: $175K', targetAmount: 175000, isAchieved: false }
      ],
      createdAt: new Date('2024-09-01'),
      updatedAt: new Date('2024-11-15')
    },
    {
      id: '2',
      title: 'Emergency Fund',
      description: 'Build 6-month emergency fund',
      category: 'savings',
      targetAmount: 150000,
      currentAmount: 45000,
      targetDate: new Date('2025-06-30'),
      priority: 'medium',
      status: 'active',
      milestones: [
        { id: '2a', description: '3-month fund: $75K', targetAmount: 75000, isAchieved: false }
      ],
      createdAt: new Date('2024-06-01'),
      updatedAt: new Date('2024-11-01')
    },
    {
      id: '3',
      title: 'Debt Reduction',
      description: 'Pay off high-interest business loans',
      category: 'debt_reduction',
      targetAmount: 25000,
      currentAmount: 25000,
      targetDate: new Date('2024-08-31'),
      priority: 'high',
      status: 'achieved',
      milestones: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-08-15')
    },
    {
      id: '4',
      title: 'Profit Margin Goal',
      description: 'Achieve 25% profit margin',
      category: 'profit',
      targetAmount: 25, // percentage
      currentAmount: 18.5,
      targetDate: new Date('2025-12-31'),
      priority: 'critical',
      status: 'active',
      milestones: [
        { id: '4a', description: '20% margin milestone', targetAmount: 20, isAchieved: false }
      ],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-11-01')
    }
  ], []);

  const getPriorityColor = (priority: FinancialGoal['priority']) => {
    switch (priority) {
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'high':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-green-600 bg-green-50 border-green-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusColor = (status: FinancialGoal['status']) => {
    switch (status) {
      case 'achieved':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'active':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'overdue':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'cancelled':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getCategoryIcon = (category: FinancialGoal['category']) => {
    switch (category) {
      case 'revenue':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'profit':
        return <BarChart3 className="h-4 w-4 text-blue-500" />;
      case 'savings':
        return <DollarSign className="h-4 w-4 text-purple-500" />;
      case 'investment':
        return <Target className="h-4 w-4 text-orange-500" />;
      case 'debt_reduction':
        return <CheckCircle className="h-4 w-4 text-red-500" />;
      case 'expense_control':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return <Target className="h-4 w-4 text-gray-500" />;
    }
  };

  const handleCreateGoal = () => {
    toast('Financial goal created successfully', 'success');
    setShowCreateGoal(false);
  };

  const handleUpdateProgress = (goalId: string, newAmount: number) => {
    toast('Goal progress updated', 'success');
  };

  const goalsSummary = useMemo(() => {
    const active = financialGoals.filter(g => g.status === 'active').length;
    const achieved = financialGoals.filter(g => g.status === 'achieved').length;
    const overdue = financialGoals.filter(g => g.status === 'overdue' || (g.status === 'active' && g.targetDate < new Date())).length;
    const totalProgress = financialGoals.reduce((sum, goal) => {
      const progress = (goal.currentAmount / goal.targetAmount) * 100;
      return sum + Math.min(progress, 100);
    }, 0) / financialGoals.length;

    return {
      active,
      achieved,
      overdue,
      averageProgress: Math.round(totalProgress)
    };
  }, [financialGoals]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Target className="h-6 w-6 text-blue-500" />
            Financial Goals
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Set and track financial objectives and milestones
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowCreateGoal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Goal
          </Button>
        </div>
      </div>

      {/* Goals Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Goals</p>
                <p className="text-2xl font-bold text-blue-600">
                  {goalsSummary.active}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  In progress
                </p>
              </div>
              <Target className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Achieved</p>
                <p className="text-2xl font-bold text-green-600">
                  {goalsSummary.achieved}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Goals completed
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Progress</p>
                <p className="text-2xl font-bold text-purple-600">
                  {goalsSummary.averageProgress}%
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Across all goals
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-purple-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Overdue</p>
                <p className="text-2xl font-bold text-red-600">
                  {goalsSummary.overdue}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Need attention
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Goals List */}
      <div className="space-y-4">
        {financialGoals.map((goal) => {
          const progress = (goal.currentAmount / goal.targetAmount) * 100;
          const daysLeft = Math.max(0, Math.ceil((goal.targetDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));
          const isOverdue = goal.status === 'active' && goal.targetDate < new Date();

          return (
            <Card key={goal.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {getCategoryIcon(goal.category)}
                    <div>
                      <h3 className="font-medium text-lg">{goal.title}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{goal.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getPriorityColor(goal.priority)}>
                      {goal.priority}
                    </Badge>
                    <Badge className={getStatusColor(goal.status)}>
                      {isOverdue ? 'overdue' : goal.status}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Progress</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-lg font-bold">
                        {goal.category === 'profit' ? `${goal.currentAmount}%` : `$${goal.currentAmount.toLocaleString()}`}
                      </span>
                      <span className="text-sm text-gray-500">of</span>
                      <span className="text-lg font-bold">
                        {goal.category === 'profit' ? `${goal.targetAmount}%` : `$${goal.targetAmount.toLocaleString()}`}
                      </span>
                    </div>
                    <Progress value={Math.min(progress, 100)} className="mt-2 h-2" />
                  </div>

                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Time Remaining</p>
                    <p className="text-lg font-bold mt-1">
                      {isOverdue ? 'Overdue' : daysLeft === 0 ? 'Due today' : `${daysLeft} days`}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Target: {goal.targetDate.toLocaleDateString()}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Milestones</p>
                    <p className="text-lg font-bold mt-1">
                      {goal.milestones.filter(m => m.isAchieved).length}/{goal.milestones.length}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Completed milestones
                    </p>
                  </div>
                </div>

                {goal.milestones.length > 0 && (
                  <div className="border-t pt-4">
                    <h4 className="font-medium mb-3">Milestones</h4>
                    <div className="space-y-2">
                      {goal.milestones.map((milestone) => (
                        <div key={milestone.id} className="flex items-center justify-between text-sm">
                          <span className={milestone.isAchieved ? 'line-through text-gray-500' : ''}>
                            {milestone.description}
                          </span>
                          {milestone.isAchieved && (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedGoal(goal)}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Update Progress
                    </Button>
                  </div>
                  <div className="text-sm text-gray-500">
                    Created {goal.createdAt.toLocaleDateString()}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Create Goal Dialog */}
      <Dialog open={showCreateGoal} onOpenChange={setShowCreateGoal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Financial Goal</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Goal Title</label>
              <Input placeholder="e.g., Achieve 25% profit margin" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Category</label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="revenue">Revenue</SelectItem>
                    <SelectItem value="profit">Profit</SelectItem>
                    <SelectItem value="savings">Savings</SelectItem>
                    <SelectItem value="investment">Investment</SelectItem>
                    <SelectItem value="debt_reduction">Debt Reduction</SelectItem>
                    <SelectItem value="expense_control">Expense Control</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Priority</label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Target Amount</label>
                <Input type="number" placeholder="Enter amount" />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Target Date</label>
                <Input type="date" />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Description</label>
              <Input placeholder="Describe your financial goal" />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowCreateGoal(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateGoal}>
                Create Goal
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Progress Dialog */}
      <Dialog open={!!selectedGoal} onOpenChange={() => setSelectedGoal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Goal Progress</DialogTitle>
          </DialogHeader>
          {selectedGoal && (
            <div className="space-y-4">
              <div>
                <h3 className="font-medium">{selectedGoal.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Current: {selectedGoal.category === 'profit' ? `${selectedGoal.currentAmount}%` : `$${selectedGoal.currentAmount.toLocaleString()}`} |
                  Target: {selectedGoal.category === 'profit' ? `${selectedGoal.targetAmount}%` : `$${selectedGoal.targetAmount.toLocaleString()}`}
                </p>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">New Current Amount</label>
                <Input
                  type="number"
                  placeholder="Enter current amount"
                  defaultValue={selectedGoal.currentAmount}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setSelectedGoal(null)}>
                  Cancel
                </Button>
                <Button onClick={() => {
                  handleUpdateProgress(selectedGoal.id, 0);
                  setSelectedGoal(null);
                }}>
                  Update Progress
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
