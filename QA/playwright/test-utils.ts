import { Page, BrowserContext, Locator, TestInfo } from '@playwright/test';
import { expect } from '@playwright/test';

/**
 * Test user credentials for different roles and scenarios
 */
export const TEST_USERS = {
  // Primary test users
  SUPER_ADMIN: {
    email: 'superadmin@renbooks.ai',
    password: 'demo123',
    role: 'SuperAdmin',
    companyId: '1',
    permissions: ['*']
  },
  ADMIN: {
    email: 'admin@renbooks.com',
    password: 'demo123',
    role: 'Admin',
    companyId: '1',
    permissions: ['read', 'write', 'manage_users', 'manage_company']
  },
  MANAGER: {
    email: 'manager@test.com',
    password: 'test123456',
    role: 'Manager',
    companyId: '1',
    permissions: ['read', 'write', 'approve_expenses', 'manage_team']
  },
  EMPLOYEE: {
    email: 'employee@test.com',
    password: 'test123456',
    role: 'Employee',
    companyId: '1',
    permissions: ['read', 'write']
  },

  // Additional test users for edge cases
  ACCOUNTANT: {
    email: 'accountant@test.com',
    password: 'test123456',
    role: 'Accountant',
    companyId: '1',
    permissions: ['read', 'write', 'manage_finances']
  },
  AUDITOR: {
    email: 'auditor@test.com',
    password: 'test123456',
    role: 'Auditor',
    companyId: '1',
    permissions: ['read']
  },

  // Multi-company test users
  ADMIN_COMPANY_2: {
    email: 'admin@company2.com',
    password: 'test123456',
    role: 'Admin',
    companyId: '2',
    permissions: ['read', 'write', 'manage_users', 'manage_company']
  },
  EMPLOYEE_COMPANY_2: {
    email: 'employee@company2.com',
    password: 'test123456',
    role: 'Employee',
    companyId: '2',
    permissions: ['read', 'write']
  },

  // Locked/disabled accounts
  LOCKED_USER: {
    email: 'locked@test.com',
    password: 'test123456',
    role: 'Employee',
    companyId: '1',
    status: 'locked'
  },
  DISABLED_USER: {
    email: 'disabled@test.com',
    password: 'test123456',
    role: 'Employee',
    companyId: '1',
    status: 'disabled'
  }
};

/**
 * Test data templates for different entities
 */
export const TEST_DATA = {
  EXPENSE: {
    OFFICE_SUPPLIES: {
      description: 'Office supplies purchase',
      amount: 45.99,
      category: 'Office Supplies',
      date: '2024-01-15',
      merchant: 'Office Depot',
      paymentMethod: 'Corporate Card',
      notes: 'Pens, paper, and printer ink'
    },
    TRAVEL: {
      description: 'Business trip to client',
      amount: 350.00,
      category: 'Travel',
      date: '2024-01-20',
      merchant: 'United Airlines',
      paymentMethod: 'Corporate Card',
      notes: 'Round trip flight to Chicago'
    },
    MEALS: {
      description: 'Team lunch meeting',
      amount: 125.50,
      category: 'Meals',
      date: '2024-01-18',
      merchant: 'Local Restaurant',
      paymentMethod: 'Cash',
      notes: 'Client presentation lunch'
    }
  },

  EMPLOYEE: {
    NEW_HIRE: {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@test.com',
      role: 'Employee',
      department: 'Engineering',
      salary: 75000,
      startDate: '2024-02-01'
    },
    MANAGER: {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@test.com',
      role: 'Manager',
      department: 'Engineering',
      salary: 95000,
      startDate: '2024-01-15'
    }
  },

  PROJECT: {
    WEB_APP: {
      name: 'Customer Portal Redesign',
      description: 'Complete redesign of customer portal with modern UX',
      clientId: '1',
      budget: 50000,
      startDate: '2024-01-01',
      endDate: '2024-06-30',
      status: 'In Progress'
    },
    MOBILE_APP: {
      name: 'Mobile Time Tracking App',
      description: 'Native mobile app for time tracking and project management',
      clientId: '1',
      budget: 75000,
      startDate: '2024-02-01',
      endDate: '2024-08-31',
      status: 'Planning'
    }
  },

  COMPANY: {
    TECH_STARTUP: {
      name: 'TechFlow Solutions',
      industry: 'Technology',
      size: '51-200',
      address: '123 Tech Street, Silicon Valley, CA 94043',
      phone: '+1-555-0123',
      website: 'https://techflow.com'
    },
    CONSULTING_FIRM: {
      name: 'Global Consulting Partners',
      industry: 'Consulting',
      size: '201-1000',
      address: '456 Business Ave, New York, NY 10001',
      phone: '+1-555-0456',
      website: 'https://globalconsulting.com'
    }
  }
};

