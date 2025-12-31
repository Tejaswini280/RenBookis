import { Router, Request, Response } from 'express';
import { authMiddleware } from './auth.js';
import { redis, CACHE_TTL } from '../middleware/cache.js';

const router = Router();

// Currency rate caching configuration
const CURRENCY_CACHE_CONFIG = {
  ttl: 4 * 60 * 60 * 1000, // 4 hours in milliseconds
  refreshThreshold: 30 * 60 * 1000, // Refresh when within 30 minutes of expiry
  fallbackRates: new Map([
    ['EUR_USD', 1.08],
    ['USD_EUR', 0.92],
    ['GBP_USD', 1.27],
    ['USD_GBP', 0.79],
    ['CAD_USD', 0.74],
    ['USD_CAD', 1.35],
    ['AUD_USD', 0.66],
    ['USD_AUD', 1.51]
  ])
};

// Enhanced currency rate caching with TTL
interface CachedRate {
  rate: number;
  timestamp: number;
  ttl: number;
}

class CurrencyRateService {
  private cache = new Map<string, CachedRate>();

  async getRate(base: string, to: string): Promise<number> {
    const key = `${base}_${to}`;
    const cached = this.cache.get(key);

    // Check if cached rate is still valid
    if (cached && this.isValid(cached)) {
      // If within refresh threshold, refresh in background
      if (this.shouldRefresh(cached)) {
        this.refreshRateInBackground(base, to);
      }
      return cached.rate;
    }

    // Fetch fresh rate
    return await this.fetchAndCacheRate(base, to);
  }

  private isValid(cached: CachedRate): boolean {
    const age = Date.now() - cached.timestamp;
    return age < cached.ttl;
  }

  private shouldRefresh(cached: CachedRate): boolean {
    const age = Date.now() - cached.timestamp;
    return (cached.ttl - age) < CURRENCY_CACHE_CONFIG.refreshThreshold;
  }

  private async refreshRateInBackground(base: string, to: string): Promise<void> {
    try {
      await this.fetchAndCacheRate(base, to);
    } catch (error) {
      console.warn('Background rate refresh failed:', error);
    }
  }

  private async fetchAndCacheRate(base: string, to: string): Promise<number> {
    try {
      const endpoint = process.env.FX_API_URL || `https://api.exchangerate.host/latest?base=${encodeURIComponent(base)}&symbols=${encodeURIComponent(to)}`;

      const resp = await fetch(endpoint);
      if (!resp.ok) throw new Error(`FX API error: ${resp.status} ${resp.statusText}`);

      const data: any = await resp.json();

      // Support multiple provider shapes
      let rate = 1;
      if (data && data.rates && data.rates[to] != null) {
        rate = Number(data.rates[to]);
      } else if (data && data.data && data.data[to] != null) {
        rate = Number(data.data[to]);
      }

      if (!rate || Number.isNaN(rate) || rate <= 0) {
        throw new Error('Invalid rate received from API');
      }

      // Cache the rate
      const key = `${base}_${to}`;
      this.cache.set(key, {
        rate,
        timestamp: Date.now(),
        ttl: CURRENCY_CACHE_CONFIG.ttl
      });

      // Also store in Redis for persistence across restarts
      await redis.setex(`fx:rate:${key}`, Math.floor(CURRENCY_CACHE_CONFIG.ttl / 1000), String(rate));

      return rate;
    } catch (error) {
      console.error('Failed to fetch currency rate:', error);

      // Use fallback rate if available
      const fallbackKey = `${base}_${to}`;
      const fallbackRate = CURRENCY_CACHE_CONFIG.fallbackRates.get(fallbackKey);

      if (fallbackRate) {
        console.warn(`Using fallback rate for ${base}_${to}: ${fallbackRate}`);
        return fallbackRate;
      }

      // Ultimate fallback
      return 1;
    }
  }

