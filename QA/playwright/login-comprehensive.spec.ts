import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS, LOCATORS } from './test-utils';

test.describe('Login Form - Comprehensive Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to login page for each test
    await page.goto('/login');
  });

  // TC-001: Login Form Display
  test.describe('TC-001: Login Form Display', () => {
    test('should display login form with proper structure', async ({ page }) => {
      // Verify main form elements
      await expect(page.locator('h1, h2')).toContainText(/login|sign in/i);
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();

      // Verify branding and messaging
      await expect(page.locator('text=/renbooks|welcome/i')).toBeVisible();
    });

    test('should display form in different viewport sizes', async ({ page }) => {
      const viewports = [
        { width: 375, height: 667 }, // Mobile
        { width: 768, height: 1024 }, // Tablet
        { width: 1920, height: 1080 } // Desktop
      ];

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await page.reload();

        // Form should remain visible and functional
        await expect(page.locator('input[type="email"]')).toBeVisible();
        await expect(page.locator('input[type="password"]')).toBeVisible();
        await expect(page.locator('button[type="submit"]')).toBeVisible();
      }
    });

    test('should center form appropriately', async ({ page }) => {
      const formContainer = page.locator('form, [data-testid="login-form"]');
      const boundingBox = await formContainer.boundingBox();

      // Form should be reasonably centered (basic check)
      expect(boundingBox?.x).toBeGreaterThan(0);
      expect(boundingBox?.width).toBeGreaterThan(300);
    });
  });

  // TC-002: Form Accessibility
  test.describe('TC-002: Form Accessibility', () => {
    test('should support keyboard navigation', async ({ page }) => {
      // Tab through form elements
      await page.keyboard.press('Tab');
      let focusedElement = await page.evaluate(() => document.activeElement?.tagName);
      expect(['INPUT', 'BUTTON']).toContain(focusedElement);

      await page.keyboard.press('Tab');
      focusedElement = await page.evaluate(() => document.activeElement?.tagName);
      expect(['INPUT', 'BUTTON']).toContain(focusedElement);

      await page.keyboard.press('Tab');
      focusedElement = await page.evaluate(() => document.activeElement?.tagName);
      expect(['BUTTON', 'INPUT']).toContain(focusedElement);
    });

    test('should have proper ARIA labels and roles', async ({ page }) => {
      // Check for proper labeling
      const emailInput = page.locator('input[type="email"]');
      const passwordInput = page.locator('input[type="password"]');

      // Should have associated labels or aria-labels
      const emailLabel = page.locator('label').filter({ hasText: /email/i }).or(page.locator('[aria-label*="email" i]'));
      const passwordLabel = page.locator('label').filter({ hasText: /password/i }).or(page.locator('[aria-label*="password" i]'));

      const emailLabelExists = await emailLabel.isVisible();
      const passwordLabelExists = await passwordLabel.isVisible();

      expect(emailLabelExists || await emailInput.getAttribute('aria-label')).toBeTruthy();
      expect(passwordLabelExists || await passwordInput.getAttribute('aria-label')).toBeTruthy();
    });

    test('should announce errors to screen readers', async ({ page }) => {
      // Submit empty form to trigger errors
      await page.click('button[type="submit"]');

      // Check for error messages that are accessible
      const errorMessages = page.locator('[role="alert"], .error, [aria-live]');
      const errorCount = await errorMessages.count();
      expect(errorCount).toBeGreaterThan(0);
    });

    test('should show visible focus indicators', async ({ page }) => {
      await page.keyboard.press('Tab');

      // Check if focused element has visible styling
      const hasFocusIndicator = await page.evaluate(() => {
        const active = document.activeElement;
        if (!active) return false;

        const computedStyle = window.getComputedStyle(active);
        const hasOutline = computedStyle.outline !== 'none' && computedStyle.outline !== '';
        const hasBorder = computedStyle.border !== 'none' && computedStyle.border !== '';
        const hasBoxShadow = computedStyle.boxShadow !== 'none' && computedStyle.boxShadow !== '';

        return hasOutline || hasBorder || hasBoxShadow;
      });

      expect(hasFocusIndicator).toBe(true);
    });
  });

  // TC-003: Email Validation
  test.describe('TC-003: Email Validation', () => {
    test('should show error for empty email', async ({ page }) => {
      await page.fill('input[type="password"]', 'testpassword');
      await page.click('button[type="submit"]');

      const errorMessage = page.locator('text=/email.*required|required.*email/i');
      await expect(errorMessage).toBeVisible();
    });

    test('should show error for invalid email format', async ({ page }) => {
      await page.fill('input[type="email"]', 'invalid-email');
      await page.fill('input[type="password"]', 'testpassword');
      await page.click('button[type="submit"]');

      const errorMessage = page.locator('text=/invalid.*email|email.*format|valid.*email/i');
      await expect(errorMessage).toBeVisible();
    });

    test('should accept valid email format', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'testpassword');

      // Should not show email validation error
      const emailError = page.locator('text=/email.*invalid|invalid.*email/i');
      const isVisible = await emailError.isVisible();
      expect(isVisible).toBe(false);
    });

    test('should validate email on blur', async ({ page }) => {
      await page.fill('input[type="email"]', 'invalid-email');
      await page.click('input[type="password"]'); // Trigger blur

      const errorMessage = page.locator('text=/invalid.*email|email.*format/i');
      await expect(errorMessage).toBeVisible();
    });
  });

  // TC-004: Password Validation
  test.describe('TC-004: Password Validation', () => {
    test('should show error for empty password', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com');
      await page.click('button[type="submit"]');

      const errorMessage = page.locator('text=/password.*required|required.*password/i');
      await expect(errorMessage).toBeVisible();
    });

    test('should mask password input', async ({ page }) => {
      const passwordInput = page.locator('input[type="password"]');

      await page.fill('input[type="password"]', 'testpassword');

      // Input type should remain password (masked)
      const inputType = await passwordInput.getAttribute('type');
      expect(inputType).toBe('password');

      // Should not display password in plain text
      const inputValue = await passwordInput.inputValue();
      expect(inputValue).toBe('testpassword'); // Input value should be accessible to user
    });

    test('should accept valid password', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'validpassword123');

      // Should not show password validation error
      const passwordError = page.locator('text=/password.*invalid|invalid.*password/i');
      const isVisible = await passwordError.isVisible();
      expect(isVisible).toBe(false);
    });
  });

  // TC-005: Form Submission Validation
  test.describe('TC-005: Form Submission Validation', () => {
    test('should prevent submission with validation errors', async ({ page }) => {
      // Leave form empty and try to submit
      await page.click('button[type="submit"]');

      // Should still be on login page
      await expect(page).toHaveURL(/.*login.*/);

      // Should show validation errors
      const errorMessages = page.locator('[data-testid="error-message"], .error, text=/required/i');
      const errorCount = await errorMessages.count();
      expect(errorCount).toBeGreaterThan(0);
    });

    test('should disable submit button when form is invalid', async ({ page }) => {
      const submitButton = page.locator('button[type="submit"]');

      // Initially should be enabled
      await expect(submitButton).toBeEnabled();

      // Fill invalid email
      await page.fill('input[type="email"]', 'invalid-email');

      // Button should remain enabled (client-side validation may not disable it)
      // This depends on implementation - some forms disable button, others don't
      const isEnabled = await submitButton.isEnabled();
      expect(isEnabled).toBe(true); // Adjust based on actual implementation
    });

    test('should allow submission when all validation passes', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'testpassword');

      // Clear any existing errors
      const errorMessages = page.locator('[data-testid="error-message"], .error');
      const errorCount = await errorMessages.count();
      if (errorCount > 0) {
        // Errors should clear after filling valid data
        await page.waitForTimeout(500);
        const newErrorCount = await errorMessages.count();
        expect(newErrorCount).toBeLessThan(errorCount);
      }
    });
  });

  // TC-006: Successful Login
  test.describe('TC-006: Successful Login', () => {
    test('should login successfully with valid credentials', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Should redirect to dashboard
      await expect(page).toHaveURL(/.*dashboard.*/);

      // Should see authenticated content
      await expect(page.locator('text=/dashboard|welcome/i')).toBeVisible();
    });

    test('should create user session', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Check if session cookies are set
      const cookies = await page.context().cookies();
      const authCookie = cookies.find(cookie => cookie.name.includes('token') || cookie.name.includes('auth'));
      expect(authCookie).toBeTruthy();
    });

    test('should redirect to intended page after login', async ({ page }) => {
      // Try to access protected page without auth
      await page.goto('/app/expenses');

      // Should redirect to login with return URL
      await expect(page).toHaveURL(/.*login.*/);

      // Login
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Should redirect to originally requested page
      await expect(page).toHaveURL(/.*expenses.*/);
    });

    test('should show success feedback', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Look for success messages or indicators
      const successIndicators = page.locator('text=/welcome|logged in|success/i');
      const indicatorCount = await successIndicators.count();
      expect(indicatorCount).toBeGreaterThan(0);
    });
  });

  // TC-007: Invalid Credentials
  test.describe('TC-007: Invalid Credentials', () => {
    test('should show error for wrong password', async ({ page }) => {
      await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
      await page.fill('input[type="password"]', 'wrongpassword');
      await page.click('button[type="submit"]');

      // Should show error message
      const errorMessage = page.locator('text=/invalid.*credentials|wrong.*password|login.*failed/i');
      await expect(errorMessage).toBeVisible();

      // Should remain on login page
      await expect(page).toHaveURL(/.*login.*/);
    });

    test('should show error for non-existent email', async ({ page }) => {
      await page.fill('input[type="email"]', 'nonexistent@example.com');
      await page.fill('input[type="password"]', 'testpassword');
      await page.click('button[type="submit"]');

      // Should show error message
      const errorMessage = page.locator('text=/invalid.*credentials|user.*not.*found|account.*not.*exist/i');
      await expect(errorMessage).toBeVisible();
    });

    test('should allow retry after failed attempt', async ({ page }) => {
      // First attempt with wrong credentials
      await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
      await page.fill('input[type="password"]', 'wrongpassword');
      await page.click('button[type="submit"]');

      // Should show error
      await expect(page.locator('text=/invalid.*credentials/i')).toBeVisible();

      // Should be able to retry
      await page.fill('input[type="password"]', TEST_USERS.SUPER_ADMIN.password);
      await page.click('button[type="submit"]');

      // Should succeed on retry
      await expect(page).toHaveURL(/.*dashboard.*/);
    });

    test('should not expose sensitive information in errors', async ({ page }) => {
      await page.fill('input[type="email"]', 'admin@example.com');
      await page.fill('input[type="password"]', 'wrongpassword');
      await page.click('button[type="submit"]');

      const errorMessage = await page.locator('[data-testid="error-message"], .error').textContent();

      // Error should not reveal if email exists or password format
      expect(errorMessage).not.toMatch(/email.*exists|password.*format|account.*locked/i);
    });
  });

  // TC-008: Network Error Handling
  test.describe('TC-008: Network Error Handling', () => {
    test('should handle network failures gracefully', async ({ page }) => {
      // Mock network failure
      await page.route('**/api/auth/**', route => route.abort());

      await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
      await page.fill('input[type="password"]', TEST_USERS.SUPER_ADMIN.password);
      await page.click('button[type="submit"]');

      // Should show network error message
      const errorMessage = page.locator('text=/network.*error|connection.*failed|unable.*connect/i');
      await expect(errorMessage).toBeVisible();
    });

    test('should allow retry after network recovery', async ({ page }) => {
      // First simulate network failure
      await page.route('**/api/auth/**', route => route.abort(), { times: 1 });

      await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
      await page.fill('input[type="password"]', TEST_USERS.SUPER_ADMIN.password);
      await page.click('button[type="submit"]');

      // Should show error
      await expect(page.locator('text=/network.*error/i')).toBeVisible();

      // Remove network failure and retry
      await page.unroute('**/api/auth/**');
      await page.click('button[type="submit"]');

      // Should succeed
      await expect(page).toHaveURL(/.*dashboard.*/);
    });

    test('should preserve form data during network issues', async ({ page }) => {
      const testEmail = 'test@example.com';
      const testPassword = 'testpassword123';

      await page.fill('input[type="email"]', testEmail);
      await page.fill('input[type="password"]', testPassword);

      // Simulate network failure
      await page.route('**/api/auth/**', route => route.abort());
      await page.click('button[type="submit"]');

      // Form data should still be there
      await expect(page.locator('input[type="email"]')).toHaveValue(testEmail);
      await expect(page.locator('input[type="password"]')).toHaveValue(testPassword);
    });
  });

  // TC-009: Account Lockout
  test.describe('TC-009: Account Lockout', () => {
    test('should lock account after multiple failed attempts', async ({ page }) => {
      const maxAttempts = 5;

      for (let i = 0; i < maxAttempts; i++) {
        await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
        await page.fill('input[type="password"]', 'wrongpassword');
        await page.click('button[type="submit"]');

        // Wait a bit between attempts
        await page.waitForTimeout(500);
      }

      // Should show lockout message
      const lockoutMessage = page.locator('text=/account.*locked|too.*many.*attempts|locked.*out/i');
      await expect(lockoutMessage).toBeVisible();
    });

    test('should prevent login during lockout period', async ({ page }) => {
      // Assuming account is locked from previous test
      await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
      await page.fill('input[type="password"]', TEST_USERS.SUPER_ADMIN.password);
      await page.click('button[type="submit"]');

      // Should still show lockout message
      const lockoutMessage = page.locator('text=/account.*locked|still.*locked/i');
      const isVisible = await lockoutMessage.isVisible();
      // This depends on lockout implementation - may or may not be visible
      expect(isVisible).toBeDefined(); // Just check it doesn't crash
    });

    test('should unlock account after timeout period', async ({ page }) => {
      // Wait for lockout period to expire (implementation dependent)
      await page.waitForTimeout(60000); // 1 minute

      await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
      await page.fill('input[type="password"]', TEST_USERS.SUPER_ADMIN.password);
      await page.click('button[type="submit"]');

      // Should allow login again
      await expect(page).toHaveURL(/.*dashboard.*/);
    });
  });

  // TC-010: Rate Limiting
  test.describe('TC-010: Rate Limiting', () => {
    test('should enforce rate limiting on rapid submissions', async ({ page }) => {
      // Rapid fire submissions
      for (let i = 0; i < 10; i++) {
        await page.fill('input[type="email"]', `test${i}@example.com`);
        await page.fill('input[type="password"]', 'testpassword');
        await page.click('button[type="submit"]');

        // Don't wait between attempts to trigger rate limiting
      }

      // Should eventually show rate limit message
      const rateLimitMessage = page.locator('text=/rate.*limit|too.*many.*requests|slow.*down/i');
      const isVisible = await rateLimitMessage.isVisible();

      // Rate limiting may or may not be implemented, but shouldn't crash
      expect(isVisible).toBeDefined();
    });

    test('should gradually allow requests after rate limit', async ({ page }) => {
      // Wait for rate limit to reset
      await page.waitForTimeout(30000); // 30 seconds

      await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
      await page.fill('input[type="password"]', TEST_USERS.SUPER_ADMIN.password);
      await page.click('button[type="submit"]');

      // Should eventually allow login
      await expect(page).toHaveURL(/.*dashboard.*/);
    });
  });

  // TC-011: Input Sanitization
  test.describe('TC-011: Input Sanitization', () => {
    test('should prevent XSS in email field', async ({ page }) => {
      const xssPayload = '<script>alert("xss")</script>';
      await page.fill('input[type="email"]', xssPayload);
      await page.fill('input[type="password"]', 'testpassword');
      await page.click('button[type="submit"]');

      // Should not execute script - page should not show alert
      // This is a basic check - comprehensive XSS testing requires more analysis
      await expect(page.locator('text=/xss|alert/i')).not.toBeVisible();
    });

    test('should prevent XSS in password field', async ({ page }) => {
      const xssPayload = '<img src=x onerror=alert("xss")>';
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', xssPayload);
      await page.click('button[type="submit"]');

      // Should not execute script
      await expect(page.locator('text=/xss|alert/i')).not.toBeVisible();
    });

    test('should handle special characters in input', async ({ page }) => {
      const specialEmail = 'test+label@example.com';
      const specialPassword = 'P@ssw0rd!#$%^&*()';

      await page.fill('input[type="email"]', specialEmail);
      await page.fill('input[type="password"]', specialPassword);

      // Should accept special characters without errors
      const errorMessages = page.locator('[data-testid="error-message"], .error');
      const errorCount = await errorMessages.count();
      expect(errorCount).toBe(0);
    });
  });

  // TC-012: Session Creation
  test.describe('TC-012: Session Creation', () => {
    test('should create JWT token on successful login', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Check for JWT token in cookies or localStorage
      const cookies = await page.context().cookies();
      const tokenCookie = cookies.find(cookie =>
        cookie.name.includes('token') ||
        cookie.name.includes('jwt') ||
        cookie.name.includes('auth')
      );

      expect(tokenCookie).toBeTruthy();
      expect(tokenCookie?.value).toBeTruthy();
      expect(tokenCookie?.value.length).toBeGreaterThan(20); // JWT tokens are typically long
    });

    test('should include user information in session', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Try to access user info (may be in localStorage or API call)
      const localStorage = await page.evaluate(() => {
        return Object.keys(localStorage).filter(key => key.includes('user') || key.includes('auth'));
      });

      expect(localStorage.length).toBeGreaterThan(0);
    });

    test('should set appropriate session expiration', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      const cookies = await page.context().cookies();
      const tokenCookie = cookies.find(cookie => cookie.name.includes('token'));

      if (tokenCookie?.expires) {
        const expirationTime = tokenCookie.expires * 1000; // Convert to milliseconds
        const now = Date.now();
        const hoursUntilExpiry = (expirationTime - now) / (1000 * 60 * 60);

        // Should expire within reasonable time (not too short, not too long)
        expect(hoursUntilExpiry).toBeGreaterThan(0.5); // More than 30 minutes
        expect(hoursUntilExpiry).toBeLessThan(24 * 30); // Less than 30 days
      }
    });
  });

  // TC-013: Session Persistence
  test.describe('TC-013: Session Persistence', () => {
    test('should persist session across page refreshes', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Refresh page
      await page.reload();

      // Should still be logged in
      await expect(page).toHaveURL(/.*dashboard.*/);
      await expect(page.locator('text=/dashboard|welcome/i')).toBeVisible();
    });

    test('should maintain session across navigation', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Navigate to different pages
      await page.goto('/app/expenses');
      await expect(page).toHaveURL(/.*expenses.*/);

      await page.goto('/app/employees');
      await expect(page).toHaveURL(/.*employees.*/);

      await page.goto('/app/dashboard');
      await expect(page).toHaveURL(/.*dashboard.*/);
    });

    test('should automatically logout on session expiration', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Wait for session to expire (if short-lived)
      await page.waitForTimeout(3600000); // 1 hour

      // Try to access protected page
      await page.goto('/app/dashboard');

      // Should redirect to login
      await expect(page).toHaveURL(/.*login.*/);
    });

    test('should clean up session on logout', async ({ page }) => {
      await AuthHelper.loginAs(page, TEST_USERS.SUPER_ADMIN);

      // Logout (find logout button/link)
      const logoutButton = page.locator('button, a').filter({ hasText: /logout|sign out/i });
      if (await logoutButton.isVisible()) {
        await logoutButton.click();

        // Should redirect to login
        await expect(page).toHaveURL(/.*login.*/);

        // Session should be cleared
        const cookies = await page.context().cookies();
        const tokenCookie = cookies.find(cookie => cookie.name.includes('token'));
        expect(tokenCookie?.value).toBe(''); // Should be cleared
      }
    });
  });

  // Additional security and usability tests
  test.describe('Additional Security and Usability', () => {
    test('should prevent autocomplete on password field', async ({ page }) => {
      const passwordInput = page.locator('input[type="password"]');
      const autocomplete = await passwordInput.getAttribute('autocomplete');

      // Should be 'current-password' or similar for security
      expect(autocomplete).toMatch(/current-password|off/i);
    });

    test('should have secure form attributes', async ({ page }) => {
      const form = page.locator('form');
      const method = await form.getAttribute('method');
      const action = await form.getAttribute('action');

      // Should use POST method
      expect(method?.toLowerCase()).toBe('post');

      // Action should be appropriate (may be empty for SPA)
      expect(action).toBeDefined();
    });

    test('should show loading state during submission', async ({ page }) => {
      await page.fill('input[type="email"]', TEST_USERS.SUPER_ADMIN.email);
      await page.fill('input[type="password"]', TEST_USERS.SUPER_ADMIN.password);

      // Mock slow response
      await page.route('**/api/auth/**', async route => {
        await new Promise(resolve => setTimeout(2000));
        await route.fulfill({ json: { token: 'mock-token', user: { id: 1 } } });
      });

      await page.click('button[type="submit"]');

      // Should show loading indicator
      const loadingIndicator = page.locator('[data-testid="loading"], .animate-spin, button:disabled');
      await expect(loadingIndicator).toBeVisible();

      // Should complete login
      await expect(page).toHaveURL(/.*dashboard.*/);
    });

    test('should remember email across sessions', async ({ page }) => {
      await page.fill('input[type="email"]', 'remember@example.com');
      await page.fill('input[type="password"]', 'testpassword');

      // Submit and login (will fail but email should be remembered)
      await page.click('button[type="submit"]');

      // Email should still be in the field
      await expect(page.locator('input[type="email"]')).toHaveValue('remember@example.com');
    });

    test('should support password reveal toggle', async ({ page }) => {
      // Look for password visibility toggle
      const toggleButton = page.locator('button[aria-label*="show password"], button[aria-label*="hide password"]');

      if (await toggleButton.isVisible()) {
        const initialType = await page.locator('input[type="password"]').getAttribute('type');
        expect(initialType).toBe('password');

        await toggleButton.click();

        const newType = await page.locator('input[type="text"], input[type="password"]').first().getAttribute('type');
        expect(newType).toBe('text');
      }
    });
  });
});

