import React from 'react';
import { AlertTriangle, XCircle, Info, CheckCircle, RefreshCw, Home } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../lib/utils';

type ErrorType = 'error' | 'warning' | 'info' | 'success';

interface ErrorAlertProps {
  type?: ErrorType;
  title: string;
  message: string;
  className?: string;
  onClose?: () => void;
  onRetry?: () => void;
  actions?: React.ReactNode;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({
  type = 'error',
  title,
  message,
  className,
  onClose,
  onRetry,
  actions
}) => {
  const icons = {
    error: XCircle,
    warning: AlertTriangle,
    info: Info,
    success: CheckCircle
  };

  const colors = {
    error: {
      bg: 'bg-red-50 dark:bg-red-900/20 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] dark:bg-[rgba(229,9,20,0.1)])',
      border: 'border-red-200 dark:border-red-800 [data-theme="RedAIssa"]:(border-[rgba(229,9,20,0.2)] dark:border-[rgba(229,9,20,0.3)])',
      icon: 'text-red-600 dark:text-red-400 [data-theme="RedAIssa"]:(text-[#E50914])',
      title: 'text-red-800 dark:text-red-200 [data-theme="RedAIssa"]:(text-black dark:text-white)',
      message: 'text-red-700 dark:text-red-300 [data-theme="RedAIssa"]:(text-black/80 dark:text-white/80)'
    },
    warning: {
      bg: 'bg-yellow-50 dark:bg-yellow-900/20 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] dark:bg-[rgba(229,9,20,0.1)])',
      border: 'border-yellow-200 dark:border-yellow-800 [data-theme="RedAIssa"]:(border-[rgba(229,9,20,0.2)] dark:border-[rgba(229,9,20,0.3)])',
      icon: 'text-yellow-600 dark:text-yellow-400 [data-theme="RedAIssa"]:(text-[#E50914])',
      title: 'text-yellow-800 dark:text-yellow-200 [data-theme="RedAIssa"]:(text-black dark:text-white)',
      message: 'text-yellow-700 dark:text-yellow-300 [data-theme="RedAIssa"]:(text-black/80 dark:text-white/80)'
    },
    info: {
      bg: 'bg-red-50 dark:bg-red-900/20 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] dark:bg-[rgba(229,9,20,0.1)])',
      border: 'border-red-200 dark:border-red-800 [data-theme="RedAIssa"]:(border-[rgba(229,9,20,0.2)] dark:border-[rgba(229,9,20,0.3)])',
      icon: 'text-red-600 dark:text-red-400 [data-theme="RedAIssa"]:(text-[#E50914])',
      title: 'text-red-800 dark:text-red-200 [data-theme="RedAIssa"]:(text-black dark:text-white)',
      message: 'text-red-700 dark:text-red-300 [data-theme="RedAIssa"]:(text-black/80 dark:text-white/80)'
    },
    success: {
      bg: 'bg-green-50 dark:bg-green-900/20 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] dark:bg-[rgba(229,9,20,0.1)])',
      border: 'border-green-200 dark:border-green-800 [data-theme="RedAIssa"]:(border-[rgba(229,9,20,0.2)] dark:border-[rgba(229,9,20,0.3)])',
      icon: 'text-green-600 dark:text-green-400 [data-theme="RedAIssa"]:(text-[#E50914])',
      title: 'text-green-800 dark:text-green-200 [data-theme="RedAIssa"]:(text-black dark:text-white)',
      message: 'text-green-700 dark:text-green-300 [data-theme="RedAIssa"]:(text-black/80 dark:text-white/80)'
    }
  };

  const Icon = icons[type];
  const colorScheme = colors[type];

  return (
    <div
      className={cn(
        'rounded-lg border p-4',
        colorScheme.bg,
        colorScheme.border,
        className
      )}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <Icon className={cn('h-5 w-5', colorScheme.icon)} aria-hidden="true" />
        </div>
        <div className="ml-3 flex-1">
          <h3 className={cn('text-sm font-medium', colorScheme.title)}>
            {title}
          </h3>
          <div className={cn('mt-2 text-sm', colorScheme.message)}>
            <p>{message}</p>
          </div>
          {(onRetry || actions) && (
            <div className="mt-4 flex space-x-3">
              {onRetry && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onRetry}
                  className="flex items-center space-x-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Try Again</span>
                </Button>
              )}
              {actions}
            </div>
          )}
        </div>
        {onClose && (
          <div className="ml-auto pl-3">
            <button
              type="button"
              className={cn(
                'inline-flex rounded-md p-1.5 focus:outline-none focus:ring-2 focus:ring-offset-2',
                type === 'error' && 'text-red-500 hover:bg-red-100 focus:ring-red-600 [data-theme="RedAIssa"]:(text-[#E50914] hover:bg-[rgba(229,9,20,0.05)] focus:ring-[#E50914])',
                type === 'warning' && 'text-yellow-500 hover:bg-yellow-100 focus:ring-yellow-600 [data-theme="RedAIssa"]:(text-[#E50914] hover:bg-[rgba(229,9,20,0.05)] focus:ring-[#E50914])',
                type === 'info' && 'text-red-500 hover:bg-red-100 focus:ring-red-600 [data-theme="RedAIssa"]:(text-[#E50914] hover:bg-[rgba(229,9,20,0.05)] focus:ring-[#E50914])',
                type === 'success' && 'text-green-500 hover:bg-green-100 focus:ring-green-600 [data-theme="RedAIssa"]:(text-[#E50914] hover:bg-[rgba(229,9,20,0.05)] focus:ring-[#E50914])'
              )}
              onClick={onClose}
              aria-label="Dismiss"
            >
              <span className="sr-only">Dismiss</span>
              <XCircle className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<{ error: Error; resetError: () => void }>;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  resetError = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback;
        return <FallbackComponent error={this.state.error} resetError={this.resetError} />;
      }

      return (
        <div className="min-h-[400px] flex items-center justify-center p-4">
          <div className="max-w-md w-full text-center">
            <XCircle className="mx-auto h-12 w-12 text-red-500 [data-theme='RedAIssa']:text-[#E50914]" />
            <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-gray-100">
              Something went wrong
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              An unexpected error occurred. Please try refreshing the page.
            </p>
            <div className="mt-6 flex justify-center space-x-3">
              <Button onClick={this.resetError} size="sm">
                Try Again
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.location.href = '/'}
              >
                Go Home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

interface ErrorPageProps {
  title?: string;
  message?: string;
  code?: string | number;
  showHomeButton?: boolean;
  showRetryButton?: boolean;
  onRetry?: () => void;
  className?: string;
}

export const ErrorPage: React.FC<ErrorPageProps> = ({
  title = 'Oops! Something went wrong',
  message = 'We encountered an unexpected error. Please try again later.',
  code,
  showHomeButton = true,
  showRetryButton = false,
  onRetry,
  className
}) => {
  return (
    <div className={cn('min-h-[400px] flex items-center justify-center p-4', className)}>
      <div className="max-w-md w-full text-center">
        <XCircle className="mx-auto h-16 w-16 text-red-500 [data-theme='RedAIssa']:text-[#E50914]" />
        {code && (
          <p className="mt-4 text-6xl font-bold text-gray-300 dark:text-gray-600">
            {code}
          </p>
        )}
        <h1 className="mt-4 text-2xl font-bold text-gray-900 dark:text-gray-100">
          {title}
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          {message}
        </p>
        <div className="mt-8 flex justify-center space-x-3">
          {showRetryButton && onRetry && (
            <Button onClick={onRetry} className="flex items-center justify-center space-x-2 flex-nowrap">
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </Button>
          )}
          {showHomeButton && (
            <Button
              variant="ghost"
              onClick={() => window.location.href = '/'}
              className="flex items-center space-x-2"
            >
              <Home className="h-4 w-4" />
              <span>Go Home</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  message: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary' | 'ghost';
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  message,
  action,
  className
}) => {
  return (
    <div className={cn('text-center py-12', className)}>
      {icon && (
        <div className="mx-auto h-12 w-12 text-gray-400">
          {icon}
        </div>
      )}
      <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
        {title}
      </h3>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {message}
      </p>
      {action && (
        <div className="mt-6">
          <Button
            onClick={action.onClick}
            variant={action.variant || 'ghost'}
          >
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
};
