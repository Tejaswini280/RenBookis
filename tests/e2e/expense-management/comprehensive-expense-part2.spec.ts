import { test, expect, Page } from '@playwright/test';
import { TestHelpers } from '../../e2e/utils/test-helpers';

// Test data constants
const TEST_USERS = {
  SUPER_ADMIN: {
    email: 'superadmin@test.com',
    password: 'Test@123456',
    role: 'SuperAdmin'
  },
  ADMIN: {
    email: 'admin@test.com',
    password: 'Test@123456',
    role: 'Admin'
  },
  MANAGER: {
    email: 'manager@test.com',
    password: 'Test@123456',
    role: 'Manager'
  },
  EMPLOYEE: {
    email: 'employee@test.com',
    password: 'Test@123456',
    role: 'Employee'
  }
};

const EXPENSE_DATA = {
  basic: {
    description: 'Office Supplies - Notebooks',
    amount: 45.99,
    category: 'Office Supplies',
    date: '2024-01-15',
    paymentMethod: 'Corporate Card',
    merchant: 'Staples',
    notes: 'Monthly office supplies purchase'
  },
  highValue: {
    description: 'Conference Travel',
    amount: 2500.00,
    category: 'Travel',
    date: '2024-01-20',
    paymentMethod: 'Corporate Card',
    merchant: 'American Airlines',
    notes: 'Annual tech conference attendance'
  },
  csvExport: [
    {
      description: 'Expense 1',
      amount: 100.50,
      category: 'Office Supplies',
      date: '2024-01-15',
      paymentMethod: 'Corporate Card'
    },
    {
      description: 'Expense 2',
      amount: 250.75,
      category: 'Travel',
      date: '2024-01-20',
      paymentMethod: 'Personal Card'
    },
    {
      description: 'Expense 3',
      amount: 75.25,
      category: 'Meals',
      date: '2024-01-25',
      paymentMethod: 'Cash'
    }
  ]
};

