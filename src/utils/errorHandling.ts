// Error handling utilities for consistent error management across the application

export enum ErrorType {
  NETWORK = 'NETWORK',
  VALIDATION = 'VALIDATION',
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  BUSINESS_LOGIC = 'BUSINESS_LOGIC',
  SERVER = 'SERVER',
  CLIENT = 'CLIENT',
  UNKNOWN = 'UNKNOWN',
}

export interface AppError {
  type: ErrorType;
  message: string;
  code?: string;
  details?: any;
  timestamp: Date;
  userMessage?: string; // User-friendly message
}

// Error message mappings for consistent user experience
const ERROR_MESSAGES = {
  [ErrorType.NETWORK]: {
    default: 'Network connection error. Please check your internet connection and try again.',
    timeout: 'Request timed out. Please try again.',
    offline: 'You appear to be offline. Please check your connection.',
  },
  [ErrorType.VALIDATION]: {
    default: 'Please check your input and try again.',
    required: 'This field is required.',
    invalid: 'Invalid input provided.',
    duplicate: 'This item already exists.',
  },
  [ErrorType.AUTHENTICATION]: {
    default: 'Authentication failed. Please log in again.',
    expired: 'Your session has expired. Please log in again.',
    invalid: 'Invalid credentials provided.',
  },
  [ErrorType.AUTHORIZATION]: {
    default: 'You do not have permission to perform this action.',
    insufficient: 'Insufficient permissions for this action.',
  },
  [ErrorType.BUSINESS_LOGIC]: {
    default: 'Unable to complete the requested action.',
    constraint: 'This action cannot be completed due to business rules.',
  },
  [ErrorType.SERVER]: {
    default: 'Server error occurred. Please try again later.',
    maintenance: 'System is currently under maintenance.',
    overload: 'Server is temporarily overloaded. Please try again.',
  },
  [ErrorType.CLIENT]: {
    default: 'An error occurred in the application.',
  },
  [ErrorType.UNKNOWN]: {
    default: 'An unexpected error occurred. Please try again.',
  },
};

// HTTP status code to error type mapping
const HTTP_STATUS_MAPPING: Record<number, ErrorType> = {
  400: ErrorType.VALIDATION,
  401: ErrorType.AUTHENTICATION,
  403: ErrorType.AUTHORIZATION,
  404: ErrorType.BUSINESS_LOGIC,
  409: ErrorType.VALIDATION, // Conflict
  422: ErrorType.VALIDATION, // Unprocessable Entity
  429: ErrorType.SERVER, // Too Many Requests
  500: ErrorType.SERVER,
  502: ErrorType.SERVER,
  503: ErrorType.SERVER,
  504: ErrorType.NETWORK,
};

// Create a standardized application error
export function createAppError(
  type: ErrorType,
  message: string,
  code?: string,
  details?: any,
  userMessage?: string
): AppError {
  return {
    type,
    message,
    code,
    details,
    timestamp: new Date(),
    userMessage: userMessage || ERROR_MESSAGES[type].default,
  };
}

// Convert various error types to AppError
export function normalizeError(error: any): AppError {
  // Already an AppError
  if (error && error.type && error.timestamp) {
    return error;
  }

  // Network/fetch errors
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return createAppError(
      ErrorType.NETWORK,
      error.message,
      'FETCH_ERROR',
      error,
      ERROR_MESSAGES[ErrorType.NETWORK].default
    );
  }

  // Axios-like response errors
  if (error.response) {
    const {status} = error.response;
    const errorType = HTTP_STATUS_MAPPING[status] || ErrorType.SERVER;

    let userMessage = ERROR_MESSAGES[errorType].default;

    // Extract server-provided error message
    const serverMessage = error.response.data?.message ||
                         error.response.data?.error ||
                         error.response.statusText;

    if (serverMessage) {
      userMessage = serverMessage;
    }

    return createAppError(
      errorType,
      error.message || `HTTP ${status} error`,
      `HTTP_${status}`,
      {
        status,
        statusText: error.response.statusText,
        data: error.response.data,
      },
      userMessage
    );
  }

  // Axios request errors (no response)
  if (error.request) {
    return createAppError(
      ErrorType.NETWORK,
      error.message || 'Network request failed',
      'NETWORK_ERROR',
      error.request,
      ERROR_MESSAGES[ErrorType.NETWORK].default
    );
  }

  // Validation errors (Zod, etc.)
  if (error.name === 'ZodError' || error.issues) {
    const validationErrors = error.issues || error.errors || [];
    const firstError = validationErrors[0]?.message || 'Validation failed';

    return createAppError(
      ErrorType.VALIDATION,
      error.message || firstError,
      'VALIDATION_ERROR',
      { validationErrors },
      firstError
    );
  }

  // Prisma/database errors
  if (error.code && error.code.startsWith('P')) {
    // Prisma error codes
    const prismaErrors: Record<string, string> = {
      P2002: 'A record with this information already exists.',
      P2025: 'The requested record was not found.',
      P2028: 'Transaction API error.',
    };

    return createAppError(
      ErrorType.BUSINESS_LOGIC,
      error.message,
      error.code,
      error,
      prismaErrors[error.code] || 'Database operation failed.'
    );
  }

  // Generic JavaScript errors
  if (error instanceof Error) {
    return createAppError(
      ErrorType.CLIENT,
      error.message,
      error.name,
      { stack: error.stack },
      ERROR_MESSAGES[ErrorType.CLIENT].default
    );
  }

  // Unknown error
  return createAppError(
    ErrorType.UNKNOWN,
    typeof error === 'string' ? error : 'Unknown error occurred',
    'UNKNOWN_ERROR',
    error,
    ERROR_MESSAGES[ErrorType.UNKNOWN].default
  );
}

