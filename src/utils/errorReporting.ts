// Error reporting utility for RenBooks
export interface ErrorContext {
  userId?: string;
  sessionId?: string;
  requestId?: string;
  url?: string;
  userAgent?: string;
  tags?: Record<string, string>;
  extra?: Record<string, any>;
}

export interface ErrorReport {
  error: Error;
  context: ErrorContext;
  timestamp: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

class ErrorReporter {
  private isEnabled: boolean;
  private isDevelopment: boolean;
  private sentryDsn?: string;

  constructor() {
    this.isDevelopment = import.meta.env.DEV;
    this.isEnabled = import.meta.env.VITE_ENABLE_ERROR_REPORTING === 'true';
    this.sentryDsn = import.meta.env.VITE_SENTRY_DSN;
    
    this.initialize();
  }

  private initialize(): void {
    if (this.isEnabled && this.sentryDsn && !this.isDevelopment) {
      this.initializeSentry();
    }
  }

  private initializeSentry(): void {
    // TODO: Initialize Sentry when the package is available
    // import * as Sentry from '@sentry/react';
    // Sentry.init({
    //   dsn: this.sentryDsn,
    //   environment: import.meta.env.DEV ? 'development' : 'production',
    //   integrations: [
    //     new Sentry.BrowserTracing(),
    //     new Sentry.Replay(),
    //   ],
    //   tracesSampleRate: 1.0,
    //   replaysSessionSampleRate: 0.1,
    //   replaysOnErrorSampleRate: 1.0,
    // });
  }

  captureError(error: Error, context: ErrorContext = {}, severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'): void {
    if (!this.isEnabled) return;

    const report: ErrorReport = {
      error,
      context,
      timestamp: new Date().toISOString(),
      severity,
    };

    // Log locally in development
    if (this.isDevelopment) {
      console.error('Error Report:', {
        message: error.message,
        stack: error.stack,
        context,
        severity,
      });
      return;
    }

    // Send to error reporting service
    this.sendToErrorService(report);
  }

  private sendToErrorService(report: ErrorReport): void {
    // Send to error reporting service
    try {
      const base = (window as any)._RENBOOKS_API_BASE || '';
      fetch(`${base}/api/monitoring/error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: report.error.message,
          stack: report.error.stack,
          context: report.context,
          severity: report.severity,
          timestamp: report.timestamp,
        }),
      }).catch(() => {});
    } catch {}

    // Also log to console
    console.error('Error Report (Production):', {
      message: report.error.message,
      severity: report.severity,
      context: report.context,
      timestamp: report.timestamp,
    });
  }

  private mapSeverityToSentryLevel(severity: string): string {
    switch (severity) {
      case 'low':
        return 'info';
      case 'medium':
        return 'warning';
      case 'high':
        return 'error';
      case 'critical':
        return 'fatal';
      default:
        return 'error';
    }
  }

  // Convenience methods for common error patterns
  captureApiError(error: Error, url: string, method: string, statusCode?: number): void {
    this.captureError(error, {
      url,
      tags: {
        type: 'api_error',
        method,
        statusCode: statusCode?.toString() || 'unknown',
      },
    });
  }

  captureValidationError(error: Error, field: string, value: any): void {
    this.captureError(error, {
      tags: {
        type: 'validation_error',
        field,
      },
      extra: {
        field,
        value,
      },
    }, 'low');
  }

  captureAuthError(error: Error, userId?: string): void {
    this.captureError(error, {
      userId,
      tags: {
        type: 'auth_error',
      },
    }, 'high');
  }

  captureDatabaseError(error: Error, query?: string, table?: string): void {
    this.captureError(error, {
      tags: {
        type: 'database_error',
        table: table || 'unknown',
      },
      extra: {
        query,
        table,
      },
    }, 'high');
  }

  capturePerformanceError(error: Error, operation: string, duration: number): void {
    this.captureError(error, {
      tags: {
        type: 'performance_error',
        operation,
      },
      extra: {
        operation,
        duration,
      },
    }, 'medium');
  }

  // React Error Boundary integration
  captureReactError(error: Error, errorInfo: any): void {
    this.captureError(error, {
      tags: {
        type: 'react_error',
      },
      extra: {
        componentStack: errorInfo.componentStack,
      },
    }, 'high');
  }
}

// Create and export a singleton instance
export const errorReporter = new ErrorReporter();

// Export convenience functions
export const reportError = {
  capture: (error: Error, context?: ErrorContext, severity?: 'low' | 'medium' | 'high' | 'critical') => 
    errorReporter.captureError(error, context, severity),
  api: (error: Error, url: string, method: string, statusCode?: number) => 
    errorReporter.captureApiError(error, url, method, statusCode),
  validation: (error: Error, field: string, value: any) => 
    errorReporter.captureValidationError(error, field, value),
  auth: (error: Error, userId?: string) => 
    errorReporter.captureAuthError(error, userId),
  database: (error: Error, query?: string, table?: string) => 
    errorReporter.captureDatabaseError(error, query, table),
  performance: (error: Error, operation: string, duration: number) => 
    errorReporter.capturePerformanceError(error, operation, duration),
  react: (error: Error, errorInfo: any) => 
    errorReporter.captureReactError(error, errorInfo),
};
