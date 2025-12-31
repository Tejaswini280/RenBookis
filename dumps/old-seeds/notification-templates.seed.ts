import { PrismaClient } from '@prisma/client';

export async function seedNotificationTemplates(prisma: PrismaClient) {
  console.log('🌱 Seeding notification templates...');

  // Get all companies
  const companies = await prisma.company.findMany();

  for (const company of companies) {
    const templates = [
      {
        name: 'Expense Submitted',
        type: 'email' as const,
        subject: 'New Expense Submitted: {{expenseDescription}}',
        content: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">New Expense Submitted</h2>
            <p style="color: #666; line-height: 1.6;">A new expense has been submitted for approval:</p>

            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">{{expenseDescription}}</h3>
              <p><strong>Amount:</strong> ${{expenseAmount}}</p>
              <p><strong>Category:</strong> {{expenseCategory}}</p>
              <p><strong>Submitted by:</strong> {{employeeName}}</p>
              <p><strong>Date:</strong> {{expenseDate}}</p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="{{approvalUrl}}" style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Review Expense</a>
            </div>

            <p style="color: #999; font-size: 12px;">
              This is an automated notification from RenBooks.
            </p>
          </div>
        `,
        variables: {
          expenseDescription: 'Description of the expense',
          expenseAmount: 'Amount of the expense',
          expenseCategory: 'Category of the expense',
          employeeName: 'Name of the employee',
          expenseDate: 'Date of the expense',
          approvalUrl: 'URL to approve/reject the expense'
        }
      },
      {
        name: 'Expense Approved',
        type: 'email' as const,
        subject: 'Expense Approved: {{expenseDescription}}',
        content: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #22c55e;">Expense Approved ✅</h2>
            <p style="color: #666; line-height: 1.6;">Your expense has been approved:</p>

            <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #22c55e;">
              <h3 style="margin-top: 0; color: #16a34a;">{{expenseDescription}}</h3>
              <p><strong>Amount:</strong> ${{expenseAmount}}</p>
              <p><strong>Category:</strong> {{expenseCategory}}</p>
              <p><strong>Approved by:</strong> {{approverName}}</p>
              <p><strong>Approval Date:</strong> {{approvalDate}}</p>
            </div>

            <p style="color: #999; font-size: 12px;">
              This is an automated notification from RenBooks.
            </p>
          </div>
        `,
        variables: {
          expenseDescription: 'Description of the expense',
          expenseAmount: 'Amount of the expense',
          expenseCategory: 'Category of the expense',
          approverName: 'Name of the approver',
          approvalDate: 'Date of approval'
        }
      },
      {
        name: 'Expense Rejected',
        type: 'email' as const,
        subject: 'Expense Rejected: {{expenseDescription}}',
        content: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #ef4444;">Expense Rejected</h2>
            <p style="color: #666; line-height: 1.6;">Your expense has been rejected:</p>

            <div style="background-color: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444;">
              <h3 style="margin-top: 0; color: #dc2626;">{{expenseDescription}}</h3>
              <p><strong>Amount:</strong> ${{expenseAmount}}</p>
              <p><strong>Category:</strong> {{expenseCategory}}</p>
              <p><strong>Rejected by:</strong> {{rejectorName}}</p>
              <p><strong>Reason:</strong> {{rejectionReason}}</p>
              <p><strong>Rejection Date:</strong> {{rejectionDate}}</p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="{{resubmitUrl}}" style="background-color: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Resubmit Expense</a>
            </div>

            <p style="color: #999; font-size: 12px;">
              This is an automated notification from RenBooks.
            </p>
          </div>
        `,
        variables: {
          expenseDescription: 'Description of the expense',
          expenseAmount: 'Amount of the expense',
          expenseCategory: 'Category of the expense',
          rejectorName: 'Name of the person who rejected',
          rejectionReason: 'Reason for rejection',
          rejectionDate: 'Date of rejection',
          resubmitUrl: 'URL to resubmit the expense'
        }
      },
      {
        name: 'Invoice Created',
        type: 'email' as const,
        subject: 'New Invoice Created: {{invoiceNumber}}',
        content: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">New Invoice Created</h2>
            <p style="color: #666; line-height: 1.6;">A new invoice has been created:</p>

            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">Invoice #{{invoiceNumber}}</h3>
              <p><strong>Client:</strong> {{clientName}}</p>
              <p><strong>Amount:</strong> ${{invoiceAmount}}</p>
              <p><strong>Due Date:</strong> {{dueDate}}</p>
              <p><strong>Status:</strong> {{invoiceStatus}}</p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="{{invoiceUrl}}" style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Invoice</a>
            </div>

            <p style="color: #999; font-size: 12px;">
              This is an automated notification from RenBooks.
            </p>
          </div>
        `,
        variables: {
          invoiceNumber: 'Invoice number',
          clientName: 'Name of the client',
          invoiceAmount: 'Total amount of the invoice',
          dueDate: 'Due date of the invoice',
          invoiceStatus: 'Status of the invoice',
          invoiceUrl: 'URL to view the invoice'
        }
      },
      {
        name: 'Leave Request Submitted',
        type: 'email' as const,
        subject: 'Leave Request Submitted by {{employeeName}}',
        content: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Leave Request Submitted</h2>
            <p style="color: #666; line-height: 1.6;">A new leave request has been submitted:</p>

            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">{{leaveType}} Request</h3>
              <p><strong>Employee:</strong> {{employeeName}}</p>
              <p><strong>Type:</strong> {{leaveType}}</p>
              <p><strong>Duration:</strong> {{startDate}} to {{endDate}} ({{daysCount}} days)</p>
              <p><strong>Reason:</strong> {{reason}}</p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="{{approvalUrl}}" style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Review Request</a>
            </div>

            <p style="color: #999; font-size: 12px;">
              This is an automated notification from RenBooks.
            </p>
          </div>
        `,
        variables: {
          employeeName: 'Name of the employee',
          leaveType: 'Type of leave (Annual, Sick, etc.)',
          startDate: 'Start date of leave',
          endDate: 'End date of leave',
          daysCount: 'Number of days',
          reason: 'Reason for leave',
          approvalUrl: 'URL to approve/reject the request'
        }
      },
      {
        name: 'Weekly Report Summary',
        type: 'email' as const,
        subject: 'Weekly Report Summary - {{companyName}}',
        content: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Weekly Report Summary</h2>
            <p style="color: #666; line-height: 1.6;">Here's your weekly summary for {{companyName}}:</p>

            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">📊 Key Metrics</h3>
              <ul style="list-style: none; padding: 0;">
                <li>💰 Expenses: ${{weeklyExpenses}} ({{expenseChange}}% from last week)</li>
                <li>📄 Invoices: ${{weeklyInvoices}} ({{invoiceChange}}% from last week)</li>
                <li>👥 Active Projects: {{activeProjects}}</li>
                <li>⏰ Hours Logged: {{hoursLogged}} hours</li>
              </ul>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="{{dashboardUrl}}" style="background-color: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Full Dashboard</a>
            </div>

            <p style="color: #999; font-size: 12px;">
              This is an automated weekly summary from RenBooks.
            </p>
          </div>
        `,
        variables: {
          companyName: 'Name of the company',
          weeklyExpenses: 'Total expenses this week',
          expenseChange: 'Percentage change from last week',
          weeklyInvoices: 'Total invoices this week',
          invoiceChange: 'Percentage change from last week',
          activeProjects: 'Number of active projects',
          hoursLogged: 'Total hours logged',
          dashboardUrl: 'URL to the full dashboard'
        }
      }
    ];

    for (const template of templates) {
      await prisma.notificationTemplate.upsert({
        where: {
          companyId_name: {
            companyId: company.id,
            name: template.name
          }
        },
        update: template,
        create: {
          ...template,
          companyId: company.id
        }
      });
    }
  }

  console.log('✅ Notification templates seeded successfully');
}
