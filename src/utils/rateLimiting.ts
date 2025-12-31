import { api } from './api';

export interface RateLimitRule {
  id: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | '*';
  limit: number;
  window: number; // in seconds
  burst?: number; // allow burst requests
  userSpecific?: boolean;
  ipBased?: boolean;
  headers?: Record<string, string>;
  blockDuration?: number; // block duration after limit exceeded
  whitelist?: string[]; // IP addresses or user IDs
  blacklist?: string[]; // IP addresses or user IDs
}

export interface RateLimitStatus {
  remaining: number;
  reset: number; // timestamp when limit resets
  limit: number;
  blocked: boolean;
  blockedUntil?: number;
}

export interface DDoSProtectionConfig {
  enabled: boolean;
  maxRequestsPerSecond: number;
  maxConcurrentConnections: number;
  suspiciousPatterns: RegExp[];
  blockDuration: number; // in seconds
  whitelistIPs: string[];
  challengeEnabled: boolean;
}

export class RateLimiter {
  private static instance: RateLimiter;
  private rules: Map<string, RateLimitRule> = new Map();
  private counters: Map<string, { count: number; resetTime: number; blockedUntil?: number }> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;

  private constructor() {
    this.initializeDefaultRules();
    this.startCleanup();
  }

  static getInstance(): RateLimiter {
    if (!RateLimiter.instance) {
      RateLimiter.instance = new RateLimiter();
    }
    return RateLimiter.instance;
  }

  private initializeDefaultRules() {
    // Authentication endpoints - strict limits
    this.addRule({
      id: 'auth_login',
      endpoint: '/api/auth/login',
      method: 'POST',
      limit: 5,
      window: 300, // 5 minutes
      burst: 2,
      blockDuration: 900 // 15 minutes
    });

    this.addRule({
      id: 'auth_register',
      endpoint: '/api/auth/register',
      method: 'POST',
      limit: 3,
      window: 3600, // 1 hour
      blockDuration: 3600 // 1 hour
    });

    // Password reset
    this.addRule({
      id: 'auth_reset',
      endpoint: '/api/auth/reset-password',
      method: 'POST',
      limit: 3,
      window: 3600,
      blockDuration: 3600
    });

    // General API endpoints
    this.addRule({
      id: 'api_general',
      endpoint: '/api/*',
      method: '*',
      limit: 1000,
      window: 3600, // 1000 requests per hour
      burst: 100,
      blockDuration: 3600
    });

    // File uploads - more restrictive
    this.addRule({
      id: 'uploads',
      endpoint: '/api/upload/*',
      method: 'POST',
      limit: 20,
      window: 3600,
      burst: 5,
      blockDuration: 7200 // 2 hours
    });

    // Reports generation - expensive operations
    this.addRule({
      id: 'reports',
      endpoint: '/api/reports/generate',
      method: 'POST',
      limit: 10,
      window: 3600,
      burst: 2,
      blockDuration: 1800 // 30 minutes
    });

    // Search endpoints
    this.addRule({
      id: 'search',
      endpoint: '/api/search',
      method: 'GET',
      limit: 60,
      window: 60, // 1 per second sustained
      burst: 10
    });
  }

  private addRule(rule: RateLimitRule) {
    this.rules.set(rule.id, rule);
  }

