import { test, expect } from '@playwright/test';
import { AuthHelper, NavigationHelper, FormHelper, ValidationHelper, DataHelper, TEST_USERS } from './test-utils';

test.describe('Finance Hub', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
  });

  test.describe('Finance Overview', () => {
    test('should display finance hub landing page', async ({ page }) => {
      await NavigationHelper.goToFinance(page);

      // Check page title
      await expect(page.locator('h1')).toContainText('Finance Hub');

      // Check key metrics
      await expect(page.locator('text=Monthly Expenses')).toBeVisible();
      await expect(page.locator('text=Pending Invoices')).toBeVisible();
      await expect(page.locator('text=Revenue This Month')).toBeVisible();

      // Check finance modules
      await expect(page.locator('text=Expenses')).toBeVisible();
      await expect(page.locator('text=Billing')).toBeVisible();
      await expect(page.locator('text=Vendors')).toBeVisible();
      await expect(page.locator('text=Financial Reports')).toBeVisible();
    });

    test('should display accurate expense statistics', async ({ page }) => {
      await NavigationHelper.goToFinance(page);

      const expenseCard = page.locator('[data-testid="expense-card"]');
      await expect(expenseCard).toBeVisible();

      // Check expense amount format
      const expenseAmount = expenseCard.locator('[data-testid="expense-amount"]');
      const amountText = await expenseAmount.textContent();
      expect(amountText).toMatch(/^\$[0-9,]+(\.[0-9]{2})?$/);
    });

    test('should navigate to expenses module', async ({ page }) => {
      await NavigationHelper.goToFinance(page);

      // Click on Expenses module
      await page.click('[data-testid="module-expenses"]');

      // Should navigate to expenses page
      await page.waitForURL('**/expenses');
      await expect(page.locator('h1')).toContainText('Expenses');
    });
  });

  test.describe('Expenses Management', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/expenses');
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display expenses list', async ({ page }) => {
      await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();

      // Check table headers
      await expect(page.locator('text=Description')).toBeVisible();
      await expect(page.locator('text=Amount')).toBeVisible();
      await expect(page.locator('text=Category')).toBeVisible();
      await expect(page.locator('text=Date')).toBeVisible();
    });

    test('should create new expense', async ({ page }) => {
      // Click add expense button
      await page.click('[data-testid="add-expense-btn"]');

      // Fill expense form
      await FormHelper.fillInput(page, '[data-testid="expense-description"]', 'Test Expense - Playwright');
      await FormHelper.fillInput(page, '[data-testid="expense-amount"]', '150.00');
      await FormHelper.selectOption(page, '[data-testid="expense-category"]', 'Office Supplies');
      await FormHelper.fillInput(page, '[data-testid="expense-date"]', '2024-01-15');

      // Submit form
      await FormHelper.clickButton(page, '[data-testid="submit-expense"]');

      // Check success message
      await ValidationHelper.expectSuccessMessage(page, 'Expense created successfully');

      // Verify expense appears in list
      await expect(page.locator('text=Test Expense - Playwright')).toBeVisible();
    });

    test('should edit existing expense', async ({ page }) => {
      // Find and click edit on first expense
      const firstExpenseRow = page.locator('[data-testid="expense-row"]').first();
      await firstExpenseRow.locator('[data-testid="edit-expense"]').click();

      // Modify description
      await FormHelper.fillInput(page, '[data-testid="expense-description"]', 'Updated Expense Description');

      // Submit changes
      await FormHelper.clickButton(page, '[data-testid="submit-expense"]');

      // Check success message
      await ValidationHelper.expectSuccessMessage(page, 'Expense updated successfully');
    });

    test('should delete expense', async ({ page }) => {
      const initialCount = await page.locator('[data-testid="expense-row"]').count();

      // Find and click delete on first expense
      const firstExpenseRow = page.locator('[data-testid="expense-row"]').first();
      await firstExpenseRow.locator('[data-testid="delete-expense"]').click();

      // Confirm deletion
      await page.click('[data-testid="confirm-delete"]');

      // Check success message
      await ValidationHelper.expectSuccessMessage(page, 'Expense deleted successfully');

      // Verify count decreased
      const finalCount = await page.locator('[data-testid="expense-row"]').count();
      expect(finalCount).toBe(initialCount - 1);
    });

    test('should filter expenses by category', async ({ page }) => {
      // Open filter dropdown
      await page.click('[data-testid="category-filter"]');

      // Select a category
      await page.click('[data-testid="filter-category-office"]');

      // Check that only expenses with that category are shown
      const visibleExpenses = page.locator('[data-testid="expense-row"]');
      const count = await visibleExpenses.count();

      if (count > 0) {
        // If there are expenses, they should all have the selected category
        for (let i = 0; i < count; i++) {
          const category = await visibleExpenses.nth(i).locator('[data-testid="expense-category"]').textContent();
          expect(category).toBe('Office Supplies');
        }
      }
    });

    test('should export expenses to CSV', async ({ page }) => {
      // Click export button
      const exportButton = page.locator('[data-testid="export-expenses"]');
      if (await exportButton.isVisible()) {
        // Start download listening
        const downloadPromise = page.waitForEvent('download');

        await exportButton.click();

        const download = await downloadPromise;

        // Verify download
        expect(download.suggestedFilename()).toMatch(/expenses.*\.csv$/);

        // Check file contents
        const stream = await download.createReadStream();
        const content = await new Promise<string>((resolve) => {
          let data = '';
          stream.on('data', chunk => data += chunk);
          stream.on('end', () => resolve(data));
        });

        // Should contain CSV headers
        expect(content).toContain('Description,Amount,Category,Date');
      }
    });
  });

  test.describe('Billing Management', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/billing');
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display invoices list', async ({ page }) => {
      await expect(page.locator('[data-testid="invoices-table"]')).toBeVisible();

      // Check table headers
      await expect(page.locator('text=Invoice #')).toBeVisible();
      await expect(page.locator('text=Client')).toBeVisible();
      await expect(page.locator('text=Amount')).toBeVisible();
      await expect(page.locator('text=Status')).toBeVisible();
    });

    test('should create new invoice', async ({ page }) => {
      // Click create invoice button
      await page.click('[data-testid="create-invoice-btn"]');

      // Fill invoice form
      await FormHelper.selectOption(page, '[data-testid="invoice-client"]', 'Test Client');
      await FormHelper.fillInput(page, '[data-testid="invoice-description"]', 'Consulting Services');
      await FormHelper.fillInput(page, '[data-testid="invoice-amount"]', '2500.00');
      await FormHelper.fillInput(page, '[data-testid="invoice-due-date"]', '2024-02-15');

      // Add line items if form supports it
      const addItemButton = page.locator('[data-testid="add-line-item"]');
      if (await addItemButton.isVisible()) {
        await addItemButton.click();
        await FormHelper.fillInput(page, '[data-testid="item-description-0"]', 'Service Item');
        await FormHelper.fillInput(page, '[data-testid="item-amount-0"]', '2500.00');
      }

      // Submit form
      await FormHelper.clickButton(page, '[data-testid="submit-invoice"]');

      // Check success message
      await ValidationHelper.expectSuccessMessage(page, 'Invoice created successfully');
    });

    test('should mark invoice as paid', async ({ page }) => {
      // Find draft invoice
      const draftInvoice = page.locator('[data-testid="invoice-row"]').filter({ hasText: 'Draft' }).first();

      if (await draftInvoice.isVisible()) {
        // Click mark as paid
        await draftInvoice.locator('[data-testid="mark-paid"]').click();

        // Confirm action
        await page.click('[data-testid="confirm-paid"]');

        // Check success message
        await ValidationHelper.expectSuccessMessage(page, 'Invoice marked as paid');

        // Verify status changed
        await expect(draftInvoice.locator('[data-testid="invoice-status"]')).toContainText('Paid');
      }
    });
  });

  test.describe('Financial Reports', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/reports');
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display expense summary report', async ({ page }) => {
      await expect(page.locator('text=Expense Summary')).toBeVisible();

      // Check report contains data
      const reportData = page.locator('[data-testid="report-data"]');
      await expect(reportData).toBeVisible();
    });

    test('should filter reports by date range', async ({ page }) => {
      // Set date range
      await FormHelper.fillInput(page, '[data-testid="report-start-date"]', '2024-01-01');
      await FormHelper.fillInput(page, '[data-testid="report-end-date"]', '2024-01-31');

      // Click generate report
      await page.click('[data-testid="generate-report"]');

      // Check report updates
      await ValidationHelper.expectLoadingComplete(page);
      await expect(page.locator('[data-testid="report-data"]')).toBeVisible();
    });

    test('should export report to PDF', async ({ page }) => {
      const exportButton = page.locator('[data-testid="export-pdf"]');
      if (await exportButton.isVisible()) {
        // Start download listening
        const downloadPromise = page.waitForEvent('download');

        await exportButton.click();

        const download = await downloadPromise;

        // Verify download
        expect(download.suggestedFilename()).toMatch(/report.*\.pdf$/);
      }
    });
  });
});
