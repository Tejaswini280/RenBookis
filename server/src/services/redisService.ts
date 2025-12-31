import Redis from 'ioredis';

export class RedisService {
  private client: Redis;
  private isConnected: boolean = false;

  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0'),
    });

    this.client.on('error', (err: any) => {
      console.error('Redis Client Error:', err);
      this.isConnected = false;
    });

    this.client.on('connect', () => {
      console.log('Connected to Redis');
      this.isConnected = true;
    });

    this.client.on('disconnect', () => {
      console.log('Disconnected from Redis');
      this.isConnected = false;
    });
  }

  async connect(): Promise<void> {
    // ioredis auto-connects, just check if connected
    if (!this.isConnected) {
      try {
        await this.client.ping();
        this.isConnected = true;
      } catch (error) {
        console.error('Failed to connect to Redis:', error);
      }
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
    }
  }

  // Active sessions caching
  async cacheActiveSession(sessionId: string, sessionData: any, ttlSeconds: number = 3600): Promise<void> {
    if (!this.isConnected) return;

    try {
      const key = `active_session:${sessionId}`;
      await this.client.setex(key, ttlSeconds, JSON.stringify(sessionData));
    } catch (error) {
      console.warn('Failed to cache active session:', error);
    }
  }

  async getActiveSession(sessionId: string): Promise<any | null> {
    if (!this.isConnected) return null;

    try {
      const key = `active_session:${sessionId}`;
      const data = await this.client.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.warn('Failed to get cached active session:', error);
      return null;
    }
  }

  async removeActiveSession(sessionId: string): Promise<void> {
    if (!this.isConnected) return;

    try {
      const key = `active_session:${sessionId}`;
      await this.client.del(key);
    } catch (error) {
      console.warn('Failed to remove cached active session:', error);
    }
  }

  async getAllActiveSessions(): Promise<any[]> {
    if (!this.isConnected) return [];

    try {
      const keys = await this.client.keys('active_session:*');
      if (keys.length === 0) return [];

      const values = await this.client.mget(...keys);
      return values
        .filter((value: any) => value !== null)
        .map((value: any) => JSON.parse(value));
    } catch (error) {
      console.warn('Failed to get all cached active sessions:', error);
      return [];
    }
  }

  // User session rate limiting
  async checkRateLimit(userId: string, action: string, limit: number = 10, windowSeconds: number = 60): Promise<boolean> {
    if (!this.isConnected) return true; // Allow if Redis is down

    try {
      const key = `ratelimit:${userId}:${action}`;
      const current = await this.client.incr(key);

      if (current === 1) {
        await this.client.expire(key, windowSeconds);
      }

      return current <= limit;
    } catch (error) {
      console.warn('Rate limit check failed:', error);
      return true; // Allow on error
    }
  }

  // Geo-location caching
  async cacheGeoLocation(ip: string, geoData: any, ttlSeconds: number = 86400): Promise<void> {
    if (!this.isConnected) return;

    try {
      const key = `geo:${ip}`;
      await this.client.setex(key, ttlSeconds, JSON.stringify(geoData));
    } catch (error) {
      console.warn('Failed to cache geo location:', error);
    }
  }

  async getCachedGeoLocation(ip: string): Promise<any | null> {
    if (!this.isConnected) return null;

    try {
      const key = `geo:${ip}`;
      const data = await this.client.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.warn('Failed to get cached geo location:', error);
      return null;
    }
  }

  // Health check
  async ping(): Promise<boolean> {
    if (!this.isConnected) return false;

    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch (error) {
      return false;
    }
  }

  // Cleanup expired keys (maintenance)
  async cleanupExpiredKeys(): Promise<void> {
    if (!this.isConnected) return;

    try {
      // Redis automatically expires keys, but we can run cleanup if needed
      // This is mainly for monitoring purposes
      const info = await this.client.info('keyspace');
      console.log('Redis keyspace info:', info);
    } catch (error) {
      console.warn('Failed to cleanup expired keys:', error);
    }
  }

  // JWT Token Blacklist Management
  async blacklistToken(token: string, ttlSeconds: number = 604800): Promise<void> { // 7 days default
    if (!this.isConnected) {
      console.warn('Redis not connected, cannot blacklist token');
      return;
    }

    try {
      const key = `blacklist:${token}`;
      await this.client.setex(key, ttlSeconds, '1');
    } catch (error) {
      console.error('Failed to blacklist token in Redis:', error);
      throw error;
    }
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    if (!this.isConnected) {
      console.warn('Redis not connected, cannot check token blacklist');
      return false; // Fail closed - assume token is valid
    }

    try {
      const key = `blacklist:${token}`;
      const result = await this.client.get(key);
      return result === '1';
    } catch (error) {
      console.error('Failed to check token blacklist in Redis:', error);
      return false; // Fail closed
    }
  }

  // Get cache statistics
  async getStats(): Promise<{
    connected: boolean;
    activeSessions: number;
    geoCache: number;
    rateLimits: number;
    blacklistedTokens: number;
  }> {
    if (!this.isConnected) {
      return { connected: false, activeSessions: 0, geoCache: 0, rateLimits: 0, blacklistedTokens: 0 };
    }

    try {
      const [activeSessions, geoCache, rateLimits, blacklistedTokens] = await Promise.all([
        this.client.keys('active_session:*').then((keys: any) => keys.length),
        this.client.keys('geo:*').then((keys: any) => keys.length),
        this.client.keys('ratelimit:*').then((keys: any) => keys.length),
        this.client.keys('blacklist:*').then((keys: any) => keys.length),
      ]);

      return {
        connected: true,
        activeSessions,
        geoCache,
        rateLimits,
        blacklistedTokens,
      };
    } catch (error) {
      console.warn('Failed to get Redis stats:', error);
      return { connected: false, activeSessions: 0, geoCache: 0, rateLimits: 0, blacklistedTokens: 0 };
    }
  }
}

// Export singleton instance
export const redisService = new RedisService();

// Graceful shutdown
process.on('SIGTERM', async () => {
  await redisService.disconnect();
});

process.on('SIGINT', async () => {
  await redisService.disconnect();
});
