import React from 'react';
import { cn } from '../../lib/utils';

interface LoadingSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  color?: 'blue' | 'gray' | 'white' | 'green' | 'red' | 'yellow';
  speed?: 'slow' | 'normal' | 'fast';
  thickness?: 'thin' | 'normal' | 'thick';
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className,
  color = 'blue',
  speed = 'normal',
  thickness = 'normal'
}) => {
  const sizeClasses = {
    xs: 'h-3 w-3',
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
    xl: 'h-12 w-12'
  };

  const colorClasses = {
    blue: 'text-blue-600',
    gray: 'text-gray-600 dark:text-gray-400',
    white: 'text-white',
    green: 'text-green-600',
    red: 'text-red-600',
    yellow: 'text-yellow-600'
  };

  const speedClasses = {
    slow: 'animate-spin-slow',
    normal: 'animate-spin',
    fast: 'animate-spin-fast'
  };

  const thicknessClasses = {
    thin: 'border-2',
    normal: 'border-2',
    thick: 'border-4'
  };

  return (
    <div
      className={cn(
        'inline-block rounded-full border-current border-t-transparent',
        sizeClasses[size],
        colorClasses[color],
        speedClasses[speed],
        thicknessClasses[thickness],
        className
      )}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};

interface LoadingDotsProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  color?: 'blue' | 'gray' | 'white';
}

export const LoadingDots: React.FC<LoadingDotsProps> = ({
  size = 'md',
  className,
  color = 'gray'
}) => {
  const sizeClasses = {
    sm: 'h-1 w-1',
    md: 'h-1.5 w-1.5',
    lg: 'h-2 w-2'
  };

  const colorClasses = {
    blue: 'bg-blue-600',
    gray: 'bg-gray-600 dark:bg-gray-400',
    white: 'bg-white'
  };

  return (
    <div className={cn('flex space-x-1', className)} role="status" aria-label="Loading">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={cn(
            'rounded-full animate-pulse',
            sizeClasses[size],
            colorClasses[color]
          )}
          style={{
            animationDelay: `${i * 0.15}s`,
            animationDuration: '0.6s'
          }}
        />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
};

interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
  height?: 'sm' | 'md' | 'lg';
  width?: string;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  lines = 3,
  className,
  height = 'md',
  width = '100%'
}) => {
  const heightClasses = {
    sm: 'h-3',
    md: 'h-4',
    lg: 'h-5'
  };

  return (
    <div className={cn('space-y-2', className)} role="status" aria-label="Loading">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'bg-gray-200 dark:bg-slate-700 rounded animate-pulse',
            heightClasses[height]
          )}
          style={{ width: i === lines - 1 ? '60%' : width }}
        />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
};

interface LoadingCardProps {
  lines?: number;
  showAvatar?: boolean;
  className?: string;
}

export const LoadingCard: React.FC<LoadingCardProps> = ({
  lines = 3,
  showAvatar = false,
  className
}) => {
  return (
    <div className={cn('bg-white dark:bg-slate-800 p-4 rounded-lg shadow animate-pulse', className)}>
      {showAvatar && (
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-10 h-10 bg-gray-200 dark:bg-slate-700 rounded-full" />
          <div className="flex-1">
            <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/2 mb-1" />
            <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-1/3" />
          </div>
        </div>
      )}
      <LoadingSkeleton lines={lines} />
    </div>
  );
};

interface LoadingButtonProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  variant?: 'primary' | 'secondary' | 'danger';
}

export const LoadingButton: React.FC<LoadingButtonProps> = ({
  size = 'md',
  className,
  variant = 'primary'
}) => {
  const sizeClasses = {
    sm: 'xs',
    md: 'sm',
    lg: 'md'
  };

  const colorClasses = {
    primary: 'text-white',
    secondary: 'gray',
    danger: 'red'
  };

  return (
    <div className={cn('flex items-center justify-center', className)}>
      <LoadingSpinner size={size === 'sm' ? 'xs' : size === 'md' ? 'sm' : 'md'} color={colorClasses[variant]} />
    </div>
  );
};

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
  className?: string;
  blur?: boolean;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  message = 'Loading...',
  className,
  blur = true
}) => {
  if (!isVisible) return null;

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50',
        blur && 'backdrop-blur-sm',
        className
      )}
      role="status"
      aria-label="Loading overlay"
    >
      <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-xl flex flex-col items-center space-y-4">
        <LoadingSpinner size="lg" />
        {message && (
          <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
            {message}
          </p>
        )}
      </div>
      <span className="sr-only">{message}</span>
    </div>
  );
};

// Page-level loading states
interface LoadingPageProps {
  type?: 'spinner' | 'dots' | 'skeleton';
  message?: string;
  className?: string;
}

export const LoadingPage: React.FC<LoadingPageProps> = ({
  type = 'spinner',
  message = 'Loading page...',
  className
}) => {
  return (
    <div className={cn('flex flex-col items-center justify-center min-h-[400px] space-y-4', className)}>
      {type === 'spinner' && <LoadingSpinner size="xl" />}
      {type === 'dots' && <LoadingDots size="lg" />}
      {type === 'skeleton' && <LoadingSkeleton lines={5} />}
      {message && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {message}
        </p>
      )}
    </div>
  );
};

// Table loading state
interface LoadingTableProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export const LoadingTable: React.FC<LoadingTableProps> = ({
  rows = 5,
  columns = 4,
  className
}) => {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex space-x-4">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <div
              key={colIndex}
              className="flex-1 h-4 bg-gray-200 dark:bg-slate-700 rounded animate-pulse"
              style={{
                width: colIndex === columns - 1 ? '60%' : '100%',
                animationDelay: `${(rowIndex * columns + colIndex) * 0.1}s`
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
};