// Error logging utility
export function logError(error: AppError, context?: string) {
  // Skip logging for expected authentication errors to reduce noise
  const isExpectedAuthError = error.type === 'AUTHENTICATION' && 
                              (context?.includes('/auth/me') || 
                               context?.includes('/auth/login') ||
                               error.message.includes('Email or password is incorrect'));
  
  // In development, log to console (but skip expected auth errors)
  if (import.meta.env.DEV && !isExpectedAuthError) {
    console.error(`Application Error [${error.type}]:`, error.message);
    if (error.details) {
      console.error('Error details:', error.details);
    }
    if (context) {
      console.error('Error context:', context);
    }
  }

  // In production, send to monitoring service
  if (import.meta.env.PROD) {
    const logData = {
      timestamp: error.timestamp.toISOString(),
      type: error.type,
      message: error.message,
      code: error.code,
      context,
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : undefined,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
    };
    
    // TODO: Send to error monitoring service (e.g., Sentry)
    // errorReportingService.captureException(error, { extra: logData });
    
    // You could also send to your own logging endpoint
    // fetch('/api/logs/error', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(logData),
    // }).catch(() => {}); // Ignore logging failures
    console.log(logData); // Temporary: log data structure for future implementation
  }
}

// Hook for handling async operations with error handling
export async function withErrorHandling<T>(
  operation: () => Promise<T>,
  context?: string
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const appError = normalizeError(error);
    logError(appError, context);
    throw appError;
  }
}

// Retry utility with exponential backoff
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000,
  context?: string
): Promise<T> {
  let lastError: any;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (attempt === maxRetries) {
        break;
      }

      // Only retry on network errors
      const appError = normalizeError(error);
      if (appError.type !== ErrorType.NETWORK && appError.type !== ErrorType.SERVER) {
        throw appError;
      }

      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  const appError = normalizeError(lastError);
  logError(appError, context);
  throw appError;
}

// Error boundary helper for React components
export function handleComponentError(error: Error, _errorInfo?: any) {
  const appError = normalizeError(error);
  logError(appError, 'React Component Error');

  // You can dispatch to global error state here
  // store.dispatch(setGlobalError(appError));
  // errorInfo contains component stack trace for debugging
}

// Toast notification helper for user-friendly error display
export function getErrorToastConfig(error: AppError) {
  const baseConfig = {
    title: 'Error',
    description: error.userMessage || error.message,
    variant: 'destructive' as const,
  };

  // Customize based on error type
  switch (error.type) {
    case ErrorType.AUTHENTICATION:
      return {
        ...baseConfig,
        title: 'Authentication Required',
        action: {
          label: 'Sign In',
          onClick: () => {
            // Redirect to login
            window.location.href = '/login';
          },
        },
      };

    case ErrorType.NETWORK:
      return {
        ...baseConfig,
        title: 'Connection Error',
        action: {
          label: 'Retry',
          onClick: () => {
            // Could trigger a retry of the last action
            window.location.reload();
          },
        },
      };

    default:
      return baseConfig;
  }
}

// Form validation error helper
export function formatValidationErrors(validationErrors: any[]): Record<string, string> {
  const formatted: Record<string, string> = {};

  validationErrors.forEach(error => {
    const field = error.path?.join('.') || 'general';
    formatted[field] = error.message;
  });

  return formatted;
}
