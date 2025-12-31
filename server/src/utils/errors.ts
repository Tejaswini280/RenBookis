/**
 * Comprehensive Error Handling System
 * Provides structured error classes and handling utilities
 */

export enum ErrorCode {
  // Authentication & Authorization
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  TOKEN_INVALID = 'TOKEN_INVALID',
  MFA_REQUIRED = 'MFA_REQUIRED',

  // Validation Errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  REQUIRED_FIELD = 'REQUIRED_FIELD',
  INVALID_FORMAT = 'INVALID_FORMAT',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  CONSTRAINT_VIOLATION = 'CONSTRAINT_VIOLATION',

  // Business Logic Errors
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  RESOURCE_CONFLICT = 'RESOURCE_CONFLICT',
  OPERATION_NOT_ALLOWED = 'OPERATION_NOT_ALLOWED',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',

  // System Errors
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',

  // File & Upload Errors
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE = 'INVALID_FILE_TYPE',
  UPLOAD_FAILED = 'UPLOAD_FAILED',

  // Multi-tenant Errors
  COMPANY_NOT_FOUND = 'COMPANY_NOT_FOUND',
  CROSS_COMPANY_ACCESS = 'CROSS_COMPANY_ACCESS',

  // RBAC Errors
  ROLE_NOT_FOUND = 'ROLE_NOT_FOUND',
  PERMISSION_DENIED = 'PERMISSION_DENIED'
}

export interface ErrorDetails {
  field?: string;
  value?: any;
  expected?: any;
  received?: any;
  constraints?: Record<string, any>;
  [key: string]: any;
}

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: ErrorDetails;
  public readonly isOperational: boolean;
  public readonly timestamp: Date;

  constructor(
    code: ErrorCode,
    message: string,
    statusCode: number = 500,
    details?: ErrorDetails,
    isOperational: boolean = true
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = isOperational;
    this.timestamp = new Date();

    // Maintain proper stack trace
    Error.captureStackTrace(this, this.constructor);
  }

  // Static factory methods for common errors
  static unauthorized(message: string = 'Authentication required', details?: ErrorDetails) {
    return new AppError(ErrorCode.UNAUTHORIZED, message, 401, details);
  }

  static forbidden(message: string = 'Access denied', details?: ErrorDetails) {
    return new AppError(ErrorCode.FORBIDDEN, message, 403, details);
  }

  static notFound(resource: string = 'Resource', details?: ErrorDetails) {
    return new AppError(
      ErrorCode.RESOURCE_NOT_FOUND,
      `${resource} not found`,
      404,
      details
    );
  }

  static validation(message: string = 'Validation failed', details?: ErrorDetails) {
    return new AppError(ErrorCode.VALIDATION_ERROR, message, 400, details);
  }

  static conflict(message: string = 'Resource conflict', details?: ErrorDetails) {
    return new AppError(ErrorCode.RESOURCE_CONFLICT, message, 409, details);
  }

  static internal(message: string = 'Internal server error', details?: ErrorDetails) {
    return new AppError(ErrorCode.INTERNAL_ERROR, message, 500, details);
  }

  static badRequest(message: string = 'Bad request', details?: ErrorDetails) {
    return new AppError(ErrorCode.VALIDATION_ERROR, message, 400, details);
  }

  // Permission-related errors
  static insufficientPermissions(resource?: string, action?: string) {
    const message = resource && action
      ? `Insufficient permissions to ${action} ${resource}`
      : 'Insufficient permissions';
    return new AppError(ErrorCode.INSUFFICIENT_PERMISSIONS, message, 403, { resource, action });
  }

  static crossCompanyAccess(resource?: string) {
    return new AppError(
      ErrorCode.CROSS_COMPANY_ACCESS,
      `Cannot access ${resource || 'resource'} from another company`,
      403,
      { resource }
    );
  }

  // Database-related errors
  static databaseError(message: string = 'Database operation failed', details?: ErrorDetails) {
    return new AppError(ErrorCode.DATABASE_ERROR, message, 500, details);
  }

  // File upload errors
  static fileTooLarge(maxSize: string, received: string) {
    return new AppError(
      ErrorCode.FILE_TOO_LARGE,
      `File too large. Maximum size: ${maxSize}, received: ${received}`,
      413,
      { maxSize, received }
    );
  }

  static invalidFileType(received: string, allowed: string[]) {
    return new AppError(
      ErrorCode.INVALID_FILE_TYPE,
      `Invalid file type. Received: ${received}, allowed: ${allowed.join(', ')}`,
      400,
      { received, allowed }
    );
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: ErrorDetails) {
    super(ErrorCode.VALIDATION_ERROR, message, 400, details);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed', details?: ErrorDetails) {
    super(ErrorCode.UNAUTHORIZED, message, 401, details);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Authorization failed', details?: ErrorDetails) {
    super(ErrorCode.FORBIDDEN, message, 403, details);
    this.name = 'AuthorizationError';
  }
}

