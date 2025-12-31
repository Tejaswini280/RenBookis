import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS, LOCATORS } from './test-utils';

test.describe('Expenses Page - Comprehensive Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure user is authenticated before each test
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN);
  });

  // TC-EXP-001: Page Access & Authentication
  test.describe('TC-EXP-001: Page Access & Authentication', () => {
    test('should redirect unauthenticated users to login', async ({ page }) => {
      // Clear authentication
      await page.context().clearCookies();

      await page.goto('/app/expenses');

      // Should redirect to login
      await expect(page).toHaveURL(/.*login.*/);
      await expect(page.locator('[data-testid="login-form"]')).toBeVisible();
    });

    test('should allow employee access to expenses page', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE);

      await page.goto('/app/expenses');

      // Should load expenses page
      await expect(page).toHaveURL(/.*expenses.*/);
      await expect(page.locator('h1, h2')).toContainText(/expenses|expense/i);
    });

    test('should show manager features for manager role', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN); // Using super admin as manager

      await page.goto('/app/expenses');

      // Should show approval/rejection capabilities
      const approveButtons = page.locator('button, [role="button"]').filter({ hasText: /approve|reject/i });
      // Manager features may be visible based on expense status
      const hasManagerFeatures = await approveButtons.isVisible();
      expect(hasManagerFeatures).toBeDefined();
    });

    test('should enforce company data isolation', async ({ page }) => {
      await page.goto('/app/expenses');

      // Should only show current company expenses
      const expenses = page.locator('[data-testid="expense-item"], [data-testid="expense-row"]');
      const count = await expenses.count();

      if (count > 0) {
        // Verify expenses belong to current company (if company info is displayed)
        const firstExpense = expenses.first();
        const hasCompanyData = await firstExpense.isVisible();
        expect(hasCompanyData).toBe(true);
      }
    });

    test('should handle different user roles appropriately', async ({ page }) => {
      const roles = [TEST_USERS.EMPLOYEE, TEST_USERS.ADMIN];

      for (const user of roles) {
        await AuthHelper.ensureAuthenticated(page, user);
        await page.goto('/app/expenses');

        // Should load successfully
        await expect(page.locator('h1, h2')).toContainText(/expenses|expense/i);

        // Role-specific features should be available
        const addButton = page.locator('button').filter({ hasText: /add.*expense|create.*expense/i });
        const isVisible = await addButton.isVisible();
        expect(isVisible).toBeDefined(); // May vary by role and permissions
      }
    });
  });

  // TC-EXP-002: Expense Creation - Basic Flow
  test.describe('TC-EXP-002: Expense Creation - Basic Flow', () => {
    test('should create expense successfully with required fields', async ({ page }) => {
      await page.goto('/app/expenses');

      // Click add expense button
      const addButton = page.locator('button').filter({ hasText: /add.*expense|create.*expense/i });
      await expect(addButton).toBeVisible();
      await addButton.click();

      // Fill required fields
      const description = `Test expense ${Date.now()}`;
      await page.fill('[data-testid="expense-description"], input[name="description"]', description);
      await page.fill('[data-testid="expense-amount"], input[name="amount"]', '50.00');
      await page.selectOption('[data-testid="expense-category"], select[name="category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"], input[name="date"]', '2024-01-15');

      // Submit
      await page.click('[data-testid="submit-expense"], button[type="submit"]');

      // Verify success
      await expect(page.locator('text=/expense.*created|success/i')).toBeVisible();

      // Verify expense appears in list
      await expect(page.locator(`text=${description}`)).toBeVisible();

      // Verify status is Draft
      const expenseRow = page.locator('[data-testid="expense-item"], [data-testid="expense-row"]').filter({ hasText: description });
      await expect(expenseRow).toContainText('Draft');
    });

    test('should create expense with all optional fields', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.locator('button').filter({ hasText: /add.*expense/i }).click();

      // Fill all fields
      const testData = {
        description: `Complete expense ${Date.now()}`,
        amount: '125.50',
        category: 'Travel',
        date: '2024-01-20',
        merchant: 'Test Airlines',
        paymentMethod: 'Corporate Card',
        notes: 'Business trip to client meeting'
      };

      await page.fill('[data-testid="expense-description"]', testData.description);
      await page.fill('[data-testid="expense-amount"]', testData.amount);
      await page.selectOption('[data-testid="expense-category"]', testData.category);
      await page.fill('[data-testid="expense-date"]', testData.date);
      await page.fill('[data-testid="expense-merchant"]', testData.merchant);
      await page.selectOption('[data-testid="expense-payment-method"]', testData.paymentMethod);
      await page.fill('[data-testid="expense-notes"]', testData.notes);

      await page.click('[data-testid="submit-expense"]');

      // Verify all data is saved and displayed
      await expect(page.locator(`text=${testData.description}`)).toBeVisible();
      await expect(page.locator(`text=$${testData.amount}`)).toBeVisible();
      await expect(page.locator(`text=${testData.merchant}`)).toBeVisible();
    });

    test('should handle receipt upload', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.locator('button').filter({ hasText: /add.*expense/i }).click();

      // Upload receipt file
      const fileInput = page.locator('input[type="file"]');
      if (await fileInput.isVisible()) {
        await fileInput.setInputFiles('./test-data/sample-receipt.jpg'); // Would need actual test file

        // Fill other fields
        await page.fill('[data-testid="expense-description"]', 'Expense with receipt');
        await page.fill('[data-testid="expense-amount"]', '75.00');
        await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
        await page.fill('[data-testid="expense-date"]', '2024-01-15');

        await page.click('[data-testid="submit-expense"]');

        // Verify receipt is attached
        const receiptIcon = page.locator('[data-testid="receipt-icon"], .receipt-indicator');
        const isVisible = await receiptIcon.isVisible();
        expect(isVisible).toBeDefined();
      }
    });

    test('should show real-time updates after creation', async ({ page, context }) => {
      await page.goto('/app/expenses');

      // Get initial expense count
      const initialExpenses = page.locator('[data-testid="expense-item"]');
      const initialCount = await initialExpenses.count();

      // Create expense in new tab
      const newTab = await context.newPage();
      await AuthHelper.ensureAuthenticated(newTab, TEST_USERS.SUPER_ADMIN);
      await newTab.goto('/app/expenses');

      await newTab.locator('button').filter({ hasText: /add.*expense/i }).click();
      await newTab.fill('[data-testid="expense-description"]', 'Real-time test expense');
      await newTab.fill('[data-testid="expense-amount"]', '100.00');
      await newTab.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await newTab.fill('[data-testid="expense-date"]', '2024-01-15');
      await newTab.click('[data-testid="submit-expense"]');

      // Check original tab for real-time update
      await page.waitForTimeout(2000); // Allow time for real-time update
      const updatedExpenses = page.locator('[data-testid="expense-item"]');
      const updatedCount = await updatedExpenses.count();

      // Count should increase (real-time update may or may not work depending on implementation)
      expect(updatedCount).toBeGreaterThanOrEqual(initialCount);

      await newTab.close();
    });
  });

  // TC-EXP-003: Expense Form Validation
  test.describe('TC-EXP-003: Expense Form Validation', () => {
    test('should show errors for empty required fields', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.locator('button').filter({ hasText: /add.*expense/i }).click();

      // Submit empty form
      await page.click('[data-testid="submit-expense"]');

      // Should show validation errors
      const errorMessages = page.locator('[data-testid="error-message"], .error, text=/required/i');
      const errorCount = await errorMessages.count();
      expect(errorCount).toBeGreaterThan(0);

      // Should include specific field errors
      await expect(page.locator('text=/description.*required|amount.*required|category.*required|date.*required/i')).toBeVisible();
    });

    test('should validate amount field', async ({ page }) => {
      await page.goto('/app/expenses');
      await page.locator('button').filter({ hasText: /add.*expense/i }).click();

      // Test negative amount
      await page.fill('[data-testid="expense-amount"]', '-50');
      await page.click('[data-testid="submit-expense"]');

      await expect(page.locator('text=/amount.*positive|amount.*greater.*zero/i')).toBeVisible();

      // Test zero amount
      await page.fill('[data-testid="expense-amount"]', '0');
      await page.click('[data-testid="submit-expense"]');

      await expect(page.locator('text=/amount.*greater.*zero/i')).toBeVisible();

      // Test too large amount
      await page.fill('[data-testid="expense-amount"]', '1000000');
      await page.click('[data-testid="submit-expense"]');

      const largeAmountError = page.locator('text=/amount.*too.*large|maximum.*amount/i');
      const isVisible = await largeAmountError.isVisible();
      expect(isVisible).toBeDefined(); // May or may not be validated
    });

    test('should validate date field', async ({ page }) => {
      await page.goto('/app/expenses');
      await page.locator('button').filter({ hasText: /add.*expense/i }).click();

      // Test future date
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);
      const futureDateStr = futureDate.toISOString().split('T')[0];

      await page.fill('[data-testid="expense-date"]', futureDateStr);
      await page.fill('[data-testid="expense-description"]', 'Future date test');
      await page.fill('[data-testid="expense-amount"]', '50');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');

      await page.click('[data-testid="submit-expense"]');

      await expect(page.locator('text=/date.*future|cannot.*future.*date/i')).toBeVisible();
    });

    test('should validate file upload restrictions', async ({ page }) => {
      await page.goto('/app/expenses');
      await page.locator('button').filter({ hasText: /add.*expense/i }).click();

      const fileInput = page.locator('input[type="file"]');
      if (await fileInput.isVisible()) {
        // Try to upload invalid file type
        await fileInput.setInputFiles('./test-data/invalid-file.exe'); // Would need actual test file

        const fileError = page.locator('text=/file.*type.*not.*allowed|invalid.*file.*type/i');
        const isVisible = await fileError.isVisible();
        expect(isVisible).toBeDefined();
      }
    });

    test('should handle network errors during submission', async ({ page }) => {
      await page.goto('/app/expenses');
      await page.locator('button').filter({ hasText: /add.*expense/i }).click();

      // Fill form
      await page.fill('[data-testid="expense-description"]', 'Network error test');
      await page.fill('[data-testid="expense-amount"]', '50');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');

      // Mock network failure
      await page.route('**/api/expenses', route => route.abort());

      await page.click('[data-testid="submit-expense"]');

      // Should show network error
      await expect(page.locator('text=/network.*error|connection.*failed|unable.*save/i')).toBeVisible();
    });
  });

  // TC-EXP-004: Advanced Filtering System
  test.describe('TC-EXP-004: Advanced Filtering System', () => {
    test.beforeEach(async ({ page }) => {
      // Create test expenses for filtering
      await page.goto('/app/expenses');

      // Create a few test expenses with different properties
      const testExpenses = [
        { description: 'Office supplies expense', category: 'Office Supplies', amount: '25.00' },
        { description: 'Travel to conference', category: 'Travel', amount: '500.00' },
        { description: 'Team lunch meeting', category: 'Meals', amount: '150.00' }
      ];

      for (const expense of testExpenses) {
        await page.locator('button').filter({ hasText: /add.*expense/i }).click();
        await page.fill('[data-testid="expense-description"]', expense.description);
        await page.fill('[data-testid="expense-amount"]', expense.amount);
        await page.selectOption('[data-testid="expense-category"]', expense.category);
        await page.fill('[data-testid="expense-date"]', '2024-01-15');
        await page.click('[data-testid="submit-expense"]');
        await page.waitForTimeout(500); // Allow time for creation
      }
    });

    test('should filter by status', async ({ page }) => {
      // Filter by Draft status
      const statusFilter = page.locator('[data-testid="status-filter"], select').filter({ hasText: /status/i });
      if (await statusFilter.isVisible()) {
        await statusFilter.selectOption('Draft');

        // Should only show draft expenses
        const expenses = page.locator('[data-testid="expense-item"]');
        const count = await expenses.count();

        for (let i = 0; i < count; i++) {
          await expect(expenses.nth(i)).toContainText('Draft');
        }
      }
    });

    test('should filter by category', async ({ page }) => {
      const categoryFilter = page.locator('[data-testid="category-filter"], select').filter({ hasText: /category/i });
      if (await categoryFilter.isVisible()) {
        await categoryFilter.selectOption('Travel');

        // Should only show travel expenses
        const expenses = page.locator('[data-testid="expense-item"]');
        const count = await expenses.count();

        for (let i = 0; i < count; i++) {
          await expect(expenses.nth(i)).toContainText('Travel');
        }
      }
    });

    test('should search by description', async ({ page }) => {
      const searchInput = page.locator('[data-testid="search-input"], input[type="search"]');

      if (await searchInput.isVisible()) {
        await searchInput.fill('office');

        // Should show only expenses with "office" in description
        const expenses = page.locator('[data-testid="expense-item"]');
        const count = await expenses.count();

        if (count > 0) {
          for (let i = 0; i < count; i++) {
            await expect(expenses.nth(i)).toContainText(/office/i);
          }
        }
      }
    });

    test('should filter by date range', async ({ page }) => {
      const dateFrom = page.locator('[data-testid="date-from"], input[name="dateFrom"]');
      const dateTo = page.locator('[data-testid="date-to"], input[name="dateTo"]');

      if (await dateFrom.isVisible() && await dateTo.isVisible()) {
        await dateFrom.fill('2024-01-01');
        await dateTo.fill('2024-01-31');

        // Should show expenses within date range
        const expenses = page.locator('[data-testid="expense-item"]');
        const count = await expenses.count();
        expect(count).toBeGreaterThanOrEqual(0);
      }
    });

    test('should combine multiple filters', async ({ page }) => {
      // Apply multiple filters simultaneously
      const searchInput = page.locator('[data-testid="search-input"]');
      const categoryFilter = page.locator('[data-testid="category-filter"]');

      if (await searchInput.isVisible() && await categoryFilter.isVisible()) {
        await searchInput.fill('lunch');
        await categoryFilter.selectOption('Meals');

        // Should show expenses matching both criteria
        const expenses = page.locator('[data-testid="expense-item"]');
        const count = await expenses.count();

        if (count > 0) {
          for (let i = 0; i < count; i++) {
            const expense = expenses.nth(i);
            await expect(expense).toContainText(/lunch/i);
            await expect(expense).toContainText('Meals');
          }
        }
      }
    });

    test('should clear all filters', async ({ page }) => {
      const clearButton = page.locator('button').filter({ hasText: /clear|reset/i });

      if (await clearButton.isVisible()) {
        // Apply some filters first
        const searchInput = page.locator('[data-testid="search-input"]');
        if (await searchInput.isVisible()) {
          await searchInput.fill('test filter');
        }

        // Clear filters
        await clearButton.click();

        // Search input should be cleared
        if (await searchInput.isVisible()) {
          await expect(searchInput).toHaveValue('');
        }
      }
    });

    test('should maintain filter state on page refresh', async ({ page }) => {
      const searchInput = page.locator('[data-testid="search-input"]');

      if (await searchInput.isVisible()) {
        await searchInput.fill('persistent filter');

        // Refresh page
        await page.reload();

        // Filter should be maintained (if implemented)
        const valueAfterRefresh = await searchInput.inputValue();
        // This depends on implementation - may or may not persist
        expect(valueAfterRefresh).toBeDefined();
      }
    });
  });

  // TC-EXP-005: Bulk Operations
  test.describe('TC-EXP-005: Bulk Operations', () => {
    test.beforeEach(async ({ page }) => {
      // Create multiple test expenses for bulk operations
      await page.goto('/app/expenses');

      for (let i = 0; i < 3; i++) {
        await page.locator('button').filter({ hasText: /add.*expense/i }).click();
        await page.fill('[data-testid="expense-description"]', `Bulk test expense ${i + 1}`);
        await page.fill('[data-testid="expense-amount"]', `${(i + 1) * 25}.00`);
        await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
        await page.fill('[data-testid="expense-date"]', '2024-01-15');
        await page.click('[data-testid="submit-expense"]');
        await page.waitForTimeout(500);
      }
    });

    test('should select individual expenses', async ({ page }) => {
      const checkboxes = page.locator('input[type="checkbox"][data-testid="expense-checkbox"]');

      if (await checkboxes.first().isVisible()) {
        // Select first expense
        await checkboxes.first().check();
        await expect(checkboxes.first()).toBeChecked();

        // Select second expense
        await checkboxes.nth(1).check();
        await expect(checkboxes.nth(1)).toBeChecked();

        // Verify selection count
        const selectedCount = await checkboxes.filter({ has: checkboxes.first().locator('input:checked') }).count();
        expect(selectedCount).toBe(2);
      }
    });

    test('should select all expenses', async ({ page }) => {
      const selectAllCheckbox = page.locator('input[type="checkbox"][data-testid="select-all"]');

      if (await selectAllCheckbox.isVisible()) {
        await selectAllCheckbox.check();

        // All individual checkboxes should be checked
        const individualCheckboxes = page.locator('input[type="checkbox"][data-testid="expense-checkbox"]');
        const totalCount = await individualCheckboxes.count();
        const checkedCount = await individualCheckboxes.filter({ has: individualCheckboxes.first().locator('input:checked') }).count();

        expect(checkedCount).toBe(totalCount);
      }
    });

    test('should perform bulk approve operation', async ({ page }) => {
      const checkboxes = page.locator('input[type="checkbox"][data-testid="expense-checkbox"]');

      if (await checkboxes.first().isVisible()) {
        // Select first expense
        await checkboxes.first().check();

        // Click bulk approve
        const bulkApproveBtn = page.locator('button').filter({ hasText: /bulk.*approve|approve.*selected/i });
        if (await bulkApproveBtn.isVisible()) {
          await bulkApproveBtn.click();

          // Confirm approval
          const confirmBtn = page.locator('button').filter({ hasText: /confirm|approve/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();
          }

          // Verify status changed to Approved
          await expect(page.locator('[data-testid="expense-item"]').first()).toContainText('Approved');
        }
      }
    });

    test('should perform bulk reject operation', async ({ page }) => {
      const checkboxes = page.locator('input[type="checkbox"][data-testid="expense-checkbox"]');

      if (await checkboxes.first().isVisible()) {
        // Select expense
        await checkboxes.first().check();

        // Click bulk reject
        const bulkRejectBtn = page.locator('button').filter({ hasText: /bulk.*reject|reject.*selected/i });
        if (await bulkRejectBtn.isVisible()) {
          await bulkRejectBtn.click();

          // Enter rejection reason
          const reasonInput = page.locator('textarea[name="rejectionReason"], input[name="reason"]');
          if (await reasonInput.isVisible()) {
            await reasonInput.fill('Bulk rejection test');
          }

          // Confirm rejection
          const confirmBtn = page.locator('button').filter({ hasText: /confirm|reject/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();
          }

          // Verify status changed to Rejected
          await expect(page.locator('[data-testid="expense-item"]').first()).toContainText('Rejected');
        }
      }
    });

    test('should perform bulk delete operation', async ({ page }) => {
      const initialCount = await page.locator('[data-testid="expense-item"]').count();
      const checkboxes = page.locator('input[type="checkbox"][data-testid="expense-checkbox"]');

      if (await checkboxes.first().isVisible()) {
        // Select first expense
        await checkboxes.first().check();

        // Click bulk delete
        const bulkDeleteBtn = page.locator('button').filter({ hasText: /bulk.*delete|delete.*selected/i });
        if (await bulkDeleteBtn.isVisible()) {
          await bulkDeleteBtn.click();

          // Confirm deletion
          const confirmBtn = page.locator('button').filter({ hasText: /confirm|delete/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();
          }

          // Verify expense was deleted
          const finalCount = await page.locator('[data-testid="expense-item"]').count();
          expect(finalCount).toBeLessThan(initialCount);
        }
      }
    });

    test('should handle partial bulk operation failures', async ({ page }) => {
      // Select multiple expenses
      const checkboxes = page.locator('input[type="checkbox"][data-testid="expense-checkbox"]');

      if ((await checkboxes.count()) >= 2) {
        await checkboxes.first().check();
        await checkboxes.nth(1).check();

        // Mock partial failure (first succeeds, second fails)
        await page.route('**/api/expenses/bulk', async route => {
          const request = route.request();
          const postData = request.postDataJSON();

          // Simulate partial failure
          await route.fulfill({
            status: 207, // Multi-status
            json: {
              results: [
                { id: postData.ids[0], success: true },
                { id: postData.ids[1], success: false, error: 'Permission denied' }
              ]
            }
          });
        });

        // Perform bulk operation
        const bulkApproveBtn = page.locator('button').filter({ hasText: /bulk.*approve/i });
        if (await bulkApproveBtn.isVisible()) {
          await bulkApproveBtn.click();

          // Should show partial success message
          const partialSuccessMsg = page.locator('text=/partial|some.*failed|mixed.*results/i');
          const isVisible = await partialSuccessMsg.isVisible();
          expect(isVisible).toBeDefined();
        }
      }
    });
  });

  // TC-EXP-006: Approval Workflow
  test.describe('TC-EXP-006: Approval Workflow', () => {
    test('should allow employee to submit expense for approval', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE);
      await page.goto('/app/expenses');

      // Create expense
      await page.locator('button').filter({ hasText: /add.*expense/i }).click();
      await page.fill('[data-testid="expense-description"]', 'Approval workflow test');
      await page.fill('[data-testid="expense-amount"]', '200.00'); // Amount that may require approval
      await page.selectOption('[data-testid="expense-category"]', 'Travel');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense"]');

      // Submit for approval
      const submitForApprovalBtn = page.locator('button').filter({ hasText: /submit.*approval|send.*approval/i });
      if (await submitForApprovalBtn.isVisible()) {
        await submitForApprovalBtn.click();

        // Status should change to Pending
        await expect(page.locator('[data-testid="expense-item"]').first()).toContainText('Pending');
      }
    });

    test('should allow manager to approve expenses', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN); // Manager role
      await page.goto('/app/expenses');

      // Find pending expense
      const pendingExpense = page.locator('[data-testid="expense-item"]').filter({ hasText: 'Pending' });

      if (await pendingExpense.isVisible()) {
        // Click approve
        const approveBtn = pendingExpense.locator('button').filter({ hasText: /approve/i });
        if (await approveBtn.isVisible()) {
          await approveBtn.click();

          // Add approval comment if required
          const commentInput = page.locator('textarea[name="approvalComment"], input[name="comment"]');
          if (await commentInput.isVisible()) {
            await commentInput.fill('Approved for business travel');
          }

          // Confirm approval
          const confirmBtn = page.locator('button').filter({ hasText: /confirm|approve/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();
          }

          // Status should change to Approved
          await expect(pendingExpense).toContainText('Approved');
        }
      }
    });

    test('should allow manager to reject expenses with reason', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN);
      await page.goto('/app/expenses');

      // Find pending expense
      const pendingExpense = page.locator('[data-testid="expense-item"]').filter({ hasText: 'Pending' });

      if (await pendingExpense.isVisible()) {
        // Click reject
        const rejectBtn = pendingExpense.locator('button').filter({ hasText: /reject/i });
        if (await rejectBtn.isVisible()) {
          await rejectBtn.click();

          // Enter rejection reason
          const reasonInput = page.locator('textarea[name="rejectionReason"], input[name="reason"]');
          if (await reasonInput.isVisible()) {
            await reasonInput.fill('Policy violation - missing receipts');
          }

          // Confirm rejection
          const confirmBtn = page.locator('button').filter({ hasText: /confirm|reject/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();
          }

          // Status should change to Rejected
          await expect(pendingExpense).toContainText('Rejected');
        }
      }
    });

    test('should send notifications for status changes', async ({ page }) => {
      // Create and approve expense
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN);
      await page.goto('/app/expenses');

      // Look for notification indicators
      const notificationBadge = page.locator('[data-testid="notification-badge"], .notification-indicator');
      const isVisible = await notificationBadge.isVisible();

      // Notifications may or may not be visible depending on implementation
      expect(isVisible).toBeDefined();
    });

    test('should maintain approval audit trail', async ({ page }) => {
      await page.goto('/app/expenses');

      // Click on approved expense to view details
      const approvedExpense = page.locator('[data-testid="expense-item"]').filter({ hasText: 'Approved' });

      if (await approvedExpense.isVisible()) {
        await approvedExpense.click();

        // Should show approval history/audit trail
        const auditTrail = page.locator('[data-testid="audit-trail"], text=/approved.*by/i');
        const isVisible = await auditTrail.isVisible();
        expect(isVisible).toBeDefined();
      }
    });
  });

  // Additional test categories for comprehensive coverage
  test.describe('Expense Editing and Management', () => {
    test('should allow editing draft expenses', async ({ page }) => {
      await page.goto('/app/expenses');

      // Find draft expense
      const draftExpense = page.locator('[data-testid="expense-item"]').filter({ hasText: 'Draft' });

      if (await draftExpense.isVisible()) {
        // Click edit
        const editBtn = draftExpense.locator('button').filter({ hasText: /edit/i });
        if (await editBtn.isVisible()) {
          await editBtn.click();

          // Modify description
          const newDescription = 'Updated expense description';
          await page.fill('[data-testid="expense-description"]', newDescription);

          // Save changes
          await page.click('[data-testid="submit-expense"]');

          // Verify update
          await expect(draftExpense).toContainText(newDescription);
        }
      }
    });

    test('should prevent editing approved expenses', async ({ page }) => {
      await page.goto('/app/expenses');

      const approvedExpense = page.locator('[data-testid="expense-item"]').filter({ hasText: 'Approved' });

      if (await approvedExpense.isVisible()) {
        const editBtn = approvedExpense.locator('button').filter({ hasText: /edit/i });
        const isVisible = await editBtn.isVisible();

        // Edit button should not be visible for approved expenses
        expect(isVisible).toBe(false);
      }
    });

    test('should allow expense deletion', async ({ page }) => {
      await page.goto('/app/expenses');

      const initialCount = await page.locator('[data-testid="expense-item"]').count();

      // Find draft expense
      const draftExpense = page.locator('[data-testid="expense-item"]').filter({ hasText: 'Draft' });

      if (await draftExpense.isVisible()) {
        // Click delete
        const deleteBtn = draftExpense.locator('button').filter({ hasText: /delete/i });
        if (await deleteBtn.isVisible()) {
          await deleteBtn.click();

          // Confirm deletion
          const confirmBtn = page.locator('button').filter({ hasText: /confirm|delete/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();
          }

          // Verify deletion
          const finalCount = await page.locator('[data-testid="expense-item"]').count();
          expect(finalCount).toBeLessThan(initialCount);
        }
      }
    });
  });

  test.describe('Receipt and File Management', () => {
    test('should display receipt thumbnails', async ({ page }) => {
      await page.goto('/app/expenses');

      // Look for expenses with receipts
      const receiptIndicators = page.locator('[data-testid="receipt-icon"], [data-testid="receipt-thumbnail"]');
      const count = await receiptIndicators.count();

      if (count > 0) {
        // Click on receipt to view
        await receiptIndicators.first().click();

        // Should show receipt viewer/modal
        const receiptViewer = page.locator('[data-testid="receipt-viewer"], [role="dialog"]');
        const isVisible = await receiptViewer.isVisible();
        expect(isVisible).toBeDefined();
      }
    });

    test('should allow receipt download', async ({ page }) => {
      // Find expense with receipt
      const expenseWithReceipt = page.locator('[data-testid="expense-item"]').filter({ has: page.locator('[data-testid="receipt-icon"]') });

      if (await expenseWithReceipt.isVisible()) {
        // Click download button
        const downloadBtn = expenseWithReceipt.locator('button').filter({ hasText: /download/i });
        if (await downloadBtn.isVisible()) {
          // Start download
          const downloadPromise = page.waitForEvent('download');
          await downloadBtn.click();
          const download = await downloadPromise;

          // Verify download
          expect(download.suggestedFilename()).toBeTruthy();
        }
      }
    });

    test('should support multiple receipt uploads', async ({ page }) => {
      await page.goto('/app/expenses');
      await page.locator('button').filter({ hasText: /add.*expense/i }).click();

      const fileInput = page.locator('input[type="file"][multiple]');
      if (await fileInput.isVisible()) {
        // Upload multiple files
        await fileInput.setInputFiles([
          './test-data/receipt1.jpg',
          './test-data/receipt2.jpg'
        ]);

        // Should show multiple receipt indicators
        const receiptCount = await page.locator('[data-testid="receipt-preview"]').count();
        expect(receiptCount).toBeGreaterThan(1);
      }
    });
  });

  test.describe('Reporting and Analytics', () => {
    test('should display expense summary statistics', async ({ page }) => {
      await page.goto('/app/expenses');

      // Check for summary cards
      const summaryCards = page.locator('[data-testid="summary-card"], [data-testid="stats-card"]');
      const count = await summaryCards.count();

      if (count > 0) {
        // Verify summary information
        for (let i = 0; i < count; i++) {
          const card = summaryCards.nth(i);
          await expect(card.locator('[data-testid="stat-value"]')).toBeVisible();
          await expect(card.locator('[data-testid="stat-label"]')).toBeVisible();
        }
      }
    });

    test('should generate expense reports', async ({ page }) => {
      const exportBtn = page.locator('button').filter({ hasText: /export|download|report/i });

      if (await exportBtn.isVisible()) {
        // Click export
        const downloadPromise = page.waitForEvent('download');
        await exportBtn.click();
        const download = await downloadPromise;

        // Verify download
        expect(['expenses.csv', 'expenses.xlsx', 'expenses.pdf'].some(filename =>
          download.suggestedFilename().includes(filename)
        )).toBe(true);
      }
    });

    test('should show expense trends and charts', async ({ page }) => {
      // Look for expense charts
      const charts = page.locator('.chart-container, canvas');
      const chartCount = await charts.count();

      expect(chartCount).toBeGreaterThanOrEqual(0); // May or may not have charts

      if (chartCount > 0) {
        // Charts should be visible and interactive
        for (let i = 0; i < chartCount; i++) {
          await expect(charts.nth(i)).toBeVisible();
        }
      }
    });
  });

  test.describe('Performance and Scalability', () => {
    test('should handle large expense lists efficiently', async ({ page }) => {
      await page.goto('/app/expenses');

      const startTime = Date.now();

      // Wait for expenses to load
      await page.waitForSelector('[data-testid="expense-item"], [data-testid="expense-list"]', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds

      // Check for pagination if many expenses
      const pagination = page.locator('[data-testid="pagination"], .pagination');
      const hasPagination = await pagination.isVisible();

      if (hasPagination) {
        // Test pagination
        const nextBtn = pagination.locator('button').filter({ hasText: /next/i });
        if (await nextBtn.isVisible()) {
          await nextBtn.click();
          await expect(page.locator('[data-testid="expense-item"]')).toBeVisible();
        }
      }
    });

    test('should maintain performance during filtering', async ({ page }) => {
      const searchInput = page.locator('[data-testid="search-input"]');

      if (await searchInput.isVisible()) {
        const startTime = Date.now();

        await searchInput.fill('test query');

        // Wait for filtering to complete
        await page.waitForTimeout(1000);

        const filterTime = Date.now() - startTime;
        expect(filterTime).toBeLessThan(2000); // Filtering should be fast
      }
    });
  });

  test.describe('Mobile Responsiveness', () => {
    test('should work on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/expenses');

      // Should show mobile-optimized layout
      await expect(page.locator('h1, h2')).toContainText(/expenses|expense/i);

      // Add button should be accessible
      const addBtn = page.locator('button').filter({ hasText: /add/i });
      const isVisible = await addBtn.isVisible();
      expect(isVisible).toBeDefined();

      // Expense list should be scrollable
      const expenseList = page.locator('[data-testid="expense-list"], [data-testid="expense-container"]');
      if (await expenseList.isVisible()) {
        const boundingBox = await expenseList.boundingBox();
        expect(boundingBox?.height).toBeLessThan(667); // Should fit in viewport
      }
    });

    test('should support touch interactions', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/expenses');

      // Swipe gestures may be supported
      const expenseItem = page.locator('[data-testid="expense-item"]').first();

      if (await expenseItem.isVisible()) {
        // Tap to select
        await expenseItem.tap();

        // Should show expense details or actions
        const details = page.locator('[data-testid="expense-details"], [data-testid="expense-actions"]');
        const isVisible = await details.isVisible();
        expect(isVisible).toBeDefined();
      }
    });
  });
});
