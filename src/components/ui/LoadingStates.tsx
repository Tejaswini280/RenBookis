import React from 'react';
import { clsx } from 'clsx';

// Base spinner component
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'primary' | 'secondary' | 'white';
  className?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md',
  color = 'primary',
  className
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
    xl: 'h-12 w-12',
  };

  const colorClasses = {
    primary: 'text-blue-600 dark:text-blue-400 [data-theme="RedAIssa"]:text-[#E50914] [data-theme="RedAIssa"]:dark:text-[#E50914]',
    secondary: 'text-gray-600 dark:text-gray-400',
    white: 'text-white',
  };

  return (
    <div
      className={clsx(
        'animate-spin rounded-full border-2 border-current border-t-transparent',
        sizeClasses[size],
        colorClasses[color],
        className
      )}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};

// Skeleton loader for content
interface SkeletonProps {
  className?: string;
  lines?: number;
  variant?: 'text' | 'rectangular' | 'circular';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  lines = 1,
  variant = 'text'
}) => {
  const baseClasses = 'animate-pulse bg-gray-200 dark:bg-slate-700';

  if (variant === 'circular') {
    return (
      <div
        className={clsx(
          'rounded-full',
          baseClasses,
          className || 'h-10 w-10'
        )}
      />
    );
  }

  if (variant === 'rectangular') {
    return (
      <div
        className={clsx(
          baseClasses,
          className || 'h-4 w-full rounded'
        )}
      />
    );
  }

  // Text variant (default)
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={clsx(
            'h-4 bg-gray-200 dark:bg-slate-700 rounded',
            i === lines - 1 && lines > 1 ? 'w-3/4' : 'w-full', // Last line shorter
            className
          )}
        />
      ))}
    </div>
  );
};

// Table skeleton loader
interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 5,
  columns = 4,
  className
}) => {
  return (
    <div className={clsx('animate-pulse', className)}>
      {/* Table Header */}
      <div className="flex space-x-4 mb-4">
        {Array.from({ length: columns }, (_, i) => (
          <div key={`header-${i}`} className="flex-1">
            <Skeleton className="h-4" />
          </div>
        ))}
      </div>

      {/* Table Rows */}
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, rowIndex) => (
          <div key={`row-${rowIndex}`} className="flex space-x-4">
            {Array.from({ length: columns }, (_, colIndex) => (
              <div key={`cell-${rowIndex}-${colIndex}`} className="flex-1">
                <Skeleton className="h-4" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

// Card skeleton loader
interface CardSkeletonProps {
  className?: string;
  showAvatar?: boolean;
  lines?: number;
}

export const CardSkeleton: React.FC<CardSkeletonProps> = ({
  className,
  showAvatar = false,
  lines = 3
}) => {
  return (
    <div className={clsx('p-4 border border-gray-200 dark:border-slate-700 rounded-lg', className)}>
      <div className="animate-pulse">
        {showAvatar && (
          <div className="flex items-center space-x-3 mb-3">
            <Skeleton variant="circular" className="h-10 w-10" />
            <div className="flex-1">
              <Skeleton className="h-4 w-3/4 mb-1" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        )}
        <Skeleton lines={lines} />
      </div>
    </div>
  );
};

// Form skeleton loader
interface FormSkeletonProps {
  fields?: number;
  className?: string;
}

export const FormSkeleton: React.FC<FormSkeletonProps> = ({
  fields = 4,
  className
}) => {
  return (
    <div className={clsx('space-y-6', className)}>
      {Array.from({ length: fields }, (_, i) => (
        <div key={`field-${i}`} className="space-y-2">
          {/* Label skeleton */}
          <Skeleton className="h-4 w-24" />
          {/* Input skeleton */}
          <Skeleton className="h-10 w-full" />
        </div>
      ))}

      {/* Button skeleton */}
      <div className="flex justify-end space-x-3 pt-4">
        <Skeleton className="h-10 w-20" />
        <Skeleton className="h-10 w-24" />
      </div>
    </div>
  );
};

// Page loading state
interface PageLoadingProps {
  message?: string;
  className?: string;
}

export const PageLoading: React.FC<PageLoadingProps> = ({
  message = 'Loading...',
  className
}) => {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center min-h-[400px] space-y-4',
        className
      )}
    >
      <Spinner size="xl" />
      <p className="text-gray-600 dark:text-gray-400 text-sm">{message}</p>
    </div>
  );
};

// Inline loading state for buttons/forms
interface InlineLoadingProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const InlineLoading: React.FC<InlineLoadingProps> = ({
  message = 'Loading...',
  size = 'md',
  className
}) => {
  return (
    <div className={clsx('flex items-center space-x-2', className)}>
      <Spinner size={size} />
      <span className="text-sm text-gray-600 dark:text-gray-400">{message}</span>
    </div>
  );
};

// Loading overlay for modals/forms
interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
  children: React.ReactNode;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  message = 'Processing...',
  children
}) => {
  return (
    <div className="relative">
      {children}
      {isVisible && (
        <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 flex items-center justify-center z-50 rounded-lg">
          <div className="flex flex-col items-center space-y-3">
            <Spinner size="lg" />
            <p className="text-sm text-gray-600 dark:text-gray-400">{message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

// Progress indicator
interface ProgressIndicatorProps {
  progress: number; // 0-100
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'secondary' | 'success';
  className?: string;
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  progress,
  size = 'md',
  color = 'primary',
  className
}) => {
  const sizeClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3',
  };

  const colorClasses = {
    primary: 'bg-blue-600 dark:bg-blue-500 [data-theme="RedAIssa"]:bg-[#E50914] [data-theme="RedAIssa"]:dark:bg-[#E50914]',
    secondary: 'bg-gray-600 dark:bg-gray-500',
    success: 'bg-green-600 dark:bg-green-500 [data-theme="RedAIssa"]:bg-[#E50914] [data-theme="RedAIssa"]:dark:bg-[#E50914]',
  };

  return (
    <div className={clsx('w-full bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden', className)}>
      <div
        className={clsx(
          'transition-all duration-300 ease-out rounded-full',
          sizeClasses[size],
          colorClasses[color]
        )}
        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  );
};

// Alias Spinner as LoadingSpinner for backward compatibility
export const LoadingSpinner = Spinner;