/**
 * Common page locators
 */
export const LOCATORS = {
  // Navigation - using text-based selectors for now
  sidebar: '.fixed.inset-y-0.left-0',
  dashboardLink: 'text=Dashboard',
  financeHub: 'text=Finance',
  financeLink: 'text=Expenses',
  peopleHub: 'text=People',
  peopleLink: 'text=Employees',
  projectsLink: 'text=Projects',
  adminLink: 'text=Admin',

  // Forms
  emailInput: 'input[type="email"]',
  passwordInput: 'input[type="password"]',
  submitButton: 'button[type="submit"]',

  // Common elements
  loadingSpinner: '[data-testid="loading-spinner"]',
  errorMessage: '[data-testid="error-message"]',
  successMessage: '[data-testid="success-message"]',

  // Modals
  modal: '[data-testid="modal"]',
  modalClose: '[data-testid="modal-close"]',

  // Tables
  dataTable: '[data-testid="data-table"]',
  tableRow: '[data-testid="table-row"]',

  // Expense specific
  addExpenseBtn: 'text=Add Expense',
  expenseRow: 'tbody tr',
  deleteExpense: 'text=Delete',
  editExpense: 'text=Edit',
  categoryFilter: 'select', // Will find the first select element

  // Employee specific
  addEmployeeBtn: 'text=Add Employee',
  employeesTable: 'table',
  employeeRow: 'tbody tr',
  employeeSearch: 'input[type="search"], input[placeholder*="search" i]', // Search input
  editEmployee: 'text=Edit',
  deleteEmployee: 'text=Delete',

  // Finance specific
  createInvoiceBtn: 'text=Create Invoice',
  invoicesTable: 'table',

  // Time tracking
  timerDisplay: '[data-testid="timer-display"]',
  startTimer: '[data-testid="start-timer"]',
  pauseTimer: '[data-testid="pause-timer"]',
  resumeTimer: '[data-testid="resume-timer"]',
  stopTimer: '[data-testid="stop-timer"]',
  timerDescription: '[data-testid="timer-description"]',
  timerProject: '[data-testid="timer-project"]',
  timeEntriesTable: '[data-testid="time-entries-table"]',
  timeEntryRow: '[data-testid="time-entry-row"]',
  editTimeEntry: '[data-testid="edit-time-entry"]',
  deleteTimeEntry: '[data-testid="delete-time-entry"]',
  approveTimeEntry: '[data-testid="approve-time-entry"]',
  rejectTimeEntry: '[data-testid="reject-time-entry"]',

  // Leave management
  requestLeaveBtn: '[data-testid="request-leave-btn"]',
  leaveRequestsTable: '[data-testid="leave-requests-table"]',
  leaveRequestRow: '[data-testid="leave-request-row"]',
  approveLeave: '[data-testid="approve-leave"]',
  rejectLeave: '[data-testid="reject-leave"]',
  leaveType: '[data-testid="leave-type"]',
  leaveStartDate: '[data-testid="leave-start-date"]',
  leaveEndDate: '[data-testid="leave-end-date"]',
  leaveReason: '[data-testid="leave-reason"]',
  submitLeaveRequest: '[data-testid="submit-leave-request"]',

  // Enhanced locators for comprehensive testing
  // Dashboard specific
  dashboardStats: '[data-testid="dashboard-stats"]',
  chartContainer: '[data-testid="chart-container"]',
  timeRangeFilter: '[data-testid="time-range-filter"]',
  paletteSelector: '[data-testid="palette-selector"]',
  exportButton: '[data-testid="export-button"]',

  // Expense specific enhanced
  expenseForm: '[data-testid="expense-form"]',
  expenseDescription: '[data-testid="expense-description"]',
  expenseAmount: '[data-testid="expense-amount"]',
  expenseCategory: '[data-testid="expense-category"]',
  expenseDate: '[data-testid="expense-date"]',
  expenseMerchant: '[data-testid="expense-merchant"]',
  expensePaymentMethod: '[data-testid="expense-payment-method"]',
  expenseNotes: '[data-testid="expense-notes"]',
  expenseReceiptUpload: '[data-testid="expense-receipt-upload"]',
  expenseSubmit: '[data-testid="expense-submit"]',
  expenseFilter: '[data-testid="expense-filter"]',
  expenseSearch: '[data-testid="expense-search"]',
  expenseBulkActions: '[data-testid="expense-bulk-actions"]',
  expenseBulkSelectAll: '[data-testid="expense-bulk-select-all"]',

  // Employee specific enhanced
  employeeForm: '[data-testid="employee-form"]',
  employeeFirstName: '[data-testid="employee-first-name"]',
  employeeLastName: '[data-testid="employee-last-name"]',
  employeeEmail: '[data-testid="employee-email"]',
  employeeRole: '[data-testid="employee-role"]',
  employeeDepartment: '[data-testid="employee-department"]',
  employeeSalary: '[data-testid="employee-salary"]',
  employeeStartDate: '[data-testid="employee-start-date"]',
  employeeStatus: '[data-testid="employee-status"]',

  // Project specific enhanced
  projectForm: '[data-testid="project-form"]',
  projectName: '[data-testid="project-name"]',
  projectDescription: '[data-testid="project-description"]',
  projectClient: '[data-testid="project-client"]',
  projectBudget: '[data-testid="project-budget"]',
  projectStartDate: '[data-testid="project-start-date"]',
  projectEndDate: '[data-testid="project-end-date"]',
  projectStatus: '[data-testid="project-status"]',

  // Billing/Invoice specific
  invoiceForm: '[data-testid="invoice-form"]',
  invoiceNumber: '[data-testid="invoice-number"]',
  invoiceClient: '[data-testid="invoice-client"]',
  invoiceAmount: '[data-testid="invoice-amount"]',
  invoiceDueDate: '[data-testid="invoice-due-date"]',
  invoiceItems: '[data-testid="invoice-items"]',
  invoiceStatus: '[data-testid="invoice-status"]',

  // Settings specific
  settingsForm: '[data-testid="settings-form"]',
  companySettings: '[data-testid="company-settings"]',
  userSettings: '[data-testid="user-settings"]',
  notificationSettings: '[data-testid="notification-settings"]',
  securitySettings: '[data-testid="security-settings"]',

  // Admin specific
  adminPanel: '[data-testid="admin-panel"]',
  userManagement: '[data-testid="user-management"]',
  companyManagement: '[data-testid="company-management"]',
  systemSettings: '[data-testid="system-settings"]',
  auditLogs: '[data-testid="audit-logs"]',

  // Reports specific
  reportsDashboard: '[data-testid="reports-dashboard"]',
  expenseReports: '[data-testid="expense-reports"]',
  financialReports: '[data-testid="financial-reports"]',
  timeReports: '[data-testid="time-reports"]',
  customReports: '[data-testid="custom-reports"]',

  // Accessibility specific
  skipLinks: '[data-testid="skip-links"]',
  ariaLive: '[aria-live]',
  focusableElements: 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',

  // Performance monitoring
  performanceMarks: '[data-testid="performance-mark"]',

  // Error handling
  errorBoundary: '[data-testid="error-boundary"]',
  errorMessage: '[data-testid="error-message"]',
  retryButton: '[data-testid="retry-button"]',

  // Loading states
  skeletonLoader: '[data-testid="skeleton-loader"]',
  progressIndicator: '[data-testid="progress-indicator"]',
  infiniteScroll: '[data-testid="infinite-scroll"]'
};

