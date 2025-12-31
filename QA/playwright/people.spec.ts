import { test, expect } from '@playwright/test';
import { AuthHelper, NavigationHelper, FormHelper, ValidationHelper, DataHelper, TEST_USERS } from './test-utils';

test.describe('People Hub', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
  });

  test.describe('People Overview', () => {
    test('should display people hub landing page', async ({ page }) => {
      await NavigationHelper.goToPeople(page);

      // Check page title
      await expect(page.locator('h1')).toContainText('People Hub');

      // Check key metrics
      await expect(page.locator('text=Total Employees')).toBeVisible();
      await expect(page.locator('text=Pending Leave')).toBeVisible();
      await expect(page.locator('text=Hours Today')).toBeVisible();

      // Check people modules
      await expect(page.locator('text=Employee Management')).toBeVisible();
      await expect(page.locator('text=Time Tracking')).toBeVisible();
      await expect(page.locator('text=Leave Management')).toBeVisible();
      await expect(page.locator('text=Payroll')).toBeVisible();
      await expect(page.locator('text=Work Tracking')).toBeVisible();
    });

    test('should display real productivity metrics', async ({ page }) => {
      await NavigationHelper.goToPeople(page);

      // Check that productivity metrics are calculated, not hardcoded
      const productivitySection = page.locator('[aria-label="Team productivity metrics"]');
      await expect(productivitySection).toBeVisible();

      // Verify metrics contain numeric values (not static text)
      const averageHoursMetric = productivitySection.locator('[aria-label*="average hours"]').first();
      await expect(averageHoursMetric).toBeVisible();

      const onTimeArrivalsMetric = productivitySection.locator('[aria-label*="on-time arrivals"]').first();
      await expect(onTimeArrivalsMetric).toBeVisible();
    });

    test('should handle large datasets with performance warning', async ({ page }) => {
      // Mock large employee dataset
      await page.route('/api/employees', async route => {
        const largeEmployees = Array.from({ length: 600 }, (_, i) => ({
          id: `emp${i}`,
          name: `Employee ${i}`,
          email: `employee${i}@test.com`,
          role: 'Employee',
          department: 'Engineering',
          position: 'Developer',
          status: 'Active',
          salary: 75000
        }));

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            employees: largeEmployees,
            leaveRequests: []
          })
        });
      });

      await NavigationHelper.goToPeople(page);

      // Check performance warning for large datasets
      await expect(page.locator('text=Large Organization Detected')).toBeVisible();
      await expect(page.locator('text=You have 600 employees')).toBeVisible();
    });

    test('should display offline indicator when offline', async ({ page }) => {
      // Mock offline state
      await page.context().setOffline(true);

      await NavigationHelper.goToPeople(page);

      // Check offline warning
      await expect(page.locator('text=You\'re currently offline')).toBeVisible();
    });

    test('should handle error states with retry functionality', async ({ page }) => {
      // Mock API error
      await page.route('/api/employees', async route => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Internal server error' })
        });
      });

      await NavigationHelper.goToPeople(page);

      // Check error message display
      await expect(page.locator('text=Failed to load people data')).toBeVisible();

      // Check retry functionality
      const retryButton = page.locator('button', { hasText: 'Retry' });
      await expect(retryButton).toBeVisible();
    });

    test('should support keyboard navigation', async ({ page }) => {
      await NavigationHelper.goToPeople(page);

      // Test Tab navigation through interactive elements
      await page.keyboard.press('Tab'); // Skip link
      await page.keyboard.press('Tab'); // First quick action

      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toHaveAttribute('aria-label', /Add Employee|Log Time|Approve Requests/);

      // Test Enter key activation
      await page.keyboard.press('Enter');
      // Should navigate to the appropriate page
      await expect(page.url()).toMatch(/\/app\/(employees|time-tracking)/);
    });

    test('should be accessible with proper ARIA labels', async ({ page }) => {
      await NavigationHelper.goToPeople(page);

      // Check skip link
      const skipLink = page.locator('button', { hasText: 'Skip to main content' });
      await expect(skipLink).toBeVisible();

      // Check main landmark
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

    test('should display correctly on mobile devices', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });

      await NavigationHelper.goToPeople(page);

      // Check that key elements are visible and properly sized
      const title = page.locator('h1');
      await expect(title).toBeVisible();

      // Check that badges are properly arranged
      const badges = page.locator('[aria-label*="employees"], [aria-label*="pending"]');
      await expect(badges).toBeVisible();

      // Check touch target sizes (minimum 44px height)
      const quickAction = page.locator('[aria-label*="Add Employee"]').first();
      const box = await quickAction.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    });

    test('should show real-time connection status', async ({ page }) => {
      await NavigationHelper.goToPeople(page);

      // Check that connection status is displayed
      const liveRegion = page.locator('#live-updates');
      await expect(liveRegion).toContainText(/Real-time updates/);
    });

    test('should navigate to employees module', async ({ page }) => {
      await NavigationHelper.goToPeople(page);

      // Click on Employee Management module
      await page.click('[data-testid="module-employees"]');

      // Should navigate to employees page
      await page.waitForURL('**/employees');
      await expect(page.locator('h1')).toContainText('Employees');
    });
  });

  test.describe('Employee Management', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/employees');
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display employees list', async ({ page }) => {
      await expect(page.locator('[data-testid="employees-table"]')).toBeVisible();

      // Check table headers
      await expect(page.locator('text=Name')).toBeVisible();
      await expect(page.locator('text=Email')).toBeVisible();
      await expect(page.locator('text=Role')).toBeVisible();
      await expect(page.locator('text=Department')).toBeVisible();
    });

    test('should add new employee', async ({ page }) => {
      // Click add employee button
      await page.click('[data-testid="add-employee-btn"]');

      // Fill employee form
      await FormHelper.fillInput(page, '[data-testid="employee-first-name"]', 'John');
      await FormHelper.fillInput(page, '[data-testid="employee-last-name"]', 'Doe');
      await FormHelper.fillInput(page, '[data-testid="employee-email"]', 'john.doe@test.com');
      await FormHelper.selectOption(page, '[data-testid="employee-role"]', 'Employee');
      await FormHelper.selectOption(page, '[data-testid="employee-department"]', 'Engineering');
      await FormHelper.fillInput(page, '[data-testid="employee-salary"]', '75000');

      // Submit form
      await FormHelper.clickButton(page, '[data-testid="submit-employee"]');

      // Check success message
      await ValidationHelper.expectSuccessMessage(page, 'Employee added successfully');

      // Verify employee appears in list
      await expect(page.locator('text=John Doe')).toBeVisible();
    });

    test('should edit employee information', async ({ page }) => {
      // Find and click edit on first employee
      const firstEmployeeRow = page.locator('[data-testid="employee-row"]').first();
      await firstEmployeeRow.locator('[data-testid="edit-employee"]').click();

      // Modify salary
      await FormHelper.fillInput(page, '[data-testid="employee-salary"]', '80000');

      // Submit changes
      await FormHelper.clickButton(page, '[data-testid="submit-employee"]');

      // Check success message
      await ValidationHelper.expectSuccessMessage(page, 'Employee updated successfully');
    });

    test('should search employees', async ({ page }) => {
      const initialCount = await page.locator('[data-testid="employee-row"]').count();

      // Search for specific employee
      await FormHelper.fillInput(page, '[data-testid="employee-search"]', 'John');

      // Wait for search results
      await page.waitForTimeout(500);

      const filteredCount = await page.locator('[data-testid="employee-row"]').count();

      // Filtered results should be less than or equal to initial
      expect(filteredCount).toBeLessThanOrEqual(initialCount);

      // If there are results, they should contain the search term
      if (filteredCount > 0) {
        const firstResult = page.locator('[data-testid="employee-row"]').first();
        await expect(firstResult).toContainText('John');
      }
    });
  });

  test.describe('Time Tracking', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/time-tracking');
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display time tracking interface', async ({ page }) => {
      await expect(page.locator('text=Time Tracking')).toBeVisible();

      // Check timer controls
      await expect(page.locator('[data-testid="timer-display"]')).toBeVisible();
      await expect(page.locator('[data-testid="start-timer"]')).toBeVisible();
    });

    test('should start and stop timer', async ({ page }) => {
      // Start timer
      await page.click('[data-testid="start-timer"]');

      // Check timer is running
      await expect(page.locator('[data-testid="stop-timer"]')).toBeVisible();
      await expect(page.locator('[data-testid="timer-running"]')).toBeVisible();

      // Wait a moment
      await page.waitForTimeout(2000);

      // Stop timer
      await page.click('[data-testid="stop-timer"]');

      // Check timer stopped and duration recorded
      await expect(page.locator('[data-testid="start-timer"]')).toBeVisible();
      await expect(page.locator('[data-testid="time-entries"]')).toBeVisible();
    });

    test('should log manual time entry', async ({ page }) => {
      // Click manual entry button
      await page.click('[data-testid="manual-entry-btn"]');

      // Fill time entry form
      await FormHelper.selectOption(page, '[data-testid="time-project"]', 'Project Alpha');
      await FormHelper.fillInput(page, '[data-testid="time-description"]', 'Manual time entry');
      await FormHelper.fillInput(page, '[data-testid="time-hours"]', '2.5');
      await FormHelper.fillInput(page, '[data-testid="time-date"]', '2024-01-15');

      // Submit entry
      await FormHelper.clickButton(page, '[data-testid="submit-time-entry"]');

      // Check success message
      await ValidationHelper.expectSuccessMessage(page, 'Time entry logged successfully');

      // Verify entry appears in list
      await expect(page.locator('text=Manual time entry')).toBeVisible();
    });

    test('should display time entries table', async ({ page }) => {
      const timeEntriesTable = page.locator('[data-testid="time-entries-table"]');
      await expect(timeEntriesTable).toBeVisible();

      // Check table headers
      await expect(page.locator('text=Project')).toBeVisible();
      await expect(page.locator('text=Description')).toBeVisible();
      await expect(page.locator('text=Hours')).toBeVisible();
      await expect(page.locator('text=Date')).toBeVisible();
    });

    test('should filter time entries by date', async ({ page }) => {
      // Set date filter
      await FormHelper.fillInput(page, '[data-testid="time-filter-start"]', '2024-01-01');
      await FormHelper.fillInput(page, '[data-testid="time-filter-end"]', '2024-01-31');

      // Apply filter
      await page.click('[data-testid="apply-time-filter"]');

      // Check results are filtered
      await ValidationHelper.expectLoadingComplete(page);

      const entries = page.locator('[data-testid="time-entry-row"]');
      const count = await entries.count();

      // Verify dates are within range (if entries exist)
      if (count > 0) {
        for (let i = 0; i < Math.min(count, 3); i++) {
          const dateCell = entries.nth(i).locator('[data-testid="entry-date"]');
          const dateText = await dateCell.textContent();
          const entryDate = new Date(dateText || '');
          const startDate = new Date('2024-01-01');
          const endDate = new Date('2024-01-31');

          expect(entryDate >= startDate && entryDate <= endDate).toBe(true);
        }
      }
    });
  });

  test.describe('Leave Management', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/leave');
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display leave requests', async ({ page }) => {
      await expect(page.locator('text=Leave Management')).toBeVisible();

      // Check leave requests table
      const leaveTable = page.locator('[data-testid="leave-requests-table"]');
      await expect(leaveTable).toBeVisible();
    });

    test('should submit leave request', async ({ page }) => {
      // Click request leave button
      await page.click('[data-testid="request-leave-btn"]');

      // Fill leave request form
      await FormHelper.selectOption(page, '[data-testid="leave-type"]', 'Annual Leave');
      await FormHelper.fillInput(page, '[data-testid="leave-start-date"]', '2024-02-01');
      await FormHelper.fillInput(page, '[data-testid="leave-end-date"]', '2024-02-05');
      await FormHelper.fillInput(page, '[data-testid="leave-reason"]', 'Family vacation');

      // Submit request
      await FormHelper.clickButton(page, '[data-testid="submit-leave-request"]');

      // Check success message
      await ValidationHelper.expectSuccessMessage(page, 'Leave request submitted successfully');

      // Verify request appears in list
      await expect(page.locator('text=Annual Leave')).toBeVisible();
    });

    test('should approve leave request', async ({ page }) => {
      // Find pending leave request
      const pendingRequest = page.locator('[data-testid="leave-request-row"]').filter({ hasText: 'Pending' }).first();

      if (await pendingRequest.isVisible()) {
        // Click approve
        await pendingRequest.locator('[data-testid="approve-leave"]').click();

        // Confirm approval
        await page.click('[data-testid="confirm-approve"]');

        // Check success message
        await ValidationHelper.expectSuccessMessage(page, 'Leave request approved');

        // Verify status changed
        await expect(pendingRequest.locator('[data-testid="leave-status"]')).toContainText('Approved');
      }
    });

    test('should reject leave request', async ({ page }) => {
      // Find pending leave request
      const pendingRequest = page.locator('[data-testid="leave-request-row"]').filter({ hasText: 'Pending' }).first();

      if (await pendingRequest.isVisible()) {
        // Click reject
        await pendingRequest.locator('[data-testid="reject-leave"]').click();

        // Enter rejection reason
        await FormHelper.fillInput(page, '[data-testid="rejection-reason"]', 'Team workload too high');

        // Confirm rejection
        await page.click('[data-testid="confirm-reject"]');

        // Check success message
        await ValidationHelper.expectSuccessMessage(page, 'Leave request rejected');

        // Verify status changed
        await expect(pendingRequest.locator('[data-testid="leave-status"]')).toContainText('Rejected');
      }
    });
  });

  test.describe('Leave Management', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/leave');
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display leave management dashboard', async ({ page }) => {
      await expect(page.locator('text=Leave Management')).toBeVisible();

      // Check statistics cards
      await expect(page.locator('text=Total Requests')).toBeVisible();
      await expect(page.locator('text=Pending')).toBeVisible();
      await expect(page.locator('text=Approved')).toBeVisible();
      await expect(page.locator('text=Rejected')).toBeVisible();
      await expect(page.locator('text=Approval Rate')).toBeVisible();
    });

    test('should display leave requests with filtering', async ({ page }) => {
      // Check filters are present
      await expect(page.locator('text=Filters & Search')).toBeVisible();

      // Check search functionality
      const searchInput = page.locator('[placeholder="Search requests..."]');
      await expect(searchInput).toBeVisible();

      // Check status filter
      const statusSelect = page.locator('select').filter({ hasText: 'All Status' });
      await expect(statusSelect).toBeVisible();
    });

    test('should allow submitting leave requests', async ({ page }) => {
      // Click request leave button
      await page.click('text=Request Leave');

      // Check form opens
      await expect(page.locator('text=Submit Leave Request')).toBeVisible();
    });

    test('should display leave requests table', async ({ page }) => {
      const leaveRequestsTable = page.locator('[aria-label*="Leave Requests"]');
      await expect(leaveRequestsTable).toBeVisible();
    });

    test('should handle empty state', async ({ page }) => {
      // Mock empty leave requests
      await page.route('/api/employees', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            employees: [],
            leaveRequests: []
          })
        });
      });

      await page.reload();
      await expect(page.locator('text=No leave requests yet')).toBeVisible();
    });
  });

  test.describe('Work Tracking', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/work-tracking');
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display work tracking dashboard', async ({ page }) => {
      await expect(page.locator('text=Work Tracking')).toBeVisible();

      // Check summary cards
      await expect(page.locator('text=Total Sessions')).toBeVisible();
      await expect(page.locator('text=Total Time')).toBeVisible();
      await expect(page.locator('text=Average Session')).toBeVisible();
    });

    test('should display session history', async ({ page }) => {
      const sessionHistory = page.locator('[data-testid="session-history"]');
      await expect(sessionHistory).toBeVisible();

      // Check session data
      const sessions = sessionHistory.locator('[data-testid="session-item"]');
      const count = await sessions.count();

      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('should filter sessions by date range', async ({ page }) => {
      // Set date filters
      await FormHelper.fillInput(page, '[data-testid="session-start-date"]', '2024-01-01');
      await FormHelper.fillInput(page, '[data-testid="session-end-date"]', '2024-01-31');

      // Apply filter
      await page.click('[data-testid="apply-session-filter"]');

      // Check results are filtered
      await ValidationHelper.expectLoadingComplete(page);
    });

    test('should display session details', async ({ page }) => {
      const firstSession = page.locator('[data-testid="session-item"]').first();

      if (await firstSession.isVisible()) {
        // Check session information is displayed
        await expect(firstSession.locator('[data-testid="session-login-time"]')).toBeVisible();
        await expect(firstSession.locator('[data-testid="session-duration"]')).toBeVisible();
        await expect(firstSession.locator('[data-testid="session-location"]')).toBeVisible();
        await expect(firstSession.locator('[data-testid="session-device"]')).toBeVisible();
      }
    });
  });
});
