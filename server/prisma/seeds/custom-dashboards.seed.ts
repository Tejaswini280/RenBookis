import { PrismaClient } from '@prisma/client';

export async function seedCustomDashboards(prisma: PrismaClient, companyId: string) {
  console.log('📊 Seeding custom dashboards...');

  const dashboards = [
    {
      name: 'Executive Overview',
      description: 'High-level business metrics and KPIs',
      layout: {
        type: 'grid',
        columns: 4,
        gap: 16
      },
      widgets: [
        {
          id: 'total_revenue',
          type: 'metric',
          title: 'Total Revenue',
          position: { x: 0, y: 0, w: 1, h: 1 },
          config: { format: 'currency', trend: true }
        },
        {
          id: 'active_projects',
          type: 'metric',
          title: 'Active Projects',
          position: { x: 1, y: 0, w: 1, h: 1 },
          config: { format: 'number', trend: true }
        },
        {
          id: 'employee_count',
          type: 'metric',
          title: 'Total Employees',
          position: { x: 2, y: 0, w: 1, h: 1 },
          config: { format: 'number', trend: false }
        },
        {
          id: 'pending_expenses',
          type: 'metric',
          title: 'Pending Approvals',
          position: { x: 3, y: 0, w: 1, h: 1 },
          config: { format: 'number', trend: true }
        },
        {
          id: 'revenue_chart',
          type: 'chart',
          title: 'Revenue Trend',
          position: { x: 0, y: 1, w: 2, h: 2 },
          config: { type: 'line', period: '6months' }
        },
        {
          id: 'expense_breakdown',
          type: 'chart',
          title: 'Expense Categories',
          position: { x: 2, y: 1, w: 2, h: 2 },
          config: { type: 'pie', showPercentages: true }
        }
      ],
      filters: {
        dateRange: 'last_6_months',
        departments: [],
        projects: []
      },
      permissions: {
        view: ['admin', 'manager', 'finance'],
        edit: ['admin', 'manager'],
        delete: ['admin']
      },
      isPublic: false,
      createdBy: 'system',
      category: 'executive'
    },
    {
      name: 'Finance Dashboard',
      description: 'Detailed financial metrics and expense tracking',
      layout: {
        type: 'masonry',
        columns: 3,
        gap: 20
      },
      widgets: [
        {
          id: 'monthly_expenses',
          type: 'metric',
          title: 'Monthly Expenses',
          position: { x: 0, y: 0, w: 1, h: 1 },
          config: { format: 'currency', trend: true }
        },
        {
          id: 'budget_utilization',
          type: 'metric',
          title: 'Budget Used',
          position: { x: 1, y: 0, w: 1, h: 1 },
          config: { format: 'percentage', trend: true }
        },
        {
          id: 'top_categories',
          type: 'table',
          title: 'Top Expense Categories',
          position: { x: 2, y: 0, w: 1, h: 2 },
          config: { limit: 10, sortBy: 'amount', sortOrder: 'desc' }
        },
        {
          id: 'expense_trends',
          type: 'chart',
          title: 'Expense Trends by Category',
          position: { x: 0, y: 1, w: 2, h: 2 },
          config: { type: 'bar', stacked: true, period: '12months' }
        }
      ],
      filters: {
        dateRange: 'current_year',
        categories: [],
        projects: []
      },
      permissions: {
        view: ['admin', 'finance', 'accountant'],
        edit: ['admin', 'finance'],
        delete: ['admin']
      },
      isPublic: false,
      createdBy: 'system',
      category: 'finance'
    }
  ];

  for (const dashboard of dashboards) {
    await prisma.customDashboard.create({
      data: {
        ...dashboard,
        companyId
      }
    });
  }

  console.log(`✅ Custom dashboards seeded: ${dashboards.length} dashboards`);
}
