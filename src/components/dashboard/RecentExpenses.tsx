import React from 'react';
import { format } from 'date-fns';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { Expense } from '../../types';

interface RecentExpensesProps {
  expenses: Expense[];
}

const StatusBadge: React.FC<{ status: Expense['status'] }> = ({ status }) => {
  const variants = {
    Draft: 'secondary',
    Pending: 'warning',
    Approved: 'success',
    Rejected: 'danger',
  } as const;

  return <Badge variant={variants[status]}>{status}</Badge>;
};

export const RecentExpenses: React.FC<RecentExpensesProps> = ({ expenses }) => {
  return (
    <Card>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Expenses</h3>
        <a href="expenses" className="text-blue-600 hover:text-blue-700 text-sm font-medium dark:text-blue-400 dark:hover:text-blue-300">
          View all
        </a>
      </div>

      <div className="space-y-4">
        {expenses.map((expense) => (
          <div
            key={expense.id}
            className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {expense.description}
                </h4>
                <StatusBadge status={expense.status} />
              </div>
              <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
                <span>{expense.category}</span>
                <span>•</span>
                <span>{expense.employeeName}</span>
                <span>•</span>
                <span>{format(new Date(expense.date), 'MMM d, yyyy')}</span>
              </div>
            </div>
            <div className="ml-4 text-right">
              <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                ${Number(expense.amount).toFixed(2)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};