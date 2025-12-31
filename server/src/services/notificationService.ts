import nodemailer from 'nodemailer';
import { WebClient } from '@slack/web-api';
import { Client } from '@microsoft/microsoft-graph-client';
import { prisma } from '../config/prisma.js';
import axios from 'axios';

interface NotificationConfig {
  email: {
    enabled: boolean;
    smtp: {
      host: string;
      port: number;
      secure: boolean;
      auth: {
        user: string;
        pass: string;
      };
    };
    from: string;
  };
  slack: {
    enabled: boolean;
    token: string;
    defaultChannel: string;
  };
  teams: {
    enabled: boolean;
    tenantId: string;
    clientId: string;
    clientSecret: string;
    defaultChannel: string;
  };
}

interface NotificationPayload {
  type: 'timeline_event' | 'hr_action' | 'compliance_alert' | 'deadline_reminder';
  title: string;
  message: string;
  recipients: string[];
  metadata?: Record<string, any>;
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

export class NotificationService {
  private static config: NotificationConfig = {
    email: {
      enabled: process.env.EMAIL_ENABLED === 'true',
      smtp: {
        host: process.env.SMTP_HOST || '',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER || '',
          pass: process.env.SMTP_PASS || '',
        },
      },
      from: process.env.EMAIL_FROM || 'noreply@renbooks.com',
    },
    slack: {
      enabled: process.env.SLACK_ENABLED === 'true',
      token: process.env.SLACK_TOKEN || '',
      defaultChannel: process.env.SLACK_DEFAULT_CHANNEL || '#hr-notifications',
    },
    teams: {
      enabled: process.env.TEAMS_ENABLED === 'true',
      tenantId: process.env.TEAMS_TENANT_ID || '',
      clientId: process.env.TEAMS_CLIENT_ID || '',
      clientSecret: process.env.TEAMS_CLIENT_SECRET || '',
      defaultChannel: process.env.TEAMS_DEFAULT_CHANNEL || '',
    },
  };

  private static emailTransporter: nodemailer.Transporter | null = null;
  private static slackClient: WebClient | null = null;
  private static teamsClient: Client | null = null;

  /**
   * Initialize notification service
   */
  static async initialize(): Promise<void> {
    // Initialize email transporter
    if (this.config.email.enabled) {
      this.emailTransporter = nodemailer.createTransport(this.config.email.smtp);
    }

    // Initialize Slack client
    if (this.config.slack.enabled) {
      this.slackClient = new WebClient(this.config.slack.token);
    }

    // Initialize Teams client
    if (this.config.teams.enabled) {
      // Teams initialization would require OAuth flow - simplified for demo
      console.log('Teams integration initialized (requires OAuth implementation)');
    }
  }

  /**
   * Send notification through configured channels
   */
  static async sendNotification(payload: NotificationPayload): Promise<void> {
    const promises: Promise<void>[] = [];

    // Send email notifications
    if (this.config.email.enabled && payload.recipients.length > 0) {
      promises.push(this.sendEmailNotification(payload));
    }

    // Send Slack notifications
    if (this.config.slack.enabled) {
      promises.push(this.sendSlackNotification(payload));
    }

    // Send Teams notifications
    if (this.config.teams.enabled) {
      promises.push(this.sendTeamsNotification(payload));
    }

    // Store notification in database for audit trail
    promises.push(this.storeNotification(payload));

    await Promise.allSettled(promises);
  }

  /**
   * Send timeline event notifications
   */
  static async notifyTimelineEvent(
    companyId: string,
    employeeId: string,
    eventType: string,
    eventTitle: string,
    eventDescription: string,
    isImportant: boolean = false
  ): Promise<void> {
    // Get HR managers and relevant stakeholders
    const stakeholders = await this.getTimelineStakeholders(companyId, employeeId, eventType);

    if (stakeholders.length === 0) return;

    const priority = isImportant ? 'high' : 'medium';
    const title = `Timeline Event: ${eventTitle}`;
    const message = `${eventDescription}\n\nEvent Type: ${eventType}\nPriority: ${priority}`;

    await this.sendNotification({
      type: 'timeline_event',
      title,
      message,
      recipients: stakeholders,
      metadata: {
        companyId,
        employeeId,
        eventType,
        isImportant,
      },
      priority,
    });
  }