  private startCleanup() {
    // Clean up expired counters every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredCounters();
    }, 60000);
  }

  private cleanupExpiredCounters() {
    const now = Date.now();

    for (const [key, counter] of this.counters.entries()) {
      if (now > counter.resetTime) {
        this.counters.delete(key);
      }
    }
  }

  // Check if request should be allowed
  async checkLimit(
    endpoint: string,
    method: string,
    ipAddress: string,
    userId?: string,
    userAgent?: string
  ): Promise<{ allowed: boolean; status: RateLimitStatus }> {
    const applicableRules = this.getApplicableRules(endpoint, method);

    for (const rule of applicableRules) {
      // Check whitelist/blacklist
      if (this.isWhitelisted(rule, ipAddress, userId)) {
        continue;
      }

      if (this.isBlacklisted(rule, ipAddress, userId)) {
        return {
          allowed: false,
          status: {
            remaining: 0,
            reset: Date.now() + (rule.blockDuration || 3600) * 1000,
            limit: rule.limit,
            blocked: true,
            blockedUntil: Date.now() + (rule.blockDuration || 3600) * 1000
          }
        };
      }

      const key = this.generateKey(rule, ipAddress, userId);
      const counter = this.getCounter(key, rule);

      // Check if currently blocked
      if (counter.blockedUntil && Date.now() < counter.blockedUntil) {
        return {
          allowed: false,
          status: {
            remaining: 0,
            reset: counter.resetTime,
            limit: rule.limit,
            blocked: true,
            blockedUntil: counter.blockedUntil
          }
        };
      }

      // Check rate limit
      const now = Date.now();
      if (now < counter.resetTime) {
        // Within window
        if (counter.count >= rule.limit) {
          // Limit exceeded, block if configured
          if (rule.blockDuration) {
            counter.blockedUntil = now + rule.blockDuration * 1000;
            this.counters.set(key, counter);
          }

          return {
            allowed: false,
            status: {
              remaining: 0,
              reset: counter.resetTime,
              limit: rule.limit,
              blocked: !!rule.blockDuration,
              blockedUntil: counter.blockedUntil
            }
          };
        }

        counter.count++;
      } else {
        // New window
        counter.count = 1;
        counter.resetTime = now + rule.window * 1000;
        counter.blockedUntil = undefined;
      }

      this.counters.set(key, counter);
    }

    // All rules passed
    const primaryRule = applicableRules[0];
    const key = this.generateKey(primaryRule, ipAddress, userId);
    const counter = this.getCounter(key, primaryRule);

    return {
      allowed: true,
      status: {
        remaining: Math.max(0, primaryRule.limit - counter.count),
        reset: counter.resetTime,
        limit: primaryRule.limit,
        blocked: false
      }
    };
  }

  private getApplicableRules(endpoint: string, method: string): RateLimitRule[] {
    return Array.from(this.rules.values()).filter(rule => {
      const endpointMatches = rule.endpoint === endpoint ||
                            rule.endpoint.endsWith('/*') && endpoint.startsWith(rule.endpoint.slice(0, -1)) ||
                            rule.endpoint === '/api/*' && endpoint.startsWith('/api/');

      const methodMatches = rule.method === '*' || rule.method === method;

      return endpointMatches && methodMatches;
    });
  }

  private generateKey(rule: RateLimitRule, ipAddress: string, userId?: string): string {
    let key = `${rule.id}:`;

    if (rule.userSpecific && userId) {
      key += `user_${userId}`;
    } else if (rule.ipBased || !userId) {
      key += `ip_${ipAddress}`;
    } else {
      key += `user_${userId || 'anonymous'}`;
    }

    return key;
  }

  private getCounter(key: string, rule: RateLimitRule) {
    let counter = this.counters.get(key);

    if (!counter) {
      counter = {
        count: 0,
        resetTime: Date.now() + rule.window * 1000
      };
      this.counters.set(key, counter);
    }

    return counter;
  }

  private isWhitelisted(rule: RateLimitRule, ipAddress: string, userId?: string): boolean {
    if (!rule.whitelist) return false;

    return rule.whitelist.includes(ipAddress) ||
           (userId && rule.whitelist.includes(userId));
  }

  private isBlacklisted(rule: RateLimitRule, ipAddress: string, userId?: string): boolean {
    if (!rule.blacklist) return false;

    return rule.blacklist.includes(ipAddress) ||
           (userId && rule.blacklist.includes(userId));
  }

  // Management methods
  addCustomRule(rule: RateLimitRule) {
    this.addRule(rule);
  }

  updateRule(ruleId: string, updates: Partial<RateLimitRule>) {
    const existing = this.rules.get(ruleId);
    if (existing) {
      this.rules.set(ruleId, { ...existing, ...updates });
    }
  }

  removeRule(ruleId: string) {
    this.rules.delete(ruleId);
  }

  getRules(): RateLimitRule[] {
    return Array.from(this.rules.values());
  }

  getRule(ruleId: string): RateLimitRule | undefined {
    return this.rules.get(ruleId);
  }

  clearCounters() {
    this.counters.clear();
  }

  getStats() {
    const now = Date.now();
    const activeCounters = Array.from(this.counters.values()).filter(c => now < c.resetTime);

    return {
      totalRules: this.rules.size,
      activeCounters: activeCounters.length,
      blockedRequests: activeCounters.filter(c => c.blockedUntil && now < c.blockedUntil).length,
      totalRequests: activeCounters.reduce((sum, c) => sum + c.count, 0)
    };
  }

  // Cleanup
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.counters.clear();
  }
}

