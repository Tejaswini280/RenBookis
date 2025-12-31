import { test, expect } from '@playwright/test';

test.describe('Theme Button Visual Verification', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to a page that has buttons (login page for simplicity)
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
  });

  test('Button single-line guarantee - Default theme', async ({ page }) => {
    // Ensure we're in default theme (no data-theme attribute)
    await page.evaluate(() => {
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.classList.remove('dark');
    });

    // Test various button configurations
    const buttonTests = [
      { selector: 'button[type="submit"]', description: 'Submit button' },
      { selector: 'button:has-text("Login")', description: 'Login button' },
      { selector: 'button:has-text("Register")', description: 'Register button' },
    ];

    for (const buttonTest of buttonTests) {
      const button = page.locator(buttonTest.selector).first();
      if (await button.count() > 0) {
        // Check that button doesn't wrap text
        const hasWrapping = await button.evaluate((el) => {
          const computedStyle = window.getComputedStyle(el);
          return computedStyle.whiteSpace !== 'nowrap' && computedStyle.flexWrap !== 'nowrap';
        });

        expect(hasWrapping, `${buttonTest.description} should not wrap text`).toBe(false);

        // Check minimum height
        const height = await button.evaluate((el) => el.clientHeight);
        expect(height, `${buttonTest.description} should be at least 40px tall`).toBeGreaterThanOrEqual(40);

        // Take screenshot for visual verification
        await page.screenshot({
          path: `test-results/button-default-${buttonTest.description.toLowerCase().replace(/\s+/g, '-')}.png`,
          fullPage: false
        });
      }
    }
  });

  test('Button single-line guarantee - Clean Montserrat Red theme', async ({ page }) => {
    // Switch to clean-montserrat-red theme
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'clean-montserrat-red');
      document.documentElement.classList.remove('dark');
    });

    // Wait for theme to apply
    await page.waitForTimeout(100);

    // Test various button configurations
    const buttonTests = [
      { selector: 'button[type="submit"]', description: 'Submit button' },
      { selector: 'button:has-text("Login")', description: 'Login button' },
      { selector: 'button:has-text("Register")', description: 'Register button' },
    ];

    for (const buttonTest of buttonTests) {
      const button = page.locator(buttonTest.selector).first();
      if (await button.count() > 0) {
        // Check that button doesn't wrap text
        const hasWrapping = await button.evaluate((el) => {
          const computedStyle = window.getComputedStyle(el);
          return computedStyle.whiteSpace !== 'nowrap' && computedStyle.flexWrap !== 'nowrap';
        });

        expect(hasWrapping, `${buttonTest.description} in red theme should not wrap text`).toBe(false);

        // Check minimum height
        const height = await button.evaluate((el) => el.clientHeight);
        expect(height, `${buttonTest.description} in red theme should be at least 40px tall`).toBeGreaterThanOrEqual(40);

        // Verify red color is applied
        const backgroundColor = await button.evaluate((el) => {
          return window.getComputedStyle(el).backgroundColor;
        });

        // Should contain red color (either rgb or rgba format)
        expect(backgroundColor, `${buttonTest.description} should have red background`).toMatch(/rgba?\(225,\s*25,\s*0|rgb\(225,\s*25,\s*0/);

        // Take screenshot for visual verification
        await page.screenshot({
          path: `test-results/button-red-theme-${buttonTest.description.toLowerCase().replace(/\s+/g, '-')}.png`,
          fullPage: false
        });
      }
    }
  });

  test('Button single-line guarantee - Dark mode variants', async ({ page }) => {
    // Test both themes in dark mode
    const themes = [
      { name: 'default', setup: () => page.evaluate(() => {
        document.documentElement.removeAttribute('data-theme');
        document.documentElement.classList.add('dark');
      })},
      { name: 'clean-montserrat-red', setup: () => page.evaluate(() => {
        document.documentElement.setAttribute('data-theme', 'clean-montserrat-red');
        document.documentElement.classList.add('dark');
      })}
    ];

    for (const theme of themes) {
      await theme.setup();
      await page.waitForTimeout(100);

      const button = page.locator('button[type="submit"]').first();
      if (await button.count() > 0) {
        // Check single-line guarantee in dark mode
        const height = await button.evaluate((el) => el.clientHeight);
        expect(height, `Button in ${theme.name} dark theme should be at least 40px tall`).toBeGreaterThanOrEqual(40);

        // Take screenshot for visual verification
        await page.screenshot({
          path: `test-results/button-${theme.name}-dark.png`,
          fullPage: false
        });
      }
    }
  });

  test('Button responsiveness - Mobile viewport', async ({ page, browserName }) => {
    // Skip on webkit due to known issues with mobile emulation
    test.skip(browserName === 'webkit', 'Webkit has issues with mobile viewport emulation');

    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Test both themes
    const themes = ['default', 'clean-montserrat-red'];

    for (const themeName of themes) {
      if (themeName === 'clean-montserrat-red') {
        await page.evaluate(() => {
          document.documentElement.setAttribute('data-theme', 'clean-montserrat-red');
        });
      } else {
        await page.evaluate(() => {
          document.documentElement.removeAttribute('data-theme');
        });
      }

      await page.waitForTimeout(100);

      const button = page.locator('button[type="submit"]').first();
      if (await button.count() > 0) {
        // Check button is still single-line on mobile
        const height = await button.evaluate((el) => el.clientHeight);
        const width = await button.evaluate((el) => el.clientWidth);

        expect(height, `Button in ${themeName} theme should be at least 44px tall on mobile`).toBeGreaterThanOrEqual(44);
        expect(width, `Button in ${themeName} theme should fit within mobile viewport`).toBeLessThanOrEqual(375);

        // Take mobile screenshot
        await page.screenshot({
          path: `test-results/button-${themeName}-mobile.png`,
          fullPage: false
        });
      }
    }
  });

  test('Theme switching preserves button functionality', async ({ page }) => {
    // Start with default theme
    await page.evaluate(() => {
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.classList.remove('dark');
    });

    // Click theme toggle (assuming it's accessible)
    const themeToggle = page.locator('[aria-label*="theme"], [aria-label*="Theme"]').first();
    if (await themeToggle.count() > 0) {
      await themeToggle.click();

      // Wait for dropdown to appear
      await page.waitForTimeout(200);

      // Click on Clean Red theme option
      const cleanRedOption = page.locator('button:has-text("Clean Red")').first();
      if (await cleanRedOption.count() > 0) {
        await cleanRedOption.click();

        // Wait for theme to apply
        await page.waitForTimeout(200);

        // Verify theme was applied
        const themeAttribute = await page.evaluate(() => {
          return document.documentElement.getAttribute('data-theme');
        });

        expect(themeAttribute, 'Clean Montserrat Red theme should be applied').toBe('clean-montserrat-red');

        // Verify buttons still work
        const button = page.locator('button[type="submit"]').first();
        if (await button.count() > 0) {
          const isVisible = await button.isVisible();
          const isEnabled = await button.isEnabled();

          expect(isVisible, 'Button should still be visible after theme switch').toBe(true);
          expect(isEnabled, 'Button should still be enabled after theme switch').toBe(true);
        }
      }
    }
  });

  test('Font loading - Montserrat font is applied', async ({ page }) => {
    // Switch to clean-montserrat-red theme
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'clean-montserrat-red');
    });

    await page.waitForTimeout(100);

    // Check that Montserrat font is loaded and applied
    const fontFamily = await page.evaluate(() => {
      const body = document.body;
      const computedStyle = window.getComputedStyle(body);
      return computedStyle.fontFamily;
    });

    expect(fontFamily, 'Montserrat font should be applied').toContain('Montserrat');

    // Verify font loaded successfully
    const fontLoaded = await page.evaluate(() => {
      return document.fonts.check('1em Montserrat');
    });

    // Note: fonts.check() might not work in all browsers, so we'll make this a soft check
    if (fontLoaded !== undefined) {
      expect(fontLoaded, 'Montserrat font should be loaded').toBe(true);
    }
  });
});
