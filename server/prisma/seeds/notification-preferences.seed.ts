import { PrismaClient } from '@prisma/client';

export async function seedNotificationPreferences(prisma: PrismaClient, companyId: string) {
  console.log('⚙️ Seeding notification preferences...');

  const users = await prisma.user.findMany({ where: { companyId } });
  if (users.length === 0) {
    console.log('⚠️ No users found, skipping notification preference seeding');
    return;
  }

  const notificationPreferences: any[] = [];
  const channels = ['email', 'in_app', 'sms', 'push'];
  const categories = ['system', 'project', 'financial', 'security', 'compliance', 'marketing'];

  const notificationTypes = [
    'expense_submitted', 'expense_approved', 'invoice_created', 'project_updated',
    'system_alert', 'security_event', 'compliance_reminder', 'report_generated'
  ];

  users.forEach(user => {
    notificationTypes.forEach(notificationType => {
      notificationPreferences.push({
        userId: user.id,
        companyId,
        notificationType,
        emailEnabled: Math.random() > 0.2, // 80% chance enabled
        inAppEnabled: Math.random() > 0.1, // 90% chance enabled
        smsEnabled: Math.random() > 0.7, // 30% chance enabled
        pushEnabled: Math.random() > 0.8, // 20% chance enabled
        frequency: ['immediate', 'daily', 'weekly', 'never'][Math.floor(Math.random() * 4)]
      });
    });
  });

  if (notificationPreferences.length > 0) {
    await prisma.notificationPreference.createMany({
      data: notificationPreferences,
      skipDuplicates: true
    });
  }

  console.log(`✅ Notification preferences: created ${notificationPreferences.length} preference records`);
}