export class DDoSProtection {
  private static instance: DDoSProtection;
  private config: DDoSProtectionConfig;
  private requestCounts: Map<string, { count: number; resetTime: number }> = new Map();
  private blockedIPs: Map<string, number> = new Map(); // IP -> blocked until timestamp
  private monitoringInterval: NodeJS.Timeout | null = null;

  private constructor() {
    this.config = {
      enabled: true,
      maxRequestsPerSecond: 10,
      maxConcurrentConnections: 100,
      suspiciousPatterns: [
        /\b(union|select|insert|update|delete|drop|create|alter)\b/i,
        /\b(script|iframe|object|embed)\b/i,
        /\b(xss|sql|injection)\b/i,
        /[\x00-\x1F\x7F-\x9F]/, // Control characters
        /(\.\.|%2e%2e)/i // Directory traversal
      ],
      blockDuration: 3600, // 1 hour
      whitelistIPs: [],
      challengeEnabled: false
    };

    this.startMonitoring();
  }

  static getInstance(): DDoSProtection {
    if (!DDoSProtection.instance) {
      DDoSProtection.instance = new DDoSProtection();
    }
    return DDoSProtection.instance;
  }

  private startMonitoring() {
    // Clean up blocked IPs every minute
    this.monitoringInterval = setInterval(() => {
      this.cleanupBlockedIPs();
      this.resetRequestCounts();
    }, 60000);
  }

  private cleanupBlockedIPs() {
    const now = Date.now();

    for (const [ip, blockedUntil] of this.blockedIPs.entries()) {
      if (now > blockedUntil) {
        this.blockedIPs.delete(ip);
      }
    }
  }

  private resetRequestCounts() {
    const now = Date.now();

    for (const [ip, data] of this.requestCounts.entries()) {
      if (now > data.resetTime) {
        this.requestCounts.delete(ip);
      }
    }
  }

  // Check if request should be blocked
  async analyzeRequest(
    ipAddress: string,
    userAgent: string,
    url: string,
    method: string,
    headers: Record<string, string>,
    body?: string
  ): Promise<{ blocked: boolean; reason?: string; challengeRequired?: boolean }> {
    if (!this.config.enabled) {
      return { blocked: false };
    }

    // Check whitelist
    if (this.config.whitelistIPs.includes(ipAddress)) {
      return { blocked: false };
    }

    // Check if IP is already blocked
    const blockedUntil = this.blockedIPs.get(ipAddress);
    if (blockedUntil && Date.now() < blockedUntil) {
      return {
        blocked: true,
        reason: 'IP address temporarily blocked due to suspicious activity'
      };
    }

    // Rate limiting check
    const requestCount = this.getRequestCount(ipAddress);
    if (requestCount.count > this.config.maxRequestsPerSecond) {
      this.blockIP(ipAddress, 'Rate limit exceeded');
      return {
        blocked: true,
        reason: 'Rate limit exceeded'
      };
    }

    // Suspicious pattern detection
    const suspiciousContent = [url, userAgent, body || ''].join(' ');
    for (const pattern of this.config.suspiciousPatterns) {
      if (pattern.test(suspiciousContent)) {
        this.blockIP(ipAddress, 'Suspicious pattern detected');
        return {
          blocked: true,
          reason: 'Suspicious request pattern detected'
        };
      }
    }

    // User agent validation
    if (!userAgent || userAgent.length < 10) {
      if (this.config.challengeEnabled) {
        return {
          blocked: false,
          challengeRequired: true
        };
      }
    }

    // Header validation
    if (this.isSuspiciousHeaders(headers)) {
      this.blockIP(ipAddress, 'Suspicious headers detected');
      return {
        blocked: true,
        reason: 'Invalid request headers'
      };
    }

    // Update request count
    this.requestCounts.set(ipAddress, {
      count: requestCount.count + 1,
      resetTime: Date.now() + 1000 // Reset in 1 second
    });

    return { blocked: false };
  }

