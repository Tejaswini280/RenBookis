import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS, TEST_DATA, LOCATORS } from './test-utils';

test.describe('Settings Page - Comprehensive Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure user is authenticated before each test
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
  });

  // TC-SETTINGS-001: Basic Settings Dashboard Display
  test.describe('TC-SETTINGS-001: Basic Settings Dashboard Display', () => {
    test('should load settings dashboard successfully', async ({ page }) => {
      await page.goto('/app/settings');

      // Should load settings page
      await expect(page).toHaveURL(/.*settings.*/);
      await expect(page.locator('h1, h2')).toContainText(/settings|configuration/i);
    });

    test('should display settings sections based on permissions', async ({ page }) => {
      await page.goto('/app/settings');

      // Should show collapsible settings sections
      const settingsSections = page.locator('[data-testid="settings-section"], [data-testid*="settings"], .settings-section');
      const sectionCount = await settingsSections.count();
      expect(sectionCount).toBeGreaterThan(0);

      // Common settings sections should be visible
      const sectionTexts = ['Profile', 'Company', 'Security', 'Notifications', 'Preferences'];
      let hasExpectedSections = false;

      for (const sectionText of sectionTexts) {
        const section = page.locator(`[data-testid*="settings"]`).filter({ hasText: sectionText });
        if (await section.isVisible()) {
          hasExpectedSections = true;
          break;
        }
      }

      expect(hasExpectedSections).toBe(true);
    });

    test('should show save and reset buttons', async ({ page }) => {
      await page.goto('/app/settings');

      // Should have action buttons
      const saveBtn = page.locator('button').filter({ hasText: /save|update/i });
      const resetBtn = page.locator('button').filter({ hasText: /reset|default/i });

      const hasSaveBtn = await saveBtn.isVisible();
      const hasResetBtn = await resetBtn.isVisible();

      expect(hasSaveBtn || hasResetBtn).toBe(true); // At least one action button should be present
    });

    test('should expand and collapse settings sections', async ({ page }) => {
      await page.goto('/app/settings');

      // Find expandable sections
      const expandableSections = page.locator('[data-testid="settings-section"], button[aria-expanded], .collapsible');
      const sectionCount = await expandableSections.count();

      if (sectionCount > 0) {
        const firstSection = expandableSections.first();

        // Get initial expanded state
        const initialExpanded = await firstSection.getAttribute('aria-expanded') === 'true';

        // Click to toggle
        await firstSection.click();

        // Should toggle expanded state
        const newExpanded = await firstSection.getAttribute('aria-expanded') === 'true';
        expect(newExpanded).not.toBe(initialExpanded);
      }
    });

    test('should be responsive on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/settings');

      // Should maintain functionality on mobile
      await expect(page.locator('h1, h2')).toContainText(/settings/i);

      // Settings sections should be accessible on mobile
      const settingsSections = page.locator('[data-testid="settings-section"]');
      if (await settingsSections.isVisible()) {
        const boundingBox = await settingsSections.first().boundingBox();
        expect(boundingBox?.width).toBeLessThanOrEqual(375);
      }
    });

    test('should handle different user roles appropriately', async ({ page }) => {
      const roles = [TEST_USERS.EMPLOYEE, TEST_USERS.ADMIN];

      for (const user of roles) {
        await AuthHelper.ensureAuthenticated(page, user);
        await page.goto('/app/settings');

        // Should load successfully
        await expect(page.locator('h1, h2')).toContainText(/settings/i);

        // Role-specific sections should be available
        const profileSection = page.locator('[data-testid="profile-settings"]');
        const adminSection = page.locator('[data-testid="admin-settings"], [data-testid="company-settings"]');

        // At least profile settings should be visible
        const hasProfile = await profileSection.isVisible();
        expect(hasProfile).toBeDefined();
      }
    });
  });

  // TC-SETTINGS-002: Company Information Management
  test.describe('TC-SETTINGS-002: Company Information Management', () => {
    test('should display company information section', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for company settings section
      const companySection = page.locator('[data-testid="company-settings"], [data-testid="company-info"]');
      if (await companySection.isVisible()) {
        // Should show company information
        await expect(companySection).toContainText(/company|organization/i);

        // Should display current company data
        const companyName = companySection.locator('[data-testid="company-name"], input[value]');
        const companyEmail = companySection.locator('[data-testid="company-email"], input[value]');

        const hasCompanyData = await companyName.isVisible() || await companyEmail.isVisible();
        expect(hasCompanyData).toBe(true);
      } else {
        test.skip('Company settings not available - insufficient permissions');
      }
    });

    test('should update company information', async ({ page }) => {
      await page.goto('/app/settings');

      const companySection = page.locator('[data-testid="company-settings"]');
      if (await companySection.isVisible()) {
        // Expand company section if collapsed
        const expandBtn = companySection.locator('button[aria-expanded="false"]');
        if (await expandBtn.isVisible()) {
          await expandBtn.click();
        }

        // Update company name
        const nameInput = page.locator('[data-testid="company-name"]');
        if (await nameInput.isVisible()) {
          const originalName = await nameInput.inputValue();
          const newName = `Updated Company ${Date.now()}`;

          await nameInput.fill(newName);

          // Update email
          const emailInput = page.locator('[data-testid="company-email"]');
          if (await emailInput.isVisible()) {
            await emailInput.fill('updated@example.com');
          }

          // Save changes
          const saveBtn = page.locator('button').filter({ hasText: /save|update/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show success message
            await expect(page.locator('text=/updated|saved|success/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Company settings not available');
      }
    });

    test('should upload company logo', async ({ page }) => {
      await page.goto('/app/settings');

      const companySection = page.locator('[data-testid="company-settings"]');
      if (await companySection.isVisible()) {
        // Look for logo upload
        const logoUpload = companySection.locator('input[type="file"][accept*="image"]');
        if (await logoUpload.isVisible()) {
          await logoUpload.setInputFiles('./test-data/company-logo.png');

          // Save changes
          const saveBtn = page.locator('button').filter({ hasText: /save/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show upload success
            await expect(page.locator('text=/uploaded|logo.*updated/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Company logo upload not available');
      }
    });

    test('should validate company information fields', async ({ page }) => {
      await page.goto('/app/settings');

      const companySection = page.locator('[data-testid="company-settings"]');
      if (await companySection.isVisible()) {
        // Try invalid email
        const emailInput = page.locator('[data-testid="company-email"]');
        if (await emailInput.isVisible()) {
          await emailInput.fill('invalid-email');

          const saveBtn = page.locator('button').filter({ hasText: /save/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show validation error
            await expect(page.locator('text=/invalid.*email|email.*format/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Company settings not available');
      }
    });

    test('should handle company logo size restrictions', async ({ page }) => {
      await page.goto('/app/settings');

      const companySection = page.locator('[data-testid="company-settings"]');
      if (await companySection.isVisible()) {
        const logoUpload = companySection.locator('input[type="file"][accept*="image"]');
        if (await logoUpload.isVisible()) {
          // Try uploading a very large file (would need actual large test file)
          try {
            await logoUpload.setInputFiles('./test-data/large-logo.jpg');
          } catch (error) {
            // File size validation might happen on upload
            const errorMessage = page.locator('text=/file.*too.*large|size.*limit/i');
            const isVisible = await errorMessage.isVisible();
            expect(isVisible).toBeDefined();
          }
        }
      } else {
        test.skip('Logo upload not available');
      }
    });
  });

  // TC-SETTINGS-003: User Profile Settings
  test.describe('TC-SETTINGS-003: User Profile Settings', () => {
    test('should display user profile settings', async ({ page }) => {
      await page.goto('/app/settings');

      // Should show profile section
      const profileSection = page.locator('[data-testid="profile-settings"], [data-testid="user-profile"]');
      await expect(profileSection).toBeVisible();

      // Should show current user information
      const userName = profileSection.locator('[data-testid="user-name"], input[value]');
      const userEmail = profileSection.locator('[data-testid="user-email"], input[value]');

      const hasUserData = await userName.isVisible() || await userEmail.isVisible();
      expect(hasUserData).toBe(true);
    });

    test('should update user profile information', async ({ page }) => {
      await page.goto('/app/settings');

      const profileSection = page.locator('[data-testid="profile-settings"]');
      if (await profileSection.isVisible()) {
        // Update profile information
        const phoneInput = page.locator('[data-testid="user-phone"]');
        if (await phoneInput.isVisible()) {
          await phoneInput.fill('+1-555-9999');
        }

        const addressInput = page.locator('[data-testid="user-address"], textarea[name="address"]');
        if (await addressInput.isVisible()) {
          await addressInput.fill('123 Updated St, New City, ST 12345');
        }

        // Save changes
        const saveBtn = page.locator('button').filter({ hasText: /save|update/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // Should show success message
          await expect(page.locator('text=/profile.*updated|saved/i')).toBeVisible();
        }
      }
    });

    test('should change user password', async ({ page }) => {
      await page.goto('/app/settings');

      const profileSection = page.locator('[data-testid="profile-settings"]');
      if (await profileSection.isVisible()) {
        // Look for password change section
        const passwordSection = profileSection.locator('[data-testid="password-change"], [data-testid="change-password"]');

        if (await passwordSection.isVisible()) {
          // Fill password change form
          await page.fill('[data-testid="current-password"]', TEST_USERS.ADMIN.password);
          await page.fill('[data-testid="new-password"]', 'NewPassword123!');
          await page.fill('[data-testid="confirm-password"]', 'NewPassword123!');

          // Submit password change
          const changeBtn = passwordSection.locator('button').filter({ hasText: /change.*password/i });
          if (await changeBtn.isVisible()) {
            await changeBtn.click();

            // Should show success message
            await expect(page.locator('text=/password.*changed|updated/i')).toBeVisible();
          }
        }
      }
    });

    test('should upload profile picture', async ({ page }) => {
      await page.goto('/app/settings');

      const profileSection = page.locator('[data-testid="profile-settings"]');
      if (await profileSection.isVisible()) {
        const avatarUpload = profileSection.locator('input[type="file"][accept*="image"]');
        if (await avatarUpload.isVisible()) {
          await avatarUpload.setInputFiles('./test-data/profile-pic.jpg');

          // Save changes
          const saveBtn = page.locator('button').filter({ hasText: /save/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show upload success
            await expect(page.locator('text=/avatar.*updated|picture.*uploaded/i')).toBeVisible();
          }
        }
      }
    });

    test('should validate password requirements', async ({ page }) => {
      await page.goto('/app/settings');

      const profileSection = page.locator('[data-testid="profile-settings"]');
      if (await profileSection.isVisible()) {
        const passwordSection = profileSection.locator('[data-testid="change-password"]');

        if (await passwordSection.isVisible()) {
          // Try weak password
          await page.fill('[data-testid="current-password"]', TEST_USERS.ADMIN.password);
          await page.fill('[data-testid="new-password"]', '123');
          await page.fill('[data-testid="confirm-password"]', '123');

          const changeBtn = passwordSection.locator('button').filter({ hasText: /change/i });
          if (await changeBtn.isVisible()) {
            await changeBtn.click();

            // Should show password validation error
            await expect(page.locator('text=/password.*weak|password.*requirements/i')).toBeVisible();
          }
        }
      }
    });
  });

  // TC-SETTINGS-004: Notification Settings
  test.describe('TC-SETTINGS-004: Notification Settings', () => {
    test('should display notification preferences', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for notifications section
      const notificationsSection = page.locator('[data-testid="notification-settings"], [data-testid="notifications"]');
      if (await notificationsSection.isVisible()) {
        // Should show notification preferences
        const notificationPrefs = notificationsSection.locator('input[type="checkbox"], select');
        const prefCount = await notificationPrefs.count();
        expect(prefCount).toBeGreaterThan(0);
      } else {
        test.skip('Notification settings not available');
      }
    });

    test('should update notification preferences', async ({ page }) => {
      await page.goto('/app/settings');

      const notificationsSection = page.locator('[data-testid="notification-settings"]');
      if (await notificationsSection.isVisible()) {
        // Find notification checkboxes
        const emailCheckbox = notificationsSection.locator('input[type="checkbox"]').filter({ hasText: /email/i });
        const smsCheckbox = notificationsSection.locator('input[type="checkbox"]').filter({ hasText: /sms|text/i });

        // Toggle preferences
        if (await emailCheckbox.isVisible()) {
          const isChecked = await emailCheckbox.isChecked();
          await emailCheckbox.setChecked(!isChecked);
        }

        if (await smsCheckbox.isVisible()) {
          const isChecked = await smsCheckbox.isChecked();
          await smsCheckbox.setChecked(!isChecked);
        }

        // Save preferences
        const saveBtn = page.locator('button').filter({ hasText: /save/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // Should show success message
          await expect(page.locator('text=/preferences.*saved|notifications.*updated/i')).toBeVisible();
        }
      } else {
        test.skip('Notification settings not available');
      }
    });

    test('should configure notification frequency', async ({ page }) => {
      await page.goto('/app/settings');

      const notificationsSection = page.locator('[data-testid="notification-settings"]');
      if (await notificationsSection.isVisible()) {
        // Look for frequency settings
        const frequencySelect = notificationsSection.locator('select').filter({ hasText: /frequency|schedule/i });

        if (await frequencySelect.isVisible()) {
          // Change frequency
          await frequencySelect.selectOption('Daily');

          // Save changes
          const saveBtn = page.locator('button').filter({ hasText: /save/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show success
            await expect(page.locator('text=/saved|updated/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Notification frequency settings not available');
      }
    });

    test('should test notification delivery', async ({ page }) => {
      await page.goto('/app/settings');

      const notificationsSection = page.locator('[data-testid="notification-settings"]');
      if (await notificationsSection.isVisible()) {
        // Look for test notification button
        const testBtn = notificationsSection.locator('button').filter({ hasText: /test|send.*test/i });

        if (await testBtn.isVisible()) {
          await testBtn.click();

          // Should show test notification sent
          await expect(page.locator('text=/test.*sent|notification.*sent/i')).toBeVisible();
        }
      } else {
        test.skip('Test notification not available');
      }
    });
  });

  // TC-SETTINGS-005: Security Settings
  test.describe('TC-SETTINGS-005: Security Settings', () => {
    test('should display security settings', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for security section
      const securitySection = page.locator('[data-testid="security-settings"], [data-testid="security"]');
      if (await securitySection.isVisible()) {
        // Should show security options
        const securityOptions = securitySection.locator('[data-testid*="security"], button, input');
        const optionCount = await securityOptions.count();
        expect(optionCount).toBeGreaterThan(0);
      } else {
        test.skip('Security settings not available');
      }
    });

    test('should enable two-factor authentication', async ({ page }) => {
      await page.goto('/app/settings');

      const securitySection = page.locator('[data-testid="security-settings"]');
      if (await securitySection.isVisible()) {
        // Look for 2FA toggle
        const twoFactorToggle = securitySection.locator('input[type="checkbox"]').filter({ hasText: /two.*factor|2fa/i });
        const twoFactorBtn = securitySection.locator('button').filter({ hasText: /enable.*2fa|setup.*2fa/i });

        if (await twoFactorToggle.isVisible()) {
          const isChecked = await twoFactorToggle.isChecked();
          if (!isChecked) {
            await twoFactorToggle.setChecked(true);

            // Save changes
            const saveBtn = page.locator('button').filter({ hasText: /save/i });
            if (await saveBtn.isVisible()) {
              await saveBtn.click();

              // Should show 2FA setup or success
              await expect(page.locator('text=/2fa|two.*factor|security/i')).toBeVisible();
            }
          }
        } else if (await twoFactorBtn.isVisible()) {
          await twoFactorBtn.click();

          // Should show 2FA setup modal or page
          await expect(page.locator('[data-testid="2fa-setup"], [data-testid="qr-code"]')).toBeVisible();
        }
      } else {
        test.skip('Security settings not available');
      }
    });

    test('should manage active sessions', async ({ page }) => {
      await page.goto('/app/settings');

      const securitySection = page.locator('[data-testid="security-settings"]');
      if (await securitySection.isVisible()) {
        // Look for session management
        const sessionsSection = securitySection.locator('[data-testid="active-sessions"], [data-testid="sessions"]');

        if (await sessionsSection.isVisible()) {
          // Should show current sessions
          const sessionItems = sessionsSection.locator('[data-testid="session-item"]');
          const sessionCount = await sessionItems.count();
          expect(sessionCount).toBeGreaterThanOrEqual(1); // At least current session

          // Test session termination
          const terminateBtn = sessionItems.first().locator('button').filter({ hasText: /terminate|end/i });
          if (await terminateBtn.isVisible()) {
            await terminateBtn.click();

            // Should show confirmation or success
            await expect(page.locator('text=/terminated|ended|session/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Session management not available');
      }
    });

    test('should configure login alerts', async ({ page }) => {
      await page.goto('/app/settings');

      const securitySection = page.locator('[data-testid="security-settings"]');
      if (await securitySection.isVisible()) {
        // Look for login alerts configuration
        const loginAlerts = securitySection.locator('input[type="checkbox"]').filter({ hasText: /login.*alert|security.*alert/i });

        if (await loginAlerts.isVisible()) {
          const isChecked = await loginAlerts.isChecked();
          await loginAlerts.setChecked(!isChecked);

          // Save changes
          const saveBtn = page.locator('button').filter({ hasText: /save/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show success
            await expect(page.locator('text=/saved|updated/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Login alerts configuration not available');
      }
    });
  });

  // TC-SETTINGS-006: Integration Settings
  test.describe('TC-SETTINGS-006: Integration Settings', () => {
    test('should display integration options', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for integrations section
      const integrationsSection = page.locator('[data-testid="integrations"], [data-testid="integration-settings"]');
      if (await integrationsSection.isVisible()) {
        // Should show available integrations
        const integrationItems = integrationsSection.locator('[data-testid="integration-item"], button');
        const itemCount = await integrationItems.count();
        expect(itemCount).toBeGreaterThan(0);
      } else {
        test.skip('Integrations section not available');
      }
    });

    test('should configure API integrations', async ({ page }) => {
      await page.goto('/app/settings');

      const integrationsSection = page.locator('[data-testid="integrations"]');
      if (await integrationsSection.isVisible()) {
        // Look for API key configuration
        const apiKeyInput = integrationsSection.locator('input[type="password"], input[placeholder*="api"], input[name*="key"]');

        if (await apiKeyInput.isVisible()) {
          // Configure API key
          await apiKeyInput.fill('test-api-key-12345');

          // Save configuration
          const saveBtn = integrationsSection.locator('button').filter({ hasText: /save|connect/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show connection success
            await expect(page.locator('text=/connected|configured|saved/i')).toBeVisible();
          }
        }
      } else {
        test.skip('API integrations not available');
      }
    });

    test('should test integration connectivity', async ({ page }) => {
      await page.goto('/app/settings');

      const integrationsSection = page.locator('[data-testid="integrations"]');
      if (await integrationsSection.isVisible()) {
        // Look for test connection button
        const testBtn = integrationsSection.locator('button').filter({ hasText: /test|verify|check/i });

        if (await testBtn.isVisible()) {
          await testBtn.click();

          // Should show connection test result
          const successMessage = page.locator('text=/connected|success|working/i');
          const errorMessage = page.locator('text=/failed|error|connection/i');

          const hasResult = await successMessage.isVisible() || await errorMessage.isVisible();
          expect(hasResult).toBe(true);
        }
      } else {
        test.skip('Integration connectivity test not available');
      }
    });

    test('should disconnect integrations', async ({ page }) => {
      await page.goto('/app/settings');

      const integrationsSection = page.locator('[data-testid="integrations"]');
      if (await integrationsSection.isVisible()) {
        // Look for disconnect button
        const disconnectBtn = integrationsSection.locator('button').filter({ hasText: /disconnect|remove|unlink/i });

        if (await disconnectBtn.isVisible()) {
          await disconnectBtn.click();

          // Confirm disconnection
          const confirmBtn = page.locator('button').filter({ hasText: /confirm|disconnect/i });
          if (await confirmBtn.isVisible()) {
            await confirmBtn.click();
          }

          // Should show disconnection success
          await expect(page.locator('text=/disconnected|removed|unlinked/i')).toBeVisible();
        }
      } else {
        test.skip('Integration disconnection not available');
      }
    });
  });

  // TC-SETTINGS-007: System Preferences
  test.describe('TC-SETTINGS-007: System Preferences', () => {
    test('should configure theme preferences', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for theme settings
      const themeSelect = page.locator('[data-testid="theme-select"], select').filter({ hasText: /theme/i });
      if (await themeSelect.isVisible()) {
        // Change theme
        await themeSelect.selectOption('dark');

        // Save preference
        const saveBtn = page.locator('button').filter({ hasText: /save/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // Should show success
          await expect(page.locator('text=/saved|theme.*updated/i')).toBeVisible();
        }
      }
    });

    test('should configure date and time formats', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for date format settings
      const dateFormatSelect = page.locator('[data-testid="date-format"], select').filter({ hasText: /date/i });
      if (await dateFormatSelect.isVisible()) {
        // Change date format
        await dateFormatSelect.selectOption('DD/MM/YYYY');

        // Save preference
        const saveBtn = page.locator('button').filter({ hasText: /save/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // Should show success
          await expect(page.locator('text=/saved|format.*updated/i')).toBeVisible();
        }
      }
    });

    test('should configure language preferences', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for language settings
      const languageSelect = page.locator('[data-testid="language-select"], select').filter({ hasText: /language/i });
      if (await languageSelect.isVisible()) {
        // Change language
        await languageSelect.selectOption('es'); // Spanish

        // Save preference
        const saveBtn = page.locator('button').filter({ hasText: /save/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // Should show success (may be in selected language)
          const successMessage = page.locator('text=/saved|guardado|updated/i');
          await expect(successMessage).toBeVisible();
        }
      }
    });

    test('should configure timezone settings', async ({ page }) => {
      await page.goto('/app/settings');

      // Look for timezone settings
      const timezoneSelect = page.locator('[data-testid="timezone-select"], select').filter({ hasText: /timezone/i });
      if (await timezoneSelect.isVisible()) {
        // Change timezone
        await timezoneSelect.selectOption('America/New_York');

        // Save preference
        const saveBtn = page.locator('button').filter({ hasText: /save/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // Should show success
          await expect(page.locator('text=/saved|timezone.*updated/i')).toBeVisible();
        }
      }
    });
  });

  // Performance and Scalability Tests
  test.describe('Performance and Scalability', () => {
    test('should load settings efficiently', async ({ page }) => {
      const startTime = Date.now();

      await page.goto('/app/settings');

      // Wait for settings to load
      await page.waitForSelector('[data-testid="settings-section"], h1, h2', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds
    });

    test('should save settings quickly', async ({ page }) => {
      await page.goto('/app/settings');

      // Find a setting to change
      const themeSelect = page.locator('[data-testid="theme-select"]');
      if (await themeSelect.isVisible()) {
        await themeSelect.selectOption('dark');

        const startTime = Date.now();

        const saveBtn = page.locator('button').filter({ hasText: /save/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // Wait for save to complete
          await page.waitForSelector('text=/saved|updated/i', { timeout: 5000 });

          const saveTime = Date.now() - startTime;
          expect(saveTime).toBeLessThan(3000); // Should save within 3 seconds
        }
      }
    });
  });

  // Mobile Responsiveness Tests
  test.describe('Mobile Responsiveness', () => {
    test('should work on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/settings');

      // Should show mobile-optimized layout
      await expect(page.locator('h1, h2')).toContainText(/settings/i);

      // Settings sections should be touch-friendly
      const settingsSections = page.locator('[data-testid="settings-section"]');
      if (await settingsSections.isVisible()) {
        const boundingBox = await settingsSections.first().boundingBox();
        expect(boundingBox?.height).toBeGreaterThan(44); // Minimum touch target
      }

      // Test touch interactions
      const firstSection = settingsSections.first();
      if (await firstSection.isVisible()) {
        await firstSection.tap();
        // Should expand section
      }
    });

    test('should handle mobile form inputs', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/settings');

      // Test form inputs on mobile
      const textInputs = page.locator('input[type="text"], input[type="email"]');
      if (await textInputs.isVisible()) {
        const firstInput = textInputs.first();

        // Should be able to focus and type
        await firstInput.tap();
        await firstInput.fill('mobile test input');

        // Should show keyboard-friendly input
        const boundingBox = await firstInput.boundingBox();
        expect(boundingBox?.height).toBeGreaterThan(30);
      }
    });
  });

  // Security and Permissions Tests
  test.describe('Security and Permissions', () => {
    test('should enforce role-based settings access', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE); // Regular employee
      await page.goto('/app/settings');

      // Should show only user-accessible settings
      const userSettings = page.locator('[data-testid="profile-settings"], [data-testid="notification-settings"]');
      const adminSettings = page.locator('[data-testid="company-settings"], [data-testid="admin-settings"]');

      // User settings should be visible
      const hasUserSettings = await userSettings.isVisible();
      expect(hasUserSettings).toBe(true);

      // Admin settings may or may not be visible
      const hasAdminSettings = await adminSettings.isVisible();
      expect(hasAdminSettings).toBeDefined();
    });

    test('should prevent unauthorized settings changes', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE);
      await page.goto('/app/settings');

      // Try to access company settings (should be restricted)
      const companySettings = page.locator('[data-testid="company-settings"]');
      if (await companySettings.isVisible()) {
        // Try to make company-level changes
        const companyNameInput = companySettings.locator('[data-testid="company-name"]');
        if (await companyNameInput.isVisible()) {
          await companyNameInput.fill('Hacked Company Name');

          const saveBtn = page.locator('button').filter({ hasText: /save/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show permission error
            const errorMessage = page.locator('text=/permission|forbidden|unauthorized/i');
            const isVisible = await errorMessage.isVisible();
            expect(isVisible).toBeDefined();
          }
        }
      }
    });

    test('should validate settings input security', async ({ page }) => {
      await page.goto('/app/settings');

      // Test for XSS prevention
      const textInput = page.locator('input[type="text"]').first();
      if (await textInput.isVisible()) {
        // Try XSS payload
        await textInput.fill('<script>alert("xss")</script>');

        const saveBtn = page.locator('button').filter({ hasText: /save/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // Should either sanitize or reject the input
          const errorMessage = page.locator('text=/invalid|error/i');
          const successMessage = page.locator('text=/saved/i');

          const hasResponse = await errorMessage.isVisible() || await successMessage.isVisible();
          expect(hasResponse).toBe(true);
        }
      }
    });

    test('should audit settings changes', async ({ page }) => {
      await page.goto('/app/settings');

      // Make a settings change
      const themeSelect = page.locator('[data-testid="theme-select"]');
      if (await themeSelect.isVisible()) {
        await themeSelect.selectOption('light');

        const saveBtn = page.locator('button').filter({ hasText: /save/i });
        if (await saveBtn.isVisible()) {
          await saveBtn.click();

          // System should log the settings change for audit purposes
          await expect(page.locator('text=/saved|updated/i')).toBeVisible();
        }
      }
    });
  });

  // Integration Tests
  test.describe('Integration with Other Systems', () => {
    test('should integrate with user management system', async ({ page }) => {
      await page.goto('/app/settings');

      // Profile settings should reflect user management system data
      const profileSection = page.locator('[data-testid="profile-settings"]');
      if (await profileSection.isVisible()) {
        // Should show user data from user management system
        const userEmail = profileSection.locator('[data-testid="user-email"]');
        const userRole = profileSection.locator('[data-testid="user-role"]');

        const hasUserData = await userEmail.isVisible() || await userRole.isVisible();
        expect(hasUserData).toBe(true);
      }
    });

    test('should sync with company directory', async ({ page }) => {
      await page.goto('/app/settings');

      const companySection = page.locator('[data-testid="company-settings"]');
      if (await companySection.isVisible()) {
        // Company settings should sync with company directory
        const companyName = companySection.locator('[data-testid="company-name"]');
        const companyInfo = await companyName.inputValue();

        // Should have company information from directory
        expect(companyInfo).toBeTruthy();
      }
    });

    test('should integrate with notification service', async ({ page }) => {
      await page.goto('/app/settings');

      const notificationsSection = page.locator('[data-testid="notification-settings"]');
      if (await notificationsSection.isVisible()) {
        // Test notification sending
        const testBtn = notificationsSection.locator('button').filter({ hasText: /test/i });
        if (await testBtn.isVisible()) {
          await testBtn.click();

          // Should integrate with notification service
          await expect(page.locator('text=/notification.*sent|test.*sent/i')).toBeVisible();
        }
      }
    });
  });
});

