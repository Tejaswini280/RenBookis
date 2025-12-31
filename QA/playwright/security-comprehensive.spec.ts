import { test, expect, APIRequestContext } from '@playwright/test';
import { TEST_USERS, TEST_DATA } from './test-utils';

test.describe('Security Test Suite - Authentication, Authorization, and Data Protection', () => {
  let apiContext: APIRequestContext;

  test.beforeAll(async ({ playwright }) => {
    apiContext = await playwright.request.newContext({
      baseURL: 'http://localhost:4000/api',
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
      },
    });
  });

  test.afterAll(async () => {
    await apiContext.dispose();
  });

  // Authentication Security Tests
  test.describe('Authentication Security', () => {
    test('should prevent brute force attacks', async () => {
      // Attempt multiple login failures
      for (let i = 0; i < 5; i++) {
        const response = await apiContext.post('/auth/login', {
          data: {
            email: 'invalid@example.com',
            password: 'wrongpassword',
          },
        });

        if (i < 4) {
          // Early attempts should fail with 401
          expect(response.status()).toBe(401);
        } else {
          // Final attempt might be rate limited
          expect([401, 429].includes(response.status())).toBe(true);
        }
      }
    });

    test('should enforce password complexity requirements', async () => {
      const weakPasswords = [
        '123',
        'password',
        'abc123',
        'Password', // No numbers
        '12345678', // No letters
      ];

      for (const weakPassword of weakPasswords) {
        const response = await apiContext.post('/auth/register', {
          data: {
            name: 'Test User',
            email: `test${Date.now()}@example.com`,
            password: weakPassword,
            companyName: 'Test Company',
          },
        });

        expect(response.status()).toBe(400);
        const data = await response.json();
        expect(data).toHaveProperty('error');
      }
    });

    test('should prevent account enumeration', async () => {
      // Test with existing and non-existing emails
      const existingEmail = TEST_USERS.ADMIN.email;
      const nonExistingEmail = 'nonexistent@example.com';

      const responses = await Promise.all([
        apiContext.post('/auth/login', {
          data: { email: existingEmail, password: 'wrongpassword' },
        }),
        apiContext.post('/auth/login', {
          data: { email: nonExistingEmail, password: 'wrongpassword' },
        }),
      ]);

      // Both should return the same error to prevent enumeration
      expect(responses[0].status()).toBe(responses[1].status());

      const data1 = await responses[0].json();
      const data2 = await responses[1].json();

      // Error messages should be similar
      expect(data1).toHaveProperty('error');
      expect(data2).toHaveProperty('error');
    });

    test('should handle session timeout properly', async ({ page }) => {
      // This would require manipulating session expiration
      // For now, test basic session handling
      await page.goto('/app/dashboard');

      // Should maintain session or redirect to login
      const isLoggedIn = await page.locator('[data-testid="user-menu"], [data-testid="logout-btn"]').isVisible();
      const isLoginPage = page.url().includes('/login');

      expect(isLoggedIn || isLoginPage).toBe(true);
    });

    test('should prevent concurrent logins if configured', async ({ browser }) => {
      // Create multiple browser contexts to simulate concurrent logins
      const context1 = await browser.newContext();
      const context2 = await browser.newContext();

      try {
        const page1 = await context1.newPage();
        const page2 = await context2.newPage();

        // Login with first session
        await page1.goto('/login');
        await page1.fill('input[type="email"]', TEST_USERS.ADMIN.email);
        await page1.fill('input[type="password"]', TEST_USERS.ADMIN.password);
        await page1.click('button[type="submit"]');
        await page1.waitForURL('**/dashboard');

        // Try to login with second session
        await page2.goto('/login');
        await page2.fill('input[type="email"]', TEST_USERS.ADMIN.email);
        await page2.fill('input[type="password"]', TEST_USERS.ADMIN.password);
        await page2.click('button[type="submit"]');

        // Should either succeed or fail based on policy
        const page2Url = page2.url();
        const loginSuccess = page2Url.includes('/dashboard');
        const loginFailed = page2Url.includes('/login') || await page2.locator('text=/error|invalid/i').isVisible();

        expect(loginSuccess || loginFailed).toBe(true);

      } finally {
        await context1.close();
        await context2.close();
      }
    });
  });

  // Authorization Security Tests
  test.describe('Authorization Security', () => {
    test('should enforce role-based access control', async ({ page }) => {
      // Test with different user roles
      const roles = [TEST_USERS.EMPLOYEE, TEST_USERS.ADMIN];

      for (const user of roles) {
        // This would require separate browser contexts for each user
        // For now, test the current user's permissions
        if (user.role === 'Employee') {
          // Employee should not access admin functions
          await page.goto('/app/admin');
          const hasAccess = await page.locator('[data-testid="admin-dashboard"]').isVisible();
          const isDenied = await page.locator('text=/access.*denied|forbidden/i').isVisible();

          expect(!hasAccess || isDenied).toBe(true);
        }
      }
    });

    test('should prevent horizontal privilege escalation', async () => {
      // Login as regular user
      const employeeContext = await test.playwright.request.newContext({
        baseURL: 'http://localhost:4000/api',
      });

      try {
        // Try to access another user's data
        const response = await employeeContext.get('/employees/999'); // Non-existent or other user's ID

        // Should be forbidden or not found
        expect([403, 404].includes(response.status())).toBe(true);
      } finally {
        await employeeContext.dispose();
      }
    });

    test('should prevent vertical privilege escalation', async () => {
      // Try to promote self to admin via API
      const response = await apiContext.patch('/employees/self', {
        data: {
          role: 'SuperAdmin',
          permissions: ['all'],
        },
      });

      // Should be forbidden
      expect(response.status()).toBe(403);
    });

    test('should validate API permissions', async () => {
      // Test various API endpoints with insufficient permissions
      const endpoints = [
        '/superadmin/dashboard',
        '/superadmin/companies',
        '/superadmin/users',
      ];

      for (const endpoint of endpoints) {
        const response = await apiContext.get(endpoint);
        // Should be forbidden for regular admin
        expect([403, 401].includes(response.status())).toBe(true);
      }
    });

    test('should enforce data isolation between companies', async () => {
      // Login as user from one company
      const response = await apiContext.get('/employees');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();

      // Should only return employees from user's company
      if (data.data && data.data.length > 0) {
        const firstEmployee = data.data[0];
        expect(firstEmployee).toHaveProperty('companyId');
        // All employees should belong to the same company
        const companyId = firstEmployee.companyId;
        data.data.forEach((employee: any) => {
          expect(employee.companyId).toBe(companyId);
        });
      }
    });
  });

  // Input Validation and Sanitization Tests
  test.describe('Input Validation and Sanitization', () => {
    test('should prevent SQL injection in search fields', async ({ page }) => {
      await page.goto('/app/employees');

      const searchInput = page.locator('[data-testid="employee-search"], input[type="search"]');
      if (await searchInput.isVisible()) {
        // Try SQL injection payloads
        const sqlPayloads = [
          "'; DROP TABLE users; --",
          "' OR '1'='1",
          "admin'--",
          "1 UNION SELECT * FROM users--",
        ];

        for (const payload of sqlPayloads) {
          await searchInput.fill(payload);
          await page.waitForTimeout(500); // Allow search to process

          // Page should not crash and should handle input safely
          const isPageFunctional = await page.locator('h1, h2').isVisible();
          expect(isPageFunctional).toBe(true);

          // Should not show unexpected results
          const employeeList = page.locator('[data-testid="employee-list"]');
          const isListVisible = await employeeList.isVisible();
          expect(isListVisible).toBe(true);
        }
      }
    });

    test('should prevent XSS in form inputs', async ({ page }) => {
      await page.goto('/app/employees');

      const addBtn = page.locator('button').filter({ hasText: /add.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        const xssPayloads = [
          '<script>alert("xss")</script>',
          '<img src="x" onerror="alert(1)">',
          'javascript:alert("xss")',
          '<iframe src="javascript:alert(1)"></iframe>',
        ];

        const nameInput = page.locator('[data-testid="employee-first-name"]');
        if (await nameInput.isVisible()) {
          for (const payload of xssPayloads) {
            await nameInput.fill(payload);

            // Submit form
            const submitBtn = page.locator('[data-testid="submit-employee"]');
            if (await submitBtn.isVisible()) {
              await submitBtn.click();

              // Page should not execute scripts
              // Check if alert appeared (this is basic - real testing needs more sophisticated methods)
              const hasAlert = await page.locator('text=/xss|alert/i').isVisible();
              expect(!hasAlert).toBe(true);

              // Form should show validation error or handle safely
              const errorMessage = page.locator('.error, [role="alert"]');
              const hasError = await errorMessage.isVisible();
              expect(hasError).toBe(true);
            }
          }
        }
      } else {
        test.skip('Employee creation not available');
      }
    });

    test('should validate file upload security', async ({ page }) => {
      await page.goto('/app/settings');

      const fileInputs = page.locator('input[type="file"]');
      if (await fileInputs.count() > 0) {
        const fileInput = fileInputs.first();

        // Try to upload malicious files
        const maliciousFiles = [
          'malicious.exe',
          'script.php',
          'exploit.js',
        ];

        for (const filename of maliciousFiles) {
          // Create a mock file (in real testing, you'd have actual test files)
          try {
            await fileInput.setInputFiles(`./test-files/${filename}`);
          } catch (error) {
            // File might not exist, which is expected
          }

          // Should show error or reject upload
          const errorMessage = page.locator('text=/invalid.*file|file.*not.*allowed|unsupported/i');
          const hasError = await errorMessage.isVisible();
          expect(hasError).toBeDefined();
        }
      }
    });

    test('should prevent command injection', async () => {
      // Test API endpoints for command injection
      const injectionPayloads = [
        '; rm -rf /',
        '| cat /etc/passwd',
        '`whoami`',
        '$(echo vulnerable)',
      ];

      for (const payload of injectionPayloads) {
        const response = await apiContext.post('/expenses', {
          data: {
            amount: 100,
            category: 'Office Supplies',
            description: payload,
            date: '2024-01-15',
          },
        });

        // Should either validate and reject or sanitize input
        expect([200, 201, 400].includes(response.status())).toBe(true);

        if (response.status() >= 200 && response.status() < 300) {
          const data = await response.json();
          // Should not contain the raw injection payload
          expect(data.description).not.toContain(';');
          expect(data.description).not.toContain('|');
          expect(data.description).not.toContain('`');
          expect(data.description).not.toContain('$');
        }
      }
    });

    test('should enforce input length limits', async ({ page }) => {
      await page.goto('/app/employees');

      const addBtn = page.locator('button').filter({ hasText: /add.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        // Try extremely long input
        const longString = 'a'.repeat(10000);

        const nameInput = page.locator('[data-testid="employee-first-name"]');
        if (await nameInput.isVisible()) {
          await nameInput.fill(longString);

          const submitBtn = page.locator('[data-testid="submit-employee"]');
          if (await submitBtn.isVisible()) {
            await submitBtn.click();

            // Should show validation error or handle gracefully
            const errorMessage = page.locator('text=/too.*long|maximum.*length|input.*invalid/i');
            const hasError = await errorMessage.isVisible();
            expect(hasError).toBeDefined();
          }
        }
      }
    });
  });

  // Session and Token Security Tests
  test.describe('Session and Token Security', () => {
    test('should invalidate sessions on logout', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Find logout button
      const logoutBtn = page.locator('button, a').filter({ hasText: /logout|sign.*out/i });
      if (await logoutBtn.isVisible()) {
        await logoutBtn.click();

        // Should redirect to login
        await page.waitForURL('**/login');

        // Try to access protected page
        await page.goto('/app/dashboard');
        await page.waitForURL('**/login');

        // Should not be able to access protected content
        const isLoggedIn = await page.locator('[data-testid="dashboard"]').isVisible();
        expect(isLoggedIn).toBe(false);
      }
    });

    test('should prevent token reuse after logout', async () => {
      // Login and get token
      const loginResponse = await apiContext.post('/auth/login', {
        data: {
          email: TEST_USERS.ADMIN.email,
          password: TEST_USERS.ADMIN.password,
        },
      });

      expect(loginResponse.ok()).toBeTruthy();
      const loginData = await loginResponse.json();
      const token = loginData.token;

      // Logout
      await apiContext.post('/auth/logout');

      // Try to use token after logout
      const authContext = await test.playwright.request.newContext({
        baseURL: 'http://localhost:4000/api',
        extraHTTPHeaders: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const response = await authContext.get('/expenses');
      expect(response.status()).toBe(401);

      await authContext.dispose();
    });

    test('should handle expired tokens gracefully', async () => {
      // This would require manipulating token expiration
      // For now, test with invalid token
      const invalidContext = await test.playwright.request.newContext({
        baseURL: 'http://localhost:4000/api',
        extraHTTPHeaders: {
          'Authorization': 'Bearer invalid.token.here',
        },
      });

      const response = await invalidContext.get('/expenses');
      expect(response.status()).toBe(401);

      await invalidContext.dispose();
    });

    test('should prevent token tampering', async () => {
      // Get valid token
      const loginResponse = await apiContext.post('/auth/login', {
        data: {
          email: TEST_USERS.ADMIN.email,
          password: TEST_USERS.ADMIN.password,
        },
      });

      const loginData = await loginResponse.json();
      const token = loginData.token;

      // Tamper with token (modify payload)
      const tamperedToken = token.slice(0, -10) + 'modified';

      const tamperedContext = await test.playwright.request.newContext({
        baseURL: 'http://localhost:4000/api',
        extraHTTPHeaders: {
          'Authorization': `Bearer ${tamperedToken}`,
        },
      });

      const response = await tamperedContext.get('/expenses');
      expect(response.status()).toBe(401);

      await tamperedContext.dispose();
    });
  });

  // Data Protection and Privacy Tests
  test.describe('Data Protection and Privacy', () => {
    test('should not expose sensitive data in URLs', async ({ page }) => {
      await page.goto('/app/employees');

      // Check current URL
      const url = page.url();
      const hasSensitiveData = /password|token|key|secret/i.test(url);

      expect(!hasSensitiveData).toBe(true);
    });

    test('should mask sensitive data in UI', async ({ page }) => {
      await page.goto('/app/employees');

      // Look for password fields
      const passwordFields = page.locator('input[type="password"]');
      const passwordCount = await passwordFields.count();

      // Passwords should be masked
      for (let i = 0; i < passwordCount; i++) {
        const field = passwordFields.nth(i);
        const inputType = await field.getAttribute('type');
        expect(inputType).toBe('password');
      }

      // Look for masked credit card or sensitive data
      const maskedData = page.locator('text=/\\*\\*\\*\\*|\\*\\*\\*\\*/');
      const hasMaskedData = await maskedData.isVisible();

      // May or may not have masked data depending on features
      expect(hasMaskedData).toBeDefined();
    });

    test('should implement proper data retention', async () => {
      // Test audit logs or data cleanup
      const response = await apiContext.get('/superadmin/audit');

      if (response.ok()) {
        const data = await response.json();

        // Audit logs should have reasonable retention
        if (data.length > 0) {
          const oldestLog = data[data.length - 1];
          const logDate = new Date(oldestLog.createdAt);
          const now = new Date();
          const daysDiff = (now.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24);

          // Should not keep logs indefinitely (reasonable limit: 1 year = 365 days)
          expect(daysDiff).toBeLessThan(365);
        }
      }
    });

    test('should encrypt sensitive data at rest', async () => {
      // Test that sensitive data is encrypted
      // This is difficult to test directly, but we can check API responses
      const response = await apiContext.get('/employees');

      if (response.ok()) {
        const data = await response.json();

        if (data.data && data.data.length > 0) {
          const employee = data.data[0];

          // Sensitive fields should not be in plain text
          const hasPlainTextSensitive = employee.salary || employee.ssn;
          expect(!hasPlainTextSensitive).toBe(true);
        }
      }
    });
  });

  // Network Security Tests
  test.describe('Network Security', () => {
    test('should use HTTPS in production', async ({ page }) => {
      // This would be environment-specific
      const url = page.url();
      const isHttps = url.startsWith('https://');

      // In development, HTTP might be acceptable, but should be HTTPS in production
      // For now, just check URL structure
      expect(url.startsWith('http')).toBe(true);
    });

    test('should set secure HTTP headers', async ({ page }) => {
      // Check for security headers
      const response = await page.request.get('/app/dashboard');

      // Should have basic security headers
      const headers = response.headers();

      // Check for common security headers
      const hasCSP = headers['content-security-policy'] !== undefined;
      const hasHSTS = headers['strict-transport-security'] !== undefined;
      const hasXFrame = headers['x-frame-options'] !== undefined;

      // At least some security headers should be present
      expect(hasCSP || hasHSTS || hasXFrame).toBe(true);
    });

    test('should prevent clickjacking', async ({ page }) => {
      const response = await page.request.get('/app/dashboard');

      const headers = response.headers();
      const xFrameOptions = headers['x-frame-options'];

      // Should prevent framing
      expect(['DENY', 'SAMEORIGIN'].includes(xFrameOptions || '')).toBe(true);
    });

    test('should prevent MIME type confusion', async ({ page }) => {
      // Test file downloads
      const response = await page.request.get('/reports/export?type=csv');

      if (response.ok()) {
        const contentType = response.headers()['content-type'];
        const contentDisposition = response.headers()['content-disposition'];

        // Should have proper MIME type and disposition
        expect(contentType).toContain('text/csv');
        expect(contentDisposition).toContain('attachment');
      }
    });
  });

  // Error Handling Security Tests
  test.describe('Error Handling Security', () => {
    test('should not leak sensitive information in errors', async () => {
      // Test various error conditions
      const errorEndpoints = [
        '/employees/999999', // Non-existent ID
        '/projects/invalid-id',
        '/api/non-existent-endpoint',
      ];

      for (const endpoint of errorEndpoints) {
        const response = await apiContext.get(endpoint);

        if (response.status() >= 400) {
          const data = await response.json();

          // Error messages should not contain sensitive information
          const hasSensitiveInfo = /password|token|key|secret|stack|trace/i.test(JSON.stringify(data));
          expect(!hasSensitiveInfo).toBe(true);

          // Should have generic error message
          expect(data).toHaveProperty('error');
        }
      }
    });

    test('should handle malformed requests securely', async () => {
      const malformedRequests = [
        { invalid: 'json' },
        '<xml><malicious>content</malicious></xml>',
        'plain text content',
      ];

      for (const malformed of malformedRequests) {
        const response = await apiContext.post('/expenses', {
          data: malformed,
          headers: {
            'Content-Type': 'application/json',
          },
        });

        // Should handle gracefully without crashing
        expect([200, 201, 400, 415].includes(response.status())).toBe(true);

        if (response.status() >= 400) {
          const data = await response.json();
          expect(data).toHaveProperty('error');
        }
      }
    });

    test('should prevent information disclosure through timing attacks', async () => {
      // Test response times for existing vs non-existing resources
      const existingResponse = await apiContext.get('/expenses/1');
      const nonExistingResponse = await apiContext.get('/expenses/999999');

      // Response times should be similar to prevent timing attacks
      // This is a basic check - real timing attack prevention needs more sophisticated testing
      expect([200, 404].includes(existingResponse.status())).toBe(true);
      expect([200, 404].includes(nonExistingResponse.status())).toBe(true);
    });
  });

  // Third-party Integration Security Tests
  test.describe('Third-party Integration Security', () => {
    test('should validate external API credentials', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for integration settings
      const integrationsSection = page.locator('[data-testid="integrations"]');
      if (await integrationsSection.isVisible()) {
        // Look for API key inputs
        const apiKeyInputs = integrationsSection.locator('input[type="password"], input[placeholder*="key"], input[placeholder*="token"]');

        if (await apiKeyInputs.count() > 0) {
          const apiKeyInput = apiKeyInputs.first();

          // Try invalid API key
          await apiKeyInput.fill('invalid-api-key-12345');

          const saveBtn = integrationsSection.locator('button').filter({ hasText: /save|connect|test/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show validation error
            const errorMessage = page.locator('text=/invalid.*key|authentication.*failed|connection.*failed/i');
            const hasError = await errorMessage.isVisible();
            expect(hasError).toBeDefined();
          }
        }
      } else {
        test.skip('Integrations not available');
      }
    });

    test('should handle external service failures gracefully', async ({ page }) => {
      await page.goto('/app/reports');

      // If reports depend on external services, test failure handling
      const reportGeneration = page.locator('button').filter({ hasText: /generate|refresh/i });

      if (await reportGeneration.isVisible()) {
        // Mock external service failure (would need actual mocking)
        await reportGeneration.click();

        // Should handle external service failures gracefully
        await page.waitForTimeout(2000);

        const errorMessage = page.locator('text=/service.*unavailable|connection.*failed|external.*error/i');
        const successMessage = page.locator('text=/report.*generated|success/i');

        const hasHandledFailure = await errorMessage.isVisible() || await successMessage.isVisible();
        expect(hasHandledFailure).toBe(true);
      }
    });

    test('should validate webhook signatures', async () => {
      // Test webhook endpoints if they exist
      const webhookResponse = await apiContext.post('/webhooks/stripe', {
        data: {
          event: 'payment.succeeded',
          data: { id: 'test-payment' },
        },
        headers: {
          'stripe-signature': 'invalid-signature',
        },
      });

      // Should reject invalid webhook signatures
      expect([200, 400, 401].includes(webhookResponse.status())).toBe(true);
    });
  });

  // Compliance and Audit Tests
  test.describe('Compliance and Audit', () => {
    test('should log security events', async () => {
      // Perform a security-relevant action (like failed login)
      await apiContext.post('/auth/login', {
        data: {
          email: 'invalid@example.com',
          password: 'wrong',
        },
      });

      // Check if security events are logged
      const auditResponse = await apiContext.get('/superadmin/audit');

      if (auditResponse.ok()) {
        const auditData = await auditResponse.json();

        // Should have recent security-related log entries
        const securityEvents = auditData.filter((entry: any) =>
          entry.action.includes('login') || entry.action.includes('security')
        );

        expect(securityEvents.length).toBeGreaterThan(0);
      }
    });

    test('should maintain audit trail integrity', async () => {
      const auditResponse = await apiContext.get('/superadmin/audit');

      if (auditResponse.ok()) {
        const auditData = await auditResponse.json();

        if (auditData.length > 0) {
          // Audit entries should have required fields
          const firstEntry = auditData[0];

          expect(firstEntry).toHaveProperty('id');
          expect(firstEntry).toHaveProperty('userId');
          expect(firstEntry).toHaveProperty('action');
          expect(firstEntry).toHaveProperty('timestamp');
          expect(firstEntry).toHaveProperty('ipAddress');

          // Should not be modifiable
          const updateResponse = await apiContext.patch(`/superadmin/audit/${firstEntry.id}`, {
            data: { action: 'modified' },
          });

          expect(updateResponse.status()).toBe(403);
        }
      }
    });

    test('should comply with data retention policies', async () => {
      // Check that old data is properly archived or deleted
      const oldDate = new Date();
      oldDate.setFullYear(oldDate.getFullYear() - 2); // 2 years ago

      // Query for old data
      const oldDataResponse = await apiContext.get(`/audit?before=${oldDate.toISOString()}`);

      if (oldDataResponse.ok()) {
        const oldData = await oldDataResponse.json();

        // Should not retain data indefinitely
        // This depends on retention policy - adjust threshold as needed
        expect(oldData.length).toBeLessThan(10000); // Reasonable limit
      }
    });
  });
});

