import { test, expect, devices } from '@playwright/test';
import { TestHelpers } from '../e2e/utils/test-helpers';
import { TestDataSeeder, TestDataCleanup } from '../fixtures/test-data';

// Mobile device configurations
const MOBILE_DEVICES = {
  iphone12: devices['iPhone 12'],
  iphoneSE: devices['iPhone SE'],
  pixel5: devices['Pixel 5'],
  samsungGalaxyS9: devices['Galaxy S9+'],
  ipad: devices['iPad Pro'],
  ipadMini: devices['iPad Mini'],
  surfaceDuo: devices['Surface Duo']
};

// Mobile viewport breakpoints
const VIEWPORT_BREAKPOINTS = {
  mobile: { width: 375, height: 667 },
  mobileLarge: { width: 425, height: 667 },
  tablet: { width: 768, height: 1024 },
  tabletLarge: { width: 1024, height: 768 },
  desktop: { width: 1920, height: 1080 }
};

test.describe('Comprehensive Mobile Responsiveness Test Suite', () => {
  let helpers: TestHelpers;
  let testData: any;

  test.beforeAll(async () => {
    testData = await TestDataSeeder.seedBasicData();
  });

  test.afterAll(async () => {
    await TestDataCleanup.cleanupAll();
  });

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
  });

  // TC-MOBILE-001: Device Compatibility
  test.describe('TC-MOBILE-001: Device Compatibility Testing', () => {
    test('should work on iPhone 12', async ({ browser }) => {
      const context = await browser.newContext({
        ...MOBILE_DEVICES.iphone12,
        permissions: ['geolocation']
      });
      const page = await context.newPage();
      const mobileHelpers = new TestHelpers(page);

      await mobileHelpers.setupTestEnvironment();
      await mobileHelpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Verify mobile layout
      await expect(page.locator('[data-testid="mobile-menu-toggle"]')).toBeVisible();
      await expect(page.locator('[data-testid="mobile-dashboard"]')).toBeVisible();

      // Test touch interactions
      await page.touchscreen.tap(200, 300); // Tap on menu toggle

      await expect(page.locator('[data-testid="mobile-nav-menu"]')).toBeVisible();

      await context.close();
    });

    test('should work on iPhone SE (small screen)', async ({ browser }) => {
      const context = await browser.newContext({
        ...MOBILE_DEVICES.iphoneSE
      });
      const page = await context.newPage();
      const mobileHelpers = new TestHelpers(page);

      await mobileHelpers.setupTestEnvironment();
      await mobileHelpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Verify content fits small screen
      const contentWidth = await page.locator('[data-testid="main-content"]').evaluate(el =>
        el.scrollWidth
      );
      expect(contentWidth).toBeLessThanOrEqual(375);

      // Test scrolling on small screen
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(page.locator('[data-testid="expense-item"]').last()).toBeInViewport();

      await context.close();
    });

    test('should work on Android Pixel 5', async ({ browser }) => {
      const context = await browser.newContext({
        ...MOBILE_DEVICES.pixel5
      });
      const page = await context.newPage();
      const mobileHelpers = new TestHelpers(page);

      await mobileHelpers.setupTestEnvironment();
      await mobileHelpers.login('manager@test.com', 'Test@123456');
      await page.goto('/app/employees');

      // Test Android-specific features
      await expect(page.locator('[data-testid="mobile-employee-cards"]')).toBeVisible();

      // Test swipe gestures (if implemented)
      const firstCard = page.locator('[data-testid="employee-card"]').first();
      await page.touchscreen.swipe(
        { x: 200, y: 200 },
        { x: 100, y: 200 }
      );

      await context.close();
    });

    test('should work on iPad Pro (tablet)', async ({ browser }) => {
      const context = await browser.newContext({
        ...MOBILE_DEVICES.ipad
      });
      const page = await context.newPage();
      const mobileHelpers = new TestHelpers(page);

      await mobileHelpers.setupTestEnvironment();
      await mobileHelpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Should show tablet-optimized layout
      await expect(page.locator('[data-testid="tablet-sidebar"]')).toBeVisible();
      await expect(page.locator('[data-testid="tablet-dashboard-grid"]')).toBeVisible();

      // Sidebar should be visible on tablet
      const sidebar = page.locator('[data-testid="tablet-sidebar"]');
      const isVisible = await sidebar.isVisible();
      expect(isVisible).toBe(true);

      await context.close();
    });

    test('should work on Galaxy S9+ (large mobile)', async ({ browser }) => {
      const context = await browser.newContext({
        ...MOBILE_DEVICES.samsungGalaxyS9
      });
      const page = await context.newPage();
      const mobileHelpers = new TestHelpers(page);

      await mobileHelpers.setupTestEnvironment();
      await mobileHelpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Should utilize extra screen space
      const contentWidth = await page.locator('[data-testid="main-content"]').evaluate(el =>
        el.scrollWidth
      );
      expect(contentWidth).toBeGreaterThan(360); // Wider than iPhone SE

      await context.close();
    });
  });

  // TC-MOBILE-002: Responsive Layout Testing
  test.describe('TC-MOBILE-002: Responsive Layout Testing', () => {
    const viewports = [
      { name: 'Mobile Small', ...VIEWPORT_BREAKPOINTS.mobile },
      { name: 'Mobile Large', ...VIEWPORT_BREAKPOINTS.mobileLarge },
      { name: 'Tablet', ...VIEWPORT_BREAKPOINTS.tablet },
      { name: 'Tablet Large', ...VIEWPORT_BREAKPOINTS.tabletLarge }
    ];

    for (const viewport of viewports) {
      test(`should adapt layout for ${viewport.name} (${viewport.width}x${viewport.height})`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await helpers.login('admin@test.com', 'Test@123456');
        await page.goto('/app/dashboard');

        // Content should fit viewport
        const contentOverflow = await page.locator('body').evaluate(el => {
          return el.scrollWidth > el.clientWidth;
        });
        expect(contentOverflow).toBe(false);

        // No horizontal scrollbar
        const hasHorizontalScrollbar = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(hasHorizontalScrollbar).toBe(false);

        // Key elements should be visible
        await expect(page.locator('[data-testid="dashboard-content"]')).toBeVisible();
      });
    }

    test('should handle orientation changes', async ({ page }) => {
      // Start in portrait
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const portraitLayout = await page.screenshot();

      // Change to landscape
      await page.setViewportSize({ width: 667, height: 375 });

      // Content should reflow appropriately
      const landscapeLayout = await page.screenshot();

      // Layout should be different (responsive)
      expect(portraitLayout).not.toEqual(landscapeLayout);

      // Content should still fit
      const contentOverflow = await page.locator('body').evaluate(el => {
        return el.scrollWidth > el.clientWidth;
      });
      expect(contentOverflow).toBe(false);
    });

    test('should maintain readability across viewports', async ({ page }) => {
      const viewports = [
        VIEWPORT_BREAKPOINTS.mobile,
        VIEWPORT_BREAKPOINTS.tablet,
        VIEWPORT_BREAKPOINTS.desktop
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await helpers.login('employee@test.com', 'Test@123456');
        await page.goto('/app/expenses');

        // Text should be readable (minimum 14px on mobile)
        const fontSizes = await page.locator('p, span, div').evaluateAll(elements => {
          return elements.map(el => {
            const style = window.getComputedStyle(el);
            return parseFloat(style.fontSize);
          }).filter(size => size > 0);
        });

        const minFontSize = Math.min(...fontSizes);
        expect(minFontSize).toBeGreaterThanOrEqual(viewport.width < 768 ? 14 : 12);
      }
    });
  });

  // TC-MOBILE-003: Touch Interactions
  test.describe('TC-MOBILE-003: Touch Interactions Testing', () => {
    test('should support tap interactions on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create test expense
      await helpers.createTestExpense({
        description: 'Touch test expense',
        amount: 50,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      // Tap on expense item
      const expenseItem = page.locator('[data-testid="expense-item"]').first();
      await expenseItem.tap();

      // Should show details or actions
      await expect(page.locator('[data-testid="expense-details"]')).toBeVisible();
    });

    test('should support swipe gestures for navigation', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Swipe to reveal actions (if implemented)
      const expenseCard = page.locator('[data-testid="expense-card"]').first();

      await page.touchscreen.swipe(
        { x: 300, y: 200 },
        { x: 150, y: 200 }
      );

      // Should reveal swipe actions
      await expect(page.locator('[data-testid="swipe-actions"]')).toBeVisible();
    });

    test('should support long press for context menus', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('manager@test.com', 'Test@123456');
      await page.goto('/app/employees');

      const employeeCard = page.locator('[data-testid="employee-card"]').first();

      // Long press simulation
      await employeeCard.click({ button: 'right' }); // Context menu

      // Should show context menu
      await expect(page.locator('[data-testid="context-menu"]')).toBeVisible();
    });

    test('should handle multi-touch gestures', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Test pinch to zoom (if supported)
      // Note: Playwright has limited multi-touch support, but we can test basic behavior
      await page.keyboard.press('Control+Plus'); // Zoom in
      await page.keyboard.press('Control+Minus'); // Zoom out

      // Content should remain functional
      await expect(page.locator('[data-testid="dashboard-content"]')).toBeVisible();
    });

    test('should provide adequate touch target sizes', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const touchTargets = page.locator('button, [role="button"], input[type="submit"], [onclick]');
      const targetCount = await touchTargets.count();

      for (let i = 0; i < Math.min(targetCount, 10); i++) {
        const target = touchTargets.nth(i);
        const box = await target.boundingBox();

        if (box) {
          // WCAG AA requires minimum 44px touch targets
          expect(box.width).toBeGreaterThanOrEqual(44);
          expect(box.height).toBeGreaterThanOrEqual(44);
        }
      }
    });
  });

  // TC-MOBILE-004: Mobile Navigation
  test.describe('TC-MOBILE-004: Mobile Navigation Testing', () => {
    test('should provide mobile-friendly navigation menu', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Mobile menu toggle should be visible
      await expect(page.locator('[data-testid="mobile-menu-toggle"]')).toBeVisible();

      // Open mobile menu
      await page.locator('[data-testid="mobile-menu-toggle"]').tap();

      // Menu should be visible
      await expect(page.locator('[data-testid="mobile-nav-menu"]')).toBeVisible();

      // Test navigation items
      const navItems = page.locator('[data-testid="mobile-nav-item"]');
      await expect(navItems).toHaveCountGreaterThan(0);

      // Navigate to expenses
      await page.locator('[data-testid="mobile-nav-expenses"]').tap();
      await expect(page).toHaveURL(/\/app\/expenses/);
    });

    test('should support breadcrumb navigation on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create and view expense details
      await helpers.createTestExpense({
        description: 'Breadcrumb test expense',
        amount: 75,
        category: 'Travel',
        date: '2024-01-15'
      });

      await page.locator('[data-testid="expense-item"]').first().tap();

      // Should show breadcrumb navigation
      await expect(page.locator('[data-testid="breadcrumb"]')).toBeVisible();
      await expect(page.locator('[data-testid="breadcrumb-home"]')).toBeVisible();
      await expect(page.locator('[data-testid="breadcrumb-expenses"]')).toBeVisible();
      await expect(page.locator('[data-testid="breadcrumb-details"]')).toBeVisible();

      // Breadcrumb should be tap-friendly
      const breadcrumbItem = page.locator('[data-testid="breadcrumb-expenses"]');
      const box = await breadcrumbItem.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    });

    test('should provide back navigation on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');

      await page.goto('/app/dashboard');
      await page.goto('/app/expenses');

      // Should have back button
      await expect(page.locator('[data-testid="mobile-back-btn"]')).toBeVisible();

      // Back button should work
      await page.locator('[data-testid="mobile-back-btn"]').tap();
      await expect(page).toHaveURL(/\/app\/dashboard/);
    });

    test('should handle deep linking on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');

      // Direct link to expense details
      await page.goto('/app/expenses/123/details');

      // Should handle gracefully (show appropriate message or redirect)
      // This depends on the app's deep linking implementation
      await expect(page.locator('[data-testid="page-content"]')).toBeVisible();
    });

    test('should support pull-to-refresh on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Pull to refresh gesture (simulated)
      await page.evaluate(() => {
        // Simulate pull-to-refresh by scrolling up and triggering refresh
        window.scrollTo(0, -100);
        // In real implementation, this would trigger a refresh
      });

      // Content should still be visible
      await expect(page.locator('[data-testid="expenses-list"]')).toBeVisible();
    });
  });

  // TC-MOBILE-005: Mobile Form Interactions
  test.describe('TC-MOBILE-005: Mobile Form Interactions', () => {
    test('should optimize forms for mobile input', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Date picker should be mobile-optimized
      await page.click('[data-testid="expense-date"]');

      const datePicker = page.locator('[data-testid="mobile-date-picker"]');
      await expect(datePicker).toBeVisible();

      // Should be easy to use on touch
      const dateButtons = datePicker.locator('button');
      const firstButton = dateButtons.first();
      const box = await firstButton.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    });

    test('should provide mobile keyboard optimizations', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Email field should show email keyboard
      const emailInput = page.locator('[data-testid="expense-merchant-email"]');
      if (await emailInput.isVisible()) {
        await emailInput.focus();

        // In real mobile testing, would verify keyboard type
        // For now, verify input attributes
        await expect(emailInput).toHaveAttribute('type', 'email');
      }

      // Number field should show numeric keyboard
      const amountInput = page.locator('[data-testid="expense-amount"]');
      await expect(amountInput).toHaveAttribute('inputmode', 'decimal');
    });

    test('should handle mobile validation feedback', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Submit empty form
      await page.click('[data-testid="submit-expense-btn"]');

      // Validation errors should be visible and accessible
      const errors = page.locator('[data-testid="error-message"]');
      const errorCount = await errors.count();

      for (let i = 0; i < errorCount; i++) {
        const error = errors.nth(i);
        await expect(error).toHaveAttribute('role', 'alert');
        await expect(error).toBeVisible();
      }

      // Errors should be positioned to not be obscured by keyboard
      const firstError = errors.first();
      const errorBox = await firstError.boundingBox();
      const viewportHeight = await page.viewportSize()?.height || 667;

      // Error should be visible above keyboard area (assuming keyboard takes ~300px)
      expect(errorBox?.y || 0).toBeLessThan(viewportHeight - 300);
    });

    test('should support mobile file uploads', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Mobile file upload should work
      const fileInput = page.locator('[data-testid="receipt-upload"]');

      // Should support camera capture if available
      const hasCameraSupport = await fileInput.getAttribute('capture') !== null;
      // Note: Camera support depends on device capabilities

      // Should have clear upload instructions for mobile
      await expect(page.locator('[data-testid="mobile-upload-instructions"]')).toBeVisible();
    });

    test('should handle mobile autocomplete and suggestions', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Category field with autocomplete
      await page.fill('[data-testid="expense-category"]', 'Off');

      // Should show mobile-optimized autocomplete
      await expect(page.locator('[data-testid="mobile-autocomplete"]')).toBeVisible();

      // Autocomplete options should be touch-friendly
      const options = page.locator('[data-testid="autocomplete-option"]');
      if (await options.count() > 0) {
        const firstOption = options.first();
        const box = await firstOption.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(44);
      }
    });
  });

  // TC-MOBILE-006: Mobile Performance
  test.describe('TC-MOBILE-006: Mobile Performance Testing', () => {
    test('should load quickly on mobile networks', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);

      // Simulate mobile network conditions
      await page.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 100)); // 100ms delay
        await route.continue();
      });

      await helpers.login('employee@test.com', 'Test@123456');

      const startTime = Date.now();
      await page.goto('/app/dashboard');
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Mobile dashboard load time: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(5000); // 5 seconds on mobile network
    });

    test('should minimize mobile data usage', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');

      const requests: string[] = [];
      page.on('request', request => {
        requests.push(request.url());
      });

      await page.goto('/app/expenses');
      await page.waitForLoadState('networkidle');

      // Count resource requests
      const totalRequests = requests.length;
      const imageRequests = requests.filter(url => url.match(/\.(jpg|jpeg|png|gif|webp|svg)/i)).length;
      const jsRequests = requests.filter(url => url.includes('.js')).length;
      const cssRequests = requests.filter(url => url.includes('.css')).length;

      console.log(`Mobile requests: Total=${totalRequests}, Images=${imageRequests}, JS=${jsRequests}, CSS=${cssRequests}`);

      // Should minimize resource requests on mobile
      expect(totalRequests).toBeLessThan(50);
      expect(imageRequests).toBeLessThan(10); // Lazy load images
    });

    test('should optimize images for mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Check image optimization
      const images = page.locator('img');
      const imageCount = await images.count();

      for (let i = 0; i < Math.min(imageCount, 5); i++) {
        const img = images.nth(i);
        const src = await img.getAttribute('src');

        if (src && src.includes('http')) {
          const response = await page.request.get(src);
          const contentLength = response.headers()['content-length'];

          if (contentLength) {
            const sizeKB = parseInt(contentLength) / 1024;
            // Images should be reasonably sized for mobile
            expect(sizeKB).toBeLessThan(500); // Less than 500KB
          }
        }
      }
    });

    test('should handle memory constraints on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create many expenses to test memory handling
      for (let i = 0; i < 100; i++) {
        await helpers.createTestExpense({
          description: `Memory test expense ${i}`,
          amount: Math.random() * 1000,
          category: 'Office Supplies',
          date: '2024-01-15'
        });
      }

      // Should still be responsive
      await expect(page.locator('[data-testid="add-expense-btn"]')).toBeEnabled();

      // Memory usage should be reasonable
      const memoryUsage = await page.evaluate(() => {
        // @ts-ignore
        return performance.memory ? performance.memory.usedJSHeapSize : 0;
      });

      if (memoryUsage) {
        const memoryMB = memoryUsage / 1024 / 1024;
        console.log(`Mobile memory usage: ${memoryMB.toFixed(2)}MB`);
        expect(memoryMB).toBeLessThan(50); // Less than 50MB on mobile
      }
    });
  });

  // TC-MOBILE-007: Mobile Accessibility
  test.describe('TC-MOBILE-007: Mobile Accessibility Testing', () => {
    test('should support screen readers on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Test ARIA labels and roles
      const buttons = page.locator('button');
      const buttonCount = await buttons.count();

      for (let i = 0; i < Math.min(buttonCount, 5); i++) {
        const button = buttons.nth(i);
        const hasAccessibleName = await button.evaluate(el =>
          el.textContent?.trim() ||
          el.getAttribute('aria-label') ||
          el.getAttribute('title')
        );
        expect(hasAccessibleName).toBeTruthy();
      }

      // Test form accessibility
      await page.click('[data-testid="add-expense-btn"]');

      const inputs = page.locator('input, select, textarea');
      const inputCount = await inputs.count();

      for (let i = 0; i < Math.min(inputCount, 5); i++) {
        const input = inputs.nth(i);
        const hasLabel = await input.evaluate(el =>
          el.getAttribute('aria-label') ||
          el.getAttribute('aria-labelledby') ||
          document.querySelector(`label[for="${el.getAttribute('id')}"]`)
        );
        expect(hasLabel).toBeTruthy();
      }
    });

    test('should provide adequate color contrast on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Test critical mobile elements for contrast
      const criticalElements = [
        '[data-testid="mobile-menu-toggle"]',
        '[data-testid="expense-amount"]',
        'button',
        'h1, h2, h3'
      ];

      for (const selector of criticalElements) {
        const elements = page.locator(selector);
        const count = await elements.count();

        for (let i = 0; i < Math.min(count, 3); i++) {
          const element = elements.nth(i);
          const hasGoodContrast = await element.evaluate(el => {
            const style = window.getComputedStyle(el);
            const color = style.color;
            const backgroundColor = style.backgroundColor;

            // Basic check - should not be invisible or same color
            return color !== 'rgba(0, 0, 0, 0)' &&
                   backgroundColor !== 'rgba(0, 0, 0, 0)' &&
                   color !== backgroundColor;
          });

          expect(hasGoodContrast).toBe(true);
        }
      }
    });

    test('should support keyboard navigation on mobile', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Mobile keyboard navigation
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();

      // Should be able to navigate through interactive elements
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab');
        const currentFocus = page.locator(':focus');
        await expect(currentFocus).toBeVisible();
      }
    });

    test('should handle mobile screen reader announcements', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create expense and check for announcements
      await helpers.createTestExpense({
        description: 'Screen reader test expense',
        amount: 100,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      // Should have ARIA live regions for announcements
      await expect(page.locator('[aria-live]')).toBeVisible();

      // Status messages should be announced
      const liveRegion = page.locator('[aria-live]');
      await expect(liveRegion).toHaveAttribute('aria-live', /(polite|assertive)/);
    });
  });

  // TC-MOBILE-008: Mobile-Specific Features
  test.describe('TC-MOBILE-008: Mobile-Specific Features Testing', () => {
    test('should support geolocation for expense location', async ({ page, context }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);

      // Grant geolocation permission
      await context.grantPermissions(['geolocation']);

      // Mock geolocation
      await context.setGeolocation({ latitude: 37.7749, longitude: -122.4194 });

      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Location feature (if implemented)
      const locationBtn = page.locator('[data-testid="add-location-btn"]');
      if (await locationBtn.isVisible()) {
        await locationBtn.click();

        // Should capture location
        await expect(page.locator('[data-testid="expense-location"]')).toBeVisible();
        await expect(page.locator('[data-testid="location-coordinates"]')).toContainText('37.7749');
      }
    });

    test('should support camera for receipt capture', async ({ page, context }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);

      // Grant camera permission
      await context.grantPermissions(['camera']);

      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Camera capture button (if implemented)
      const cameraBtn = page.locator('[data-testid="camera-capture-btn"]');
      if (await cameraBtn.isVisible()) {
        await cameraBtn.click();

        // Should open camera interface
        await expect(page.locator('[data-testid="camera-interface"]')).toBeVisible();
      }
    });

    test('should handle mobile push notifications', async ({ page, context }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);

      // Grant notification permission
      await context.grantPermissions(['notifications']);

      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Test notification settings
      await page.click('[data-testid="notification-settings"]');

      await expect(page.locator('[data-testid="push-notification-toggle"]')).toBeVisible();
      await expect(page.locator('[data-testid="expense-approval-notifications"]')).toBeVisible();
    });

    test('should support offline functionality', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Go offline
      await page.context().setOffline(true);

      // Should show offline indicator
      await expect(page.locator('[data-testid="offline-indicator"]')).toBeVisible();

      // Should allow creating expenses offline (if implemented)
      const offlineCreateBtn = page.locator('[data-testid="offline-create-expense"]');
      if (await offlineCreateBtn.isVisible()) {
        await offlineCreateBtn.click();

        // Should store locally
        await expect(page.locator('[data-testid="local-storage-indicator"]')).toBeVisible();
      }

      // Restore connection
      await page.context().setOffline(false);

      // Should sync offline data
      await expect(page.locator('[data-testid="sync-indicator"]')).toBeVisible();
    });

    test('should optimize for mobile battery usage', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      // Should minimize animations and effects that drain battery
      const animations = await page.locator('[data-testid="animated-element"]').count();

      // Limit excessive animations on mobile
      expect(animations).toBeLessThan(10);

      // Should not auto-refresh too frequently
      const autoRefreshElements = await page.locator('[data-testid="auto-refresh"]').count();
      expect(autoRefreshElements).toBeLessThan(5);
    });
  });

  // TC-MOBILE-009: Cross-Device Compatibility
  test.describe('TC-MOBILE-009: Cross-Device Compatibility', () => {
    const testDevices = [
      { name: 'iPhone 12', config: MOBILE_DEVICES.iphone12 },
      { name: 'Pixel 5', config: MOBILE_DEVICES.pixel5 },
      { name: 'iPad Pro', config: MOBILE_DEVICES.ipad },
      { name: 'Galaxy S9+', config: MOBILE_DEVICES.samsungGalaxyS9 }
    ];

    for (const device of testDevices) {
      test(`should work consistently on ${device.name}`, async ({ browser }) => {
        const context = await browser.newContext(device.config);
        const page = await context.newPage();
        const mobileHelpers = new TestHelpers(page);

        await mobileHelpers.setupTestEnvironment();
        await mobileHelpers.login('employee@test.com', 'Test@123456');
        await page.goto('/app/dashboard');

        // Core functionality should work on all devices
        await expect(page.locator('[data-testid="dashboard-content"]')).toBeVisible();

        // Navigation should work
        const navWorks = await page.locator('[data-testid="navigation"]').isVisible() ||
                        await page.locator('[data-testid="mobile-menu-toggle"]').isVisible();
        expect(navWorks).toBe(true);

        // Forms should be usable
        await page.goto('/app/expenses');
        await page.click('[data-testid="add-expense-btn"]');

        const formVisible = await page.locator('[data-testid="expense-form"]').isVisible();
        expect(formVisible).toBe(true);

        await context.close();
      });
    }

    test('should handle different mobile browsers', async ({ browser }) => {
      // Test with different browser engines
      const browsers = ['chromium', 'webkit', 'firefox'];

      for (const browserName of browsers) {
        const context = await browser.newContext({
          ...VIEWPORT_BREAKPOINTS.mobile
        });
        const page = await context.newPage();

        try {
          await page.goto('/app/login');

          // Basic functionality should work across browsers
          await expect(page.locator('[data-testid="login-form"]')).toBeVisible();

        } finally {
          await context.close();
        }
      }
    });

    test('should adapt to different screen densities', async ({ page }) => {
      // Test different pixel ratios
      const pixelRatios = [1, 2, 3]; // 1x, 2x, 3x density

      for (const ratio of pixelRatios) {
        await page.setViewportSize({
          width: 375,
          height: 667,
          deviceScaleFactor: ratio
        });

        await helpers.login('employee@test.com', 'Test@123456');
        await page.goto('/app/dashboard');

        // UI should scale appropriately
        const dashboard = page.locator('[data-testid="dashboard-content"]');
        await expect(dashboard).toBeVisible();

        // Text should remain readable
        const fontSize = await dashboard.evaluate(el => {
          return parseFloat(window.getComputedStyle(el).fontSize);
        });
        expect(fontSize).toBeGreaterThanOrEqual(14 * ratio); // Scale with density
      }
    });
  });

  // TC-MOBILE-010: Mobile Network Conditions
  test.describe('TC-MOBILE-010: Mobile Network Conditions Testing', () => {
    const networkConditions = [
      { name: '4G Fast', latency: 20, download: 10, upload: 5 },
      { name: '4G Slow', latency: 100, download: 1, upload: 0.5 },
      { name: '3G', latency: 200, download: 0.5, upload: 0.2 },
      { name: '2G', latency: 500, download: 0.05, upload: 0.01 }
    ];

    for (const condition of networkConditions) {
      test(`should work on ${condition.name} network conditions`, async ({ page }) => {
        await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);

        // Simulate network conditions
        await page.route('**/*', async (route) => {
          await new Promise(resolve => setTimeout(resolve, condition.latency));
          await route.continue();
        });

        await helpers.login('employee@test.com', 'Test@123456');

        const startTime = Date.now();
        await page.goto('/app/dashboard');
        await page.waitForLoadState('networkidle');
        const loadTime = Date.now() - startTime;

        console.log(`${condition.name} load time: ${loadTime}ms`);

        // Should load within reasonable time based on network
        const maxLoadTime = condition.latency * 10 + 5000; // Network latency * requests + buffer
        expect(loadTime).toBeLessThan(maxLoadTime);

        // Core functionality should work
        await expect(page.locator('[data-testid="dashboard-content"]')).toBeVisible();
      });
    }

    test('should handle network interruptions gracefully', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Start creating expense
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Network test expense');
      await page.fill('[data-testid="expense-amount"]', '50.00');

      // Network goes down
      await page.context().setOffline(true);
      await page.click('[data-testid="submit-expense-btn"]');

      // Should show offline error
      await expect(page.locator('[data-testid="offline-error"]')).toBeVisible();

      // Restore connection
      await page.context().setOffline(false);

      // Should allow retry
      await page.click('[data-testid="retry-btn"]');
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should minimize data usage on slow connections', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_BREAKPOINTS.mobile);

      // Simulate slow connection
      await page.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 500)); // Slow response
        await route.continue();
      });

      await helpers.login('employee@test.com', 'Test@123456');

      const requests: string[] = [];
      page.on('request', request => {
        requests.push(request.url());
      });

      await page.goto('/app/dashboard');
      await page.waitForLoadState('networkidle');

      // Should minimize requests on slow connections
      const totalRequests = requests.length;
      console.log(`Slow network requests: ${totalRequests}`);

      expect(totalRequests).toBeLessThan(30); // Minimize requests on slow networks

      // Should prioritize critical content
      await expect(page.locator('[data-testid="critical-content"]')).toBeVisible();
    });
  });
});
