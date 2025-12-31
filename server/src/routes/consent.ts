import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';
import { z } from 'zod';

const router = Router();

// Validation schemas
const _consentUpdateSchema = z.object({
  consentType: z.enum(['geo_location', 'device_tracking', 'data_processing']),
  consented: z.boolean(),
  consentVersion: z.string().min(1),
});

// Get user's consent status
router.get('/',
  authMiddleware(),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;

      const consents = await prisma.userConsent.findMany({
        where: { userId: user.id },
        select: {
          consentType: true,
          consented: true,
          consentedAt: true,
          revokedAt: true,
          consentVersion: true,
        },
      });

      res.json({ consents });
    } catch (error) {
      console.error('Error fetching user consents:', error);
      res.status(500).json({ error: 'Failed to fetch consent status' });
    }
  }
);

// Update user consent
router.post('/',
  authMiddleware(),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;
      const { consentType, consented, consentVersion } = req.body;

      const now = new Date();

      const consent = await prisma.userConsent.upsert({
        where: {
          userId_consentType: {
            userId: user.id,
            consentType,
          },
        },
        update: {
          consented,
          consentVersion,
          ...(consented ? { consentedAt: now, revokedAt: null } : { revokedAt: now }),
        },
        create: {
          userId: user.id,
          consentType,
          consented,
          consentVersion,
          ...(consented ? { consentedAt: now } : {}),
          ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || '',
        },
      });

      // Audit log the consent change
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          action: consented ? 'consent:granted' : 'consent:revoked',
          resource: 'consent',
          severity: 'MEDIUM',
          details: {
            consentType,
            consentVersion,
          },
          ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || '',
        },
      });

      res.json({ consent });
    } catch (error) {
      console.error('Error updating user consent:', error);
      res.status(500).json({ error: 'Failed to update consent' });
    }
  }
);

// GDPR: Request data deletion
router.post('/delete-request',
  authMiddleware(),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;

      // Create a data deletion request record (you might want to create a separate table for this)
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          action: 'gdpr:deletion_requested',
          resource: 'user_data',
          severity: 'HIGH',
          details: {
            requestType: 'data_deletion',
            requestedAt: new Date().toISOString(),
          },
          ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || '',
        },
      });

      res.json({
        message: 'Data deletion request submitted. You will receive confirmation via email.',
        requestId: `del_${Date.now()}_${user.id}`,
      });
    } catch (error) {
      console.error('Error processing deletion request:', error);
      res.status(500).json({ error: 'Failed to process deletion request' });
    }
  }
);

// GDPR: Export user data
router.get('/export',
  authMiddleware(),
  async (req: Request, res: Response) => {
    try {
      const { prisma } = req as Request & { prisma: PrismaClient };
      const user = req.user!;

      // Export user's session data (decrypted)
      const sessions = await prisma.userSession.findMany({
        where: { userId: user.id },
        select: {
          id: true,
          loginTime: true,
          logoutTime: true,
          duration: true,
          activeDuration: true,
          distanceKm: true,
          isActive: true,
          correctedBy: true,
          correctionReason: true,
          // Note: Sensitive fields are encrypted and won't be exported
        },
      });

      // Export user consents
      const consents = await prisma.userConsent.findMany({
        where: { userId: user.id },
        select: {
          consentType: true,
          consented: true,
          consentedAt: true,
          revokedAt: true,
          consentVersion: true,
        },
      });

      // Audit log the export
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          action: 'gdpr:data_exported',
          resource: 'user_data',
          severity: 'HIGH',
          details: {
            exportType: 'gdpr_data_export',
            sessionCount: sessions.length,
            consentCount: consents.length,
          },
          ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || '',
        },
      });

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        sessions,
        consents,
        exportDate: new Date().toISOString(),
        note: 'Sensitive location and device data is not included in this export for privacy reasons.',
      });
    } catch (error) {
      console.error('Error exporting user data:', error);
      res.status(500).json({ error: 'Failed to export user data' });
    }
  }
);

// Get consent requirements (for frontend)
router.get('/requirements',
  async (req: Request, res: Response) => {
    // Return current consent requirements and versions
    res.json({
      requirements: {
        geo_location: {
          version: '1.0',
          required: false, // Optional but recommended for work tracking
          description: 'Location tracking for work session start/end points',
        },
        device_tracking: {
          version: '1.0',
          required: true, // Required for security and work tracking
          description: 'Device and browser information for session security',
        },
        data_processing: {
          version: '1.0',
          required: true, // Required to use the application
          description: 'Processing of work session data for time tracking',
        },
      },
    });
  }
);

export default router;