  /**
   * Send HR action notifications
   */
  static async notifyHRAction(
    companyId: string,
    action: string,
    details: string,
    affectedEmployees: string[],
    priority: 'low' | 'medium' | 'high' | 'urgent' = 'medium'
  ): Promise<void> {
    const stakeholders = await this.getHRStakeholders(companyId);

    const title = `HR Action: ${action}`;
    const message = `${details}\n\nAffected Employees: ${affectedEmployees.join(', ')}`;

    await this.sendNotification({
      type: 'hr_action',
      title,
      message,
      recipients: stakeholders,
      metadata: {
        companyId,
        action,
        affectedEmployees,
      },
      priority,
    });
  }

  /**
   * Send compliance alert notifications
   */
  static async notifyComplianceAlert(
    companyId: string,
    alertType: string,
    description: string,
    severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'
  ): Promise<void> {
    const stakeholders = await this.getComplianceStakeholders(companyId);

    const priority = severity === 'critical' ? 'urgent' : severity === 'high' ? 'high' : 'medium';
    const title = `Compliance Alert: ${alertType}`;
    const message = `${description}\n\nSeverity: ${severity}`;

    await this.sendNotification({
      type: 'compliance_alert',
      title,
      message,
      recipients: stakeholders,
      metadata: {
        companyId,
        alertType,
        severity,
      },
      priority,
    });
  }

  /**
   * Send deadline reminder notifications
   */
  static async notifyDeadlineReminder(
    companyId: string,
    deadlineType: string,
    description: string,
    dueDate: Date,
    assignees: string[]
  ): Promise<void> {
    const title = `Deadline Reminder: ${deadlineType}`;
    const message = `${description}\n\nDue Date: ${dueDate.toLocaleDateString()}`;

    await this.sendNotification({
      type: 'deadline_reminder',
      title,
      message,
      recipients: assignees,
      metadata: {
        companyId,
        deadlineType,
        dueDate: dueDate.toISOString(),
      },
      priority: 'medium',
    });
  }

