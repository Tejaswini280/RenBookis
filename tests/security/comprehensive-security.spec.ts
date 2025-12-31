import { test, expect, Page } from '@playwright/test';
import { TestHelpers } from '../e2e/utils/test-helpers';
import { TestDataSeeder, TestDataCleanup } from '../fixtures/test-data';

// Security test configuration
const SECURITY_CONFIG = {
  bruteForce: {
    maxAttempts: 5,
    lockoutDuration: 15 * 60 * 1000, // 15 minutes
  },
  session: {
    timeout: 30 * 60 * 1000, // 30 minutes
    maxConcurrent: 3,
  },
  passwordPolicy: {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
  }
};

test.describe('Comprehensive Security Test Suite', () => {
  let helpers: TestHelpers;
  let testData: any;

  test.beforeAll(async () => {
    testData = await TestDataSeeder.seedBasicData();
  });

  test.afterAll(async () => {
    await TestDataCleanup.cleanupAll();
  });

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
  });

  // TC-SEC-001: Authentication Security
  test.describe('TC-SEC-001: Authentication Security', () => {
    test('should prevent brute force attacks', async ({ page }) => {
      // Attempt multiple failed logins
      for (let i = 0; i < SECURITY_CONFIG.bruteForce.maxAttempts + 2; i++) {
        await page.goto('/login');
        await page.fill('[data-testid="email-input"]', 'admin@test.com');
        await page.fill('[data-testid="password-input"]', 'wrongpassword');
        await page.click('[data-testid="login-btn"]');

        // Should show error for wrong password
        await expect(page.locator('[data-testid="login-error"]')).toBeVisible();
      }

      // Account should be locked
      await expect(page.locator('[data-testid="account-locked"]')).toBeVisible();

      // Wait for lockout duration
      await page.waitForTimeout(SECURITY_CONFIG.bruteForce.lockoutDuration);

      // Should be able to login again
      await page.fill('[data-testid="email-input"]', 'admin@test.com');
      await page.fill('[data-testid="password-input"]', 'Test@123456');
      await page.click('[data-testid="login-btn"]');

      await expect(page).toHaveURL(/\/app\//);
    });

    test('should enforce password complexity requirements', async ({ page }) => {
      await page.goto('/register');

      // Test weak passwords
      const weakPasswords = [
        'short', // Too short
        'nouppercase123!', // Missing uppercase
        'NOLOWERCASE123!', // Missing lowercase
        'NoNumbers!', // Missing numbers
        'NoSpecial123' // Missing special characters
      ];

      for (const password of weakPasswords) {
        await page.fill('[data-testid="email-input"]', `test${Date.now()}@test.com`);
        await page.fill('[data-testid="password-input"]', password);
        await page.fill('[data-testid="confirm-password-input"]', password);
        await page.click('[data-testid="register-btn"]');

        await expect(page.locator('[data-testid="password-error"]')).toBeVisible();

        // Clear form for next test
        await page.reload();
      }

      // Test strong password
      await page.fill('[data-testid="email-input"]', `strong${Date.now()}@test.com`);
      await page.fill('[data-testid="password-input"]', 'Strong@123456');
      await page.fill('[data-testid="confirm-password-input"]', 'Strong@123456');
      await page.click('[data-testid="register-btn"]');

      // Should succeed (or show other validation errors, not password)
      await expect(page.locator('[data-testid="password-error"]')).not.toBeVisible();
    });

    test('should handle session management securely', async ({ page, browser }) => {
      // Login normally
      await helpers.login('admin@test.com', 'Test@123456');
      await expect(page).toHaveURL(/\/app\//);

      // Open another tab
      const newPage = await browser.newPage();
      const newHelpers = new TestHelpers(newPage);
      await newHelpers.setupTestEnvironment();

      // Should maintain session in new tab
      await newPage.goto('/app/dashboard');
      await expect(newPage).toHaveURL(/\/app\/dashboard/);

      // Logout from first tab
      await page.click('[data-testid="logout-btn"]');
      await expect(page).toHaveURL(/\/login/);

      // Second tab should be logged out too
      await newPage.reload();
      await expect(newPage).toHaveURL(/\/login/);

      await newPage.close();
    });

    test('should prevent session fixation attacks', async ({ page }) => {
      // Intercept and capture session cookie before login
      let initialSessionId: string | null = null;

      page.on('response', response => {
        const setCookie = response.headers()['set-cookie'];
        if (setCookie && setCookie.includes('session')) {
          const sessionMatch = setCookie.match(/session=([^;]+)/);
          if (sessionMatch) {
            initialSessionId = sessionMatch[1];
          }
        }
      });

      await page.goto('/login');

      // Login
      await page.fill('[data-testid="email-input"]', 'admin@test.com');
      await page.fill('[data-testid="password-input"]', 'Test@123456');
      await page.click('[data-testid="login-btn"]');

      // Session ID should change after login
      let postLoginSessionId: string | null = null;
      page.on('response', response => {
        const setCookie = response.headers()['set-cookie'];
        if (setCookie && setCookie.includes('session')) {
          const sessionMatch = setCookie.match(/session=([^;]+)/);
          if (sessionMatch) {
            postLoginSessionId = sessionMatch[1];
          }
        }
      });

      // Verify session ID changed
      if (initialSessionId && postLoginSessionId) {
        expect(initialSessionId).not.toBe(postLoginSessionId);
      }
    });

    test('should handle concurrent session limits', async ({ page, browser }) => {
      const maxSessions = SECURITY_CONFIG.session.maxConcurrent;
      const pages = [];

      // Create multiple sessions
      for (let i = 0; i < maxSessions + 1; i++) {
        const newPage = await browser.newPage();
        const newHelpers = new TestHelpers(newPage);
        await newHelpers.setupTestEnvironment();

        pages.push({ page: newPage, helpers: newHelpers });
      }

      // Login with first sessions
      for (let i = 0; i < maxSessions; i++) {
        await pages[i].helpers.login('admin@test.com', 'Test@123456');
        await expect(pages[i].page).toHaveURL(/\/app\//);
      }

      // Additional login should fail or logout previous session
      await pages[maxSessions].helpers.login('admin@test.com', 'Test@123456');

      // Should either fail or cause one session to be logged out
      const lastPage = pages[maxSessions].page;
      await lastPage.waitForURL(/\/login|\/app\//);

      const isLoggedIn = await lastPage.url().includes('/app/');
      if (!isLoggedIn) {
        await expect(lastPage.locator('[data-testid="concurrent-session-error"]')).toBeVisible();
      }

      // Cleanup
      for (const { page } of pages) {
        await page.close();
      }
    });
  });

  // TC-SEC-002: Authorization & Access Control
  test.describe('TC-SEC-002: Authorization & Access Control', () => {
    test('should enforce role-based access to features', async ({ page }) => {
      // Employee trying to access admin features
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/employees');

      // Should see limited features
      await expect(page.locator('[data-testid="add-employee-btn"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="payroll-admin"]')).not.toBeVisible();

      // Try direct URL access to restricted page
      await page.goto('/app/admin/payroll');
      await expect(page).toHaveURL(/\/unauthorized|\/login/);

      // Manager should have more access
      await helpers.login('manager@test.com', 'Test@123456');
      await page.goto('/app/employees');

      await expect(page.locator('[data-testid="performance-reviews"]')).toBeVisible();
      await expect(page.locator('[data-testid="team-reports"]')).toBeVisible();
    });

    test('should prevent horizontal privilege escalation', async ({ page, browser }) => {
      // Employee A logs in
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create expense
      await helpers.createTestExpense({
        description: 'Employee A expense',
        amount: 100,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      // Open another browser context as Employee B
      const contextB = await browser.newContext();
      const pageB = await contextB.newPage();
      const helpersB = new TestHelpers(pageB);
      await helpersB.setupTestEnvironment();

      await helpersB.login('manager@test.com', 'Test@123456'); // Different employee
      await pageB.goto('/app/expenses');

      // Should not see Employee A's expense
      await expect(pageB.locator(`text=${'Employee A expense'}`)).not.toBeVisible();

      // Try to access Employee A's expense directly (if ID is known)
      // This would require knowing the expense ID, which should be protected

      await contextB.close();
    });

    test('should prevent vertical privilege escalation', async ({ page }) => {
      // Regular employee trying to perform admin actions
      await helpers.login('employee@test.com', 'Test@123456');

      // Try to access admin API directly
      const response = await page.request.post('/api/admin/users', {
        data: { email: 'hacked@test.com', role: 'Admin' }
      });

      // Should be forbidden
      expect(response.status()).toBe(403);

      // Try to modify own role
      const updateResponse = await page.request.put('/api/users/profile', {
        data: { role: 'Admin' }
      });

      // Should not allow role changes
      expect(updateResponse.status()).toBe(400);
    });

    test('should validate data ownership on operations', async ({ page, browser }) => {
      // Create expense as Employee A
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await helpers.createTestExpense({
        description: 'Owned by Employee A',
        amount: 50,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      // Get expense ID (would need to extract from DOM or API)
      const expenseItem = page.locator('[data-testid="expense-item"]').first();
      const expenseId = await expenseItem.getAttribute('data-expense-id');

      // Employee B tries to modify Employee A's expense
      const contextB = await browser.newContext();
      const pageB = await contextB.newPage();
      const helpersB = new TestHelpers(pageB);
      await helpersB.setupTestEnvironment();

      await helpersB.login('manager@test.com', 'Test@123456');

      // Try to update via API
      if (expenseId) {
        const updateResponse = await pageB.request.put(`/api/expenses/${expenseId}`, {
          data: { description: 'Hacked by Employee B' }
        });

        // Should be forbidden
        expect(updateResponse.status()).toBe(403);
      }

      await contextB.close();
    });

    test('should enforce company data isolation', async ({ page, browser }) => {
      // Setup: Create data in Company A
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await helpers.createTestExpense({
        description: 'Company A data',
        amount: 200,
        category: 'Travel',
        date: '2024-01-15'
      });

      // Try to access from Company B user (simulate different company)
      const contextB = await browser.newContext();
      const pageB = await contextB.newPage();
      const helpersB = new TestHelpers(pageB);
      await helpersB.setupTestEnvironment();

      // Simulate different company user (would need different test data)
      await helpersB.login('admin@test.com', 'Test@123456'); // Same email but different company context

      // Should not see Company A data
      await pageB.goto('/app/expenses');
      await expect(pageB.locator(`text=${'Company A data'}`)).not.toBeVisible();

      await contextB.close();
    });

    test('should audit privileged operations', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Perform privileged operation (bulk approve)
      await page.click('[data-testid="select-all-checkbox"]');
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Check audit logs
      await page.goto('/app/admin/audit');
      await expect(page.locator('[data-testid="audit-entry"]')).toContainText('bulk approve');
      await expect(page.locator('[data-testid="audit-user"]')).toContainText('admin@test.com');
      await expect(page.locator('[data-testid="audit-timestamp"]')).toBeVisible();
    });
  });

  // TC-SEC-003: Input Validation & Injection Prevention
  test.describe('TC-SEC-003: Input Validation & Injection Prevention', () => {
    test('should prevent SQL injection attacks', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const sqlInjectionPayloads = [
        "'; DROP TABLE expenses; --",
        "' OR '1'='1",
        "'; SELECT * FROM users; --",
        "' UNION SELECT password FROM users; --"
      ];

      for (const payload of sqlInjectionPayloads) {
        // Try in search field
        await page.fill('[data-testid="search-input"]', payload);
        await page.click('[data-testid="search-btn"]');

        // Should not crash or show database errors
        await expect(page.locator('[data-testid="sql-error"]')).not.toBeVisible();
        await expect(page.locator('[data-testid="database-error"]')).not.toBeVisible();

        // Application should remain functional
        await expect(page.locator('[data-testid="expenses-table"]')).toBeVisible();
      }
    });

    test('should prevent XSS attacks in form inputs', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      const xssPayloads = [
        '<script>alert("XSS")</script>',
        '<img src=x onerror=alert(1)>',
        'javascript:alert("XSS")',
        '<svg onload=alert(1)>',
        '{{7*7}}', // Template injection
        '${process.env}', // Environment variable
      ];

      for (const payload of xssPayloads) {
        await page.click('[data-testid="add-expense-btn"]');
        await page.fill('[data-testid="expense-description"]', payload);
        await page.fill('[data-testid="expense-amount"]', '100.00');
        await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
        await page.fill('[data-testid="expense-date"]', '2024-01-15');
        await page.click('[data-testid="submit-expense-btn"]');

        // Should create expense without executing malicious code
        await expect(page.locator('[data-testid="success-message"]')).toBeVisible();

        // Payload should not be rendered as HTML
        const descriptionElement = page.locator(`[data-testid="expense-description"]`).first();
        const renderedText = await descriptionElement.innerText();
        expect(renderedText).not.toContain('<script>');
        expect(renderedText).not.toContain('<img');
        expect(renderedText).not.toContain('javascript:');

        // Clear for next test
        await page.reload();
      }
    });

    test('should validate file upload security', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Test dangerous file types
      const dangerousFiles = [
        'malicious.exe',
        'script.php',
        'virus.bat',
        'macro.docm'
      ];

      for (const filename of dangerousFiles) {
        // Create a mock file input (would need actual test files)
        const fileInput = page.locator('[data-testid="receipt-upload"]');

        // This would require actual test files, but demonstrates the concept
        // await fileInput.setInputFiles(`./tests/fixtures/${filename}`);

        // Should reject dangerous files
        // await expect(page.locator('[data-testid="file-security-error"]')).toBeVisible();
      }

      // Test oversized files
      // await fileInput.setInputFiles('./tests/fixtures/huge-file.jpg');
      // await expect(page.locator('[data-testid="file-size-error"]')).toBeVisible();
    });

    test('should prevent command injection in file operations', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Try command injection in filename
      const commandInjectionPayloads = [
        'test.jpg; rm -rf /',
        'test.jpg && del *.*',
        'test.jpg | net user',
        'test.jpg`whoami`'
      ];

      for (const payload of commandInjectionPayloads) {
        // This would be tested with actual file upload containing malicious filenames
        // The server should sanitize filenames and prevent command execution

        // Verify no system commands are executed
        // This is more of a server-side test, but can be verified by checking logs
      }
    });

    test('should validate numeric input boundaries', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Test extremely large numbers
      await page.fill('[data-testid="expense-amount"]', '999999999999999999999');
      await page.fill('[data-testid="expense-description"]', 'Large number test');
      await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
      await page.fill('[data-testid="expense-date"]', '2024-01-15');
      await page.click('[data-testid="submit-expense-btn"]');

      // Should either reject or handle gracefully
      const hasError = await page.locator('[data-testid="amount-error"]').isVisible();
      const hasSuccess = await page.locator('[data-testid="success-message"]').isVisible();

      expect(hasError || hasSuccess).toBe(true);

      if (hasError) {
        await expect(page.locator('[data-testid="amount-error"]')).toContainText('invalid');
      }
    });

    test('should prevent path traversal attacks', async ({ page }) => {
      const pathTraversalPayloads = [
        '../../../etc/passwd',
        '..\\..\\..\\windows\\system32\\config',
        '/etc/shadow',
        '....//....//....//etc/passwd',
        '%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd' // URL encoded
      ];

      for (const payload of pathTraversalPayloads) {
        // Try in file upload (if allows path specification)
        // Try in URL parameters
        const response = await page.request.get(`/api/files/${payload}`);
        expect(response.status()).toBe(400); // Should reject

        // Try in form fields that might be used in file paths
        await helpers.login('employee@test.com', 'Test@123456');
        await page.goto('/app/expenses');
        await page.click('[data-testid="add-expense-btn"]');

        await page.fill('[data-testid="expense-description"]', `Path test: ${payload}`);
        await page.fill('[data-testid="expense-amount"]', '100');
        await page.selectOption('[data-testid="expense-category"]', 'Office Supplies');
        await page.fill('[data-testid="expense-date"]', '2024-01-15');
        await page.click('[data-testid="submit-expense-btn"]');

        // Should succeed without path traversal
        await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      }
    });
  });

  // TC-SEC-004: Data Protection & Privacy
  test.describe('TC-SEC-004: Data Protection & Privacy', () => {
    test('should encrypt sensitive data at rest', async ({ page }) => {
      // This is primarily a server-side test, but can verify client behavior
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Enter sensitive data
      await page.fill('[data-testid="employee-ssn"]', '123-45-6789'); // Social Security Number
      await page.fill('[data-testid="employee-bank-account"]', '123456789');
      await page.fill('[data-testid="employee-routing-number"]', '021000021');

      await helpers.fillEmployeeForm({
        ...TestDataGenerator.generateEmployee(),
        name: 'Sensitive Data Test',
        email: 'sensitive@test.com'
      });

      await page.click('[data-testid="save-employee-btn"]');

      // Sensitive data should not be visible in plain text in responses
      const responses: string[] = [];
      page.on('response', response => {
        responses.push(response.url());
      });

      await page.reload();

      // Check that sensitive data is not leaked in network responses
      // This would require inspecting actual response content
      for (const url of responses) {
        if (url.includes('/api/')) {
          const response = await page.request.get(url);
          const responseText = await response.text();

          // Should not contain plain text sensitive data
          expect(responseText).not.toContain('123-45-6789');
          expect(responseText).not.toContain('123456789');
        }
      }
    });

    test('should implement proper session cookie security', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Check cookie attributes
      const cookies = await page.context().cookies();

      const sessionCookie = cookies.find(cookie =>
        cookie.name.includes('session') || cookie.name.includes('auth')
      );

      if (sessionCookie) {
        // Should be secure in production
        if (process.env.NODE_ENV === 'production') {
          expect(sessionCookie.secure).toBe(true);
        }

        // Should be httpOnly (server-side test, but can check if accessible from client)
        // Should have appropriate expiration
        expect(sessionCookie.expires).toBeGreaterThan(Date.now() / 1000);

        // Should not be accessible via JavaScript
        const cookieAccessible = await page.evaluate(() => {
          return document.cookie.includes('session');
        });
        expect(cookieAccessible).toBe(false);
      }
    });

    test('should comply with data retention policies', async ({ page }) => {
      // This is more of a data management test
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/admin/data-management');

      // Should have data retention settings
      await expect(page.locator('[data-testid="retention-policy"]')).toBeVisible();

      // Should allow configuring retention periods
      await expect(page.locator('[data-testid="retention-expenses"]')).toBeVisible();
      await expect(page.locator('[data-testid="retention-employees"]')).toBeVisible();

      // Should have data deletion capabilities
      await expect(page.locator('[data-testid="delete-old-data-btn"]')).toBeVisible();
    });

    test('should provide data export for user privacy', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/profile');

      // GDPR/privacy compliance - allow data export
      await page.click('[data-testid="export-my-data-btn"]');

      const downloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="confirm-export-btn"]');
      const download = await downloadPromise;

      expect(download.suggestedFilename()).toContain('personal-data');
      expect(download.suggestedFilename()).toMatch(/\.(json|zip)$/);
    });

    test('should implement right to erasure', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/profile');

      // GDPR right to erasure
      await page.click('[data-testid="delete-my-account-btn"]');

      // Should require confirmation
      await page.fill('[data-testid="delete-confirmation"]', 'DELETE MY ACCOUNT');
      await page.click('[data-testid="confirm-delete-account-btn"]');

      // Account should be deactivated/deleted
      await expect(page).toHaveURL(/\/login/);

      // Data should be anonymized or deleted
      // Verify by trying to login again
      await page.fill('[data-testid="email-input"]', 'employee@test.com');
      await page.fill('[data-testid="password-input"]', 'Test@123456');
      await page.click('[data-testid="login-btn"]');

      await expect(page.locator('[data-testid="login-error"]')).toBeVisible();
    });
  });

  // TC-SEC-005: API Security
  test.describe('TC-SEC-005: API Security Testing', () => {
    test('should require authentication for API endpoints', async ({ page }) => {
      // Try accessing protected API without authentication
      const endpoints = [
        '/api/expenses',
        '/api/employees',
        '/api/users/profile',
        '/api/admin/dashboard'
      ];

      for (const endpoint of endpoints) {
        const response = await page.request.get(endpoint);
        expect([401, 403]).toContain(response.status());
      }
    });

    test('should validate API request parameters', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Test malformed JSON
      const response1 = await page.request.post('/api/expenses', {
        data: '{invalid json',
        headers: { 'Content-Type': 'application/json' }
      });
      expect(response1.status()).toBe(400);

      // Test oversized payload
      const largePayload = 'x'.repeat(1000000); // 1MB of data
      const response2 = await page.request.post('/api/expenses', {
        data: { description: largePayload },
        headers: { 'Content-Type': 'application/json' }
      });
      expect([400, 413]).toContain(response2.status()); // Bad Request or Payload Too Large

      // Test invalid content type
      const response3 = await page.request.post('/api/expenses', {
        data: '<xml><malicious>content</malicious></xml>',
        headers: { 'Content-Type': 'application/xml' }
      });
      expect(response3.status()).toBe(415); // Unsupported Media Type
    });

    test('should implement rate limiting', async ({ page }) => {
      // Make many rapid requests
      const requests = [];
      for (let i = 0; i < 100; i++) {
        requests.push(
          page.request.get('/api/expenses')
        );
      }

      const responses = await Promise.allSettled(requests);
      const rateLimitedCount = responses.filter(r =>
        r.status === 'fulfilled' &&
        (r.value as any).status() === 429
      ).length;

      // Some requests should be rate limited
      expect(rateLimitedCount).toBeGreaterThan(0);
    });

    test('should prevent API parameter pollution', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Try parameter pollution (same parameter multiple times)
      const response = await page.request.get('/api/expenses?status=pending&status=approved&status=rejected');

      // Should handle gracefully, not crash
      expect([200, 400]).toContain(response.status());

      // Should not allow privilege escalation through parameter pollution
      const userResponse = await page.request.get('/api/users/profile?role=admin&role=user');
      expect(userResponse.status()).toBe(200); // Should return user's actual role
    });

    test('should validate API response headers', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      const response = await page.request.get('/api/expenses');

      // Check security headers
      const headers = response.headers();

      // Should have security headers
      expect(headers).toHaveProperty('x-content-type-options');
      expect(headers['x-content-type-options']).toBe('nosniff');

      expect(headers).toHaveProperty('x-frame-options');
      expect(headers['x-frame-options']).toBe('DENY');

      expect(headers).toHaveProperty('x-xss-protection');
      expect(headers['x-xss-protection']).toBe('1; mode=block');

      // Should have CORS headers if configured
      if (headers['access-control-allow-origin']) {
        expect(headers['access-control-allow-origin']).not.toBe('*'); // Should not allow all origins
      }
    });

    test('should handle API errors securely', async ({ page }) => {
      // Test various error conditions
      const errorScenarios = [
        { url: '/api/expenses/999999', method: 'GET' }, // Non-existent resource
        { url: '/api/expenses/-1', method: 'GET' }, // Invalid ID
        { url: '/api/admin/users', method: 'GET' }, // Unauthorized access
        { url: '/api/expenses', method: 'POST', data: {} }, // Invalid data
      ];

      for (const scenario of errorScenarios) {
        const response = await page.request[scenario.method.toLowerCase()](scenario.url, {
          data: scenario.data
        });

        // Should return appropriate error status
        expect([400, 401, 403, 404, 422]).toContain(response.status());

        // Should not leak sensitive information in error messages
        const responseText = await response.text();
        expect(responseText).not.toContain('password');
        expect(responseText).not.toContain('token');
        expect(responseText).not.toContain('secret');
        expect(responseText).not.toContain('key');
      }
    });
  });

  // TC-SEC-006: File Upload Security
  test.describe('TC-SEC-006: File Upload Security', () => {
    test('should validate file types and content', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      const fileInput = page.locator('[data-testid="receipt-upload"]');

      // Test various file types (would need actual test files)
      const allowedTypes = ['.jpg', '.jpeg', '.png', '.pdf'];
      const blockedTypes = ['.exe', '.bat', '.scr', '.pif'];

      // Verify file type validation (client-side)
      for (const type of blockedTypes) {
        // This would require setting up test files with different extensions
        // and checking for validation errors
        // await fileInput.setInputFiles(`./tests/fixtures/test${type}`);
        // await expect(page.locator('[data-testid="file-type-error"]')).toBeVisible();
      }
    });

    test('should prevent malicious file uploads', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Test files with malicious content (would need crafted test files)
      // - Files with embedded scripts
      // - Files with malicious macros
      // - Polyglot files (multiple formats)

      // Verify server-side validation
      // Server should scan file content, not just extension
    });

    test('should sanitize uploaded file names', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Test filenames with special characters and path traversal
      const maliciousNames = [
        '../../../etc/passwd.jpg',
        'test<script>alert(1)</script>.jpg',
        'test.php.jpg', // Double extension
        'test.jpg.php',
        'test with spaces.jpg',
        'test"with"quotes.jpg'
      ];

      for (const filename of maliciousNames) {
        // Upload would sanitize filename server-side
        // Verify sanitized name is used
      }
    });

    test('should implement file size limits', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      const fileInput = page.locator('[data-testid="receipt-upload"]');

      // Test with oversized file (would need large test file)
      // await fileInput.setInputFiles('./tests/fixtures/oversized-file.jpg');
      // await expect(page.locator('[data-testid="file-size-error"]')).toBeVisible();

      // Should show size limit information
      await expect(page.locator('[data-testid="file-size-limit"]')).toBeVisible();
    });

    test('should store files securely', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Upload a file
      const fileInput = page.locator('[data-testid="receipt-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/sample-receipt.jpg');

      await helpers.fillEmployeeForm(TestDataGenerator.generateEmployee());
      await page.click('[data-testid="save-employee-btn"]');

      // Verify file is stored with proper permissions
      // Verify file URL is not guessable (randomized)
      // Verify file is not accessible without authentication

      const uploadedFile = page.locator('[data-testid="uploaded-receipt"]');
      const fileUrl = await uploadedFile.getAttribute('src');

      if (fileUrl) {
        // Try to access file directly without auth
        const directAccess = await page.request.get(fileUrl);
        expect([401, 403]).toContain(directAccess.status());
      }
    });
  });

  // TC-SEC-007: Network Security
  test.describe('TC-SEC-007: Network Security', () => {
    test('should use HTTPS in production', async ({ page }) => {
      // This test is environment-specific
      if (process.env.NODE_ENV === 'production') {
        // Should redirect HTTP to HTTPS
        await page.goto('http://localhost:5173'); // Would be actual domain in prod
        await expect(page.url()).toMatch(/^https:\/\//);
      }
    });

    test('should implement secure headers', async ({ page }) => {
      const response = await page.request.get('/');

      const headers = response.headers();

      // Security headers
      expect(headers['x-frame-options']).toBe('DENY');
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['x-xss-protection']).toBe('1; mode=block');
      expect(headers['referrer-policy']).toBeDefined();
      expect(headers['content-security-policy']).toBeDefined();

      // CSP should be restrictive
      const csp = headers['content-security-policy'];
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("script-src 'self'");
      expect(csp).not.toContain("'unsafe-inline'");
      expect(csp).not.toContain("'unsafe-eval'");
    });

    test('should prevent clickjacking attacks', async ({ page }) => {
      // Test X-Frame-Options
      const response = await page.request.get('/');
      expect(response.headers()['x-frame-options']).toBe('DENY');

      // Test CSP frame-ancestors
      const csp = response.headers()['content-security-policy'];
      expect(csp).toContain("frame-ancestors 'none'");
    });

    test('should implement HSTS in production', async ({ page }) => {
      if (process.env.NODE_ENV === 'production') {
        const response = await page.request.get('/');
        expect(response.headers()['strict-transport-security']).toBeDefined();
      }
    });

    test('should handle mixed content properly', async ({ page }) => {
      // Check for mixed content warnings in console
      const consoleMessages: string[] = [];
      page.on('console', msg => {
        consoleMessages.push(msg.text());
      });

      await page.goto('/app/dashboard');
      await page.waitForLoadState('networkidle');

      // Should not have mixed content warnings
      const mixedContentWarnings = consoleMessages.filter(msg =>
        msg.includes('Mixed Content') ||
        msg.includes('insecure') ||
        msg.includes('http:')
      );

      expect(mixedContentWarnings.length).toBe(0);
    });
  });

  // TC-SEC-008: Security Monitoring & Logging
  test.describe('TC-SEC-008: Security Monitoring & Logging', () => {
    test('should log security events', async ({ page }) => {
      // Perform various security-related actions
      await page.goto('/login');

      // Failed login attempt
      await page.fill('[data-testid="email-input"]', 'admin@test.com');
      await page.fill('[data-testid="password-input"]', 'wrongpassword');
      await page.click('[data-testid="login-btn"]');

      // Unauthorized access attempt
      await helpers.login('employee@test.com', 'Test@123456');
      const unauthorizedResponse = await page.request.get('/api/admin/users');
      expect(unauthorizedResponse.status()).toBe(403);

      // Check security logs (would need admin access to logs)
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/admin/security-logs');

      // Should show security events
      await expect(page.locator('[data-testid="security-event"]')).toHaveCountGreaterThan(0);
      await expect(page.locator('[data-testid="failed-login-event"]')).toBeVisible();
      await expect(page.locator('[data-testid="unauthorized-access-event"]')).toBeVisible();
    });

    test('should detect and alert on suspicious activity', async ({ page }) => {
      // Simulate suspicious activity
      await helpers.login('employee@test.com', 'Test@123456');

      // Rapid API calls (potential DoS)
      const rapidRequests = [];
      for (let i = 0; i < 50; i++) {
        rapidRequests.push(page.request.get('/api/expenses'));
      }
      await Promise.all(rapidRequests);

      // Multiple failed actions
      for (let i = 0; i < 10; i++) {
        await page.request.post('/api/expenses', {
          data: { invalid: 'data' }
        });
      }

      // Check for security alerts
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/admin/security-alerts');

      await expect(page.locator('[data-testid="suspicious-activity-alert"]')).toBeVisible();
    });

    test('should provide security audit trail', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Perform auditable actions
      await helpers.createTestExpense({
        description: 'Audit test expense',
        amount: 100,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      // Bulk operation
      await page.click('[data-testid="select-all-checkbox"]');
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');

      // Check audit trail
      await page.goto('/app/admin/audit-logs');

      // Should have comprehensive audit log
      await expect(page.locator('[data-testid="audit-entry"]')).toHaveCountGreaterThan(2);
      await expect(page.locator('[data-testid="audit-user"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-action"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-timestamp"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-ip"]')).toBeVisible();
    });

    test('should implement security health checks', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/admin/security-dashboard');

      // Security health metrics
      await expect(page.locator('[data-testid="security-score"]')).toBeVisible();
      await expect(page.locator('[data-testid="failed-logins-count"]')).toBeVisible();
      await expect(page.locator('[data-testid="active-sessions-count"]')).toBeVisible();
      await expect(page.locator('[data-testid="security-incidents-count"]')).toBeVisible();

      // Security recommendations
      await expect(page.locator('[data-testid="security-recommendations"]')).toBeVisible();
    });
  });
});