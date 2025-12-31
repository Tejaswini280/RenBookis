import Redis from 'ioredis';
import { Request, Response, NextFunction } from 'express';

// Resilient Redis client configuration with lazy connect
const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
const redis = new Redis(redisUrl, {
  lazyConnect: true,
  enableReadyCheck: false,
  maxRetriesPerRequest: 1,
  retryStrategy(times: number) {
    // Back off up to 10s between attempts to avoid log spam
    return Math.min(times * 200, 10000);
  },
});

let isRedisConnected = false;

async function ensureRedisConnected(): Promise<boolean> {
  if (isRedisConnected) return true;
  try {
    await redis.connect();
    isRedisConnected = true;
    return true;
  } catch {
    return false;
  }
}

redis.on('error', (err) => {
  // Downgrade to debug-level style warning without stack spam
  console.warn('Redis connection error:', err?.message || String(err));
});

redis.on('connect', () => {
  isRedisConnected = true;
  console.log('✅ Connected to Redis cache');
});

// Cache configuration
const CACHE_TTL = {
  SHORT: 300,    // 5 minutes
  MEDIUM: 1800,  // 30 minutes
  LONG: 3600,    // 1 hour
  DAY: 86400,    // 24 hours
  USER_PREFERENCES: 300, // 5 minutes
  COMPANY_DATA: 600,     // 10 minutes
  EXPENSE_STATS: 180,    // 3 minutes
  EMPLOYEE_LIST: 300,    // 5 minutes
  SEARCH_RESULTS: 60,    // 1 minute
  NOTIFICATIONS: 120,    // 2 minutes
} as const;

// Cache key generators
export const cacheKeys = {
  userPreferences: (userId: string) => `user:${userId}:preferences`,
  companyData: (companyId: string) => `company:${companyId}:data`,
  expenseStats: (companyId: string, period: string) => `company:${companyId}:expense_stats:${period}`,
  expenseList: (companyId: string, params: any) => {
    const { page = 1, limit = 20, status, category, search, sortBy = 'createdAt', sortOrder = 'desc' } = params;
    const filters = [status, category, search, sortBy, sortOrder].filter(Boolean);
    const filterString = filters.length > 0 ? `:${filters.join(':')}` : '';
    return `company:${companyId}:expenses:${page}:${limit}${filterString}`;
  },
  employeeList: (companyId: string, department?: string) =>
    `company:${companyId}:employees${department ? `:${department}` : ''}`,
  searchResults: (query: string, filters: string) =>
    `search:${query}:${filters}`,
  notifications: (userId: string) => `user:${userId}:notifications`,
};

// Basic cache operations
export const cacheUtils = {
  // Get data from cache
  async get<T>(key: string): Promise<T | null> {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) return null;
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.warn('Cache get error:', error);
      return null;
    }
  },

  // Set data in cache with TTL
  async set<T>(key: string, data: T, ttl: number = 300): Promise<void> {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) return;
      await redis.setex(key, ttl, JSON.stringify(data));
    } catch (error) {
      console.warn('Cache set error:', error);
    }
  },

  // Delete cache entry
  async del(key: string): Promise<void> {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) return;
      await redis.del(key);
    } catch (error) {
      console.warn('Cache del error:', error);
    }
  },

  // Delete multiple cache entries by pattern
  async delPattern(pattern: string): Promise<void> {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) return;
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      console.warn('Cache delPattern error:', error);
    }
  },

  // Clear all cache for a company
  async clearCompanyCache(companyId: string): Promise<void> {
    await Promise.all([
      this.delPattern(`company:${companyId}:*`),
      this.delPattern(`*company:${companyId}*`), // For keys that have companyId in different positions
    ]);
  },

  // Clear all cache for a user
  async clearUserCache(userId: string): Promise<void> {
    await Promise.all([
      this.delPattern(`user:${userId}:*`),
      this.delPattern(`*user:${userId}*`),
    ]);
  },

  // Get or set (cache miss handler)
  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = 300
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const data = await fetcher();
    await this.set(key, data, ttl);
    return data;
  },

  // Invalidate cache on data changes
  async invalidateOnChange(entityType: string, entityId: string, companyId?: string): Promise<void> {
    const patterns = [];

    switch (entityType) {
      case 'expense':
        patterns.push(
          `company:${companyId}:expense_stats:*`,
          `search:*:*expense*`,
          `company:${companyId}:data`
        );
        break;
      case 'employee':
        patterns.push(
          `company:${companyId}:employees*`,
          `user:${entityId}:*`,
          `search:*:*employee*`
        );
        break;
      case 'company':
        patterns.push(`company:${entityId}:*`);
        break;
      case 'user':
        patterns.push(`user:${entityId}:*`);
        break;
      case 'notification':
        patterns.push(`user:*:notifications`);
        break;
    }

    await Promise.all(patterns.map(pattern => this.delPattern(pattern)));
  },

  // Clear all cache
  async clear() {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) return;
      await this.delPattern('*');
    } catch (error) {
      console.warn('Error clearing cache:', error);
      // Fallback: try to clear common patterns
      const patterns = ['company:*', 'user:*', 'search:*', 'notification:*'];
      await Promise.all(patterns.map(pattern => this.delPattern(pattern).catch(() => {})));
    }
  },

  // Get cache statistics
  async getStats() {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) {
        return {
          connected: false,
          totalKeys: 0,
          error: 'redis-not-connected',
          timestamp: new Date().toISOString()
        };
      }
      const info = await redis.info();
      const dbsize = await redis.dbsize();

      return {
        connected: true,
        totalKeys: dbsize,
        info,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.warn('Error getting cache stats:', error);
      return {
        connected: false,
        totalKeys: 0,
        error: (error as Error).message,
        timestamp: new Date().toISOString()
      };
    }
  },
};

