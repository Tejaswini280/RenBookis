import { redisService } from '../services/redisService.js';

// Initialize Redis connection (async, non-blocking)
redisService.connect().catch(error => {
  console.warn('Failed to connect to Redis:', error);
  console.warn('Application will continue without Redis caching');
});

export { redisService };
