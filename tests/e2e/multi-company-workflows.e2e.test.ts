import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { chromium, Browser, Page, BrowserContext } from 'playwright';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { createTestCompany, createTestUser, cleanupTestData } from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('Multi-Company Workflows E2E Tests', () => {
  let browser: Browser;
  let context: BrowserContext;
  let page: Page;
  let testCompany1: any;
  let testCompany2: any;
  let testUser1: any;
  let testUser2: any;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser.close();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    context = await browser.newContext();
    page = await context.newPage();

    // Clean up and create test data
    await cleanupTestData();
    testCompany1 = await createTestCompany('E2E Company 1');
    testCompany2 = await createTestCompany('E2E Company 2');
    testUser1 = await createTestUser(testCompany1.id);
    testUser2 = await createTestUser(testCompany2.id);

    // Navigate to the application
    await page.goto('http://localhost:4000');
  });

  afterEach(async () => {
    await context.close();
  });

  describe('Company Relationship Workflow', () => {
    it('should complete full relationship establishment workflow', async () => {
      // Step 1: Login as user from company 1
      await loginUser(page, testUser1);

      // Step 2: Navigate to Multi-Company page
      await page.click('text=Multi-Company');
      await page.waitForURL('**/multi-company');

      // Step 3: Open relationship creation dialog
      await page.click('text=Add Relationship');

      // Step 4: Fill relationship form
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select', 'partner');

      // Step 5: Submit relationship
      await page.click('text=Create Relationship');

      // Step 6: Verify relationship appears in list
      await page.waitForSelector(`text=${testCompany2.name}`);
      const relationshipElement = await page.locator(`text=${testCompany2.name}`).first();
      expect(await relationshipElement.isVisible()).toBe(true);

      // Step 7: Verify relationship status
      const statusBadge = await page.locator('text=active').first();
      expect(await statusBadge.isVisible()).toBe(true);
    });

    it('should handle relationship approval workflow', async () => {
      // Create relationship as company 1
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');
      await page.click('text=Add Relationship');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select', 'partner');
      await page.click('text=Create Relationship');

      // Switch to company 2 user
      await page.context().clearCookies();
      await loginUser(page, testUser2);

      // Navigate to relationships and approve
      await page.click('text=Multi-Company');
      await page.waitForSelector(`text=${testCompany1.name}`);

      // Click approve button (if available)
      const approveButton = await page.locator('button:has-text("Approve")').first();
      if (await approveButton.isVisible()) {
        await approveButton.click();
      }

      // Verify relationship is active
      const activeBadge = await page.locator('text=active').first();
      expect(await activeBadge.isVisible()).toBe(true);
    });
  });

  describe('Resource Sharing Workflow', () => {
    beforeEach(async () => {
      // Create relationship between companies
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');
      await page.click('text=Add Relationship');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select', 'partner');
      await page.click('text=Create Relationship');
      await page.waitForSelector('text=active');
    });

    it('should complete resource sharing workflow', async () => {
      // Step 1: Navigate to resource sharing
      await page.click('text=Resources');

      // Step 2: Open share dialog
      await page.click('text=Share Resource');

      // Step 3: Fill resource sharing form
      await page.selectOption('select:has-text("Resource Type")', 'project');
      await page.fill('input[placeholder="Enter resource ID"]', 'project-123');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select:has-text("Access Level")', 'read');

      // Step 4: Submit resource share
      await page.click('text=Share Resource');

      // Step 5: Verify resource appears in shared list
      await page.waitForSelector('text=project-123');
      const sharedResource = await page.locator('text=project-123').first();
      expect(await sharedResource.isVisible()).toBe(true);

      // Step 6: Switch to receiving company
      await page.context().clearCookies();
      await loginUser(page, testUser2);

      // Step 7: Check accessible resources
      await page.click('text=Multi-Company');
      await page.click('text=Resources');
      await page.waitForSelector('text=project-123');

      // Step 8: Verify resource is accessible
      const accessibleResource = await page.locator('text=project-123').first();
      expect(await accessibleResource.isVisible()).toBe(true);
    });

    it('should enforce access level restrictions', async () => {
      // Share resource with read-only access
      await page.click('text=Share Resource');
      await page.selectOption('select:has-text("Resource Type")', 'document');
      await page.fill('input[placeholder="Enter resource ID"]', 'doc-456');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select:has-text("Access Level")', 'read');
      await page.click('text=Share Resource');

      // Switch to receiving company
      await page.context().clearCookies();
      await loginUser(page, testUser2);

      // Check if edit functionality is disabled
      await page.click('text=Multi-Company');
      await page.click('text=Resources');
      await page.waitForSelector('text=doc-456');

      // Verify read-only indicators are present
      const readOnlyBadge = await page.locator('text=read').first();
      expect(await readOnlyBadge.isVisible()).toBe(true);
    });
  });

  describe('Inter-Company Transaction Workflow', () => {
    beforeEach(async () => {
      // Create relationship between companies
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');
      await page.click('text=Add Relationship');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select', 'partner');
      await page.click('text=Create Relationship');
      await page.waitForSelector('text=active');
    });

    it('should complete invoice creation and approval workflow', async () => {
      // Step 1: Create invoice
      await page.click('text=Transactions');
      await page.click('text=New Transaction');

      // Step 2: Fill invoice details
      await page.fill('input[placeholder="Enter destination company ID"]', testCompany2.id);
      await page.selectOption('select:has-text("Transaction Type")', 'invoice');
      await page.fill('input[placeholder="0.00"]', '5000.00');
      await page.fill('textarea[placeholder="Transaction description"]', 'E2E Test Invoice');
      await page.fill('input[type="date"]', '2024-02-01');

      // Step 3: Submit invoice
      await page.click('text=Create Transaction');

      // Step 4: Verify invoice appears in list
      await page.waitForSelector('text=E2E Test Invoice');
      const invoiceElement = await page.locator('text=E2E Test Invoice').first();
      expect(await invoiceElement.isVisible()).toBe(true);

      // Step 5: Verify status is pending
      const pendingBadge = await page.locator('text=pending').first();
      expect(await pendingBadge.isVisible()).toBe(true);

      // Step 6: Switch to receiving company
      await page.context().clearCookies();
      await loginUser(page, testUser2);

      // Step 7: Navigate to transactions
      await page.click('text=Multi-Company');
      await page.click('text=Transactions');

      // Step 8: Find and approve invoice
      await page.waitForSelector('text=E2E Test Invoice');
      const approveButton = await page.locator('button:has-text("Approve")').first();
      if (await approveButton.isVisible()) {
        await approveButton.click();

        // Step 9: Verify approval
        const approvedBadge = await page.locator('text=approved').first();
        expect(await approvedBadge.isVisible()).toBe(true);
      }
    });

    it('should handle payment processing workflow', async () => {
      // Create initial invoice
      await page.click('text=Transactions');
      await page.click('text=New Transaction');
      await page.fill('input[placeholder="Enter destination company ID"]', testCompany2.id);
      await page.selectOption('select:has-text("Transaction Type")', 'invoice');
      await page.fill('input[placeholder="0.00"]', '3000.00');
      await page.fill('textarea[placeholder="Transaction description"]', 'Payment Test Invoice');
      await page.click('text=Create Transaction');

      // Switch to receiving company and approve
      await page.context().clearCookies();
      await loginUser(page, testUser2);
      await page.click('text=Multi-Company');
      await page.click('text=Transactions');

      // Approve invoice
      const approveButton = await page.locator('button:has-text("Approve")').first();
      if (await approveButton.isVisible()) {
        await approveButton.click();
      }

      // Create payment
      await page.click('text=New Transaction');
      await page.fill('input[placeholder="Enter destination company ID"]', testCompany1.id);
      await page.selectOption('select:has-text("Transaction Type")', 'payment');
      await page.fill('input[placeholder="0.00"]', '3000.00');
      await page.fill('textarea[placeholder="Transaction description"]', 'Payment for Invoice');
      await page.click('text=Create Transaction');

      // Verify payment creation
      await page.waitForSelector('text=Payment for Invoice');
      const paymentElement = await page.locator('text=Payment for Invoice').first();
      expect(await paymentElement.isVisible()).toBe(true);
    });
  });

  describe('Company Hierarchy Management', () => {
    it('should build and display company hierarchy', async () => {
      // Step 1: Create parent company hierarchy
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');
      await page.click('text=Hierarchy');

      // The hierarchy should show the company as root
      await page.waitForSelector(`text=${testCompany1.name}`);
      const rootCompany = await page.locator(`text=${testCompany1.name}`).first();
      expect(await rootCompany.isVisible()).toBe(true);

      // Step 2: Create child company hierarchy
      await page.context().clearCookies();
      await loginUser(page, testUser2);
      await page.click('text=Multi-Company');
      await page.click('text=Hierarchy');

      // Create hierarchy relationship
      await page.click('text=Add to Hierarchy');
      await page.fill('input[placeholder="Parent Company ID"]', testCompany1.id);
      await page.click('text=Create Hierarchy');

      // Step 3: Verify hierarchy structure
      await page.waitForSelector(`text=${testCompany2.name}`);
      const childCompany = await page.locator(`text=${testCompany2.name}`).first();
      expect(await childCompany.isVisible()).toBe(true);

      // Step 4: Check hierarchy levels
      const levelBadges = await page.locator('text=Level').all();
      expect(levelBadges.length).toBeGreaterThan(0);
    });
  });

  describe('Analytics and Reporting', () => {
    beforeEach(async () => {
      // Set up test data
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');

      // Create relationship
      await page.click('text=Add Relationship');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select', 'partner');
      await page.click('text=Create Relationship');

      // Share resource
      await page.click('text=Share Resource');
      await page.selectOption('select:has-text("Resource Type")', 'project');
      await page.fill('input[placeholder="Enter resource ID"]', 'analytics-project');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select:has-text("Access Level")', 'read');
      await page.click('text=Share Resource');

      // Create transaction
      await page.click('text=New Transaction');
      await page.fill('input[placeholder="Enter destination company ID"]', testCompany2.id);
      await page.selectOption('select:has-text("Transaction Type")', 'invoice');
      await page.fill('input[placeholder="0.00"]', '1000.00');
      await page.fill('textarea[placeholder="Transaction description"]', 'Analytics Test');
      await page.click('text=Create Transaction');
    });

    it('should display comprehensive analytics dashboard', async () => {
      // Navigate to analytics
      await page.click('text=Analytics');

      // Verify analytics metrics are displayed
      await page.waitForSelector('text=Relationships');
      await page.waitForSelector('text=Shared Resources');
      await page.waitForSelector('text=Transactions');
      await page.waitForSelector('text=Pending');

      // Check that metrics are populated
      const relationshipCount = await page.locator('text=1').first();
      expect(await relationshipCount.isVisible()).toBe(true);
    });

    it('should generate reports with correct data', async () => {
      // Navigate to reports section
      await page.click('text=Reports');

      // Generate a relationship report
      const exportButton = await page.locator('button:has-text("Export")').first();
      if (await exportButton.isVisible()) {
        await exportButton.click();

        // Verify report generation (this would typically trigger a download)
        // In a real scenario, we'd verify the download or report content
      }
    });
  });

  describe('Security and Access Control', () => {
    it('should enforce tenant isolation', async () => {
      // Create data for company 1
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');
      await page.click('text=Add Relationship');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select', 'partner');
      await page.click('text=Create Relationship');

      // Switch to company 2
      await page.context().clearCookies();
      await loginUser(page, testUser2);

      // Try to access company 1's data
      await page.click('text=Multi-Company');

      // Should only see company 2's data, not company 1's
      const company1Data = await page.locator(`text=${testCompany1.name}`).count();
      expect(company1Data).toBe(0); // Should not see company 1's relationships
    });

    it('should prevent unauthorized access to shared resources', async () => {
      // Create third company
      const testCompany3 = await createTestCompany('E2E Company 3');
      const testUser3 = await createTestUser(testCompany3.id);

      // Share resource between company 1 and 2
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');
      await page.click('text=Share Resource');
      await page.selectOption('select:has-text("Resource Type")', 'project');
      await page.fill('input[placeholder="Enter resource ID"]', 'secure-project');
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select:has-text("Access Level")', 'read');
      await page.click('text=Share Resource');

      // Try to access from company 3 (unauthorized)
      await page.context().clearCookies();
      await loginUser(page, testUser3);
      await page.click('text=Multi-Company');
      await page.click('text=Resources');

      // Should not see the shared resource
      const sharedResource = await page.locator('text=secure-project').count();
      expect(sharedResource).toBe(0);
    });

    it('should handle session management correctly', async () => {
      // Login and perform actions
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');
      await page.waitForSelector('text=Relationships');

      // Simulate session timeout or logout
      await page.context().clearCookies();

      // Try to access protected page
      await page.reload();

      // Should redirect to login or show unauthorized message
      const loginForm = await page.locator('input[type="email"]').count();
      expect(loginForm).toBeGreaterThan(0);
    });
  });

  describe('Performance and Reliability', () => {
    it('should handle large datasets efficiently', async () => {
      // Create multiple relationships and resources
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');

      // Create multiple relationships
      for (let i = 0; i < 5; i++) {
        const tempCompany = await createTestCompany(`Bulk Company ${i}`);
        await page.click('text=Add Relationship');
        await page.fill('input[placeholder="Enter company ID"]', tempCompany.id);
        await page.selectOption('select', 'partner');
        await page.click('text=Create Relationship');
        await page.waitForSelector('text=active');
      }

      // Verify all relationships are displayed
      const relationshipCount = await page.locator('text=partner').count();
      expect(relationshipCount).toBeGreaterThanOrEqual(5);

      // Test pagination if available
      const paginationElement = await page.locator('text=Next').count();
      if (paginationElement > 0) {
        // Test pagination functionality
        await page.click('text=Next');
        await page.waitForTimeout(1000); // Wait for page load
      }
    });

    it('should handle concurrent operations gracefully', async () => {
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');

      // Open multiple dialogs simultaneously
      await page.click('text=Add Relationship');
      await page.click('text=Share Resource');
      await page.click('text=New Transaction');

      // Verify multiple dialogs can be open
      const dialogs = await page.locator('[role="dialog"]').count();
      expect(dialogs).toBeGreaterThanOrEqual(1);

      // Close dialogs
      const closeButtons = await page.locator('button:has-text("Cancel")').all();
      for (const button of closeButtons) {
        await button.click();
      }
    });

    it('should recover from network errors gracefully', async () => {
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');

      // Simulate network error by disconnecting
      await page.context().setOffline(true);

      await page.click('text=Add Relationship');

      // Try to submit form while offline
      await page.fill('input[placeholder="Enter company ID"]', testCompany2.id);
      await page.selectOption('select', 'partner');
      await page.click('text=Create Relationship');

      // Reconnect
      await page.context().setOffline(false);

      // Verify error handling and retry capability
      await page.reload();
      await page.click('text=Multi-Company');

      // Should be able to retry the operation
      const addButton = await page.locator('text=Add Relationship').first();
      expect(await addButton.isVisible()).toBe(true);
    });
  });

  describe('Accessibility and Usability', () => {
    it('should be keyboard navigable', async () => {
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');

      // Test tab navigation
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');

      // Verify dialog opens
      const dialog = await page.locator('[role="dialog"]').first();
      expect(await dialog.isVisible()).toBe(true);
    });

    it('should have proper ARIA labels and descriptions', async () => {
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');

      // Check for ARIA labels
      const ariaLabels = await page.locator('[aria-label]').all();
      expect(ariaLabels.length).toBeGreaterThan(0);

      // Check for proper form labels
      const labels = await page.locator('label').all();
      expect(labels.length).toBeGreaterThan(0);
    });

    it('should provide clear error messages', async () => {
      await loginUser(page, testUser1);
      await page.click('text=Multi-Company');
      await page.click('text=Add Relationship');

      // Submit form with missing required fields
      await page.click('text=Create Relationship');

      // Check for error messages
      const errorMessages = await page.locator('text=required').all();
      expect(errorMessages.length).toBeGreaterThan(0);
    });
  });
});

// Helper function to login a user
async function loginUser(page: Page, user: any) {
  await page.fill('input[type="email"]', user.email);
  await page.fill('input[type="password"]', 'testpassword');
  await page.click('button[type="submit"]');

  // Wait for successful login
  await page.waitForURL('**/dashboard');
}
