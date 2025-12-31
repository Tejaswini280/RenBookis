import React, { memo, useMemo } from 'react';
import { Card } from '../ui/Card';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { clsx } from 'clsx';

interface StatsCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: 'blue' | 'green' | 'yellow' | 'red';
}

const StatsCardComponent: React.FC<StatsCardProps> = ({
  title,
  value,
  icon,
  trend,
  color = 'blue'
}) => {
  // Memoize computed values to prevent unnecessary recalculations
  const trendText = useMemo(() =>
    trend
      ? `${trend.isPositive ? 'increased' : 'decreased'} by ${Math.abs(trend.value)}% compared to last month`
      : '',
    [trend]
  );

  const titleId = useMemo(() =>
    `stat-title-${title.toLowerCase().replace(/\s+/g, '-')}`,
    [title]
  );

  const colorClasses = useMemo(() => ({
    'bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914])': color === 'blue',
    'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914])': color === 'green',
    'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914])': color === 'yellow',
    'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914])': color === 'red',
  }), [color]);

  const trendColorClasses = useMemo(() =>
    trend?.isPositive 
      ? 'text-green-600 dark:text-green-400 [data-theme="RedAIssa"]:text-[#E50914] [data-theme="RedAIssa"]:dark:text-[#E50914]' 
      : 'text-red-600 dark:text-red-400 [data-theme="RedAIssa"]:text-[#E50914] [data-theme="RedAIssa"]:dark:text-[#E50914]',
    [trend?.isPositive]
  );

  return (
    <Card>
      <div className="flex items-center overflow-hidden">
        <div
          className={clsx(
            'p-2 sm:p-3 rounded-lg flex-shrink-0',
            colorClasses
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
        <div className="ml-3 sm:ml-4 min-w-0 flex-1">
          <p
            className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400"
            id={titleId}
          >
            {title}
          </p>
          <p
            className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100 truncate"
            aria-labelledby={titleId}
          >
            {value}
          </p>
          {trend && (
            <div
              className="flex items-center mt-1 min-w-0"
              aria-label={trendText}
            >
              {trend.isPositive ? (
                <TrendingUp
                  className="h-3 w-3 sm:h-4 sm:w-4 text-green-500 dark:text-green-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914] mr-1 flex-shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <TrendingDown
                  className="h-3 w-3 sm:h-4 sm:w-4 text-red-500 dark:text-red-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914] mr-1 flex-shrink-0"
                  aria-hidden="true"
                />
              )}
              <span
                className={clsx(
                  'text-xs sm:text-sm font-medium flex-shrink-0',
                  trendColorClasses
                )}
                aria-hidden="true"
              >
                {Number(Math.abs(trend.value)).toFixed(1)}%
              </span>
              <span
                className="text-xs sm:text-sm text-gray-500 ml-1 hidden sm:inline flex-shrink-0"
                aria-hidden="true"
              >
                vs last month
              </span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const StatsCard = memo(StatsCardComponent, (prevProps, nextProps) => {
  // Custom comparison function for performance
  return (
    prevProps.title === nextProps.title &&
    prevProps.value === nextProps.value &&
    prevProps.color === nextProps.color &&
    prevProps.icon === nextProps.icon &&
    JSON.stringify(prevProps.trend) === JSON.stringify(nextProps.trend)
  );
});