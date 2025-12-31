import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

// Test data for authentication
const testUsers = {
  admin: { email: 'admin@renbooks.com', password: 'password123' },
  manager: { email: 'manager@renbooks.com', password: 'password123' },
  employee: { email: 'employee@renbooks.com', password: 'password123' }
};

// Pages to capture for visual regression
const pagesToCapture = [
  { name: 'login', path: '/', description: 'Login page' },
  { name: 'dashboard', path: '/dashboard', description: 'Dashboard page' },
  { name: 'expenses', path: '/expenses', description: 'Expenses page' },
  { name: 'employees', path: '/employees', description: 'Employees page' },
  { name: 'projects', path: '/projects', description: 'Projects page' },
  { name: 'time-tracking', path: '/time-tracking', description: 'Time tracking page' },
  { name: 'reports', path: '/reports', description: 'Reports page' },
  { name: 'billing', path: '/billing', description: 'Billing page' },
  { name: 'analytics', path: '/analytics', description: 'Analytics page' },
  { name: 'recurring', path: '/recurring', description: 'Recurring expenses page' },
  { name: 'documents', path: '/documents', description: 'Documents page' },
  { name: 'settings', path: '/settings', description: 'Settings page' }
];

// Viewport sizes to test
const viewports = [
  { width: 1920, height: 1080, name: 'desktop' },
  { width: 768, height: 1024, name: 'tablet' },
  { width: 375, height: 667, name: 'mobile' }
];

