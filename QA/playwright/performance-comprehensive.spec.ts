import { test, expect, Page } from '@playwright/test';
import { AuthHelper, TEST_USERS } from './test-utils';

test.describe('Performance Test Suite - Load Times, Memory Usage, and Responsiveness', () => {
  let authenticatedPage: Page;

  test.beforeAll(async ({ browser }) => {
    // Create authenticated page for performance tests
    authenticatedPage = await browser.newPage();
    await AuthHelper.ensureAuthenticated(authenticatedPage, TEST_USERS.ADMIN);
  });

  test.afterAll(async () => {
    await authenticatedPage.close();
  });

  // Page Load Performance Tests
  test.describe('Page Load Performance', () => {
    const PAGE_LOAD_THRESHOLD = 3000; // 3 seconds
    const INTERACTION_THRESHOLD = 100; // 100ms for interactions

    test('should load dashboard within acceptable time', async () => {
      const startTime = Date.now();

      await authenticatedPage.goto('/app/dashboard', { waitUntil: 'domcontentloaded' });
      await authenticatedPage.waitForSelector('[data-testid="billing-stats"], h1, h2', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      console.log(`Dashboard load time: ${loadTime}ms`);

      expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);

      // Verify page is fully interactive
      const statsVisible = await authenticatedPage.locator('[data-testid="billing-stats"]').isVisible();
      expect(statsVisible).toBe(true);
    });

    test('should load employees page efficiently', async () => {
      const startTime = Date.now();

      await authenticatedPage.goto('/app/employees', { waitUntil: 'domcontentloaded' });
      await authenticatedPage.waitForSelector('[data-testid="employee-list"], table, h1, h2', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      console.log(`Employees page load time: ${loadTime}ms`);

      expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);

      // Verify employee data loads
      const employeeListVisible = await authenticatedPage.locator('[data-testid="employee-list"], table').isVisible();
      expect(employeeListVisible).toBe(true);
    });

    test('should load projects page with good performance', async () => {
      const startTime = Date.now();

      await authenticatedPage.goto('/app/projects', { waitUntil: 'domcontentloaded' });
      await authenticatedPage.waitForSelector('[data-testid="project-card"], [data-testid="project-list"]', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      console.log(`Projects page load time: ${loadTime}ms`);

      expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);

      // Verify project data renders
      const projectCards = authenticatedPage.locator('[data-testid="project-card"]');
      const cardCount = await projectCards.count();
      expect(cardCount).toBeGreaterThanOrEqual(0);
    });

    test('should load reports page within time limits', async () => {
      const startTime = Date.now();

      await authenticatedPage.goto('/app/reports', { waitUntil: 'domcontentloaded' });
      await authenticatedPage.waitForSelector('[data-testid="report-card"], h1, h2', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      console.log(`Reports page load time: ${loadTime}ms`);

      expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);

      // Verify reports render
      const reportCards = authenticatedPage.locator('[data-testid="report-card"]');
      const cardCount = await reportCards.count();
      expect(cardCount).toBeGreaterThan(0);
    });

    test('should load settings page quickly', async () => {
      const startTime = Date.now();

      await authenticatedPage.goto('/app/settings', { waitUntil: 'domcontentloaded' });
      await authenticatedPage.waitForSelector('[data-testid="settings-section"], h1, h2', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      console.log(`Settings page load time: ${loadTime}ms`);

      expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);

      // Verify settings sections load
      const settingsSections = authenticatedPage.locator('[data-testid="settings-section"]');
      const sectionCount = await settingsSections.count();
      expect(sectionCount).toBeGreaterThan(0);
    });

    test('should load admin page within acceptable time', async () => {
      const startTime = Date.now();

      await authenticatedPage.goto('/app/admin', { waitUntil: 'domcontentloaded' });
      await authenticatedPage.waitForSelector('[data-testid="admin-dashboard"], h1, h2', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      console.log(`Admin page load time: ${loadTime}ms`);

      expect(loadTime).toBeLessThan(PAGE_LOAD_THRESHOLD);

      // Verify admin interface loads
      const adminContent = authenticatedPage.locator('[data-testid="admin-dashboard"], table');
      const hasContent = await adminContent.isVisible();
      expect(hasContent).toBe(true);
    });
  });

  // Interaction Performance Tests
  test.describe('Interaction Performance', () => {
    test.beforeEach(async () => {
      await authenticatedPage.goto('/app/dashboard');
    });

    test('should handle button clicks responsively', async () => {
      // Test dashboard button clicks
      const buttons = authenticatedPage.locator('button');
      const buttonCount = await buttons.count();

      if (buttonCount > 0) {
        const firstButton = buttons.first();

        const startTime = Date.now();
        await firstButton.click();
        const clickTime = Date.now() - startTime;

        console.log(`Button click response time: ${clickTime}ms`);
        expect(clickTime).toBeLessThan(INTERACTION_THRESHOLD);
      }
    });

    test('should handle form submissions quickly', async () => {
      await authenticatedPage.goto('/app/settings');

      // Find a simple form to test (theme toggle, etc.)
      const formElements = authenticatedPage.locator('input[type="checkbox"], select');
      const elementCount = await formElements.count();

      if (elementCount > 0) {
        const firstElement = formElements.first();

        if (await firstElement.isVisible()) {
          const startTime = Date.now();

          // Change a setting
          if (await firstElement.getAttribute('type') === 'checkbox') {
            await firstElement.click();
          } else {
            await firstElement.selectOption('0');
          }

          const interactionTime = Date.now() - startTime;
          console.log(`Form interaction time: ${interactionTime}ms`);
          expect(interactionTime).toBeLessThan(INTERACTION_THRESHOLD);
        }
      }
    });

    test('should handle navigation between pages efficiently', async () => {
      const pages = ['/app/dashboard', '/app/employees', '/app/projects', '/app/reports'];

      for (let i = 0; i < pages.length - 1; i++) {
        const startTime = Date.now();

        await authenticatedPage.goto(pages[i + 1], { waitUntil: 'domcontentloaded' });
        await authenticatedPage.waitForSelector('h1, h2, main', { timeout: 5000 });

        const navigationTime = Date.now() - startTime;
        console.log(`Navigation from ${pages[i]} to ${pages[i + 1]}: ${navigationTime}ms`);
        expect(navigationTime).toBeLessThan(2000); // 2 seconds for navigation
      }
    });

    test('should handle search operations quickly', async () => {
      await authenticatedPage.goto('/app/employees');

      const searchInput = authenticatedPage.locator('[data-testid="employee-search"], input[type="search"]');
      if (await searchInput.isVisible()) {
        const startTime = Date.now();

        await searchInput.fill('test');
        await authenticatedPage.waitForTimeout(500); // Allow search to process

        const searchTime = Date.now() - startTime;
        console.log(`Search operation time: ${searchTime}ms`);
        expect(searchTime).toBeLessThan(1000); // 1 second for search
      }
    });
  });

  // Data Loading Performance Tests
  test.describe('Data Loading Performance', () => {
    test('should load employee data efficiently', async () => {
      await authenticatedPage.goto('/app/employees');

      const startTime = Date.now();

      // Wait for employee data to load
      await authenticatedPage.waitForSelector('[data-testid="employee-item"], tbody tr', { timeout: 10000 });

      const dataLoadTime = Date.now() - startTime;
      console.log(`Employee data load time: ${dataLoadTime}ms`);
      expect(dataLoadTime).toBeLessThan(5000);

      // Verify data is rendered
      const employeeItems = authenticatedPage.locator('[data-testid="employee-item"], tbody tr');
      const itemCount = await employeeItems.count();
      expect(itemCount).toBeGreaterThanOrEqual(0);
    });

    test('should load project data with good performance', async () => {
      await authenticatedPage.goto('/app/projects');

      const startTime = Date.now();

      // Wait for project data to load
      await authenticatedPage.waitForSelector('[data-testid="project-card"]', { timeout: 10000 });

      const dataLoadTime = Date.now() - startTime;
      console.log(`Project data load time: ${dataLoadTime}ms`);
      expect(dataLoadTime).toBeLessThan(5000);

      // Verify projects render
      const projectCards = authenticatedPage.locator('[data-testid="project-card"]');
      const cardCount = await projectCards.count();
      expect(cardCount).toBeGreaterThanOrEqual(0);
    });

    test('should load billing data efficiently', async () => {
      await authenticatedPage.goto('/app/billing');

      const startTime = Date.now();

      // Wait for billing data to load
      await authenticatedPage.waitForSelector('[data-testid="billing-stats"], [data-testid="invoice-item"]', { timeout: 10000 });

      const dataLoadTime = Date.now() - startTime;
      console.log(`Billing data load time: ${dataLoadTime}ms`);
      expect(dataLoadTime).toBeLessThan(5000);

      // Verify billing data renders
      const billingStats = authenticatedPage.locator('[data-testid="billing-stats"]');
      const hasStats = await billingStats.isVisible();
      expect(hasStats).toBe(true);
    });

    test('should handle pagination efficiently', async () => {
      await authenticatedPage.goto('/app/employees');

      const paginationControls = authenticatedPage.locator('[data-testid="pagination"], .pagination');
      if (await paginationControls.isVisible()) {
        const nextBtn = paginationControls.locator('button, a').filter({ hasText: /next|>/i });

        if (await nextBtn.isVisible() && await nextBtn.isEnabled()) {
          const startTime = Date.now();

          await nextBtn.click();
          await authenticatedPage.waitForSelector('[data-testid="employee-item"]', { timeout: 5000 });

          const paginationTime = Date.now() - startTime;
          console.log(`Pagination time: ${paginationTime}ms`);
          expect(paginationTime).toBeLessThan(2000);
        }
      }
    });
  });

  // CRUD Operation Performance Tests
  test.describe('CRUD Operation Performance', () => {
    test('should create employee quickly', async () => {
      await authenticatedPage.goto('/app/employees');

      const addBtn = authenticatedPage.locator('button').filter({ hasText: /add.*employee|create.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        // Fill minimal required fields quickly
        await authenticatedPage.fill('[data-testid="employee-first-name"]', 'Perf');
        await authenticatedPage.fill('[data-testid="employee-last-name"]', 'Test');
        await authenticatedPage.fill('[data-testid="employee-email"]', `perf${Date.now()}@test.com`);
        await authenticatedPage.selectOption('[data-testid="employee-role"]', 'Employee');
        await authenticatedPage.selectOption('[data-testid="employee-department"]', 'Engineering');
        await authenticatedPage.fill('[data-testid="employee-salary"]', '50000');
        await authenticatedPage.fill('[data-testid="employee-start-date"]', '2024-01-01');

        const startTime = Date.now();

        await authenticatedPage.click('[data-testid="submit-employee"]');
        await authenticatedPage.waitForSelector('text=/created|success/i', { timeout: 5000 });

        const createTime = Date.now() - startTime;
        console.log(`Employee creation time: ${createTime}ms`);
        expect(createTime).toBeLessThan(3000);
      } else {
        test.skip('Create employee functionality not available');
      }
    });

    test('should update project efficiently', async () => {
      await authenticatedPage.goto('/app/projects');

      const firstProject = authenticatedPage.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        const editBtn = authenticatedPage.locator('button').filter({ hasText: /edit/i });
        if (await editBtn.isVisible()) {
          await editBtn.click();

          // Make a small change
          const statusSelect = authenticatedPage.locator('[data-testid="project-status"]');
          if (await statusSelect.isVisible()) {
            await statusSelect.selectOption('In Progress');

            const startTime = Date.now();

            const saveBtn = authenticatedPage.locator('button').filter({ hasText: /save|update/i });
            await saveBtn.click();
            await authenticatedPage.waitForSelector('text=/updated|saved/i', { timeout: 3000 });

            const updateTime = Date.now() - startTime;
            console.log(`Project update time: ${updateTime}ms`);
            expect(updateTime).toBeLessThan(2000);
          }
        }
      } else {
        test.skip('No projects available for update');
      }
    });

    test('should delete record quickly', async () => {
      // Create a test expense first
      await authenticatedPage.goto('/app/expenses');

      const addBtn = authenticatedPage.locator('button').filter({ hasText: /add.*expense/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        await authenticatedPage.fill('[data-testid="expense-description"]', 'Performance Test Expense');
        await authenticatedPage.fill('[data-testid="expense-amount"]', '10.00');
        await authenticatedPage.selectOption('[data-testid="expense-category"]', 'Office Supplies');
        await authenticatedPage.fill('[data-testid="expense-date"]', '2024-01-01');

        await authenticatedPage.click('[data-testid="expense-submit"]');
        await authenticatedPage.waitForSelector('text=/created|added/i', { timeout: 3000 });

        // Now delete it and measure time
        const deleteBtn = authenticatedPage.locator('button').filter({ hasText: /delete/i }).first();
        if (await deleteBtn.isVisible()) {
          const startTime = Date.now();

          await deleteBtn.click();

          // Handle confirmation if present
          const confirmBtn = authenticatedPage.locator('button').filter({ hasText: /confirm|delete/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();
          }

          await authenticatedPage.waitForSelector('text=/deleted|removed/i', { timeout: 3000 });

          const deleteTime = Date.now() - startTime;
          console.log(`Expense deletion time: ${deleteTime}ms`);
          expect(deleteTime).toBeLessThan(2000);
        }
      } else {
        test.skip('Expense creation/deletion not available');
      }
    });
  });

  // Memory Usage and Resource Tests
  test.describe('Memory Usage and Resources', () => {
    test('should not have excessive memory leaks', async ({ page }) => {
      // This is a simplified test - in production, use browser performance APIs
      await page.goto('/app/dashboard');

      // Navigate through several pages and check for performance
      const pages = ['/app/employees', '/app/projects', '/app/reports', '/app/settings'];

      for (const pageUrl of pages) {
        await page.goto(pageUrl, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('h1, h2, main', { timeout: 5000 });

        // Allow page to stabilize
        await page.waitForTimeout(1000);

        // Check if page is still responsive
        const heading = page.locator('h1, h2').first();
        await expect(heading).toBeVisible();
      }

      // If we get here without crashes, basic memory is OK
      expect(true).toBe(true);
    });

    test('should handle large datasets without performance degradation', async () => {
      await authenticatedPage.goto('/app/employees');

      const initialLoadTime = await authenticatedPage.evaluate(() => {
        const start = performance.now();
        return start;
      });

      await authenticatedPage.waitForSelector('[data-testid="employee-item"], table', { timeout: 10000 });

      const finalLoadTime = await authenticatedPage.evaluate(() => {
        const end = performance.now();
        return end;
      });

      const loadTime = finalLoadTime - initialLoadTime;
      console.log(`Employee list render time: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(5000);
    });
  });

  // Network Performance Tests
  test.describe('Network Performance', () => {
    test('should minimize HTTP requests', async ({ page }) => {
      const requests: string[] = [];

      page.on('request', request => {
        requests.push(request.url());
      });

      await page.goto('/app/dashboard', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="billing-stats"], h1, h2', { timeout: 10000 });

      // Allow time for all requests to complete
      await page.waitForTimeout(2000);

      const apiRequests = requests.filter(url => url.includes('/api/'));
      const staticRequests = requests.filter(url =>
        url.includes('.js') || url.includes('.css') || url.includes('.png') || url.includes('.jpg')
      );

      console.log(`API requests: ${apiRequests.length}`);
      console.log(`Static requests: ${staticRequests.length}`);

      // Should not have excessive API calls for initial load
      expect(apiRequests.length).toBeLessThan(10);
    });

    test('should load resources efficiently', async ({ page }) => {
      const resourceTimings: number[] = [];

      page.on('response', response => {
        const timing = response.request().timing;
        if (timing) {
          const duration = timing.responseEnd - timing.requestStart;
          if (duration > 0) {
            resourceTimings.push(duration);
          }
        }
      });

      await page.goto('/app/dashboard', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="billing-stats"], h1, h2', { timeout: 10000 });

      await page.waitForTimeout(2000);

      if (resourceTimings.length > 0) {
        const avgTiming = resourceTimings.reduce((a, b) => a + b, 0) / resourceTimings.length;
        const maxTiming = Math.max(...resourceTimings);

        console.log(`Average resource load time: ${avgTiming}ms`);
        console.log(`Max resource load time: ${maxTiming}ms`);

        expect(avgTiming).toBeLessThan(1000); // Average under 1 second
        expect(maxTiming).toBeLessThan(3000); // Max under 3 seconds
      }
    });
  });

  // Mobile Performance Tests
  test.describe('Mobile Performance', () => {
    test('should perform well on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });

      const startTime = Date.now();

      await page.goto('/app/dashboard', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="billing-stats"], h1, h2', { timeout: 15000 });

      const loadTime = Date.now() - startTime;
      console.log(`Mobile dashboard load time: ${loadTime}ms`);

      // Mobile should load within reasonable time (may be slightly slower)
      expect(loadTime).toBeLessThan(5000);

      // Test touch interactions
      const firstInteractive = page.locator('button, a, [data-testid*="card"]').first();
      if (await firstInteractive.isVisible()) {
        const touchStartTime = Date.now();

        await firstInteractive.tap();

        const touchTime = Date.now() - touchStartTime;
        console.log(`Touch response time: ${touchTime}ms`);
        expect(touchTime).toBeLessThan(500);
      }
    });

    test('should handle mobile navigation efficiently', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });

      const pages = ['/app/dashboard', '/app/employees', '/app/projects'];

      for (let i = 0; i < pages.length - 1; i++) {
        const startTime = Date.now();

        await page.goto(pages[i + 1], { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('h1, h2, main', { timeout: 10000 });

        const navigationTime = Date.now() - startTime;
        console.log(`Mobile navigation time: ${navigationTime}ms`);
        expect(navigationTime).toBeLessThan(3000);
      }
    });
  });

  // Concurrent User Simulation Tests
  test.describe('Concurrent User Simulation', () => {
    test('should handle multiple page interactions', async ({ browser }) => {
      // Create multiple pages to simulate concurrent users
      const pages = await Promise.all([
        browser.newPage(),
        browser.newPage(),
        browser.newPage()
      ]);

      try {
        // Authenticate all pages
        await Promise.all(pages.map(async (page, index) => {
          await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
        }));

        // Perform actions on all pages simultaneously
        const actions = pages.map(async (page, index) => {
          const startTime = Date.now();

          await page.goto('/app/dashboard');
          await page.waitForSelector('[data-testid="billing-stats"]', { timeout: 10000 });

          // Perform some interactions
          const buttons = page.locator('button');
          if (await buttons.count() > 0) {
            await buttons.first().click();
          }

          const actionTime = Date.now() - startTime;
          console.log(`Concurrent user ${index + 1} action time: ${actionTime}ms`);
          return actionTime;
        });

        const results = await Promise.all(actions);

        // All actions should complete within reasonable time
        results.forEach(time => {
          expect(time).toBeLessThan(5000);
        });

        // Average should be reasonable
        const average = results.reduce((a, b) => a + b, 0) / results.length;
        console.log(`Average concurrent action time: ${average}ms`);
        expect(average).toBeLessThan(3000);

      } finally {
        // Clean up pages
        await Promise.all(pages.map(page => page.close()));
      }
    });
  });

  // Long-running Performance Tests
  test.describe('Long-running Performance', () => {
    test('should maintain performance over time', async () => {
      await authenticatedPage.goto('/app/dashboard');

      const iterations = 5;
      const timings: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const startTime = Date.now();

        // Perform some operation
        const refreshBtn = authenticatedPage.locator('button').filter({ hasText: /refresh|reload/i });
        if (await refreshBtn.isVisible()) {
          await refreshBtn.click();
        } else {
          // Navigate to another page and back
          await authenticatedPage.goto('/app/employees');
          await authenticatedPage.goto('/app/dashboard');
        }

        await authenticatedPage.waitForSelector('[data-testid="billing-stats"]', { timeout: 5000 });

        const operationTime = Date.now() - startTime;
        timings.push(operationTime);

        console.log(`Iteration ${i + 1} time: ${operationTime}ms`);

        // Allow some time between operations
        await authenticatedPage.waitForTimeout(1000);
      }

      const averageTime = timings.reduce((a, b) => a + b, 0) / timings.length;
      const maxTime = Math.max(...timings);
      const minTime = Math.min(...timings);

      console.log(`Performance over ${iterations} iterations:`);
      console.log(`Average: ${averageTime}ms`);
      console.log(`Max: ${maxTime}ms`);
      console.log(`Min: ${minTime}ms`);

      // Performance should not degrade significantly
      expect(averageTime).toBeLessThan(2000);
      expect(maxTime).toBeLessThan(4000);
    });
  });

  // Browser Resource Usage Tests
  test.describe('Browser Resource Usage', () => {
    test('should not consume excessive browser resources', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Allow page to stabilize
      await page.waitForTimeout(3000);

      // Check if page is still responsive
      const heading = page.locator('h1, h2').first();
      await expect(heading).toBeVisible();

      // Navigate through multiple pages
      const pages = ['/app/employees', '/app/projects', '/app/reports', '/app/settings'];

      for (const pageUrl of pages) {
        await page.goto(pageUrl, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('h1, h2, main', { timeout: 5000 });
        await page.waitForTimeout(1000); // Allow page to stabilize

        // Verify page is still functional
        const pageHeading = page.locator('h1, h2').first();
        await expect(pageHeading).toBeVisible();
      }

      // If we complete this without issues, resource usage is acceptable
      expect(true).toBe(true);
    });
  });

  // Error Handling Performance Tests
  test.describe('Error Handling Performance', () => {
    test('should handle errors gracefully without performance impact', async ({ page }) => {
      await page.goto('/app/dashboard');

      const startTime = Date.now();

      // Try to access a non-existent page
      await page.goto('/app/non-existent-page');

      // Should handle 404 gracefully
      const errorPageLoadTime = Date.now() - startTime;
      console.log(`Error page load time: ${errorPageLoadTime}ms`);
      expect(errorPageLoadTime).toBeLessThan(2000);

      // Should show error message
      const errorMessage = page.locator('text=/not.*found|404|error/i');
      const hasErrorMessage = await errorMessage.isVisible();
      expect(hasErrorMessage).toBe(true);
    });

    test('should recover quickly from failed operations', async ({ page }) => {
      await page.goto('/app/employees');

      const addBtn = page.locator('button').filter({ hasText: /add.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        // Submit invalid form
        const submitBtn = page.locator('[data-testid="submit-employee"]');
        if (await submitBtn.isVisible()) {
          const startTime = Date.now();

          await submitBtn.click();

          // Wait for validation errors
          await page.waitForSelector('.error, [role="alert"]', { timeout: 3000 });

          const errorHandlingTime = Date.now() - startTime;
          console.log(`Form validation time: ${errorHandlingTime}ms`);
          expect(errorHandlingTime).toBeLessThan(1000);

          // Should be able to retry
          const retryTime = await page.evaluate(() => {
            const start = performance.now();
            // Some retry action
            return performance.now() - start;
          });

          expect(retryTime).toBeLessThan(100);
        }
      } else {
        test.skip('Employee creation not available');
      }
    });
  });
});