/**
 * Test configuration constants
 */
export const TEST_CONFIG = {
  TIMEOUTS: {
    SHORT: 5000,
    MEDIUM: 10000,
    LONG: 30000,
    EXTRA_LONG: 60000
  },
  VIEWPORTS: {
    MOBILE: { width: 375, height: 667 },
    TABLET: { width: 768, height: 1024 },
    DESKTOP: { width: 1920, height: 1080 },
    LARGE_DESKTOP: { width: 2560, height: 1440 }
  },
  PERFORMANCE_THRESHOLDS: {
    PAGE_LOAD: 3000, // 3 seconds
    API_RESPONSE: 1000, // 1 second
    SEARCH_RESPONSE: 500, // 500ms
    FORM_SUBMISSION: 2000 // 2 seconds
  },
  RETRY_ATTEMPTS: 3,
  SLOW_MOTION: 1000 // milliseconds for debugging
};

/**
 * Authentication utilities with enhanced functionality
 */
export class AuthHelper {
  static async login(page: Page, user: typeof TEST_USERS.ADMIN) {
    await page.goto('/login');

    // Wait for login form to load
    await page.waitForSelector(LOCATORS.emailInput, { timeout: TEST_CONFIG.TIMEOUTS.MEDIUM });

    // Fill login form with improved selectors
    await page.fill(LOCATORS.emailInput, user.email);
    await page.fill(LOCATORS.passwordInput, user.password);

    // Submit form
    await page.click(LOCATORS.submitButton);

    // Wait for redirect to dashboard or success
    await page.waitForURL('**/dashboard', { timeout: TEST_CONFIG.TIMEOUTS.LONG });

    // Verify we're logged in with multiple checks
    await expect(page.locator('[data-user-menu]')).toBeVisible();
  }