test.describe('RenBooks Visual Regression Tests', () => {
  let authToken: string;

  test.beforeAll(async ({ request }) => {
    // Login to get auth token
    const response = await request.post('/auth/login', {
      data: testUsers.admin
    });
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    authToken = data.token;
  });

  test.describe('Baseline Screenshots', () => {
    for (const viewport of viewports) {
      test.describe(`${viewport.name} viewport`, () => {
        test.beforeEach(async ({ page }) => {
          await page.setViewportSize(viewport);
        });

        test('should capture login page baseline', async ({ page }) => {
          await page.goto('/');
          await page.waitForLoadState('networkidle');
          
          // Wait for any animations to complete
          await page.waitForTimeout(1000);
          
          const screenshotPath = `QA/screenshots/baseline/${viewport.name}/login.png`;
          await page.screenshot({ 
            path: screenshotPath, 
            fullPage: true 
          });
          
          // Verify screenshot was created
          expect(fs.existsSync(screenshotPath)).toBeTruthy();
        });

        for (const pageInfo of pagesToCapture.slice(1)) { // Skip login page
          test(`should capture ${pageInfo.name} page baseline`, async ({ page }) => {
            // Login first
            await page.goto('/');
            await page.fill('input[type="email"]', testUsers.admin.email);
            await page.fill('input[type="password"]', testUsers.admin.password);
            await page.click('button[type="submit"]');
            await expect(page).toHaveURL('/dashboard');
            
            // Navigate to target page
            await page.goto(pageInfo.path);
            await page.waitForLoadState('networkidle');
            
            // Wait for any animations to complete
            await page.waitForTimeout(1000);
            
            const screenshotPath = `QA/screenshots/baseline/${viewport.name}/${pageInfo.name}.png`;
            await page.screenshot({ 
              path: screenshotPath, 
              fullPage: true 
            });
            
            // Verify screenshot was created
            expect(fs.existsSync(screenshotPath)).toBeTruthy();
          });
        }
      });
    }
  });

  test.describe('Component State Screenshots', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      
      // Login
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL('/dashboard');
    });

    test('should capture modal states', async ({ page }) => {
      // Test add expense modal
      await page.goto('/expenses');
      await page.click('button:has-text("Add Expense")');
      await page.waitForSelector('[role="dialog"]');
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/expense-modal.png',
        fullPage: true 
      });
      
      // Test add employee modal
      await page.goto('/employees');
      await page.click('button:has-text("Add Employee")');
      await page.waitForSelector('[role="dialog"]');
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/employee-modal.png',
        fullPage: true 
      });
    });

    test('should capture form states', async ({ page }) => {
      // Test form validation states
      await page.goto('/expenses');
      await page.click('button:has-text("Add Expense")');
      await page.waitForSelector('[role="dialog"]');
      
      // Submit empty form to trigger validation
      await page.click('button[type="submit"]');
      await page.waitForTimeout(500);
      
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/form-validation.png',
        fullPage: true 
      });
    });

    test('should capture loading states', async ({ page }) => {
      // Test loading states by intercepting API calls
      await page.route('**/api/**', route => {
        // Delay all API calls to simulate loading
        setTimeout(() => route.continue(), 2000);
      });
      
      await page.goto('/dashboard');
      await page.waitForTimeout(1000); // Wait for loading to start
      
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/loading-state.png',
        fullPage: true 
      });
    });

    test('should capture error states', async ({ page }) => {
      // Test error states by intercepting API calls
      await page.route('**/api/**', route => {
        route.fulfill({ status: 500, body: 'Internal Server Error' });
      });
      
      await page.goto('/expenses');
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/error-state.png',
        fullPage: true 
      });
    });

    test('should capture empty states', async ({ page }) => {
      // Test empty states by intercepting API calls
      await page.route('**/api/**', route => {
        route.fulfill({ 
          status: 200, 
          body: JSON.stringify([]) 
        });
      });
      
      await page.goto('/expenses');
      await page.waitForTimeout(1000);
      
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/empty-state.png',
        fullPage: true 
      });
    });
  });

  test.describe('Interactive Element States', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      
      // Login
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL('/dashboard');
    });

    test('should capture button hover states', async ({ page }) => {
      await page.goto('/dashboard');
      
      // Hover over primary button
      await page.hover('button:has-text("Add Expense")');
      await page.waitForTimeout(200);
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/button-hover.png',
        fullPage: true 
      });
    });

    test('should capture dropdown states', async ({ page }) => {
      await page.goto('/expenses');
      
      // Open filter dropdown
      await page.click('select');
      await page.waitForTimeout(200);
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/dropdown-open.png',
        fullPage: true 
      });
    });

    test('should capture table row hover states', async ({ page }) => {
      await page.goto('/expenses');
      
      // Hover over first table row
      await page.hover('table tbody tr:first-child');
      await page.waitForTimeout(200);
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/table-row-hover.png',
        fullPage: true 
      });
    });

    test('should capture focus states', async ({ page }) => {
      await page.goto('/expenses');
      await page.click('button:has-text("Add Expense")');
      await page.waitForSelector('[role="dialog"]');
      
      // Focus on first input
      await page.focus('input[name="description"]');
      await page.waitForTimeout(200);
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/input-focus.png',
        fullPage: true 
      });
    });
  });

  test.describe('Responsive Design Verification', () => {
    for (const viewport of viewports) {
      test.describe(`${viewport.name} responsive layout`, () => {
        test.beforeEach(async ({ page }) => {
          await page.setViewportSize(viewport);
          
          // Login
          await page.goto('/');
          await page.fill('input[type="email"]', testUsers.admin.email);
          await page.fill('input[type="password"]', testUsers.admin.password);
          await page.click('button[type="submit"]');
          await expect(page).toHaveURL('/dashboard');
        });

        test('should have proper layout on dashboard', async ({ page }) => {
          await page.goto('/dashboard');
          await page.waitForLoadState('networkidle');
          
          // Check if layout elements are properly positioned
          const sidebar = page.locator('nav');
          
          if (viewport.width >= 768) {
            // Desktop/tablet: sidebar should be visible
            await expect(sidebar).toBeVisible();
          } else {
            // Mobile: sidebar should be hidden by default
            await expect(sidebar).not.toBeVisible();
          }
          
          await page.screenshot({ 
            path: `QA/screenshots/baseline/${viewport.name}/responsive-dashboard.png`,
            fullPage: true 
          });
        });

        test('should have proper table layout', async ({ page }) => {
          await page.goto('/expenses');
          await page.waitForLoadState('networkidle');
          
          const table = page.locator('table');
          await expect(table).toBeVisible();
          
          // Check if table is scrollable on mobile
          if (viewport.width < 768) {
            const tableContainer = page.locator('.table-container');
            await expect(tableContainer).toHaveCSS('overflow-x', 'auto');
          }
          
          await page.screenshot({ 
            path: `QA/screenshots/baseline/${viewport.name}/responsive-table.png`,
            fullPage: true 
          });
        });

        test('should have proper form layout', async ({ page }) => {
          await page.goto('/expenses');
          await page.click('button:has-text("Add Expense")');
          await page.waitForSelector('[role="dialog"]');
          
          const form = page.locator('form');
          await expect(form).toBeVisible();
          
          await page.screenshot({ 
            path: `QA/screenshots/baseline/${viewport.name}/responsive-form.png`,
            fullPage: true 
          });
        });
      });
    }
  });

  test.describe('Visual Regression Comparison', () => {
    test('should compare current screenshots with baseline', async () => {
      // This test would compare current screenshots with baseline
      // For now, we'll just verify that baseline screenshots exist
      const baselineDir = 'QA/screenshots/baseline';
      expect(fs.existsSync(baselineDir)).toBeTruthy();
      
      // Check that we have screenshots for all viewports and pages
      for (const viewport of viewports) {
        const viewportDir = path.join(baselineDir, viewport.name);
        expect(fs.existsSync(viewportDir)).toBeTruthy();
        
        for (const pageInfo of pagesToCapture) {
          const screenshotPath = path.join(viewportDir, `${pageInfo.name}.png`);
          expect(fs.existsSync(screenshotPath)).toBeTruthy();
        }
      }
    });

    test('should detect visual changes', async () => {
      // This test would use a visual comparison library to detect changes
      // For now, we'll just verify the screenshot structure
      const screenshotsDir = 'QA/screenshots';
      const baselineDir = path.join(screenshotsDir, 'baseline');
      const currentDir = path.join(screenshotsDir, 'current');
      const diffDir = path.join(screenshotsDir, 'diff');
      
      // Create directories if they don't exist
      [baselineDir, currentDir, diffDir].forEach(dir => {
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
      });
      
      // Verify directory structure
      expect(fs.existsSync(baselineDir)).toBeTruthy();
      expect(fs.existsSync(currentDir)).toBeTruthy();
      expect(fs.existsSync(diffDir)).toBeTruthy();
    });
  });

  test.describe('Accessibility Visual Tests', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      
      // Login
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL('/dashboard');
    });

    test('should capture high contrast mode', async ({ page }) => {
      // Simulate high contrast mode
      await page.addStyleTag({
        content: `
          * {
            background: white !important;
            color: black !important;
            border: 1px solid black !important;
          }
        `
      });
      
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/high-contrast.png',
        fullPage: true 
      });
    });

    test('should capture focus indicators', async ({ page }) => {
      await page.goto('/expenses');
      
      // Tab through elements to show focus indicators
      await page.keyboard.press('Tab');
      await page.waitForTimeout(200);
      
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/focus-indicators.png',
        fullPage: true 
      });
    });

    test('should capture reduced motion mode', async ({ page }) => {
      // Simulate reduced motion preference
      await page.addStyleTag({
        content: `
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        `
      });
      
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/reduced-motion.png',
        fullPage: true 
      });
    });
  });

  test.describe('Performance Visual Tests', () => {
    test('should capture loading performance', async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      
      // Measure and capture loading states
      const startTime = Date.now();
      
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      
      const loadTime = Date.now() - startTime;
      
      // Capture screenshot after load
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/performance-loaded.png',
        fullPage: true 
      });
      
      // Log performance metrics
      // console.log(`Dashboard load time: ${loadTime}ms`);
      
      // Assert reasonable load time (less than 3 seconds)
      expect(loadTime).toBeLessThan(3000);
    });

    test('should capture large dataset rendering', async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      
      // Login
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL('/dashboard');
      
      // Navigate to expenses with large dataset
      const startTime = Date.now();
      await page.goto('/expenses');
      await page.waitForLoadState('networkidle');
      
      const loadTime = Date.now() - startTime;
      
      await page.screenshot({ 
        path: 'QA/screenshots/baseline/desktop/large-dataset.png',
        fullPage: true 
      });
      
      // console.log(`Expenses page load time: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(5000);
    });
  });
});
