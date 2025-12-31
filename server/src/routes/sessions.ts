import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { authMiddleware } from './auth.js';
import { authorizeAction } from '../middleware/security.js';
import { validateRequest } from '../middleware/security.js';
import { z } from 'zod';
import { encryptionService, SENSITIVE_SESSION_FIELDS } from '../utils/encryption.js';
import { redisService } from '../services/redisService.js';

const router = Router();

// Validation schemas
const sessionCorrectionSchema = z.object({
  logoutTime: z.string().datetime().optional(),
  duration: z.number().int().min(0).optional(),
  correctionReason: z.string().min(1).max(500),
});

// Helper functions for data encryption/decryption
const encryptSessionData = (sessionData: Record<string, unknown>) => {
  return encryptionService.encryptObjectFields(sessionData, SENSITIVE_SESSION_FIELDS);
};

const decryptSessionData = (sessionData: Record<string, unknown>) => {
  return encryptionService.decryptObjectFields(sessionData, SENSITIVE_SESSION_FIELDS);
};

const decryptSessionsData = (sessions: Record<string, unknown>[]) => {
  return sessions.map(session => decryptSessionData(session));
};

// Get user's own sessions (for employees to view their work history)
router.get('/me',
  authMiddleware(),
  authorizeAction('session:read'),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;
      const userId = user.id;
      const { page = 1, limit = 20, startDate, endDate } = req.query;

      const where: {
        userId: string;
        loginTime?: { gte?: Date; lte?: Date };
      } = { userId };

      // Date filtering
      if (startDate || endDate) {
        where.loginTime = {};
        if (startDate) where.loginTime.gte = new Date(startDate as string);
        if (endDate) {
          const end = new Date(endDate as string);
          end.setHours(23, 59, 59, 999);
          where.loginTime.lte = end;
        }
      }

      const [rawSessions, total] = await Promise.all([
        prisma.userSession.findMany({
          where,
          orderBy: { loginTime: 'desc' },
          skip: (parseInt(page as string) - 1) * parseInt(limit as string),
          take: parseInt(limit as string),
          select: {
            id: true,
            loginTime: true,
            logoutTime: true,
            duration: true,
            ipAddress: true,
            geoLocation: true,
            endGeoLocation: true,
            distanceKm: true,
            deviceInfo: true,
            isActive: true,
            correctedBy: true,
            correctionReason: true,
          },
        }),
        prisma.userSession.count({ where }),
      ]);

      // Decrypt sensitive data before sending to client
      const sessions = decryptSessionsData(rawSessions);

      // Calculate summary statistics
    const summary = await prisma.userSession.aggregate({
        where: { userId, logoutTime: { not: null } },
        _sum: { duration: true },
        _count: { id: true },
      });

      res.json({
        sessions,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          pages: Math.ceil(total / parseInt(limit as string)),
        },
        summary: {
          totalSessions: summary._count.id,
          totalDurationMinutes: summary._sum.duration || 0,
          averageSessionMinutes: summary._count.id > 0 ?
            Math.round((summary._sum.duration || 0) / summary._count.id) : 0,
        },
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error fetching user sessions:', error);
      res.status(500).json({ error: 'Failed to fetch sessions' });
    }
  }
);

// Admin: Get sessions for a specific user
router.get('/admin/:userId',
  authMiddleware(),
  authorizeAction('session:admin'),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;
      const { userId } = req.params;
      const { page = 1, limit = 20, startDate, endDate } = req.query;

      // Verify user exists and belongs to same company (unless superadmin)
      const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, companyId: true, name: true, email: true },
      });

      if (!targetUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Company isolation (unless superadmin)
      if (!user.isSuperAdmin && targetUser.companyId !== user.companyId) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const where: {
        userId: string;
        loginTime?: { gte?: Date; lte?: Date };
      } = { userId };

      // Date filtering
      if (startDate || endDate) {
        where.loginTime = {};
        if (startDate) where.loginTime.gte = new Date(startDate as string);
        if (endDate) {
          const end = new Date(endDate as string);
          end.setHours(23, 59, 59, 999);
          where.loginTime.lte = end;
        }
      }

      const [sessions, total] = await Promise.all([
        prisma.userSession.findMany({
          where,
          orderBy: { loginTime: 'desc' },
          skip: (parseInt(page as string) - 1) * parseInt(limit as string),
          take: parseInt(limit as string),
          include: {
            user: {
              select: { name: true, email: true },
            },
          },
        }),
        prisma.userSession.count({ where }),
      ]);

      res.json({
        user: targetUser,
        sessions,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          pages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error fetching user sessions:', error);
      res.status(500).json({ error: 'Failed to fetch sessions' });
    }
  }
);