// Health check
export const cacheHealthCheck = async (): Promise<boolean> => {
  try {
    const ok = await ensureRedisConnected();
    if (!ok) return false;
    await redis.ping();
    return true;
  } catch {
    return false;
  }
};

// Simple cache middleware for Express routes
export const cacheMiddleware = (keyGenerator: (req: any) => string, ttl: number = 300) => {
  return async (req: any, res: any, next: any) => {
    const key = keyGenerator(req);

    try {
      const cached = await cacheUtils.get(key);
      if (cached) {
        return res.json(cached);
      }
    } catch (error) {
      // Continue to handler if cache fails
    }

    // Store original json method
    const originalJson = res.json;
    res.json = function(data: any) {
      // Cache the response
      cacheUtils.set(key, data, ttl).catch(err => console.warn('Cache middleware error:', err));

      // Call original method
      return originalJson.call(this, data);
    };

    next();
  };
};

interface CacheOptions {
  ttl?: number;
  key?: string;
  condition?: (req: Request) => boolean;
}

// Cache middleware
export function cache(options: CacheOptions = {}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Check if caching is enabled for this request
      if (options.condition && !options.condition(req)) {
        return next();
      }

      // Generate cache key
      const cacheKey = options.key || generateCacheKey(req);

      // Try to get cached response
      const ok = await ensureRedisConnected();
      if (ok) {
        const cachedData = await redis.get(cacheKey);
        if (cachedData) {
          const parsedData = JSON.parse(cachedData);
          res.set('X-Cache-Status', 'HIT');

          // Set appropriate headers
          if (parsedData.headers) {
            Object.entries(parsedData.headers).forEach(([key, value]) => {
              if (typeof value === 'string') {
                res.set(key, value);
              }
            });
          }

          return res.status(parsedData.status || 200).json(parsedData.data);
        }
      }

      // Cache miss - intercept response
      res.set('X-Cache-Status', 'MISS');

      // Store original send method
      const originalJson = res.json.bind(res);
      const originalStatus = res.status.bind(res);

      let responseData: any = null;
      let responseStatus = 200;
      const responseHeaders: Record<string, string> = {};

      // Override json method to capture response
      res.json = function(data: any) {
        responseData = data;
        return originalJson(data);
      };

      // Override status method to capture status
      res.status = function(code: number) {
        responseStatus = code;
        return originalStatus(code);
      };

      // Override set method to capture headers
      const originalSet = res.set.bind(res);
      res.set = function(field: string | Record<string, string>, value?: string) {
        if (typeof field === 'string' && value) {
          responseHeaders[field] = value;
        } else if (typeof field === 'object') {
          Object.assign(responseHeaders, field as Record<string, string>);
        }
        return originalSet(field as string, value as string);
      };

      // Call next middleware
      next();

      // After response is sent, cache it (only if Redis is connected)
      res.on('finish', async () => {
        if (responseData && responseStatus < 400 && ok) {
          const cacheData = {
            data: responseData,
            status: responseStatus,
            headers: responseHeaders,
            timestamp: Date.now()
          };

          try {
            await redis.setex(
              cacheKey,
              options.ttl || CACHE_TTL.MEDIUM,
              JSON.stringify(cacheData)
            );
          } catch (error) {
            console.warn('Cache write failed:', error);
          }
        }
      });

    } catch (error) {
      console.warn('Cache middleware error:', error);
      next();
    }
  };
}

