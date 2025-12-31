import { Router } from 'express';
import { authMiddleware } from './auth.js';
import { authorizeAction } from '../middleware/security.js';
import type { PrismaClient } from '@prisma/client';
import { getQueryOptimizer } from '../utils/queryOptimizer.js';
import { cacheUtils } from '../middleware/cache.js';


const router = Router();

/**
 * GET /api/performance/health
 * Get database health metrics
 */
router.get('/health', authMiddleware(), authorizeAction(['admin:read']), async (req: any, res) => {
  const { prisma } = req;
  const queryOptimizer = getQueryOptimizer(prisma);

  try {
    const health = await queryOptimizer.getDatabaseHealth();
    const metrics = queryOptimizer.getSlowQueryStats();

    res.json({
      database: health,
      queries: metrics,
      cache: {
        enabled: true,
        // Add Redis stats if available
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting performance health:', error);
    res.status(500).json({ error: 'Failed to get performance metrics' });
  }
});

/**
 * GET /api/performance/optimizations
 * Get database optimization recommendations
 */
router.get('/optimizations', authMiddleware(), authorizeAction(['admin:read']), async (req: any, res) => {
  const { prisma } = req;
  const queryOptimizer = getQueryOptimizer(prisma);

  try {
    const recommendations = await queryOptimizer.analyzeOptimizations();

    res.json({
      recommendations,
      count: recommendations.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting optimization recommendations:', error);
    res.status(500).json({ error: 'Failed to get optimization recommendations' });
  }
});

/**
 * GET /api/performance/queries
 * Get recent query performance metrics
 */
router.get('/queries', authMiddleware(), authorizeAction(['admin:read']), async (req: any, res) => {
  const { prisma } = req;
  const queryOptimizer = getQueryOptimizer(prisma);

  const timeframeMinutes = parseInt(req.query.timeframe) || 60; // Default 1 hour
  const includeSlowOnly = req.query.slowOnly === 'true';

  try {
    let metrics = queryOptimizer.getMetrics(timeframeMinutes);

    if (includeSlowOnly) {
      metrics = metrics.filter(m => m.slowQuery);
    }

    // Sort by duration descending
    metrics.sort((a, b) => b.duration - a.duration);

    res.json({
      metrics: metrics.slice(0, 100), // Limit to last 100 queries
      timeframeMinutes,
      totalQueries: metrics.length,
      slowQueries: metrics.filter(m => m.slowQuery).length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting query metrics:', error);
    res.status(500).json({ error: 'Failed to get query metrics' });
  }
});

/**
 * POST /api/performance/cache/clear
 * Clear application cache (admin only)
 */
router.post('/cache/clear', authMiddleware(), authorizeAction(['admin:manage']), async (req: any, res) => {
  try {
    // Clear Redis cache if available
    await cacheUtils.clear();

    // Clear query optimizer metrics
    const { prisma } = req;
    const queryOptimizer = getQueryOptimizer(prisma);
    queryOptimizer.clearOldMetrics(0); // Clear all metrics

    res.json({
      message: 'Cache cleared successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error clearing cache:', error);
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

/**
 * GET /api/performance/slow-queries
 * Get slow query analysis
 */
router.get('/slow-queries', authMiddleware(), authorizeAction(['admin:read']), async (req: any, res) => {
  const { prisma } = req;
  const queryOptimizer = getQueryOptimizer(prisma);

  try {
    const stats = queryOptimizer.getSlowQueryStats();
    const slowQueries = queryOptimizer.getMetrics(60).filter(m => m.slowQuery);

    // Group by query pattern
    const queryPatterns: { [key: string]: { count: number; avgDuration: number; maxDuration: number } } = {};

    slowQueries.forEach(query => {
      const pattern = query.query.split(' - ')[0]; // Extract query pattern
      if (!queryPatterns[pattern]) {
        queryPatterns[pattern] = {
          count: 0,
          avgDuration: 0,
          maxDuration: 0
        };
      }

      queryPatterns[pattern].count++;
      queryPatterns[pattern].avgDuration =
        (queryPatterns[pattern].avgDuration * (queryPatterns[pattern].count - 1) + query.duration) /
        queryPatterns[pattern].count;
      queryPatterns[pattern].maxDuration = Math.max(queryPatterns[pattern].maxDuration, query.duration);
    });

    res.json({
      summary: stats,
      patterns: Object.entries(queryPatterns).map(([pattern, stats]) => ({
        pattern,
        ...stats
      })),
      recentSlowQueries: slowQueries.slice(0, 10),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting slow query analysis:', error);
    res.status(500).json({ error: 'Failed to get slow query analysis' });
  }
});

/**
 * GET /api/performance/cache/stats
 * Get cache performance statistics
 */
router.get('/cache/stats', authMiddleware(), authorizeAction(['admin:read']), async (req: any, res) => {
  try {
    const cacheStats = await cacheUtils.getStats();

    res.json({
      cache: cacheStats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting cache stats:', error);
    res.status(500).json({ error: 'Failed to get cache statistics' });
  }
});

export default router;