// Admin: Correct/edit a session (for fixing time tracking issues)
router.patch('/:sessionId',
  authMiddleware(),
  authorizeAction('session:admin'),
  validateRequest(sessionCorrectionSchema),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;
      const { sessionId } = req.params;
      const { logoutTime, duration, correctionReason } = req.body;

      // Find the session and verify company access
      const session = await prisma.userSession.findUnique({
        where: { id: sessionId },
        include: { user: { select: { companyId: true } } },
      });

      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      // Company isolation (unless superadmin)
      if (!req.user?.isSuperAdmin && session.user.companyId !== req.user?.companyId) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const updateData: {
        correctedBy: string;
        correctionReason: string;
        logoutTime?: Date;
        duration?: number;
      } = {
        correctedBy: user.id,
        correctionReason,
      };

      if (logoutTime) {
        updateData.logoutTime = new Date(logoutTime);
        // Recalculate duration if logout time is provided
        if (!duration) {
          const loginTime = session.loginTime.getTime();
          const logoutTimeMs = new Date(logoutTime).getTime();
          updateData.duration = Math.round((logoutTimeMs - loginTime) / (1000 * 60)); // minutes
        }
      }

      if (duration !== undefined) {
        updateData.duration = duration;
      }

    const updatedSession = await prisma.userSession.update({
        where: { id: sessionId },
        data: updateData,
        include: {
          user: { select: { name: true, email: true } },
        },
      });

      // Audit log the correction
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          action: 'session:corrected',
          resource: 'session',
          severity: 'MEDIUM',
          details: {
            sessionId,
            targetUserId: session.userId,
            changes: updateData,
            reason: correctionReason,
          },
          ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || '',
        },
      });

      res.json(updatedSession);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error correcting session:', error);
      res.status(500).json({ error: 'Failed to correct session' });
    }
  }
);

// Start a new work session (clock in)
router.post('/start',
  authMiddleware(),
  authorizeAction('session:read'),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;
      const forwardedFor = (req.headers['x-forwarded-for'] as string) || '';
      const firstForwardedIp = forwardedFor.split(',')[0]?.trim();
      const ipAddress = firstForwardedIp || req.ip || (req.connection?.remoteAddress as string) || 'unknown';
      const userAgent = req.get('User-Agent') || '';

      // Check if user already has an active session
      const existingSession = await prisma.userSession.findFirst({
        where: {
          userId: user.id,
          isActive: true,
        },
      });

      if (existingSession) {
        return res.status(400).json({ error: 'You already have an active work session' });
      }

      // Get geo-location data: prefer client-provided basic coords; otherwise lookup by IP
      const geoLocationService = (await import('../services/geoLocationService')).default;
      let geoLocation = null as any;
      const client = (req.body as any)?.client;
      if (client?.geo && typeof client.geo.latitude === 'number' && typeof client.geo.longitude === 'number') {
        geoLocation = {
          latitude: client.geo.latitude,
          longitude: client.geo.longitude,
          accuracy: client.geo.accuracy,
          source: 'client',
          timezone: client.timezone,
        } as any;
      } else {
        geoLocation = await geoLocationService.getLocation(ipAddress);
        if (geoLocation) (geoLocation as any).source = 'ip_lookup';
      }

      // Parse device info from user agent
      const deviceInfo = {
        browser: userAgent.includes('Chrome') ? 'Chrome' :
                 userAgent.includes('Firefox') ? 'Firefox' :
                 userAgent.includes('Safari') ? 'Safari' :
                 userAgent.includes('Edge') ? 'Edge' : 'Unknown',
        os: userAgent.includes('Windows') ? 'Windows' :
            userAgent.includes('Mac') ? 'macOS' :
            userAgent.includes('Linux') ? 'Linux' :
            userAgent.includes('Android') ? 'Android' :
            userAgent.includes('iOS') ? 'iOS' : 'Unknown',
        device: userAgent.includes('Mobile') || userAgent.includes('Android') || userAgent.includes('iPhone') ? 'Mobile' : 'Desktop',
        userAgent: userAgent.substring(0, 500),
        screenResolution: client?.screen?.width && client?.screen?.height ? `${client.screen.width}x${client.screen.height}@${client?.screen?.pixelRatio || 1}` : 'Unknown',
      };

      // Encrypt sensitive data before storing
      const encryptedData = encryptSessionData({
        ipAddress,
        geoLocation: geoLocation as Record<string, unknown>,
        deviceInfo: deviceInfo as Record<string, unknown>,
      });

      const newSession = await prisma.userSession.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          loginTime: new Date(),
          ipAddress: encryptedData.ipAddress,
          geoLocation: encryptedData.geoLocation,
          deviceInfo: encryptedData.deviceInfo,
          isActive: true,
        },
      });

      // Cache active session in Redis for fast access
      await redisService.cacheActiveSession(newSession.id, {
        id: newSession.id,
        userId: newSession.userId,
        companyId: newSession.companyId,
        loginTime: newSession.loginTime,
        ipAddress: newSession.ipAddress,
        geoLocation: newSession.geoLocation,
        deviceInfo: newSession.deviceInfo,
      });

      // Audit log the session start (without sensitive location data)
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          action: 'session:started',
          resource: 'session',
          severity: 'LOW',
          details: {
            sessionId: newSession.id,
            // Don't log sensitive location data in audit logs
            hasGeoLocation: !!geoLocation,
            deviceType: deviceInfo.device,
          },
          ipAddress: encryptedData.ipAddress, // Store encrypted IP for audit
          userAgent,
        },
      });

      res.json({ session: newSession });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error starting work session:', error);
      res.status(500).json({ error: 'Failed to start work session' });
    }
  }
);

