// Structured logging utility for RenBooks
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4,
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, any>;
  error?: Error;
  userId?: string;
  sessionId?: string;
  requestId?: string;
}

class Logger {
  private level: LogLevel;
  private isDevelopment: boolean;

  constructor() {
    this.isDevelopment = process.env.NODE_ENV === 'development';
    this.level = this.getLogLevel();
  }

  private getLogLevel(): LogLevel {
    const level = process.env.LOG_LEVEL?.toUpperCase();
    switch (level) {
      case 'DEBUG':
        return LogLevel.DEBUG;
      case 'INFO':
        return LogLevel.INFO;
      case 'WARN':
        return LogLevel.WARN;
      case 'ERROR':
        return LogLevel.ERROR;
      case 'FATAL':
        return LogLevel.FATAL;
      default:
        return this.isDevelopment ? LogLevel.DEBUG : LogLevel.INFO;
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.level;
  }

  private formatLog(entry: LogEntry): string {
    const { timestamp, level, message, context, error, userId, sessionId, requestId } = entry;
    
    let logString = `[${timestamp}] ${LogLevel[level]}: ${message}`;
    
    if (userId) logString += ` | User: ${userId}`;
    if (sessionId) logString += ` | Session: ${sessionId}`;
    if (requestId) logString += ` | Request: ${requestId}`;
    
    if (context && Object.keys(context).length > 0) {
      logString += ` | Context: ${JSON.stringify(context)}`;
    }
    
    if (error) {
      logString += ` | Error: ${error.message}`;
      if (this.isDevelopment && error.stack) {
        logString += ` | Stack: ${error.stack}`;
      }
    }
    
    return logString;
  }

  private log(level: LogLevel, message: string, context?: Record<string, any>, error?: Error): void {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      error,
    };

    const formattedLog = this.formatLog(entry);

    switch (level) {
      case LogLevel.DEBUG:
        console.debug(formattedLog);
        break;
      case LogLevel.INFO:
        console.info(formattedLog);
        break;
      case LogLevel.WARN:
        console.warn(formattedLog);
        break;
      case LogLevel.ERROR:
      case LogLevel.FATAL:
        console.error(formattedLog);
        break;
    }

    // In production, you might want to send logs to a service like Sentry, LogRocket, etc.
    if (!this.isDevelopment && level >= LogLevel.ERROR) {
      this.sendToErrorReporting(entry);
    }
  }

  private sendToErrorReporting(entry: LogEntry): void {
    // TODO: Implement error reporting service integration
    // Example: Sentry.captureException(entry.error);
  }

  debug(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  info(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, context);
  }

  warn(message: string, context?: Record<string, any>, error?: Error): void {
    this.log(LogLevel.WARN, message, context, error);
  }

  error(message: string, context?: Record<string, any>, error?: Error): void {
    this.log(LogLevel.ERROR, message, context, error);
  }

  fatal(message: string, context?: Record<string, any>, error?: Error): void {
    this.log(LogLevel.FATAL, message, context, error);
  }

  // Convenience methods for common logging patterns
  logUserAction(userId: string, action: string, details?: Record<string, any>): void {
    this.info(`User action: ${action}`, { userId, action, ...details });
  }

  logApiCall(method: string, url: string, statusCode: number, duration: number): void {
    this.info(`API call: ${method} ${url}`, { method, url, statusCode, duration });
  }

  logDatabaseQuery(query: string, duration: number, table?: string): void {
    this.debug(`Database query: ${query}`, { query, duration, table });
  }

  logPerformance(operation: string, duration: number, context?: Record<string, any>): void {
    this.info(`Performance: ${operation}`, { operation, duration, ...context });
  }
}

// Create and export a singleton instance
export const logger = new Logger();

// Export convenience functions
export const log = {
  debug: (message: string, context?: Record<string, any>) => logger.debug(message, context),
  info: (message: string, context?: Record<string, any>) => logger.info(message, context),
  warn: (message: string, context?: Record<string, any>, error?: Error) => logger.warn(message, context, error),
  error: (message: string, context?: Record<string, any>, error?: Error) => logger.error(message, context, error),
  fatal: (message: string, context?: Record<string, any>, error?: Error) => logger.fatal(message, context, error),
  userAction: (userId: string, action: string, details?: Record<string, any>) => logger.logUserAction(userId, action, details),
  apiCall: (method: string, url: string, statusCode: number, duration: number) => logger.logApiCall(method, url, statusCode, duration),
  dbQuery: (query: string, duration: number, table?: string) => logger.logDatabaseQuery(query, duration, table),
  performance: (operation: string, duration: number, context?: Record<string, any>) => logger.logPerformance(operation, duration, context),
};
