import { Router, Request, Response } from 'express';
import { authMiddleware } from './auth.js';
import { authorizeAction } from '../middleware/security.js';
import { geoLocationService } from '../services/geoLocationService.js';
import { redisService } from '../services/redisService.js';

const router = Router();

// Get geo-location service health and statistics
router.get('/health',
  authMiddleware(),
  authorizeAction('session:admin'),
  async (req: Request, res: Response) => {
    try {
      // Test geo-location service with a known IP
      const testIP = '8.8.8.8'; // Google DNS IP
      const startTime = Date.now();

      const geoData = await geoLocationService.getLocation(testIP);
      const responseTime = Date.now() - startTime;

      const cacheStats = geoLocationService.getCacheStats();
      const redisStats = await redisService.getStats();

      res.json({
        service: 'geo-location',
        status: geoData ? 'healthy' : 'degraded',
        responseTime,
        cacheStats,
        redisStats,
        lastTest: {
          ip: testIP,
          success: !!geoData,
          location: geoData ? {
            country: geoData.country,
            city: geoData.city,
          } : null,
        },
      });
    } catch (error) {
      console.error('Geo-location health check failed:', error);
      res.status(503).json({
        service: 'geo-location',
        status: 'unhealthy',
        error: (error as Error).message,
        timestamp: new Date().toISOString(),
      });
    }
  }
);

// Get geo-location cache statistics
router.get('/cache-stats',
  authMiddleware(),
  authorizeAction('session:admin'),
  async (req: Request, res: Response) => {
    try {
      const cacheStats = geoLocationService.getCacheStats();
      const redisStats = await redisService.getStats();

      res.json({
        memoryCache: cacheStats,
        redisCache: redisStats,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to get cache stats:', error);
      res.status(500).json({ error: 'Failed to get cache statistics' });
    }
  }
);

// Clear geo-location cache (admin only)
router.post('/clear-cache',
  authMiddleware(),
  authorizeAction('session:admin'),
  async (req: Request, res: Response) => {
    try {
      geoLocationService.clearCache();

      // Also clear Redis cache if available
      if (redisService) {
        // Note: This would need a more sophisticated Redis cache clearing
        // For now, we'll just clear the memory cache
      }

      res.json({
        message: 'Geo-location cache cleared successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to clear cache:', error);
      res.status(500).json({ error: 'Failed to clear cache' });
    }
  }
);

// Test geo-location lookup with custom IP
router.post('/test-ip',
  authMiddleware(),
  authorizeAction('session:admin'),
  async (req: Request, res: Response) => {
    try {
      const { ip } = req.body;

      if (!ip) {
        return res.status(400).json({ error: 'IP address is required' });
      }

      const startTime = Date.now();
      const geoData = await geoLocationService.getLocation(ip);
      const responseTime = Date.now() - startTime;

      res.json({
        ip,
        success: !!geoData,
        responseTime,
        data: geoData,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('IP test failed:', error);
      res.status(500).json({
        ip: req.body.ip,
        success: false,
        error: (error as Error).message,
        timestamp: new Date().toISOString(),
      });
    }
  }
);

export default router;