  /**
   * Get stakeholders for timeline events
   */
  private static async getTimelineStakeholders(
    companyId: string,
    employeeId: string,
    eventType: string
  ): Promise<string[]> {
    const stakeholders: string[] = [];

    // Get employee's manager
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { manager: true },
    });

    if (employee?.manager?.email) {
      stakeholders.push(employee.manager.email);
    }

    // Get HR managers
    const hrUsers = await prisma.user.findMany({
      where: {
        companyId,
        role: { name: 'HR' },
        email: { not: null } as any,
      },
      select: { email: true },
    });

    stakeholders.push(...hrUsers.map(u => u.email!));

    // For important events, include admins
    if (['HIRED', 'TERMINATED', 'PROMOTED', 'SALARY_CHANGE'].includes(eventType)) {
      const adminUsers = await prisma.user.findMany({
        where: {
          companyId,
          role: { name: 'Admin' },
          email: { not: null } as any,
        },
        select: { email: true },
      });

      stakeholders.push(...adminUsers.map(u => u.email!));
    }

    return [...new Set(stakeholders)]; // Remove duplicates
  }

  /**
   * Get HR stakeholders
   */
  private static async getHRStakeholders(companyId: string): Promise<string[]> {
    const hrUsers = await prisma.user.findMany({
      where: {
        companyId,
        role: { name: { in: ['HR', 'Admin'] } },
        email: { not: null } as any,
      },
      select: { email: true },
    });

    return hrUsers.map(u => u.email!);
  }

  /**
   * Get compliance stakeholders
   */
  private static async getComplianceStakeholders(companyId: string): Promise<string[]> {
    const complianceUsers = await prisma.user.findMany({
      where: {
        companyId,
        userRoles: {
          some: {
            role: { name: 'compliance:manage' },
          },
        },
        email: { not: null } as any,
      },
      select: { email: true },
    });

    // If no specific compliance users, fall back to admins
    if (complianceUsers.length === 0) {
      const adminUsers = await prisma.user.findMany({
        where: {
          companyId,
          role: { name: 'Admin' },
         email: { not: null } as any,
        },
        select: { email: true },
      });
      return adminUsers.map(u => u.email!);
    }

    return complianceUsers.map(u => u.email!);
  }

  /**
   * Send email notification
   */
  private static async sendEmailNotification(payload: NotificationPayload): Promise<void> {
    if (!this.emailTransporter) return;

    try {
      const mailOptions = {
        from: this.config.email.from,
        to: payload.recipients.join(','),
        subject: payload.title,
        text: payload.message,
        html: this.generateEmailHTML(payload),
      };

      await this.emailTransporter.sendMail(mailOptions);
      console.log(`Email notification sent to ${payload.recipients.length} recipients`);
    } catch (error) {
      console.error('Failed to send email notification:', error);
    }
  }

  /**
   * Send Slack notification
   */
  private static async sendSlackNotification(payload: NotificationPayload): Promise<void> {
    if (!this.slackClient) return;

    try {
      const priorityEmoji = {
        low: '📝',
        medium: '📋',
        high: '⚠️',
        urgent: '🚨',
      };

      const message = `${priorityEmoji[payload.priority]} *${payload.title}*\n${payload.message}`;

      await this.slackClient.chat.postMessage({
        channel: this.config.slack.defaultChannel,
        text: message,
        mrkdwn: true,
      });

      console.log('Slack notification sent');
    } catch (error) {
      console.error('Failed to send Slack notification:', error);
    }
  }

  /**
   * Send Teams notification (simplified implementation)
   */
  private static async sendTeamsNotification(payload: NotificationPayload): Promise<void> {
    if (!this.config.teams.enabled) return;

    try {
      // Teams webhook implementation would go here
      // For now, just log the notification
      console.log('Teams notification would be sent:', payload.title);
    } catch (error) {
      console.error('Failed to send Teams notification:', error);
    }
  }

  /**
   * Store notification in database for audit trail
   */
  private static async storeNotification(payload: NotificationPayload): Promise<void> {
    try {
      await prisma.notification.create({
        data: {
          companyId: payload.metadata?.companyId,
          type: payload.type,
          title: payload.title,
          message: payload.message,
          recipient: payload.recipients[0],
          data: payload.metadata || {} as any,
          priority: payload.priority,
          sentAt: new Date(),
          status: 'sent',
        },
      });
    } catch (error) {
      console.error('Failed to store notification:', error);
    }
  }

  /**
   * Generate HTML email template
   */
  private static generateEmailHTML(payload: NotificationPayload): string {
    const priorityColors = {
      low: '#6b7280',
      medium: '#f59e0b',
      high: '#ef4444',
      urgent: '#dc2626',
    };

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${payload.title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f3f4f6; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; }
            .header { border-bottom: 3px solid ${priorityColors[payload.priority]}; padding-bottom: 20px; margin-bottom: 20px; }
            .title { color: ${priorityColors[payload.priority]}; font-size: 24px; margin: 0; }
            .message { line-height: 1.6; color: #374151; white-space: pre-line; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; }
            .priority { display: inline-block; padding: 4px 8px; background: ${priorityColors[payload.priority]}; color: white; border-radius: 4px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 class="title">${payload.title}</h1>
              <span class="priority">${payload.priority.toUpperCase()}</span>
            </div>
            <div class="message">${payload.message}</div>
            <div class="footer">
              <p>This notification was sent by RenBooks HR System.</p>
              <p>If you have any questions, please contact your HR department.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }
}
