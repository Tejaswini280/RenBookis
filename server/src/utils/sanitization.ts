import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';
import validator from 'validator';

// Initialize DOMPurify with JSDOM
const { window } = new JSDOM('');
const DOMPurifyInstance = DOMPurify(window);

// Input sanitization utilities
export class InputSanitizer {
  /**
   * Sanitize HTML content to prevent XSS attacks
   */
  static sanitizeHtml(input: string): string {
    if (!input || typeof input !== 'string') return '';

    return DOMPurifyInstance.sanitize(input, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote'],
      ALLOWED_ATTR: [],
      ALLOW_DATA_ATTR: false,
    });
  }

  /**
   * Sanitize text input (remove HTML tags and dangerous characters)
   */
  static sanitizeText(input: string): string {
    if (!input || typeof input !== 'string') return '';

    // Remove HTML tags
    const withoutTags = input.replace(/<[^>]*>/g, '');

    // Remove dangerous characters
    return withoutTags
      .replace(/[<>'"&]/g, (char) => {
        const entityMap: Record<string, string> = {
          '<': '&lt;',
          '>': '&gt;',
          "'": '&#39;',
          '"': '&quot;',
          '&': '&amp;',
        };
        return entityMap[char] || char;
      })
      .trim();
  }

  /**
   * Sanitize email addresses
   */
  static sanitizeEmail(input: string): string {
    if (!input || typeof input !== 'string') return '';

    const sanitized = input.trim().toLowerCase();

    // Basic email validation and sanitization
    if (validator.isEmail(sanitized)) {
      return sanitized;
    }

    throw new Error('Invalid email format');
  }

  /**
   * Sanitize SQL-like inputs to prevent injection
   */
  static sanitizeSQLInput(input: string): string {
    if (!input || typeof input !== 'string') return '';

    // Remove potentially dangerous SQL keywords and characters
    return input
      .replace(/('|;|--|\/\*|\*\/|xp_|sp_|exec|union|select|insert|update|delete|drop|create|alter)/gi, '')
      .replace(/[<>'"&]/g, '') // Remove HTML characters
      .trim();
  }

  /**
   * Sanitize file names to prevent path traversal
   */
  static sanitizeFileName(input: string): string {
    if (!input || typeof input !== 'string') return '';

    return input
      .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace dangerous characters
      .replace(/\.\./g, '') // Prevent path traversal
      .replace(/^\.+/, '') // Remove leading dots
      .substring(0, 255); // Limit length
  }

  /**
   * Sanitize numeric inputs
   */
  static sanitizeNumber(input: unknown, min?: number, max?: number): number {
    const num = Number(input);

    if (isNaN(num)) {
      throw new Error('Invalid number format');
    }

    if (min !== undefined && num < min) {
      throw new Error(`Number must be at least ${min}`);
    }

    if (max !== undefined && num > max) {
      throw new Error(`Number must be at most ${max}`);
    }

    return num;
  }

  /**
   * Sanitize URL inputs
   */
  static sanitizeUrl(input: string): string {
    if (!input || typeof input !== 'string') return '';

    const trimmed = input.trim();

    if (validator.isURL(trimmed, {
      protocols: ['http', 'https'],
      require_protocol: true,
      disallow_auth: true,
    })) {
      return trimmed;
    }

    throw new Error('Invalid URL format');
  }

  /**
   * Sanitize user ID inputs
   */
  static sanitizeUserId(input: unknown): string {
    if (!input) throw new Error('User ID is required');

    const id = String(input).trim();

    // Allow UUID format, numeric IDs, or CUID format
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
        /^\d+$/.test(id) ||
        /^c[a-z0-9]{24}$/i.test(id)) {  // CUID format: starts with 'c' followed by 24 alphanumeric chars
      return id;
    }

    throw new Error('Invalid user ID format');
  }

  /**
   * Sanitize company ID inputs
   */
  static sanitizeCompanyId(input: unknown): string {
    if (!input) throw new Error('Company ID is required');

    const id = String(input).trim();

    // Allow UUID format, numeric IDs, or CUID format
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
        /^\d+$/.test(id) ||
        /^c[a-z0-9]{24}$/i.test(id)) {  // CUID format: starts with 'c' followed by 24 alphanumeric chars
      return id;
    }

    throw new Error('Invalid company ID format');
  }

  /**
   * Deep sanitize object properties
   */
  static sanitizeObject<T extends Record<string, unknown>>(obj: T, schema: Record<string, (value: unknown) => unknown>): Partial<T> {
    const sanitized: Partial<T> = {};

    for (const [key, sanitizer] of Object.entries(schema)) {
      if (obj[key] !== undefined) {
        try {
            sanitized[key as keyof T] = sanitizer(obj[key as keyof T]) as T[keyof T];
        } catch {
          // Skip invalid fields - sanitization failed
        }
      }
    }

    return sanitized;
  }
}

// Validation utilities
export class InputValidator {
  /**
   * Validate password strength
   */
  static validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!password || password.length < 12) {
      errors.push('Password must be at least 12 characters long');
    }

    if (!/(?=.*[a-z])/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/(?=.*[A-Z])/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/(?=.*\d)/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/(?=.*[@$!%*?&])/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    // Check for common patterns
    const commonPatterns = [
      /^password/i,
      /^123456/,
      /^qwerty/i,
      /^admin/i,
      /^user/i,
    ];

    if (commonPatterns.some(pattern => pattern.test(password))) {
      errors.push('Password contains common patterns that are easily guessed');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate expense amount
   */
  static validateExpenseAmount(amount: unknown): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      const numAmount = InputSanitizer.sanitizeNumber(amount, 0.01, 999999.99);

      if (numAmount <= 0) {
        errors.push('Amount must be greater than 0');
      }

      if (numAmount > 999999.99) {
        errors.push('Amount cannot exceed $999,999.99');
      }

      // Check for suspicious patterns (too many decimals, etc.)
      const decimalPlaces = (String(amount).split('.')[1] || '').length;
      if (decimalPlaces > 2) {
        errors.push('Amount cannot have more than 2 decimal places');
      }

    } catch {
      errors.push('Invalid amount format');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate date format and range
   */
  static validateDate(dateString: string, options?: { maxAge?: number; minAge?: number }): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      const date = new Date(dateString);

      if (isNaN(date.getTime())) {
        errors.push('Invalid date format');
        return { isValid: false, errors };
      }

      const now = new Date();
      const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      const tenYearsFromNow = new Date(now.getFullYear() + 10, now.getMonth(), now.getDate());

      // Date should not be too far in the past or future
      if (date < oneYearAgo) {
        errors.push('Date cannot be more than 1 year in the past');
      }

      if (date > tenYearsFromNow) {
        errors.push('Date cannot be more than 10 years in the future');
      }

      if (options?.maxAge) {
        const maxAgeDate = new Date(now.getFullYear() - options.maxAge, now.getMonth(), now.getDate());
        if (date < maxAgeDate) {
          errors.push(`Date cannot be more than ${options.maxAge} years ago`);
        }
      }

      if (options?.minAge) {
        const minAgeDate = new Date(now.getFullYear() - options.minAge, now.getMonth(), now.getDate());
        if (date > minAgeDate) {
          errors.push(`Date cannot be less than ${options.minAge} years ago`);
        }
      }

    } catch {
      errors.push('Invalid date format');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

// Security logging utilities
export class SecurityLogger {
  /**
   * Log security events
   */
  static logSecurityEvent(event: {
    type: 'auth_attempt' | 'auth_success' | 'auth_failure' | 'auth_blocked' | 'data_access' | 'data_modification' | 'suspicious_activity';
    userId?: string;
    companyId?: string;
    ip?: string;
    userAgent?: string;
    resource?: string;
    action?: string;
    details?: Record<string, unknown>;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      ...event,
    };

    // In development, log to console
    if (process.env.NODE_ENV === 'development') {
      console.warn(`🔐 Security Event [${event.severity.toUpperCase()}]:`, logEntry);
    }

    // In production, this should be sent to a security monitoring service
    // TODO: Integrate with security monitoring service (e.g., Datadog, Splunk)

    // For now, we'll store in a security log (could be a database table)
    // This would be implemented as part of the audit logging system
  }

  /**
   * Log authentication events
   */
  static logAuthEvent(type: 'login_attempt' | 'login_success' | 'login_failure' | 'logout', details: {
    userId?: string;
    email?: string;
    ip?: string;
    userAgent?: string;
    reason?: string;
  }) {
    this.logSecurityEvent({
      type: type === 'login_success' ? 'auth_success' :
           type === 'login_failure' ? 'auth_failure' :
           type === 'logout' ? 'auth_success' : 'auth_attempt',
      userId: details.userId,
      ip: details.ip,
      userAgent: details.userAgent,
      details,
      severity: type === 'login_failure' ? 'medium' : 'low',
    });
  }

  /**
   * Log data access events
   */
  static logDataAccess(details: {
    userId: string;
    companyId: string;
    resource: string;
    action: string;
    recordId?: string;
    ip?: string;
    userAgent?: string;
  }) {
    this.logSecurityEvent({
      type: 'data_access',
      ...details,
      severity: 'low',
    });
  }
}
