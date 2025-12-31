import { Router, Request, Response } from 'express';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';
import nodemailer from 'nodemailer';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const router = Router();

// Email transporter configuration
const createEmailTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

// Secure HTML sanitization setup
const window = new JSDOM('').window;
const createDOMPurify = (DOMPurify as any).default || DOMPurify;
const purify = createDOMPurify(window);

// Secure template processing function to prevent XSS
const processTemplate = (template: string, variables: Record<string, any>) => {
  let processed = template;

  Object.entries(variables).forEach(([key, value]) => {
    // Sanitize variable content to prevent XSS
    const sanitizedValue = purify.sanitize(String(value), {
      ALLOWED_TAGS: [], // No HTML tags allowed in variables
      ALLOWED_ATTR: [], // No attributes allowed
      ALLOW_DATA_ATTR: false,
    });

    const regex = new RegExp(`{{${key}}}`, 'g');
    processed = processed.replace(regex, sanitizedValue);
  });

  return processed;
};

// Notification Service Class
class NotificationService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  // Send notification based on type
  async sendNotification(notificationData: {
    companyId: string;
    userId?: string;
    type: 'email' | 'in_app' | 'sms' | 'push';
    title: string;
    message: string;
    recipient: string;
    priority?: 'low' | 'normal' | 'high' | 'urgent';
    data?: any;
    templateId?: string;
  }) {
    try {
      // Check user preferences before sending
      if (notificationData.userId) {
        const preferences = await this.getUserPreferences(
          notificationData.userId,
          notificationData.type as any
        );

        if (!preferences.enabled) {
          return null; // User disabled this notification type
        }
      }

      // Create notification record
      const notification = await this.prisma.notification.create({
        data: {
          companyId: notificationData.companyId,
          userId: notificationData.userId,
          type: notificationData.type,
          title: notificationData.title,
          message: notificationData.message,
          recipient: notificationData.recipient,
          priority: notificationData.priority || 'normal',
          data: notificationData.data,
          templateId: notificationData.templateId,
        },
      });

      // Send notification based on type and capture delivery details
      let deliveryResult: any = null;
      switch (notificationData.type) {
        case 'email':
          deliveryResult = await this.sendEmail(notificationData);
          break;
        case 'sms':
          await this.sendSMS(notificationData);
          break;
        case 'push':
          await this.sendPush(notificationData);
          break;
        // in_app notifications are handled by the frontend
      }

      // Update notification status with delivery tracking
      const updateData: any = {
        status: deliveryResult?.rejected?.length > 0 ? 'failed' : 'sent',
        sentAt: new Date(),
        deliveryResult: deliveryResult ? JSON.stringify(deliveryResult) : null,
      };

      await this.prisma.notification.update({
        where: { id: notification.id },
        data: updateData,
      });

      return notification;
    } catch (error) {
      console.error('Failed to send notification:', error);

      // Mark as failed if there was an error
      if (notificationData.userId) {
        await this.prisma.notification.updateMany({
          where: {
            companyId: notificationData.companyId,
            userId: notificationData.userId,
            title: notificationData.title,
            status: 'pending',
          },
          data: { status: 'failed' },
        });
      }

      throw error;
    }
  }

  // Get user notification preferences
  async getUserPreferences(userId: string, notificationType: 'expense_submitted' | 'expense_approved' | 'expense_rejected' | 'invoice_created' | 'invoice_paid' | 'project_created' | 'leave_requested' | 'report_generated') {
    const preference = await this.prisma.notificationPreference.findFirst({
      where: {
        userId,
        notificationType,
      },
    });

    if (!preference) {
      // Return default preferences
      return {
        emailEnabled: true,
        inAppEnabled: true,
        smsEnabled: false,
        pushEnabled: false,
        frequency: 'immediate',
        enabled: true,
      };
    }

    return {
      emailEnabled: preference.emailEnabled,
      inAppEnabled: preference.inAppEnabled,
      smsEnabled: preference.smsEnabled,
      pushEnabled: preference.pushEnabled,
      frequency: preference.frequency,
      enabled: true, // If preference exists, it's enabled
    };
  }

  // Send email notification
  private async sendEmail(notificationData: any) {
    const transporter = createEmailTransporter();

    const mailOptions = {
      from: process.env.SMTP_USER,
      to: notificationData.recipient,
      subject: notificationData.title,
      html: this.formatEmailContent(notificationData),

      // Delivery tracking headers
      headers: {
        'X-Notification-ID': notificationData.id,
        'Return-Path': process.env.BOUNCE_EMAIL || process.env.SMTP_USER || '',
        'List-Unsubscribe': `<${process.env.UNSUBSCRIBE_URL || 'mailto:' + (process.env.SMTP_USER || '')}>`,
      },

      // SMTP Delivery Status Notifications (DSN)
      dsn: {
        success: true,  // Request success notifications
        failure: true,  // Request failure notifications
        delay: true,    // Request delay notifications
        ret: 'HDRS' as const,  // Return full headers on delivery status
      },
    };

    const result = (await transporter.sendMail(mailOptions)) as any;

    // Return detailed email result for tracking
    return {
      messageId: result.messageId,
      accepted: result.accepted,
      rejected: result.rejected,
      pending: result.pending,
      response: result.response,
    };
  }

  // Send SMS notification (placeholder - would integrate with SMS service)
  private async sendSMS(notificationData: any) {
    // Placeholder for SMS integration (e.g., Twilio, AWS SNS)
    console.log('SMS notification would be sent:', notificationData);
  }

  // Send push notification (placeholder - would integrate with push service)
  private async sendPush(notificationData: any) {
    // Placeholder for push notification service
    console.log('Push notification would be sent:', notificationData);
  }

  // Format email content
  private formatEmailContent(notificationData: any): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">${notificationData.title}</h2>
        <p style="color: #666; line-height: 1.6;">${notificationData.message}</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px;">
          This notification was sent by RenBooks. You can manage your notification preferences in your account settings.
        </p>
      </div>
    `;
  }

  // Create notification from template
  async createFromTemplate(
    templateId: string,
    companyId: string,
    variables: Record<string, any>,
    recipients: string[]
  ) {
const template = await this.prisma.notificationTemplate.findFirst({
      where: { id: templateId, companyId, isActive: true },
    });

    if (!template) {
      throw new Error('Template not found or inactive');
    }

    // Replace variables in content using secure template processing
    let {content} = template;
    let subject = template.subject || '';

    content = processTemplate(content, variables);
    subject = processTemplate(subject, variables);

    const notifications = [];

    for (const recipient of recipients) {
      const notification = await this.sendNotification({
        companyId,
        type: template.type as any,
        title: subject || 'Notification',
        message: content,
        recipient,
        templateId,
      });
      notifications.push(notification);
    }

    return notifications;
  }

  // Bulk notification creation
  async createBulkNotifications(notifications: Array<{
    companyId: string;
    userId?: string;
    type: 'email' | 'in_app' | 'sms' | 'push';
    title: string;
    message: string;
    recipient: string;
    priority?: 'low' | 'normal' | 'high' | 'urgent';
  }>) {
    const createdNotifications = [];

    for (const notification of notifications) {
      const created = await this.sendNotification(notification);
      createdNotifications.push(created);
    }

    return createdNotifications;
  }
}

// Initialize notification service
let notificationService: NotificationService;

// Middleware to initialize notification service
const initNotificationService = (req: Request, res: Response, next: any) => {
  if (!notificationService) {
    const { prisma } = req as any;
    notificationService = new NotificationService(prisma);
  }
  next();
};

// Routes

// GET /api/notifications - Get user notifications
router.get('/', authMiddleware(), initNotificationService, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id: userId, companyId } = req.user as { id: string; companyId: string };
    const { page = 1, limit = 20, type, status, unreadOnly } = req.query as any;

    const pageNum = parseInt(page, 10);
    const limitNum = Math.min(parseInt(limit, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {
      companyId,
      userId,
    };

    if (type) where.type = type;
    if (status) where.status = status;
    if (unreadOnly === 'true') where.readAt = null;

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.notification.count({ where }),
    ]);

    res.json({
      notifications,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Failed to fetch notifications:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// POST /api/notifications - Create notification
router.post('/', authMiddleware(), initNotificationService, async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const notificationData = { ...req.body, companyId };

    const notification = await notificationService.sendNotification(notificationData);
    res.json(notification);
  } catch (error) {
    console.error('Failed to create notification:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to create notification' });
  }
});

// POST /api/notifications/bulk - Create bulk notifications
router.post('/bulk', authMiddleware(), initNotificationService, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };
    const { notifications } = req.body;

    if (!Array.isArray(notifications)) {
      return res.status(400).json({ error: 'Notifications must be an array' });
    }

    const notificationsWithCompanyId = notifications.map(n => ({ ...n, companyId }));
    const createdNotifications = await notificationService.createBulkNotifications(notificationsWithCompanyId);

    res.json({ created: createdNotifications.length, notifications: createdNotifications });
  } catch (error) {
    console.error('Failed to create bulk notifications:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to create bulk notifications' });
  }
});

// PUT /api/notifications/:id/read - Mark notification as read
router.put('/:id/read', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id: userId, companyId } = req.user as { id: string; companyId: string };
    const { id } = req.params;

    const notification = await prisma.notification.findFirst({
      where: { id, userId, companyId },
    });

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { status: 'read', readAt: new Date() },
    });

    res.json(updated);
  } catch (error) {
    console.error('Failed to mark notification as read:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// DELETE /api/notifications/:id - Delete notification
router.delete('/:id', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id: userId, companyId } = req.user as { id: string; companyId: string };
    const { id } = req.params;

    const notification = await prisma.notification.findFirst({
      where: { id, userId, companyId },
    });

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    await prisma.notification.delete({ where: { id } });
    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    console.error('Failed to delete notification:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to delete notification' });
  }
});

// GET /api/notifications/preferences - Get user notification preferences
router.get('/preferences', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id: userId, companyId } = req.user as { id: string; companyId: string };

    const preferences = await prisma.notificationPreference.findMany({
      where: { userId, companyId },
    });

    // Return default preferences for types that don't exist
    const defaultPreferences = {
      expense_submitted: { emailEnabled: true, inAppEnabled: true, smsEnabled: false, pushEnabled: false, frequency: 'immediate' },
      expense_approved: { emailEnabled: true, inAppEnabled: true, smsEnabled: false, pushEnabled: false, frequency: 'immediate' },
      expense_rejected: { emailEnabled: true, inAppEnabled: true, smsEnabled: false, pushEnabled: false, frequency: 'immediate' },
      invoice_created: { emailEnabled: true, inAppEnabled: true, smsEnabled: false, pushEnabled: false, frequency: 'immediate' },
      invoice_paid: { emailEnabled: true, inAppEnabled: true, smsEnabled: false, pushEnabled: false, frequency: 'immediate' },
      project_created: { emailEnabled: false, inAppEnabled: true, smsEnabled: false, pushEnabled: false, frequency: 'daily' },
      leave_requested: { emailEnabled: true, inAppEnabled: true, smsEnabled: false, pushEnabled: false, frequency: 'immediate' },
      report_generated: { emailEnabled: true, inAppEnabled: false, smsEnabled: false, pushEnabled: false, frequency: 'weekly' },
    };

    const result = Object.entries(defaultPreferences).map(([type, defaults]) => {
      const existing = preferences.find((p: any) => p.notificationType === type);
      return {
        type,
        ...defaults,
        ...(existing && {
          emailEnabled: existing.emailEnabled,
          inAppEnabled: existing.inAppEnabled,
          smsEnabled: existing.smsEnabled,
          pushEnabled: existing.pushEnabled,
          frequency: existing.frequency,
        }),
      };
    });

    res.json({ preferences: result });
  } catch (error) {
    console.error('Failed to fetch notification preferences:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch notification preferences' });
  }
});

// PUT /api/notifications/preferences - Update user notification preferences
router.put('/preferences', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id: userId, companyId } = req.user as { id: string; companyId: string };
    const { preferences } = req.body;

    if (!Array.isArray(preferences)) {
      return res.status(400).json({ error: 'Preferences must be an array' });
    }

    const updatedPreferences = [];

    for (const pref of preferences) {
      const updated = await prisma.notificationPreference.upsert({
        where: {
          userId_notificationType: {
            userId,
            notificationType: pref.type,
          },
        },
        update: {
          emailEnabled: pref.emailEnabled,
          inAppEnabled: pref.inAppEnabled,
          smsEnabled: pref.smsEnabled,
          pushEnabled: pref.pushEnabled,
          frequency: pref.frequency,
        },
        create: {
          userId,
          companyId,
          notificationType: pref.type,
          emailEnabled: pref.emailEnabled,
          inAppEnabled: pref.inAppEnabled,
          smsEnabled: pref.smsEnabled,
          pushEnabled: pref.pushEnabled,
          frequency: pref.frequency,
        },
      });
      updatedPreferences.push(updated);
    }

    res.json({ preferences: updatedPreferences });
  } catch (error) {
    console.error('Failed to update notification preferences:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to update notification preferences' });
  }
});

// GET /api/notifications/templates - Get notification templates
router.get('/templates', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };

    const templates = await prisma.notificationTemplate.findMany({
      where: { companyId, isActive: true },
      orderBy: { name: 'asc' },
    });

    res.json({ templates });
  } catch (error) {
    console.error('Failed to fetch notification templates:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch notification templates' });
  }
});

// POST /api/notifications/templates - Create notification template
router.post('/templates', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const user = req.user as {
      companyId: string;
      role: string;
      isSuperAdmin: boolean;
      permissions: string[];
    };

    // Permission check: Only SuperAdmin, Admin, or users with template management permissions
    const hasTemplatePermission = user.isSuperAdmin ||
      user.role === 'SuperAdmin' ||
      user.role === 'Admin' ||
      user.permissions.includes('notifications:templates:create') ||
      user.permissions.includes('notifications:*') ||
      user.permissions.includes('*');

    if (!hasTemplatePermission) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient permissions to create notification templates'
      });
    }

    const { companyId } = user;
    const { name, type, subject, content, variables } = req.body;

    const template = await prisma.notificationTemplate.create({
      data: {
        companyId,
        name,
        type,
        subject,
        content,
        variables,
      },
    });

    res.json(template);
  } catch (error) {
    console.error('Failed to create notification template:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to create notification template' });
  }
});

// POST /api/notifications/send-template - Send notification using template
router.post('/send-template', authMiddleware(), initNotificationService, async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { templateId, variables, recipients } = req.body;

    const notifications = await notificationService.createFromTemplate(
      templateId,
      companyId,
      variables,
      recipients
    );

    res.json({ sent: notifications.length, notifications });
  } catch (error) {
    console.error('Failed to send template notification:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to send template notification' });
  }
});

// GET /api/notifications/stats - Get notification statistics
router.get('/stats', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };

    const [
      totalNotifications,
      unreadCount,
      sentToday,
      failedCount,
      typeBreakdown,
    ] = await Promise.all([
      prisma.notification.count({ where: { companyId } }),
      prisma.notification.count({ where: { companyId, readAt: null } }),
      prisma.notification.count({
        where: {
          companyId,
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
      prisma.notification.count({ where: { companyId, status: 'failed' } }),
      prisma.notification.groupBy({
        by: ['type'],
        where: { companyId },
        _count: true,
      }),
    ]);

    res.json({
      stats: {
        total: totalNotifications,
        unread: unreadCount,
        sentToday,
        failed: failedCount,
        typeBreakdown: typeBreakdown.map((item: any) => ({
          type: item.type,
          count: item._count,
        })),
      },
    });
  } catch (error) {
    console.error('Failed to fetch notification stats:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch notification stats' });
  }
});

export default router;
