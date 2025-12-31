import React, { Suspense } from 'react';
import { Card } from '../ui/Card';
import { LoadingSpinner } from '../ui/LoadingStates';
import type { DashboardStats } from '../../types';

// Lazy load the actual chart component
const ExpenseChartLazy = React.lazy(() => import('./ExpenseChartLazy') as any);

interface ExpenseChartProps {
  data: DashboardStats;
  isLoading?: boolean;
}

// Loading fallback component
const ChartLoadingFallback: React.FC = () => (
  <Card>
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <LoadingSpinner size="lg" className="mx-auto mb-4" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Loading chart...</p>
      </div>
    </div>
  </Card>
);

export const ExpenseChart: React.FC<ExpenseChartProps> = (props) => {
  return (
    <Suspense fallback={<ChartLoadingFallback />}>
      <ExpenseChartLazy {...props} />
    </Suspense>
  );
};
