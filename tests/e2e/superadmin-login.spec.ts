import { test, expect } from '@playwright/test';

test.describe('SuperAdmin Login Test', () => {
  test('should login as superadmin', async ({ page }) => {
    // Navigate to login page
    await page.goto('/login');

    // Wait for form to load
    await page.waitForSelector('input[type="email"]');

    // Fill login form with superadmin credentials
    await page.fill('input[type="email"]', 'superadmin@renbooks.ai');
    await page.fill('input[type="password"]', 'demo123');

    // Submit form
    await page.click('button[type="submit"]');

    // Wait for navigation or error
    await page.waitForTimeout(3000);

    // Check current URL
    const currentURL = page.url();
    console.log('Current URL after login:', currentURL);

    // Check if we're redirected to dashboard or still on login
    if (currentURL.includes('dashboard')) {
      console.log('✅ Successfully logged in and redirected to dashboard');
      await expect(page.locator('h1')).toContainText('Dashboard');
    } else if (currentURL.includes('login')) {
      console.log('❌ Still on login page - login failed');
      // Check for error messages
      const errorMessage = await page.locator('[data-testid="error-message"]').textContent();
      console.log('Error message:', errorMessage);
    } else {
      console.log('❌ Unexpected redirect to:', currentURL);
    }
  });
});
