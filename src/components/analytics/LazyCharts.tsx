import React, { Suspense } from 'react';
import { LoadingSpinner } from '../ui/LoadingStates';

// Lazy load chart components
const LineChart = React.lazy(() =>
  import('react-chartjs-2').then(module => ({ default: module.Line }))
);

const BarChart = React.lazy(() =>
  import('react-chartjs-2').then(module => ({ default: module.Bar }))
);

// Lazy load Chart.js components
const ChartJS = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.Chart }))
);

const CategoryScale = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.CategoryScale }))
);

const LinearScale = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.LinearScale }))
);

const PointElement = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.PointElement }))
);

const LineElement = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.LineElement }))
);

const BarElement = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.BarElement }))
);

const Title = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.Title }))
);

const Tooltip = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.Tooltip }))
);

const Legend = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.Legend }))
);

const ArcElement = React.lazy(() =>
  import('chart.js').then(module => ({ default: module.ArcElement }))
);

// Loading component
const ChartLoadingFallback: React.FC = () => (
  <div className="flex items-center justify-center h-64">
    <div className="text-center">
      <LoadingSpinner size="lg" className="mx-auto mb-4" />
      <p className="text-sm text-gray-500 dark:text-gray-400">Loading chart...</p>
    </div>
  </div>
);

// Lazy loaded chart components with suspense boundaries
export const LazyLineChart: React.FC<any> = (props) => (
  <Suspense fallback={<ChartLoadingFallback />}>
    <LineChart {...props} />
  </Suspense>
);

export const LazyBarChart: React.FC<any> = (props) => (
  <Suspense fallback={<ChartLoadingFallback />}>
    <BarChart {...props} />
  </Suspense>
);

// Lazy loaded Chart.js utilities
export const LazyChartJS = ChartJS;
export const LazyCategoryScale = CategoryScale;
export const LazyLinearScale = LinearScale;
export const LazyPointElement = PointElement;
export const LazyLineElement = LineElement;
export const LazyBarElement = BarElement;
export const LazyTitle = Title;
export const LazyTooltip = Tooltip;
export const LazyLegend = Legend;
export const LazyArcElement = ArcElement;