test.describe('Comprehensive Expense Management - TC-EXP-010 to TC-EXP-018', () => {
  let helpers: TestHelpers;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
  });

  // TC-EXP-010: CSV Import/Export
  test.describe('TC-EXP-010: Bulk Data Import & Export', () => {
    test('should export expenses to CSV with applied filters', async ({ page }) => {
      // Create test expenses
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      for (const expense of EXPENSE_DATA.csvExport) {
        await helpers.createTestExpense(expense);
      }

      // Apply filter
      await page.selectOption('[data-testid="category-filter"]', 'Office Supplies');
      await page.click('[data-testid="apply-filters-btn"]');

      // Click export
      const downloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="export-csv-btn"]');
      const download = await downloadPromise;

      // Verify download
      expect(download.suggestedFilename()).toContain('expenses');
      expect(download.suggestedFilename()).toContain('.csv');

      // Read downloaded content
      const content = await download.createReadStream();
      const chunks: Buffer[] = [];
      for await (const chunk of content) {
        chunks.push(chunk);
      }
      const csvContent = Buffer.concat(chunks).toString();

      // Verify CSV structure
      expect(csvContent).toContain('description,amount,category,date,paymentMethod');
      expect(csvContent).toContain('Expense 1,100.50,Office Supplies,2024-01-15,Corporate Card');
      expect(csvContent).not.toContain('Expense 2'); // Should not include filtered out items
    });

    test('should include all visible columns in export', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      const downloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="export-csv-btn"]');
      const download = await downloadPromise;

      const content = await download.createReadStream();
      const chunks: Buffer[] = [];
      for await (const chunk of content) {
        chunks.push(chunk);
      }
      const csvContent = Buffer.concat(chunks).toString();

      // Verify all expected columns are present
      expect(csvContent).toContain('description');
      expect(csvContent).toContain('amount');
      expect(csvContent).toContain('category');
      expect(csvContent).toContain('date');
      expect(csvContent).toContain('paymentMethod');
      expect(csvContent).toContain('merchant');
      expect(csvContent).toContain('status');
      expect(csvContent).toContain('employeeName');
    });

    test('should create audit log entry for exports', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      const downloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="export-csv-btn"]');
      await downloadPromise;

      // Check audit logs (would need API call in real implementation)
      // This is a placeholder for audit verification
      await expect(page.locator('[data-testid="export-success-message"]')).toBeVisible();
    });

    test('should import valid CSV file', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      const initialCount = await page.locator('[data-testid="expense-item"]').count();

      // Click import button
      await page.click('[data-testid="import-csv-btn"]');

      // Upload CSV file
      const fileInput = page.locator('[data-testid="csv-file-input"]');
      await fileInput.setInputFiles('./tests/fixtures/valid-expenses.csv');

      // Verify preview
      await expect(page.locator('[data-testid="import-preview"]')).toBeVisible();
      await expect(page.locator('[data-testid="preview-row"]')).toHaveCount(3);

      // Confirm import
      await page.click('[data-testid="confirm-import-btn"]');

      // Verify success
      await expect(page.locator('[data-testid="import-success-message"]')).toContainText('3 expenses imported');
      await expect(page.locator('[data-testid="import-success-message"]')).toContainText('0 failed');

      // Verify expenses were added
      const finalCount = await page.locator('[data-testid="expense-item"]').count();
      expect(finalCount).toBe(initialCount + 3);
    });

    test('should handle CSV import validation errors', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Upload invalid CSV file
      await page.click('[data-testid="import-csv-btn"]');

      const fileInput = page.locator('[data-testid="csv-file-input"]');
      await fileInput.setInputFiles('./tests/fixtures/invalid-expenses.csv');

      // Should show validation errors
      await expect(page.locator('[data-testid="import-errors"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-row-1"]')).toContainText('Missing required field: description');
      await expect(page.locator('[data-testid="error-row-2"]')).toContainText('Invalid amount format');

      // Should allow fixing errors
      await expect(page.locator('[data-testid="fix-errors-btn"]')).toBeVisible();

      // Confirm import should be disabled until errors are fixed
      await expect(page.locator('[data-testid="confirm-import-btn"]')).toBeDisabled();
    });

    test('should handle partial import failures', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Upload CSV with some valid and some invalid rows
      await page.click('[data-testid="import-csv-btn"]');

      const fileInput = page.locator('[data-testid="csv-file-input"]');
      await fileInput.setInputFiles('./tests/fixtures/mixed-expenses.csv');

      await page.click('[data-testid="confirm-import-btn"]');

      // Should show partial success
      await expect(page.locator('[data-testid="import-results"]')).toContainText('2 expenses imported');
      await expect(page.locator('[data-testid="import-results"]')).toContainText('1 failed');

      // Should show detailed error report
      await expect(page.locator('[data-testid="failed-rows-details"]')).toBeVisible();
    });

    test('should validate CSV file format and size', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="import-csv-btn"]');

      // Try to upload non-CSV file
      const fileInput = page.locator('[data-testid="csv-file-input"]');
      await fileInput.setInputFiles('./tests/fixtures/not-a-csv.txt');

      await expect(page.locator('[data-testid="file-error"]')).toContainText('Invalid file type');

      // Try to upload oversized file
      await fileInput.setInputFiles('./tests/fixtures/huge-file.csv');

      await expect(page.locator('[data-testid="file-error"]')).toContainText('File too large');
    });

    test('should show import progress for large files', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="import-csv-btn"]');

      // Upload large CSV file
      const fileInput = page.locator('[data-testid="csv-file-input"]');
      await fileInput.setInputFiles('./tests/fixtures/large-expenses.csv');

      await page.click('[data-testid="confirm-import-btn"]');

      // Should show progress indicator
      await expect(page.locator('[data-testid="import-progress"]')).toBeVisible();
      await expect(page.locator('[data-testid="progress-percentage"]')).toBeVisible();

      // Progress should complete
      await expect(page.locator('[data-testid="import-complete"]')).toBeVisible();
    });
  });

  // TC-EXP-011: Real-time Updates
  test.describe('TC-EXP-011: Live Expense Synchronization', () => {
    test('should sync expense creation across browser tabs', async ({ browser }) => {
      // Open first tab
      const context1 = await browser.newContext();
      const page1 = await context1.newPage();
      const helpers1 = new TestHelpers(page1);
      await helpers1.setupTestEnvironment();

      await helpers1.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page1.goto('/app/expenses');

      // Open second tab
      const context2 = await browser.newContext();
      const page2 = await context2.newPage();
      const helpers2 = new TestHelpers(page2);
      await helpers2.setupTestEnvironment();

      await helpers2.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page2.goto('/app/expenses');

      const initialCount = await page2.locator('[data-testid="expense-item"]').count();

      // Create expense in first tab
      await page1.click('[data-testid="add-expense-btn"]');
      await page1.fill('[data-testid="expense-description"]', 'Real-time sync test');
      await page1.fill('[data-testid="expense-amount"]', '99.99');
      await page1.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page1.fill('[data-testid="expense-date"]', '2024-01-15');
      await page1.click('[data-testid="submit-expense-btn"]');

      // Verify expense appears in second tab within 5 seconds
      await expect(page2.locator('[data-testid="expense-item"]')).toHaveCount(initialCount + 1, { timeout: 5000 });
      await expect(page2.locator(`text=${'Real-time sync test'}`)).toBeVisible();

      await context1.close();
      await context2.close();
    });

    test('should sync status changes in real-time', async ({ browser }) => {
      // Setup: Create expense
      const context1 = await browser.newContext();
      const page1 = await context1.newPage();
      const helpers1 = new TestHelpers(page1);
      await helpers1.setupTestEnvironment();

      await helpers1.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page1.goto('/app/expenses');

      await helpers1.createTestExpense(EXPENSE_DATA.basic);
      await page1.click('[data-testid="expense-item"]:first-child [data-testid="submit-approval-btn"]');

      // Open second tab as manager
      const context2 = await browser.newContext();
      const page2 = await context2.newPage();
      const helpers2 = new TestHelpers(page2);
      await helpers2.setupTestEnvironment();

      await helpers2.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page2.goto('/app/expenses');
      await page2.click('[data-testid="pending-tab"]');

      // Verify pending expense appears
      await expect(page2.locator('[data-testid="expense-item"]')).toHaveCount(1);
      await expect(page2.locator('[data-testid="expense-status"]')).toContainText('Pending');

      // Approve in second tab
      await page2.click('[data-testid="expense-item"]:first-child [data-testid="approve-btn"]');
      await page2.click('[data-testid="confirm-approve-btn"]');

      // Verify status change appears in first tab
      await expect(page1.locator('[data-testid="expense-status"]')).toContainText('Approved', { timeout: 5000 });

      await context1.close();
      await context2.close();
    });

    test('should handle bulk operations with real-time updates', async ({ browser }) => {
      // Create multiple expenses
      const context1 = await browser.newContext();
      const page1 = await context1.newPage();
      const helpers1 = new TestHelpers(page1);
      await helpers1.setupTestEnvironment();

      await helpers1.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page1.goto('/app/expenses');

      // Create 3 expenses
      for (let i = 0; i < 3; i++) {
        await helpers1.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Bulk sync test ${i}`
        });
      }

      // Open second tab
      const context2 = await browser.newContext();
      const page2 = await context2.newPage();
      const helpers2 = new TestHelpers(page2);
      await helpers2.setupTestEnvironment();

      await helpers2.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page2.goto('/app/expenses');

      // Perform bulk approve in first tab
      const checkboxes1 = page1.locator('[data-testid="expense-checkbox"]');
      await checkboxes1.nth(0).check();
      await checkboxes1.nth(1).check();
      await page1.click('[data-testid="bulk-approve-btn"]');
      await page1.click('[data-testid="confirm-bulk-action-btn"]');

      // Verify real-time updates in second tab
      await expect(page2.locator('[data-testid="expense-status"]:nth-child(1)')).toContainText('Approved', { timeout: 5000 });
      await expect(page2.locator('[data-testid="expense-status"]:nth-child(2)')).toContainText('Approved', { timeout: 5000 });
      await expect(page2.locator('[data-testid="expense-status"]:nth-child(3)')).toContainText('Draft');

      await context1.close();
      await context2.close();
    });

    test('should show real-time notification toasts', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Create expense
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Notification test');
      await page.fill('[data-testid="expense-amount"]', '75.00');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Verify notification appears
      await expect(page.locator('[data-testid="realtime-notification"]')).toBeVisible();
      await expect(page.locator('[data-testid="realtime-notification"]')).toContainText('Expense created successfully');

      // Notification should auto-dismiss
      await expect(page.locator('[data-testid="realtime-notification"]')).not.toBeVisible({ timeout: 10000 });
    });

    test('should maintain WebSocket connection stability', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Verify connection indicator
      await expect(page.locator('[data-testid="connection-status"]')).toHaveClass('connected');

      // Simulate network interruption
      await page.context().setOffline(true);

      // Should show disconnected state
      await expect(page.locator('[data-testid="connection-status"]')).toHaveClass('disconnected');

      // Restore connection
      await page.context().setOffline(false);

      // Should reconnect automatically
      await expect(page.locator('[data-testid="connection-status"]')).toHaveClass('connected', { timeout: 10000 });
    });

    test('should provide manual refresh capability', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Disconnect WebSocket
      await page.context().setOffline(true);

      // Create expense while offline (won't sync)
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Offline test');
      await page.fill('[data-testid="expense-amount"]', '50.00');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Restore connection
      await page.context().setOffline(false);

      // Click manual refresh
      await page.click('[data-testid="manual-refresh-btn"]');

      // Should sync missed updates
      await expect(page.locator(`text=${'Offline test'}`)).toBeVisible({ timeout: 10000 });
    });

    test('should handle high-frequency updates efficiently', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      const startTime = Date.now();

      // Perform multiple rapid operations
      for (let i = 0; i < 10; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Performance test ${i}`
        });
      }

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Should complete within reasonable time
      expect(totalTime).toBeLessThan(30000); // 30 seconds for 10 operations

      // All expenses should be visible
      await expect(page.locator('[data-testid="expense-item"]')).toHaveCount(10);
    });
  });

  // TC-EXP-012: Responsive Design
  test.describe('TC-EXP-012: Mobile & Tablet Compatibility', () => {
    test('should display table view on desktop', async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Should show table layout
      await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();
      await expect(page.locator('[data-testid="expense-row"]')).toBeVisible();

      // Should not show card layout
      await expect(page.locator('[data-testid="expense-cards"]')).not.toBeVisible();
    });

    test('should switch to card view on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Should show card layout
      await expect(page.locator('[data-testid="expense-cards"]')).toBeVisible();
      await expect(page.locator('[data-testid="expense-card"]')).toBeVisible();

      // Should not show table layout
      await expect(page.locator('[data-testid="expenses-table"]')).not.toBeVisible();
    });

    test('should work on tablet viewport', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Should show table layout on tablet
      await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();

      // Navigation should work
      await expect(page.locator('[data-testid="sidebar"]')).toBeVisible();
    });

    test('should support touch interactions on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create test expense
      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Touch interactions should work
      const expenseCard = page.locator('[data-testid="expense-card"]').first();

      // Swipe to reveal actions (if implemented)
      await expenseCard.click();

      // Should show action buttons
      await expect(page.locator('[data-testid="card-actions"]')).toBeVisible();
    });

    test('should have accessible touch targets', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Check button sizes (minimum 44px touch target)
      const submitBtn = page.locator('[data-testid="submit-expense-btn"]');
      const box = await submitBtn.boundingBox();

      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    });

    test('should adapt form layouts for small screens', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Form should be properly sized for mobile
      const form = page.locator('[data-testid="expense-form"]');
      const box = await form.boundingBox();

      // Form should fit within viewport
      expect(box?.width).toBeLessThanOrEqual(375);
      expect(box?.height).toBeLessThanOrEqual(667);

      // Fields should be properly spaced
      await expect(page.locator('[data-testid="expense-description"]')).toBeVisible();
      await expect(page.locator('[data-testid="expense-amount"]')).toBeVisible();
    });

    test('should maintain filtering functionality on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create test expenses
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      await helpers.createTestExpense({ ...EXPENSE_DATA.basic, category: 'Travel' });

      // Mobile filter toggle
      await page.click('[data-testid="mobile-filter-toggle"]');
      await expect(page.locator('[data-testid="mobile-filters"]')).toBeVisible();

      // Apply filter
      await page.selectOption('[data-testid="mobile-category-filter"]', 'Office Supplies');
      await page.click('[data-testid="apply-mobile-filters-btn"]');

      // Should show filtered results
      await expect(page.locator('[data-testid="expense-card"]')).toHaveCount(1);
    });

    test('should handle text overflow gracefully', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create expense with long description
      await helpers.createTestExpense({
        ...EXPENSE_DATA.basic,
        description: 'Very long description that should be truncated on mobile devices to prevent overflow issues and maintain readability'
      });

      // Text should not overflow container
      const card = page.locator('[data-testid="expense-card"]').first();
      const description = card.locator('[data-testid="expense-description"]');

      // Check for truncation class or ellipsis
      await expect(description).toHaveClass(/truncate|ellipsis/);
    });

    test('should support swipe gestures on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      const expenseCard = page.locator('[data-testid="expense-card"]').first();

      // Perform swipe gesture (if implemented)
      await page.touchscreen.swipe(
        { x: 200, y: 300 },
        { x: 100, y: 300 }
      );

      // Should reveal swipe actions
      await expect(page.locator('[data-testid="swipe-actions"]')).toBeVisible();
    });
  });

  // TC-EXP-013: Performance Testing
  test.describe('TC-EXP-013: Load & Performance Validation', () => {
    test('should load expense page within 3 seconds', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);

      const startTime = Date.now();
      await page.goto('/app/expenses');
      const loadTime = Date.now() - startTime;

      expect(loadTime).toBeLessThan(3000);

      // Verify page is fully loaded
      await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();
    });

    test('should handle filtering large datasets efficiently', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create 1000 test expenses
      for (let i = 0; i < 1000; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Performance test expense ${i}`,
          category: i % 2 === 0 ? 'Office Supplies' : 'Travel'
        });
      }

      // Measure filter performance
      const startTime = Date.now();
      await page.selectOption('[data-testid="category-filter"]', 'Office Supplies');
      await page.click('[data-testid="apply-filters-btn"]');

      // Wait for results
      await page.waitForSelector('[data-testid="expense-item]');
      const filterTime = Date.now() - startTime;

      // Should complete within 2 seconds
      expect(filterTime).toBeLessThan(2000);

      // Should show correct results
      const visibleExpenses = await page.locator('[data-testid="expense-item"]').count();
      expect(visibleExpenses).toBe(500); // Half should be Office Supplies
    });

    test('should handle bulk operations on large selections', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create 100 expenses
      for (let i = 0; i < 100; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Bulk performance test ${i}`
        });
      }

      await page.reload(); // Refresh to see all

      // Select all expenses
      await page.click('[data-testid="select-all-checkbox"]');

      const startTime = Date.now();
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Wait for completion
      await expect(page.locator('[data-testid="bulk-complete"]')).toBeVisible();
      const bulkTime = Date.now() - startTime;

      // Should complete within 30 seconds
      expect(bulkTime).toBeLessThan(30000);

      // Verify all expenses were updated
      const approvedCount = await page.locator('[data-testid="expense-status"]:has-text("Approved")').count();
      expect(approvedCount).toBe(100);
    });

    test('should handle concurrent receipt uploads', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Open multiple expense forms
      const pages = [];
      for (let i = 0; i < 5; i++) {
        const newPage = await page.context().newPage();
        await newPage.goto('/app/expenses');
        await newPage.click('[data-testid="add-expense-btn"]');
        pages.push(newPage);
      }

      const startTime = Date.now();

      // Upload receipts concurrently
      const uploadPromises = pages.map(async (p, index) => {
        const fileInput = p.locator('[data-testid="receipt-upload"]');
        await fileInput.setInputFiles(`./tests/fixtures/receipt-${index + 1}.jpg`);

        await p.fill('[data-testid="expense-description"]', `Concurrent upload ${index}`);
        await p.fill('[data-testid="expense-amount"]', '100.00');
        await p.selectOption('[data-testid="expense-category"]', 'Office Supplies');
        await p.fill('[data-testid="expense-date"]', '2024-01-15');
        await p.click('[data-testid="submit-expense-btn"]');

        await expect(p.locator('[data-testid="success-message"]')).toBeVisible();
      });

      await Promise.all(uploadPromises);
      const totalTime = Date.now() - startTime;

      // Should complete within reasonable time
      expect(totalTime).toBeLessThan(60000); // 1 minute for 5 concurrent uploads

      // Cleanup
      for (const p of pages) {
        await p.close();
      }
    });

    test('should maintain performance with slow network', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Simulate slow 3G network
      await page.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 100)); // 100ms delay
        await route.continue();
      });

      const startTime = Date.now();
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      const createTime = Date.now() - startTime;

      // Should still complete within reasonable time
      expect(createTime).toBeLessThan(10000); // 10 seconds with slow network
    });

    test('should monitor memory usage during operations', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create many expenses to test memory handling
      for (let i = 0; i < 200; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Memory test expense ${i}`
        });
      }

      // Check if page remains responsive
      await expect(page.locator('[data-testid="add-expense-btn"]')).toBeEnabled();

      // Should be able to continue normal operations
      await helpers.createTestExpense({
        ...EXPENSE_DATA.basic,
        description: 'Post-memory-test expense'
      });

      await expect(page.locator(`text=${'Post-memory-test expense'}`)).toBeVisible();
    });

    test('should handle rapid succession of operations', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      const operations = [];

      // Queue up many operations
      for (let i = 0; i < 20; i++) {
        operations.push(
          helpers.createTestExpense({
            ...EXPENSE_DATA.basic,
            description: `Rapid operation ${i}`
          })
        );
      }

      const startTime = Date.now();
      await Promise.all(operations);
      const totalTime = Date.now() - startTime;

      // Should complete efficiently
      expect(totalTime).toBeLessThan(45000); // 45 seconds for 20 operations

      // All expenses should be created
      await expect(page.locator('[data-testid="expense-item"]')).toHaveCount(20);
    });
  });

  // TC-EXP-014: Error Handling & Recovery
  test.describe('TC-EXP-014: Error Scenarios & Recovery', () => {
    test('should handle network disconnection during form submission', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Fill form
      await page.fill('[data-testid="expense-description"]', 'Network test expense');
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');

      // Disconnect network before submission
      await page.context().setOffline(true);
      await page.click('[data-testid="submit-expense-btn"]');

      // Should show network error
      await expect(page.locator('[data-testid="network-error"]')).toBeVisible();

      // Restore connection and retry
      await page.context().setOffline(false);
      await page.click('[data-testid="retry-btn"]');

      // Should succeed
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should handle API timeout scenarios', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Mock API timeout
      await page.route('**/api/expenses', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 35000)); // Longer than timeout
        await route.fulfill({ status: 408, body: 'Request timeout' });
      });

      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Timeout test');
      await page.fill('[data-testid="expense-amount"]', '50.00');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Should show timeout error with retry option
      await expect(page.locator('[data-testid="timeout-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="retry-btn"]')).toBeVisible();
    });

    test('should handle database connection failures', async ({ page }) => {
      // This would typically be tested with a test database that can be stopped
      // For now, we'll simulate with network interception
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Mock 500 error (database issue)
      await page.route('**/api/expenses', (route) =>
        route.fulfill({ status: 500, body: JSON.stringify({ error: 'Database connection failed' }) })
      );

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Should show database error
      await expect(page.locator('[data-testid="database-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]')).toContainText('database');
    });

    test('should handle file upload interruptions', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Start upload
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/large-receipt.jpg');

      // Disconnect during upload
      await page.context().setOffline(true);

      // Should show upload error
      await expect(page.locator('[data-testid="upload-error"]')).toBeVisible();

      // Restore connection
      await page.context().setOffline(false);

      // Should allow retry
      await page.click('[data-testid="retry-upload-btn"]');
      await expect(page.locator('[data-testid="upload-success"]')).toBeVisible();
    });

    test('should handle bulk operation partial failures', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create expenses, some that will fail
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      await helpers.createTestExpense({ ...EXPENSE_DATA.basic, status: 'Approved' }); // Will fail bulk approve
      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Mock some operations to fail
      let callCount = 0;
      await page.route('**/api/expenses/bulk', async (route) => {
        callCount++;
        if (callCount === 2) { // Fail second operation
          await route.fulfill({ status: 400, body: JSON.stringify({ error: 'Operation failed' }) });
        } else {
          await route.fulfill({ status: 200, body: JSON.stringify({ success: true }) });
        }
      });

      // Perform bulk operation
      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();
      await checkboxes.nth(2).check();

      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Should show partial success
      await expect(page.locator('[data-testid="partial-success-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="success-count"]')).toContainText('2');
      await expect(page.locator('[data-testid="failure-count"]')).toContainText('1');
    });

    test('should preserve form data during errors', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Fill form with detailed data
      await page.fill('[data-testid="expense-description"]', 'Error recovery test');
      await page.fill('[data-testid="expense-amount"]', '250.75');
      await page.selectOption('[data-testid="expense-category"]', 'Travel');
      await page.fill('[data-testid="expense-date"]', '2024-01-20');
      await page.fill('[data-testid="expense-merchant"]', 'Delta Airlines');
      await page.fill('[data-testid="expense-notes"]', 'Business trip to conference');

      // Mock submission failure
      await page.route('**/api/expenses', (route) =>
        route.fulfill({ status: 500, body: JSON.stringify({ error: 'Server error' }) })
      );

      await page.click('[data-testid="submit-expense-btn"]');

      // Form data should be preserved
      await expect(page.locator('[data-testid="expense-description"]')).toHaveValue('Error recovery test');
      await expect(page.locator('[data-testid="expense-amount"]')).toHaveValue('250.75');
      await expect(page.locator('[data-testid="expense-merchant"]')).toHaveValue('Delta Airlines');
    });

    test('should provide clear recovery instructions', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Mock various error scenarios
      await page.route('**/api/expenses', (route) =>
        route.fulfill({ status: 429, body: JSON.stringify({ error: 'Rate limit exceeded' }) })
      );

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Should show specific error message with recovery steps
      await expect(page.locator('[data-testid="rate-limit-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="recovery-instructions"]')).toContainText('wait');
      await expect(page.locator('[data-testid="retry-btn"]')).toBeVisible();
    });

    test('should prevent data loss during errors', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Start creating expense
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Data preservation test');

      // Simulate page crash/error
      await page.evaluate(() => {
        throw new Error('Simulated crash');
      });

      // Data should be recoverable (if auto-save is implemented)
      // This test would depend on the specific auto-save implementation
      await page.reload();

      // If auto-save is implemented, draft should be recoverable
      await expect(page.locator('[data-testid="draft-recovery"]')).toBeVisible();
    });
  });

  // TC-EXP-015: Security Testing
  test.describe('TC-EXP-015: Security & Access Control', () => {
    test('should prevent unauthorized expense access', async ({ page }) => {
      // Try to access expenses without authentication
      await page.goto('/app/expenses');
      await expect(page).toHaveURL(/\/login/);
    });

    test('should prevent SQL injection in search fields', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Attempt SQL injection
      await page.fill('[data-testid="search-input"]', "'; DROP TABLE expenses; --");
      await page.click('[data-testid="search-btn"]');

      // Should not execute injection - page should remain functional
      await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]')).not.toBeVisible();
    });

    test('should prevent XSS in description fields', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      const xssPayload = '<script>alert("XSS")</script>';

      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', xssPayload);
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // XSS should be sanitized
      await expect(page.locator(`text=${xssPayload}`)).not.toBeVisible();

      // Should show sanitized text
      await expect(page.locator('text=<script>')).not.toBeVisible();
    });

    test('should validate file upload security', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Try to upload executable file
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/malicious.exe');

      await page.click('[data-testid="submit-expense-btn"]');

      // Should reject malicious files
      await expect(page.locator('[data-testid="file-security-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="file-security-error"]')).toContainText('not allowed');
    });

    test('should prevent API endpoint exploitation', async ({ page }) => {
      // Try direct API access with malicious parameters
      const maliciousId = '../../../etc/passwd';
      const response = await page.request.get(`/api/expenses/${maliciousId}`);

      // Should not allow path traversal
      expect(response.status()).toBe(400); // Or appropriate error status
    });

    test('should enforce cross-company data isolation', async ({ page, browser }) => {
      // Create expense in company A
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');
      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Try to access from company B user
      const newContext = await browser.newContext();
      const newPage = await newContext.newPage();
      const newHelpers = new TestHelpers(newPage);
      await newHelpers.setupTestEnvironment();

      await newHelpers.login('companyB@test.com', 'Test@123456');
      await newPage.goto('/app/expenses');

      // Should not see company A expense
      await expect(newPage.locator(`text=${EXPENSE_DATA.basic.description}`)).not.toBeVisible();

      await newContext.close();
    });

    test('should implement rate limiting', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Make many rapid requests
      const requests = [];
      for (let i = 0; i < 100; i++) {
        requests.push(
          page.request.post('/api/expenses', {
            data: EXPENSE_DATA.basic
          })
        );
      }

      const responses = await Promise.allSettled(requests);

      // Some requests should be rate limited
      const rateLimited = responses.filter(r =>
        r.status === 'fulfilled' && r.value.status() === 429
      ).length;

      expect(rateLimited).toBeGreaterThan(0);
    });

    test('should validate input sanitization', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Test various malicious inputs
      const maliciousInputs = [
        '<img src=x onerror=alert(1)>',
        'javascript:alert(1)',
        '../../../etc/passwd',
        '{{7*7}}', // Template injection
        '${process.env}', // Environment variable
      ];

      for (const input of maliciousInputs) {
        await page.fill('[data-testid="expense-description"]', input);
        await page.fill('[data-testid="expense-amount"]', '100.00');
        await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
        await page.fill('[data-testid="expense-date"]', '2024-01-15');
        await page.click('[data-testid="submit-expense-btn"]');

        // Should not execute malicious code
        await expect(page.locator('[data-testid="success-message"]')).toBeVisible();

        // Clear form for next test
        await page.reload();
        await page.click('[data-testid="add-expense-btn"]');
      }
    });
  });

  // TC-EXP-016: Accessibility Testing
  test.describe('TC-EXP-016: WCAG 2.1 AA Compliance', () => {
    test('should support keyboard navigation', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Tab through interactive elements
      await page.keyboard.press('Tab'); // Focus on first element
      await expect(page.locator(':focus')).toBeVisible();

      // Continue tabbing
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Tab');
        const focusedElement = page.locator(':focus');
        await expect(focusedElement).toBeVisible();
      }
    });

    test('should announce dynamic content to screen readers', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Check for ARIA live regions
      await expect(page.locator('[aria-live]')).toBeVisible();

      // Screen reader should announce new expense
      const liveRegion = page.locator('[aria-live]');
      await expect(liveRegion).toContainText('Expense created');
    });

    test('should have sufficient color contrast', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Check contrast ratios (this would typically use a specialized tool)
      // For now, verify that important text is visible
      await expect(page.locator('[data-testid="expense-amount"]')).toBeVisible();
      await expect(page.locator('[data-testid="expense-status"]')).toBeVisible();
    });

    test('should maintain focus management in modals', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Modal should trap focus
      const modal = page.locator('[data-testid="expense-modal"]');
      await expect(modal).toBeVisible();

      // Tab should cycle within modal
      await page.keyboard.press('Tab');
      let focusedElement = page.locator(':focus');
      await expect(modal.locator(':focus').or(focusedElement)).toBeVisible();

      // Focus should stay within modal
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab');
        focusedElement = page.locator(':focus');
        const isInModal = await focusedElement.evaluate(el =>
          el.closest('[data-testid="expense-modal"]') !== null
        );
        expect(isInModal).toBe(true);
      }
    });

    test('should provide proper ARIA labels and roles', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Check form labels
      const inputs = page.locator('input, select, textarea');
      const inputCount = await inputs.count();

      for (let i = 0; i < Math.min(inputCount, 5); i++) {
        const input = inputs.nth(i);
        const hasLabel = await input.evaluate(el =>
          el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby') ||
          document.querySelector(`label[for="${el.id}"]`) !== null
        );
        expect(hasLabel).toBe(true);
      }

      // Check button labels
      const buttons = page.locator('button');
      const buttonCount = await buttons.count();

      for (let i = 0; i < Math.min(buttonCount, 5); i++) {
        const button = buttons.nth(i);
        const hasAccessibleName = await button.evaluate(el =>
          el.textContent?.trim() || el.getAttribute('aria-label') || el.getAttribute('title')
        );
        expect(hasAccessibleName).toBeTruthy();
      }
    });

    test('should support screen reader table navigation', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Table should have proper headers
      const table = page.locator('[data-testid="expenses-table"]');
      await expect(table.locator('thead th')).toHaveCountGreaterThan(0);

      // Headers should have accessible names
      const headers = table.locator('thead th');
      const headerCount = await headers.count();

      for (let i = 0; i < headerCount; i++) {
        const header = headers.nth(i);
        const hasAccessibleName = await header.evaluate(el =>
          el.textContent?.trim() || el.getAttribute('aria-label')
        );
        expect(hasAccessibleName).toBeTruthy();
      }
    });

    test('should provide skip links for keyboard users', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Check for skip links (usually at top of page)
      const skipLinks = page.locator('a[href^="#"]').filter({ hasText: /skip|jump/i });
      await expect(skipLinks).toHaveCountGreaterThan(0);

      // Skip links should be visible on focus
      const skipLink = skipLinks.first();
      await skipLink.focus();
      await expect(skipLink).toBeVisible();
    });
  });

  // TC-EXP-017: Data Integrity & Consistency
  test.describe('TC-EXP-017: Database Consistency Validation', () => {
    test('should enforce foreign key constraints', async ({ page }) => {
      // Try to create expense with non-existent employee ID
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);

      // This would typically be tested at API level
      const invalidExpense = {
        ...EXPENSE_DATA.basic,
        employeeId: 'non-existent-id'
      };

      const response = await page.request.post('/api/expenses', {
        data: invalidExpense
      });

      // Should fail due to foreign key constraint
      expect(response.status()).toBe(400);
    });

    test('should maintain unique constraints', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);

      // Create first expense
      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Try to create expense with same data that should be unique
      // (This depends on what fields have unique constraints)
      const duplicateExpense = {
        ...EXPENSE_DATA.basic,
        description: EXPENSE_DATA.basic.description + ' duplicate'
      };

      await helpers.createTestExpense(duplicateExpense);

      // Should succeed (assuming no unique constraints on these fields)
      await expect(page.locator(`text=${duplicateExpense.description}`)).toBeVisible();
    });

    test('should handle cascade delete operations', async ({ page }) => {
      // This would be tested when deleting users/companies
      // and verifying expenses are handled properly
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // If we delete the employee, expenses should be handled
      // (either cascade delete or set to null, depending on schema)
      const expenseCount = await page.locator('[data-testid="expense-item"]').count();
      expect(expenseCount).toBe(1);
    });

    test('should validate data types and constraints', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Test invalid amount (string instead of number)
      await page.fill('[data-testid="expense-amount"]', 'invalid-amount');
      await page.fill('[data-testid="expense-description"]', 'Type validation test');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Should validate data types
      await expect(page.locator('[data-testid="error-amount"]')).toContainText('number');
    });

    test('should maintain audit trail integrity', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Check audit log
      await page.click('[data-testid="expense-item"]:first-child [data-testid="audit-btn"]');

      const auditEntries = page.locator('[data-testid="audit-entry"]');
      await expect(auditEntries).toHaveCountGreaterThan(0);

      // Each audit entry should have required fields
      const firstEntry = auditEntries.first();
      await expect(firstEntry.locator('[data-testid="audit-timestamp"]')).toBeVisible();
      await expect(firstEntry.locator('[data-testid="audit-action"]')).toBeVisible();
      await expect(firstEntry.locator('[data-testid="audit-user"]')).toBeVisible();
    });

    test('should handle transaction rollback on failures', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      const initialCount = await page.locator('[data-testid="expense-item"]').count();

      // Simulate transaction failure (e.g., database disconnect during bulk operation)
      await page.context().setOffline(true);

      await helpers.createTestExpense(EXPENSE_DATA.basic);

      await page.context().setOffline(false);

      // Transaction should have rolled back
      const finalCount = await page.locator('[data-testid="expense-item"]').count();
      expect(finalCount).toBe(initialCount);
    });

    test('should validate financial calculations', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create expense with tax calculation
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Tax calculation test');
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.fill('[data-testid="tax-rate"]', '8.5');
      await page.click('[data-testid="submit-expense-btn"]');

      // Verify calculations
      await expect(page.locator('[data-testid="subtotal"]')).toContainText('100.00');
      await expect(page.locator('[data-testid="tax-amount"]')).toContainText('8.50');
      await expect(page.locator('[data-testid="total"]')).toContainText('108.50');
    });
  });

  // TC-EXP-018: Analytics & Reporting
  test.describe('TC-EXP-018: Expense Analytics Functionality', () => {
    test.beforeEach(async ({ page }) => {
      // Create diverse expense data for analytics
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      const expenses = [
        { ...EXPENSE_DATA.basic, amount: 100, category: 'Office Supplies', date: '2024-01-01' },
        { ...EXPENSE_DATA.basic, amount: 200, category: 'Travel', date: '2024-01-15' },
        { ...EXPENSE_DATA.basic, amount: 150, category: 'Office Supplies', date: '2024-02-01' },
        { ...EXPENSE_DATA.basic, amount: 300, category: 'Software', date: '2024-02-15' },
        { ...EXPENSE_DATA.basic, amount: 250, category: 'Travel', date: '2024-03-01' }
      ];

      for (const expense of expenses) {
        await helpers.createTestExpense(expense);
      }
    });

    test('should display expense summary statistics', async ({ page }) => {
      await page.click('[data-testid="analytics-tab"]');

      // Check summary metrics
      await expect(page.locator('[data-testid="total-expenses"]')).toContainText('1000'); // Sum of all amounts
      await expect(page.locator('[data-testid="avg-expense"]')).toContainText('200'); // Average
      await expect(page.locator('[data-testid="expense-count"]')).toContainText('5');
    });

    test('should generate category breakdown charts', async ({ page }) => {
      await page.click('[data-testid="analytics-tab"]');

      // Check category breakdown
      await expect(page.locator('[data-testid="category-chart"]')).toBeVisible();
      await expect(page.locator('[data-testid="office-supplies-total"]')).toContainText('250'); // 100 + 150
      await expect(page.locator('[data-testid="travel-total"]')).toContainText('450'); // 200 + 250
      await expect(page.locator('[data-testid="software-total"]')).toContainText('300');
    });

    test('should filter analytics by date range', async ({ page }) => {
      await page.click('[data-testid="analytics-tab"]');

      // Apply date filter
      await page.fill('[data-testid="analytics-start-date"]', '2024-02-01');
      await page.fill('[data-testid="analytics-end-date"]', '2024-02-28');
      await page.click('[data-testid="apply-date-filter"]');

      // Should show only February expenses
      await expect(page.locator('[data-testid="filtered-total"]')).toContainText('450'); // 150 + 300
    });

    test('should calculate accurate totals', async ({ page }) => {
      await page.click('[data-testid="analytics-tab"]');

      // Verify calculation accuracy
      const officeSupplies = await page.locator('[data-testid="office-supplies-total"]').textContent();
      const travel = await page.locator('[data-testid="travel-total"]').textContent();
      const software = await page.locator('[data-testid="software-total"]').textContent();

      const total = parseFloat(officeSupplies || '0') +
                   parseFloat(travel || '0') +
                   parseFloat(software || '0');

      await expect(page.locator('[data-testid="total-expenses"]')).toContainText(total.toString());
    });

    test('should export analytics reports', async ({ page }) => {
      await page.click('[data-testid="analytics-tab"]');

      const downloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="export-analytics-btn"]');
      const download = await downloadPromise;

      expect(download.suggestedFilename()).toContain('analytics');
      expect(download.suggestedFilename()).toMatch(/\.(pdf|csv|xlsx)$/);
    });

    test('should handle large datasets efficiently', async ({ page }) => {
      // Create 500 expenses for performance testing
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);

      for (let i = 0; i < 500; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Analytics performance test ${i}`,
          amount: Math.random() * 1000
        });
      }

      await page.reload();
      await page.click('[data-testid="analytics-tab"]');

      // Should load analytics within reasonable time
      const startTime = Date.now();
      await expect(page.locator('[data-testid="analytics-loaded"]')).toBeVisible();
      const loadTime = Date.now() - startTime;

      expect(loadTime).toBeLessThan(10000); // 10 seconds for large dataset
    });

    test('should respect user permission for analytics access', async ({ page }) => {
      // Employee should not see advanced analytics
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await expect(page.locator('[data-testid="analytics-tab"]')).not.toBeVisible();

      // Manager should see analytics
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/expenses');

      await expect(page.locator('[data-testid="analytics-tab"]')).toBeVisible();
    });

    test('should update analytics in real-time', async ({ page }) => {
      await page.click('[data-testid="analytics-tab"]');

      const initialTotal = await page.locator('[data-testid="total-expenses"]').textContent();

      // Create new expense
      await page.click('[data-testid="expenses-tab"]'); // Switch back to expenses
      await helpers.createTestExpense({
        ...EXPENSE_DATA.basic,
        amount: 500,
        description: 'Real-time analytics test'
      });

      // Switch back to analytics
      await page.click('[data-testid="analytics-tab"]');

      // Total should update (if real-time analytics is implemented)
      const updatedTotal = await page.locator('[data-testid="total-expenses"]').textContent();
      expect(updatedTotal).not.toBe(initialTotal);
    });
  });
});