  static async loginAs(page: Page, user: typeof TEST_USERS.ADMIN) {
    return this.login(page, user);
  }

  static async logout(page: Page) {
    // Try multiple selectors for user menu
    const userMenuSelectors = [
      '[data-user-menu]',
      '[data-testid="user-menu"]',
      '[data-testid="user-avatar"]',
      '.user-menu',
      '[aria-label*="user"]',
      'button[title*="account"]'
    ];

    for (const selector of userMenuSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 2000 });
        await page.click(selector);
        break;
      } catch (e) {
        continue;
      }
    }

    // Try multiple selectors for logout
    const logoutSelectors = [
      '[data-testid="logout-button"]',
      'text=/logout|sign out/i',
      '[aria-label*="logout"]'
    ];

    for (const selector of logoutSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 2000 });
        await page.click(selector);
        break;
      } catch (e) {
        continue;
      }
    }

    // Wait for redirect to login
    await page.waitForURL('**/login', { timeout: TEST_CONFIG.TIMEOUTS.MEDIUM });
  }

  static async ensureAuthenticated(page: Page, user = TEST_USERS.ADMIN) {
    const currentURL = page.url();

    // Check if we're already logged in by looking for authenticated indicators
    try {
      await page.waitForSelector('[data-testid="user-menu"], [data-testid="dashboard"], .dashboard', { timeout: 3000 });
      return; // Already authenticated
    } catch (e) {
      // Not authenticated, proceed with login
    }

    await this.login(page, user);
  }

  static async switchUser(page: Page, newUser: typeof TEST_USERS.ADMIN) {
    await this.logout(page);
    await this.login(page, newUser);
  }

  static async getCurrentUser(page: Page) {
    // Try to get user info from various sources
    const userSelectors = [
      '[data-testid="user-menu"] [data-testid="user-email"]',
      '[data-testid="user-avatar"] [title]',
      '.user-info .email',
      '[data-testid="current-user"]'
    ];

    for (const selector of userSelectors) {
      try {
        const userElement = page.locator(selector);
        if (await userElement.isVisible()) {
          return await userElement.textContent();
        }
      } catch (e) {
        continue;
      }
    }

    return null;
  }

  static async verifyUserRole(page: Page, expectedRole: string) {
    const currentUser = await this.getCurrentUser(page);

    // Check if user has expected role permissions
    const roleIndicators = [
      `[data-testid="role-${expectedRole.toLowerCase()}"]`,
      `text=/${expectedRole}/i`,
      `[aria-label*="${expectedRole}"]`
    ];

    for (const selector of roleIndicators) {
      if (await page.locator(selector).isVisible()) {
        return true;
      }
    }

    return false;
  }

  static async testInvalidLogin(page: Page, email: string, password: string) {
    await page.goto('/login');
    await page.fill(LOCATORS.emailInput, email);
    await page.fill(LOCATORS.passwordInput, password);
    await page.click(LOCATORS.submitButton);

    // Should stay on login page or show error
    await expect(page).toHaveURL(/.*login.*/);
    await expect(page.locator('[data-testid="error-message"], .error')).toBeVisible();
  }

  static async testAccountLockout(page: Page, user: typeof TEST_USERS.ADMIN, attempts = 5) {
    await page.goto('/login');

    // Attempt multiple failed logins
    for (let i = 0; i < attempts; i++) {
      await page.fill(LOCATORS.emailInput, user.email);
      await page.fill(LOCATORS.passwordInput, 'wrongpassword');
      await page.click(LOCATORS.submitButton);

      // Clear form for next attempt
      await page.fill(LOCATORS.passwordInput, '');
    }

    // Should show lockout message
    await expect(page.locator('text=/account.*locked|too.*many.*attempts/i')).toBeVisible();
  }
}
 
/**
 * Navigation utilities
 */
export class NavigationHelper {
  static async goToDashboard(page: Page) {
    await page.click(LOCATORS.dashboardLink);
    await page.waitForURL('**/dashboard');
  }

  static async goToFinance(page: Page) {
    // Click Finance hub to expand it
    await page.click('text=Finance');
    await page.waitForTimeout(500); // Wait for expansion
    // Click Expenses link
    await page.click('text=Expenses');
    await page.waitForURL('**/expenses');

  }

