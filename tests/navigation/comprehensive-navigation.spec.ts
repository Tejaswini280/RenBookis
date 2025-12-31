import { test, expect } from '@playwright/test';
import { AuthHelper, ValidationHelper, TEST_USERS } from '../../QA/playwright/test-utils';

test.describe('Comprehensive Navigation & Routing', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN);
  });

  test.describe('Public Routes', () => {
    test('should load marketing homepage', async ({ page }) => {
      await page.goto('/');

      await expect(page.locator('h1')).toContainText('Welcome to RenBooks');
      await expect(page.locator('[data-testid="hero-section"]')).toBeVisible();
      await expect(page.locator('[data-testid="features-section"]')).toBeVisible();
      await expect(page.locator('[data-testid="pricing-section"]')).toBeVisible();

      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should navigate to marketing pages', async ({ page }) => {
      // Test About page
      await page.goto('/about');
      await expect(page.locator('h1')).toContainText('About');

      // Test Features page
      await page.goto('/features');
      await expect(page.locator('h1')).toContainText('Features');

      // Test Pricing page
      await page.goto('/pricing');
      await expect(page.locator('h1')).toContainText('Pricing');

      // Test Contact page
      await page.goto('/contact');
      await expect(page.locator('h1')).toContainText('Contact');
    });

    test('should redirect unauthenticated users to login', async ({ page }) => {
      // Logout first
      await AuthHelper.logout(page);

      // Try to access protected route
      await page.goto('/app/dashboard');

      // Should redirect to login
      await expect(page).toHaveURL(/.*login/);
    });
  });

  test.describe('Authentication Flow', () => {
    test('should handle login redirect flow', async ({ page }) => {
      // Start at marketing page
      await page.goto('/');

      // Click login button
      await page.click('[data-testid="login-button"]');

      // Should navigate to login page
      await expect(page).toHaveURL(/.*login/);

      // Login
      await AuthHelper.login(page, TEST_USERS.SUPER_ADMIN);

      // Should redirect to dashboard
      await expect(page).toHaveURL(/.*dashboard/);
    });

    test('should handle post-login redirect', async ({ page }) => {
      // Try to access protected page while logged out
      await page.goto('/app/expenses');

      // Should redirect to login with return URL
      await expect(page).toHaveURL(/.*login/);

      // Login
      await AuthHelper.login(page, TEST_USERS.SUPER_ADMIN);

      // Should redirect back to originally requested page
      await expect(page).toHaveURL(/.*expenses/);
    });

    test('should handle logout flow', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Click user menu
      await page.click('[data-testid="user-menu"]');

      // Click logout
      await page.click('[data-testid="logout-button"]');

      // Should redirect to marketing page
      await expect(page).toHaveURL('/');
    });
  });

  test.describe('Sidebar Navigation', () => {
    test('should display sidebar with all navigation items', async ({ page }) => {
      await page.goto('/app/dashboard');

      const sidebar = page.locator('[data-testid="sidebar"]');
      await expect(sidebar).toBeVisible();

      // Check main navigation items
      const navItems = [
        { selector: '[data-testid="nav-dashboard"]', text: 'Dashboard' },
        { selector: '[data-testid="nav-expenses"]', text: 'Expenses' },
        { selector: '[data-testid="nav-employees"]', text: 'Employees' },
        { selector: '[data-testid="nav-projects"]', text: 'Projects' },
        { selector: '[data-testid="nav-time-tracking"]', text: 'Time Tracking' },
        { selector: '[data-testid="nav-reports"]', text: 'Reports' },
        { selector: '[data-testid="nav-billing"]', text: 'Billing' },
        { selector: '[data-testid="nav-vendors"]', text: 'Vendors' },
        { selector: '[data-testid="nav-settings"]', text: 'Settings' }
      ];

      for (const item of navItems) {
        await expect(page.locator(item.selector)).toBeVisible();
      }
    });

    test('should navigate between main pages via sidebar', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Test navigation to each main page
      const navigationTests = [
        { selector: '[data-testid="nav-expenses"]', url: '/app/expenses', title: 'Expenses' },
        { selector: '[data-testid="nav-employees"]', url: '/app/employees', title: 'Employees' },
        { selector: '[data-testid="nav-projects"]', url: '/app/projects', title: 'Projects' },
        { selector: '[data-testid="nav-time-tracking"]', url: '/app/time-tracking', title: 'Time Tracking' },
        { selector: '[data-testid="nav-reports"]', url: '/app/reports', title: 'Reports' },
        { selector: '[data-testid="nav-billing"]', url: '/app/billing', title: 'Billing' },
        { selector: '[data-testid="nav-vendors"]', url: '/app/vendors', title: 'Vendors' },
        { selector: '[data-testid="nav-settings"]', url: '/app/settings', title: 'Settings' }
      ];

      for (const test of navigationTests) {
        await page.click(test.selector);
        await expect(page).toHaveURL(new RegExp(test.url));
        await expect(page.locator('h1')).toContainText(test.title);
        await ValidationHelper.expectLoadingComplete(page);
      }
    });

    test('should handle sidebar collapse/expand', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check initial state
      const sidebar = page.locator('[data-testid="sidebar"]');
      await expect(sidebar).toBeVisible();

      // Click collapse button
      const collapseBtn = page.locator('[data-testid="sidebar-collapse"]');
      if (await collapseBtn.isVisible()) {
        await collapseBtn.click();

        // Sidebar should be collapsed
        await expect(sidebar).toHaveClass(/collapsed/);

        // Click expand button
        await collapseBtn.click();

        // Sidebar should be expanded
        await expect(sidebar).not.toHaveClass(/collapsed/);
      }
    });
  });

  test.describe('Breadcrumb Navigation', () => {
    test('should display breadcrumbs on detail pages', async ({ page }) => {
      await page.goto('/app/expenses');

      // Create or find an expense to navigate to details
      const expenseRow = page.locator('[data-testid="expense-row"]').first();
      if (await expenseRow.isVisible()) {
        await expenseRow.click();

        // Check breadcrumbs
        const breadcrumbs = page.locator('[data-testid="breadcrumbs"]');
        await expect(breadcrumbs).toBeVisible();
        await expect(breadcrumbs).toContainText('Expenses');
        await expect(breadcrumbs).toContainText('Details');
      }
    });

    test('should navigate via breadcrumb clicks', async ({ page }) => {
      await page.goto('/app/expenses');

      // Navigate to expense details
      const expenseRow = page.locator('[data-testid="expense-row"]').first();
      if (await expenseRow.isVisible()) {
        await expenseRow.click();

        // Click on Expenses breadcrumb
        await page.click('[data-testid="breadcrumb-expenses"]');

        // Should navigate back to expenses list
        await expect(page).toHaveURL(/.*expenses/);
        await expect(page.locator('h1')).toContainText('Expenses');
      }
    });
  });

  test.describe('Tab Navigation', () => {
    test('should handle tab navigation in settings', async ({ page }) => {
      await page.goto('/app/settings');

      const tabs = [
        { selector: '[data-testid="settings-tab-general"]', content: '[data-testid="general-settings"]' },
        { selector: '[data-testid="settings-tab-notifications"]', content: '[data-testid="notification-settings"]' },
        { selector: '[data-testid="settings-tab-security"]', content: '[data-testid="security-settings"]' },
        { selector: '[data-testid="settings-tab-billing"]', content: '[data-testid="billing-settings"]' }
      ];

      for (const tab of tabs) {
        const tabElement = page.locator(tab.selector);
        if (await tabElement.isVisible()) {
          await tabElement.click();

          // Check that corresponding content is visible
          await expect(page.locator(tab.content)).toBeVisible();

          // Check that other tab content is hidden
          for (const otherTab of tabs) {
            if (otherTab.selector !== tab.selector) {
              await expect(page.locator(otherTab.content)).not.toBeVisible();
            }
          }
        }
      }
    });

    test('should handle tab navigation in reports', async ({ page }) => {
      await page.goto('/app/reports');

      const reportTabs = [
        { selector: '[data-testid="reports-tab-expenses"]', content: '[data-testid="expense-reports"]' },
        { selector: '[data-testid="reports-tab-time"]', content: '[data-testid="time-reports"]' },
        { selector: '[data-testid="reports-tab-financial"]', content: '[data-testid="financial-reports"]' },
        { selector: '[data-testid="reports-tab-projects"]', content: '[data-testid="project-reports"]' }
      ];

      for (const tab of reportTabs) {
        const tabElement = page.locator(tab.selector);
        if (await tabElement.isVisible()) {
          await tabElement.click();
          await expect(page.locator(tab.content)).toBeVisible();
        }
      }
    });
  });

  test.describe('Modal Navigation', () => {
    test('should handle modal open/close', async ({ page }) => {
      await page.goto('/app/expenses');

      // Click add expense button
      await page.click('[data-testid="add-expense-btn"]');

      // Modal should open
      const modal = page.locator('[data-testid="expense-modal"]');
      await expect(modal).toBeVisible();

      // Click close button
      await page.click('[data-testid="modal-close"]');

      // Modal should close
      await expect(modal).not.toBeVisible();
    });

    test('should handle modal backdrop click', async ({ page }) => {
      await page.goto('/app/expenses');

      // Open modal
      await page.click('[data-testid="add-expense-btn"]');
      const modal = page.locator('[data-testid="expense-modal"]');
      await expect(modal).toBeVisible();

      // Click backdrop
      await page.click('[data-testid="modal-backdrop"]');

      // Modal should close
      await expect(modal).not.toBeVisible();
    });

    test('should handle escape key in modal', async ({ page }) => {
      await page.goto('/app/expenses');

      // Open modal
      await page.click('[data-testid="add-expense-btn"]');
      const modal = page.locator('[data-testid="expense-modal"]');
      await expect(modal).toBeVisible();

      // Press escape
      await page.keyboard.press('Escape');

      // Modal should close
      await expect(modal).not.toBeVisible();
    });
  });

  test.describe('Pagination Navigation', () => {
    test('should handle pagination controls', async ({ page }) => {
      await page.goto('/app/expenses');

      // Check for pagination controls
      const pagination = page.locator('[data-testid="pagination"]');

      if (await pagination.isVisible()) {
        // Check pagination elements
        await expect(page.locator('[data-testid="pagination-prev"]')).toBeVisible();
        await expect(page.locator('[data-testid="pagination-next"]')).toBeVisible();
        await expect(page.locator('[data-testid="pagination-pages"]')).toBeVisible();

        // Test page navigation
        const pageButtons = page.locator('[data-testid="page-button"]');
        const pageCount = await pageButtons.count();

        if (pageCount > 1) {
          // Click second page
          await pageButtons.nth(1).click();

          // URL should update with page parameter
          await expect(page).toHaveURL(/.*page=2/);
        }
      }
    });

    test('should handle items per page selection', async ({ page }) => {
      await page.goto('/app/expenses');

      const perPageSelect = page.locator('[data-testid="items-per-page"]');
      if (await perPageSelect.isVisible()) {
        // Change items per page
        await perPageSelect.selectOption('50');

        // URL should update with limit parameter
        await expect(page).toHaveURL(/.*limit=50/);

        // Verify table shows appropriate number of rows
        const rows = page.locator('[data-testid="expense-row"]');
        const count = await rows.count();
        expect(count).toBeLessThanOrEqual(50);
      }
    });
  });

  test.describe('Search and Filter Navigation', () => {
    test('should handle search functionality', async ({ page }) => {
      await page.goto('/app/expenses');

      const searchInput = page.locator('[data-testid="search-input"]');
      if (await searchInput.isVisible()) {
        // Type search query
        await searchInput.fill('laptop');

        // Submit search
        await page.click('[data-testid="search-submit"]');

        // URL should update with search parameter
        await expect(page).toHaveURL(/.*search=laptop/);

        // Results should be filtered
        const results = page.locator('[data-testid="expense-row"]');
        const count = await results.count();

        if (count > 0) {
          // All visible results should contain search term
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(results.nth(i)).toContainText('laptop');
          }
        }
      }
    });

    test('should handle filter application', async ({ page }) => {
      await page.goto('/app/expenses');

      // Apply category filter
      const categoryFilter = page.locator('[data-testid="category-filter"]');
      if (await categoryFilter.isVisible()) {
        await categoryFilter.selectOption('Office Supplies');

        // Apply date range filter
        const startDate = page.locator('[data-testid="start-date-filter"]');
        const endDate = page.locator('[data-testid="end-date-filter"]');

        if (await startDate.isVisible()) {
          await startDate.fill('2024-01-01');
          await endDate.fill('2024-12-31');

          // Submit filters
          await page.click('[data-testid="apply-filters"]');

          // URL should contain filter parameters
          await expect(page).toHaveURL(/.*category=Office%20Supplies/);
          await expect(page).toHaveURL(/.*startDate=2024-01-01/);
        }
      }
    });

    test('should handle filter clearing', async ({ page }) => {
      await page.goto('/app/expenses');

      // Apply and then clear filters
      const clearFiltersBtn = page.locator('[data-testid="clear-filters"]');
      if (await clearFiltersBtn.isVisible()) {
        await clearFiltersBtn.click();

        // URL should not contain filter parameters
        await expect(page).not.toHaveURL(/.*category=/);
        await expect(page).not.toHaveURL(/.*startDate=/);
      }
    });
  });

  test.describe('Responsive Navigation', () => {
    test('should handle mobile navigation', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });

      // Mobile menu button should be visible
      const mobileMenuBtn = page.locator('[data-testid="mobile-menu-btn"]');
      await expect(mobileMenuBtn).toBeVisible();

      // Click mobile menu
      await mobileMenuBtn.click();

      // Mobile menu should open
      const mobileMenu = page.locator('[data-testid="mobile-menu"]');
      await expect(mobileMenu).toBeVisible();

      // Click a navigation item
      const expensesLink = page.locator('[data-testid="mobile-nav-expenses"]');
      if (await expensesLink.isVisible()) {
        await expensesLink.click();

        // Should navigate to expenses page
        await expect(page).toHaveURL(/.*expenses/);
        await expect(page.locator('h1')).toContainText('Expenses');
      }
    });

    test('should handle tablet navigation', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Set tablet viewport
      await page.setViewportSize({ width: 768, height: 1024 });

      // Sidebar should be visible
      const sidebar = page.locator('[data-testid="sidebar"]');
      await expect(sidebar).toBeVisible();

      // Test navigation
      const expensesLink = page.locator('[data-testid="nav-expenses"]');
      await expensesLink.click();

      await expect(page).toHaveURL(/.*expenses/);
    });

    test('should handle desktop navigation', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Set desktop viewport
      await page.setViewportSize({ width: 1920, height: 1080 });

      // Full sidebar should be visible
      const sidebar = page.locator('[data-testid="sidebar"]');
      await expect(sidebar).toBeVisible();

      // Navigation should work normally
      await page.click('[data-testid="nav-projects"]');
      await expect(page).toHaveURL(/.*projects/);
    });
  });

  test.describe('Deep Linking and Direct Navigation', () => {
    test('should handle direct navigation to detail pages', async ({ page }) => {
      // Get an expense ID from the API first
      const response = await page.request.get('http://localhost:4000/api/expenses?limit=1');
      const expenses = await response.json();

      if (expenses && expenses.length > 0) {
        const expenseId = expenses[0].id;

        // Navigate directly to expense details
        await page.goto(`/app/expenses/${expenseId}`);

        // Should load the expense details page
        await expect(page.locator('[data-testid="expense-details"]')).toBeVisible();
        await expect(page.locator(`[data-testid="expense-id"]`)).toContainText(expenseId);
      }
    });

    test('should handle direct navigation with query parameters', async ({ page }) => {
      // Navigate to expenses with search and filter parameters
      await page.goto('/app/expenses?search=laptop&category=Equipment&page=1&limit=25');

      // URL should be preserved
      await expect(page).toHaveURL(/.*search=laptop/);
      await expect(page).toHaveURL(/.*category=Equipment/);
      await expect(page).toHaveURL(/.*page=1/);
      await expect(page).toHaveURL(/.*limit=25/);

      // Page should load with applied filters
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should handle invalid routes gracefully', async ({ page }) => {
      await page.goto('/app/non-existent-route');

      // Should show 404 page or redirect to dashboard
      const is404Page = await page.locator('h1').filter({ hasText: '404' }).isVisible();
      const isDashboard = await page.locator('h1').filter({ hasText: 'Dashboard' }).isVisible();

      expect(is404Page || isDashboard).toBe(true);
    });
  });

  test.describe('Browser Navigation', () => {
    test('should handle browser back/forward buttons', async ({ page }) => {
      // Start at dashboard
      await page.goto('/app/dashboard');
      await expect(page.locator('h1')).toContainText('Dashboard');

      // Navigate to expenses
      await page.click('[data-testid="nav-expenses"]');
      await expect(page.locator('h1')).toContainText('Expenses');

      // Navigate to projects
      await page.click('[data-testid="nav-projects"]');
      await expect(page.locator('h1')).toContainText('Projects');

      // Go back
      await page.goBack();
      await expect(page.locator('h1')).toContainText('Expenses');

      // Go back again
      await page.goBack();
      await expect(page.locator('h1')).toContainText('Dashboard');

      // Go forward
      await page.goForward();
      await expect(page.locator('h1')).toContainText('Expenses');
    });

    test('should preserve form state on navigation', async ({ page }) => {
      await page.goto('/app/expenses');

      // Start creating an expense
      await page.click('[data-testid="add-expense-btn"]');

      // Fill some form data
      await page.fill('[data-testid="expense-description"]', 'Test navigation preservation');

      // Navigate away and back
      await page.click('[data-testid="nav-dashboard"]');
      await page.click('[data-testid="nav-expenses"]');

      // Modal should still be open with data preserved
      const modal = page.locator('[data-testid="expense-modal"]');
      await expect(modal).toBeVisible();

      const descriptionField = page.locator('[data-testid="expense-description"]');
      await expect(descriptionField).toHaveValue('Test navigation preservation');
    });
  });

  test.describe('Loading States and Transitions', () => {
    test('should show loading states during navigation', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Click navigation that triggers loading
      await page.click('[data-testid="nav-expenses"]');

      // Should show loading state
      await expect(page.locator('[data-testid="page-loading"]')).toBeVisible();

      // Should complete loading
      await ValidationHelper.expectLoadingComplete(page);

      // Content should be visible
      await expect(page.locator('h1')).toContainText('Expenses');
    });

    test('should handle slow network conditions', async ({ page }) => {
      // Throttle network
      await page.route('**/api/**', async route => {
        // Add delay to simulate slow network
        await new Promise(resolve => setTimeout(resolve, 1000));
        await route.continue();
      });

      await page.goto('/app/dashboard');

      // Navigation should still work but with loading states
      await page.click('[data-testid="nav-expenses"]');

      await expect(page.locator('[data-testid="page-loading"]')).toBeVisible();

      // Eventually should complete
      await ValidationHelper.expectLoadingComplete(page);
    });
  });

  test.describe('Error Handling in Navigation', () => {
    test('should handle network errors during navigation', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Block API calls
      await page.route('**/api/**', route => route.abort());

      await page.click('[data-testid="nav-expenses"]');

      // Should show error state
      await expect(page.locator('[data-testid="error-state"]')).toBeVisible();

      // Should have retry option
      await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();
    });

    test('should handle authentication errors during navigation', async ({ page }) => {
      // Simulate expired token
      await page.route('**/api/**', route => route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unauthorized' })
      }));

      await page.goto('/app/dashboard');

      // Should redirect to login
      await expect(page).toHaveURL(/.*login/);
    });
  });
});
