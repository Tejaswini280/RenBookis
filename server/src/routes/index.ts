// Import all route modules
import authRouter from './auth.js';
import sessionsRouter from './sessions.js';
import consentRouter from './consent.js';
import geoMonitoringRouter from './geo-monitoring.js';
import expensesRouter from './expenses.js';
import recurringRouter from './expenses.recurring.js';
import filesRouter from './files.js';
import reportsRouter from './reports.js';
import ocrRouter from './ocr.js';
import employeesRouter from './employees.js';
import benefitsRouter from './benefits.js';
import billingRouter from './billing.js';
import billingPaymentsRouter from './billing.payments.js';
import agingRouter from './aging.js';
import analyticsRouter from './analytics.js';
import companiesRouter from './companies.js';
import bankRouter from './bank.js';
import reconcileRouter from './reconcile.js';
import accountingSyncRouter from './accounting.sync.js';
import usersRouter from './users.js';
import projectsRouter from './projects.js';
import timeRouter from './time.js';
import rateCardsRouter from './ratecards.js';
import searchRouter from './search.js';
import vendorsRouter from './vendors.js';
import billsRouter from './bills.js';
import budgetsRouter from './budgets.js';
import aiProjectManagementRouter from './ai-project-management.js';
import projectTemplatesRouter from './project-templates.js';
import workflowsRouter from './workflows.js';
import integrationsRouter from './integrations.js';
import predictiveAnalyticsRouter from './predictive-analytics.js';
import complianceRouter from './compliance.js';
import notificationsRouter from './notifications.js';
import rbacRouter from './rbac.js';
import performanceRouter from './performance.js';
import securityRouter from './security.js';
import aiCategorizationRouter from './ai-categorization.js';
import bankIntegrationRouter from './bank-integration.js';
import advancedAnalyticsRouter from './advanced-analytics.js';
import currencyRouter from './currency.js';
import superadminRouter from './superadmin.js';
import multiCompanyRouter from './multi-company.js';
import devRouter from './dev.js';

export function registerRoutes(app: any) {
  // Health check endpoint
  app.get('/api/health', async (req: any, res: any) => {
    try {
      // Simple health check - verify database connectivity
      await req.prisma.$queryRaw`SELECT 1`;
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          database: 'connected',
          api: 'running'
        }
      });
    } catch (error) {
      res.status(503).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: 'Database connection failed'
      });
    }
  });

  // Authentication and user management
  app.use('/api/auth', authRouter);
  app.use('/api/sessions', sessionsRouter);
  app.use('/api/consent', consentRouter);
  app.use('/api/geo-monitoring', geoMonitoringRouter);
  app.use('/api/users', usersRouter);

  // Financial management
  app.use('/api/expenses', expensesRouter);
  app.use('/api/expenses/recurring', recurringRouter);
  app.use('/api/billing', billingRouter);
  app.use('/api/billing', billingPaymentsRouter);
  app.use('/api/aging', agingRouter);
  app.use('/api/bank', bankRouter);
  app.use('/api/reconcile', reconcileRouter);
  app.use('/api/accounting', accountingSyncRouter);
  app.use('/api/vendors', vendorsRouter);
  app.use('/api/bills', billsRouter);
  app.use('/api/budgets', budgetsRouter);
  app.use('/api/currency', currencyRouter);

  // Analytics and reporting
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/advanced-analytics', advancedAnalyticsRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/predictive-analytics', predictiveAnalyticsRouter);

  // Human resources
  app.use('/api/employees', employeesRouter);
  app.use('/api/benefits', benefitsRouter);

  // Project management
  app.use('/api/projects', projectsRouter);
  app.use('/api/time', timeRouter);
  app.use('/api/ratecards', rateCardsRouter);
  app.use('/api/ai/project-management', aiProjectManagementRouter);
  app.use('/api/project-templates', projectTemplatesRouter);
  app.use('/api/workflows', workflowsRouter);

  // Integrations and APIs
  app.use('/api/integrations', integrationsRouter);
  app.use('/api/bank', bankIntegrationRouter);

  // Compliance and security
  app.use('/api/compliance', complianceRouter);
  app.use('/api/security', securityRouter);
  app.use('/api/rbac', rbacRouter);

  // Communication
  app.use('/api/notifications', notificationsRouter);

  // AI features
  app.use('/api/ai', aiCategorizationRouter);

  // File management
  app.use('/api/files', filesRouter);
  app.use('/api/ocr', ocrRouter);

  // Search
  app.use('/api/search', searchRouter);

  // Company management
  app.use('/api/companies', companiesRouter);

  // Performance monitoring
  app.use('/api/performance', performanceRouter);

  // Superadmin routes
  app.use('/api/superadmin', superadminRouter);

  // Multi-company routes
  app.use('/api/multi-company', multiCompanyRouter);

  // Development routes
  app.use('/api/dev', devRouter);

  // Backward compatibility routes
  app.use('/api/payroll', (req: any, res: any, next: any) => {
    req.url = '/payroll' + req.url;
    employeesRouter(req, res, next);
  });

  app.use('/api/direct-deposit', (req: any, res: any, next: any) => {
    req.url = '/direct-deposit' + req.url;
    employeesRouter(req, res, next);
  });

  app.use('/api/work-tracking-summary', (req: any, res: any, next: any) => {
    req.url = '/work-tracking-summary' + req.url;
    employeesRouter(req, res, next);
  });

  // Deprecated route redirect for backward compatibility
  app.use('/api/recurring-expenses', (req: any, res: any) => {
    const redirected = `/api/expenses/recurring${req.url || ''}`;
    res.redirect(301, redirected);
  });
}
