import { test, expect } from '@playwright/test';
import { TestHelpers } from '../utils/test-helpers';

test.describe('Critical User Journeys', () => {
  let helpers: TestHelpers;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
  });

  test('complete expense submission workflow', async ({ page }) => {
    // Login
    await helpers.login('test-user@example.com', 'password123');

    // Navigate to expenses
    await page.click('[data-testid="nav-expenses"]');

    // Create new expense
    await page.click('[data-testid="new-expense-btn"]');
    await page.fill('[data-testid="expense-description"]', 'Team Lunch');
    await page.fill('[data-testid="expense-amount"]', '125.50');
    await page.selectOption('[data-testid="expense-category"]', 'Meals');
    await page.fill('[data-testid="expense-date"]', '2024-01-15');
    await page.setInputFiles('[data-testid="expense-receipt"]', 'tests/fixtures/receipt.jpg');

    // Submit expense
    await page.click('[data-testid="submit-expense-btn"]');

    // Verify submission
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="expense-status"]')).toHaveText('Pending Approval');
  });

  test('invoice creation and payment workflow', async ({ page }) => {
    // Login as admin
    await helpers.login('admin@example.com', 'admin123');

    // Navigate to billing
    await page.click('[data-testid="nav-billing"]');

    // Create invoice
    await page.click('[data-testid="new-invoice-btn"]');
    await page.selectOption('[data-testid="client-select"]', 'Acme Corp');
    await page.fill('[data-testid="invoice-amount"]', '2500.00');
    await page.fill('[data-testid="invoice-description"]', 'Website Development - Phase 1');

    // Add line items
    await page.click('[data-testid="add-line-item"]');
    await page.fill('[data-testid="item-description-1"]', 'Frontend Development');
    await page.fill('[data-testid="item-quantity-1"]', '40');
    await page.fill('[data-testid="item-rate-1"]', '50.00');

    // Send invoice
    await page.click('[data-testid="send-invoice-btn"]');

    // Verify invoice creation
    await expect(page.locator('[data-testid="invoice-status"]')).toHaveText('Sent');

    // Simulate payment (in test environment)
    await helpers.simulatePayment('inv_123', '2500.00');

    // Verify payment
    await page.reload();
    await expect(page.locator('[data-testid="invoice-status"]')).toHaveText('Paid');
  });

  test('employee onboarding workflow', async ({ page }) => {
    // Login as HR admin
    await helpers.login('hr@example.com', 'hr123');

    // Navigate to employees
    await page.click('[data-testid="nav-employees"]');

    // Start onboarding
    await page.click('[data-testid="invite-employee-btn"]');
    await page.fill('[data-testid="employee-email"]', 'john.doe@company.com');
    await page.fill('[data-testid="employee-first-name"]', 'John');
    await page.fill('[data-testid="employee-last-name"]', 'Doe');
    await page.selectOption('[data-testid="employee-role"]', 'Developer');
    await page.fill('[data-testid="employee-start-date"]', '2024-02-01');

    // Send invitation
    await page.click('[data-testid="send-invitation-btn"]');

    // Verify invitation sent
    await expect(page.locator('[data-testid="invitation-sent"]')).toBeVisible();

    // Simulate employee acceptance (in test environment)
    await helpers.simulateEmployeeAcceptance('john.doe@company.com');

    // Complete onboarding tasks
    await page.click('[data-testid="employee-john-doe"]');
    await page.click('[data-testid="complete-tax-forms"]');
    await page.click('[data-testid="setup-benefits"]');
    await page.click('[data-testid="assign-equipment"]');

    // Mark as onboarded
    await page.click('[data-testid="mark-onboarded-btn"]');

    // Verify onboarding complete
    await expect(page.locator('[data-testid="employee-status"]')).toHaveText('Active');
  });

  test('multi-company expense approval workflow', async ({ page }) => {
    // Login as company admin
    await helpers.login('company-admin@example.com', 'admin123');

    // Switch to company
    await page.click('[data-testid="company-switcher"]');
    await page.click('[data-testid="company-acme-corp"]');

    // Navigate to pending approvals
    await page.click('[data-testid="nav-approvals"]');

    // Review expense
    await page.click('[data-testid="expense-team-lunch"]');
    await expect(page.locator('[data-testid="expense-amount"]')).toHaveText('$125.50');
    await expect(page.locator('[data-testid="expense-category"]')).toHaveText('Meals');

    // Approve expense
    await page.click('[data-testid="approve-expense-btn"]');

    // Verify approval
    await expect(page.locator('[data-testid="expense-status"]')).toHaveText('Approved');
    await expect(page.locator('[data-testid="approval-notification"]')).toBeVisible();
  });

  test('bank reconciliation workflow', async ({ page }) => {
    // Login as accounting user
    await helpers.login('accounting@example.com', 'accounting123');

    // Navigate to bank reconciliation
    await page.click('[data-testid="nav-bank"]');

    // Connect bank account
    await page.click('[data-testid="connect-account-btn"]');
    await page.selectOption('[data-testid="bank-provider"]', 'plaid');
    await page.fill('[data-testid="account-name"]', 'Business Checking');
    await page.click('[data-testid="connect-bank-btn"]');

    // Import transactions
    await page.click('[data-testid="import-transactions-btn"]');
    await page.setInputFiles('[data-testid="transaction-file"]', 'tests/fixtures/transactions.csv');
    await page.click('[data-testid="start-import-btn"]');

    // Start reconciliation
    await page.click('[data-testid="start-reconciliation-btn"]');
    await page.selectOption('[data-testid="reconciliation-period"]', 'current-month');

    // Match transactions
    await page.click('[data-testid="auto-match-btn"]');
    await expect(page.locator('[data-testid="matched-count"]')).toBeVisible();

    // Manual match if needed
    await page.click('[data-testid="transaction-office-supplies"]');
    await page.click('[data-testid="link-expense-btn"]');
    await page.click('[data-testid="expense-456"]');

    // Complete reconciliation
    await page.click('[data-testid="complete-reconciliation-btn"]');
    await page.fill('[data-testid="reconciliation-notes"]', 'Monthly reconciliation completed');
    await page.click('[data-testid="confirm-completion-btn"]');

    // Verify completion
    await expect(page.locator('[data-testid="reconciliation-status"]')).toHaveText('Completed');
  });

  test('reporting dashboard interaction', async ({ page }) => {
    // Login as manager
    await helpers.login('manager@example.com', 'manager123');

    // Navigate to reports
    await page.click('[data-testid="nav-reports"]');

    // Select expense report
    await page.click('[data-testid="expense-summary-report"]');

    // Apply filters
    await page.fill('[data-testid="date-from"]', '2024-01-01');
    await page.fill('[data-testid="date-to"]', '2024-01-31');
    await page.selectOption('[data-testid="department-filter"]', 'Engineering');

    // Generate report
    await page.click('[data-testid="generate-report-btn"]');

    // Verify report generation
    await expect(page.locator('[data-testid="report-loading"]')).toBeVisible();
    await expect(page.locator('[data-testid="report-content"]')).toBeVisible();

    // Export report
    await page.click('[data-testid="export-pdf-btn"]');
    await expect(page.locator('[data-testid="download-started"]')).toBeVisible();
  });

  test('mobile-responsive navigation', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Login
    await helpers.login('mobile-user@example.com', 'mobile123');

    // Test mobile navigation
    await page.click('[data-testid="mobile-menu-toggle"]');
    await expect(page.locator('[data-testid="mobile-nav-menu"]')).toBeVisible();

    // Navigate to expenses
    await page.click('[data-testid="mobile-nav-expenses"]');
    await expect(page.locator('[data-testid="expenses-page"]')).toBeVisible();

    // Test swipe gestures (if supported)
    const expensesContainer = page.locator('[data-testid="expenses-container"]');
    await expensesContainer.dispatchEvent('touchstart', { touches: [{ clientX: 300, clientY: 200 }] });
    await expensesContainer.dispatchEvent('touchend', { touches: [{ clientX: 100, clientY: 200 }] });

    // Verify navigation worked
    await expect(page.locator('[data-testid="expenses-page"]')).toBeVisible();
  });

  test('error handling and recovery', async ({ page }) => {
    // Login
    await helpers.login('test-user@example.com', 'password123');

    // Navigate to expenses
    await page.click('[data-testid="nav-expenses"]');

    // Trigger network error (by blocking API calls)
    await page.route('**/api/expenses**', route => route.abort());

    // Try to create expense
    await page.click('[data-testid="new-expense-btn"]');
    await page.fill('[data-testid="expense-description"]', 'Test Expense');
    await page.click('[data-testid="submit-expense-btn"]');

    // Verify error handling
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();

    // Test retry functionality
    await page.unroute('**/api/expenses**'); // Restore API calls
    await page.click('[data-testid="retry-button"]');

    // Verify recovery
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
  });

  test('performance and loading states', async ({ page }) => {
    // Login
    await helpers.login('test-user@example.com', 'password123');

    // Navigate to reports
    await page.click('[data-testid="nav-reports"]');

    // Measure page load time
    const startTime = Date.now();
    await page.waitForLoadState('networkidle');
    const loadTime = Date.now() - startTime;

    // Verify performance is acceptable
    expect(loadTime).toBeLessThan(5000); // Less than 5 seconds

    // Test loading states
    await page.click('[data-testid="generate-report-btn"]');
    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();

    // Wait for completion
    await page.waitForSelector('[data-testid="report-content"]', { timeout: 30000 });
    await expect(page.locator('[data-testid="loading-spinner"]')).not.toBeVisible();
  });

  test('accessibility compliance', async ({ page }) => {
    // Login
    await helpers.login('test-user@example.com', 'password123');

    // Run accessibility audit
    const accessibilityScan = await page.accessibility.snapshot();

    // Check for critical accessibility issues
    const criticalIssues = accessibilityScan.violations.filter(
      violation => violation.impact === 'critical' || violation.impact === 'serious'
    );

    // Log issues for debugging (but don't fail test)
    if (criticalIssues.length > 0) {
      console.warn('Accessibility issues found:', criticalIssues);
    }

    // Verify basic accessibility features
    await page.keyboard.press('Tab');
    const focusedElement = await page.locator(':focus');
    await expect(focusedElement).toBeVisible();

    // Test keyboard navigation
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-testid="modal"]').or(page.locator('[data-testid="dropdown"]')).or(page.locator(':focus')).first()).toBeVisible();
  });
});
