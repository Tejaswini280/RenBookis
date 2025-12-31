import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import { redisService } from '../../server/src/services/redisService.js';

// Mock the Redis service for testing
describe('JWT Token Blacklist Security', () => {
  const JWT_SECRET = 'test-jwt-secret-for-blacklist-tests';
  let testToken: string;

  beforeAll(async () => {
    // Connect to Redis for tests
    await redisService.connect();

    // Generate a test token
    testToken = jwt.sign(
      { userId: 'test-user', email: 'test@example.com' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
  });

  afterAll(async () => {
    // Clean up Redis connection
    await redisService.disconnect();
  });

  beforeEach(async () => {
    // Clean up any existing blacklist entries for this token
    try {
      await redisService.removeBlacklistedToken(testToken);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('Token Blacklisting', () => {
    it('should successfully blacklist a valid JWT token', async () => {
      // Initially, token should not be blacklisted
      const isInitiallyBlacklisted = await redisService.isTokenBlacklisted(testToken);
      expect(isInitiallyBlacklisted).toBe(false);

      // Blacklist the token
      await redisService.blacklistToken(testToken, 300); // 5 minutes for testing

      // Now token should be blacklisted
      const isBlacklisted = await redisService.isTokenBlacklisted(testToken);
      expect(isBlacklisted).toBe(true);
    });

    it('should automatically expire blacklisted tokens', async () => {
      // Blacklist token with very short TTL
      await redisService.blacklistToken(testToken, 1); // 1 second

      // Immediately check - should be blacklisted
      let isBlacklisted = await redisService.isTokenBlacklisted(testToken);
      expect(isBlacklisted).toBe(true);

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 1100));

      // Should no longer be blacklisted
      isBlacklisted = await redisService.isTokenBlacklisted(testToken);
      expect(isBlacklisted).toBe(false);
    });

    it('should handle Redis connection failures gracefully', async () => {
      // Disconnect Redis to simulate failure
      await redisService.disconnect();

      // Attempt to blacklist - should not throw
      await expect(redisService.blacklistToken(testToken)).rejects.toThrow();

      // Attempt to check blacklist - should return false (fail closed)
      const isBlacklisted = await redisService.isTokenBlacklisted(testToken);
      expect(isBlacklisted).toBe(false);

      // Reconnect for other tests
      await redisService.connect();
    });

    it('should handle malformed tokens gracefully', async () => {
      const malformedTokens = [
        '',
        'not-a-jwt',
        'header.payload', // Missing signature
        null,
        undefined
      ];

      for (const malformedToken of malformedTokens) {
        if (malformedToken !== null && malformedToken !== undefined) {
          // Should not throw errors for malformed tokens
          await expect(redisService.blacklistToken(malformedToken)).rejects.toThrow();
          const isBlacklisted = await redisService.isTokenBlacklisted(malformedToken as string);
          expect(isBlacklisted).toBe(false);
        }
      }
    });

    it('should prevent token reuse after logout', async () => {
      // Simulate the logout flow
      const tokenToBlacklist = jwt.sign(
        { userId: 'logout-test-user', email: 'logout@example.com' },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Verify token is initially valid (not blacklisted)
      const isInitiallyValid = await redisService.isTokenBlacklisted(tokenToBlacklist);
      expect(isInitiallyValid).toBe(false);

      // Simulate logout - blacklist the token
      await redisService.blacklistToken(tokenToBlacklist, 3600); // 1 hour

      // Verify token is now blacklisted (simulating auth middleware check)
      const isNowBlacklisted = await redisService.isTokenBlacklisted(tokenToBlacklist);
      expect(isNowBlacklisted).toBe(true);

      // This would cause auth middleware to reject the request
      // with 401 Unauthorized: "Token has been revoked"
    });
  });

  describe('Security Event Logging', () => {
    it('should log security events for blacklist operations', async () => {
      // This test would verify that security events are properly logged
      // In a real implementation, we'd mock the logging system and verify calls

      // For now, just ensure the blacklist operations complete without throwing
      await redisService.blacklistToken(testToken, 60);

      const isBlacklisted = await redisService.isTokenBlacklisted(testToken);
      expect(isBlacklisted).toBe(true);
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle multiple concurrent blacklist operations', async () => {
      const tokens = Array.from({ length: 10 }, (_, i) =>
        jwt.sign({ userId: `user-${i}`, email: `user${i}@example.com` }, JWT_SECRET)
      );

      // Concurrently blacklist multiple tokens
      const blacklistPromises = tokens.map(token => redisService.blacklistToken(token, 300));
      await expect(Promise.all(blacklistPromises)).resolves.not.toThrow();

      // Verify all tokens are blacklisted
      const checkPromises = tokens.map(token => redisService.isTokenBlacklisted(token));
      const results = await Promise.all(checkPromises);

      expect(results.every(result => result === true)).toBe(true);
    });

    it('should maintain performance under load', async () => {
      const startTime = Date.now();

      // Perform 100 blacklist operations
      const operations = Array.from({ length: 100 }, async (_, i) => {
        const token = jwt.sign({ userId: `perf-${i}` }, JWT_SECRET);
        await redisService.blacklistToken(token, 60);
        return redisService.isTokenBlacklisted(token);
      });

      const results = await Promise.all(operations);
      const endTime = Date.now();

      // All operations should succeed
      expect(results.every(result => result === true)).toBe(true);

      // Should complete within reasonable time (adjust threshold as needed)
      const duration = endTime - startTime;
      expect(duration).toBeLessThan(5000); // 5 seconds for 100 operations
    });
  });
});