export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed', details?: ErrorDetails) {
    super(ErrorCode.DATABASE_ERROR, message, 500, details);
    this.name = 'DatabaseError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource', details?: ErrorDetails) {
    super(ErrorCode.RESOURCE_NOT_FOUND, `${resource} not found`, 404, details);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource conflict', details?: ErrorDetails) {
    super(ErrorCode.RESOURCE_CONFLICT, message, 409, details);
    this.name = 'ConflictError';
  }
}

/**
 * Error response formatter
 */
export function formatErrorResponse(error: AppError | Error): {
  error: {
    code: string;
    message: string;
    details?: ErrorDetails;
    timestamp: string;
    path?: string;
    requestId?: string;
  };
} {
  const isAppError = error instanceof AppError;

  return {
    error: {
      code: isAppError ? error.code : 'INTERNAL_ERROR',
      message: error.message,
      details: isAppError ? error.details : undefined,
      timestamp: isAppError ? error.timestamp.toISOString() : new Date().toISOString(),
      path: (global as any).requestPath,
      requestId: (global as any).requestId
    }
  };
}

/**
 * Error logging utility
 */
export function logError(error: AppError | Error, context?: Record<string, any>) {
  const isAppError = error instanceof AppError;

  const logData = {
    name: error.name,
    message: error.message,
    stack: error.stack,
    code: isAppError ? error.code : 'UNKNOWN_ERROR',
    statusCode: isAppError ? error.statusCode : 500,
    details: isAppError ? error.details : undefined,
    timestamp: isAppError ? error.timestamp.toISOString() : new Date().toISOString(),
    isOperational: isAppError ? error.isOperational : false,
    ...context
  };

  // Log based on severity
  if (isAppError && error.statusCode >= 500) {
    console.error('🔴 CRITICAL ERROR:', logData);
  } else if (isAppError && error.statusCode >= 400) {
    console.warn('🟡 CLIENT ERROR:', logData);
  } else {
    console.info('🔵 INFO ERROR:', logData);
  }
}

/**
 * Async error wrapper for route handlers
 */
export function asyncHandler(fn: (req: any, res: any, next: any) => Promise<void> | void) {
  return (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Prisma error converter
 */
export function convertPrismaError(error: any): AppError {
  // Handle specific Prisma error codes
  switch (error.code) {
    case 'P2002':
      return AppError.conflict('Unique constraint violation', {
        field: error.meta?.target?.[0],
        value: error.meta?.target
      });

    case 'P2025':
      return AppError.notFound('Record not found', {
        model: error.meta?.modelName,
        cause: error.meta?.cause
      });

    case 'P2003':
      return AppError.validation('Foreign key constraint violation', {
        field: error.meta?.field_name,
        constraint: error.meta?.constraint
      });

    case 'P2014':
      return AppError.validation('Invalid data provided', {
        relation: error.meta?.relation_name
      });

    default:
      return AppError.databaseError('Database operation failed', {
        code: error.code,
        meta: error.meta
      });
  }
}

/**
 * Express error handling middleware
 */
export function errorHandler(
  error: AppError | Error,
  req: any,
  res: any,
  next: any
) {
  // Set request context for error logging
  (global as any).requestPath = req.path;
  (global as any).requestId = req.headers['x-request-id'] || Math.random().toString(36).substr(2, 9);

  // Log the error
  logError(error, {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id,
    companyId: req.user?.companyId
  });

  // Convert to AppError if not already
  const appError = error instanceof AppError ? error : AppError.internal(error.message);

  // Send error response
  res.status(appError.statusCode).json(formatErrorResponse(appError));
}

/**
 * 404 handler
 */
export function notFoundHandler(req: any, res: any, next: any) {
  const error = AppError.notFound(`Route ${req.method} ${req.path} not found`);
  next(error);
}

/**
 * Graceful shutdown error handler
 */
export function createGracefulShutdownHandler(server: any) {
  return (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);

    server.close((err?: Error) => {
      if (err) {
        console.error('Error during server shutdown:', err);
        process.exit(1);
      }

      console.log('Server closed successfully');
      process.exit(0);
    });

    // Force close after 10 seconds
    setTimeout(() => {
      console.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };
}
