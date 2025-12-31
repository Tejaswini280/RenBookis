import { PrismaClient } from '@prisma/client';

export async function seedScheduledReports(prisma: PrismaClient, companyId: string) {
  console.log('📊 Seeding scheduled reports...');

  const reportConfigurations = await prisma.reportConfiguration.findMany({ where: { companyId } });
  const users = await prisma.user.findMany({ where: { companyId } });

  if (reportConfigurations.length === 0 || users.length === 0) {
    console.log('⚠️ No report configurations or users found, skipping scheduled report seeding');
    return;
  }

  const scheduledReports: any[] = [];
  const reportTypes = [
    'financial_summary', 'project_status', 'time_tracking', 'expense_report',
    'compliance_audit', 'user_activity', 'system_performance', 'budget_variance'
  ];

  const frequencies = ['daily', 'weekly', 'monthly', 'quarterly'];
  const formats = ['pdf', 'excel', 'csv', 'html'];

  reportConfigurations.forEach(reportConfig => {
    // Create 1-3 scheduled reports per report configuration
    const numReports = Math.floor(Math.random() * 3) + 1;

    for (let i = 0; i < numReports; i++) {
      const frequency = frequencies[Math.floor(Math.random() * frequencies.length)];
      const now = new Date();

      let nextRun, lastRun;
      switch (frequency) {
        case 'daily':
          nextRun = new Date(now.getTime() + 24 * 60 * 60 * 1000);
          lastRun = new Date(now.getTime() - Math.random() * 24 * 60 * 60 * 1000);
          break;
        case 'weekly':
          nextRun = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          lastRun = new Date(now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000);
          break;
        case 'monthly':
          nextRun = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
          lastRun = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
          break;
        case 'quarterly':
          nextRun = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
          lastRun = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
          break;
      }

      // Get some random users as recipients
      const numRecipients = Math.floor(Math.random() * 3) + 1; // 1-3 recipients
      const recipients = users
        .sort(() => Math.random() - 0.5)
        .slice(0, numRecipients)
        .map(user => user.email)
        .filter(email => email); // Filter out any null emails

      scheduledReports.push({
        reportId: reportConfig.id,
        companyId,
        frequency,
        recipients,
        format: formats[Math.floor(Math.random() * formats.length)],
        enabled: Math.random() > 0.2, // 80% enabled
        nextRun,
        lastRun
      });
    }
  });

  if (scheduledReports.length > 0) {
    await prisma.scheduledReport.createMany({
      data: scheduledReports,
      skipDuplicates: true
    });
  }

  console.log(`✅ Scheduled reports: created ${scheduledReports.length} scheduled report records`);
}