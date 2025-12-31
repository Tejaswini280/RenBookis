import { config } from '../config/environment.js';

// Production-safe logging utility
// In production, console statements are stripped at build time or redirected

export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3,
}

class Logger {
  private level: LogLevel;
  private isProduction: boolean;

  constructor() {
    this.isProduction = config.isProduction;
    this.level = this.isProduction ? LogLevel.WARN : LogLevel.DEBUG;
  }

  private shouldLog(level: LogLevel): boolean {
    return level <= this.level;
  }

  private formatMessage(level: string, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const baseMessage = `[${timestamp}] ${level}: ${message}`;

    if (meta && Object.keys(meta).length > 0) {
      // Sanitize sensitive data in production
      const sanitizedMeta = this.sanitizeMeta(meta);
      return `${baseMessage} ${JSON.stringify(sanitizedMeta)}`;
    }

    return baseMessage;
  }

  private sanitizeMeta(meta: any): any {
    if (!meta || typeof meta !== 'object') return meta;

    const sensitiveKeys = [
      'password', 'token', 'secret', 'key', 'jwt', 'auth',
      'credit_card', 'ssn', 'social_security', 'api_key',
      'private_key', 'certificate', 'encryption_key'
    ];

    const sanitized = { ...meta };

    for (const key of Object.keys(sanitized)) {
      if (sensitiveKeys.some(sensitive => key.toLowerCase().includes(sensitive))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.sanitizeMeta(sanitized[key]);
      }
    }

    return sanitized;
  }

  error(message: string, meta?: any): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      console.error(this.formatMessage('ERROR', message, meta));
    }
  }

  warn(message: string, meta?: any): void {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(this.formatMessage('WARN', message, meta));
    }
  }

  info(message: string, meta?: any): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.log(this.formatMessage('INFO', message, meta));
    }
  }

  debug(message: string, meta?: any): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug(this.formatMessage('DEBUG', message, meta));
    }
  }

  // Security event logging with enhanced tracking
  security(message: string, meta?: any): void {
    const securityMeta = {
      ...meta,
      severity: meta?.severity || 'medium',
      category: 'security',
      timestamp: new Date().toISOString(),
    };

    this.error(`SECURITY: ${message}`, securityMeta);
  }

  // Performance logging
  performance(operation: string, duration: number, meta?: any): void {
    this.info(`PERFORMANCE: ${operation}`, {
      ...meta,
      duration: `${duration}ms`,
      threshold: meta?.threshold || 1000,
      slow: duration > (meta?.threshold || 1000)
    });
  }
}

// Global logger instance
export const logger = new Logger();

// Production console override - strips console statements in production
if (config.isProduction) {
  // Keep error and warn for critical issues, but redirect info/debug to no-op
  const noop = () => {};

  // Preserve error and warn for critical logging
  // Redirect info and debug to prevent production log spam
  console.log = noop;
  console.debug = noop;
  console.trace = noop;

  // Override console methods to use logger instead
  console.info = (message: string, ...args: any[]) => {
    logger.info(message, { args });
  };

  console.warn = (message: string, ...args: any[]) => {
    logger.warn(message, { args });
  };

  console.error = (message: string, ...args: any[]) => {
    logger.error(message, { args });
  };
}

// Export convenience functions
export const logError = logger.error.bind(logger);
export const logWarn = logger.warn.bind(logger);
export const logInfo = logger.info.bind(logger);
export const logDebug = logger.debug.bind(logger);
export const logSecurity = logger.security.bind(logger);
export const logPerformance = logger.performance.bind(logger);
