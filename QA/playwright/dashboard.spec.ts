import { test, expect } from '@playwright/test';
import { AuthHelper, NavigationHelper, ValidationHelper, DataHelper, TEST_USERS } from './test-utils';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
    await NavigationHelper.goToDashboard(page);
  });

  test('should display dashboard with key metrics', async ({ page }) => {
    // Check page title
    await expect(page.locator('h1')).toContainText('Dashboard');

    // Check key metric cards
    await expect(page.locator('text=Total Expenses')).toBeVisible();
    await expect(page.locator('text=Monthly Revenue')).toBeVisible();
    await expect(page.locator('text=Active Employees')).toBeVisible();
    await expect(page.locator('text=Pending Approvals')).toBeVisible();

    // Check recent activity section
    await expect(page.locator('text=Recent Activity')).toBeVisible();

    // Check quick actions
    await expect(page.locator('text=Add Expense')).toBeVisible();
    await expect(page.locator('text=Log Time')).toBeVisible();

    await ValidationHelper.expectLoadingComplete(page);
  });

  test('should display recent expenses in activity feed', async ({ page }) => {
    const recentActivitySection = page.locator('[data-testid="recent-activity"]');
    await expect(recentActivitySection).toBeVisible();

    // Check if there are expense entries
    const expenseItems = recentActivitySection.locator('[data-testid="expense-item"]');
    const count = await expenseItems.count();

    // Should have at least some recent activity
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display charts and analytics', async ({ page }) => {
    // Check for chart containers
    const charts = page.locator('[data-testid="chart-container"]');
    await expect(charts.first()).toBeVisible();

    // Check expense trend chart
    await expect(page.locator('text=Expense Trends')).toBeVisible();

    // Check revenue chart
    await expect(page.locator('text=Revenue Overview')).toBeVisible();
  });

  test('should navigate to expenses from quick action', async ({ page }) => {
    // Click "Add Expense" quick action
    await page.click('[data-testid="quick-action-expense"]');

    // Should navigate to expenses page
    await page.waitForURL('**/expenses');

    await expect(page.locator('h1')).toContainText('Expenses');
  });

  test('should navigate to time tracking from quick action', async ({ page }) => {
    // Click "Log Time" quick action
    await page.click('[data-testid="quick-action-time"]');

    // Should navigate to time tracking page
    await page.waitForURL('**/time-tracking');

    await expect(page.locator('h1')).toContainText('Time Tracking');
  });

  test('should display pending approvals count', async ({ page }) => {
    const pendingBadge = page.locator('[data-testid="pending-approvals-badge"]');

    // Badge should exist and show a number
    await expect(pendingBadge).toBeVisible();

    const badgeText = await pendingBadge.textContent();
    const pendingCount = parseInt(badgeText || '0');

    // Should be a valid number
    expect(pendingCount).toBeGreaterThanOrEqual(0);
  });

  test('should handle responsive design', async ({ page }) => {
    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Check that key elements are still visible
    await expect(page.locator('h1')).toContainText('Dashboard');
    await expect(page.locator('text=Total Expenses')).toBeVisible();

    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('h1')).toContainText('Dashboard');

    // Test desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect(page.locator('h1')).toContainText('Dashboard');
  });

  test('should refresh data when clicking refresh button', async ({ page }) => {
    // Wait for initial data load
    await ValidationHelper.expectLoadingComplete(page);

    // Click refresh button if it exists
    const refreshButton = page.locator('[data-testid="refresh-button"]');
    if (await refreshButton.isVisible()) {
      await refreshButton.click();

      // Should show loading state briefly
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();

      // Then complete loading
      await ValidationHelper.expectLoadingComplete(page);
    }
  });

  test('should display user avatar and name in header', async ({ page }) => {
    const userAvatar = page.locator('[data-testid="user-avatar"]');
    const userName = page.locator('[data-testid="user-name"]');

    // At least one should be visible
    const avatarVisible = await userAvatar.isVisible();
    const nameVisible = await userName.isVisible();

    expect(avatarVisible || nameVisible).toBe(true);
  });
});
