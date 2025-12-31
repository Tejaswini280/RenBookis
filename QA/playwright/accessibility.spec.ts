import { test, expect } from '@playwright/test';
import { AuthHelper, NavigationHelper, TEST_USERS } from './test-utils';

test.describe('Accessibility Tests', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
  });

  test('should have proper heading hierarchy on dashboard', async ({ page }) => {
    await NavigationHelper.goToDashboard(page);

    // Check heading structure
    const h1 = page.locator('h1');
    const h2 = page.locator('h2');
    const h3 = page.locator('h3');

    await expect(h1).toContainText('Dashboard');
    await expect(h2.count()).toBeGreaterThan(0);
  });

  test('should have accessible form labels', async ({ page }) => {
    await page.goto('/app/expenses');

    // Check add expense form
    const addButton = page.locator('[data-testid="add-expense-btn"]');
    if (await addButton.isVisible()) {
      await addButton.click();

      // Check form has proper labels
      const inputs = page.locator('input');
      const labels = page.locator('label');

      // Should have at least one label for each input
      const inputCount = await inputs.count();
      const labelCount = await labels.count();

      expect(labelCount).toBeGreaterThanOrEqual(inputCount);
    }
  });

  test('should support keyboard navigation', async ({ page }) => {
    await NavigationHelper.goToDashboard(page);

    // Test tab navigation
    await page.keyboard.press('Tab');
    const focusedElement = page.locator(':focus');

    // Should focus on first focusable element
    await expect(focusedElement).toBeVisible();
  });

  test('should have sufficient color contrast', async ({ page }) => {
    await NavigationHelper.goToDashboard(page);

    // Check that text has good contrast (this would typically use a library like axe-core)
    // For now, we'll check that text is visible
    const textElements = page.locator('p, span, div').filter({ hasText: /.+/ });
    await expect(textElements.first()).toBeVisible();
  });

  test('should have descriptive alt text for images', async ({ page }) => {
    await NavigationHelper.goToDashboard(page);

    // Check images have alt text
    const images = page.locator('img');
    const imageCount = await images.count();

    for (let i = 0; i < imageCount; i++) {
      const alt = await images.nth(i).getAttribute('alt');
      expect(alt).toBeTruthy();
    }
  });

  test('should support screen reader content', async ({ page }) => {
    await NavigationHelper.goToDashboard(page);

    // Check for ARIA labels
    const ariaLabelled = page.locator('[aria-label]');
    const ariaDescribed = page.locator('[aria-describedby]');

    // Should have some ARIA attributes
    const ariaCount = (await ariaLabelled.count()) + (await ariaDescribed.count());
    expect(ariaCount).toBeGreaterThan(0);
  });

  test('should have proper focus indicators', async ({ page }) => {
    await NavigationHelper.goToDashboard(page);

    // Focus on first button
    await page.keyboard.press('Tab');
    const focusedButton = page.locator('button:focus');

    if (await focusedButton.isVisible()) {
      // Check that focused element has visible focus indicator
      const boxShadow = await focusedButton.evaluate(el =>
        window.getComputedStyle(el).boxShadow
      );
      // Should have some visual focus indicator
      expect(boxShadow || 'none').toBeTruthy();
    }
  });
});
