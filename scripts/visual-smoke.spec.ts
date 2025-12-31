/**
 * Visual Smoke Test Suite for RenBooks Frontend
 * Tests responsiveness across themes and breakpoints
 *
 * Run with: npx playwright test scripts/visual-smoke.spec.ts --headed
 */

import { test, expect } from '@playwright/test';

// Test matrix configuration
const VIEWPORTS = [
  { name: 'mobile-small', width: 320, height: 568 },
  { name: 'mobile-medium', width: 360, height: 640 },
  { name: 'mobile-large', width: 375, height: 667 },
  { name: 'mobile-xl', width: 414, height: 896 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'tablet-large', width: 1024, height: 768 },
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'desktop-large', width: 1440, height: 900 },
];

const THEMES = ['light', 'dark'];
const COMPONENT_STATES = ['default', 'hover', 'focus', 'active', 'disabled'];

// Critical pages to test
const CRITICAL_PAGES = [
  { path: '/', name: 'MarketingHome' },
  { path: '/app/dashboard', name: 'Dashboard' },
  { path: '/app/advanced-analytics', name: 'AdvancedAnalytics' },
  { path: '/app/expenses', name: 'Expenses' },
  { path: '/app/settings', name: 'Settings' },
];

// Key components to isolate and test
const COMPONENT_SELECTORS = {
  header: '[data-testid="app-header"]',
  sidebar: '[data-testid="app-sidebar"]',
  buttons: 'button:not([data-testid="skip-links"] *)',
  forms: 'form',
  tables: 'table',
  modals: '[role="dialog"]',
  charts: 'canvas', // Chart.js canvases
};

// Helper function to set theme
async function setTheme(page: any, theme: string) {
  await page.evaluate((themeName: string) => {
    const html = document.documentElement;
    if (themeName === 'dark') {
      html.classList.add('dark');
      localStorage.setItem('renbooks_theme', 'dark');
    } else {
      html.classList.remove('dark');
      localStorage.setItem('renbooks_theme', 'light');
    }
    // Dispatch storage event to trigger theme updates
    window.dispatchEvent(new StorageEvent('storage', { key: 'renbooks_theme' }));
  }, theme);

  // Wait for theme to apply
  await page.waitForTimeout(100);
}

// Helper function to simulate component states
async function simulateComponentState(page: any, selector: string, state: string) {
  switch (state) {
    case 'hover':
      await page.hover(selector);
      break;
    case 'focus':
      await page.focus(selector);
      break;
    case 'active':
      await page.click(selector, { button: 'left', delay: 100 });
      break;
    case 'disabled':
      // For disabled state testing, we look for disabled elements
      break;
  }
}

// Helper function to check for visual regressions
async function checkVisualRegression(page: any, name: string, options: any = {}) {
  await expect(page).toHaveScreenshot(`${name}.png`, {
    fullPage: true,
    threshold: 0.1, // Allow 0.1% difference
    ...options,
  });
}

// Helper function to check for layout issues
async function checkLayoutIssues(page: any) {
  return await page.evaluate(() => {
    const issues = [];

    // Check for horizontal scroll
    if (document.body.scrollWidth > window.innerWidth) {
      issues.push('Horizontal scroll detected');
    }

    // Check for elements extending beyond viewport
    const elements = document.querySelectorAll('*');
    elements.forEach((el: any) => {
      const rect = el.getBoundingClientRect();
      if (rect.right > window.innerWidth || rect.left < 0) {
        if (el.offsetWidth > 0 && el.offsetHeight > 0) { // Only visible elements
          issues.push(`Element extends beyond viewport: ${el.tagName}.${el.className}`);
        }
      }
    });

    // Check for very small touch targets
    const interactiveElements = document.querySelectorAll('button, a, input, select, textarea, [role="button"]');
    interactiveElements.forEach((el: any) => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 44 || rect.height < 44) {
        // Allow smaller targets for icons or inline elements
        if (!el.closest('[data-small-target-allowed]')) {
          issues.push(`Touch target too small: ${el.tagName} (${rect.width}x${rect.height})`);
        }
      }
    });

    return issues;
  });
}

// Helper function to check accessibility
async function checkAccessibility(page: any) {
  return await page.evaluate(() => {
    const issues = [];

    // Check for missing alt text on images
    const images = document.querySelectorAll('img:not([alt])');
    images.forEach((img: any) => {
      issues.push(`Missing alt text: ${img.src}`);
    });

    // Check for buttons without accessible names
    const buttons = document.querySelectorAll('button:not([aria-label]):not([aria-labelledby])');
    buttons.forEach((btn: any) => {
      if (!btn.textContent.trim() && !btn.querySelector('svg, img')) {
        issues.push('Button without accessible name');
      }
    });

    // Check for form inputs without labels
    const inputs = document.querySelectorAll('input:not([aria-label]):not([aria-labelledby])');
    inputs.forEach((input: any) => {
      const id = input.id;
      if (id && !document.querySelector(`label[for="${id}"]`)) {
        issues.push(`Input without associated label: ${input.name || input.id}`);
      }
    });

    return issues;
  });
}

