import { api } from '../lib/api';

export interface SecurityEvent {
  type: 'login' | 'logout' | 'failed_login' | 'token_blacklisted' | 'suspicious_activity' | 'rate_limit_exceeded';
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
}

export interface TokenBlacklistEntry {
  token: string;
  userId: string;
  blacklistedAt: Date;
  expiresAt: Date;
  reason: string;
}

class SecurityService {
  private blacklistedTokens: Set<string> = new Set();
  private eventQueue: SecurityEvent[] = [];
  private flushInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Load blacklisted tokens from localStorage on initialization
    this.loadBlacklistedTokens();

    // Start periodic event flushing
    this.startEventFlushing();

    // Clean up on page unload
    window.addEventListener('beforeunload', () => {
      this.flushEvents();
    });
  }

  // Token Blacklisting Methods
  async blacklistToken(token: string, userId: string, reason: string = 'logout'): Promise<void> {
    const blacklistedToken: TokenBlacklistEntry = {
      token,
      userId,
      blacklistedAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      reason
    };

    // Add to local cache
    this.blacklistedTokens.add(token);

    // Persist to localStorage
    this.persistBlacklistedTokens();

    // Log security event
    await this.logSecurityEvent({
      type: 'token_blacklisted',
      userId,
      severity: 'low',
      metadata: { reason, tokenPrefix: `${token.substring(0, 10)  }...` }
    });

    // Attempt to notify server (don't block on failure)
    try {
      await api.post('/auth/blacklist-token', {
        tokenId: token.substring(0, 50), // Send partial token for server-side tracking
        reason
      });
    } catch (error) {
      console.warn('Failed to notify server of token blacklisting:', error);
    }
  }

  isTokenBlacklisted(token: string): boolean {
    return this.blacklistedTokens.has(token);
  }

  private loadBlacklistedTokens(): void {
    try {
      const stored = localStorage.getItem('renbooks_blacklisted_tokens');
      if (stored) {
        const tokens: string[] = JSON.parse(stored);
        this.blacklistedTokens = new Set(tokens);
      }
    } catch (error) {
      console.warn('Failed to load blacklisted tokens:', error);
    }
  }

  private persistBlacklistedTokens(): void {
    try {
      const tokens = Array.from(this.blacklistedTokens);
      localStorage.setItem('renbooks_blacklisted_tokens', JSON.stringify(tokens));
    } catch (error) {
      console.warn('Failed to persist blacklisted tokens:', error);
    }
  }

  // Security Event Logging
  async logSecurityEvent(event: Omit<SecurityEvent, 'timestamp' | 'ipAddress' | 'userAgent'>): Promise<void> {
    const fullEvent: SecurityEvent = {
      ...event,
      timestamp: new Date(),
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent
    };

    // Add to queue for batch processing
    this.eventQueue.push(fullEvent);

    // For high severity events, send immediately
    if (event.severity === 'high' || event.severity === 'critical') {
      await this.flushEvents();
    }
  }

  private async flushEvents(): Promise<void> {
    if (this.eventQueue.length === 0) return;

    const events = [...this.eventQueue];
    this.eventQueue = [];

    try {
      // Try to send events, but don't fail if the server is unavailable
      await api.post('/security/events', { events });
      console.log(`✅ Sent ${events.length} security events to server`);
    } catch (error: any) {
      console.warn('Failed to send security events to server:', error.message || error);
      // Re-queue events for retry, but don't throw
      this.eventQueue.unshift(...events);

      // If it's a network error or server unavailable, log locally
      if (error.message?.includes('fetch') || error.message?.includes('NetworkError')) {
        console.log('📝 Security events queued for retry when connection is restored');
      }
    }
  }

  private startEventFlushing(): void {
    // Flush events every 30 seconds
    this.flushInterval = setInterval(() => {
      this.flushEvents();
    }, 30000);
  }

  private getClientIP(): string {
    // This is a simplified implementation
    // In a real application, you'd get this from the server
    return 'client-ip-unknown';
  }

  // Suspicious Activity Detection
  async detectSuspiciousActivity(activity: {
    type: string;
    userId?: string;
    metadata: Record<string, any>;
  }): Promise<void> {
    const { type, userId, metadata } = activity;

    // Basic suspicious activity patterns
    const suspiciousPatterns = [
      { pattern: /multiple_failed_logins/, severity: 'medium' as const },
      { pattern: /unusual_login_time/, severity: 'low' as const },
      { pattern: /unusual_ip_address/, severity: 'medium' as const },
      { pattern: /bulk_data_export/, severity: 'low' as const },
      { pattern: /admin_privilege_escalation/, severity: 'high' as const }
    ];

    for (const { pattern, severity } of suspiciousPatterns) {
      if (pattern.test(type)) {
        await this.logSecurityEvent({
          type: 'suspicious_activity',
          userId,
          severity,
          metadata: { activityType: type, ...metadata }
        });
        break;
      }
    }
  }

  // Rate Limiting Helpers
  private rateLimitCache = new Map<string, { count: number; resetTime: number }>();

  checkRateLimit(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const cacheKey = `${key}_${Math.floor(now / windowMs)}`;

    const current = this.rateLimitCache.get(cacheKey) || { count: 0, resetTime: now + windowMs };

    if (now > current.resetTime) {
      current.count = 1;
      current.resetTime = now + windowMs;
    } else {
      current.count++;
    }

    this.rateLimitCache.set(cacheKey, current);

    if (current.count > limit) {
      // Log rate limit exceeded
      this.logSecurityEvent({
        type: 'rate_limit_exceeded',
        severity: 'medium',
        metadata: { key, limit, windowMs, count: current.count }
      });
      return false;
    }

    return true;
  }

  // Session Management
  async validateSession(): Promise<boolean> {
    try {
      // Primary: cookie-based validation (httpOnly auth cookie)
      try {
        await api.get('/auth/validate-session');
      } catch (error: any) {
        // If server error, optionally try emergency token-based validation if a legacy token exists
        if (error?.response?.status >= 500) {
          console.warn('Regular validation failed with server error, trying emergency validation');
          const legacyToken = localStorage.getItem('renbooks_token');
          if (legacyToken) {
            await api.get('/auth/validate-session-emergency');
          } else {
            throw error;
          }
        } else if (error?.response?.status >= 400 && error?.response?.status < 500) {
          console.warn('Regular validation failed with client error');
          throw error;
        } else {
          throw error; // network or other errors bubble to handler below
        }
      }

      // Update last successful validation time
      localStorage.setItem('renbooks_last_validation', Date.now().toString());

      return true;
    } catch (error: any) {
      // Check if there's recent validation history that would allow offline access
      const lastValidation = localStorage.getItem('renbooks_last_validation');
      const now = Date.now();
      const hasRecentValidation = lastValidation && (now - parseInt(lastValidation)) < (24 * 60 * 60 * 1000); // 24 hours

      // Check if it's a network error - don't immediately invalidate session
      const isNetworkError = this.isNetworkError(error);

      if (isNetworkError) {
        console.warn('Network error during session validation - allowing offline access');
        // Update last validation time to current time to allow offline access
        localStorage.setItem('renbooks_last_validation', Date.now().toString());
        return true;
      }

      // For client errors (like 401, 403), check if we can allow offline access
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        if (hasRecentValidation) {
          console.warn('Client error during session validation but allowing offline access due to recent validation');
          // Don't update last validation time, use existing one
          return true;
        } else {
          await this.handleInvalidSession('session_validation_failed');
          return false;
        }
      }

      // For server errors (5xx), treat as network error and allow offline access
      if (error?.response?.status >= 500) {
        console.warn('Server error during session validation - allowing offline access');
        localStorage.setItem('renbooks_last_validation', Date.now().toString());
        return true;
      }

      // For other errors, allow offline access if we have recent validation
      if (hasRecentValidation) {
        console.warn('Unknown error during session validation - allowing offline access due to recent validation:', error);
        return true;
      } else {
        console.warn('Unknown error during session validation - no recent validation, invalidating session:', error);
        await this.handleInvalidSession('session_validation_unknown_error');
        return false;
      }
    }
  }

  private async handleInvalidSession(reason: string): Promise<void> {
    // Clear local session
    localStorage.removeItem('renbooks_user');
    localStorage.removeItem('renbooks_token');

    // Log security event
    await this.logSecurityEvent({
      type: 'logout',
      severity: 'low',
      metadata: { reason, automatic: true }
    });
  }

  private isNetworkError(error: any): boolean {
    // Check for common network error patterns
    if (!error) return false;

    // Network errors from fetch API
    if (error.name === 'TypeError' && error.message?.includes('fetch')) {
      return true;
    }

    // Axios network errors
    if (error.code === 'NETWORK_ERROR' || error.code === 'ECONNABORTED') {
      return true;
    }

    // Connection refused or timeout
    if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
      return true;
    }

    // No response from server
    if (!error.response && error.request) {
      return true;
    }

    return false;
  }

  // Cleanup method
  destroy(): void {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }
    this.flushEvents();
  }
}

// Singleton instance
export const securityService = new SecurityService();

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  securityService.destroy();
});

