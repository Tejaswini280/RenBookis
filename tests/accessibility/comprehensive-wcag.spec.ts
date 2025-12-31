import { test, expect } from '@playwright/test';
import { TestHelpers } from '../e2e/utils/test-helpers';
import axe from 'axe-core';

// WCAG 2.1 AA compliance test suite
test.describe('WCAG 2.1 AA Compliance - Comprehensive Accessibility Testing', () => {
  let helpers: TestHelpers;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
  });

  // Helper function to run axe accessibility tests
  async function runAxeCheck(page: any, context: string) {
    const axeResults = await page.evaluate(() => {
      // @ts-ignore
      return axe.run(document, {
        rules: {
          // Focus on critical accessibility issues
          'color-contrast': { enabled: true },
          'keyboard': { enabled: true },
          'focusable-content': { enabled: true },
          'focus-order-semantics': { enabled: true },
          'heading-order': { enabled: true },
          'landmark-one-main': { enabled: true },
          'landmark-unique': { enabled: true },
          'link-in-text-block': { enabled: true },
          'link-name': { enabled: true },
          'list': { enabled: true },
          'listitem': { enabled: true },
          'meta-viewport': { enabled: true },
          'region': { enabled: true }
        }
      });
    });

    // Log violations for debugging
    if (axeResults.violations.length > 0) {
      console.log(`🚨 Accessibility violations in ${context}:`);
      axeResults.violations.forEach((violation: any) => {
        console.log(`- ${violation.id}: ${violation.description}`);
        console.log(`  Impact: ${violation.impact}`);
        console.log(`  Elements: ${violation.nodes.length}`);
      });
    }

    // Critical violations should fail the test
    const criticalViolations = axeResults.violations.filter((v: any) =>
      v.impact === 'critical' || v.impact === 'serious'
    );

    expect(criticalViolations.length).toBe(0);

    return axeResults;
  }

  // TC-A11Y-001: Authentication Pages Accessibility
  test.describe('TC-A11Y-001: Authentication Pages Accessibility', () => {
    test('login page should be fully accessible', async ({ page }) => {
      await page.goto('/login');

      // Run axe accessibility check
      const axeResults = await runAxeCheck(page, 'Login Page');

      // Verify login form accessibility
      await expect(page.locator('[data-testid="email-input"]')).toHaveAttribute('aria-label', 'Email address');
      await expect(page.locator('[data-testid="password-input"]')).toHaveAttribute('aria-label', 'Password');
      await expect(page.locator('[data-testid="login-btn"]')).toHaveAttribute('aria-describedby');

      // Test keyboard navigation
      await page.keyboard.press('Tab');
      await expect(page.locator(':focus')).toHaveAttribute('data-testid', 'email-input');

      await page.keyboard.press('Tab');
      await expect(page.locator(':focus')).toHaveAttribute('data-testid', 'password-input');

      await page.keyboard.press('Tab');
      await expect(page.locator(':focus')).toHaveAttribute('data-testid', 'login-btn');
    });

    test('registration page should meet accessibility standards', async ({ page }) => {
      await page.goto('/register');

      const axeResults = await runAxeCheck(page, 'Registration Page');

      // Verify form field associations
      const requiredFields = ['name', 'email', 'password', 'confirm-password'];
      for (const field of requiredFields) {
        const input = page.locator(`[data-testid="${field}-input"]`);
        await expect(input).toHaveAttribute('aria-required', 'true');

        // Should have associated label
        const label = page.locator(`label[for="${await input.getAttribute('id')}"]`);
        await expect(label).toBeVisible();
      }

      // Test error message associations
      await page.click('[data-testid="register-btn"]'); // Submit empty form

      const errorMessages = page.locator('[data-testid="error-message"]');
      const errorCount = await errorMessages.count();

      for (let i = 0; i < errorCount; i++) {
        const error = errorMessages.nth(i);
        await expect(error).toHaveAttribute('role', 'alert');
        await expect(error).toHaveAttribute('aria-live', 'assertive');
      }
    });

    test('password reset should be accessible', async ({ page }) => {
      await page.goto('/forgot-password');

      const axeResults = await runAxeCheck(page, 'Password Reset Page');

      // Verify form accessibility
      await expect(page.locator('[data-testid="reset-email-input"]')).toHaveAttribute('aria-label');
      await expect(page.locator('[data-testid="reset-btn"]')).toHaveAttribute('aria-describedby');

      // Test screen reader support
      const instructions = page.locator('[data-testid="reset-instructions"]');
      await expect(instructions).toHaveAttribute('aria-live', 'polite');
    });
  });

  // TC-A11Y-002: Dashboard Accessibility
  test.describe('TC-A11Y-002: Dashboard Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
    });

    test('dashboard should have proper heading hierarchy', async ({ page }) => {
      await page.goto('/app/dashboard');

      const axeResults = await runAxeCheck(page, 'Dashboard');

      // Verify heading structure
      const h1Elements = page.locator('h1');
      const h2Elements = page.locator('h2');
      const h3Elements = page.locator('h3');

      await expect(h1Elements).toHaveCount(1); // Main dashboard heading
      expect(await h2Elements.count()).toBeGreaterThan(0); // Section headings
      expect(await h3Elements.count()).toBeGreaterThanOrEqual(0); // Subsection headings

      // Verify logical heading order
      const headings = await page.locator('h1, h2, h3, h4, h5, h6').allTextContents();
      expect(headings.length).toBeGreaterThan(0);
    });

    test('dashboard stats should be screen reader friendly', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check stat cards have proper ARIA labels
      const statCards = page.locator('[data-testid="stat-card"]');
      const cardCount = await statCards.count();

      for (let i = 0; i < cardCount; i++) {
        const card = statCards.nth(i);
        await expect(card).toHaveAttribute('aria-labelledby');
        await expect(card).toHaveAttribute('role', 'region');
      }

      // Verify numeric values are properly announced
      const statValues = page.locator('[data-testid="stat-value"]');
      const valueCount = await statValues.count();

      for (let i = 0; i < valueCount; i++) {
        const value = statValues.nth(i);
        // Values should not be marked as decorative
        await expect(value).not.toHaveAttribute('aria-hidden', 'true');
      }
    });

    test('navigation should be keyboard accessible', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Test sidebar navigation
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');

      // Should focus on first navigation item
      await expect(focusedElement).toHaveAttribute('role', 'menuitem');

      // Test arrow key navigation
      await page.keyboard.press('ArrowDown');
      const nextFocused = page.locator(':focus');
      await expect(nextFocused).not.toBe(focusedElement);

      // Test Enter key activation
      await page.keyboard.press('Enter');
      // Should navigate to the selected section
    });

    test('charts and graphs should have text alternatives', async ({ page }) => {
      await page.goto('/app/dashboard');

      const charts = page.locator('[data-testid="chart"], [data-testid="graph"]');
      const chartCount = await charts.count();

      for (let i = 0; i < chartCount; i++) {
        const chart = charts.nth(i);

        // Charts should have aria-label or aria-labelledby
        const hasAriaLabel = await chart.getAttribute('aria-label') !== null;
        const hasAriaLabelledBy = await chart.getAttribute('aria-labelledby') !== null;
        const hasTitle = await chart.getAttribute('title') !== null;

        expect(hasAriaLabel || hasAriaLabelledBy || hasTitle).toBe(true);

        // Should have role="img"
        await expect(chart).toHaveAttribute('role', 'img');
      }
    });
  });

  // TC-A11Y-003: Expense Management Accessibility
  test.describe('TC-A11Y-003: Expense Management Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');
    });

    test('expense form should be fully accessible', async ({ page }) => {
      await page.click('[data-testid="add-expense-btn"]');

      const axeResults = await runAxeCheck(page, 'Expense Form');

      // Verify form structure
      const form = page.locator('[data-testid="expense-form"]');
      await expect(form).toHaveAttribute('role', 'form');
      await expect(form).toHaveAttribute('aria-labelledby');

      // Verify required field indicators
      const requiredFields = ['description', 'amount', 'category', 'date'];
      for (const field of requiredFields) {
        const input = page.locator(`[data-testid="expense-${field}"]`);
        await expect(input).toHaveAttribute('aria-required', 'true');

        // Should have associated error container
        const errorId = await input.getAttribute('aria-describedby');
        if (errorId) {
          await expect(page.locator(`#${errorId}`)).toBeAttached();
        }
      }

      // Test form validation announcements
      await page.click('[data-testid="submit-expense-btn"]');

      const errors = page.locator('[data-testid="error-message"]');
      const errorCount = await errors.count();

      for (let i = 0; i < errorCount; i++) {
        const error = errors.nth(i);
        await expect(error).toHaveAttribute('role', 'alert');
        await expect(error).toHaveAttribute('aria-live', 'assertive');
      }
    });

    test('expense table should be screen reader friendly', async ({ page }) => {
      const axeResults = await runAxeCheck(page, 'Expense Table');

      // Verify table structure
      const table = page.locator('[data-testid="expenses-table"]');
      await expect(table).toHaveAttribute('role', 'table');

      // Check table headers
      const headers = table.locator('thead th');
      const headerCount = await headers.count();

      for (let i = 0; i < headerCount; i++) {
        const header = headers.nth(i);
        const hasAccessibleName = await header.evaluate(el =>
          el.textContent?.trim() || el.getAttribute('aria-label')
        );
        expect(hasAccessibleName).toBeTruthy();
      }

      // Verify table cells are associated with headers
      const cells = table.locator('tbody td');
      const cellCount = await cells.count();

      if (cellCount > 0) {
        const firstCell = cells.first();
        const headersAttr = await firstCell.getAttribute('headers');
        expect(headersAttr).toBeTruthy();
      }
    });

    test('bulk operations should be accessible', async ({ page }) => {
      // Create some expenses first
      await helpers.createTestExpense({
        description: 'Accessibility test expense 1',
        amount: 50,
        category: 'Office Supplies',
        date: '2024-01-15'
      });
      await helpers.createTestExpense({
        description: 'Accessibility test expense 2',
        amount: 75,
        category: 'Travel',
        date: '2024-01-16'
      });

      await page.reload();

      const axeResults = await runAxeCheck(page, 'Bulk Operations');

      // Verify checkbox accessibility
      const checkboxes = page.locator('[data-testid="expense-checkbox"]');
      const checkboxCount = await checkboxes.count();

      for (let i = 0; i < checkboxCount; i++) {
        const checkbox = checkboxes.nth(i);
        await expect(checkbox).toHaveAttribute('aria-label');
      }

      // Test select all functionality
      await page.click('[data-testid="select-all-checkbox"]');

      // Should announce selection change
      const announcement = page.locator('[data-testid="selection-announcement"]');
      await expect(announcement).toHaveAttribute('aria-live', 'polite');
      await expect(announcement).toContainText('All items selected');
    });

    test('filter controls should be accessible', async ({ page }) => {
      const axeResults = await runAxeCheck(page, 'Expense Filters');

      // Verify filter form accessibility
      const filters = page.locator('[data-testid="filter-controls"]');
      await expect(filters).toHaveAttribute('role', 'search');

      // Check filter inputs
      const filterInputs = page.locator('[data-testid="filter-input"], [data-testid="filter-select"]');
      const inputCount = await filterInputs.count();

      for (let i = 0; i < inputCount; i++) {
        const input = filterInputs.nth(i);
        const hasLabel = await input.evaluate(el =>
          el.getAttribute('aria-label') ||
          el.getAttribute('aria-labelledby') ||
          document.querySelector(`label[for="${el.getAttribute('id')}"]`)
        );
        expect(hasLabel).toBeTruthy();
      }

      // Test filter application announcement
      await page.selectOption('[data-testid="category-filter"]', 'Office Supplies');
      await page.click('[data-testid="apply-filters-btn"]');

      const resultsAnnouncement = page.locator('[data-testid="filter-results"]');
      await expect(resultsAnnouncement).toHaveAttribute('aria-live', 'polite');
    });

    test('receipt upload should be accessible', async ({ page }) => {
      await page.click('[data-testid="add-expense-btn"]');

      const axeResults = await runAxeCheck(page, 'Receipt Upload');

      // Verify file input accessibility
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await expect(fileInput).toHaveAttribute('aria-label');
      await expect(fileInput).toHaveAttribute('aria-describedby');

      // Check for instructions
      const instructions = page.locator('[data-testid="upload-instructions"]');
      await expect(instructions).toHaveAttribute('id');

      // Verify drag and drop area
      const dropArea = page.locator('[data-testid="drop-area"]');
      await expect(dropArea).toHaveAttribute('role', 'button');
      await expect(dropArea).toHaveAttribute('aria-label');
      await expect(dropArea).toHaveAttribute('tabindex', '0');
    });

    test('OCR processing should announce status', async ({ page }) => {
      await page.click('[data-testid="add-expense-btn"]');

      // Upload receipt (would trigger OCR in real implementation)
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/sample-receipt.jpg');

      // OCR status should be announced
      const ocrStatus = page.locator('[data-testid="ocr-status"]');
      await expect(ocrStatus).toHaveAttribute('aria-live', 'polite');

      // Progress should be announced
      const progress = page.locator('[data-testid="ocr-progress"]');
      await expect(progress).toHaveAttribute('role', 'progressbar');
      await expect(progress).toHaveAttribute('aria-valuenow');
      await expect(progress).toHaveAttribute('aria-valuemax');
    });
  });

  // TC-A11Y-004: Employee Management Accessibility
  test.describe('TC-A11Y-004: Employee Management Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      await helpers.login('hr@test.com', 'Test@123456');
      await page.goto('/app/employees');
    });

    test('employee creation form should be accessible', async ({ page }) => {
      await page.click('[data-testid="add-employee-btn"]');

      const axeResults = await runAxeCheck(page, 'Employee Creation Form');

      // Verify form structure
      const form = page.locator('[data-testid="employee-form"]');
      await expect(form).toHaveAttribute('role', 'form');

      // Check field groupings
      const fieldsets = page.locator('fieldset');
      await expect(fieldsets).toHaveCountGreaterThan(0);

      for (const fieldset of await fieldsets.all()) {
        await expect(fieldset).toHaveAttribute('aria-labelledby');
      }

      // Verify complex form navigation
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');

      // Should be able to tab through all form fields logically
      expect(await focusedElement.isVisible()).toBe(true);
    });

    test('employee directory should be navigable', async ({ page }) => {
      const axeResults = await runAxeCheck(page, 'Employee Directory');

      // Verify grid/list structure
      const employeeList = page.locator('[data-testid="employee-directory"]');
      await expect(employeeList).toHaveAttribute('role', 'grid');

      // Check keyboard navigation
      await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowDown');

      const focusedRow = page.locator(':focus').locator('..').locator('..');
      await expect(focusedRow).toHaveAttribute('role', 'row');

      // Test expandable rows
      await page.keyboard.press('Enter');

      const expandedContent = page.locator('[data-testid="employee-details"]');
      await expect(expandedContent).toHaveAttribute('aria-expanded', 'true');
    });

    test('leave request workflow should be accessible', async ({ page }) => {
      await page.click('[data-testid="request-leave-btn"]');

      const axeResults = await runAxeCheck(page, 'Leave Request Form');

      // Verify date picker accessibility
      const dateInputs = page.locator('[data-testid="date-input"]');
      for (const dateInput of await dateInputs.all()) {
        await expect(dateInput).toHaveAttribute('aria-label');
        await expect(dateInput).toHaveAttribute('aria-describedby');
      }

      // Test calendar navigation
      await page.click('[data-testid="calendar-btn"]');
      const calendar = page.locator('[data-testid="calendar"]');
      await expect(calendar).toHaveAttribute('role', 'dialog');

      // Calendar should be keyboard navigable
      await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowRight');
    });

    test('performance reviews should be accessible', async ({ page }) => {
      await page.click('[data-testid="performance-tab"]');

      const axeResults = await runAxeCheck(page, 'Performance Reviews');

      // Verify rating controls
      const ratingControls = page.locator('[data-testid="rating-input"]');
      for (const control of await ratingControls.all()) {
        await expect(control).toHaveAttribute('role', 'radiogroup');
        await expect(control).toHaveAttribute('aria-labelledby');
      }

      // Test self-assessment form
      await page.click('[data-testid="self-assessment-btn"]');

      const textarea = page.locator('[data-testid="assessment-text"]');
      await expect(textarea).toHaveAttribute('aria-label');
      await expect(textarea).toHaveAttribute('aria-describedby');
    });
  });

  // TC-A11Y-005: Modal and Dialog Accessibility
  test.describe('TC-A11Y-005: Modal and Dialog Accessibility', () => {
    test('modals should trap focus and be dismissible', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      const modal = page.locator('[data-testid="expense-modal"]');
      await expect(modal).toHaveAttribute('role', 'dialog');
      await expect(modal).toHaveAttribute('aria-modal', 'true');
      await expect(modal).toHaveAttribute('aria-labelledby');
      await expect(modal).toHaveAttribute('aria-describedby');

      // Test focus trapping
      await page.keyboard.press('Tab');
      let focusedElement = page.locator(':focus');

      // Tab through modal elements
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Tab');
        const newFocused = page.locator(':focus');
        const isInModal = await newFocused.evaluate(el =>
          el.closest('[data-testid="expense-modal"]') !== null
        );
        expect(isInModal).toBe(true);

        if (await newFocused.isSameAs(focusedElement)) {
          break; // Focus cycled back
        }
      }

      // Test Escape key dismissal
      await page.keyboard.press('Escape');
      await expect(modal).not.toBeVisible();
    });

    test('confirmation dialogs should be accessible', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create expense and try to delete
      await helpers.createTestExpense({
        description: 'Delete test expense',
        amount: 100,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      await page.click('[data-testid="expense-item"]:first-child [data-testid="delete-btn"]');

      const dialog = page.locator('[data-testid="confirmation-dialog"]');
      await expect(dialog).toHaveAttribute('role', 'alertdialog');
      await expect(dialog).toHaveAttribute('aria-labelledby');
      await expect(dialog).toHaveAttribute('aria-describedby');

      // Test keyboard navigation in dialog
      await page.keyboard.press('Tab');
      const focusedButton = page.locator(':focus');
      await expect(focusedButton).toHaveAttribute('data-testid', 'confirm-delete-btn');

      // Test dialog dismissal
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
    });

    test('progress dialogs should announce status', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Trigger bulk operation
      await page.click('[data-testid="select-all-checkbox"]');
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      const progressDialog = page.locator('[data-testid="progress-dialog"]');
      await expect(progressDialog).toHaveAttribute('role', 'dialog');
      await expect(progressDialog).toHaveAttribute('aria-labelledby');

      // Progress bar should be accessible
      const progressBar = page.locator('[data-testid="progress-bar"]');
      await expect(progressBar).toHaveAttribute('role', 'progressbar');
      await expect(progressBar).toHaveAttribute('aria-valuenow');
      await expect(progressBar).toHaveAttribute('aria-valuemax');
      await expect(progressBar).toHaveAttribute('aria-label');

      // Status announcements
      const statusText = page.locator('[data-testid="progress-status"]');
      await expect(statusText).toHaveAttribute('aria-live', 'polite');
    });
  });

  // TC-A11Y-006: Data Tables and Grids Accessibility
  test.describe('TC-A11Y-006: Data Tables and Grids Accessibility', () => {
    test('sortable tables should announce sort changes', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const axeResults = await runAxeCheck(page, 'Sortable Table');

      // Test column header sorting
      const sortableHeader = page.locator('[data-testid="sort-amount"]').first();
      await expect(sortableHeader).toHaveAttribute('aria-sort');

      // Click to sort
      await sortableHeader.click();

      // Should announce sort change
      const sortAnnouncement = page.locator('[data-testid="sort-announcement"]');
      await expect(sortAnnouncement).toHaveAttribute('aria-live', 'polite');
      await expect(sortAnnouncement).toContainText('sorted');

      // Verify sort state
      await expect(sortableHeader).toHaveAttribute('aria-sort', /(ascending|descending)/);
    });

    test('data grids should support keyboard navigation', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const grid = page.locator('[data-testid="expenses-grid"]');
      await expect(grid).toHaveAttribute('role', 'grid');

      // Test grid navigation
      await page.keyboard.press('Tab'); // Focus grid
      await page.keyboard.press('ArrowDown'); // Move to first row

      const focusedRow = page.locator(':focus').locator('..').locator('..');
      await expect(focusedRow).toHaveAttribute('role', 'row');

      // Navigate within row
      await page.keyboard.press('ArrowRight');
      const focusedCell = page.locator(':focus');
      await expect(focusedCell).toHaveAttribute('role', 'gridcell');
    });

    test('pagination should be accessible', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create many expenses to trigger pagination
      for (let i = 0; i < 150; i++) {
        await helpers.createTestExpense({
          description: `Pagination test expense ${i}`,
          amount: Math.random() * 1000,
          category: 'Office Supplies',
          date: '2024-01-15'
        });
      }

      await page.reload();

      const pagination = page.locator('[data-testid="pagination"]');
      await expect(pagination).toHaveAttribute('role', 'navigation');
      await expect(pagination).toHaveAttribute('aria-label', /pagination/i);

      // Test page navigation buttons
      const pageButtons = pagination.locator('[data-testid="page-btn"]');
      const firstButton = pageButtons.first();

      await expect(firstButton).toHaveAttribute('aria-label');
      await expect(firstButton).toHaveAttribute('aria-current');

      // Test current page announcement
      const currentPageInfo = page.locator('[data-testid="current-page-info"]');
      await expect(currentPageInfo).toHaveAttribute('aria-live', 'polite');
    });

    test('filterable tables should announce filter results', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const initialCount = await page.locator('[data-testid="expense-item"]').count();

      // Apply filter
      await page.selectOption('[data-testid="category-filter"]', 'Office Supplies');
      await page.click('[data-testid="apply-filters-btn"]');

      // Should announce filter results
      const filterAnnouncement = page.locator('[data-testid="filter-results"]');
      await expect(filterAnnouncement).toHaveAttribute('aria-live', 'polite');
      await expect(filterAnnouncement).toContainText('filtered');

      // Verify filtered results are keyboard navigable
      const filteredItems = page.locator('[data-testid="expense-item"]');
      const filteredCount = await filteredItems.count();

      if (filteredCount > 0) {
        await page.keyboard.press('Tab');
        await page.keyboard.press('ArrowDown');

        const focusedItem = page.locator(':focus').locator('..').locator('..');
        await expect(focusedItem).toHaveAttribute('role', 'row');
      }
    });
  });

  // TC-A11Y-007: Color and Visual Accessibility
  test.describe('TC-A11Y-007: Color and Visual Accessibility', () => {
    test('should maintain sufficient color contrast', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      const axeResults = await runAxeCheck(page, 'Color Contrast');

      // Verify no color contrast violations
      const contrastViolations = axeResults.violations.filter((v: any) =>
        v.id === 'color-contrast'
      );

      expect(contrastViolations.length).toBe(0);

      // Test specific contrast-critical elements
      const criticalElements = [
        '[data-testid="error-message"]',
        '[data-testid="success-message"]',
        '[data-testid="login-btn"]',
        'h1', 'h2', 'h3'
      ];

      for (const selector of criticalElements) {
        const elements = page.locator(selector);
        const count = await elements.count();

        for (let i = 0; i < Math.min(count, 3); i++) {
          const element = elements.nth(i);
          const contrast = await element.evaluate(el => {
            const style = window.getComputedStyle(el);
            const color = style.color;
            const backgroundColor = style.backgroundColor;

            // Basic check for different colors (detailed contrast calculation would be more complex)
            return color !== backgroundColor && color !== 'rgba(0, 0, 0, 0)' && backgroundColor !== 'rgba(0, 0, 0, 0)';
          });

          expect(contrast).toBe(true);
        }
      }
    });

    test('should not rely solely on color for meaning', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Check status indicators
      const statusIndicators = page.locator('[data-testid*="status"], [data-testid*="indicator"]');
      const indicatorCount = await statusIndicators.count();

      for (let i = 0; i < indicatorCount; i++) {
        const indicator = statusIndicators.nth(i);

        // Should have text or icon in addition to color
        const hasText = await indicator.locator('text').count() > 0;
        const hasIcon = await indicator.locator('svg, img').count() > 0;
        const hasAriaLabel = await indicator.getAttribute('aria-label') !== null;

        expect(hasText || hasIcon || hasAriaLabel).toBe(true);
      }

      // Check form validation states
      await page.goto('/app/expenses');
      await page.click('[data-testid="add-expense-btn"]');

      await page.fill('[data-testid="expense-amount"]', 'invalid-amount');
      await page.click('[data-testid="expense-description"]'); // Trigger validation

      const invalidField = page.locator('[data-testid="expense-amount"]');
      await expect(invalidField).toHaveAttribute('aria-invalid', 'true');

      // Should have both color indicator and text error
      const hasErrorColor = await invalidField.evaluate(el =>
        window.getComputedStyle(el).borderColor !== 'rgb(0, 0, 0)'
      );
      const hasErrorText = await page.locator('[data-testid="amount-error"]').isVisible();

      expect(hasErrorColor && hasErrorText).toBe(true);
    });

    test('should support high contrast mode', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Simulate high contrast mode
      await page.emulateMedia({ colorScheme: 'dark' });

      // Elements should still be distinguishable
      const buttons = page.locator('button');
      const buttonCount = await buttons.count();

      for (let i = 0; i < Math.min(buttonCount, 5); i++) {
        const button = buttons.nth(i);
        const isVisible = await button.isVisible();
        expect(isVisible).toBe(true);
      }

      // Text should remain readable
      const headings = page.locator('h1, h2, h3');
      const headingCount = await headings.count();

      for (let i = 0; i < headingCount; i++) {
        const heading = headings.nth(i);
        const contrast = await heading.evaluate(el => {
          const style = window.getComputedStyle(el);
          return style.color !== style.backgroundColor;
        });
        expect(contrast).toBe(true);
      }
    });
  });

  // TC-A11Y-008: Mobile and Touch Accessibility
  test.describe('TC-A11Y-008: Mobile and Touch Accessibility', () => {
    test('should have adequate touch target sizes', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const touchTargets = page.locator('button, [role="button"], input[type="submit"], [onclick]');
      const targetCount = await touchTargets.count();

      for (let i = 0; i < Math.min(targetCount, 10); i++) {
        const target = touchTargets.nth(i);
        const box = await target.boundingBox();

        if (box) {
          // Minimum 44px touch target (WCAG AA)
          expect(box.width).toBeGreaterThanOrEqual(44);
          expect(box.height).toBeGreaterThanOrEqual(44);
        }
      }
    });

    test('should support swipe gestures appropriately', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create test expense
      await helpers.createTestExpense({
        description: 'Swipe test expense',
        amount: 50,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      // Test swipe to reveal actions (if implemented)
      const expenseItem = page.locator('[data-testid="expense-item"]').first();

      await page.touchscreen.swipe(
        { x: 300, y: 200 },
        { x: 150, y: 200 }
      );

      // Should reveal swipe actions
      const swipeActions = page.locator('[data-testid="swipe-actions"]');
      await expect(swipeActions).toBeVisible();

      // Swipe actions should be accessible
      const actionButtons = swipeActions.locator('button');
      for (const button of await actionButtons.all()) {
        await expect(button).toHaveAttribute('aria-label');
      }
    });

    test('should work with screen reader on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const axeResults = await runAxeCheck(page, 'Mobile Screen Reader');

      // Mobile layout should maintain accessibility
      const mobileMenu = page.locator('[data-testid="mobile-menu"]');
      if (await mobileMenu.isVisible()) {
        await expect(mobileMenu).toHaveAttribute('role', 'navigation');
        await expect(mobileMenu).toHaveAttribute('aria-label');
      }

      // Form elements should remain accessible
      const formInputs = page.locator('input, select, textarea');
      const inputCount = await formInputs.count();

      for (let i = 0; i < Math.min(inputCount, 5); i++) {
        const input = formInputs.nth(i);
        const hasAccessibleName = await input.evaluate(el =>
          el.getAttribute('aria-label') ||
          el.getAttribute('aria-labelledby') ||
          el.getAttribute('placeholder') ||
          document.querySelector(`label[for="${el.getAttribute('id')}"]`)
        );
        expect(hasAccessibleName).toBeTruthy();
      }
    });

    test('should maintain accessibility during orientation changes', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const axeResultsPortrait = await runAxeCheck(page, 'Portrait Orientation');

      // Change to landscape
      await page.setViewportSize({ width: 667, height: 375 });

      const axeResultsLandscape = await runAxeCheck(page, 'Landscape Orientation');

      // Accessibility should be maintained in both orientations
      expect(axeResultsPortrait.violations.length).toBe(axeResultsLandscape.violations.length);
    });
  });

  // TC-A11Y-009: Error Handling and Feedback Accessibility
  test.describe('TC-A11Y-009: Error Handling and Feedback Accessibility', () => {
    test('should announce form validation errors', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Submit invalid form
      await page.click('[data-testid="submit-expense-btn"]');

      const errorMessages = page.locator('[data-testid="error-message"]');
      const errorCount = await errorMessages.count();

      for (let i = 0; i < errorCount; i++) {
        const error = errorMessages.nth(i);
        await expect(error).toHaveAttribute('role', 'alert');
        await expect(error).toHaveAttribute('aria-live', 'assertive');

        // Error should be associated with form field
        const describedBy = await error.getAttribute('id');
        if (describedBy) {
          const associatedField = page.locator(`[aria-describedby="${describedBy}"]`);
          await expect(associatedField).toBeAttached();
        }
      }
    });

    test('should provide success feedback accessibly', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await helpers.createTestExpense({
        description: 'Success feedback test',
        amount: 100,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      const successMessage = page.locator('[data-testid="success-message"]');
      await expect(successMessage).toHaveAttribute('role', 'status');
      await expect(successMessage).toHaveAttribute('aria-live', 'polite');
    });

    test('should handle network errors accessibly', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Simulate network failure
      await page.context().setOffline(true);

      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Network error test');
      await page.fill('[data-testid="expense-amount"]', '50');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      const errorMessage = page.locator('[data-testid="network-error"]');
      await expect(errorMessage).toHaveAttribute('role', 'alert');
      await expect(errorMessage).toHaveAttribute('aria-live', 'assertive');

      await page.context().setOffline(false);
    });

    test('should provide progress feedback for long operations', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Trigger bulk operation
      await page.click('[data-testid="select-all-checkbox"]');
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      const progressIndicator = page.locator('[data-testid="bulk-progress"]');
      await expect(progressIndicator).toHaveAttribute('role', 'progressbar');
      await expect(progressIndicator).toHaveAttribute('aria-valuenow');
      await expect(progressIndicator).toHaveAttribute('aria-valuemax');

      // Status text should be announced
      const statusText = page.locator('[data-testid="operation-status"]');
      await expect(statusText).toHaveAttribute('aria-live', 'polite');
    });
  });

  // TC-A11Y-010: Skip Links and Navigation Shortcuts
  test.describe('TC-A11Y-010: Skip Links and Navigation Shortcuts', () => {
    test('should provide skip links for keyboard users', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Skip links should be present
      const skipLinks = page.locator('a[href^="#"]').filter({ hasText: /skip|jump/i });
      await expect(skipLinks).toHaveCountGreaterThan(0);

      // Skip links should be visually hidden initially
      for (const link of await skipLinks.all()) {
        await expect(link).toHaveClass(/sr-only|screen-reader-only/);
      }

      // Skip links should become visible on focus
      const firstSkipLink = skipLinks.first();
      await firstSkipLink.focus();

      // Should be visible when focused
      const isVisible = await firstSkipLink.isVisible();
      expect(isVisible).toBe(true);

      // Skip link should navigate to target
      const href = await firstSkipLink.getAttribute('href');
      if (href) {
        await firstSkipLink.click();
        const targetElement = page.locator(href);
        await expect(targetElement).toBeInViewport();
      }
    });

    test('should provide keyboard shortcuts documentation', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Should have keyboard shortcuts help
      const shortcutsBtn = page.locator('[data-testid="keyboard-shortcuts-btn"]');
      await expect(shortcutsBtn).toBeVisible();

      await shortcutsBtn.click();

      const shortcutsDialog = page.locator('[data-testid="shortcuts-dialog"]');
      await expect(shortcutsDialog).toHaveAttribute('role', 'dialog');
      await expect(shortcutsDialog).toHaveAttribute('aria-labelledby');

      // Should list available shortcuts
      const shortcutsList = page.locator('[data-testid="shortcut-item"]');
      await expect(shortcutsList).toHaveCountGreaterThan(0);

      for (const shortcut of await shortcutsList.all()) {
        // Each shortcut should have key combination and description
        await expect(shortcut.locator('[data-testid="shortcut-keys"]')).toBeVisible();
        await expect(shortcut.locator('[data-testid="shortcut-description"]')).toBeVisible();
      }
    });

    test('should support landmark navigation', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Should have proper ARIA landmarks
      const landmarks = [
        { selector: 'header', role: 'banner' },
        { selector: 'nav', role: 'navigation' },
        { selector: 'main', role: 'main' },
        { selector: 'aside', role: 'complementary' },
        { selector: 'footer', role: 'contentinfo' }
      ];

      for (const landmark of landmarks) {
        const elements = page.locator(`${landmark.selector}[role="${landmark.role}"]`);
        const count = await elements.count();
        expect(count).toBeGreaterThan(0);
      }

      // Screen readers can navigate between landmarks
      const mainLandmark = page.locator('[role="main"]');
      await expect(mainLandmark).toHaveAttribute('aria-label');
    });
  });
});