  static async goToPeople(page: Page) {
    // Click People hub to expand it
    await page.click('text=People');
    await page.waitForTimeout(500); // Wait for expansion
    // Click Employees link
    await page.click('text=Employees');
    await page.waitForURL('**/employees');
  }

  static async goToProjects(page: Page) {
    await page.click(LOCATORS.projectsLink);
    await page.waitForURL('**/projects');
  }

  static async goToAdmin(page: Page) {
    await page.click(LOCATORS.adminLink);
    await page.waitForURL('**/admin');
  }
}

/**
 * Form utilities
 */
export class FormHelper {
  static async fillInput(page: Page, selector: string, value: string) {
    await page.fill(selector, value);
    await page.locator(selector).blur(); // Trigger validation
  }

  static async selectOption(page: Page, selector: string, value: string) {
    await page.selectOption(selector, value);
  }

  static async clickButton(page: Page, selector: string) {
    await page.click(selector);
    await page.waitForLoadState('networkidle');
  }

  static async submitForm(page: Page, formSelector?: string) {
    const submitBtn = formSelector
      ? page.locator(formSelector).locator(LOCATORS.submitButton)
      : page.locator(LOCATORS.submitButton);

    await submitBtn.click();
    await page.waitForLoadState('networkidle');
  }
}

/**
 * Data utilities
 */

/**
 * Validation utilities
 */
export class ValidationHelper {
  static async expectNoConsoleErrors(page: Page) {
    const errors: string[] = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    page.on('pageerror', error => {
      errors.push(error.message);
    });

    // Wait a bit for any async errors
    await page.waitForTimeout(1000);

    expect(errors).toHaveLength(0);
  }

  static async expectLoadingComplete(page: Page) {
    await expect(page.locator(LOCATORS.loadingSpinner)).not.toBeVisible();
  }

  static async expectSuccessMessage(page: Page, message?: string) {
    const successMsg = page.locator(LOCATORS.successMessage);
    await expect(successMsg).toBeVisible();

    if (message) {
      await expect(successMsg).toContainText(message);
    }
  }

  static async expectErrorMessage(page: Page, message?: string) {
    const errorMsg = page.locator(LOCATORS.errorMessage);
    await expect(errorMsg).toBeVisible();

    if (message) {
      await expect(errorMsg).toContainText(message);
    }
  }
}

/**
 * API utilities for direct API testing
 */
