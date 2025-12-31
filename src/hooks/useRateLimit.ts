import { useCallback, useRef } from 'react';
import { securityService } from '../services/securityService';

interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
  key?: string;
}

interface UseRateLimitReturn {
  checkLimit: () => boolean;
  getRemainingRequests: () => number;
  getResetTime: () => number;
  reset: () => void;
}

export const useRateLimit = (options: RateLimitOptions): UseRateLimitReturn => {
  const { maxRequests, windowMs, key = 'default' } = options;
  const requestsRef = useRef<number[]>([]);

  const checkLimit = useCallback((): boolean => {
    const now = Date.now();
    const windowStart = now - windowMs;

    // Remove old requests outside the window
    requestsRef.current = requestsRef.current.filter(time => time > windowStart);

    // Check if under limit
    if (requestsRef.current.length < maxRequests) {
      requestsRef.current.push(now);
      return true;
    }

    // Log rate limit event
    securityService.logSecurityEvent({
      type: 'rate_limit_exceeded',
      severity: 'low',
      metadata: {
        key,
        maxRequests,
        windowMs,
        currentRequests: requestsRef.current.length
      }
    });

    return false;
  }, [maxRequests, windowMs, key]);

  const getRemainingRequests = useCallback((): number => {
    const now = Date.now();
    const windowStart = now - windowMs;
    requestsRef.current = requestsRef.current.filter(time => time > windowStart);

    return Math.max(0, maxRequests - requestsRef.current.length);
  }, [maxRequests, windowMs]);

  const getResetTime = useCallback((): number => {
    if (requestsRef.current.length === 0) return 0;

    const oldestRequest = Math.min(...requestsRef.current);
    return oldestRequest + windowMs;
  }, [windowMs]);

  const reset = useCallback((): void => {
    requestsRef.current = [];
  }, []);

  return {
    checkLimit,
    getRemainingRequests,
    getResetTime,
    reset
  };
};

