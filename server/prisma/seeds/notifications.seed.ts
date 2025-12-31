import { PrismaClient } from '@prisma/client';

export async function seedNotifications(prisma: PrismaClient, companyId: string) {
  console.log('🔔 Seeding notifications...');

  const users = await prisma.user.findMany({ where: { companyId } });
  if (users.length === 0) {
    console.log('⚠️ No users found, skipping notification seeding');
    return;
  }

  const notifications: any[] = [];
  const types = ['system', 'project', 'financial', 'security', 'compliance', 'reminder'];
  const priorities = ['low', 'medium', 'high', 'urgent'];
  const statuses = ['unread', 'read', 'archived'];

  // Create 200-400 notifications across all users
  const totalNotifications = Math.floor(Math.random() * 201) + 200;

  for (let i = 0; i < totalNotifications; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const type = types[Math.floor(Math.random() * types.length)];
    const priority = priorities[Math.floor(Math.random() * priorities.length)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];

    let title, message, actionUrl;
    switch (type) {
      case 'system':
        title = 'System Maintenance';
        message = 'Scheduled maintenance will occur tonight from 2-4 AM EST.';
        actionUrl = '/settings/maintenance';
        break;
      case 'project':
        title = 'Project Deadline Approaching';
        message = 'Your project "Q4 Marketing Campaign" is due in 3 days.';
        actionUrl = '/projects/123';
        break;
      case 'financial':
        title = 'Invoice Overdue';
        message = 'Invoice #INV-2024-001 is 15 days overdue.';
        actionUrl = '/invoices/123';
        break;
      case 'security':
        title = 'Security Alert';
        message = 'Unusual login detected from a new device.';
        actionUrl = '/security/logs';
        break;
      case 'compliance':
        title = 'Compliance Reminder';
        message = 'Quarterly compliance report is due next week.';
        actionUrl = '/compliance/reports';
        break;
      case 'reminder':
        title = 'Meeting Reminder';
        message = 'Team standup in 15 minutes.';
        actionUrl = '/calendar';
        break;
      default:
        title = 'Notification';
        message = 'You have a new notification.';
        actionUrl = '/notifications';
    }

    const notificationTypes = ['email', 'in_app', 'sms', 'push'];
    const notificationStatuses = ['pending', 'sent', 'delivered', 'read', 'failed'];

    notifications.push({
      companyId,
      userId: user.id,
      type: notificationTypes[Math.floor(Math.random() * notificationTypes.length)],
      title,
      message,
      data: {
        actionUrl,
        category: type,
        source: 'system',
        correlationId: Math.random().toString(36).substr(2, 16),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      },
      priority: priorities[Math.floor(Math.random() * priorities.length)],
      status: notificationStatuses[Math.floor(Math.random() * notificationStatuses.length)],
      recipient: user.email || user.id
    });
  }

  if (notifications.length > 0) {
    await prisma.notification.createMany({
      data: notifications,
      skipDuplicates: true
    });
  }

  console.log(`✅ Notifications: created ${notifications.length} notification records`);
}