// Calculate distance between two geo coordinates using Haversine formula
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// End current work session (clock out)
router.post('/end',
  authMiddleware(),
  authorizeAction('session:read'),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;
      const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
      const { sessionId } = req.body as { sessionId?: string };

      // Find active session. If a specific sessionId is provided, end that one (only if it belongs to the user and is active).
      const activeSession = sessionId
        ? await prisma.userSession.findFirst({
            where: { id: sessionId, userId: user.id, isActive: true },
          })
        : await prisma.userSession.findFirst({
            where: { userId: user.id, isActive: true },
          });

      if (!activeSession) {
        return res.status(404).json({ error: 'No active work session found' });
      }

      // Get end location
      const geoLocationService = (await import('../services/geoLocationService')).default;
      const endGeoLocation = await geoLocationService.getLocation(ipAddress);

      const logoutTime = new Date();
      const duration = Math.round((logoutTime.getTime() - activeSession.loginTime.getTime()) / (1000 * 60)); // minutes

      // Calculate distance if both start and end locations have coordinates
      let distanceKm: number | undefined;
      if (activeSession.geoLocation && endGeoLocation &&
          typeof activeSession.geoLocation === 'object' &&
          'latitude' in activeSession.geoLocation &&
          'longitude' in activeSession.geoLocation &&
          endGeoLocation.latitude && endGeoLocation.longitude) {
        const startLoc = activeSession.geoLocation as any;
        distanceKm = calculateDistance(
          startLoc.latitude, startLoc.longitude,
          endGeoLocation.latitude, endGeoLocation.longitude
        );
      }

      // Encrypt end location data
      const encryptedEndData = endGeoLocation ? encryptSessionData({ endGeoLocation: endGeoLocation as Record<string, unknown> }) : {};

      const updatedSession = await prisma.userSession.update({
        where: { id: activeSession.id },
        data: {
          logoutTime,
          duration,
          endGeoLocation: encryptedEndData.endGeoLocation || null,
          distanceKm: distanceKm ? new Prisma.Decimal(distanceKm) : null,
          isActive: false,
        },
      });

      // Remove from Redis cache since session is no longer active
      await redisService.removeActiveSession(activeSession.id);

      // Audit log the session end
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          action: 'session:ended',
          resource: 'session',
          severity: 'LOW',
          details: {
            sessionId: activeSession.id,
            loginTime: activeSession.loginTime,
            logoutTime,
            duration,
            distanceKm,
            endGeoLocation: endGeoLocation as any,
          },
          ipAddress,
          userAgent: req.get('User-Agent') || '',
        },
      });

      res.json({ session: updatedSession });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error ending work session:', error);
      res.status(500).json({ error: 'Failed to end work session' });
    }
  }
);