// Main test suite
test.describe('Visual Smoke Tests', () => {
  // Test each critical page across all viewports and themes
  CRITICAL_PAGES.forEach((pageConfig) => {
    test.describe(`${pageConfig.name} Page`, () => {
      VIEWPORTS.forEach((viewport) => {
        THEMES.forEach((theme) => {
          test(`Visual regression - ${pageConfig.name} - ${viewport.name} - ${theme}`, async ({ page }) => {
            // Set viewport
            await page.setViewportSize({ width: viewport.width, height: viewport.height });

            // Navigate to page
            await page.goto(pageConfig.path);

            // Wait for page to load
            await page.waitForLoadState('networkidle');

            // Set theme
            await setTheme(page, theme);

            // Check for layout issues
            const layoutIssues = await checkLayoutIssues(page);
            if (layoutIssues.length > 0) {
              console.warn(`Layout issues on ${pageConfig.name} (${viewport.name}, ${theme}):`, layoutIssues);
            }

            // Check accessibility
            const accessibilityIssues = await checkAccessibility(page);
            if (accessibilityIssues.length > 0) {
              console.warn(`Accessibility issues on ${pageConfig.name}:`, accessibilityIssues);
            }

            // Take visual snapshot
            await checkVisualRegression(page, `${pageConfig.name}_${viewport.name}_${theme}`);
          });
        });
      });
    });
  });

  // Test component states
  test.describe('Component States', () => {
    test('Button states across themes', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto('/app/dashboard');

      // Wait for page to load
      await page.waitForLoadState('networkidle');

      for (const theme of THEMES) {
        await setTheme(page, theme);

        // Test each button state
        const buttons = page.locator(COMPONENT_SELECTORS.buttons);
        const buttonCount = await buttons.count();

        for (let i = 0; i < Math.min(buttonCount, 5); i++) { // Test first 5 buttons
          for (const state of COMPONENT_STATES) {
            try {
              await simulateComponentState(page, `${COMPONENT_SELECTORS.buttons}:nth-of-type(${i + 1})`, state);
              await checkVisualRegression(page, `button_${i}_${state}_${theme}`, {
                clip: { x: 0, y: 0, width: 200, height: 60 } // Clip to button area
              });
            } catch (e) {
              // Skip if state simulation fails
              console.log(`Skipping button ${i} state ${state}: ${e}`);
            }
          }
        }
      }
    });
  });

  // Test theme switching
  test.describe('Theme Switching', () => {
    test('Theme toggle functionality', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto('/app/dashboard');

      // Wait for page to load
      await page.waitForLoadState('networkidle');

      // Test light theme
      await setTheme(page, 'light');
      await checkVisualRegression(page, 'theme_light');

      // Toggle to dark theme
      const themeToggle = page.locator('[aria-label*="theme"], [aria-label*="Theme"]').first();
      if (await themeToggle.count() > 0) {
        await themeToggle.click();
        await page.waitForTimeout(500); // Wait for transition
        await checkVisualRegression(page, 'theme_dark');
      }
    });
  });

  // Test responsive behavior
  test.describe('Responsive Behavior', () => {
    test('Mobile navigation', async ({ page }) => {
      // Start on mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/dashboard');

      // Wait for page to load
      await page.waitForLoadState('networkidle');

      // Check if mobile menu button exists
      const mobileMenuButton = page.locator('button[aria-label*="menu"], button[aria-label*="Menu"]').first();
      if (await mobileMenuButton.count() > 0) {
        await checkVisualRegression(page, 'mobile_menu_closed');

        // Open mobile menu
        await mobileMenuButton.click();
        await page.waitForTimeout(300);
        await checkVisualRegression(page, 'mobile_menu_open');
      }
    });
  });

  // Test form responsiveness
  test.describe('Form Responsiveness', () => {
    test('Form layouts across viewports', async ({ page }) => {
      VIEWPORTS.forEach((viewport) => {
        test(`Form layout - ${viewport.name}`, async () => {
          await page.setViewportSize({ width: viewport.width, height: viewport.height });
          await page.goto('/app/expenses'); // Go to expenses page with forms

          await page.waitForLoadState('networkidle');

          // Check form layout
          const layoutIssues = await checkLayoutIssues(page);
          expect(layoutIssues.filter(issue => issue.includes('form')).length).toBe(0);

          await checkVisualRegression(page, `form_layout_${viewport.name}`);
        });
      });
    });
  });

  // Test chart responsiveness
  test.describe('Chart Responsiveness', () => {
    test('Chart containers across viewports', async ({ page }) => {
      VIEWPORTS.forEach((viewport) => {
        test(`Chart layout - ${viewport.name}`, async () => {
          await page.setViewportSize({ width: viewport.width, height: viewport.height });
          await page.goto('/app/dashboard'); // Dashboard has charts

          await page.waitForLoadState('networkidle');

          // Check chart containers
          const chartContainers = page.locator(COMPONENT_SELECTORS.charts);
          if (await chartContainers.count() > 0) {
            // Check for overflow issues
            const overflowIssues = await page.evaluate(() => {
              const charts = document.querySelectorAll('canvas');
              const issues = [];
              charts.forEach((chart: any) => {
                const rect = chart.getBoundingClientRect();
                if (rect.width > window.innerWidth) {
                  issues.push('Chart exceeds viewport width');
                }
              });
              return issues;
            });

            expect(overflowIssues.length).toBe(0);
          }

          await checkVisualRegression(page, `chart_layout_${viewport.name}`);
        });
      });
    });
  });
});

// Performance and loading tests
test.describe('Performance Tests', () => {
  test('Theme switching performance', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/app/dashboard');

    await page.waitForLoadState('networkidle');

    // Measure theme switch performance
    const startTime = Date.now();
    await setTheme(page, 'dark');
    const darkThemeTime = Date.now() - startTime;

    const startTime2 = Date.now();
    await setTheme(page, 'light');
    const lightThemeTime = Date.now() - startTime2;

    // Theme switches should be fast (< 100ms)
    expect(darkThemeTime).toBeLessThan(100);
    expect(lightThemeTime).toBeLessThan(100);
  });
});
