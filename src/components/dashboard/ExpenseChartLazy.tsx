import React from 'react';
import { Card } from '../ui/Card';
import { LoadingSpinner } from '../ui/LoadingStates';
import type { DashboardStats } from '../../types';
import { Bar } from 'react-chartjs-2';
import { BarChart3 } from 'lucide-react';
import { createBarChartData, barChartOptions, getChartColorOffset } from '../../lib/chart-theme';
import 'chart.js/auto';
import { ChartData } from 'chart.js';

interface ExpenseChartProps {
  data: DashboardStats;
  isLoading?: boolean;
}

const ExpenseChartContent: React.FC<ExpenseChartProps> = ({ data, isLoading = false }) => {
  const categories = data.expensesByCategory?.map(c => c.category) ?? [];
  const amounts = data.expensesByCategory?.map(c => c.amount) ?? [];

  // Show loading state first
  if (isLoading) {
    return (
      <Card>
        <div className="p-4 h-80 flex items-center justify-center">
          <div className="text-center">
            <LoadingSpinner size="lg" className="mx-auto mb-4" />
            <p className="text-sm text-gray-500 dark:text-gray-400">Loading expense data...</p>
          </div>
        </div>
      </Card>
    );
  }

  // If no data, show a helpful empty state
  if (categories.length === 0) {
    return (
      <Card>
        <div className="p-4 h-80 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              No expense data yet
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Start adding expenses to see your expense distribution chart
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Total Expenses: ${data.totalExpenses?.toLocaleString() || '0'}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const chartData = createBarChartData(
    categories,
    amounts,
    getChartColorOffset('expenses')
  );

  const options = {
    ...barChartOptions,
    plugins: {
      ...barChartOptions.plugins,
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: 'Expense Distribution',
        font: {
          size: 16,
          weight: 600,
          family: 'Inter, sans-serif',
        },
        color: 'rgb(55, 65, 81)',
        padding: {
          bottom: 20,
        }
      },
    },
    scales: {
      ...barChartOptions.scales,
      y: {
        ...barChartOptions.scales?.y,
        beginAtZero: true,
        ticks: {
          ...barChartOptions.scales?.y?.ticks,
          callback: (value: any) => `$${value.toLocaleString()}`,
        },
      },
    },
  };

  return (
    <Card>
      <div className="p-4 h-80 chart-container">
        <Bar data={chartData as ChartData<'bar'>} options={options} />
      </div>
    </Card>
  );
};

export default ExpenseChartContent;