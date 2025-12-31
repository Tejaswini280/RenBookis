import { test, expect } from '@playwright/test';
import { TestHelpers } from '../utils/test-helpers.js';

test.describe('Clock In/Out Functionality', () => {
  test('should allow user to clock in and out', async ({ page }) => {
    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');

    // Navigate to dashboard (where clock in/out buttons are)
    await page.goto('/dashboard');

    // Check initial state - should show "Clock In" button
    const clockInButton = page.locator('[data-testid="clock-in-button"], button:has-text("Clock In")');
    await expect(clockInButton).toBeVisible();

    // Clock in
    await clockInButton.click();

    // Should show success message
    await expect(page.locator('.toast-success, [data-testid="toast-success"]')).toBeVisible();

    // Should now show clocked in status and timer
    await expect(page.locator('text=Clocked In')).toBeVisible();
    const timer = page.locator('[data-testid="session-timer"], .timer');
    await expect(timer).toBeVisible();

    // Should show "Clock Out" button
    const clockOutButton = page.locator('[data-testid="clock-out-button"], button:has-text("Clock Out")');
    await expect(clockOutButton).toBeVisible();

    // Clock out
    await clockOutButton.click();

    // Should show success message
    await expect(page.locator('.toast-success, [data-testid="toast-success"]')).toBeVisible();

    // Should show off duty status
    await expect(page.locator('text=Off Duty')).toBeVisible();

    // Clock in button should be visible again
    await expect(clockInButton).toBeVisible();
  });

  test('should display live timer that updates', async ({ page }) => {
    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');
    await page.goto('/dashboard');

    // Clock in
    const clockInButton = page.locator('button:has-text("Clock In")');
    await clockInButton.click();

    // Wait for timer to appear
    const timer = page.locator('[data-testid="session-timer"], .timer');
    await expect(timer).toBeVisible();

    // Get initial timer value
    const initialTimerText = await timer.textContent();

    // Wait a few seconds
    await page.waitForTimeout(3000);

    // Timer should have updated
    const updatedTimerText = await timer.textContent();
    expect(updatedTimerText).not.toBe(initialTimerText);

    // Clock out
    const clockOutButton = page.locator('button:has-text("Clock Out")');
    await clockOutButton.click();
  });

  test('should show location information', async ({ page }) => {
    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');
    await page.goto('/dashboard');

    // Clock in
    const clockInButton = page.locator('button:has-text("Clock In")');
    await clockInButton.click();

    // Should show location info
    const locationInfo = page.locator('[data-testid="location-info"], [data-testid="session-location"]');
    await expect(locationInfo).toBeVisible();

    // Clock out
    const clockOutButton = page.locator('button:has-text("Clock Out")');
    await clockOutButton.click();
  });

  test('should handle mobile responsiveness', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');
    await page.goto('/dashboard');

    // Clock in/out buttons should be visible and properly sized for mobile
    const clockInButton = page.locator('button:has-text("In"), button:has-text("Clock In")');
    await expect(clockInButton).toBeVisible();

    // Clock in
    await clockInButton.click();

    // Mobile timer should be visible
    const mobileTimer = page.locator('[data-testid="mobile-timer"], .mobile-timer');
    await expect(mobileTimer).toBeVisible();

    // Clock out button should be visible
    const clockOutButton = page.locator('button:has-text("Out"), button:has-text("Clock Out")');
    await expect(clockOutButton).toBeVisible();

    // Clock out
    await clockOutButton.click();
  });

  test('should prevent multiple clock ins', async ({ page }) => {
    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');
    await page.goto('/dashboard');

    // Clock in
    const clockInButton = page.locator('button:has-text("Clock In")');
    await clockInButton.click();

    // Try to clock in again - should show error
    await clockInButton.click();

    // Should show error message
    await expect(page.locator('.toast-error, [data-testid="toast-error"]')).toBeVisible();
    await expect(page.locator('text=You are already clocked in')).toBeVisible();
  });

  test('should persist timer state across page reloads', async ({ page }) => {
    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');
    await page.goto('/dashboard');

    // Clock in
    const clockInButton = page.locator('button:has-text("Clock In")');
    await clockInButton.click();

    // Wait a bit for timer to accumulate
    await page.waitForTimeout(2000);

    // Reload page
    await page.reload();

    // Should still show clocked in status
    await expect(page.locator('text=Clocked In')).toBeVisible();

    // Timer should continue from where it left off
    const timer = page.locator('[data-testid="session-timer"], .timer');
    await expect(timer).toBeVisible();
  });

  test('should display session history', async ({ page }) => {
    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');

    // Clock in and out a few times
    await page.goto('/dashboard');

    for (let i = 0; i < 2; i++) {
      const clockInButton = page.locator('button:has-text("Clock In")');
      await clockInButton.click();
      await page.waitForTimeout(1000);

      const clockOutButton = page.locator('button:has-text("Clock Out")');
      await clockOutButton.click();
      await page.waitForTimeout(500);
    }

    // Navigate to work tracking page
    await page.goto('/work-tracking');

    // Should show session history
    const sessionHistory = page.locator('[data-testid="session-history"]');
    await expect(sessionHistory).toBeVisible();

    // Should show completed sessions
    const sessions = sessionHistory.locator('[data-testid="session-item"]');
    await expect(sessions).toHaveCount(2);
  });

  test('should handle idle detection', async ({ page }) => {
    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');
    await page.goto('/dashboard');

    // Clock in
    const clockInButton = page.locator('button:has-text("Clock In")');
    await clockInButton.click();

    // Should eventually show idle warning (this would need to be mocked for testing)
    // For now, just verify the idle detection doesn't break the UI
    await page.waitForTimeout(5000);

    // Should still be clocked in
    await expect(page.locator('text=Clocked In')).toBeVisible();
  });

  test('should work across different browsers/devices', async ({ page, browserName }) => {
    // Login
    await TestHelpers.login(page, 'employee@test.com', 'password123');
    await page.goto('/dashboard');

    // Set different user agent to simulate different devices
    await page.setExtraHTTPHeaders({
      'User-Agent': browserName === 'chromium'
        ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15'
        : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    });

    // Clock in should work
    const clockInButton = page.locator('button:has-text("Clock In")');
    await clockInButton.click();

    // Should show success
    await expect(page.locator('.toast-success, [data-testid="toast-success"]')).toBeVisible();
  });
});