  private getRequestCount(ipAddress: string) {
    const existing = this.requestCounts.get(ipAddress);
    const now = Date.now();

    if (!existing || now > existing.resetTime) {
      return { count: 0, resetTime: now + 1000 };
    }

    return existing;
  }

  private blockIP(ipAddress: string, reason: string) {
    const blockedUntil = Date.now() + this.config.blockDuration * 1000;
    this.blockedIPs.set(ipAddress, blockedUntil);

    console.warn(`🚫 DDoS Protection: Blocked IP ${ipAddress} for ${this.config.blockDuration}s. Reason: ${reason}`);

    // Log to monitoring system
    this.logSecurityEvent('ip_blocked', { ipAddress, reason, blockedUntil });
  }

  private isSuspiciousHeaders(headers: Record<string, string>): boolean {
    // Check for missing or suspicious headers
    if (!headers['user-agent']) return true;
    if (!headers['accept']) return true;

    // Check for too many headers
    if (Object.keys(headers).length > 50) return true;

    // Check for suspicious header values
    for (const [key, value] of Object.entries(headers)) {
      if (value.length > 10000) return true; // Header too long
      if (/[\x00-\x1F\x7F-\x9F]/.test(value)) return true; // Control characters
    }

    return false;
  }

  private logSecurityEvent(event: string, data: any) {
    // In a real implementation, this would send to a security monitoring system
    console.warn(`🛡️ Security Event: ${event}`, data);
  }

  // Configuration management
  updateConfig(newConfig: Partial<DDoSProtectionConfig>) {
    this.config = { ...this.config, ...newConfig };
  }

  getConfig(): DDoSProtectionConfig {
    return { ...this.config };
  }

  // Management methods
  getBlockedIPs(): Array<{ ip: string; blockedUntil: number }> {
    return Array.from(this.blockedIPs.entries()).map(([ip, blockedUntil]) => ({
      ip,
      blockedUntil
    }));
  }

  unblockIP(ipAddress: string) {
    this.blockedIPs.delete(ipAddress);
  }

  addToWhitelist(ipAddress: string) {
    if (!this.config.whitelistIPs.includes(ipAddress)) {
      this.config.whitelistIPs.push(ipAddress);
    }
  }

  removeFromWhitelist(ipAddress: string) {
    this.config.whitelistIPs = this.config.whitelistIPs.filter(ip => ip !== ipAddress);
  }

  getStats() {
    const now = Date.now();

    return {
      blockedIPsCount: this.blockedIPs.size,
      activeRequestCounters: this.requestCounts.size,
      recentlyBlockedIPs: Array.from(this.blockedIPs.entries())
        .filter(([, blockedUntil]) => now < blockedUntil)
        .length
    };
  }

  // Cleanup
  destroy() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    this.requestCounts.clear();
    this.blockedIPs.clear();
  }
}

