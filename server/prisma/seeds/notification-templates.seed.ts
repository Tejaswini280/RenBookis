import { PrismaClient } from '@prisma/client';

export async function seedNotificationTemplates(prisma: PrismaClient, companyId: string) {
  console.log('📧 Seeding notification templates...');

  const templates = [
    {
      name: 'Expense Submitted',
      type: 'in_app' as const,
      subject: null,
      content: 'Your expense for {{amount}} ({{description}}) has been submitted and is pending approval.',
      variables: {
        amount: 'Expense amount',
        description: 'Expense description',
        employeeName: 'Employee name',
        category: 'Expense category'
      },
      isActive: true
    },
    {
      name: 'Expense Approved',
      type: 'in_app' as const,
      subject: null,
      content: 'Your expense for {{amount}} has been approved by {{approverName}}.',
      variables: {
        amount: 'Expense amount',
        approverName: 'Approver name',
        description: 'Expense description'
      },
      isActive: true
    },
    {
      name: 'Expense Rejected',
      type: 'in_app' as const,
      subject: null,
      content: 'Your expense for {{amount}} has been rejected. Reason: {{reason}}',
      variables: {
        amount: 'Expense amount',
        reason: 'Rejection reason',
        approverName: 'Approver name'
      },
      isActive: true
    },
    {
      name: 'Invoice Overdue',
      type: 'email' as const,
      subject: 'Invoice {{invoiceNumber}} is Overdue',
      content: 'Dear {{clientName}},\n\nYour invoice {{invoiceNumber}} for {{amount}} is now overdue. Please arrange payment at your earliest convenience.\n\nThank you for your business.',
      variables: {
        clientName: 'Client name',
        invoiceNumber: 'Invoice number',
        amount: 'Invoice amount',
        dueDate: 'Due date'
      },
      isActive: true
    },
    {
      name: 'Weekly Expense Summary',
      type: 'email' as const,
      subject: 'Weekly Expense Summary - {{weekStart}} to {{weekEnd}}',
      content: 'Dear {{recipientName}},\n\nHere is your weekly expense summary:\n\nTotal Expenses: {{totalAmount}}\nApproved: {{approvedCount}}\nPending: {{pendingCount}}\nRejected: {{rejectedCount}}\n\nView details in your dashboard.',
      variables: {
        recipientName: 'Recipient name',
        weekStart: 'Week start date',
        weekEnd: 'Week end date',
        totalAmount: 'Total expense amount',
        approvedCount: 'Approved expense count',
        pendingCount: 'Pending expense count',
        rejectedCount: 'Rejected expense count'
      },
      isActive: true
    },
    {
      name: 'Project Milestone Reminder',
      type: 'in_app' as const,
      subject: null,
      content: 'Project "{{projectName}}" milestone "{{milestoneName}}" is due in {{daysRemaining}} days.',
      variables: {
        projectName: 'Project name',
        milestoneName: 'Milestone name',
        daysRemaining: 'Days until due',
        assigneeName: 'Assignee name'
      },
      isActive: true
    },
    {
      name: 'Budget Alert',
      type: 'in_app' as const,
      subject: null,
      content: 'Warning: {{departmentName}} has exceeded {{percentage}}% of its {{period}} budget.',
      variables: {
        departmentName: 'Department name',
        percentage: 'Budget percentage used',
        period: 'Budget period (monthly/quarterly/yearly)',
        amountOver: 'Amount over budget'
      },
      isActive: true
    },
    {
      name: 'Security Alert',
      type: 'email' as const,
      subject: 'Security Alert: {{alertType}}',
      content: 'Dear {{recipientName}},\n\nA security event has been detected: {{alertDescription}}\n\nTime: {{timestamp}}\nIP Address: {{ipAddress}}\n\nPlease review your account security settings.',
      variables: {
        recipientName: 'Recipient name',
        alertType: 'Type of security alert',
        alertDescription: 'Alert description',
        timestamp: 'Event timestamp',
        ipAddress: 'IP address'
      },
      isActive: true
    }
  ];

  // Delete existing notification templates for this company first
  await prisma.notificationTemplate.deleteMany({ where: { companyId } });

  await prisma.notificationTemplate.createMany({
    data: templates.map(template => ({
      ...template,
      companyId
    }))
  });

  console.log(`✅ Notification templates: created ${templates.length} templates`);
}