// Send heartbeat to prove active session
router.post('/heartbeat',
  authMiddleware(),
  authorizeAction('session:read'),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;
      const { sessionId, timestamp } = req.body;

      // Verify the session belongs to the user
      const session = await prisma.userSession.findFirst({
        where: {
          id: sessionId,
          userId: user.id,
          isActive: true,
        },
      });

      if (!session) {
        return res.status(404).json({ error: 'Active session not found' });
      }

      // Update last activity timestamp (could add a lastActivity field to schema)
      // For now, just acknowledge the heartbeat
      res.json({ success: true, timestamp });

      // Could log heartbeat for audit purposes
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          action: 'session:heartbeat',
          resource: 'session',
          severity: 'LOW',
          details: {
            sessionId,
            timestamp,
            ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
            userAgent: req.get('User-Agent') || '',
          },
          ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || '',
        },
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error processing heartbeat:', error);
      res.status(500).json({ error: 'Failed to process heartbeat' });
    }
  }
);

// Auto close sessions at midnight (called by cron job)
router.post('/auto-close',
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(23, 59, 59, 999); // End of yesterday

      // Find all active sessions
      const activeSessions = await prisma.userSession.findMany({
        where: { isActive: true },
        include: { user: { select: { companyId: true } } },
      });

      const results = [];
      for (const session of activeSessions) {
        try {
          const logoutTime = new Date(yesterday);
          const duration = Math.round((logoutTime.getTime() - session.loginTime.getTime()) / (1000 * 60));

          await prisma.userSession.update({
            where: { id: session.id },
            data: {
              logoutTime,
              duration,
              isActive: false,
            },
          });

          // Audit log the auto close
          await prisma.auditLog.create({
            data: {
              userId: session.userId,
              companyId: session.companyId,
              action: 'session:auto-closed',
              resource: 'session',
              severity: 'MEDIUM',
              details: {
                sessionId: session.id,
                loginTime: session.loginTime,
                logoutTime,
                duration,
                reason: 'Auto-closed at midnight',
              },
              ipAddress: 'system',
              userAgent: 'cron-job',
            },
          });

          results.push({ sessionId: session.id, success: true });
        } catch (error) {
          console.error(`Failed to auto-close session ${session.id}:`, error);
          results.push({ sessionId: session.id, success: false, error: (error as Error).message });
        }
      }

      res.json({
        message: `Auto-closed ${results.filter(r => r.success).length} sessions`,
        results
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error in auto-close sessions:', error);
      res.status(500).json({ error: 'Failed to auto-close sessions' });
    }
  }
);

// Get active sessions for monitoring (admin only)
router.get('/active',
  authMiddleware(),
  authorizeAction('session:admin'),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;
      const { companyId } = req.query;

      // Try to get from Redis cache first for better performance
      let activeSessions = await redisService.getAllActiveSessions();

      // Filter by company if needed
      if (!user.isSuperAdmin || companyId) {
        const targetCompanyId = companyId as string || user.companyId;
        activeSessions = activeSessions.filter((session: Record<string, unknown>) => session.companyId === targetCompanyId);
      }

      // If sessions from cache don't have user data, fetch it from database
      if (activeSessions.length > 0 && !activeSessions[0].user) {
        // Get user IDs from cached sessions
        const userIds = activeSessions.map((session: any) => session.userId);
        const companyIds = activeSessions.map((session: any) => session.companyId);

        // Fetch user and company data
        const [users, companies] = await Promise.all([
          prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, email: true, avatar: true },
          }),
          prisma.company.findMany({
            where: { id: { in: companyIds } },
            select: { id: true, name: true },
          }),
        ]);

        // Create lookup maps
        const userMap = new Map(users.map(user => [user.id, user]));
        const companyMap = new Map(companies.map(company => [company.id, company]));

        // Join user and company data to sessions
        activeSessions = activeSessions.map((session: any) => ({
          ...session,
          user: userMap.get(session.userId),
          company: companyMap.get(session.companyId),
        }));
      }

      // If no cached sessions or cache miss, fall back to database
      if (activeSessions.length === 0) {
        const where: {
          isActive: boolean;
          companyId?: string;
        } = { isActive: true };

        // Company filter (unless superadmin)
        if (!user.isSuperAdmin) {
          where.companyId = user.companyId;
        } else if (companyId) {
          where.companyId = companyId as string;
        }

        const dbSessions = await prisma.userSession.findMany({
          where,
          include: {
            user: {
              select: { name: true, email: true, avatar: true },
            },
            company: {
              select: { name: true },
            },
          },
          orderBy: { loginTime: 'desc' },
        });

        activeSessions = dbSessions;
      }

      res.json({ activeSessions });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error fetching active sessions:', error);
      res.status(500).json({ error: 'Failed to fetch active sessions' });
    }
  }
);

export default router;
