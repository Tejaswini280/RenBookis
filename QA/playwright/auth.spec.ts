import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('should display login form', async ({ page }) => {
    // Check for login form elements
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should validate email format', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    
    // Test invalid email
    await emailInput.fill('invalid-email');
    await passwordInput.fill('password123');
    await passwordInput.blur();
    
    await expect(page.locator('text=Enter a valid email address')).toBeVisible();
  });

  test('should validate password length', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    
    // Test short password
    await emailInput.fill('test@example.com');
    await passwordInput.fill('123');
    await passwordInput.blur();
    
    await expect(page.locator('text=Password must be at least 6 characters')).toBeVisible();
  });

  test('should handle login with valid credentials', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const submitButton = page.locator('button[type="submit"]');

    await emailInput.fill('admin@renbooks.com');
    await passwordInput.fill('demo123');
    await submitButton.click();

    // Wait for auth state to update and redirect to happen
    await page.waitForURL(/.*dashboard/, { timeout: 10000 });

    // Verify we're on dashboard
    await expect(page.locator('h1')).toContainText('Dashboard');
  });

  test('should handle login with invalid credentials', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const submitButton = page.locator('button[type="submit"]');
    
    await emailInput.fill('invalid@example.com');
    await passwordInput.fill('wrongpassword');
    await submitButton.click();
    
    await expect(page.locator('text=Invalid email or password. Please check your credentials and try again.')).toBeVisible();
  });

  test('should auto-register new users in dev mode', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const submitButton = page.locator('button[type="submit"]');
    
    const uniqueEmail = `test${Date.now()}@example.com`;
    await emailInput.fill(uniqueEmail);
    await passwordInput.fill('password123');
    await submitButton.click();
    
    // Should redirect to dashboard after auto-registration
    await expect(page).toHaveURL(/.*dashboard/);
  });
});
