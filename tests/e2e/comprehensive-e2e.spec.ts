import { test, expect } from '@playwright/test';
import { AuthHelper, ValidationHelper, TEST_USERS } from '../../QA/playwright/test-utils';

test.describe('Comprehensive E2E Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure we're logged in as superadmin for full access
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN);
  });

  test.describe('Dashboard', () => {
    test('should load dashboard with all components', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check main dashboard elements
      await expect(page.locator('h1')).toContainText('Dashboard');
      await expect(page.locator('[data-testid="stats-cards"]')).toBeVisible();

      // Check recent activity
      await expect(page.locator('[data-testid="recent-activity"]')).toBeVisible();

      // Check charts
      await expect(page.locator('[data-testid="dashboard-charts"]')).toBeVisible();

      // Check quick actions
      await expect(page.locator('[data-testid="quick-actions"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
      await ValidationHelper.expectNoConsoleErrors(page);
    });

    test('should navigate from dashboard quick actions', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Test navigation to expenses
      const addExpenseBtn = page.locator('[data-testid="quick-action-add-expense"]');
      if (await addExpenseBtn.isVisible()) {
        await addExpenseBtn.click();
        await expect(page).toHaveURL(/.*expenses/);
        await page.goBack();
      }

      // Test navigation to time tracking
      const logTimeBtn = page.locator('[data-testid="quick-action-log-time"]');
      if (await logTimeBtn.isVisible()) {
        await logTimeBtn.click();
        await expect(page).toHaveURL(/.*time-tracking/);
        await page.goBack();
      }
    });
  });

  test.describe('Expenses Management', () => {
    test('should load expenses page and display data', async ({ page }) => {
      await page.goto('/app/expenses');

      await expect(page.locator('h1')).toContainText('Expenses');
      await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();

      // Check filter controls
      await expect(page.locator('[data-testid="expense-filters"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should create new expense', async ({ page }) => {
      await page.goto('/app/expenses');

      // Click add expense button
      await page.click('[data-testid="add-expense-btn"]');

      // Fill expense form
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.fill('[data-testid="expense-description"]', 'Test expense');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');

      // Submit form
      await page.click('[data-testid="submit-expense-btn"]');

      // Verify success message
      await ValidationHelper.expectSuccessMessage(page, 'Expense created successfully');

      // Verify expense appears in list
      await expect(page.locator('[data-testid="expense-item"]').filter({ hasText: 'Test expense' })).toBeVisible();
    });

    test('should edit existing expense', async ({ page }) => {
      await page.goto('/app/expenses');

      // Find and click edit on first expense
      const editBtn = page.locator('[data-testid="expense-item"]').first().locator('[data-testid="edit-expense-btn"]');
      if (await editBtn.isVisible()) {
        await editBtn.click();

        // Modify expense
        await page.fill('[data-testid="expense-description"]', 'Updated test expense');

        // Submit changes
        await page.click('[data-testid="submit-expense-btn"]');

        // Verify success
        await ValidationHelper.expectSuccessMessage(page, 'Expense updated successfully');
      }
    });

    test('should delete expense', async ({ page }) => {
      await page.goto('/app/expenses');

      // Find expense to delete
      const expenseItem = page.locator('[data-testid="expense-item"]').filter({ hasText: 'Test expense' }).first();

      if (await expenseItem.isVisible()) {
        // Click delete button
        await expenseItem.locator('[data-testid="delete-expense-btn"]').click();

        // Confirm deletion
        await page.click('[data-testid="confirm-delete-btn"]');

        // Verify success
        await ValidationHelper.expectSuccessMessage(page, 'Expense deleted successfully');

        // Verify expense is removed
        await expect(expenseItem).not.toBeVisible();
      }
    });

    test('should filter expenses', async ({ page }) => {
      await page.goto('/app/expenses');

      // Test category filter
      await page.selectOption('[data-testid="category-filter"]', 'Office Supplies');
      await page.click('[data-testid="apply-filters-btn"]');

      // Verify filtered results
      const expenses = page.locator('[data-testid="expense-item"]');
      const count = await expenses.count();

      if (count > 0) {
        for (let i = 0; i < count; i++) {
          await expect(expenses.nth(i)).toContainText('Office Supplies');
        }
      }

      // Clear filters
      await page.click('[data-testid="clear-filters-btn"]');
    });
  });

  test.describe('Employee Management', () => {
    test('should load employees page', async ({ page }) => {
      await page.goto('/app/employees');

      await expect(page.locator('h1')).toContainText('Employees');
      await expect(page.locator('[data-testid="employees-table"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should create new employee', async ({ page }) => {
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Fill employee form
      await page.fill('[data-testid="employee-first-name"]', 'John');
      await page.fill('[data-testid="employee-last-name"]', 'Doe');
      await page.fill('[data-testid="employee-email"]', `john.doe${Date.now()}@test.com`);
      await page.selectOption('[data-testid="employee-role"]', 'Employee');

      await page.click('[data-testid="submit-employee-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Employee created successfully');
    });

    test('should view employee details', async ({ page }) => {
      await page.goto('/app/employees');

      // Click on first employee
      const employeeRow = page.locator('[data-testid="employee-row"]').first();
      if (await employeeRow.isVisible()) {
        await employeeRow.click();

        // Verify employee details modal/page
        await expect(page.locator('[data-testid="employee-details"]')).toBeVisible();
      }
    });
  });

  test.describe('Project Management', () => {
    test('should load projects page', async ({ page }) => {
      await page.goto('/app/projects');

      await expect(page.locator('h1')).toContainText('Projects');
      await expect(page.locator('[data-testid="projects-table"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should create new project', async ({ page }) => {
      await page.goto('/app/projects');

      await page.click('[data-testid="add-project-btn"]');

      // Fill project form
      await page.fill('[data-testid="project-name"]', `Test Project ${Date.now()}`);
      await page.fill('[data-testid="project-description"]', 'Test project description');
      await page.fill('[data-testid="project-budget"]', '50000');

      await page.click('[data-testid="submit-project-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Project created successfully');
    });
  });

  test.describe('Time Tracking', () => {
    test('should load time tracking page', async ({ page }) => {
      await page.goto('/app/time-tracking');

      await expect(page.locator('h1')).toContainText('Time Tracking');
      await expect(page.locator('[data-testid="time-entries-table"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should log time entry', async ({ page }) => {
      await page.goto('/app/time-tracking');

      await page.click('[data-testid="add-time-entry-btn"]');

      // Fill time entry form
      await page.selectOption('[data-testid="time-project"]', 'Test Project');
      await page.fill('[data-testid="time-hours"]', '2.5');
      await page.fill('[data-testid="time-description"]', 'Worked on feature implementation');

      await page.click('[data-testid="submit-time-entry-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Time entry logged successfully');
    });
  });

  test.describe('Reports', () => {
    test('should load reports page', async ({ page }) => {
      await page.goto('/app/reports');

      await expect(page.locator('h1')).toContainText('Reports');
      await expect(page.locator('[data-testid="reports-list"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should generate expense report', async ({ page }) => {
      await page.goto('/app/reports');

      // Select expense report
      await page.click('[data-testid="expense-report-btn"]');

      // Set date range
      await page.fill('[data-testid="report-start-date"]', '2024-01-01');
      await page.fill('[data-testid="report-end-date"]', '2024-12-31');

      // Generate report
      await page.click('[data-testid="generate-report-btn"]');

      // Verify report generation
      await expect(page.locator('[data-testid="report-results"]')).toBeVisible();
    });
  });

  test.describe('Billing & Finance', () => {
    test('should load billing page', async ({ page }) => {
      await page.goto('/app/billing');

      await expect(page.locator('h1')).toContainText('Billing');
      await expect(page.locator('[data-testid="invoices-table"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should create invoice', async ({ page }) => {
      await page.goto('/app/billing');

      await page.click('[data-testid="create-invoice-btn"]');

      // Fill invoice form
      await page.selectOption('[data-testid="invoice-client"]', 'Test Client');
      await page.fill('[data-testid="invoice-amount"]', '1500.00');
      await page.fill('[data-testid="invoice-description"]', 'Monthly services');

      await page.click('[data-testid="submit-invoice-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Invoice created successfully');
    });

    test('should load finance overview', async ({ page }) => {
      await page.goto('/app/finance');

      await expect(page.locator('h1')).toContainText('Finance');
      await expect(page.locator('[data-testid="finance-overview"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });
  });

  test.describe('Vendor Management', () => {
    test('should load vendors page', async ({ page }) => {
      await page.goto('/app/vendors');

      await expect(page.locator('h1')).toContainText('Vendors');
      await expect(page.locator('[data-testid="vendors-table"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should create new vendor', async ({ page }) => {
      await page.goto('/app/vendors');

      await page.click('[data-testid="add-vendor-btn"]');

      // Fill vendor form
      await page.fill('[data-testid="vendor-name"]', `Test Vendor ${Date.now()}`);
      await page.fill('[data-testid="vendor-email"]', `vendor${Date.now()}@test.com`);
      await page.fill('[data-testid="vendor-phone"]', '555-0123');

      await page.click('[data-testid="submit-vendor-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Vendor created successfully');
    });
  });

  test.describe('Bills Management', () => {
    test('should load bills page', async ({ page }) => {
      await page.goto('/app/bills');

      await expect(page.locator('h1')).toContainText('Bills');
      await expect(page.locator('[data-testid="bills-table"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });
  });

  test.describe('Super Admin Features', () => {
    test('should load superadmin page', async ({ page }) => {
      await page.goto('/app/superadmin');

      await expect(page.locator('h1')).toContainText('Super Admin');
      await expect(page.locator('[data-testid="superadmin-dashboard"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should access pricing management', async ({ page }) => {
      await page.goto('/app/superadmin/pricing');

      await expect(page.locator('h1')).toContainText('Pricing Management');
      await expect(page.locator('[data-testid="pricing-plans"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });
  });

  test.describe('Settings & Configuration', () => {
    test('should load settings page', async ({ page }) => {
      await page.goto('/app/settings');

      await expect(page.locator('h1')).toContainText('Settings');
      await expect(page.locator('[data-testid="settings-tabs"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should update notification preferences', async ({ page }) => {
      await page.goto('/app/settings');

      // Navigate to notifications tab
      await page.click('[data-testid="notifications-tab"]');

      // Toggle notification settings
      await page.check('[data-testid="email-notifications"]');

      // Save settings
      await page.click('[data-testid="save-settings-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Settings saved successfully');
    });
  });

  test.describe('RBAC Management', () => {
    test('should load RBAC management page', async ({ page }) => {
      await page.goto('/app/rbac');

      await expect(page.locator('h1')).toContainText('RBAC Management');
      await expect(page.locator('[data-testid="roles-table"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should create new role', async ({ page }) => {
      await page.goto('/app/rbac');

      await page.click('[data-testid="add-role-btn"]');

      // Fill role form
      await page.fill('[data-testid="role-name"]', `Test Role ${Date.now()}`);
      await page.fill('[data-testid="role-description"]', 'Test role description');

      // Select permissions
      await page.check('[data-testid="perm-expense-read"]');
      await page.check('[data-testid="perm-expense-create"]');

      await page.click('[data-testid="submit-role-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Role created successfully');
    });
  });

  test.describe('Advanced Features', () => {
    test('should load advanced analytics', async ({ page }) => {
      await page.goto('/app/advanced-analytics');

      await expect(page.locator('h1')).toContainText('Advanced Analytics');
      await expect(page.locator('[data-testid="analytics-dashboard"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should load anomalies detection', async ({ page }) => {
      await page.goto('/app/anomalies');

      await expect(page.locator('h1')).toContainText('Anomalies');
      await expect(page.locator('[data-testid="anomalies-list"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should load work tracking', async ({ page }) => {
      await page.goto('/app/work-tracking');

      await expect(page.locator('h1')).toContainText('Work Tracking');
      await expect(page.locator('[data-testid="work-sessions"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should load payroll management', async ({ page }) => {
      await page.goto('/app/payroll');

      await expect(page.locator('h1')).toContainText('Payroll');
      await expect(page.locator('[data-testid="payroll-dashboard"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });
  });

  test.describe('Integration Features', () => {
    test('should load integrations page', async ({ page }) => {
      await page.goto('/app/integrations');

      await expect(page.locator('h1')).toContainText('Integrations');
      await expect(page.locator('[data-testid="integrations-list"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should load bank integration', async ({ page }) => {
      await page.goto('/app/bank-integration');

      await expect(page.locator('h1')).toContainText('Bank Integration');
      await expect(page.locator('[data-testid="bank-accounts"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should load accounting sync', async ({ page }) => {
      await page.goto('/app/accounting-sync');

      await expect(page.locator('h1')).toContainText('Accounting Sync');
      await expect(page.locator('[data-testid="sync-status"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });
  });

  test.describe('Document Management', () => {
    test('should load documents page', async ({ page }) => {
      await page.goto('/app/documents');

      await expect(page.locator('h1')).toContainText('Documents');
      await expect(page.locator('[data-testid="documents-list"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should upload document', async ({ page }) => {
      await page.goto('/app/documents');

      // Click upload button
      await page.click('[data-testid="upload-document-btn"]');

      // Upload file
      await page.setInputFiles('[data-testid="file-input"]', {
        name: 'test-document.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('Test document content')
      });

      await page.click('[data-testid="submit-upload-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Document uploaded successfully');
    });
  });

  test.describe('Recurring Expenses', () => {
    test('should load recurring expenses page', async ({ page }) => {
      await page.goto('/app/recurring');

      await expect(page.locator('h1')).toContainText('Recurring Expenses');
      await expect(page.locator('[data-testid="recurring-expenses-table"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should create recurring expense', async ({ page }) => {
      await page.goto('/app/recurring');

      await page.click('[data-testid="add-recurring-btn"]');

      // Fill recurring expense form
      await page.fill('[data-testid="recurring-description"]', 'Monthly subscription');
      await page.fill('[data-testid="recurring-amount"]', '99.99');
      await page.selectOption('[data-testid="recurring-frequency"]', 'monthly');

      await page.click('[data-testid="submit-recurring-btn"]');

      await ValidationHelper.expectSuccessMessage(page, 'Recurring expense created successfully');
    });
  });

  test.describe('Multi-Company Features', () => {
    test('should load multi-company page', async ({ page }) => {
      await page.goto('/app/multi-company');

      await expect(page.locator('h1')).toContainText('Multi-Company');
      await expect(page.locator('[data-testid="companies-list"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });
  });

  test.describe('Security Features', () => {
    test('should load security page', async ({ page }) => {
      await page.goto('/app/security');

      await expect(page.locator('h1')).toContainText('Security');
      await expect(page.locator('[data-testid="security-dashboard"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });
  });

  test.describe('Navigation & UX', () => {
    test('should test sidebar navigation', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Test all main navigation items
      const navItems = [
        { selector: '[data-testid="nav-expenses"]', url: '/app/expenses', title: 'Expenses' },
        { selector: '[data-testid="nav-employees"]', url: '/app/employees', title: 'Employees' },
        { selector: '[data-testid="nav-projects"]', url: '/app/projects', title: 'Projects' },
        { selector: '[data-testid="nav-time-tracking"]', url: '/app/time-tracking', title: 'Time Tracking' },
        { selector: '[data-testid="nav-reports"]', url: '/app/reports', title: 'Reports' },
        { selector: '[data-testid="nav-billing"]', url: '/app/billing', title: 'Billing' },
        { selector: '[data-testid="nav-settings"]', url: '/app/settings', title: 'Settings' }
      ];

      for (const item of navItems) {
        await page.click(item.selector);
        await expect(page).toHaveURL(new RegExp(item.url));
        await expect(page.locator('h1')).toContainText(item.title);
      }
    });

    test('should test responsive design', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Test mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();

      // Test tablet viewport
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(page.locator('[data-testid="sidebar"]')).toBeVisible();

      // Test desktop viewport
      await page.setViewportSize({ width: 1920, height: 1080 });
      await expect(page.locator('[data-testid="sidebar"]')).toBeVisible();
    });

    test('should test breadcrumb navigation', async ({ page }) => {
      await page.goto('/app/expenses');

      // Navigate to expense details
      const expenseItem = page.locator('[data-testid="expense-item"]').first();
      if (await expenseItem.isVisible()) {
        await expenseItem.click();

        // Check breadcrumbs
        await expect(page.locator('[data-testid="breadcrumb"]')).toContainText('Expenses');
        await expect(page.locator('[data-testid="breadcrumb"]')).toContainText('Details');

        // Test breadcrumb navigation
        await page.click('[data-testid="breadcrumb-expenses"]');
        await expect(page).toHaveURL(/.*expenses/);
      }
    });
  });

  test.describe('Error Handling', () => {
    test('should handle network errors gracefully', async ({ page }) => {
      await page.goto('/app/expenses');

      // Simulate network failure
      await page.route('**/api/expenses**', route => route.abort());

      await page.reload();

      // Should show error state
      await expect(page.locator('[data-testid="error-state"]')).toBeVisible();

      // Should have retry option
      await expect(page.locator('[data-testid="retry-btn"]')).toBeVisible();
    });

    test('should handle 404 pages', async ({ page }) => {
      await page.goto('/app/non-existent-page');

      await expect(page.locator('h1')).toContainText('404');
      await expect(page.locator('[data-testid="back-to-dashboard-btn"]')).toBeVisible();
    });

    test('should handle unauthorized access', async ({ page }) => {
      // Logout and try to access protected page
      await AuthHelper.logout(page);

      await page.goto('/app/expenses');

      // Should redirect to login
      await expect(page).toHaveURL(/.*login/);
    });
  });

  test.describe('Performance', () => {
    test('should load pages within acceptable time', async ({ page }) => {
      const pages = [
        '/app/dashboard',
        '/app/expenses',
        '/app/employees',
        '/app/projects',
        '/app/reports'
      ];

      for (const pageUrl of pages) {
        const startTime = Date.now();
        await page.goto(pageUrl);
        await ValidationHelper.expectLoadingComplete(page);
        const loadTime = Date.now() - startTime;

        // Should load within 3 seconds
        expect(loadTime).toBeLessThan(3000);
      }
    });
  });
});
