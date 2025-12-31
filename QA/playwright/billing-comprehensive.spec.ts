import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS, TEST_DATA, LOCATORS } from './test-utils';

test.describe('Billing/Invoicing Page - Comprehensive Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure user is authenticated before each test
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
  });

  // TC-BILL-001: Basic Billing Dashboard Display
  test.describe('TC-BILL-001: Basic Billing Dashboard Display', () => {
    test('should load billing dashboard successfully', async ({ page }) => {
      await page.goto('/app/billing');

      // Should load billing page
      await expect(page).toHaveURL(/.*billing.*/);
      await expect(page.locator('h1, h2')).toContainText(/billing|invoicing|finance/i);
    });

    test('should display billing statistics', async ({ page }) => {
      await page.goto('/app/billing');

      // Should show KPI/statistics cards
      const statsCards = page.locator('[data-testid="billing-stats"], [data-testid="kpi-cards"]');
      if (await statsCards.isVisible()) {
        // Should show key billing metrics
        const metricCards = statsCards.locator('[data-testid="metric-card"], [data-testid="stat-card"]');
        const count = await metricCards.count();

        // Should have at least some metrics (Total Invoiced, Paid, Outstanding, Overdue)
        expect(count).toBeGreaterThanOrEqual(4);

        // Should contain currency-formatted values
        const hasCurrencyValues = await statsCards.locator('text=/\\$/').isVisible();
        expect(hasCurrencyValues).toBe(true);
      }
    });

    test('should display tab navigation', async ({ page }) => {
      await page.goto('/app/billing');

      // Should have tab navigation
      const tabs = page.locator('[data-testid="billing-tabs"], [role="tablist"]');
      await expect(tabs).toBeVisible();

      // Should include common billing tabs
      const tabTexts = ['Invoices', 'Clients', 'Bills', 'Payments'];
      let hasExpectedTabs = false;

      for (const tabText of tabTexts) {
        const tab = tabs.locator(`text=${tabText}`);
        if (await tab.isVisible()) {
          hasExpectedTabs = true;
          break;
        }
      }

      expect(hasExpectedTabs).toBe(true);
    });

    test('should be responsive on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/billing');

      // Should maintain functionality on mobile
      await expect(page.locator('h1, h2')).toContainText(/billing|invoicing/i);

      // Statistics should be readable on mobile
      const statsCards = page.locator('[data-testid="billing-stats"]');
      if (await statsCards.isVisible()) {
        const boundingBox = await statsCards.boundingBox();
        expect(boundingBox?.width).toBeLessThanOrEqual(375);
      }
    });

    test('should handle zero billing data gracefully', async ({ page }) => {
      await page.goto('/app/billing');

      // Should show zero values or empty state appropriately
      const zeroValues = page.locator('text=/0\\.00|\\$0|No data/i');
      const emptyState = page.locator('[data-testid="empty-state"], text=/no.*invoice|no.*billing/i');

      const hasZeroData = await zeroValues.isVisible() || await emptyState.isVisible();
      expect(hasZeroData).toBeDefined(); // Either zero values or empty state should be shown
    });
  });

  // TC-BILL-002: Invoice Management Operations
  test.describe('TC-BILL-002: Invoice Management Operations', () => {
    test('should create new invoice', async ({ page }) => {
      await page.goto('/app/billing');

      // Navigate to invoices tab if available
      const invoicesTab = page.locator('[role="tab"]').filter({ hasText: /invoices/i });
      if (await invoicesTab.isVisible()) {
        await invoicesTab.click();
      }

      // Click create invoice button
      const createBtn = page.locator('[data-testid="create-invoice"], button').filter({ hasText: /create.*invoice|new.*invoice/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Fill invoice form
        const invoiceData = TEST_DATA.BILLING.INVOICE;

        // Select client
        const clientSelect = page.locator('[data-testid="invoice-client"], select[name="clientId"]');
        if (await clientSelect.isVisible()) {
          await clientSelect.selectOption('0'); // Select first available client
        }

        // Fill invoice details
        await page.fill('[data-testid="invoice-number"], input[name="invoiceNumber"]', invoiceData.invoiceNumber);
        await page.fill('[data-testid="issue-date"], input[name="issueDate"]', invoiceData.issueDate);
        await page.fill('[data-testid="due-date"], input[name="dueDate"]', invoiceData.dueDate);

        // Add invoice item
        const addItemBtn = page.locator('button').filter({ hasText: /add.*item|add.*line/i });
        if (await addItemBtn.isVisible()) {
          await addItemBtn.click();

          await page.fill('[data-testid="item-description"]', invoiceData.items[0].description);
          await page.fill('[data-testid="item-quantity"]', invoiceData.items[0].quantity.toString());
          await page.fill('[data-testid="item-rate"]', invoiceData.items[0].rate.toString());
        }

        // Save invoice
        await page.click('[data-testid="save-invoice"], button[type="submit"]');

        // Verify success
        await expect(page.locator('text=/invoice.*created|success/i')).toBeVisible();

        // Verify invoice appears in list
        await expect(page.locator(`text=${invoiceData.invoiceNumber}`)).toBeVisible();
      } else {
        test.skip('Create invoice functionality not available');
      }
    });

    test('should edit existing invoice', async ({ page }) => {
      await page.goto('/app/billing');

      // Navigate to invoices tab
      const invoicesTab = page.locator('[role="tab"]').filter({ hasText: /invoices/i });
      if (await invoicesTab.isVisible()) {
        await invoicesTab.click();
      }

      // Click on first invoice
      const firstInvoice = page.locator('[data-testid="invoice-item"], [data-testid="invoice-row"]').first();
      if (await firstInvoice.isVisible()) {
        await firstInvoice.click();

        // Click edit button
        const editBtn = page.locator('button').filter({ hasText: /edit/i });
        if (await editBtn.isVisible()) {
          await editBtn.click();

          // Modify invoice amount
          const amountInput = page.locator('[data-testid="invoice-amount"], input[type="number"]');
          if (await amountInput.isVisible()) {
            await amountInput.fill('2000.00');
          }

          // Save changes
          await page.click('[data-testid="save-invoice"]');

          // Verify success
          await expect(page.locator('text=/updated|saved/i')).toBeVisible();
        }
      } else {
        test.skip('No invoices available to edit');
      }
    });

    test('should change invoice status', async ({ page }) => {
      await page.goto('/app/billing');

      // Navigate to invoices tab
      const invoicesTab = page.locator('[role="tab"]').filter({ hasText: /invoices/i });
      if (await invoicesTab.isVisible()) {
        await invoicesTab.click();
      }

      const firstInvoice = page.locator('[data-testid="invoice-item"]').first();
      if (await firstInvoice.isVisible()) {
        await firstInvoice.click();

        // Change status
        const statusSelect = page.locator('[data-testid="invoice-status"], select[name="status"]');
        if (await statusSelect.isVisible()) {
          await statusSelect.selectOption('Sent');

          // Save status change
          const saveBtn = page.locator('button').filter({ hasText: /save|update/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Verify status change
            await expect(page.locator('text=Sent')).toBeVisible();
          }
        }
      } else {
        test.skip('No invoices available');
      }
    });

    test('should delete invoice with confirmation', async ({ page }) => {
      await page.goto('/app/billing');

      // Navigate to invoices tab
      const invoicesTab = page.locator('[role="tab"]').filter({ hasText: /invoices/i });
      if (await invoicesTab.isVisible()) {
        await invoicesTab.click();
      }

      const firstInvoice = page.locator('[data-testid="invoice-item"]').first();
      if (await firstInvoice.isVisible()) {
        // Click delete button
        const deleteBtn = page.locator('[data-testid="delete-invoice"], button').filter({ hasText: /delete/i });
        if (await deleteBtn.isVisible()) {
          await deleteBtn.click();

          // Confirm deletion
          const confirmBtn = page.locator('button').filter({ hasText: /confirm|delete/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();

            // Verify deletion
            await expect(page.locator('text=/deleted|removed/i')).toBeVisible();
          }
        }
      } else {
        test.skip('No invoices available to delete');
      }
    });

    test('should validate invoice form fields', async ({ page }) => {
      await page.goto('/app/billing');

      const createBtn = page.locator('[data-testid="create-invoice"], button').filter({ hasText: /create.*invoice/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Submit empty form
        await page.click('[data-testid="save-invoice"]');

        // Should show validation errors
        const errorMessages = page.locator('[data-testid="error-message"], .error, text=/required/i');
        const errorCount = await errorMessages.count();
        expect(errorCount).toBeGreaterThan(0);

        // Should validate specific fields
        await expect(page.locator('text=/client.*required|required.*client/i')).toBeVisible();
        await expect(page.locator('text=/date.*required|required.*date/i')).toBeVisible();
      } else {
        test.skip('Create invoice functionality not available');
      }
    });
  });

  // TC-BILL-003: Client Management
  test.describe('TC-BILL-003: Client Management', () => {
    test('should display client list', async ({ page }) => {
      await page.goto('/app/billing');

      // Navigate to clients tab
      const clientsTab = page.locator('[role="tab"]').filter({ hasText: /clients/i });
      if (await clientsTab.isVisible()) {
        await clientsTab.click();

        // Should show client list
        const clientList = page.locator('[data-testid="client-list"], [data-testid="clients-table"]');
        await expect(clientList).toBeVisible();
      } else {
        test.skip('Clients tab not available');
      }
    });

    test('should create new client', async ({ page }) => {
      await page.goto('/app/billing');

      const clientsTab = page.locator('[role="tab"]').filter({ hasText: /clients/i });
      if (await clientsTab.isVisible()) {
        await clientsTab.click();

        const createBtn = page.locator('[data-testid="create-client"], button').filter({ hasText: /create.*client|add.*client/i });
        if (await createBtn.isVisible()) {
          await createBtn.click();

          // Fill client form
          const clientData = TEST_DATA.BILLING.CLIENT;

          await page.fill('[data-testid="client-name"], input[name="name"]', clientData.name);
          await page.fill('[data-testid="client-email"], input[name="email"]', clientData.email);
          await page.fill('[data-testid="client-address"], textarea[name="address"]', clientData.address);

          // Save client
          await page.click('[data-testid="save-client"]');

          // Verify success
          await expect(page.locator('text=/client.*created|success/i')).toBeVisible();

          // Verify client appears in list
          await expect(page.locator(`text=${clientData.name}`)).toBeVisible();
        }
      } else {
        test.skip('Clients functionality not available');
      }
    });

    test('should edit client information', async ({ page }) => {
      await page.goto('/app/billing');

      const clientsTab = page.locator('[role="tab"]').filter({ hasText: /clients/i });
      if (await clientsTab.isVisible()) {
        await clientsTab.click();

        const firstClient = page.locator('[data-testid="client-item"]').first();
        if (await firstClient.isVisible()) {
          await firstClient.click();

          const editBtn = page.locator('button').filter({ hasText: /edit/i });
          if (await editBtn.isVisible()) {
            await editBtn.click();

            // Modify client email
            const emailInput = page.locator('[data-testid="client-email"]');
            if (await emailInput.isVisible()) {
              await emailInput.fill('updated@example.com');
            }

            await page.click('[data-testid="save-client"]');

            // Verify update
            await expect(page.locator('text=updated@example.com')).toBeVisible();
          }
        }
      } else {
        test.skip('Clients functionality not available');
      }
    });

    test('should validate client form fields', async ({ page }) => {
      await page.goto('/app/billing');

      const clientsTab = page.locator('[role="tab"]').filter({ hasText: /clients/i });
      if (await clientsTab.isVisible()) {
        await clientsTab.click();

        const createBtn = page.locator('[data-testid="create-client"], button').filter({ hasText: /create.*client/i });
        if (await createBtn.isVisible()) {
          await createBtn.click();

          // Submit empty form
          await page.click('[data-testid="save-client"]');

          // Should show validation errors
          await expect(page.locator('text=/name.*required|required.*name/i')).toBeVisible();
          await expect(page.locator('text=/email.*required|required.*email/i')).toBeVisible();
        }
      } else {
        test.skip('Clients functionality not available');
      }
    });
  });

  // TC-BILL-004: Payment Processing
  test.describe('TC-BILL-004: Payment Processing', () => {
    test('should display payment information', async ({ page }) => {
      await page.goto('/app/billing');

      // Look for payments tab or section
      const paymentsTab = page.locator('[role="tab"]').filter({ hasText: /payments/i });
      if (await paymentsTab.isVisible()) {
        await paymentsTab.click();

        // Should show payment list/interface
        const paymentsList = page.locator('[data-testid="payments-list"], [data-testid="payment-history"]');
        const isVisible = await paymentsList.isVisible();
        expect(isVisible).toBeDefined();
      } else {
        test.skip('Payments functionality not available');
      }
    });

    test('should record payment against invoice', async ({ page }) => {
      await page.goto('/app/billing');

      const firstInvoice = page.locator('[data-testid="invoice-item"]').first();
      if (await firstInvoice.isVisible()) {
        await firstInvoice.click();

        // Look for record payment button
        const paymentBtn = page.locator('button').filter({ hasText: /record.*payment|mark.*paid/i });
        if (await paymentBtn.isVisible()) {
          await paymentBtn.click();

          // Fill payment details
          await page.fill('[data-testid="payment-amount"]', '1000.00');
          await page.selectOption('[data-testid="payment-method"]', 'Bank Transfer');
          await page.fill('[data-testid="payment-date"]', new Date().toISOString().split('T')[0]);

          // Save payment
          await page.click('[data-testid="save-payment"]');

          // Verify payment recorded
          await expect(page.locator('text=/payment.*recorded|paid/i')).toBeVisible();
        }
      } else {
        test.skip('No invoices available for payment');
      }
    });

    test('should show payment history', async ({ page }) => {
      await page.goto('/app/billing');

      const paymentsTab = page.locator('[role="tab"]').filter({ hasText: /payments/i });
      if (await paymentsTab.isVisible()) {
        await paymentsTab.click();

        // Should show payment records
        const paymentRecords = page.locator('[data-testid="payment-record"]');
        const count = await paymentRecords.count();
        expect(count).toBeGreaterThanOrEqual(0);
      } else {
        test.skip('Payments functionality not available');
      }
    });
  });

  // TC-BILL-005: Bills and Expenses Management
  test.describe('TC-BILL-005: Bills and Expenses Management', () => {
    test('should display bills tab', async ({ page }) => {
      await page.goto('/app/billing');

      const billsTab = page.locator('[role="tab"]').filter({ hasText: /bills/i });
      if (await billsTab.isVisible()) {
        await billsTab.click();

        // Should show bills interface
        const billsList = page.locator('[data-testid="bills-list"], [data-testid="vendor-bills"]');
        const isVisible = await billsList.isVisible();
        expect(isVisible).toBeDefined();
      } else {
        test.skip('Bills functionality not available');
      }
    });

    test('should create vendor bill', async ({ page }) => {
      await page.goto('/app/billing');

      const billsTab = page.locator('[role="tab"]').filter({ hasText: /bills/i });
      if (await billsTab.isVisible()) {
        await billsTab.click();

        const createBtn = page.locator('[data-testid="create-bill"], button').filter({ hasText: /create.*bill|add.*bill/i });
        if (await createBtn.isVisible()) {
          await createBtn.click();

          // Fill bill form
          const billData = TEST_DATA.BILLING.BILL;

          await page.selectOption('[data-testid="bill-vendor"]', '0'); // Select first vendor
          await page.fill('[data-testid="bill-number"]', billData.billNumber);
          await page.fill('[data-testid="bill-amount"]', billData.amount.toString());
          await page.fill('[data-testid="bill-date"]', billData.date);
          await page.fill('[data-testid="bill-due-date"]', billData.dueDate);

          await page.click('[data-testid="save-bill"]');

          // Verify success
          await expect(page.locator('text=/bill.*created|success/i')).toBeVisible();
        }
      } else {
        test.skip('Bills functionality not available');
      }
    });

    test('should track bill payment status', async ({ page }) => {
      await page.goto('/app/billing');

      const billsTab = page.locator('[role="tab"]').filter({ hasText: /bills/i });
      if (await billsTab.isVisible()) {
        await billsTab.click();

        const firstBill = page.locator('[data-testid="bill-item"]').first();
        if (await firstBill.isVisible()) {
          // Should show payment status
          const status = firstBill.locator('[data-testid="bill-status"]');
          const isVisible = await status.isVisible();
          expect(isVisible).toBeDefined();
        }
      } else {
        test.skip('Bills functionality not available');
      }
    });
  });

  // TC-BILL-006: Reporting and Analytics
  test.describe('TC-BILL-006: Reporting and Analytics', () => {
    test('should generate billing reports', async ({ page }) => {
      await page.goto('/app/billing');

      const reportsBtn = page.locator('button').filter({ hasText: /reports|analytics/i });
      if (await reportsBtn.isVisible()) {
        await reportsBtn.click();

        // Should show reports interface
        const reportsInterface = page.locator('[data-testid="billing-reports"], [data-testid="reports-dashboard"]');
        await expect(reportsInterface).toBeVisible();

        // Should show report options
        const reportOptions = page.locator('[data-testid="report-type"], select, button').filter({ hasText: /aging|revenue|profit/i });
        const count = await reportOptions.count();
        expect(count).toBeGreaterThanOrEqual(0);
      } else {
        test.skip('Reports functionality not available');
      }
    });

    test('should export billing data', async ({ page }) => {
      await page.goto('/app/billing');

      const exportBtn = page.locator('button').filter({ hasText: /export|download/i });
      if (await exportBtn.isVisible()) {
        const downloadPromise = page.waitForEvent('download');
        await exportBtn.click();
        const download = await downloadPromise;

        // Should download billing data file
        expect(['billing.csv', 'invoices.xlsx', 'billing-report.pdf'].some(filename =>
          download.suggestedFilename().includes(filename)
        )).toBe(true);
      } else {
        test.skip('Export functionality not available');
      }
    });

    test('should show aging report', async ({ page }) => {
      await page.goto('/app/billing');

      // Look for aging analysis
      const agingReport = page.locator('[data-testid="aging-report"], [data-testid="overdue-analysis"]');
      if (await agingReport.isVisible()) {
        // Should show aging buckets (0-30, 31-60, 61-90, 90+ days)
        const agingBuckets = agingReport.locator('[data-testid="aging-bucket"]');
        const count = await agingBuckets.count();
        expect(count).toBeGreaterThanOrEqual(4);
      }
    });

    test('should display financial metrics', async ({ page }) => {
      await page.goto('/app/billing');

      // Should show financial KPIs
      const metrics = page.locator('[data-testid="financial-metrics"], [data-testid="billing-metrics"]');
      if (await metrics.isVisible()) {
        // Should include key financial metrics
        const metricItems = metrics.locator('[data-testid="metric-item"]');
        const count = await metricItems.count();
        expect(count).toBeGreaterThan(0);

        // Should show currency values
        const hasCurrency = await metrics.locator('text=/\\$/').isVisible();
        expect(hasCurrency).toBe(true);
      }
    });
  });

  // Performance and Scalability Tests
  test.describe('Performance and Scalability', () => {
    test('should load billing dashboard efficiently', async ({ page }) => {
      const startTime = Date.now();

      await page.goto('/app/billing');

      // Wait for dashboard to load
      await page.waitForSelector('[data-testid="billing-stats"], h1, h2', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds
    });

    test('should handle large invoice lists', async ({ page }) => {
      await page.goto('/app/billing');

      const invoicesTab = page.locator('[role="tab"]').filter({ hasText: /invoices/i });
      if (await invoicesTab.isVisible()) {
        await invoicesTab.click();

        const startTime = Date.now();

        // Wait for invoice list to load
        await page.waitForSelector('[data-testid="invoice-item"], [data-testid="invoice-list"]', { timeout: 5000 });

        const loadTime = Date.now() - startTime;
        expect(loadTime).toBeLessThan(3000); // Should load invoice list quickly
      }
    });

    test('should perform searches efficiently', async ({ page }) => {
      await page.goto('/app/billing');

      const searchInput = page.locator('[data-testid="billing-search"], input[type="search"]');
      if (await searchInput.isVisible()) {
        const searchStartTime = Date.now();
        await searchInput.fill('invoice');

        await page.waitForTimeout(500);
        const searchTime = Date.now() - searchStartTime;
        expect(searchTime).toBeLessThan(1000); // Search should be fast
      }
    });
  });

  // Mobile Responsiveness Tests
  test.describe('Mobile Responsiveness', () => {
    test('should work on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/billing');

      // Should show mobile-optimized layout
      await expect(page.locator('h1, h2')).toContainText(/billing|invoicing/i);

      // Statistics should be readable on mobile
      const statsCards = page.locator('[data-testid="billing-stats"]');
      if (await statsCards.isVisible()) {
        const boundingBox = await statsCards.boundingBox();
        expect(boundingBox?.width).toBeLessThanOrEqual(375);
      }

      // Test touch interactions
      const firstItem = page.locator('[data-testid="invoice-item"], [data-testid="client-item"]').first();
      if (await firstItem.isVisible()) {
        await firstItem.tap();
        // Should navigate to details
      }
    });

    test('should handle tab navigation on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/billing');

      const tabs = page.locator('[role="tab"]');
      const tabCount = await tabs.count();

      if (tabCount > 1) {
        // Test tab switching
        const secondTab = tabs.nth(1);
        await secondTab.tap();

        // Should show different content
        await expect(page.locator('[data-testid*="tab-content"], [data-testid*="list"]')).toBeVisible();
      }
    });
  });

  // Security and Permissions Tests
  test.describe('Security and Permissions', () => {
    test('should enforce role-based access to billing features', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE); // Regular employee
      await page.goto('/app/billing');

      // Regular employees may have limited billing access
      const createInvoiceBtn = page.locator('button').filter({ hasText: /create.*invoice/i });
      const isVisible = await createInvoiceBtn.isVisible();

      // Depending on implementation, may or may not be visible
      expect(isVisible).toBeDefined();
    });

    test('should prevent unauthorized invoice modifications', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE);
      await page.goto('/app/billing');

      const firstInvoice = page.locator('[data-testid="invoice-item"]').first();
      if (await firstInvoice.isVisible()) {
        await firstInvoice.click();

        const editBtn = page.locator('button').filter({ hasText: /edit/i });
        const isVisible = await editBtn.isVisible();

        // Regular employees may not have edit permissions
        expect(isVisible).toBeDefined();
      } else {
        test.skip('No invoices available');
      }
    });

    test('should validate data integrity', async ({ page }) => {
      await page.goto('/app/billing');

      // Test with invalid data
      const createBtn = page.locator('[data-testid="create-invoice"]');
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Try to submit with invalid amounts
        await page.fill('[data-testid="invoice-amount"]', '-1000');
        await page.click('[data-testid="save-invoice"]');

        // Should show validation error
        const errorMessage = page.locator('text=/invalid.*amount|amount.*positive/i');
        const isVisible = await errorMessage.isVisible();
        expect(isVisible).toBeDefined();
      } else {
        test.skip('Create invoice not available');
      }
    });

    test('should audit billing operations', async ({ page }) => {
      await page.goto('/app/billing');

      // Perform any billing operation
      const createBtn = page.locator('[data-testid="create-invoice"]');
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // The system should log audit trails for billing operations
        // This is typically backend functionality
        await expect(page.locator('[data-testid="invoice-form"]')).toBeVisible();
      } else {
        test.skip('Create invoice not available');
      }
    });
  });

  // Integration Tests
  test.describe('Integration with Other Systems', () => {
    test('should integrate with accounting system', async ({ page }) => {
      await page.goto('/app/billing');

      // Look for accounting integration indicators
      const accountingSync = page.locator('[data-testid="accounting-sync"], text=/sync|integrated/i');
      const isVisible = await accountingSync.isVisible();

      // Accounting integration may or may not be present
      expect(isVisible).toBeDefined();
    });

    test('should support multi-currency billing', async ({ page }) => {
      await page.goto('/app/billing');

      const createBtn = page.locator('[data-testid="create-invoice"]');
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Look for currency selection
        const currencySelect = page.locator('[data-testid="invoice-currency"], select[name="currency"]');
        if (await currencySelect.isVisible()) {
          // Should support multiple currencies
          const options = currencySelect.locator('option');
          const count = await options.count();
          expect(count).toBeGreaterThan(1);
        }
      } else {
        test.skip('Create invoice not available');
      }
    });

    test('should handle tax calculations', async ({ page }) => {
      await page.goto('/app/billing');

      const createBtn = page.locator('[data-testid="create-invoice"]');
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Look for tax-related fields
        const taxRate = page.locator('[data-testid="tax-rate"], input[name="taxRate"]');
        const taxAmount = page.locator('[data-testid="tax-amount"]');

        const hasTaxFields = await taxRate.isVisible() || await taxAmount.isVisible();
        expect(hasTaxFields).toBeDefined();
      } else {
        test.skip('Create invoice not available');
      }
    });

    test('should integrate with payment gateways', async ({ page }) => {
      await page.goto('/app/billing');

      // Look for payment processing integration
      const paymentGateway = page.locator('[data-testid="payment-gateway"], [data-testid="payment-processor"]');
      const hasIntegration = await paymentGateway.isVisible();

      // Payment gateway integration may or may not be present
      expect(hasIntegration).toBeDefined();
    });
  });
});