// Cache invalidation helpers
export class CacheManager {
  private redis: Redis;

  constructor(redisClient: Redis) {
    this.redis = redisClient;
  }

  // Invalidate cache by pattern
  async invalidatePattern(pattern: string): Promise<number> {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) return 0;
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        const deleted = await this.redis.del(...keys);
        console.log(`Invalidated ${deleted} cache entries matching pattern: ${pattern}`);
        return deleted;
      }
      return 0;
    } catch (error) {
      console.warn('Cache invalidation failed:', error);
      return 0;
    }
  }

  // Invalidate cache for specific resource
  async invalidateResource(resource: string, id?: string): Promise<number> {
    const pattern = id ? `${resource}:${id}:*` : `${resource}:*`;
    return this.invalidatePattern(pattern);
  }

  // Invalidate user-specific cache
  async invalidateUserCache(userId: string): Promise<number> {
    const patterns = [
      `user:${userId}:*`,
      `company:*:user:${userId}:*`,
      `expenses:user:${userId}:*`,
      `notifications:user:${userId}:*`
    ];

    let totalDeleted = 0;
    for (const pattern of patterns) {
      totalDeleted += await this.invalidatePattern(pattern);
    }

    return totalDeleted;
  }

  // Invalidate company-specific cache
  async invalidateCompanyCache(companyId: string): Promise<number> {
    const patterns = [
      `company:${companyId}:*`,
      `expenses:company:${companyId}:*`,
      `projects:company:${companyId}:*`,
      `users:company:${companyId}:*`,
      `notifications:company:${companyId}:*`,
      `analytics:company:${companyId}:*`
    ];

    let totalDeleted = 0;
    for (const pattern of patterns) {
      totalDeleted += await this.invalidatePattern(pattern);
    }

    return totalDeleted;
  }

  // Clear entire cache (use with caution)
  async clearAll(): Promise<number> {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) return 0;
      const deleted = await this.redis.flushdb();
      console.log(`Cleared all cache entries (${deleted})`);
      return parseInt(deleted) || 0;
    } catch (error) {
      console.warn('Cache clear failed:', error);
      return 0;
    }
  }

  // Get cache statistics
  async getStats(): Promise<{
    keys: number;
    memory: string;
    hitRatio?: number;
  }> {
    try {
      const ok = await ensureRedisConnected();
      if (!ok) {
        return { keys: 0, memory: 'unknown' };
      }
      const [keys, memory] = await Promise.all([
        this.redis.dbsize(),
        this.redis.info('memory')
      ]);

      const memoryMatch = memory.match(/used_memory_human:(.+)/);
      const memoryUsage = memoryMatch ? memoryMatch[1].trim() : 'unknown';

      return {
        keys,
        memory: memoryUsage
      };
    } catch (error) {
      console.warn('Failed to get cache stats:', error);
      return { keys: 0, memory: 'unknown' };
    }
  }
}

// Create cache manager instance
export const cacheManager = new CacheManager(redis);

// Generate cache key from request
function generateCacheKey(req: Request): string {
  const { method, originalUrl, user } = req;
  const userId = (user as any)?.userId || 'anonymous';
  const companyId = (user as any)?.companyId || 'public';

  // Create a unique key based on request
  const keyParts = [
    method.toLowerCase(),
    originalUrl.replace(/\/$/, ''), // Remove trailing slash
    `user:${userId}`,
    `company:${companyId}`
  ];

  // Add query parameters if they exist
  if (Object.keys(req.query).length > 0) {
    const queryString = Object.entries(req.query)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('&');
    keyParts.push(`query:${queryString}`);
  }

  return keyParts.join(':');
}

// Export Redis client and cache configuration
export { redis, CACHE_TTL };

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Closing Redis connection...');
  await redis.quit();
});

process.on('SIGINT', async () => {
  console.log('Closing Redis connection...');
  await redis.quit();
});

export default redis;