export class APIHelper {
  static async apiRequest(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: any,
    token?: string
  ) {
    const url = `http://localhost:4000/api${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });

    return {
      status: response.status,
      data: await response.json().catch(() => null),
      headers: Object.fromEntries(response.headers.entries())
    };
  }

  static async getAuthToken(email: string, password: string) {
    const response = await this.apiRequest('POST', '/auth/login', { email, password });

    if (response.status === 200 && response.data?.token) {
      return response.data.token;
    }

    throw new Error('Failed to get auth token');
  }

  static async createTestUser(userData: Partial<typeof TEST_USERS.ADMIN>) {
    const token = await this.getAuthToken(TEST_USERS.SUPER_ADMIN.email, TEST_USERS.SUPER_ADMIN.password);
    const response = await this.apiRequest('POST', '/admin/users', userData, token);

    if (response.status === 201) {
      return response.data;
    }

    throw new Error('Failed to create test user');
  }

  static async deleteTestUser(userId: string) {
    const token = await this.getAuthToken(TEST_USERS.SUPER_ADMIN.email, TEST_USERS.SUPER_ADMIN.password);
    const response = await this.apiRequest('DELETE', `/admin/users/${userId}`, undefined, token);

    return response.status === 204;
  }

  static async createTestCompany(companyData: Partial<typeof TEST_DATA.COMPANY.TECH_STARTUP>) {
    const token = await this.getAuthToken(TEST_USERS.SUPER_ADMIN.email, TEST_USERS.SUPER_ADMIN.password);
    const response = await this.apiRequest('POST', '/admin/companies', companyData, token);

    if (response.status === 201) {
      return response.data;
    }

    throw new Error('Failed to create test company');
  }
}

/**
 * Performance monitoring utilities
 */
export class PerformanceHelper {
  static async measurePageLoad(page: Page, url: string): Promise<number> {
    const startTime = Date.now();

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForLoadState('networkidle');

    const loadTime = Date.now() - startTime;
    return loadTime;
  }

  static async measureActionTime(page: Page, action: () => Promise<void>): Promise<number> {
    const startTime = Date.now();

    await action();

    const actionTime = Date.now() - startTime;
    return actionTime;
  }

  static async getWebVitals(page: Page) {
    return await page.evaluate(() => {
      // Get performance metrics
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;

      return {
        domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
        loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
        firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime,
        firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        largestContentfulPaint: performance.getEntriesByName('largest-contentful-paint')[0]?.startTime
      };
    });
  }

  static async monitorNetworkRequests(page: Page, callback: (request: any) => void) {
    page.on('request', callback);
  }

  static async getNetworkTimings(page: Page) {
    const requests: any[] = [];

    page.on('response', response => {
      requests.push({
        url: response.url(),
        status: response.status(),
        timing: response.timing()
      });
    });

    return requests;
  }

  static assertPerformanceThreshold(actual: number, threshold: number, metricName: string) {
    if (actual > threshold) {
      throw new Error(`${metricName} exceeded threshold: ${actual}ms > ${threshold}ms`);
    }
  }
}

/**
 * Accessibility testing utilities
 */
export class AccessibilityHelper {
  static async runAxeScan(page: Page, context?: string) {
    // Inject axe-core if not already present
    await page.addScriptTag({ url: 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.7.0/axe.min.js' });

    // Run accessibility scan
    const results = await page.evaluate((scanContext) => {
      return new Promise((resolve) => {
        // @ts-ignore
        axe.run(scanContext || document, {
          rules: {
            'color-contrast': { enabled: true },
            'html-has-lang': { enabled: true },
            'image-alt': { enabled: true },
            'link-name': { enabled: true },
            'list': { enabled: true },
            'listitem': { enabled: true }
          }
        }, (err: any, results: any) => {
          if (err) throw err;
          resolve(results);
        });
      });
    }, context);

    return results;
  }

  static async checkKeyboardNavigation(page: Page) {
    // Get all focusable elements
    const focusableElements = await page.locator(LOCATORS.focusableElements).all();
    const tabOrder: string[] = [];

    // Start tabbing through elements
    await page.keyboard.press('Tab');

    for (let i = 0; i < Math.min(focusableElements.length, 20); i++) {
      const focusedElement = await page.evaluate(() => {
        const active = document.activeElement;
        return active ? active.tagName + (active.id ? '#' + active.id : '') +
                        (active.className ? '.' + active.className.split(' ')[0] : '') : null;
      });

      if (focusedElement) {
        tabOrder.push(focusedElement);
      }

      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
    }

    return tabOrder;
  }

  static async checkAriaLabels(page: Page) {
    const ariaIssues: string[] = [];

    // Check for missing aria-labels on interactive elements
    const interactiveElements = await page.locator('button:not([aria-label]):not([aria-labelledby]), input:not([aria-label]):not([aria-labelledby]), select:not([aria-label]):not([aria-labelledby])').all();

    for (const element of interactiveElements) {
      const tagName = await element.evaluate(el => el.tagName.toLowerCase());
      const type = await element.getAttribute('type') || '';
      const text = await element.textContent() || '';

      if (!text.trim()) {
        ariaIssues.push(`${tagName}${type ? `[type="${type}"]` : ''} missing aria-label or aria-labelledby`);
      }
    }

    return ariaIssues;
  }

  static async checkColorContrast(page: Page) {
    // This would require a more sophisticated color contrast checker
    // For now, return basic information
    const textElements = await page.locator('p, span, div, h1, h2, h3, h4, h5, h6').all();
    const contrastIssues: string[] = [];

    for (const element of textElements) {
      // Basic check - in a real implementation, you'd calculate actual contrast ratios
      const hasLowContrast = await element.evaluate(el => {
        const style = window.getComputedStyle(el);
        const background = style.backgroundColor;
        const color = style.color;

        // Simple heuristic - if both are similar shades, flag as potential issue
        return background === color || (background.includes('rgb') && color.includes('rgb'));
      });

      if (hasLowContrast) {
        contrastIssues.push('Potential color contrast issue detected');
      }
    }

    return contrastIssues;
  }

  static async checkScreenReaderCompatibility(page: Page) {
    // Check for screen reader specific issues
    const issues: string[] = [];

    // Check for missing alt text on images
    const imagesWithoutAlt = await page.locator('img:not([alt])').all();
    if (imagesWithoutAlt.length > 0) {
      issues.push(`${imagesWithoutAlt.length} images missing alt text`);
    }

    // Check for empty headings
    const emptyHeadings = await page.locator('h1:empty, h2:empty, h3:empty, h4:empty, h5:empty, h6:empty').all();
    if (emptyHeadings.length > 0) {
      issues.push(`${emptyHeadings.length} empty heading elements`);
    }

    // Check for missing form labels
    const inputsWithoutLabels = await page.locator('input:not([aria-label]):not([aria-labelledby]):not([title])').all();
    if (inputsWithoutLabels.length > 0) {
      issues.push(`${inputsWithoutLabels.length} form inputs missing labels`);
    }

    return issues;
  }
}

/**
 * Visual regression testing utilities
 */
export class VisualHelper {
  static async takeScreenshot(page: Page, name: string, options?: { fullPage?: boolean; clip?: any }) {
    const screenshot = await page.screenshot({
      fullPage: options?.fullPage || false,
      clip: options?.clip,
      ...options
    });

    return screenshot;
  }

  static async compareScreenshots(page: Page, baselinePath: string, currentPath: string) {
    // This would integrate with a visual regression tool like reg-suit or pixelmatch
    // For now, return basic comparison result
    const baseline = await page.screenshot({ path: baselinePath });
    const current = await page.screenshot({ path: currentPath });

    // Simple comparison - in real implementation, use pixelmatch or similar
    return {
      match: baseline.equals(current),
      baselineSize: baseline.length,
      currentSize: current.length,
      difference: Math.abs(baseline.length - current.length)
    };
  }

  static async hideDynamicContent(page: Page) {
    // Hide dynamic content that changes between test runs
    await page.addStyleTag({
      content: `
        [data-testid*="timestamp"],
        [data-testid*="date"],
        [data-testid*="time"],
        .dynamic-date,
        .current-time,
        .random-id {
          visibility: hidden !important;
        }
      `
    });
  }

  static async waitForVisualStability(page: Page, timeout = 5000) {
    // Wait for visual stability by checking for loading indicators
    await page.waitForFunction(() => {
      const loadingElements = document.querySelectorAll('[data-testid*="loading"], .animate-spin, .spinner');
      return loadingElements.length === 0;
    }, { timeout });
  }
}

/**
 * Data utilities for test data management and table operations
 */
export class DataHelper {
  static async waitForDataLoad(page: Page, timeout = 10000) {
    await page.waitForFunction(
      () => !document.querySelector('[data-testid="loading-spinner"]'),
      { timeout }
    );
  }

  static async getTableRows(page: Page) {
    return page.locator(LOCATORS.tableRow).all();
  }

  static async getTableCellValue(page: Page, rowIndex: number, cellIndex: number) {
    const rows = await this.getTableRows(page);
    const cell = rows[rowIndex].locator('td').nth(cellIndex);
    return cell.textContent();
  }

  static async createTestExpense(page: Page, expenseData: typeof TEST_DATA.EXPENSE.OFFICE_SUPPLIES) {
    await NavigationHelper.goToFinance(page);

    await page.locator(LOCATORS.addExpenseBtn).click();

    await page.fill(LOCATORS.expenseDescription, expenseData.description);
    await page.fill(LOCATORS.expenseAmount, expenseData.amount.toString());
    await page.selectOption(LOCATORS.expenseCategory, expenseData.category);
    await page.fill(LOCATORS.expenseDate, expenseData.date);

    if (expenseData.merchant) {
      await page.fill(LOCATORS.expenseMerchant, expenseData.merchant);
    }

    if (expenseData.paymentMethod) {
      await page.selectOption(LOCATORS.expensePaymentMethod, expenseData.paymentMethod);
    }

    if (expenseData.notes) {
      await page.fill(LOCATORS.expenseNotes, expenseData.notes);
    }

    await page.click(LOCATORS.expenseSubmit);
    await ValidationHelper.expectSuccessMessage(page);
  }

  static async createTestEmployee(page: Page, employeeData: typeof TEST_DATA.EMPLOYEE.NEW_HIRE) {
    await NavigationHelper.goToPeople(page);

    await page.locator(LOCATORS.addEmployeeBtn).click();

    await page.fill(LOCATORS.employeeFirstName, employeeData.firstName);
    await page.fill(LOCATORS.employeeLastName, employeeData.lastName);
    await page.fill(LOCATORS.employeeEmail, employeeData.email);
    await page.selectOption(LOCATORS.employeeRole, employeeData.role);
    await page.selectOption(LOCATORS.employeeDepartment, employeeData.department);
    await page.fill(LOCATORS.employeeSalary, employeeData.salary.toString());
    await page.fill(LOCATORS.employeeStartDate, employeeData.startDate);

    await page.click(LOCATORS.submitButton);
    await ValidationHelper.expectSuccessMessage(page);
  }

  static async cleanupTestData(page: Page, testInfo: TestInfo) {
    // Cleanup test data based on test info
    const testName = testInfo.title;

    if (testName.includes('expense')) {
      // Clean up test expenses
      await NavigationHelper.goToFinance(page);

      const testExpenses = page.locator('[data-testid="expense-item"]').filter({ hasText: 'Test expense' });
      const count = await testExpenses.count();

      for (let i = 0; i < count; i++) {
        await testExpenses.nth(0).locator('button').filter({ hasText: /delete/i }).click();
        await page.locator('button').filter({ hasText: /confirm|delete/i }).click();
        await page.waitForTimeout(500);
      }
    }

    if (testName.includes('employee')) {
      // Clean up test employees
      await NavigationHelper.goToPeople(page);

      const testEmployees = page.locator('[data-testid="employee-row"]').filter({ hasText: 'test.com' });
      const count = await testEmployees.count();

      for (let i = 0; i < count; i++) {
        await testEmployees.nth(0).locator('button').filter({ hasText: /delete/i }).click();
        await page.locator('button').filter({ hasText: /confirm|delete/i }).click();
        await page.waitForTimeout(500);
      }
    }
  }
}

/**
 * Mobile and responsive testing utilities
 */
export class MobileHelper {
  static async setMobileViewport(page: Page) {
    await page.setViewportSize(TEST_CONFIG.VIEWPORTS.MOBILE);
  }

  static async setTabletViewport(page: Page) {
    await page.setViewportSize(TEST_CONFIG.VIEWPORTS.TABLET);
  }

  static async setDesktopViewport(page: Page) {
    await page.setViewportSize(TEST_CONFIG.VIEWPORTS.DESKTOP);
  }

  static async testTouchInteractions(page: Page) {
    // Test swipe gestures
    const element = page.locator('[data-testid="expense-list"], [data-testid="data-table"]').first();

    if (await element.isVisible()) {
      // Simulate swipe down
      await element.dispatchEvent('touchstart', { touches: [{ clientX: 100, clientY: 100 }] });
      await element.dispatchEvent('touchmove', { touches: [{ clientX: 100, clientY: 150 }] });
      await element.dispatchEvent('touchend', { touches: [] });

      await page.waitForTimeout(500);
    }
  }

  static async testResponsiveBreakpoints(page: Page, url: string) {
    const results: any[] = [];

    for (const [name, viewport] of Object.entries(TEST_CONFIG.VIEWPORTS)) {
      await page.setViewportSize(viewport);
      await page.goto(url);
      await page.waitForLoadState('networkidle');

      // Check for responsive issues
      const hasHorizontalScroll = await page.evaluate(() => {
        return window.innerWidth < document.documentElement.scrollWidth;
      });

      const mobileMenuVisible = await page.locator('[data-testid="mobile-menu"], .mobile-menu').isVisible();

      results.push({
        breakpoint: name,
        viewport,
        hasHorizontalScroll,
        mobileMenuVisible,
        loadTime: await PerformanceHelper.measurePageLoad(page, url)
      });
    }

    return results;
  }
}

/**
 * Security testing utilities
 */
export class SecurityHelper {
  static async testSQLInjection(page: Page, inputField: string, payload: string) {
    await page.fill(inputField, payload);
    await page.click('button[type="submit"]');

    // Check for SQL error messages or unexpected behavior
    const sqlErrors = page.locator('text=/sql|syntax|database/i');
    const hasErrors = await sqlErrors.isVisible();

    return !hasErrors; // Return true if no SQL errors detected
  }

  static async testXSS(page: Page, inputField: string, payload: string) {
    await page.fill(inputField, payload);
    await page.click('button[type="submit"]');

    // Check if script executed (basic check)
    const alerts = page.locator('text=/xss|alert/i');
    const hasAlerts = await alerts.isVisible();

    return !hasAlerts; // Return true if no XSS detected
  }

  static async checkSecureHeaders(page: Page) {
    const response = await page.request.get(page.url());

    const headers = response.headers();
    const securityHeaders = {
      'content-security-policy': headers['content-security-policy'],
      'x-frame-options': headers['x-frame-options'],
      'x-content-type-options': headers['x-content-type-options'],
      'strict-transport-security': headers['strict-transport-security']
    };

    return securityHeaders;
  }

  static async testSessionSecurity(page: Page) {
    // Check if session cookies are secure
    const cookies = await page.context().cookies();

    const sessionCookies = cookies.filter(cookie =>
      cookie.name.includes('session') ||
      cookie.name.includes('token') ||
      cookie.name.includes('auth')
    );

    const securityIssues: string[] = [];

    for (const cookie of sessionCookies) {
      if (!cookie.secure && !cookie.httpOnly) {
        securityIssues.push(`Cookie ${cookie.name} is not secure or httpOnly`);
      }
    }

    return securityIssues;
  }
}
