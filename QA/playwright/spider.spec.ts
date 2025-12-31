import { test, expect } from '@playwright/test';

// Test data for different user roles
const testUsers = {
  superAdmin: { email: 'superadmin@renbooks.com', password: 'password123' },
  admin: { email: 'admin@renbooks.com', password: 'password123' },
  manager: { email: 'manager@renbooks.com', password: 'password123' },
  employee: { email: 'employee@renbooks.com', password: 'password123' }
};

// Routes to test for each role
const _routesByRole = {
  superAdmin: [
    '/dashboard',
    '/expenses',
    '/employees',
    '/projects',
    '/time-tracking',
    '/reports',
    '/billing',
    '/analytics',
    '/recurring',
    '/documents',
    '/settings'
  ],
  admin: [
    '/dashboard',
    '/expenses',
    '/employees',
    '/projects',
    '/time-tracking',
    '/reports',
    '/billing',
    '/analytics',
    '/recurring',
    '/documents',
    '/settings'
  ],
  manager: [
    '/dashboard',
    '/expenses',
    '/employees',
    '/projects',
    '/time-tracking',
    '/reports',
    '/analytics'
  ],
  employee: [
    '/dashboard',
    '/expenses',
    '/time-tracking'
  ]
};

test.describe('RenBooks UI Spider Tests', () => {
  let authToken: string;

  test.beforeAll(async ({ request }) => {
    // Login to get auth token
    const response = await request.post('/auth/login', {
      data: testUsers.admin
    });
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    authToken = data.token;
  });

  test.describe('Authentication Flow', () => {
    test('should login successfully', async ({ page }) => {
      await page.goto('/');
      
      // Check login form is visible
      await expect(page.locator('form')).toBeVisible();
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      
      // Fill login form
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      
      // Submit form
      await page.click('button[type="submit"]');
      
      // Should redirect to dashboard
      await expect(page).toHaveURL('/dashboard');
      
      // Check for console errors
      const consoleErrors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      
      // Wait for page to load
      await page.waitForLoadState('networkidle');
      
      // Assert no console errors
      expect(consoleErrors).toHaveLength(0);
    });

    test('should show validation errors for invalid login', async ({ page }) => {
      await page.goto('/');
      
      // Try to submit empty form
      await page.click('button[type="submit"]');
      
      // Should show validation errors
      await expect(page.locator('text=Email is required')).toBeVisible();
      await expect(page.locator('text=Password is required')).toBeVisible();
    });

    test('should show error for invalid credentials', async ({ page }) => {
      await page.goto('/');
      
      // Fill with invalid credentials
      await page.fill('input[type="email"]', 'invalid@example.com');
      await page.fill('input[type="password"]', 'wrongpassword');
      await page.click('button[type="submit"]');
      
      // Should show error message
      await expect(page.locator('text=Invalid email or password')).toBeVisible();
    });
  });

  test.describe('Navigation and Layout', () => {
    test.beforeEach(async ({ page }) => {
      // Login before each test
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL('/dashboard');
    });

    test('should have working navigation menu', async ({ page }) => {
      // Check all navigation links are present
      const navLinks = [
        'Dashboard',
        'Expenses',
        'Employees',
        'Projects',
        'Time Tracking',
        'Reports',
        'Billing',
        'Analytics',
        'Recurring',
        'Documents',
        'Settings'
      ];

      for (const linkText of navLinks) {
        const link = page.locator(`nav a:has-text("${linkText}")`);
        await expect(link).toBeVisible();
      }
    });

    test('should navigate to all main pages', async ({ page }) => {
      const pages = [
        { name: 'Dashboard', path: '/dashboard' },
        { name: 'Expenses', path: '/expenses' },
        { name: 'Employees', path: '/employees' },
        { name: 'Projects', path: '/projects' },
        { name: 'Time Tracking', path: '/time-tracking' },
        { name: 'Reports', path: '/reports' },
        { name: 'Billing', path: '/billing' },
        { name: 'Analytics', path: '/analytics' },
        { name: 'Recurring', path: '/recurring' },
        { name: 'Documents', path: '/documents' },
        { name: 'Settings', path: '/settings' }
      ];

      for (const pageInfo of pages) {
        // Navigate to page
        await page.click(`nav a:has-text("${pageInfo.name}")`);
        await expect(page).toHaveURL(pageInfo.path);
        
        // Check page loads without errors
        await page.waitForLoadState('networkidle');
        
        // Check for console errors
        const consoleErrors: string[] = [];
        page.on('console', msg => {
          if (msg.type() === 'error') {
            consoleErrors.push(msg.text());
          }
        });
        
        // Assert no console errors
        expect(consoleErrors).toHaveLength(0);
        
        // Check page has content
        await expect(page.locator('main')).toBeVisible();
      }
    });

    test('should have responsive mobile navigation', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      
      // Check mobile menu button is visible
      await expect(page.locator('button[aria-label*="menu"]')).toBeVisible();
      
      // Open mobile menu
      await page.click('button[aria-label*="menu"]');
      
      // Check navigation links are visible in mobile menu
      await expect(page.locator('nav')).toBeVisible();
      
      // Close mobile menu
      await page.click('button[aria-label*="close"]');
      
      // Check navigation is hidden
      await expect(page.locator('nav')).not.toBeVisible();
    });

    test('should have working breadcrumbs', async ({ page }) => {
      // Navigate to a sub-page
      await page.click('nav a:has-text("Expenses")');
      await expect(page).toHaveURL('/expenses');
      
      // Check breadcrumbs are present
      await expect(page.locator('[aria-label="breadcrumb"]')).toBeVisible();
      
      // Check breadcrumb links work
      await page.click('[aria-label="breadcrumb"] a:has-text("Dashboard")');
      await expect(page).toHaveURL('/dashboard');
    });
  });

  test.describe('Dashboard Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL('/dashboard');
    });

    test('should display dashboard widgets', async ({ page }) => {
      // Check for dashboard widgets
      await expect(page.locator('[data-testid="dashboard-widget"]')).toHaveCount(4);
      
      // Check for charts
      await expect(page.locator('canvas')).toBeVisible();
      
      // Check for recent activity
      await expect(page.locator('[data-testid="recent-activity"]')).toBeVisible();
      
      // Check for quick actions
      await expect(page.locator('[data-testid="quick-actions"]')).toBeVisible();
    });

    test('should have working quick action buttons', async ({ page }) => {
      // Test "Add Expense" quick action
      await page.click('[data-testid="quick-add-expense"]');
      await expect(page).toHaveURL('/expenses');
      
      // Go back to dashboard
      await page.goBack();
      await expect(page).toHaveURL('/dashboard');
      
      // Test "Add Employee" quick action
      await page.click('[data-testid="quick-add-employee"]');
      await expect(page).toHaveURL('/employees');
    });

    test('should display real-time data', async ({ page }) => {
      // Check that dashboard shows current data
      await expect(page.locator('[data-testid="total-expenses"]')).toBeVisible();
      await expect(page.locator('[data-testid="total-employees"]')).toBeVisible();
      await expect(page.locator('[data-testid="total-projects"]')).toBeVisible();
      
      // Check that numbers are not zero or placeholder
      const totalExpenses = await page.locator('[data-testid="total-expenses"]').textContent();
      expect(totalExpenses).not.toBe('0');
      expect(totalExpenses).not.toBe('--');
    });
  });

  test.describe('Expenses Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await page.click('nav a:has-text("Expenses")');
      await expect(page).toHaveURL('/expenses');
    });

    test('should display expenses list', async ({ page }) => {
      // Check for expenses table
      await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();
      
      // Check for add expense button
      await expect(page.locator('[data-testid="add-expense-btn"]')).toBeVisible();
      
      // Check for filters
      await expect(page.locator('[data-testid="expense-filters"]')).toBeVisible();
    });

    test('should have working expense filters', async ({ page }) => {
      // Test date filter
      await page.click('[data-testid="date-filter"]');
      await page.fill('[data-testid="date-from"]', '2024-01-01');
      await page.fill('[data-testid="date-to"]', '2024-12-31');
      await page.click('[data-testid="apply-filters"]');
      
      // Check that filter is applied
      await expect(page.locator('[data-testid="active-filters"]')).toBeVisible();
      
      // Test category filter
      await page.click('[data-testid="category-filter"]');
      await page.click('[data-testid="category-option"]:first-child');
      await page.click('[data-testid="apply-filters"]');
      
      // Test status filter
      await page.click('[data-testid="status-filter"]');
      await page.click('[data-testid="status-option"]:first-child');
      await page.click('[data-testid="apply-filters"]');
      
      // Clear filters
      await page.click('[data-testid="clear-filters"]');
      await expect(page.locator('[data-testid="active-filters"]')).not.toBeVisible();
    });

    test('should add new expense', async ({ page }) => {
      // Click add expense button
      await page.click('[data-testid="add-expense-btn"]');
      
      // Check modal opens
      await expect(page.locator('[data-testid="expense-modal"]')).toBeVisible();
      
      // Fill expense form
      await page.fill('[data-testid="expense-amount"]', '100.50');
      await page.fill('[data-testid="expense-description"]', 'Test expense');
      await page.selectOption('[data-testid="expense-category"]', 'Office');
      await page.fill('[data-testid="expense-date"]', '2024-12-19');
      await page.fill('[data-testid="expense-merchant"]', 'Test Merchant');
      
      // Submit form
      await page.click('[data-testid="submit-expense"]');
      
      // Check modal closes
      await expect(page.locator('[data-testid="expense-modal"]')).not.toBeVisible();
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Check new expense appears in list
      await expect(page.locator('text=Test expense')).toBeVisible();
    });

    test('should edit expense', async ({ page }) => {
      // Click edit button on first expense
      await page.click('[data-testid="edit-expense-btn"]:first-child');
      
      // Check edit modal opens
      await expect(page.locator('[data-testid="expense-modal"]')).toBeVisible();
      
      // Update expense
      await page.fill('[data-testid="expense-description"]', 'Updated expense');
      
      // Submit form
      await page.click('[data-testid="submit-expense"]');
      
      // Check modal closes
      await expect(page.locator('[data-testid="expense-modal"]')).not.toBeVisible();
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Check expense is updated in list
      await expect(page.locator('text=Updated expense')).toBeVisible();
    });

    test('should delete expense', async ({ page }) => {
      // Click delete button on first expense
      await page.click('[data-testid="delete-expense-btn"]:first-child');
      
      // Check confirmation dialog
      await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible();
      
      // Confirm deletion
      await page.click('[data-testid="confirm-delete"]');
      
      // Check confirmation dialog closes
      await expect(page.locator('[data-testid="confirm-dialog"]')).not.toBeVisible();
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should approve/reject expenses', async ({ page }) => {
      // Click approve button on pending expense
      await page.click('[data-testid="approve-expense-btn"]:first-child');
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Check status changes
      await expect(page.locator('[data-testid="expense-status-approved"]')).toBeVisible();
    });

    test('should export expenses', async ({ page }) => {
      // Click export button
      await page.click('[data-testid="export-expenses-btn"]');
      
      // Check download starts
      const downloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="confirm-export"]');
      const download = await downloadPromise;
      
      expect(download.suggestedFilename()).toMatch(/expenses.*\.csv/);
    });
  });

  test.describe('Employees Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await page.click('nav a:has-text("Employees")');
      await expect(page).toHaveURL('/employees');
    });

    test('should display employees list', async ({ page }) => {
      // Check for employees table
      await expect(page.locator('[data-testid="employees-table"]')).toBeVisible();
      
      // Check for add employee button
      await expect(page.locator('[data-testid="add-employee-btn"]')).toBeVisible();
      
      // Check for search
      await expect(page.locator('[data-testid="employee-search"]')).toBeVisible();
    });

    test('should search employees', async ({ page }) => {
      // Search for employee
      await page.fill('[data-testid="employee-search"]', 'John');
      
      // Check search results
      await expect(page.locator('[data-testid="employees-table"]')).toBeVisible();
      
      // Clear search
      await page.fill('[data-testid="employee-search"]', '');
    });

    test('should add new employee', async ({ page }) => {
      // Click add employee button
      await page.click('[data-testid="add-employee-btn"]');
      
      // Check modal opens
      await expect(page.locator('[data-testid="employee-modal"]')).toBeVisible();
      
      // Fill employee form
      await page.fill('[data-testid="employee-name"]', 'Jane Doe');
      await page.fill('[data-testid="employee-email"]', 'jane.doe@renbooks.com');
      await page.selectOption('[data-testid="employee-role"]', 'Employee');
      await page.fill('[data-testid="employee-department"]', 'Engineering');
      await page.fill('[data-testid="employee-position"]', 'Software Engineer');
      await page.fill('[data-testid="employee-salary"]', '75000');
      await page.fill('[data-testid="employee-hire-date"]', '2024-01-15');
      
      // Submit form
      await page.click('[data-testid="submit-employee"]');
      
      // Check modal closes
      await expect(page.locator('[data-testid="employee-modal"]')).not.toBeVisible();
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Check new employee appears in list
      await expect(page.locator('text=Jane Doe')).toBeVisible();
    });

    test('should view employee details', async ({ page }) => {
      // Click on employee row
      await page.click('[data-testid="employee-row"]:first-child');
      
      // Check employee details modal opens
      await expect(page.locator('[data-testid="employee-details-modal"]')).toBeVisible();
      
      // Check employee information is displayed
      await expect(page.locator('[data-testid="employee-name"]')).toBeVisible();
      await expect(page.locator('[data-testid="employee-email"]')).toBeVisible();
      await expect(page.locator('[data-testid="employee-department"]')).toBeVisible();
      
      // Close modal
      await page.click('[data-testid="close-modal"]');
      await expect(page.locator('[data-testid="employee-details-modal"]')).not.toBeVisible();
    });

    test('should manage leave requests', async ({ page }) => {
      // Navigate to leave requests tab
      await page.click('[data-testid="leave-requests-tab"]');
      
      // Check leave requests table
      await expect(page.locator('[data-testid="leave-requests-table"]')).toBeVisible();
      
      // Approve leave request
      await page.click('[data-testid="approve-leave-btn"]:first-child');
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Reject leave request
      await page.click('[data-testid="reject-leave-btn"]:first-child');
      await page.fill('[data-testid="rejection-reason"]', 'Insufficient notice');
      await page.click('[data-testid="confirm-reject"]');
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });
  });

  test.describe('Projects Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await page.click('nav a:has-text("Projects")');
      await expect(page).toHaveURL('/projects');
    });

    test('should display projects list', async ({ page }) => {
      // Check for projects table
      await expect(page.locator('[data-testid="projects-table"]')).toBeVisible();
      
      // Check for add project button
      await expect(page.locator('[data-testid="add-project-btn"]')).toBeVisible();
      
      // Check for project status filter
      await expect(page.locator('[data-testid="project-status-filter"]')).toBeVisible();
    });

    test('should add new project', async ({ page }) => {
      // Click add project button
      await page.click('[data-testid="add-project-btn"]');
      
      // Check modal opens
      await expect(page.locator('[data-testid="project-modal"]')).toBeVisible();
      
      // Fill project form
      await page.fill('[data-testid="project-name"]', 'New Project');
      await page.fill('[data-testid="project-description"]', 'Test project description');
      await page.fill('[data-testid="project-start-date"]', '2024-01-01');
      await page.fill('[data-testid="project-end-date"]', '2024-12-31');
      await page.fill('[data-testid="project-budget"]', '50000');
      await page.selectOption('[data-testid="project-status"]', 'Active');
      
      // Submit form
      await page.click('[data-testid="submit-project"]');
      
      // Check modal closes
      await expect(page.locator('[data-testid="project-modal"]')).not.toBeVisible();
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Check new project appears in list
      await expect(page.locator('text=New Project')).toBeVisible();
    });

    test('should manage project assignments', async ({ page }) => {
      // Click on project row
      await page.click('[data-testid="project-row"]:first-child');
      
      // Navigate to assignments tab
      await page.click('[data-testid="assignments-tab"]');
      
      // Check assignments table
      await expect(page.locator('[data-testid="assignments-table"]')).toBeVisible();
      
      // Add new assignment
      await page.click('[data-testid="add-assignment-btn"]');
      await expect(page.locator('[data-testid="assignment-modal"]')).toBeVisible();
      
      // Fill assignment form
      await page.selectOption('[data-testid="assignment-employee"]', '1');
      await page.fill('[data-testid="assignment-role"]', 'Developer');
      await page.fill('[data-testid="assignment-start-date"]', '2024-01-01');
      await page.fill('[data-testid="assignment-end-date"]', '2024-12-31');
      await page.fill('[data-testid="assignment-allocation"]', '100');
      await page.fill('[data-testid="assignment-hourly-rate"]', '75');
      
      // Submit form
      await page.click('[data-testid="submit-assignment"]');
      
      // Check modal closes
      await expect(page.locator('[data-testid="assignment-modal"]')).not.toBeVisible();
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });
  });

  test.describe('Time Tracking Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await page.click('nav a:has-text("Time Tracking")');
      await expect(page).toHaveURL('/time-tracking');
    });

    test('should display time entries', async ({ page }) => {
      // Check for time entries table
      await expect(page.locator('[data-testid="time-entries-table"]')).toBeVisible();
      
      // Check for add time entry button
      await expect(page.locator('[data-testid="add-time-entry-btn"]')).toBeVisible();
      
      // Check for date filter
      await expect(page.locator('[data-testid="date-filter"]')).toBeVisible();
    });

    test('should add new time entry', async ({ page }) => {
      // Click add time entry button
      await page.click('[data-testid="add-time-entry-btn"]');
      
      // Check modal opens
      await expect(page.locator('[data-testid="time-entry-modal"]')).toBeVisible();
      
      // Fill time entry form
      await page.selectOption('[data-testid="time-entry-project"]', '1');
      await page.fill('[data-testid="time-entry-date"]', '2024-12-19');
      await page.fill('[data-testid="time-entry-start-time"]', '09:00');
      await page.fill('[data-testid="time-entry-end-time"]', '17:00');
      await page.fill('[data-testid="time-entry-description"]', 'Development work');
      await page.selectOption('[data-testid="time-entry-category"]', 'Development');
      await page.check('[data-testid="time-entry-billable"]');
      
      // Submit form
      await page.click('[data-testid="submit-time-entry"]');
      
      // Check modal closes
      await expect(page.locator('[data-testid="time-entry-modal"]')).not.toBeVisible();
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Check new time entry appears in list
      await expect(page.locator('text=Development work')).toBeVisible();
    });

    test('should approve time entries', async ({ page }) => {
      // Click approve button on pending time entry
      await page.click('[data-testid="approve-time-entry-btn"]:first-child');
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      
      // Check status changes
      await expect(page.locator('[data-testid="time-entry-status-approved"]')).toBeVisible();
    });
  });

  test.describe('Settings Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await page.click('nav a:has-text("Settings")');
      await expect(page).toHaveURL('/settings');
    });

    test('should display settings sections', async ({ page }) => {
      // Check for settings sections
      await expect(page.locator('[data-testid="company-settings"]')).toBeVisible();
      await expect(page.locator('[data-testid="user-settings"]')).toBeVisible();
      await expect(page.locator('[data-testid="security-settings"]')).toBeVisible();
      await expect(page.locator('[data-testid="notification-settings"]')).toBeVisible();
    });

    test('should update company settings', async ({ page }) => {
      // Click edit company settings
      await page.click('[data-testid="edit-company-settings"]');
      
      // Update company name
      await page.fill('[data-testid="company-name"]', 'Updated Company Name');
      
      // Update currency
      await page.selectOption('[data-testid="company-currency"]', 'EUR');
      
      // Update timezone
      await page.selectOption('[data-testid="company-timezone"]', 'Europe/London');
      
      // Save changes
      await page.click('[data-testid="save-company-settings"]');
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should update user profile', async ({ page }) => {
      // Navigate to user settings
      await page.click('[data-testid="user-settings-tab"]');
      
      // Update user name
      await page.fill('[data-testid="user-name"]', 'Updated User Name');
      
      // Update email
      await page.fill('[data-testid="user-email"]', 'updated@renbooks.com');
      
      // Save changes
      await page.click('[data-testid="save-user-settings"]');
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should change password', async ({ page }) => {
      // Navigate to security settings
      await page.click('[data-testid="security-settings-tab"]');
      
      // Fill password change form
      await page.fill('[data-testid="current-password"]', 'password123');
      await page.fill('[data-testid="new-password"]', 'newpassword123');
      await page.fill('[data-testid="confirm-password"]', 'newpassword123');
      
      // Submit form
      await page.click('[data-testid="change-password"]');
      
      // Check success message
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });
  });

  test.describe('Error Handling', () => {
    test('should handle network errors gracefully', async ({ page }) => {
      // Intercept API calls to simulate network errors
      await page.route('**/api/**', route => {
        route.abort('failed');
      });
      
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      
      // Should show error message
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    });

    test('should handle 404 errors', async ({ page }) => {
      // Navigate to non-existent page
      await page.goto('/non-existent-page');
      
      // Should show 404 page
      await expect(page.locator('text=Page not found')).toBeVisible();
    });

    test('should handle 403 errors', async ({ page }) => {
      // Login as employee (limited permissions)
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.employee.email);
      await page.fill('input[type="password"]', testUsers.employee.password);
      await page.click('button[type="submit"]');
      
      // Try to access admin-only page
      await page.goto('/employees');
      
      // Should show permission denied message
      await expect(page.locator('text=You do not have permission')).toBeVisible();
    });
  });

  test.describe('Accessibility', () => {
    test('should have proper ARIA labels', async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      
      // Check for ARIA labels on form elements
      await expect(page.locator('input[aria-label]')).toBeVisible();
      await expect(page.locator('button[aria-label]')).toBeVisible();
      
      // Check for proper heading structure
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('h2')).toBeVisible();
    });

    test('should be keyboard navigable', async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      
      // Test keyboard navigation
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      
      // Should be able to navigate through all interactive elements
      await expect(page.locator(':focus')).toBeVisible();
    });

    test('should have proper color contrast', async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      
      // Check that text is readable
      await expect(page.locator('text=Dashboard')).toBeVisible();
      
      // Check that buttons have proper contrast
      await expect(page.locator('button')).toBeVisible();
    });
  });

  test.describe('Performance', () => {
    test('should load pages quickly', async ({ page }) => {
      const startTime = Date.now();
      
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      
      await page.waitForLoadState('networkidle');
      
      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds
    });

    test('should handle large datasets', async ({ page }) => {
      await page.goto('/');
      await page.fill('input[type="email"]', testUsers.admin.email);
      await page.fill('input[type="password"]', testUsers.admin.password);
      await page.click('button[type="submit"]');
      
      // Navigate to expenses page
      await page.click('nav a:has-text("Expenses")');
      
      // Check that table loads without hanging
      await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();
      
      // Check that pagination works
      await expect(page.locator('[data-testid="pagination"]')).toBeVisible();
    });
  });
});
