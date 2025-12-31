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
  multiCurrency: {
    description: 'Software License',
    amount: 150.00,
    category: 'Software',
    date: '2024-01-10',
    paymentMethod: 'Corporate Card',
    currency: 'EUR',
    fxRate: 1.08,
    notes: 'Adobe Creative Suite license'
  }
};

test.describe('Comprehensive Expense Management - TC-EXP-001 to TC-EXP-018', () => {
  let helpers: TestHelpers;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
  });

  // TC-EXP-001: Page Access & Authentication
  test.describe('TC-EXP-001: Page Access Control', () => {
    test('should redirect unauthenticated users to login', async ({ page }) => {
      await page.goto('/app/expenses');
      await expect(page).toHaveURL(/\/login/);
    });

    test('should allow Employee to access basic expense features', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Should see basic features
      await expect(page.locator('[data-testid="add-expense-btn"]')).toBeVisible();
      await expect(page.locator('[data-testid="expense-list"]')).toBeVisible();

      // Should not see admin features
      await expect(page.locator('[data-testid="bulk-actions"]')).not.toBeVisible();
    });

    test('should allow Manager to access approval features', async ({ page }) => {
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/expenses');

      // Should see approval features
      await expect(page.locator('[data-testid="pending-expenses-tab"]')).toBeVisible();
      await expect(page.locator('[data-testid="approve-expense-btn"]')).toBeVisible();
    });

    test('should allow Admin full access to all features', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Should see all features
      await expect(page.locator('[data-testid="add-expense-btn"]')).toBeVisible();
      await expect(page.locator('[data-testid="bulk-actions"]')).toBeVisible();
      await expect(page.locator('[data-testid="export-csv-btn"]')).toBeVisible();
      await expect(page.locator('[data-testid="advanced-filters"]')).toBeVisible();
    });

    test('should enforce company data isolation', async ({ page, browser }) => {
      // Create expense in one company context
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      const expenseData = { ...EXPENSE_DATA.basic, description: 'Company A Expense' };
      await helpers.createTestExpense(expenseData);

      // Switch to different company context (simulate)
      const newPage = await browser.newPage();
      const newHelpers = new TestHelpers(newPage);
      await newHelpers.login('othercompany@test.com', 'Test@123456');
      await newPage.goto('/app/expenses');

      // Should not see the expense from other company
      await expect(newPage.locator(`text=${expenseData.description}`)).not.toBeVisible();

      await newPage.close();
    });
  });

  // TC-EXP-002: Expense Creation - Basic Flow
  test.describe('TC-EXP-002: Expense Creation (Happy Path)', () => {
    test('should create expense with required fields only', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Click add expense button
      await page.click('[data-testid="add-expense-btn"]');

      // Fill minimum required fields
      await page.fill('[data-testid="expense-description"]', EXPENSE_DATA.basic.description);
      await page.fill('[data-testid="expense-amount"]', EXPENSE_DATA.basic.amount.toString());
      await page.selectOption('[data-testid="expense-category"]', EXPENSE_DATA.basic.category);
      await page.fill('[data-testid="expense-date"]', EXPENSE_DATA.basic.date);

      // Submit
      await page.click('[data-testid="submit-expense-btn"]');

      // Verify success
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      await expect(page.locator(`text=${EXPENSE_DATA.basic.description}`)).toBeVisible();
      await expect(page.locator('[data-testid="expense-status"]').filter({ hasText: 'Draft' })).toBeVisible();
    });

    test('should create expense with all optional fields', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Fill all fields
      await page.fill('[data-testid="expense-description"]', EXPENSE_DATA.basic.description);
      await page.fill('[data-testid="expense-amount"]', EXPENSE_DATA.basic.amount.toString());
      await page.selectOption('[data-testid="expense-category"]', EXPENSE_DATA.basic.category);
      await page.fill('[data-testid="expense-date"]', EXPENSE_DATA.basic.date);
      await page.selectOption('[data-testid="expense-payment-method"]', EXPENSE_DATA.basic.paymentMethod);
      await page.fill('[data-testid="expense-merchant"]', EXPENSE_DATA.basic.merchant);
      await page.fill('[data-testid="expense-notes"]', EXPENSE_DATA.basic.notes);

      // Submit
      await page.click('[data-testid="submit-expense-btn"]');

      // Verify all data is saved
      await expect(page.locator(`text=${EXPENSE_DATA.basic.description}`)).toBeVisible();
      await expect(page.locator(`text=${EXPENSE_DATA.basic.merchant}`)).toBeVisible();
      await expect(page.locator(`text=$${EXPENSE_DATA.basic.amount}`)).toBeVisible();
    });

    test('should show real-time notification after creation', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Real-time test expense');
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Check for real-time notification
      await expect(page.locator('[data-testid="realtime-notification"]')).toBeVisible();
      await expect(page.locator('[data-testid="realtime-notification"]')).toContainText('Expense created successfully');
    });

    test('should create expense with receipt upload', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Upload receipt
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/sample-receipt.jpg');

      await page.fill('[data-testid="expense-description"]', 'Expense with receipt');
      await page.fill('[data-testid="expense-amount"]', '75.50');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Verify receipt is attached
      await expect(page.locator('[data-testid="receipt-preview"]')).toBeVisible();
    });
  });

  // TC-EXP-003: Expense Form Validation
  test.describe('TC-EXP-003: Form Validation & Error Handling', () => {
    test('should validate required fields', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');
      await page.click('[data-testid="submit-expense-btn"]');

      // Check validation errors
      await expect(page.locator('[data-testid="error-description"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-amount"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-category"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-date"]')).toBeVisible();
    });

    test('should validate amount field boundaries', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Test negative amount
      await page.fill('[data-testid="expense-amount"]', '-50');
      await page.click('[data-testid="submit-expense-btn"]');
      await expect(page.locator('[data-testid="error-amount"]')).toContainText('positive');

      // Test zero amount
      await page.fill('[data-testid="expense-amount"]', '0');
      await page.click('[data-testid="submit-expense-btn"]');
      await expect(page.locator('[data-testid="error-amount"]')).toContainText('greater than zero');

      // Test excessively large amount
      await page.fill('[data-testid="expense-amount"]', '10000000');
      await page.click('[data-testid="submit-expense-btn"]');
      await expect(page.locator('[data-testid="error-amount"]')).toContainText('exceeds maximum');
    });

    test('should validate date constraints', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Test future date
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);
      const futureDateStr = futureDate.toISOString().split('T')[0];

      await page.fill('[data-testid="expense-date"]', futureDateStr);
      await page.fill('[data-testid="expense-description"]', 'Test expense');
      await page.fill('[data-testid="expense-amount"]', '100');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.click('[data-testid="submit-expense-btn"]');

      await expect(page.locator('[data-testid="error-date"]')).toContainText('future');
    });

    test('should validate file upload constraints', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Try to upload invalid file type
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/invalid-file.exe');

      await expect(page.locator('[data-testid="error-receipt"]')).toContainText('file type');

      // Try to upload file that's too large
      // Note: This would require a specially crafted large file for testing
      await expect(page.locator('[data-testid="error-receipt"]')).toContainText('file size');
    });

    test('should handle network errors gracefully', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Simulate network disconnection
      await page.context().setOffline(true);

      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Network test expense');
      await page.fill('[data-testid="expense-amount"]', '100');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Should show network error
      await expect(page.locator('[data-testid="error-network"]')).toBeVisible();

      // Restore connection and retry
      await page.context().setOffline(false);
      await page.click('[data-testid="retry-btn"]');

      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });
  });

  // TC-EXP-004: Advanced Filtering System
  test.describe('TC-EXP-004: Expense Filtering & Search', () => {
    test.beforeEach(async ({ page }) => {
      // Create test expenses for filtering
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      // Create multiple expenses with different properties
      const expenses = [
        { ...EXPENSE_DATA.basic, description: 'Office Supplies - Pens', category: 'Office Supplies' },
        { ...EXPENSE_DATA.basic, description: 'Flight to Conference', category: 'Travel', amount: 500 },
        { ...EXPENSE_DATA.basic, description: 'Software License', category: 'Software', date: '2024-01-10' },
        { ...EXPENSE_DATA.basic, description: 'Team Lunch', category: 'Meals', amount: 150 }
      ];

      for (const expense of expenses) {
        await helpers.createTestExpense(expense);
      }
    });

    test('should filter by search text in description', async ({ page }) => {
      await page.fill('[data-testid="search-input"]', 'conference');
      await page.click('[data-testid="search-btn"]');

      await expect(page.locator('[data-testid="expense-list"]')).toContainText('Flight to Conference');
      await expect(page.locator('[data-testid="expense-list"]')).not.toContainText('Office Supplies');
    });

    test('should filter by category', async ({ page }) => {
      await page.selectOption('[data-testid="category-filter"]', 'Travel');
      await page.click('[data-testid="apply-filters-btn"]');

      const expenses = page.locator('[data-testid="expense-item"]');
      await expect(expenses).toHaveCount(1);
      await expect(expenses.first()).toContainText('Flight to Conference');
    });

    test('should filter by status', async ({ page }) => {
      await page.selectOption('[data-testid="status-filter"]', 'Draft');
      await page.click('[data-testid="apply-filters-btn"]');

      const expenses = page.locator('[data-testid="expense-item"]');
      for (const expense of await expenses.all()) {
        await expect(expense).toContainText('Draft');
      }
    });

    test('should filter by date range', async ({ page }) => {
      await page.fill('[data-testid="date-from"]', '2024-01-01');
      await page.fill('[data-testid="date-to"]', '2024-01-15');
      await page.click('[data-testid="apply-filters-btn"]');

      // Should show expenses from Jan 10 and Jan 15, but not others
      await expect(page.locator('[data-testid="expense-list"]')).toContainText('Software License');
      await expect(page.locator('[data-testid="expense-list"]')).toContainText('Office Supplies');
    });

    test('should filter by amount range', async ({ page }) => {
      await page.fill('[data-testid="amount-min"]', '100');
      await page.fill('[data-testid="amount-max"]', '600');
      await page.click('[data-testid="apply-filters-btn"]');

      const expenses = page.locator('[data-testid="expense-item"]');
      for (const expense of await expenses.all()) {
        const amount = await expense.locator('[data-testid="expense-amount"]').textContent();
        const numericAmount = parseFloat(amount?.replace('$', '') || '0');
        expect(numericAmount).toBeGreaterThanOrEqual(100);
        expect(numericAmount).toBeLessThanOrEqual(600);
      }
    });

    test('should combine multiple filters', async ({ page }) => {
      await page.selectOption('[data-testid="category-filter"]', 'Office Supplies');
      await page.selectOption('[data-testid="status-filter"]', 'Draft');
      await page.fill('[data-testid="amount-min"]', '40');
      await page.fill('[data-testid="amount-max"]', '50');
      await page.click('[data-testid="apply-filters-btn"]');

      const expenses = page.locator('[data-testid="expense-item"]');
      await expect(expenses).toHaveCount(1);
      await expect(expenses.first()).toContainText('Office Supplies - Pens');
    });

    test('should clear all filters', async ({ page }) => {
      // Apply filters first
      await page.selectOption('[data-testid="category-filter"]', 'Travel');
      await page.click('[data-testid="apply-filters-btn"]');

      // Verify filter is applied
      await expect(page.locator('[data-testid="expense-item"]')).toHaveCount(1);

      // Clear filters
      await page.click('[data-testid="clear-filters-btn"]');

      // Should show all expenses
      await expect(page.locator('[data-testid="expense-item"]')).toHaveCount(4);
    });

    test('should persist filters during session', async ({ page }) => {
      // Apply filter
      await page.selectOption('[data-testid="category-filter"]', 'Travel');
      await page.click('[data-testid="apply-filters-btn"]');

      // Navigate away and back
      await page.goto('/app/dashboard');
      await page.goto('/app/expenses');

      // Filter should still be applied
      await expect(page.locator('[data-testid="expense-item"]')).toHaveCount(1);
    });

    test('should handle large datasets efficiently', async ({ page }) => {
      // Create 100 test expenses
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);

      for (let i = 0; i < 100; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Bulk expense ${i}`,
          amount: Math.random() * 1000
        });
      }

      // Measure filter performance
      const startTime = Date.now();
      await page.selectOption('[data-testid="category-filter"]', 'Office Supplies');
      await page.click('[data-testid="apply-filters-btn"]');

      // Wait for results
      await page.waitForSelector('[data-testid="expense-item]');
      const endTime = Date.now();

      // Should complete within 2 seconds
      expect(endTime - startTime).toBeLessThan(2000);
    });
  });

  // TC-EXP-005: Bulk Operations
  test.describe('TC-EXP-005: Bulk Expense Actions', () => {
    test.beforeEach(async ({ page }) => {
      // Create multiple test expenses
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/expenses');

      for (let i = 0; i < 5; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Bulk test expense ${i}`,
          amount: 100 + i * 10
        });
      }
    });

    test('should select individual expenses', async ({ page }) => {
      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(2).check();

      // Verify selection
      await expect(checkboxes.nth(0)).toBeChecked();
      await expect(checkboxes.nth(2)).toBeChecked();
      await expect(checkboxes.nth(1)).not.toBeChecked();
    });

    test('should select all expenses', async ({ page }) => {
      await page.click('[data-testid="select-all-checkbox"]');

      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      for (const checkbox of await checkboxes.all()) {
        await expect(checkbox).toBeChecked();
      }
    });

    test('should perform bulk approve operation', async ({ page }) => {
      // Select first 3 expenses
      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      for (let i = 0; i < 3; i++) {
        await checkboxes.nth(i).check();
      }

      // Click bulk approve
      await page.click('[data-testid="bulk-approve-btn"]');

      // Confirm action
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Verify status change
      await expect(page.locator('[data-testid="success-message"]')).toContainText('3 expenses approved');

      // Check individual statuses
      for (let i = 0; i < 3; i++) {
        await expect(page.locator('[data-testid="expense-status"]').nth(i)).toContainText('Approved');
      }
    });

    test('should perform bulk reject with reason', async ({ page }) => {
      // Select expenses
      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();

      // Click bulk reject
      await page.click('[data-testid="bulk-reject-btn"]');

      // Enter rejection reason
      await page.fill('[data-testid="bulk-reject-reason"]', 'Policy violation');

      // Confirm
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Verify
      await expect(page.locator('[data-testid="success-message"]')).toContainText('2 expenses rejected');
    });

    test('should perform bulk delete', async ({ page }) => {
      const initialCount = await page.locator('[data-testid="expense-item"]').count();

      // Select 2 expenses
      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();

      // Bulk delete
      await page.click('[data-testid="bulk-delete-btn"]');

      // Confirm with typing "DELETE"
      await page.fill('[data-testid="delete-confirmation-input"]', 'DELETE');
      await page.click('[data-testid="confirm-bulk-delete-btn"]');

      // Verify deletion
      const finalCount = await page.locator('[data-testid="expense-item"]').count();
      expect(finalCount).toBe(initialCount - 2);
    });

    test('should perform bulk category update', async ({ page }) => {
      // Select expenses
      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();

      // Bulk update category
      await page.click('[data-testid="bulk-update-category-btn"]');
      await page.selectOption('[data-testid="bulk-category-select"]', 'Travel');
      await page.click('[data-testid="confirm-bulk-update-btn"]');

      // Verify category change
      await expect(page.locator('[data-testid="expense-category"]').nth(0)).toContainText('Travel');
      await expect(page.locator('[data-testid="expense-category"]').nth(1)).toContainText('Travel');
    });

    test('should show progress indicators for long operations', async ({ page }) => {
      // Select many expenses (create more first)
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);

      for (let i = 0; i < 20; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Progress test expense ${i}`
        });
      }

      await page.reload(); // Refresh to see all expenses

      // Select all
      await page.click('[data-testid="select-all-checkbox"]');

      // Perform bulk operation
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Verify progress indicator
      await expect(page.locator('[data-testid="bulk-progress"]')).toBeVisible();
      await expect(page.locator('[data-testid="progress-percentage"]')).toBeVisible();

      // Wait for completion
      await expect(page.locator('[data-testid="bulk-progress"]')).not.toBeVisible();
    });

    test('should handle partial failures in bulk operations', async ({ page }) => {
      // Select expenses including some that might fail (e.g., already approved)
      // First approve some expenses
      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      await checkboxes.nth(0).check();
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Now try to approve all including already approved ones
      await page.click('[data-testid="select-all-checkbox"]');
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Should show partial success message
      await expect(page.locator('[data-testid="warning-message"]')).toContainText('Some operations failed');
      await expect(page.locator('[data-testid="success-count"]')).toBeVisible();
      await expect(page.locator('[data-testid="failure-count"]')).toBeVisible();
    });

    test('should enforce bulk operation limits', async ({ page }) => {
      // Create 150 expenses to test limit
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);

      for (let i = 0; i < 150; i++) {
        await helpers.createTestExpense({
          ...EXPENSE_DATA.basic,
          description: `Limit test expense ${i}`
        });
      }

      await page.reload();

      // Try to select all (should be limited to 100)
      await page.click('[data-testid="select-all-checkbox"]');

      const selectedCount = await page.locator('[data-testid="expense-checkbox"]:checked').count();
      expect(selectedCount).toBeLessThanOrEqual(100);

      // Should show warning about selection limit
      await expect(page.locator('[data-testid="selection-limit-warning"]')).toBeVisible();
    });
  });

  // TC-EXP-006: Approval Workflow
  test.describe('TC-EXP-006: Expense Approval Process', () => {
    test('should submit expense for approval', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Create expense
      await helpers.createTestExpense(EXPENSE_DATA.basic);

      // Submit for approval
      await page.click('[data-testid="expense-item"]:first-child [data-testid="submit-approval-btn"]');

      // Verify status change
      await expect(page.locator('[data-testid="expense-status"]:first-child')).toContainText('Pending');
    });

    test('should allow manager to view pending expenses', async ({ page }) => {
      // Employee submits expense
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      await page.click('[data-testid="expense-item"]:first-child [data-testid="submit-approval-btn"]');

      // Manager views pending expenses
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="pending-tab"]');
      await expect(page.locator('[data-testid="expense-item"]')).toHaveCount(1);
      await expect(page.locator('[data-testid="expense-status"]')).toContainText('Pending');
    });

    test('should allow manager to approve expense with comments', async ({ page }) => {
      // Setup: Employee submits expense
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      await page.click('[data-testid="expense-item"]:first-child [data-testid="submit-approval-btn"]');

      // Manager approves
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/expenses');
      await page.click('[data-testid="pending-tab"]');

      await page.click('[data-testid="expense-item"]:first-child [data-testid="approve-btn"]');
      await page.fill('[data-testid="approval-comments"]', 'Approved for office supplies purchase');
      await page.click('[data-testid="confirm-approve-btn"]');

      // Verify approval
      await expect(page.locator('[data-testid="expense-status"]')).toContainText('Approved');
      await expect(page.locator('[data-testid="approved-by"]')).toContainText('Test Manager');
    });

    test('should allow manager to reject expense with reason', async ({ page }) => {
      // Setup: Employee submits expense
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      await page.click('[data-testid="expense-item"]:first-child [data-testid="submit-approval-btn"]');

      // Manager rejects
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/expenses');
      await page.click('[data-testid="pending-tab"]');

      await page.click('[data-testid="expense-item"]:first-child [data-testid="reject-btn"]');
      await page.fill('[data-testid="rejection-reason"]', 'Amount exceeds policy limit');
      await page.click('[data-testid="confirm-reject-btn"]');

      // Verify rejection
      await expect(page.locator('[data-testid="expense-status"]')).toContainText('Rejected');
      await expect(page.locator('[data-testid="rejection-reason-display"]')).toContainText('Amount exceeds policy limit');
    });

    test('should send notifications for status changes', async ({ page }) => {
      // Setup: Employee submits expense
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      await page.click('[data-testid="expense-item"]:first-child [data-testid="submit-approval-btn"]');

      // Manager approves
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/expenses');
      await page.click('[data-testid="pending-tab"]');
      await page.click('[data-testid="expense-item"]:first-child [data-testid="approve-btn"]');
      await page.click('[data-testid="confirm-approve-btn"]');

      // Check for notification
      await expect(page.locator('[data-testid="notification-toast"]')).toBeVisible();
      await expect(page.locator('[data-testid="notification-toast"]')).toContainText('Expense approved');

      // Employee should receive notification (in real app, this would be email/in-app notification)
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // Should see updated status
      await expect(page.locator('[data-testid="expense-status"]')).toContainText('Approved');
    });

    test('should maintain comprehensive audit trail', async ({ page }) => {
      // Setup: Employee submits expense
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      await page.click('[data-testid="expense-item"]:first-child [data-testid="submit-approval-btn"]');

      // Manager approves with comments
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/expenses');
      await page.click('[data-testid="pending-tab"]');
      await page.click('[data-testid="expense-item"]:first-child [data-testid="approve-btn"]');
      await page.fill('[data-testid="approval-comments"]', 'Approved for quarterly budget');
      await page.click('[data-testid="confirm-approve-btn"]');

      // Check audit trail
      await page.click('[data-testid="expense-item"]:first-child [data-testid="audit-trail-btn"]');

      await expect(page.locator('[data-testid="audit-entry"]')).toHaveCount(3); // Created, Submitted, Approved
      await expect(page.locator('[data-testid="audit-entry"]:nth-child(1)')).toContainText('Created');
      await expect(page.locator('[data-testid="audit-entry"]:nth-child(2)')).toContainText('Submitted for approval');
      await expect(page.locator('[data-testid="audit-entry"]:nth-child(3)')).toContainText('Approved');
      await expect(page.locator('[data-testid="audit-entry"]:nth-child(3)')).toContainText('Approved for quarterly budget');
    });

    test('should enforce approval permissions', async ({ page }) => {
      // Setup: Employee submits expense
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');
      await helpers.createTestExpense(EXPENSE_DATA.basic);
      await page.click('[data-testid="expense-item"]:first-child [data-testid="submit-approval-btn"]');

      // Another employee tries to approve (should fail)
      await helpers.login('employee2@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await expect(page.locator('[data-testid="approve-btn"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="reject-btn"]')).not.toBeVisible();
    });
  });

  // TC-EXP-007: OCR Receipt Processing
  test.describe('TC-EXP-007: OCR Receipt Processing', () => {
    test('should process receipt image and auto-fill fields', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Upload receipt image
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/sample-receipt.jpg');

      // Wait for OCR processing
      await expect(page.locator('[data-testid="ocr-processing"]')).toBeVisible();
      await expect(page.locator('[data-testid="ocr-processing"]')).not.toBeVisible();

      // Verify auto-filled fields
      await expect(page.locator('[data-testid="expense-amount"]')).toHaveValue('45.99');
      await expect(page.locator('[data-testid="expense-date"]')).toHaveValue('2024-01-15');
      await expect(page.locator('[data-testid="expense-merchant"]')).toHaveValue('Staples');

      // Check confidence scores
      await expect(page.locator('[data-testid="amount-confidence"]')).toBeVisible();
      await expect(page.locator('[data-testid="date-confidence"]')).toBeVisible();
      await expect(page.locator('[data-testid="merchant-confidence"]')).toBeVisible();
    });

    test('should allow manual override of OCR suggestions', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Upload receipt
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/sample-receipt.jpg');

      // Wait for OCR
      await page.waitForSelector('[data-testid="expense-amount"]', { timeout: 5000 });

      // Override OCR suggestions
      await page.fill('[data-testid="expense-amount"]', '50.00');
      await page.fill('[data-testid="expense-merchant"]', 'Office Depot');

      // Submit
      await page.fill('[data-testid="expense-description"]', 'Manual override test');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.click('[data-testid="submit-expense-btn"]');

      // Verify manual values are saved
      await expect(page.locator('[data-testid="expense-amount-display"]')).toContainText('$50.00');
      await expect(page.locator('[data-testid="expense-merchant-display"]')).toContainText('Office Depot');
    });

    test('should handle OCR processing errors gracefully', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Upload corrupted or unreadable image
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/corrupted-receipt.jpg');

      // Should show error but allow manual entry
      await expect(page.locator('[data-testid="ocr-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="ocr-error"]')).toContainText('Could not process receipt');

      // Manual entry should still work
      await page.fill('[data-testid="expense-description"]', 'Manual entry after OCR failure');
      await page.fill('[data-testid="expense-amount"]', '25.00');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should show OCR confidence indicators', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Upload receipt
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/high-confidence-receipt.jpg');

      // Wait for OCR
      await page.waitForSelector('[data-testid="amount-confidence"]');

      // High confidence should be indicated
      await expect(page.locator('[data-testid="amount-confidence"]')).toHaveClass('high-confidence');
      await expect(page.locator('[data-testid="amount-confidence"]')).toContainText('95%');

      // Low confidence should be flagged
      await expect(page.locator('[data-testid="low-confidence-warning"]')).not.toBeVisible();
    });

    test('should store OCR data with expense record', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Upload and process receipt
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/sample-receipt.jpg');

      await page.waitForSelector('[data-testid="expense-amount"]');
      await page.fill('[data-testid="expense-description"]', 'OCR data storage test');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.click('[data-testid="submit-expense-btn"]');

      // View expense details
      await page.click('[data-testid="expense-item"]:first-child [data-testid="view-details-btn"]');

      // Verify OCR data is stored
      await expect(page.locator('[data-testid="ocr-data-section"]')).toBeVisible();
      await expect(page.locator('[data-testid="ocr-confidence-scores"]')).toBeVisible();
      await expect(page.locator('[data-testid="ocr-original-image"]')).toBeVisible();
    });
  });

  // TC-EXP-008: AI Categorization
  test.describe('TC-EXP-008: AI-Powered Category Suggestions', () => {
    test('should suggest categories based on description', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Type description that should trigger AI suggestions
      await page.fill('[data-testid="expense-description"]', 'Flight tickets to New York conference');

      // Wait for AI suggestion
      await expect(page.locator('[data-testid="ai-category-suggestion"]')).toBeVisible();
      await expect(page.locator('[data-testid="ai-category-suggestion"]')).toContainText('Travel');

      // Accept suggestion
      await page.click('[data-testid="accept-ai-suggestion-btn"]');

      // Verify category is set
      await expect(page.locator('[data-testid="expense-category"]')).toHaveValue('Travel');
    });

    test('should show multiple category suggestions', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Type ambiguous description
      await page.fill('[data-testid="expense-description"]', 'Uber ride');

      // Should show multiple suggestions
      await expect(page.locator('[data-testid="ai-category-suggestions"]')).toBeVisible();
      await expect(page.locator('[data-testid="category-option"]')).toHaveCount(2); // Could be Travel or Transportation

      // Select first option
      await page.click('[data-testid="category-option"]:first-child');
      await expect(page.locator('[data-testid="expense-category"]')).not.toHaveValue('');
    });

    test('should allow user feedback on suggestions', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      await page.fill('[data-testid="expense-description"]', 'Coffee meeting with client');

      // Wait for suggestion
      await page.waitForSelector('[data-testid="ai-category-suggestion"]');

      // Provide feedback (thumbs up/down)
      await page.click('[data-testid="feedback-thumbs-up-btn"]');

      // Should show thank you message
      await expect(page.locator('[data-testid="feedback-confirmation"]')).toBeVisible();
    });

    test('should fallback gracefully when AI is unavailable', async ({ page }) => {
      // Simulate AI service failure
      await page.context().setOffline(true);

      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      await page.fill('[data-testid="expense-description"]', 'Test expense');

      // Should not show AI suggestions, but form should still work
      await expect(page.locator('[data-testid="ai-category-suggestion"]')).not.toBeVisible();

      // Manual category selection should work
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-amount"]', '100');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should improve suggestions over time', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // First expense
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Team building dinner');
      await page.waitForSelector('[data-testid="ai-category-suggestion"]');
      await page.click('[data-testid="accept-ai-suggestion-btn"]');
      await page.fill('[data-testid="expense-amount"]', '200');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Second similar expense
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Client dinner meeting');

      // AI should be more confident/accurate with learning
      await expect(page.locator('[data-testid="ai-confidence-high"]')).toBeVisible();
    });

    test('should respect user category preferences', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      // User has previously categorized similar items as "Meals"
      // First, create a learning example
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Business lunch');
      await page.selectOption('[data-testid="expense-category"]', 'Meals'); // Manual override
      await page.fill('[data-testid="expense-amount"]', '50');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Second expense with similar description
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Working lunch with team');

      // AI should learn from user's previous categorization
      await expect(page.locator('[data-testid="ai-category-suggestion"]')).toContainText('Meals');
    });
  });

  // TC-EXP-009: Multi-Currency Support
  test.describe('TC-EXP-009: Multi-Currency Expense Entry', () => {
    test('should convert foreign currency amounts', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Select EUR currency
      await page.selectOption('[data-testid="expense-currency"]', 'EUR');

      // Enter amount in EUR
      await page.fill('[data-testid="expense-amount"]', '150.00');

      // Verify USD conversion (assuming 1 EUR = 1.08 USD)
      await expect(page.locator('[data-testid="converted-amount"]')).toContainText('$162.00');

      // Fill other fields and submit
      await page.fill('[data-testid="expense-description"]', 'European conference registration');
      await page.selectOption('[data-testid="expense-category"]', 'Professional Development');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Verify both amounts are stored
      await expect(page.locator('[data-testid="original-amount"]')).toContainText('€150.00');
      await expect(page.locator('[data-testid="converted-amount"]')).toContainText('$162.00');
    });

    test('should handle exchange rate updates', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      await page.selectOption('[data-testid="expense-currency"]', 'GBP');
      await page.fill('[data-testid="expense-amount"]', '100.00');

      // Check initial conversion
      const initialConversion = await page.locator('[data-testid="converted-amount"]').textContent();

      // Simulate exchange rate update (in real app, this would be automatic)
      await page.click('[data-testid="refresh-rates-btn"]');

      // Conversion should update
      await expect(page.locator('[data-testid="converted-amount"]')).not.toHaveText(initialConversion);
    });

    test('should allow manual exchange rate override', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      await page.selectOption('[data-testid="expense-currency"]', 'CAD');
      await page.fill('[data-testid="expense-amount"]', '200.00');

      // Override exchange rate
      await page.click('[data-testid="manual-rate-toggle"]');
      await page.fill('[data-testid="manual-exchange-rate"]', '1.25');

      // Verify custom conversion
      await expect(page.locator('[data-testid="converted-amount"]')).toContainText('$250.00'); // 200 * 1.25

      // Submit and verify
      await page.fill('[data-testid="expense-description"]', 'Canadian supplier payment');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should display expenses in different currencies', async ({ page }) => {
      // Create expense in EUR
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');
      await page.selectOption('[data-testid="expense-currency"]', 'EUR');
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.fill('[data-testid="expense-description"]', 'Euro expense');
      await page.selectOption('[data-testid="expense-category"]', 'Travel');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Switch display currency
      await page.click('[data-testid="currency-selector"]');
      await page.click('[data-testid="currency-option-GBP"]');

      // Should show amounts in GBP
      await expect(page.locator('[data-testid="expense-amount-display"]')).toContainText('£85.00'); // Approximate conversion
    });

    test('should handle historical exchange rates', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Set past date
      await page.fill('[data-testid="expense-date"]', '2023-06-15');

      await page.selectOption('[data-testid="expense-currency"]', 'JPY');
      await page.fill('[data-testid="expense-amount"]', '50000');

      // Should use historical exchange rate for June 2023
      await expect(page.locator('[data-testid="converted-amount"]')).toBeVisible();
      await expect(page.locator('[data-testid="historical-rate-notice"]')).toContainText('Historical rate');
    });

    test('should validate currency format', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      await page.selectOption('[data-testid="expense-currency"]', 'USD');
      await page.fill('[data-testid="expense-amount"]', 'invalid-amount');

      await page.fill('[data-testid="expense-description"]', 'Test expense');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      await expect(page.locator('[data-testid="error-amount"]')).toContainText('Invalid currency format');
    });
  });
});
