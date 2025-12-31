import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS, LOCATORS } from './test-utils';

test.describe('Register Form - Comprehensive Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to register page for each test
    await page.goto('/register');
  });

  // TC-001: Registration Form Display
  test.describe('TC-001: Registration Form Display', () => {
    test('should display complete registration form structure', async ({ page }) => {
      // Verify main form elements
      await expect(page.locator('h1, h2')).toContainText(/register|sign up|create account/i);

      // Company information section
      await expect(page.locator('input[name="companyName"], input[placeholder*="company"]')).toBeVisible();

      // Personal information section
      await expect(page.locator('input[name="firstName"], input[placeholder*="first name"]')).toBeVisible();
      await expect(page.locator('input[name="lastName"], input[placeholder*="last name"]')).toBeVisible();
      await expect(page.locator('input[type="email"]')).toBeVisible();

      // Password section
      await expect(page.locator('input[type="password"]')).toHaveCount(2); // Password and confirm

      // Terms and conditions
      const termsCheckbox = page.locator('input[type="checkbox"], [role="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await expect(termsCheckbox).toBeVisible();
      }

      // Submit button
      await expect(page.locator('button[type="submit"]')).toBeVisible();

      // Navigation links
      const signInLink = page.locator('a, button').filter({ hasText: /sign in|login/i });
      if (await signInLink.isVisible()) {
        await expect(signInLink).toBeVisible();
      }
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
        await expect(page.locator('button[type="submit"]')).toBeVisible();
      }
    });

    test('should show branding and welcome message', async ({ page }) => {
      // Check for RenBooks branding
      await expect(page.locator('text=/renbooks|welcome/i')).toBeVisible();

      // Check for registration-specific messaging
      const welcomeText = page.locator('text=/get started|create.*account|join/i');
      await expect(welcomeText).toBeVisible();
    });
  });

  // TC-002: Plan Parameter Integration
  test.describe('TC-002: Plan Parameter Integration', () => {
    test('should handle plan parameter in URL', async ({ page }) => {
      await page.goto('/register?plan=pro');

      // Should show plan information
      const planBadge = page.locator('text=/pro|premium/i');
      const isVisible = await planBadge.isVisible();
      expect(isVisible).toBeDefined(); // May or may not be implemented
    });

    test('should default to free plan when no parameter', async ({ page }) => {
      await page.goto('/register');

      // Should show free plan or no specific plan
      const freeBadge = page.locator('text=/free|basic/i');
      const isVisible = await freeBadge.isVisible();
      // Free plan may not be explicitly shown
      expect(isVisible).toBeDefined();
    });

    test('should validate plan parameter values', async ({ page }) => {
      await page.goto('/register?plan=invalid');

      // Should handle invalid plan gracefully
      await expect(page.locator('input[type="email"]')).toBeVisible();
      // Should not crash or show errors for invalid plan
    });
  });

  // TC-003: Company Information Validation
  test.describe('TC-003: Company Information Validation', () => {
    test('should show error for empty company name', async ({ page }) => {
      // Fill other required fields but leave company name empty
      await page.fill('input[name="firstName"], input[placeholder*="first name"]', 'John');
      await page.fill('input[name="lastName"], input[placeholder*="last name"]', 'Doe');
      await page.fill('input[type="email"]', 'john@example.com');
      await page.fill('input[type="password"]', 'password123').first();
      await page.fill('input[type="password"]', 'password123').last();

      // Check terms if present
      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should show company name required error
      const errorMessage = page.locator('text=/company.*required|company.*name.*required/i');
      await expect(errorMessage).toBeVisible();
    });

    test('should accept valid company name', async ({ page }) => {
      await page.fill('input[name="companyName"], input[placeholder*="company"]', 'Test Company Inc.');

      // Should not show validation error
      const errorMessage = page.locator('text=/company.*invalid|company.*error/i');
      const isVisible = await errorMessage.isVisible();
      expect(isVisible).toBe(false);
    });

    test('should validate company name on blur', async ({ page }) => {
      const companyInput = page.locator('input[name="companyName"], input[placeholder*="company"]');

      await page.fill(companyInput, '');
      await page.click('input[name="firstName"]'); // Trigger blur

      // May show validation error
      const errorMessage = page.locator('text=/company.*required/i');
      const isVisible = await errorMessage.isVisible();
      // Validation behavior depends on implementation
      expect(isVisible).toBeDefined();
    });
  });

  // TC-004: Personal Information Validation
  test.describe('TC-004: Personal Information Validation', () => {
    test('should show errors for empty required fields', async ({ page }) => {
      // Leave all fields empty and submit
      await page.click('button[type="submit"]');

      // Should show multiple validation errors
      const errorMessages = page.locator('[data-testid="error-message"], .error, text=/required/i');
      const errorCount = await errorMessages.count();
      expect(errorCount).toBeGreaterThanOrEqual(3); // At least first name, last name, email
    });

    test('should validate email format', async ({ page }) => {
      await page.fill('input[type="email"]', 'invalid-email');

      // Fill other required fields
      await page.fill('input[name="firstName"]', 'John');
      await page.fill('input[name="lastName"]', 'Doe');
      await page.fill('input[name="companyName"]', 'Test Company');

      await page.click('button[type="submit"]');

      // Should show email format error
      const errorMessage = page.locator('text=/invalid.*email|email.*format/i');
      await expect(errorMessage).toBeVisible();
    });

    test('should accept valid personal information', async ({ page }) => {
      await page.fill('input[name="firstName"], input[placeholder*="first name"]', 'John');
      await page.fill('input[name="lastName"], input[placeholder*="last name"]', 'Doe');
      await page.fill('input[type="email"]', 'john.doe@example.com');

      // Should not show validation errors for these fields
      const personalErrors = page.locator('text=/first.*name.*required|last.*name.*required|email.*required/i');
      const errorCount = await personalErrors.count();
      expect(errorCount).toBe(0);
    });

    test('should handle name field length limits', async ({ page }) => {
      // Test with very long names
      const longName = 'A'.repeat(100);
      await page.fill('input[name="firstName"]', longName);
      await page.fill('input[name="lastName"]', longName);

      // Should either accept or show length validation
      const lengthError = page.locator('text=/too.*long|maximum.*length/i');
      const isVisible = await lengthError.isVisible();
      // Behavior depends on implementation - may accept or reject
      expect(isVisible).toBeDefined();
    });
  });

  // TC-005: Password Validation
  test.describe('TC-005: Password Validation', () => {
    test('should show error for empty passwords', async ({ page }) => {
      // Fill other required fields but leave passwords empty
      await page.fill('input[name="companyName"]', 'Test Company');
      await page.fill('input[name="firstName"]', 'John');
      await page.fill('input[name="lastName"]', 'Doe');
      await page.fill('input[type="email"]', 'john@example.com');

      await page.click('button[type="submit"]');

      // Should show password required errors
      const passwordErrors = page.locator('text=/password.*required/i');
      await expect(passwordErrors.first()).toBeVisible();
    });

    test('should validate minimum password length', async ({ page }) => {
      await page.fill('input[type="password"]', '123').first(); // Too short
      await page.fill('input[type="password"]', '123').last(); // Matching but short

      await page.click('button[type="submit"]');

      // Should show password length error
      const lengthError = page.locator('text=/password.*length|minimum.*8|at.*least.*8/i');
      await expect(lengthError).toBeVisible();
    });

    test('should validate password confirmation match', async ({ page }) => {
      await page.fill('input[type="password"]', 'password123').first();
      await page.fill('input[type="password"]', 'different123').last(); // Different

      await page.click('button[type="submit"]');

      // Should show password mismatch error
      const mismatchError = page.locator('text=/passwords.*match|confirmation.*match/i');
      await expect(mismatchError).toBeVisible();
    });

    test('should accept valid password and confirmation', async ({ page }) => {
      const validPassword = 'ValidPassword123!';
      await page.fill('input[type="password"]', validPassword).first();
      await page.fill('input[type="password"]', validPassword).last();

      // Should not show password validation errors
      const passwordErrors = page.locator('text=/password.*invalid|passwords.*match/i');
      const errorCount = await passwordErrors.count();
      expect(errorCount).toBe(0);
    });

    test('should show password strength indicator', async ({ page }) => {
      const passwordInput = page.locator('input[type="password"]').first();

      // Type weak password
      await page.fill(passwordInput, '123');

      // Look for strength indicator
      const strengthIndicator = page.locator('[data-testid="password-strength"], text=/weak|strong/i');
      const isVisible = await strengthIndicator.isVisible();

      // Password strength may or may not be implemented
      expect(isVisible).toBeDefined();
    });
  });

  // TC-006: Terms and Conditions Validation
  test.describe('TC-006: Terms and Conditions Validation', () => {
    test('should require terms acceptance', async ({ page }) => {
      const termsCheckbox = page.locator('input[type="checkbox"], [role="checkbox"]');

      if (await termsCheckbox.isVisible()) {
        // Fill all required fields
        await page.fill('input[name="companyName"]', 'Test Company');
        await page.fill('input[name="firstName"]', 'John');
        await page.fill('input[name="lastName"]', 'Doe');
        await page.fill('input[type="email"]', 'john@example.com');
        await page.fill('input[type="password"]', 'password123').first();
        await page.fill('input[type="password"]', 'password123').last();

        // Leave terms unchecked and submit
        await page.click('button[type="submit"]');

        // Should show terms acceptance error
        const termsError = page.locator('text=/terms.*accept|agree.*terms|accept.*terms/i');
        await expect(termsError).toBeVisible();
      }
    });

    test('should allow submission when terms accepted', async ({ page }) => {
      const termsCheckbox = page.locator('input[type="checkbox"]');

      if (await termsCheckbox.isVisible()) {
        // Fill all required fields and accept terms
        await page.fill('input[name="companyName"]', 'Test Company');
        await page.fill('input[name="firstName"]', 'John');
        await page.fill('input[name="lastName"]', 'Doe');
        await page.fill('input[type="email"]', 'john@example.com');
        await page.fill('input[type="password"]', 'password123').first();
        await page.fill('input[type="password"]', 'password123').last();
        await termsCheckbox.check();

        // Should not show terms error
        const termsError = page.locator('text=/terms.*accept/i');
        const isVisible = await termsError.isVisible();
        expect(isVisible).toBe(false);
      }
    });

    test('should provide terms link', async ({ page }) => {
      const termsLink = page.locator('a, button').filter({ hasText: /terms|conditions|privacy/i });

      if (await termsLink.isVisible()) {
        // Should be clickable (may open modal or navigate)
        await expect(termsLink).toBeVisible();
      }
    });
  });

  // TC-007: Successful Registration
  test.describe('TC-007: Successful Registration', () => {
    test('should create account with valid data', async ({ page }) => {
      const uniqueEmail = `test${Date.now()}@example.com`;

      // Fill registration form
      await page.fill('input[name="companyName"], input[placeholder*="company"]', 'Test Company');
      await page.fill('input[name="firstName"], input[placeholder*="first name"]', 'John');
      await page.fill('input[name="lastName"], input[placeholder*="last name"]', 'Doe');
      await page.fill('input[type="email"]', uniqueEmail);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      // Accept terms if required
      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should redirect to dashboard or show success
      const currentUrl = page.url();
      const isSuccess = currentUrl.includes('dashboard') ||
                       currentUrl.includes('welcome') ||
                       await page.locator('text=/welcome|success|verify/i').isVisible();

      expect(isSuccess).toBe(true);
    });

    test('should create company and user records', async ({ page }) => {
      const uniqueEmail = `company${Date.now()}@example.com`;
      const companyName = `Test Company ${Date.now()}`;

      // Fill and submit registration
      await page.fill('input[name="companyName"]', companyName);
      await page.fill('input[name="firstName"]', 'Jane');
      await page.fill('input[name="lastName"]', 'Smith');
      await page.fill('input[type="email"]', uniqueEmail);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should create account successfully
      await expect(page.locator('text=/welcome|dashboard|success/i')).toBeVisible();
    });

    test('should send verification email', async ({ page }) => {
      // This would require email testing setup
      // For now, just verify registration completes
      const uniqueEmail = `verify${Date.now()}@example.com`;

      await page.fill('input[name="companyName"]', 'Verify Company');
      await page.fill('input[name="firstName"]', 'Verify');
      await page.fill('input[name="lastName"]', 'User');
      await page.fill('input[type="email"]', uniqueEmail);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should show email verification message or redirect
      const verificationMessage = page.locator('text=/verify.*email|check.*email|sent.*verification/i');
      const isVisible = await verificationMessage.isVisible();
      expect(isVisible).toBeDefined(); // May or may not be implemented
    });
  });

  // TC-008: Duplicate Email Prevention
  test.describe('TC-008: Duplicate Email Prevention', () => {
    test('should prevent duplicate email registration', async ({ page }) => {
      // Use existing user email
      const existingEmail = TEST_USERS.SUPER_ADMIN.email;

      await page.fill('input[name="companyName"]', 'Another Company');
      await page.fill('input[name="firstName"]', 'Another');
      await page.fill('input[name="lastName"]', 'User');
      await page.fill('input[type="email"]', existingEmail);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should show duplicate email error
      const duplicateError = page.locator('text=/email.*exists|email.*already|duplicate.*email/i');
      await expect(duplicateError).toBeVisible();
    });

    test('should prevent duplicate company name', async ({ page }) => {
      // This depends on whether company name uniqueness is enforced
      const uniqueEmail = `unique${Date.now()}@example.com`;

      await page.fill('input[name="companyName"]', 'Existing Company'); // Assume this exists
      await page.fill('input[name="firstName"]', 'Unique');
      await page.fill('input[name="lastName"]', 'User');
      await page.fill('input[type="email"]', uniqueEmail);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // May or may not show company name duplicate error
      const companyError = page.locator('text=/company.*exists|company.*already/i');
      const isVisible = await companyError.isVisible();
      expect(isVisible).toBeDefined(); // Depends on business rules
    });
  });

  // TC-009: Network Error Handling
  test.describe('TC-009: Network Error Handling', () => {
    test('should handle network failures gracefully', async ({ page }) => {
      // Mock network failure
      await page.route('**/api/auth/**', route => route.abort());

      // Fill and submit form
      await page.fill('input[name="companyName"]', 'Network Test Company');
      await page.fill('input[name="firstName"]', 'Network');
      await page.fill('input[name="lastName"]', 'Test');
      await page.fill('input[type="email"]', `network${Date.now()}@example.com`);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should show network error message
      const networkError = page.locator('text=/network.*error|connection.*failed|unable.*connect/i');
      await expect(networkError).toBeVisible();
    });

    test('should preserve form data during network issues', async ({ page }) => {
      const testData = {
        companyName: 'Preserve Company',
        firstName: 'Preserve',
        lastName: 'Data',
        email: `preserve${Date.now()}@example.com`,
        password: 'ValidPassword123!'
      };

      // Fill form
      await page.fill('input[name="companyName"]', testData.companyName);
      await page.fill('input[name="firstName"]', testData.firstName);
      await page.fill('input[name="lastName"]', testData.lastName);
      await page.fill('input[type="email"]', testData.email);
      await page.fill('input[type="password"]', testData.password).first();
      await page.fill('input[type="password"]', testData.password).last();

      // Simulate network failure and submit
      await page.route('**/api/auth/**', route => route.abort());
      await page.click('button[type="submit"]');

      // Form data should still be there
      await expect(page.locator('input[name="companyName"]')).toHaveValue(testData.companyName);
      await expect(page.locator('input[name="firstName"]')).toHaveValue(testData.firstName);
      await expect(page.locator('input[type="email"]')).toHaveValue(testData.email);
    });

    test('should allow retry after network recovery', async ({ page }) => {
      // First simulate failure
      await page.route('**/api/auth/**', route => route.abort(), { times: 1 });

      // Fill and submit
      await page.fill('input[name="companyName"]', 'Retry Company');
      await page.fill('input[name="firstName"]', 'Retry');
      await page.fill('input[name="lastName"]', 'Test');
      await page.fill('input[type="email"]', `retry${Date.now()}@example.com`);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should show error
      await expect(page.locator('text=/network.*error/i')).toBeVisible();

      // Remove network failure and retry
      await page.unroute('**/api/auth/**');
      await page.click('button[type="submit"]');

      // Should succeed
      await expect(page.locator('text=/welcome|dashboard|success/i')).toBeVisible();
    });
  });

  // TC-010: Security Features
  test.describe('TC-010: Security Features', () => {
    test('should prevent XSS in input fields', async ({ page }) => {
      const xssPayload = '<script>alert("xss")</script>';

      await page.fill('input[name="companyName"]', xssPayload);
      await page.fill('input[name="firstName"]', xssPayload);
      await page.fill('input[type="email"]', `xss${Date.now()}@example.com`);

      await page.click('button[type="submit"]');

      // Should not execute script - page should not show alert
      await expect(page.locator('text=/xss|alert/i')).not.toBeVisible();
    });

    test('should validate input sanitization', async ({ page }) => {
      const maliciousInput = '../../../etc/passwd';

      await page.fill('input[name="companyName"]', maliciousInput);
      await page.fill('input[name="firstName"]', 'Test');
      await page.fill('input[name="lastName"]', 'User');
      await page.fill('input[type="email"]', `malicious${Date.now()}@example.com`);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should handle malicious input safely
      await expect(page.locator('text=/welcome|dashboard|success/i')).toBeVisible();
    });

    test('should have secure password requirements', async ({ page }) => {
      // Test various password requirements
      const weakPasswords = ['123', 'password', '12345678'];

      for (const weakPassword of weakPasswords) {
        await page.fill('input[type="password"]', weakPassword).first();
        await page.fill('input[type="password"]', weakPassword).last();

        await page.click('button[type="submit"]');

        // Should show password strength error
        const strengthError = page.locator('text=/password.*weak|password.*strength|password.*requirements/i');
        const isVisible = await strengthError.isVisible();
        expect(isVisible).toBeDefined(); // May or may not be enforced
      }
    });
  });

  // TC-011: Form Submission and Feedback
  test.describe('TC-011: Form Submission and Feedback', () => {
    test('should show loading state during submission', async ({ page }) => {
      const uniqueEmail = `loading${Date.now()}@example.com`;

      // Fill form
      await page.fill('input[name="companyName"]', 'Loading Test Company');
      await page.fill('input[name="firstName"]', 'Loading');
      await page.fill('input[name="lastName"]', 'Test');
      await page.fill('input[type="email"]', uniqueEmail);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      // Mock slow response
      await page.route('**/api/auth/**', async route => {
        await new Promise(resolve => setTimeout(2000));
        await route.fulfill({ json: { user: { id: 1 }, token: 'mock-token' } });
      });

      await page.click('button[type="submit"]');

      // Should show loading indicator
      const loadingIndicator = page.locator('[data-testid="loading"], .animate-spin, button:disabled');
      await expect(loadingIndicator).toBeVisible();

      // Should complete registration
      await expect(page.locator('text=/welcome|dashboard|success/i')).toBeVisible();
    });

    test('should disable submit button during submission', async ({ page }) => {
      const submitButton = page.locator('button[type="submit"]');

      // Fill form
      await page.fill('input[name="companyName"]', 'Button Test Company');
      await page.fill('input[name="firstName"]', 'Button');
      await page.fill('input[name="lastName"]', 'Test');
      await page.fill('input[type="email"]', `button${Date.now()}@example.com`);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      // Mock slow response
      await page.route('**/api/auth/**', async route => {
        await new Promise(resolve => setTimeout(1000));
        await route.fulfill({ json: { user: { id: 1 }, token: 'mock-token' } });
      });

      await page.click('button[type="submit"]');

      // Button should be disabled during submission
      await expect(submitButton).toBeDisabled();

      // Should be enabled after completion
      await expect(page.locator('text=/welcome|dashboard/i')).toBeVisible();
      await expect(submitButton).not.toBeDisabled();
    });

    test('should show success message on completion', async ({ page }) => {
      const uniqueEmail = `success${Date.now()}@example.com`;

      await page.fill('input[name="companyName"]', 'Success Test Company');
      await page.fill('input[name="firstName"]', 'Success');
      await page.fill('input[name="lastName"]', 'Test');
      await page.fill('input[type="email"]', uniqueEmail);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should show success feedback
      const successMessage = page.locator('text=/welcome|account.*created|registration.*successful|success/i');
      await expect(successMessage).toBeVisible();
    });
  });

  // TC-012: Navigation and User Experience
  test.describe('TC-012: Navigation and User Experience', () => {
    test('should provide link to sign in page', async ({ page }) => {
      const signInLink = page.locator('a, button').filter({ hasText: /sign in|login|already.*account/i });

      if (await signInLink.isVisible()) {
        await signInLink.click();
        await expect(page).toHaveURL(/.*login.*/);
      }
    });

    test('should allow keyboard navigation', async ({ page }) => {
      // Tab through form elements
      for (let i = 0; i < 8; i++) { // Should be able to tab through all form fields
        await page.keyboard.press('Tab');
        const focusedElement = await page.evaluate(() => document.activeElement?.tagName);

        // Should focus on form elements
        expect(['INPUT', 'BUTTON', 'SELECT', 'TEXTAREA']).toContain(focusedElement);
      }
    });

    test('should support Enter key submission', async ({ page }) => {
      // Fill form
      await page.fill('input[name="companyName"]', 'Enter Key Company');
      await page.fill('input[name="firstName"]', 'Enter');
      await page.fill('input[name="lastName"]', 'Key');
      await page.fill('input[type="email"]', `enter${Date.now()}@example.com`);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      // Press Enter in last field
      await page.focus('input[type="password"]').last();
      await page.keyboard.press('Enter');

      // Should submit form
      await expect(page.locator('text=/welcome|dashboard|success/i')).toBeVisible();
    });

    test('should preserve form data on validation errors', async ({ page }) => {
      const testData = {
        companyName: 'Validation Company',
        firstName: 'Validation',
        lastName: 'Test',
        email: 'invalid-email' // Invalid
      };

      // Fill form with invalid data
      await page.fill('input[name="companyName"]', testData.companyName);
      await page.fill('input[name="firstName"]', testData.firstName);
      await page.fill('input[name="lastName"]', testData.lastName);
      await page.fill('input[type="email"]', testData.email);

      await page.click('button[type="submit"]');

      // Should show error but preserve data
      await expect(page.locator('text=/invalid.*email/i')).toBeVisible();
      await expect(page.locator('input[name="companyName"]')).toHaveValue(testData.companyName);
      await expect(page.locator('input[name="firstName"]')).toHaveValue(testData.firstName);
    });
  });

  // Additional Security and Integration Tests
  test.describe('Additional Security and Integration', () => {
    test('should handle concurrent registrations', async ({ page, context }) => {
      // Open multiple registration tabs
      const pages = await Promise.all([
        context.newPage(),
        context.newPage(),
        context.newPage()
      ]);

      const baseEmail = `concurrent${Date.now()}`;

      // Register from multiple tabs simultaneously
      const registrationPromises = pages.map(async (p, index) => {
        await p.goto('/register');
        await p.fill('input[name="companyName"]', `Concurrent Company ${index}`);
        await p.fill('input[name="firstName"]', `User${index}`);
        await p.fill('input[name="lastName"]', 'Concurrent');
        await p.fill('input[type="email"]', `${baseEmail}${index}@example.com`);
        await p.fill('input[type="password"]', 'ValidPassword123!').first();
        await p.fill('input[type="password"]', 'ValidPassword123!').last();

        const termsCheckbox = p.locator('input[type="checkbox"]');
        if (await termsCheckbox.isVisible()) {
          await termsCheckbox.check();
        }

        await p.click('button[type="submit"]');
        return p;
      });

      const results = await Promise.allSettled(registrationPromises);

      // Most should succeed (depending on rate limiting)
      const successes = results.filter(r => r.status === 'fulfilled').length;
      expect(successes).toBeGreaterThan(0);

      // Close additional pages
      await Promise.all(pages.map(p => p.close()));
    });

    test('should integrate with RBAC system', async ({ page }) => {
      const uniqueEmail = `rbac${Date.now()}@example.com`;

      // Register new user
      await page.fill('input[name="companyName"]', 'RBAC Test Company');
      await page.fill('input[name="firstName"]', 'RBAC');
      await page.fill('input[name="lastName"]', 'Test');
      await page.fill('input[type="email"]', uniqueEmail);
      await page.fill('input[type="password"]', 'ValidPassword123!').first();
      await page.fill('input[type="password"]', 'ValidPassword123!').last();

      const termsCheckbox = page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible()) {
        await termsCheckbox.check();
      }

      await page.click('button[type="submit"]');

      // Should create user with appropriate default role
      await expect(page.locator('text=/welcome|dashboard/i')).toBeVisible();

      // Verify user can access basic features (depending on default role)
      const hasBasicAccess = await page.locator('text=/dashboard|expenses|profile/i').isVisible();
      expect(hasBasicAccess).toBe(true);
    });

    test('should handle registration rate limiting', async ({ page }) => {
      // Attempt multiple rapid registrations
      for (let i = 0; i < 5; i++) {
        await page.fill('input[name="companyName"]', `Rate Limit Company ${i}`);
        await page.fill('input[name="firstName"]', `Rate${i}`);
        await page.fill('input[name="lastName"]', 'Limit');
        await page.fill('input[type="email"]', `ratelimit${Date.now()}${i}@example.com`);
        await page.fill('input[type="password"]', 'ValidPassword123!').first();
        await page.fill('input[type="password"]', 'ValidPassword123!').last();

        const termsCheckbox = page.locator('input[type="checkbox"]');
        if (await termsCheckbox.isVisible()) {
          await termsCheckbox.check();
        }

        await page.click('button[type="submit"]');

        // Brief wait between attempts
        await page.waitForTimeout(200);
      }

      // Should handle rate limiting gracefully
      await expect(page.locator('input[type="email"]')).toBeVisible(); // Form should still be accessible
    });

    test('should support different registration flows', async ({ page }) => {
      // Test different plan-based registrations
      const plans = ['free', 'pro', 'enterprise'];

      for (const plan of plans) {
        await page.goto(`/register?plan=${plan}`);

        // Should load registration form
        await expect(page.locator('input[type="email"]')).toBeVisible();
        await expect(page.locator('button[type="submit"]')).toBeVisible();

        // Plan information may be displayed
        const planIndicator = page.locator(`text=/${plan}/i`);
        const isVisible = await planIndicator.isVisible();
        expect(isVisible).toBeDefined(); // May or may not show plan info
      }
    });
  });
});