// React hooks for rate limiting and DDoS protection
export const useRateLimiting = () => {
  const rateLimiter = RateLimiter.getInstance();
  const ddosProtection = DDoSProtection.getInstance();

  return {
    // Rate limiting
    checkLimit: (endpoint: string, method: string, ipAddress: string, userId?: string) =>
      rateLimiter.checkLimit(endpoint, method, ipAddress, userId),
    addRule: (rule: RateLimitRule) => rateLimiter.addCustomRule(rule),
    getRules: () => rateLimiter.getRules(),
    getStats: () => rateLimiter.getStats(),

    // DDoS protection
    analyzeRequest: (ipAddress: string, userAgent: string, url: string, method: string, headers: Record<string, string>, body?: string) =>
      ddosProtection.analyzeRequest(ipAddress, userAgent, url, method, headers, body),
    getBlockedIPs: () => ddosProtection.getBlockedIPs(),
    unblockIP: (ipAddress: string) => ddosProtection.unblockIP(ipAddress),
    addToWhitelist: (ipAddress: string) => ddosProtection.addToWhitelist(ipAddress),
    removeFromWhitelist: (ipAddress: string) => ddosProtection.removeFromWhitelist(ipAddress),
    getDDoSStats: () => ddosProtection.getStats()
  };
};

// Security Dashboard Component
export const SecurityDashboard = () => {
  const [rateLimitStats, setRateLimitStats] = React.useState<any>(null);
  const [ddosStats, setDdosStats] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);

  const { getStats, getDDoSStats } = useRateLimiting();

  React.useEffect(() => {
    const fetchStats = async () => {
      try {
        const rateStats = getStats();
        const ddosStats = getDDoSStats();
        setRateLimitStats(rateStats);
        setDdosStats(ddosStats);
      } catch (error) {
        console.error('Failed to fetch security stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [getStats, getDDoSStats]);

  if (loading) {
    return <div>Loading security metrics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Rate Limiting Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Active Rules</h3>
          <div className="text-2xl font-bold text-blue-600">{rateLimitStats?.totalRules || 0}</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Active Counters</h3>
          <div className="text-2xl font-bold text-green-600">{rateLimitStats?.activeCounters || 0}</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Blocked Requests</h3>
          <div className="text-2xl font-bold text-red-600">{rateLimitStats?.blockedRequests || 0}</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Total Requests</h3>
          <div className="text-2xl font-bold text-purple-600">{rateLimitStats?.totalRequests || 0}</div>
        </div>
      </div>

      {/* DDoS Protection Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Blocked IPs</h3>
          <div className="text-2xl font-bold text-orange-600">{ddosStats?.blockedIPsCount || 0}</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Active Counters</h3>
          <div className="text-2xl font-bold text-blue-600">{ddosStats?.activeRequestCounters || 0}</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Recently Blocked</h3>
          <div className="text-2xl font-bold text-red-600">{ddosStats?.recentlyBlockedIPs || 0}</div>
        </div>
      </div>

      {/* Blocked IPs Table */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium mb-4">Recently Blocked IPs</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">IP Address</th>
                <th className="text-left py-2">Blocked Until</th>
                <th className="text-left py-2">Time Remaining</th>
                <th className="text-left py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {ddosStats?.blockedIPs?.slice(0, 10).map((blocked: any) => {
                const remaining = Math.max(0, Math.ceil((blocked.blockedUntil - Date.now()) / 1000 / 60));

                return (
                  <tr key={blocked.ip} className="border-b">
                    <td className="py-2 font-mono">{blocked.ip}</td>
                    <td className="py-2">{new Date(blocked.blockedUntil).toLocaleString()}</td>
                    <td className="py-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        remaining > 30 ? 'bg-yellow-100 text-yellow-800' :
                        remaining > 0 ? 'bg-red-100 text-red-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {remaining}m
                      </span>
                    </td>
                    <td className="py-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          // unblockIP(blocked.ip);
                          window.location.reload();
                        }}
                      >
                        Unblock
                      </Button>
                    </td>
                  </tr>
                );
              }) || []}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Import React for the dashboard component
import React from 'react';
import { Button } from './ui/Button';
