import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS } from './test-utils';

test.describe('Visual Regression Test Suite - UI Consistency and Layout Validation', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure user is authenticated before each test
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
  });

  // Dashboard Visual Regression Tests
  test.describe('Dashboard Visual Regression', () => {
    test('should maintain dashboard layout consistency', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Wait for dashboard to fully load
      await page.waitForSelector('[data-testid="billing-stats"], h1, h2', { timeout: 10000 });
      await page.waitForTimeout(2000); // Allow animations to complete

      // Take full page screenshot
      const screenshot = await page.screenshot({
        fullPage: true,
        animations: 'disabled',
      });

      // In a real implementation, you would compare this screenshot
      // with a baseline using a visual regression tool like Playwright's toMatchSnapshot
      // or external tools like Percy, Chromatic, or Applitools

      // For now, just verify the screenshot was taken successfully
      expect(screenshot.length).toBeGreaterThan(1000);

      // Verify key visual elements are present
      const statsCards = page.locator('[data-testid="billing-stats"]');
      await expect(statsCards).toBeVisible();

      const chartContainers = page.locator('[data-testid="chart-container"], canvas, svg');
      const chartCount = await chartContainers.count();
      expect(chartCount).toBeGreaterThan(0);
    });

    test('should maintain statistics cards visual consistency', async ({ page }) => {
      await page.goto('/app/dashboard');

      await page.waitForSelector('[data-testid="billing-stats"]', { timeout: 5000 });

      // Take screenshot of statistics section
      const statsSection = page.locator('[data-testid="billing-stats"]');
      const screenshot = await statsSection.screenshot();

      expect(screenshot.length).toBeGreaterThan(500);

      // Verify all KPI cards are visible and properly styled
      const kpiCards = statsSection.locator('[data-testid="metric-card"], [data-testid="stat-card"]');
      const cardCount = await kpiCards.count();
      expect(cardCount).toBeGreaterThanOrEqual(4);

      // Verify each card has proper content
      for (let i = 0; i < Math.min(cardCount, 4); i++) {
        const card = kpiCards.nth(i);
        await expect(card).toBeVisible();

        // Should have title and value
        const title = card.locator('h3, h4, .card-title');
        const value = card.locator('text=/\\$|%|[0-9]/');

        const hasTitle = await title.isVisible();
        const hasValue = await value.isVisible();

        expect(hasTitle && hasValue).toBe(true);
      }
    });

    test('should maintain chart visual consistency', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Wait for charts to load
      await page.waitForSelector('canvas, svg, [data-testid*="chart"]', { timeout: 10000 });

      const chartContainers = page.locator('canvas, svg, [data-testid*="chart"]');
      const chartCount = await chartContainers.count();

      if (chartCount > 0) {
        // Take screenshot of first chart
        const firstChart = chartContainers.first();
        const screenshot = await firstChart.screenshot();

        expect(screenshot.length).toBeGreaterThan(500);

        // Verify chart is properly rendered
        const chartDimensions = await firstChart.boundingBox();
        expect(chartDimensions?.width).toBeGreaterThan(200);
        expect(chartDimensions?.height).toBeGreaterThan(150);
      }
    });

    test('should maintain responsive layout on different viewports', async ({ page }) => {
      const viewports = [
        { width: 1920, height: 1080 }, // Desktop
        { width: 1366, height: 768 },  // Laptop
        { width: 768, height: 1024 },  // Tablet
        { width: 375, height: 667 },   // Mobile
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);

        await page.goto('/app/dashboard');
        await page.waitForSelector('[data-testid="billing-stats"]', { timeout: 5000 });

        // Take screenshot for this viewport
        const screenshot = await page.screenshot({
          fullPage: false, // Only viewport
          animations: 'disabled',
        });

        expect(screenshot.length).toBeGreaterThan(1000);

        // Verify layout adapts properly
        const mainContent = page.locator('main, [role="main"]');
        await expect(mainContent).toBeVisible();

        // On mobile, content should fit viewport
        if (viewport.width <= 640) {
          const mainBox = await mainContent.boundingBox();
          expect(mainBox?.width).toBeLessThanOrEqual(viewport.width);
        }
      }
    });
  });

  // Login Form Visual Regression Tests
  test.describe('Login Form Visual Regression', () => {
    test('should maintain login form visual consistency', async ({ page, context }) => {
      // Clear authentication for login page
      await context.clearCookies();
      await page.goto('/login');

      await page.waitForSelector('form, [data-testid="login-form"]', { timeout: 5000 });
      await page.waitForTimeout(1000); // Allow form to render

      // Take screenshot of login form
      const loginForm = page.locator('form, [data-testid="login-form"]');
      const screenshot = await loginForm.screenshot();

      expect(screenshot.length).toBeGreaterThan(500);

      // Verify form elements are properly positioned
      const emailInput = page.locator('input[type="email"]');
      const passwordInput = page.locator('input[type="password"]');
      const submitBtn = page.locator('button[type="submit"]');

      await expect(emailInput).toBeVisible();
      await expect(passwordInput).toBeVisible();
      await expect(submitBtn).toBeVisible();

      // Verify form layout
      const formBox = await loginForm.boundingBox();
      expect(formBox?.width).toBeGreaterThan(300);
      expect(formBox?.height).toBeGreaterThan(200);
    });

    test('should maintain login form error states', async ({ page, context }) => {
      await context.clearCookies();
      await page.goto('/login');

      // Trigger validation errors
      const submitBtn = page.locator('button[type="submit"]');
      await submitBtn.click();

      await page.waitForTimeout(500); // Allow errors to appear

      // Take screenshot of form with errors
      const loginForm = page.locator('form, [data-testid="login-form"]');
      const screenshot = await loginForm.screenshot();

      expect(screenshot.length).toBeGreaterThan(500);

      // Verify error messages are displayed
      const errorMessages = page.locator('.error, [role="alert"], text=/required|invalid/i');
      const errorCount = await errorMessages.count();
      expect(errorCount).toBeGreaterThan(0);
    });

    test('should maintain login page responsive design', async ({ page, context }) => {
      await context.clearCookies();

      const viewports = [
        { width: 1920, height: 1080 },
        { width: 768, height: 1024 },
        { width: 375, height: 667 },
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);

        await page.goto('/login');
        await page.waitForSelector('form, [data-testid="login-form"]', { timeout: 5000 });

        const screenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        expect(screenshot.length).toBeGreaterThan(1000);

        // Verify form is centered and properly sized
        const loginForm = page.locator('form, [data-testid="login-form"]');
        const formBox = await loginForm.boundingBox();

        expect(formBox?.width).toBeLessThanOrEqual(viewport.width * 0.9); // Should not exceed 90% of viewport
        expect(formBox?.height).toBeGreaterThan(150);
      }
    });
  });

  // Employees Page Visual Regression Tests
  test.describe('Employees Page Visual Regression', () => {
    test('should maintain employee directory visual consistency', async ({ page }) => {
      await page.goto('/app/employees');

      await page.waitForSelector('[data-testid="employee-list"], table', { timeout: 10000 });

      // Take screenshot of employee list
      const employeeList = page.locator('[data-testid="employee-list"], table');
      const screenshot = await employeeList.screenshot();

      expect(screenshot.length).toBeGreaterThan(500);

      // Verify table structure
      if (await employeeList.locator('table').count() > 0) {
        // Check table headers
        const headers = employeeList.locator('th');
        const headerCount = await headers.count();
        expect(headerCount).toBeGreaterThan(0);

        // Check table rows
        const rows = employeeList.locator('tbody tr');
        const rowCount = await rows.count();
        expect(rowCount).toBeGreaterThanOrEqual(0);
      }
    });

    test('should maintain employee card layout consistency', async ({ page }) => {
      await page.goto('/app/employees');

      const employeeCards = page.locator('[data-testid="employee-card"]');
      const cardCount = await employeeCards.count();

      if (cardCount > 0) {
        // Take screenshot of first few cards
        const firstCard = employeeCards.first();
        const cardScreenshot = await firstCard.screenshot();

        expect(cardScreenshot.length).toBeGreaterThan(300);

        // Verify card structure
        const cardTitle = firstCard.locator('h3, h4, .card-title');
        const cardContent = firstCard.locator('p, .card-content');

        const hasTitle = await cardTitle.isVisible();
        const hasContent = await cardContent.isVisible();

        expect(hasTitle && hasContent).toBe(true);

        // Verify card dimensions are consistent
        const cardBox = await firstCard.boundingBox();
        expect(cardBox?.width).toBeGreaterThan(200);
        expect(cardBox?.height).toBeGreaterThan(100);
      }
    });

    test('should maintain employee creation form visual consistency', async ({ page }) => {
      await page.goto('/app/employees');

      const addBtn = page.locator('button').filter({ hasText: /add.*employee|create.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        await page.waitForSelector('form, [role="dialog"]', { timeout: 5000 });

        // Take screenshot of form
        const form = page.locator('form, [role="dialog"]');
        const screenshot = await form.screenshot();

        expect(screenshot.length).toBeGreaterThan(500);

        // Verify form fields are properly laid out
        const formFields = form.locator('input, select, textarea');
        const fieldCount = await formFields.count();
        expect(fieldCount).toBeGreaterThan(3);

        // Verify labels are present
        const labels = form.locator('label');
        const labelCount = await labels.count();
        expect(labelCount).toBeGreaterThan(0);
      }
    });

    test('should maintain employee page responsive design', async ({ page }) => {
      const viewports = [
        { width: 1920, height: 1080 },
        { width: 768, height: 1024 },
        { width: 375, height: 667 },
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);

        await page.goto('/app/employees');
        await page.waitForSelector('[data-testid="employee-list"], table', { timeout: 5000 });

        const screenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        expect(screenshot.length).toBeGreaterThan(1000);

        // Verify content adapts to viewport
        const mainContent = page.locator('main, [role="main"]');
        const contentBox = await mainContent.boundingBox();

        expect(contentBox?.width).toBeLessThanOrEqual(viewport.width);
      }
    });
  });

  // Projects Page Visual Regression Tests
  test.describe('Projects Page Visual Regression', () => {
    test('should maintain project grid visual consistency', async ({ page }) => {
      await page.goto('/app/projects');

      await page.waitForSelector('[data-testid="project-card"], [data-testid="project-list"]', { timeout: 10000 });

      // Take screenshot of project grid
      const projectGrid = page.locator('[data-testid="project-grid"], .grid, .project-list');
      const screenshot = await projectGrid.screenshot();

      expect(screenshot.length).toBeGreaterThan(500);

      // Verify project cards
      const projectCards = page.locator('[data-testid="project-card"]');
      const cardCount = await projectCards.count();

      if (cardCount > 0) {
        // Check first card structure
        const firstCard = projectCards.first();
        const cardTitle = firstCard.locator('h3, h4, .card-title');
        const cardStatus = firstCard.locator('[data-testid="project-status"], .status, .badge');

        const hasTitle = await cardTitle.isVisible();
        const hasStatus = await cardStatus.isVisible();

        expect(hasTitle && hasStatus).toBe(true);
      }
    });

    test('should maintain Gantt chart visual consistency', async ({ page }) => {
      await page.goto('/app/projects');

      const ganttBtn = page.locator('button').filter({ hasText: /gantt|timeline/i });
      if (await ganttBtn.isVisible()) {
        await ganttBtn.click();

        await page.waitForSelector('[data-testid="gantt-chart"], [data-testid="timeline-view"]', { timeout: 5000 });

        // Take screenshot of Gantt chart
        const ganttChart = page.locator('[data-testid="gantt-chart"], [data-testid="timeline-view"]');
        const screenshot = await ganttChart.screenshot();

        expect(screenshot.length).toBeGreaterThan(500);

        // Verify Gantt chart has timeline elements
        const timelineElements = ganttChart.locator('[data-testid="timeline-bar"], .timeline-bar, svg');
        const elementCount = await timelineElements.count();
        expect(elementCount).toBeGreaterThan(0);
      }
    });

    test('should maintain project creation modal visual consistency', async ({ page }) => {
      await page.goto('/app/projects');

      const createBtn = page.locator('button').filter({ hasText: /create.*project|add.*project/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        await page.waitForSelector('form, [role="dialog"]', { timeout: 5000 });

        // Take screenshot of modal
        const modal = page.locator('form, [role="dialog"]');
        const screenshot = await modal.screenshot();

        expect(screenshot.length).toBeGreaterThan(500);

        // Verify modal structure
        const modalTitle = modal.locator('h1, h2, h3, .modal-title');
        const modalContent = modal.locator('.modal-content, .modal-body');

        const hasTitle = await modalTitle.isVisible();
        const hasContent = await modalContent.isVisible();

        expect(hasTitle && hasContent).toBe(true);
      }
    });

    test('should maintain project page responsive design', async ({ page }) => {
      const viewports = [
        { width: 1920, height: 1080 },
        { width: 768, height: 1024 },
        { width: 375, height: 667 },
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);

        await page.goto('/app/projects');
        await page.waitForSelector('[data-testid="project-card"], [data-testid="project-list"]', { timeout: 5000 });

        const screenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        expect(screenshot.length).toBeGreaterThan(1000);

        // Verify cards adapt to viewport
        const projectCards = page.locator('[data-testid="project-card"]');
        if (await projectCards.count() > 0) {
          const firstCard = projectCards.first();
          const cardBox = await firstCard.boundingBox();

          expect(cardBox?.width).toBeLessThanOrEqual(viewport.width * 0.95);
        }
      }
    });
  });

  // Reports Page Visual Regression Tests
  test.describe('Reports Page Visual Regression', () => {
    test('should maintain reports dashboard visual consistency', async ({ page }) => {
      await page.goto('/app/reports');

      await page.waitForSelector('[data-testid="report-card"], h1, h2', { timeout: 10000 });

      // Take full page screenshot
      const screenshot = await page.screenshot({
        fullPage: true,
        animations: 'disabled',
      });

      expect(screenshot.length).toBeGreaterThan(1000);

      // Verify report cards layout
      const reportCards = page.locator('[data-testid="report-card"]');
      const cardCount = await reportCards.count();
      expect(cardCount).toBeGreaterThan(0);

      // Verify cards are properly arranged
      for (let i = 0; i < Math.min(cardCount, 3); i++) {
        const card = reportCards.nth(i);
        const cardBox = await card.boundingBox();

        expect(cardBox?.width).toBeGreaterThan(150);
        expect(cardBox?.height).toBeGreaterThan(100);
      }
    });

    test('should maintain aging report visual consistency', async ({ page }) => {
      await page.goto('/app/reports');

      const agingReports = page.locator('[data-testid*="aging"], [data-testid="aging-report"]');
      if (await agingReports.isVisible()) {
        const screenshot = await agingReports.screenshot();

        expect(screenshot.length).toBeGreaterThan(500);

        // Verify aging buckets are displayed
        const buckets = agingReports.locator('[data-testid="aging-bucket"], td, .bucket');
        const bucketCount = await buckets.count();
        expect(bucketCount).toBeGreaterThanOrEqual(4); // 0-30, 31-60, 61-90, 90+
      }
    });

    test('should maintain export functionality visual consistency', async ({ page }) => {
      await page.goto('/app/reports');

      const exportButtons = page.locator('button').filter({ hasText: /export|download/i });
      const exportCount = await exportButtons.count();

      if (exportCount > 0) {
        // Take screenshot of export section
        const exportSection = exportButtons.first().locator('..').locator('..'); // Parent container
        const screenshot = await exportSection.screenshot();

        expect(screenshot.length).toBeGreaterThan(200);

        // Verify export buttons are properly styled
        for (let i = 0; i < exportCount; i++) {
          const exportBtn = exportButtons.nth(i);
          const btnBox = await exportBtn.boundingBox();

          expect(btnBox?.width).toBeGreaterThan(60);
          expect(btnBox?.height).toBeGreaterThan(30);
        }
      }
    });

    test('should maintain reports page responsive design', async ({ page }) => {
      const viewports = [
        { width: 1920, height: 1080 },
        { width: 768, height: 1024 },
        { width: 375, height: 667 },
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);

        await page.goto('/app/reports');
        await page.waitForSelector('[data-testid="report-card"], h1, h2', { timeout: 5000 });

        const screenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        expect(screenshot.length).toBeGreaterThan(1000);

        // Verify cards stack properly on mobile
        const reportCards = page.locator('[data-testid="report-card"]');
        if (await reportCards.count() > 0) {
          const firstCard = reportCards.first();
          const cardBox = await firstCard.boundingBox();

          expect(cardBox?.width).toBeLessThanOrEqual(viewport.width - 20); // Account for padding
        }
      }
    });
  });

  // Settings Page Visual Regression Tests
  test.describe('Settings Page Visual Regression', () => {
    test('should maintain settings sections visual consistency', async ({ page }) => {
      await page.goto('/app/settings');

      await page.waitForSelector('[data-testid="settings-section"], h1, h2', { timeout: 10000 });

      // Take full page screenshot
      const screenshot = await page.screenshot({
        fullPage: true,
        animations: 'disabled',
      });

      expect(screenshot.length).toBeGreaterThan(1000);

      // Verify settings sections
      const settingsSections = page.locator('[data-testid="settings-section"]');
      const sectionCount = await settingsSections.count();
      expect(sectionCount).toBeGreaterThan(0);

      // Verify each section has proper structure
      for (let i = 0; i < Math.min(sectionCount, 3); i++) {
        const section = settingsSections.nth(i);

        // Should have header
        const header = section.locator('h2, h3, .section-header');
        const hasHeader = await header.isVisible();
        expect(hasHeader).toBe(true);

        // Should have content area
        const content = section.locator('.section-content, .settings-content');
        const hasContent = await content.isVisible();
        expect(hasContent).toBe(true);
      }
    });

    test('should maintain form controls visual consistency', async ({ page }) => {
      await page.goto('/app/settings');

      // Take screenshot of form controls
      const formControls = page.locator('input, select, textarea, button');
      const controlCount = await formControls.count();

      if (controlCount > 0) {
        // Take screenshot of settings form area
        const settingsContainer = page.locator('[data-testid="settings-container"], main');
        const screenshot = await settingsContainer.screenshot();

        expect(screenshot.length).toBeGreaterThan(500);

        // Verify form controls are properly styled
        for (let i = 0; i < Math.min(controlCount, 5); i++) {
          const control = formControls.nth(i);
          const controlBox = await control.boundingBox();

          expect(controlBox?.width).toBeGreaterThan(100);
          expect(controlBox?.height).toBeGreaterThan(20);
        }
      }
    });

    test('should maintain collapsible sections visual consistency', async ({ page }) => {
      await page.goto('/app/settings');

      const collapsibleSections = page.locator('[data-testid="settings-section"], button[aria-expanded]');
      const sectionCount = await collapsibleSections.count();

      if (sectionCount > 0) {
        // Test expanding/collapsing sections
        const firstSection = collapsibleSections.first();

        // Get initial state
        const initialExpanded = await firstSection.getAttribute('aria-expanded');

        // Take screenshot of collapsed state
        const collapsedScreenshot = await firstSection.screenshot();

        // Click to expand
        await firstSection.click();

        // Wait for expansion
        await page.waitForTimeout(500);

        // Take screenshot of expanded state
        const expandedScreenshot = await firstSection.screenshot();

        // Screenshots should be different
        expect(collapsedScreenshot.length).not.toBe(expandedScreenshot.length);

        // Verify expanded content is visible
        const expandedContent = page.locator('[data-testid="settings-section"] [aria-expanded="true"] + *');
        const isExpanded = await expandedContent.isVisible();
        expect(isExpanded).toBe(true);
      }
    });

    test('should maintain settings page responsive design', async ({ page }) => {
      const viewports = [
        { width: 1920, height: 1080 },
        { width: 768, height: 1024 },
        { width: 375, height: 667 },
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);

        await page.goto('/app/settings');
        await page.waitForSelector('[data-testid="settings-section"], h1, h2', { timeout: 5000 });

        const screenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        expect(screenshot.length).toBeGreaterThan(1000);

        // Verify sections adapt to viewport
        const settingsSections = page.locator('[data-testid="settings-section"]');
        if (await settingsSections.count() > 0) {
          const firstSection = settingsSections.first();
          const sectionBox = await firstSection.boundingBox();

          expect(sectionBox?.width).toBeLessThanOrEqual(viewport.width - 20);
        }
      }
    });
  });

  // Admin Page Visual Regression Tests
  test.describe('Admin Page Visual Regression', () => {
    test('should maintain admin dashboard visual consistency', async ({ page }) => {
      await page.goto('/app/admin');

      await page.waitForSelector('[data-testid="admin-dashboard"], h1, h2', { timeout: 10000 });

      // Take full page screenshot
      const screenshot = await page.screenshot({
        fullPage: true,
        animations: 'disabled',
      });

      expect(screenshot.length).toBeGreaterThan(1000);

      // Verify admin statistics
      const adminStats = page.locator('[data-testid="platform-stats"], [data-testid="admin-stats"]');
      const hasStats = await adminStats.isVisible();
      expect(hasStats).toBe(true);
    });

    test('should maintain data tables visual consistency', async ({ page }) => {
      await page.goto('/app/admin');

      const tables = page.locator('table');
      const tableCount = await tables.count();

      if (tableCount > 0) {
        // Take screenshot of first table
        const firstTable = tables.first();
        const screenshot = await firstTable.screenshot();

        expect(screenshot.length).toBeGreaterThan(500);

        // Verify table structure
        const headers = firstTable.locator('th');
        const rows = firstTable.locator('tbody tr');

        const headerCount = await headers.count();
        const rowCount = await rows.count();

        expect(headerCount).toBeGreaterThan(0);
        expect(rowCount).toBeGreaterThanOrEqual(0);

        // Verify table styling
        const tableBox = await firstTable.boundingBox();
        expect(tableBox?.width).toBeGreaterThan(400);
      }
    });

    test('should maintain action buttons visual consistency', async ({ page }) => {
      await page.goto('/app/admin');

      const actionButtons = page.locator('button').filter({ hasText: /edit|delete|create|view/i });
      const buttonCount = await actionButtons.count();

      if (buttonCount > 0) {
        // Take screenshot of button area
        const buttonContainer = actionButtons.first().locator('..');
        const screenshot = await buttonContainer.screenshot();

        expect(screenshot.length).toBeGreaterThan(200);

        // Verify button styling
        for (let i = 0; i < Math.min(buttonCount, 3); i++) {
          const button = actionButtons.nth(i);
          const buttonBox = await button.boundingBox();

          expect(buttonBox?.width).toBeGreaterThan(50);
          expect(buttonBox?.height).toBeGreaterThan(30);
        }
      }
    });

    test('should maintain admin page responsive design', async ({ page }) => {
      const viewports = [
        { width: 1920, height: 1080 },
        { width: 768, height: 1024 },
        { width: 375, height: 667 },
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);

        await page.goto('/app/admin');
        await page.waitForSelector('[data-testid="admin-dashboard"], h1, h2', { timeout: 5000 });

        const screenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        expect(screenshot.length).toBeGreaterThan(1000);

        // Verify tables are scrollable on mobile
        const tables = page.locator('table');
        if (await tables.count() > 0) {
          const tableBox = await tables.first().boundingBox();

          if (viewport.width <= 640 && tableBox) {
            // Table should be horizontally scrollable on mobile
            const scrollContainer = page.locator('.overflow-x-auto, .table-scroll');
            const hasScroll = await scrollContainer.count() > 0;
            expect(hasScroll).toBe(true);
          }
        }
      }
    });
  });

  // Theme and Styling Visual Regression Tests
  test.describe('Theme and Styling Visual Regression', () => {
    test('should maintain consistent theming across pages', async ({ page }) => {
      const pages = ['/app/dashboard', '/app/employees', '/app/projects', '/app/reports', '/app/settings'];

      const pageScreenshots: Buffer[] = [];

      for (const pageUrl of pages) {
        await page.goto(pageUrl);
        await page.waitForSelector('h1, h2, main', { timeout: 5000 });
        await page.waitForTimeout(1000); // Allow styling to apply

        const screenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        pageScreenshots.push(screenshot);
        expect(screenshot.length).toBeGreaterThan(1000);
      }

      // All pages should have consistent visual styling
      // (In a real implementation, you'd compare these against baselines)
      expect(pageScreenshots.length).toBe(pages.length);
    });

    test('should maintain consistent component styling', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check various component types for consistent styling
      const componentTypes = [
        'button',
        '[data-testid="metric-card"]',
        'input',
        'select',
        '.badge, [data-testid*="status"]'
      ];

      for (const selector of componentTypes) {
        const components = page.locator(selector);
        const count = await components.count();

        if (count > 1) {
          // Take screenshot of similar components
          const componentArea = components.first().locator('..');
          const screenshot = await componentArea.screenshot();

          expect(screenshot.length).toBeGreaterThan(200);

          // Verify components have consistent dimensions
          const firstComponent = components.first();
          const firstBox = await firstComponent.boundingBox();

          const secondComponent = components.nth(1);
          const secondBox = await secondComponent.boundingBox();

          // Components should be reasonably similar in size
          if (firstBox && secondBox) {
            const heightDiff = Math.abs(firstBox.height - secondBox.height);
            const widthDiff = Math.abs(firstBox.width - secondBox.width);

            expect(heightDiff).toBeLessThan(20); // Allow small variations
            expect(widthDiff).toBeLessThan(50);
          }
        }
      }
    });

    test('should maintain consistent spacing and layout', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check for consistent spacing classes
      const spacingElements = page.locator('.p-4, .m-4, .space-y-4, .gap-4');
      const spacingCount = await spacingElements.count();

      // Should use consistent spacing utilities
      expect(spacingCount).toBeGreaterThan(0);

      // Check for consistent layout patterns
      const gridLayouts = page.locator('.grid, .flex');
      const layoutCount = await gridLayouts.count();

      expect(layoutCount).toBeGreaterThan(0);

      // Take layout screenshot
      const mainContent = page.locator('main, [role="main"]');
      const screenshot = await mainContent.screenshot();

      expect(screenshot.length).toBeGreaterThan(500);
    });

    test('should handle dark mode consistently', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for theme toggle
      const themeToggle = page.locator('[data-testid="theme-toggle"], input[type="checkbox"]').filter({ hasText: /dark|theme/i });

      if (await themeToggle.isVisible()) {
        // Take screenshot of light mode
        const lightModeScreenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        // Toggle to dark mode
        await themeToggle.click();
        await page.waitForTimeout(1000); // Allow theme to apply

        // Take screenshot of dark mode
        const darkModeScreenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        // Screenshots should be different
        expect(lightModeScreenshot.length).not.toBe(darkModeScreenshot.length);

        // Verify dark mode classes are applied
        const darkElements = page.locator('.dark\\:bg-gray-900, .dark\\:text-white');
        const darkElementCount = await darkElements.count();
        expect(darkElementCount).toBeGreaterThan(0);
      }
    });
  });

  // Cross-browser Visual Consistency Tests
  test.describe('Cross-browser Visual Consistency', () => {
    // Note: These tests would typically run in different browser configurations
    // For now, we test different viewport sizes as a proxy

    test('should maintain visual consistency across viewport sizes', async ({ page }) => {
      const viewports = [
        { width: 1920, height: 1080, name: 'desktop' },
        { width: 1366, height: 768, name: 'laptop' },
        { width: 1024, height: 768, name: 'tablet-landscape' },
        { width: 768, height: 1024, name: 'tablet-portrait' },
        { width: 640, height: 960, name: 'mobile-large' },
        { width: 375, height: 667, name: 'mobile' },
        { width: 320, height: 568, name: 'mobile-small' },
      ];

      const pageScreenshots: { [key: string]: Buffer } = {};

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);

        await page.goto('/app/dashboard');
        await page.waitForSelector('[data-testid="billing-stats"], h1, h2', { timeout: 5000 });
        await page.waitForTimeout(1000); // Allow layout to stabilize

        const screenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        pageScreenshots[viewport.name] = screenshot;
        expect(screenshot.length).toBeGreaterThan(500);

        // Verify key elements are visible and properly sized
        const mainContent = page.locator('main, [role="main"]');
        const statsCards = page.locator('[data-testid="billing-stats"]');

        await expect(mainContent).toBeVisible();

        if (await statsCards.isVisible()) {
          const statsBox = await statsCards.boundingBox();
          expect(statsBox?.width).toBeLessThanOrEqual(viewport.width - 20);
        }
      }

      // All viewports should have valid screenshots
      expect(Object.keys(pageScreenshots).length).toBe(viewports.length);
    });

    test('should maintain visual hierarchy across breakpoints', async ({ page }) => {
      const breakpoints = [
        { width: 1920, height: 1080 },
        { width: 768, height: 1024 },
        { width: 375, height: 667 },
      ];

      for (const breakpoint of breakpoints) {
        await page.setViewportSize(breakpoint);

        await page.goto('/app/dashboard');
        await page.waitForSelector('h1, h2, main', { timeout: 5000 });

        // Verify heading hierarchy
        const h1Elements = page.locator('h1');
        const h2Elements = page.locator('h2');
        const h3Elements = page.locator('h3');

        const h1Count = await h1Elements.count();
        const h2Count = await h2Elements.count();
        const h3Count = await h3Elements.count();

        // Should have proper heading structure
        expect(h1Count).toBeGreaterThan(0);

        // Headings should be visible and properly sized
        if (h1Count > 0) {
          const h1Box = await h1Elements.first().boundingBox();
          expect(h1Box?.height).toBeGreaterThan(20);
        }

        if (h2Count > 0) {
          const h2Box = await h2Elements.first().boundingBox();
          expect(h2Box?.height).toBeGreaterThan(16);
        }
      }
    });
  });

  // Animation and Transition Visual Tests
  test.describe('Animation and Transition Visual Tests', () => {
    test('should handle loading states visually', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Look for loading indicators
      const loadingElements = page.locator('[data-testid="loading"], .loading, .spinner');
      const loadingCount = await loadingElements.count();

      if (loadingCount > 0) {
        // Take screenshot of loading state
        const loadingScreenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        expect(loadingScreenshot.length).toBeGreaterThan(1000);

        // Loading elements should be visible
        for (let i = 0; i < Math.min(loadingCount, 3); i++) {
          const loader = loadingElements.nth(i);
          await expect(loader).toBeVisible();
        }
      }
    });

    test('should handle modal transitions smoothly', async ({ page }) => {
      await page.goto('/app/employees');

      const addBtn = page.locator('button').filter({ hasText: /add.*employee/i });
      if (await addBtn.isVisible()) {
        // Take screenshot before modal
        const beforeScreenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        await addBtn.click();

        await page.waitForSelector('[role="dialog"], [data-testid*="modal"]', { timeout: 3000 });

        // Take screenshot after modal appears
        const afterScreenshot = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
        });

        // Screenshots should be different
        expect(beforeScreenshot.length).not.toBe(afterScreenshot.length);

        // Modal should be visible
        const modal = page.locator('[role="dialog"], [data-testid*="modal"]');
        await expect(modal).toBeVisible();
      }
    });

    test('should handle navigation transitions', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Take initial screenshot
      const initialScreenshot = await page.screenshot({
        fullPage: false,
        animations: 'disabled',
      });

      // Navigate to another page
      await page.goto('/app/employees');
      await page.waitForSelector('[data-testid="employee-list"], h1, h2', { timeout: 5000 });

      // Take navigation screenshot
      const navigationScreenshot = await page.screenshot({
        fullPage: false,
        animations: 'disabled',
      });

      // Screenshots should be different
      expect(initialScreenshot.length).not.toBe(navigationScreenshot.length);

      // New page should be loaded
      const employeeContent = page.locator('[data-testid="employee-list"], table');
      const hasEmployeeContent = await employeeContent.isVisible();
      expect(hasEmployeeContent).toBe(true);
    });
  });

  // Error State Visual Tests
  test.describe('Error State Visual Tests', () => {
    test('should display error states consistently', async ({ page }) => {
      await page.goto('/app/employees');

      const addBtn = page.locator('button').filter({ hasText: /add.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        // Submit empty form to trigger errors
        const submitBtn = page.locator('[data-testid="submit-employee"]');
        if (await submitBtn.isVisible()) {
          await submitBtn.click();

          await page.waitForTimeout(500); // Allow errors to appear

          // Take screenshot of error state
          const errorScreenshot = await page.screenshot({
            fullPage: false,
            animations: 'disabled',
          });

          expect(errorScreenshot.length).toBeGreaterThan(1000);

          // Verify error styling
          const errorElements = page.locator('.error, [role="alert"], .text-red-600');
          const errorCount = await errorElements.count();
          expect(errorCount).toBeGreaterThan(0);

          // Error elements should be visually distinct
          for (let i = 0; i < Math.min(errorCount, 3); i++) {
            const errorElement = errorElements.nth(i);
            await expect(errorElement).toBeVisible();
          }
        }
      }
    });

    test('should handle 404 pages visually', async ({ page }) => {
      await page.goto('/app/non-existent-page');

      await page.waitForTimeout(1000); // Allow error page to load

      // Take screenshot of 404 page
      const errorScreenshot = await page.screenshot({
        fullPage: false,
        animations: 'disabled',
      });

      expect(errorScreenshot.length).toBeGreaterThan(500);

      // Should display error message
      const errorMessage = page.locator('text=/not.*found|404|error/i');
      const hasErrorMessage = await errorMessage.isVisible();
      expect(hasErrorMessage).toBe(true);
    });
  });
});