  // Manual refresh method for administrators
  async refreshRate(base: string, to: string): Promise<number> {
    const key = `${base}_${to}`;
    this.cache.delete(key);
    return await this.getRate(base, to);
  }

  // Get cache statistics for monitoring
  getCacheStats() {
    const now = Date.now();
    const stats = {
      totalEntries: this.cache.size,
      validEntries: 0,
      expiredEntries: 0,
      averageAge: 0
    };

    let totalAge = 0;
    for (const [key, cached] of this.cache.entries()) {
      const age = now - cached.timestamp;
      totalAge += age;

      if (this.isValid(cached)) {
        stats.validEntries++;
      } else {
        stats.expiredEntries++;
      }
    }

    if (stats.totalEntries > 0) {
      stats.averageAge = totalAge / stats.totalEntries;
    }

    return stats;
  }
}

// Create singleton instance
const currencyService = new CurrencyRateService();

// GET /api/currency/rates?base=USD&to=EUR
router.get('/rates', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const base = String((req.query.base as string) || 'USD').toUpperCase();
    const to = String((req.query.to as string) || 'USD').toUpperCase();

    if (base === to) {
      return res.json({ base, to, rate: 1 });
    }

    // Try cache first (Redis fallback)
    const redisKey = `fx:rate:${base}_${to}`;
    const cached = await redis.get(redisKey);
    if (cached) {
      const rate = Number(cached);
      if (!Number.isNaN(rate) && rate > 0) {
        return res.json({ base, to, rate });
      }
    }

    // Use enhanced service
    const rate = await currencyService.getRate(base, to);
    return res.json({ base, to, rate });
  } catch (error) {
    console.error('Currency rates error:', error);
    return res.json({ base: (req.query.base as string) || 'USD', to: (req.query.to as string) || 'USD', rate: 1 });
  }
});

// GET /api/currency/convert?from=EUR&to=USD&amount=123.45
router.get('/convert', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const from = String((req.query.from as string) || 'USD').toUpperCase();
    const to = String((req.query.to as string) || 'USD').toUpperCase();
    const amount = Number(req.query.amount || 0);
    if (from === to) return res.json({ from, to, amount, converted: amount, rate: 1 });

    const rateResp = await fetch(`${req.protocol}://${req.get('host')}/api/currency/rates?base=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { credentials: 'include' as any });
    const { rate } = await rateResp.json();
    const converted = Number((amount * Number(rate || 1)).toFixed(6));
    return res.json({ from, to, amount, converted, rate });
  } catch {
    const amount = Number(req.query.amount || 0);
    return res.json({ from: (req.query.from as string) || 'USD', to: (req.query.to as string) || 'USD', amount, converted: amount, rate: 1 });
  }
});

// POST /api/currency/refresh?base=USD&to=EUR (Admin only)
router.post('/refresh', authMiddleware(), async (req: Request, res: Response) => {
  try {
    // Check if user is super admin
    const user = (req as any).user;
    if (!user?.isSuperAdmin) {
      return res.status(403).json({ error: 'Super admin access required' });
    }

    const base = String((req.query.base as string) || 'USD').toUpperCase();
    const to = String((req.query.to as string) || 'USD').toUpperCase();

    const rate = await currencyService.refreshRate(base, to);
    return res.json({ base, to, rate, refreshed: true });
  } catch (error) {
    console.error('Currency refresh error:', error);
    return res.status(500).json({ error: 'Failed to refresh currency rate' });
  }
});

// GET /api/currency/cache-stats (Admin only)
router.get('/cache-stats', authMiddleware(), async (req: Request, res: Response) => {
  try {
    // Check if user is super admin
    const user = (req as any).user;
    if (!user?.isSuperAdmin) {
      return res.status(403).json({ error: 'Super admin access required' });
    }

    const stats = currencyService.getCacheStats();
    return res.json(stats);
  } catch (error) {
    console.error('Cache stats error:', error);
    return res.status(500).json({ error: 'Failed to get cache statistics' });
  }
});

export default router;


