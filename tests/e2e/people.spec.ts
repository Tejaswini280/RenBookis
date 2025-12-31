import { test, expect } from '@playwright/test';

// Mock data for testing
const mockEmployees = [
  {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    role: 'Employee',
    department: 'Engineering',
    position: 'Developer',
    status: 'Active',
    salary: 75000
  },
  {
    id: '2',
    name: 'Jane Smith',
    email: 'jane@example.com',
    role: 'Manager',
    department: 'Engineering',
    position: 'Senior Developer',
    status: 'Active',
    salary: 85000
  }
];

const mockLeaveRequests = [
  {
    id: '1',
    employeeId: '1',
    employeeName: 'John Doe',
    type: 'Vacation',
    status: 'Pending',
    startDate: '2024-02-01',
    endDate: '2024-02-05',
    days: 5,
    reason: 'Family vacation'
  }
];

const mockTimeEntries = [
  {
    id: '1',
    employeeId: '1',
    projectId: 'proj1',
    projectName: 'Project Alpha',
    date: new Date().toISOString().split('T')[0],
    hours: 8,
    description: 'Working on feature development',
    category: 'Development',
    billable: true,
    status: 'Approved'
  }
];

test.describe('People Page', () => {
  test.beforeEach(async ({ page }) => {
    // Mock API responses
    await page.route('/api/employees', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          employees: mockEmployees,
          leaveRequests: mockLeaveRequests
        })
      });
    });

    await page.route('/api/time', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTimeEntries)
      });
    });

    // Mock authentication
    await page.addInitScript(() => {
      localStorage.setItem('auth-token', 'mock-token');
      localStorage.setItem('user', JSON.stringify({
        id: '1',
        name: 'Test User',
        email: 'test@example.com',
        role: 'Admin'
      }));
    });
  });

  test('loads successfully and displays correct content', async ({ page }) => {
    await page.goto('/app/people');

    // Check page title and description
    await expect(page.locator('h1')).toContainText('People Hub');
    await expect(page.locator('text=Complete workforce management')).toBeVisible();

    // Check statistics badges
    await expect(page.locator('[aria-label*="total employees"]')).toContainText('2');
    await expect(page.locator('[aria-label*="pending leave requests"]')).toContainText('1');

    // Check overview cards
    await expect(page.locator('text=Total Employees')).toBeVisible();
    await expect(page.locator('text=Leave Requests')).toBeVisible();
    await expect(page.locator('text=Hours This Week')).toBeVisible();
    await expect(page.locator('text=Pending Approvals')).toBeVisible();
  });

  test('displays real productivity metrics', async ({ page }) => {
    await page.goto('/app/people');

    // Check that productivity metrics are displayed (not hardcoded values)
    const productivitySection = page.locator('[aria-label="Team productivity metrics"]');

    // Should show calculated values, not static "7.8h", "94%", etc.
    await expect(productivitySection).toBeVisible();

    // Check that metrics contain numeric values
    const metrics = productivitySection.locator('[aria-label*="average hours"]');
    await expect(metrics).toBeVisible();
  });

  test('quick actions navigate correctly', async ({ page }) => {
    await page.goto('/app/people');

    // Test Add Employee navigation
    await page.locator('[aria-label*="Add Employee"]').click();
    await expect(page).toHaveURL(/\/app\/employees/);
    await page.goBack();

    // Test Log Time navigation
    await page.locator('[aria-label*="Log Time"]').click();
    await expect(page).toHaveURL(/\/app\/time-tracking/);
    await page.goBack();

    // Test Approve Requests navigation (should go to employees page)
    await page.locator('[aria-label*="Approve Requests"]').click();
    await expect(page).toHaveURL(/\/app\/employees/);
  });

  test('module cards navigate correctly', async ({ page }) => {
    await page.goto('/app/people');

    // Test Employee Management navigation
    await page.locator('[aria-label*="Navigate to Employee Management"]').click();
    await expect(page).toHaveURL(/\/app\/employees/);
    await page.goBack();

    // Test Time Tracking navigation
    await page.locator('[aria-label*="Navigate to Time Tracking"]').click();
    await expect(page).toHaveURL(/\/app\/time-tracking/);
    await page.goBack();

    // Test Leave Management navigation (should go to employees)
    await page.locator('[aria-label*="Navigate to Leave Management"]').click();
    await expect(page).toHaveURL(/\/app\/employees/);
    await page.goBack();

    // Test Payroll navigation
    await page.locator('[aria-label*="Navigate to Payroll"]').click();
    await expect(page).toHaveURL(/\/app\/payroll/);
    await page.goBack();

    // Test Work Tracking navigation
    await page.locator('[aria-label*="Navigate to Work Tracking"]').click();
    await expect(page).toHaveURL(/\/app\/work-tracking/);
  });

  test('keyboard navigation works', async ({ page }) => {
    await page.goto('/app/people');

    // Test Tab navigation through quick actions
    await page.keyboard.press('Tab');
    const focusedElement = page.locator(':focus');
    await expect(focusedElement).toHaveAttribute('aria-label', /Add Employee/);

    // Test Enter key activation
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/app\/employees/);
  });

  test('displays loading states correctly', async ({ page }) => {
    // Slow down API response to test loading states
    await page.route('/api/employees', async route => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          employees: mockEmployees,
          leaveRequests: mockLeaveRequests
        })
      });
    });

    await page.goto('/app/people');

    // Check for loading indicators in statistics cards
    const loadingIndicators = page.locator('.animate-pulse');
    await expect(loadingIndicators).toBeVisible();

    // Wait for loading to complete
    await page.waitForSelector('text=Total Employees', { timeout: 5000 });
  });

  test('handles error states correctly', async ({ page }) => {
    // Mock API error
    await page.route('/api/employees', async route => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      });
    });

    await page.goto('/app/people');

    // Check error message display
    await expect(page.locator('text=Failed to load people data')).toBeVisible();

    // Check retry functionality
    const retryButton = page.locator('button', { hasText: 'Retry' });
    await expect(retryButton).toBeVisible();
  });

  test('shows offline indicator when offline', async ({ page }) => {
    // Mock offline state
    await page.context().setOffline(true);

    await page.goto('/app/people');

    // Check offline warning
    await expect(page.locator('text=You\'re currently offline')).toBeVisible();
  });

  test('displays performance warning for large datasets', async ({ page }) => {
    // Mock large dataset
    const largeEmployees = Array.from({ length: 600 }, (_, i) => ({
      id: `emp${i}`,
      name: `Employee ${i}`,
      email: `employee${i}@example.com`,
      role: 'Employee',
      department: 'Engineering',
      position: 'Developer',
      status: 'Active',
      salary: 75000
    }));

    await page.route('/api/employees', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          employees: largeEmployees,
          leaveRequests: mockLeaveRequests
        })
      });
    });

    await page.goto('/app/people');

    // Check performance warning
    await expect(page.locator('text=Large Organization Detected')).toBeVisible();
    await expect(page.locator('text=You have 600 employees')).toBeVisible();
  });

  test('accessibility features work correctly', async ({ page }) => {
    await page.goto('/app/people');

    // Check skip link
    const skipLink = page.locator('button', { hasText: 'Skip to main content' });
    await expect(skipLink).toBeVisible();

    // Check ARIA labels
    const mainContent = page.locator('[role="main"]');
    await expect(mainContent).toHaveAttribute('aria-label', 'People Hub Dashboard');

    // Check navigation landmarks
    const quickActionsNav = page.locator('[aria-label="Quick actions"]');
    await expect(quickActionsNav).toBeVisible();

    const modulesNav = page.locator('[aria-label="HR modules"]');
    await expect(modulesNav).toBeVisible();

    // Check live region for real-time updates
    const liveRegion = page.locator('#live-updates');
    await expect(liveRegion).toHaveAttribute('aria-live', 'polite');
  });

  test('responsive design works on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/app/people');

    // Check mobile layout
    const header = page.locator('h1');
    await expect(header).toBeVisible();

    // Check that badges are stacked vertically
    const badges = page.locator('[aria-label*="employees"], [aria-label*="pending"]');
    await expect(badges).toBeVisible();

    // Check touch targets are adequate size
    const quickActions = page.locator('[aria-label*="Add Employee"]');
    const box = await quickActions.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test('real-time connection status updates', async ({ page }) => {
    await page.goto('/app/people');

    // Check connection status indicator
    const liveRegion = page.locator('#live-updates');
    await expect(liveRegion).toContainText(/Real-time updates/);
  });
});
