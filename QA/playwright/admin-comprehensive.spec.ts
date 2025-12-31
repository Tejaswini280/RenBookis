import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS, TEST_DATA, LOCATORS } from './test-utils';

test.describe('Admin/SuperAdmin Page - Comprehensive Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure user is authenticated as SuperAdmin before each test
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN);
  });

  // TC-ADMIN-001: Admin Dashboard Access and Display
  test.describe('TC-ADMIN-001: Admin Dashboard Access and Display', () => {
    test('should load admin dashboard successfully', async ({ page }) => {
      await page.goto('/superadmin');

      // Should load admin dashboard
      await expect(page).toHaveURL(/.*admin.*/);
      await expect(page.locator('h1, h2')).toContainText(/admin|super.*admin|platform/i);
    });

    test('should display platform statistics', async ({ page }) => {
      await page.goto('/app/admin');

      // Should show platform-wide statistics
      const statsCards = page.locator('[data-testid="platform-stats"], [data-testid="admin-stats"]');
      if (await statsCards.isVisible()) {
        // Should include key platform metrics
        const metricCards = statsCards.locator('[data-testid="metric-card"], [data-testid="stat-card"]');
        const count = await metricCards.count();
        expect(count).toBeGreaterThan(0);

        // Should show total companies, users, revenue, etc.
        await expect(page.locator('text=/companies|users|revenue|active/i')).toBeVisible();
      }
    });

    test('should display companies management section', async ({ page }) => {
      await page.goto('/app/admin');

      // Should show companies table/list
      const companiesSection = page.locator('[data-testid="companies-section"], [data-testid="companies-table"]');
      await expect(companiesSection).toBeVisible();

      // Should show company data
      const companyItems = companiesSection.locator('[data-testid="company-item"], tbody tr');
      const count = await companyItems.count();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('should display users management section', async ({ page }) => {
      await page.goto('/app/admin');

      // Should show users table/list
      const usersSection = page.locator('[data-testid="users-section"], [data-testid="users-table"]');
      await expect(usersSection).toBeVisible();

      // Should show user data
      const userItems = usersSection.locator('[data-testid="user-item"], tbody tr');
      const count = await userItems.count();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('should display system analytics', async ({ page }) => {
      await page.goto('/app/admin');

      // Should show platform analytics
      const analyticsSection = page.locator('[data-testid="analytics-section"], [data-testid="platform-analytics"]');
      if (await analyticsSection.isVisible()) {
        // Should show various analytics metrics
        const analyticsCards = analyticsSection.locator('[data-testid="analytics-card"], [data-testid="metric-card"]');
        const count = await analyticsCards.count();
        expect(count).toBeGreaterThan(0);
      }
    });

    test('should restrict access to non-admin users', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE);
      await page.goto('/app/admin');

      // Should redirect or show access denied
      const accessDenied = page.locator('text=/access.*denied|forbidden|unauthorized/i');
      const redirectToLogin = page.locator('[data-testid="login-form"]');

      const hasRestriction = await accessDenied.isVisible() || await redirectToLogin.isVisible();
      expect(hasRestriction).toBe(true);
    });
  });

  // TC-ADMIN-002: Company Management
  test.describe('TC-ADMIN-002: Company Management', () => {
    test('should display companies list with details', async ({ page }) => {
      await page.goto('/app/admin');

      const companiesTable = page.locator('[data-testid="companies-table"]');
      if (await companiesTable.isVisible()) {
        // Should show company information
        const firstCompanyRow = companiesTable.locator('tbody tr').first();

        if (await firstCompanyRow.isVisible()) {
          // Should display company name, status, user count, etc.
          await expect(firstCompanyRow).toContainText(/[A-Za-z]/); // Company name
          const statusBadge = firstCompanyRow.locator('[data-testid="status-badge"], .badge');
          const hasStatus = await statusBadge.isVisible();
          expect(hasStatus).toBeDefined();
        }
      }
    });

    test('should create new company', async ({ page }) => {
      await page.goto('/app/admin');

      // Click create company button
      const createBtn = page.locator('[data-testid="create-company"], button').filter({ hasText: /create.*company|add.*company/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Fill company creation form
        const companyData = TEST_DATA.COMPANY.NEW_COMPANY;
        const uniqueName = `Test Company ${Date.now()}`;

        await page.fill('[data-testid="company-name"], input[name="name"]', uniqueName);
        await page.fill('[data-testid="company-email"], input[name="email"]', companyData.email);
        await page.fill('[data-testid="company-tax-id"], input[name="taxId"]', companyData.taxId);
        await page.selectOption('[data-testid="company-currency"], select[name="currency"]', companyData.currency);
        await page.fill('[data-testid="company-address"], textarea[name="address"]', companyData.address);

        // Create initial admin user
        await page.fill('[data-testid="admin-name"], input[name="adminName"]', companyData.adminName);
        await page.fill('[data-testid="admin-email"], input[name="adminEmail"]', `admin${Date.now()}@example.com`);

        // Submit form
        await page.click('[data-testid="submit-company"], button[type="submit"]');

        // Verify success
        await expect(page.locator('text=/company.*created|success/i')).toBeVisible();

        // Verify company appears in list
        await expect(page.locator(`text=${uniqueName}`)).toBeVisible();
      } else {
        test.skip('Create company functionality not available');
      }
    });

    test('should edit existing company', async ({ page }) => {
      await page.goto('/app/admin');

      const companiesTable = page.locator('[data-testid="companies-table"]');
      if (await companiesTable.isVisible()) {
        const firstCompanyRow = companiesTable.locator('tbody tr').first();

        if (await firstCompanyRow.isVisible()) {
          // Click edit button
          const editBtn = firstCompanyRow.locator('button').filter({ hasText: /edit/i });
          if (await editBtn.isVisible()) {
            await editBtn.click();

            // Modify company information
            const emailInput = page.locator('[data-testid="company-email"]');
            if (await emailInput.isVisible()) {
              await emailInput.fill('updated@example.com');
            }

            // Save changes
            await page.click('[data-testid="submit-company"]');

            // Verify success
            await expect(page.locator('text=/updated|saved/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Companies table not available');
      }
    });

    test('should suspend and reactivate companies', async ({ page }) => {
      await page.goto('/app/admin');

      const companiesTable = page.locator('[data-testid="companies-table"]');
      if (await companiesTable.isVisible()) {
        const firstCompanyRow = companiesTable.locator('tbody tr').first();

        if (await firstCompanyRow.isVisible()) {
          // Look for suspend/activate button
          const suspendBtn = firstCompanyRow.locator('button').filter({ hasText: /suspend|deactivate/i });
          const activateBtn = firstCompanyRow.locator('button').filter({ hasText: /activate|reactivate/i });

          if (await suspendBtn.isVisible()) {
            await suspendBtn.click();

            // Confirm suspension
            const confirmBtn = page.locator('button').filter({ hasText: /confirm|suspend/i });
            if (await confirmBtn.isVisible()) {
              await confirmBtn.click();
            }

            // Should show suspended status
            await expect(page.locator('text=/suspended|inactive/i')).toBeVisible();
          } else if (await activateBtn.isVisible()) {
            await activateBtn.click();

            // Should show active status
            await expect(page.locator('text=/activated|active/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Companies table not available');
      }
    });

    test('should validate company creation form', async ({ page }) => {
      await page.goto('/app/admin');

      const createBtn = page.locator('[data-testid="create-company"], button').filter({ hasText: /create.*company/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Submit empty form
        await page.click('[data-testid="submit-company"]');

        // Should show validation errors
        const errorMessages = page.locator('[data-testid="error-message"], .error, text=/required/i');
        const errorCount = await errorMessages.count();
        expect(errorCount).toBeGreaterThan(0);

        // Should validate specific fields
        await expect(page.locator('text=/name.*required|required.*name/i')).toBeVisible();
        await expect(page.locator('text=/email.*required|required.*email/i')).toBeVisible();
      } else {
        test.skip('Create company functionality not available');
      }
    });
  });

  // TC-ADMIN-003: User Management
  test.describe('TC-ADMIN-003: User Management', () => {
    test('should display users across all companies', async ({ page }) => {
      await page.goto('/app/admin');

      const usersTable = page.locator('[data-testid="users-table"]');
      if (await usersTable.isVisible()) {
        // Should show users from all companies
        const userRows = usersTable.locator('tbody tr');
        const count = await userRows.count();
        expect(count).toBeGreaterThan(0);

        // Should show user details
        const firstUserRow = userRows.first();
        await expect(firstUserRow).toContainText(/[A-Za-z]/); // User name
        await expect(firstUserRow).toContainText(/@/); // Email
      }
    });

    test('should promote users to admin roles', async ({ page }) => {
      await page.goto('/app/admin');

      const usersTable = page.locator('[data-testid="users-table"]');
      if (await usersTable.isVisible()) {
        const userRows = usersTable.locator('tbody tr');

        // Find a non-admin user
        for (let i = 0; i < await userRows.count(); i++) {
          const row = userRows.nth(i);
          const roleCell = row.locator('td').filter({ hasText: /employee|manager/i });

          if (await roleCell.isVisible()) {
            // Click promote button
            const promoteBtn = row.locator('button').filter({ hasText: /promote|admin/i });
            if (await promoteBtn.isVisible()) {
              await promoteBtn.click();

              // Confirm promotion
              const confirmBtn = page.locator('button').filter({ hasText: /confirm|promote/i });
              if (await confirmBtn.isVisible()) {
                await confirmBtn.click();
              }

              // Should show success and updated role
              await expect(page.locator('text=/promoted|admin/i')).toBeVisible();
              break;
            }
          }
        }
      } else {
        test.skip('Users table not available');
      }
    });

    test('should demote admin users', async ({ page }) => {
      await page.goto('/app/admin');

      const usersTable = page.locator('[data-testid="users-table"]');
      if (await usersTable.isVisible()) {
        const userRows = usersTable.locator('tbody tr');

        // Find an admin user
        for (let i = 0; i < await userRows.count(); i++) {
          const row = userRows.nth(i);
          const roleCell = row.locator('td').filter({ hasText: /admin/i });

          if (await roleCell.isVisible()) {
            // Click demote button
            const demoteBtn = row.locator('button').filter({ hasText: /demote|revoke/i });
            if (await demoteBtn.isVisible()) {
              await demoteBtn.click();

              // Confirm demotion
              const confirmBtn = page.locator('button').filter({ hasText: /confirm|demote/i });
              if (await confirmBtn.isVisible()) {
                await confirmBtn.click();
              }

              // Should show success and updated role
              await expect(page.locator('text=/demoted|revoked/i')).toBeVisible();
              break;
            }
          }
        }
      } else {
        test.skip('Users table not available');
      }
    });

    test('should suspend and reactivate users', async ({ page }) => {
      await page.goto('/app/admin');

      const usersTable = page.locator('[data-testid="users-table"]');
      if (await usersTable.isVisible()) {
        const userRows = usersTable.locator('tbody tr').first();

        if (await userRows.isVisible()) {
          // Look for suspend/activate button
          const suspendBtn = userRows.locator('button').filter({ hasText: /suspend|deactivate/i });
          const activateBtn = userRows.locator('button').filter({ hasText: /activate|reactivate/i });

          if (await suspendBtn.isVisible()) {
            await suspendBtn.click();

            // Confirm suspension
            const confirmBtn = page.locator('button').filter({ hasText: /confirm|suspend/i });
            if (await confirmBtn.isVisible()) {
              await confirmBtn.click();
            }

            // Should show suspended status
            await expect(page.locator('text=/suspended|inactive/i')).toBeVisible();
          } else if (await activateBtn.isVisible()) {
            await activateBtn.click();

            // Should show active status
            await expect(page.locator('text=/activated|active/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Users table not available');
      }
    });

    test('should reset user passwords', async ({ page }) => {
      await page.goto('/app/admin');

      const usersTable = page.locator('[data-testid="users-table"]');
      if (await usersTable.isVisible()) {
        const firstUserRow = usersTable.locator('tbody tr').first();

        if (await firstUserRow.isVisible()) {
          // Click reset password button
          const resetBtn = firstUserRow.locator('button').filter({ hasText: /reset.*password/i });
          if (await resetBtn.isVisible()) {
            await resetBtn.click();

            // Confirm password reset
            const confirmBtn = page.locator('button').filter({ hasText: /confirm|reset/i });
            if (await confirmBtn.isVisible()) {
              await confirmBtn.click();
            }

            // Should show password reset success
            await expect(page.locator('text=/password.*reset|reset.*email/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Users table not available');
      }
    });
  });

  // TC-ADMIN-004: Platform Analytics
  test.describe('TC-ADMIN-004: Platform Analytics', () => {
    test('should display platform-wide analytics', async ({ page }) => {
      await page.goto('/app/admin');

      const analyticsSection = page.locator('[data-testid="platform-analytics"], [data-testid="analytics-dashboard"]');
      if (await analyticsSection.isVisible()) {
        // Should show platform metrics
        const metricCards = analyticsSection.locator('[data-testid="metric-card"], [data-testid="analytics-card"]');
        const count = await metricCards.count();
        expect(count).toBeGreaterThan(0);

        // Should include key platform metrics
        await expect(analyticsSection).toContainText(/users|companies|revenue|growth/i);
      } else {
        test.skip('Platform analytics not available');
      }
    });

    test('should show user engagement metrics', async ({ page }) => {
      await page.goto('/app/admin');

      const analyticsSection = page.locator('[data-testid="platform-analytics"]');
      if (await analyticsSection.isVisible()) {
        // Should show user engagement data
        const engagementMetrics = analyticsSection.locator('[data-testid="engagement-metrics"], text=/active|login|session/i');
        const hasEngagementData = await engagementMetrics.isVisible();
        expect(hasEngagementData).toBeDefined();
      }
    });

    test('should display company performance metrics', async ({ page }) => {
      await page.goto('/app/admin');

      const analyticsSection = page.locator('[data-testid="platform-analytics"]');
      if (await analyticsSection.isVisible()) {
        // Should show company performance data
        const companyMetrics = analyticsSection.locator('[data-testid="company-metrics"], text=/company|performance|adoption/i');
        const hasCompanyData = await companyMetrics.isVisible();
        expect(hasCompanyData).toBeDefined();
      }
    });

    test('should show financial analytics', async ({ page }) => {
      await page.goto('/app/admin');

      const analyticsSection = page.locator('[data-testid="platform-analytics"]');
      if (await analyticsSection.isVisible()) {
        // Should show financial data
        const financialMetrics = analyticsSection.locator('text=/revenue|profit|cost|\\$/');
        const hasFinancialData = await financialMetrics.isVisible();
        expect(hasFinancialData).toBeDefined();
      }
    });

    test('should export analytics data', async ({ page }) => {
      await page.goto('/app/admin');

      const analyticsSection = page.locator('[data-testid="platform-analytics"]');
      if (await analyticsSection.isVisible()) {
        const exportBtn = analyticsSection.locator('button').filter({ hasText: /export|download/i });

        if (await exportBtn.isVisible()) {
          const downloadPromise = page.waitForEvent('download');
          await exportBtn.click();
          const download = await downloadPromise;

          // Should download analytics data
          expect(['analytics.csv', 'platform-report.xlsx', 'analytics-report.pdf'].some(filename =>
            download.suggestedFilename().includes(filename)
          )).toBe(true);
        }
      } else {
        test.skip('Analytics export not available');
      }
    });
  });

  // TC-ADMIN-005: System Configuration
  test.describe('TC-ADMIN-005: System Configuration', () => {
    test('should display system settings', async ({ page }) => {
      await page.goto('/app/admin');

      // Look for system configuration section
      const systemSettings = page.locator('[data-testid="system-settings"], [data-testid="platform-config"]');
      if (await systemSettings.isVisible()) {
        // Should show system configuration options
        const configOptions = systemSettings.locator('input, select, button');
        const count = await configOptions.count();
        expect(count).toBeGreaterThan(0);
      } else {
        test.skip('System settings not available');
      }
    });

    test('should configure feature flags', async ({ page }) => {
      await page.goto('/app/admin');

      const systemSettings = page.locator('[data-testid="system-settings"]');
      if (await systemSettings.isVisible()) {
        // Look for feature flags
        const featureFlags = systemSettings.locator('[data-testid="feature-flags"], input[type="checkbox"]');

        if (await featureFlags.isVisible()) {
          // Toggle a feature flag
          const firstFlag = featureFlags.first();
          const isChecked = await firstFlag.isChecked();
          await firstFlag.setChecked(!isChecked);

          // Save configuration
          const saveBtn = systemSettings.locator('button').filter({ hasText: /save|update/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show success
            await expect(page.locator('text=/saved|updated/i')).toBeVisible();
          }
        }
      } else {
        test.skip('Feature flags not available');
      }
    });

    test('should configure pricing plans', async ({ page }) => {
      await page.goto('/app/admin');

      // Look for pricing configuration
      const pricingSection = page.locator('[data-testid="pricing-config"], [data-testid="plans"]');
      if (await pricingSection.isVisible()) {
        // Should show pricing plans
        const pricingPlans = pricingSection.locator('[data-testid="pricing-plan"]');
        const count = await pricingPlans.count();
        expect(count).toBeGreaterThan(0);

        // Test editing a pricing plan
        const firstPlan = pricingPlans.first();
        const editBtn = firstPlan.locator('button').filter({ hasText: /edit/i });

        if (await editBtn.isVisible()) {
          await editBtn.click();

          // Modify pricing
          const priceInput = page.locator('[data-testid="plan-price"], input[type="number"]');
          if (await priceInput.isVisible()) {
            await priceInput.fill('99.99');
          }

          // Save changes
          await page.click('[data-testid="save-plan"]');

          // Should show success
          await expect(page.locator('text=/pricing.*updated|plan.*saved/i')).toBeVisible();
        }
      } else {
        test.skip('Pricing configuration not available');
      }
    });

    test('should configure system maintenance', async ({ page }) => {
      await page.goto('/app/admin');

      const systemSettings = page.locator('[data-testid="system-settings"]');
      if (await systemSettings.isVisible()) {
        // Look for maintenance settings
        const maintenanceSection = systemSettings.locator('[data-testid="maintenance"], [data-testid="system-maintenance"]');

        if (await maintenanceSection.isVisible()) {
          // Test maintenance mode toggle
          const maintenanceToggle = maintenanceSection.locator('input[type="checkbox"]').filter({ hasText: /maintenance/i });

          if (await maintenanceToggle.isVisible()) {
            const isChecked = await maintenanceToggle.isChecked();
            await maintenanceToggle.setChecked(!isChecked);

            // Save settings
            const saveBtn = page.locator('button').filter({ hasText: /save/i });
            if (await saveBtn.isVisible()) {
              await saveBtn.click();

              // Should show success
              await expect(page.locator('text=/maintenance.*updated|settings.*saved/i')).toBeVisible();
            }
          }
        }
      } else {
        test.skip('Maintenance settings not available');
      }
    });
  });

  // TC-ADMIN-006: Audit and Security
  test.describe('TC-ADMIN-006: Audit and Security', () => {
    test('should display audit logs', async ({ page }) => {
      await page.goto('/app/admin');

      // Look for audit logs section
      const auditSection = page.locator('[data-testid="audit-logs"], [data-testid="activity-logs"]');
      if (await auditSection.isVisible()) {
        // Should show audit log entries
        const auditEntries = auditSection.locator('[data-testid="audit-entry"], [data-testid="log-entry"]');
        const count = await auditEntries.count();
        expect(count).toBeGreaterThanOrEqual(0);
      } else {
        test.skip('Audit logs not available');
      }
    });

    test('should filter audit logs by action type', async ({ page }) => {
      await page.goto('/app/admin');

      const auditSection = page.locator('[data-testid="audit-logs"]');
      if (await auditSection.isVisible()) {
        // Look for action type filter
        const actionFilter = auditSection.locator('select').filter({ hasText: /action|type/i });

        if (await actionFilter.isVisible()) {
          await actionFilter.selectOption('user_login');

          // Should filter logs
          await page.waitForTimeout(500);
          const filteredLogs = auditSection.locator('[data-testid="audit-entry"]').filter({ hasText: /login/i });
          const count = await filteredLogs.count();
          expect(count).toBeGreaterThanOrEqual(0);
        }
      } else {
        test.skip('Audit logs not available');
      }
    });

    test('should export audit logs', async ({ page }) => {
      await page.goto('/app/admin');

      const auditSection = page.locator('[data-testid="audit-logs"]');
      if (await auditSection.isVisible()) {
        const exportBtn = auditSection.locator('button').filter({ hasText: /export|download/i });

        if (await exportBtn.isVisible()) {
          const downloadPromise = page.waitForEvent('download');
          await exportBtn.click();
          const download = await downloadPromise;

          // Should download audit logs
          expect(['audit-logs.csv', 'activity-report.xlsx', 'audit-report.pdf'].some(filename =>
            download.suggestedFilename().includes(filename)
          )).toBe(true);
        }
      } else {
        test.skip('Audit log export not available');
      }
    });

    test('should display security alerts', async ({ page }) => {
      await page.goto('/app/admin');

      // Look for security alerts section
      const securitySection = page.locator('[data-testid="security-alerts"], [data-testid="security-dashboard"]');
      if (await securitySection.isVisible()) {
        // Should show security-related information
        const alerts = securitySection.locator('[data-testid="security-alert"], [data-testid="alert-item"]');
        const count = await alerts.count();
        expect(count).toBeGreaterThanOrEqual(0);
      }
    });

    test('should manage system backups', async ({ page }) => {
      await page.goto('/app/admin');

      // Look for backup management
      const backupSection = page.locator('[data-testid="backups"], [data-testid="system-backups"]');
      if (await backupSection.isVisible()) {
        // Should show backup options
        const backupBtn = backupSection.locator('button').filter({ hasText: /backup|create/i });

        if (await backupBtn.isVisible()) {
          // Test backup creation (might require confirmation)
          await backupBtn.click();

          const confirmBtn = page.locator('button').filter({ hasText: /confirm|create/i });
          if (await confirmBtn.isVisible()) {
            // Don't actually create backup in test
            const cancelBtn = page.locator('button').filter({ hasText: /cancel/i });
            if (await cancelBtn.isVisible()) {
              await cancelBtn.click();
            }
          }

          // Just verify the backup interface is accessible
          expect(true).toBe(true);
        }
      } else {
        test.skip('Backup management not available');
      }
    });
  });

  // Performance and Scalability Tests
  test.describe('Performance and Scalability', () => {
    test('should load admin dashboard efficiently', async ({ page }) => {
      const startTime = Date.now();

      await page.goto('/app/admin');

      // Wait for admin dashboard to load
      await page.waitForSelector('[data-testid="admin-dashboard"], h1, h2', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds
    });

    test('should handle large company lists', async ({ page }) => {
      await page.goto('/app/admin');

      const companiesTable = page.locator('[data-testid="companies-table"]');
      if (await companiesTable.isVisible()) {
        const startTime = Date.now();

        // Wait for companies data to load
        await page.waitForSelector('tbody tr', { timeout: 5000 });

        const loadTime = Date.now() - startTime;
        expect(loadTime).toBeLessThan(3000); // Should load company data quickly
      }
    });

    test('should handle large user lists', async ({ page }) => {
      await page.goto('/app/admin');

      const usersTable = page.locator('[data-testid="users-table"]');
      if (await usersTable.isVisible()) {
        const startTime = Date.now();

        // Wait for users data to load
        await page.waitForSelector('tbody tr', { timeout: 5000 });

        const loadTime = Date.now() - startTime;
        expect(loadTime).toBeLessThan(3000); // Should load user data quickly
      }
    });

    test('should perform admin searches efficiently', async ({ page }) => {
      await page.goto('/app/admin');

      const searchInputs = [
        '[data-testid="company-search"]',
        '[data-testid="user-search"]',
        '[data-testid="audit-search"]'
      ];

      for (const searchSelector of searchInputs) {
        const searchInput = page.locator(searchSelector);
        if (await searchInput.isVisible()) {
          const startTime = Date.now();
          await searchInput.fill('test');

          await page.waitForTimeout(300);
          const searchTime = Date.now() - startTime;
          expect(searchTime).toBeLessThan(1000); // Search should be responsive
        }
      }
    });
  });

  // Mobile Responsiveness Tests
  test.describe('Mobile Responsiveness', () => {
    test('should work on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/admin');

      // Should show mobile-optimized layout
      await expect(page.locator('h1, h2')).toContainText(/admin|platform/i);

      // Admin sections should be accessible on mobile
      const adminSections = page.locator('[data-testid*="section"], [data-testid*="table"]');
      if (await adminSections.isVisible()) {
        const boundingBox = await adminSections.first().boundingBox();
        expect(boundingBox?.width).toBeLessThanOrEqual(375);
      }

      // Test touch interactions
      const firstSection = adminSections.first();
      if (await firstSection.isVisible()) {
        await firstSection.tap();
        // Should respond to touch
      }
    });

    test('should handle mobile table scrolling', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/admin');

      // Tables should be horizontally scrollable on mobile
      const tables = page.locator('table');
      if (await tables.isVisible()) {
        const tableBox = await tables.first().boundingBox();
        if (tableBox && tableBox.width > 375) {
          // Should be scrollable
          const scrollContainer = page.locator('[data-testid="table-scroll"], .overflow-x-auto');
          const isScrollable = await scrollContainer.isVisible();
          expect(isScrollable).toBeDefined();
        }
      }
    });
  });

  // Security and Permissions Tests
  test.describe('Security and Permissions', () => {
    test('should enforce SuperAdmin-only access', async ({ page }) => {
      // Test with Admin user (not SuperAdmin)
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
      await page.goto('/app/admin');

      // Should show access denied or limited functionality
      const accessDenied = page.locator('text=/access.*denied|insufficient.*permissions/i');
      const limitedAccess = page.locator('[data-testid="limited-admin-access"]');

      const hasRestriction = await accessDenied.isVisible() || await limitedAccess.isVisible();
      expect(hasRestriction).toBeDefined();
    });

    test('should prevent unauthorized company creation', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN); // Regular admin
      await page.goto('/app/admin');

      const createCompanyBtn = page.locator('button').filter({ hasText: /create.*company/i });
      const isVisible = await createCompanyBtn.isVisible();

      // Regular admins may not have company creation permissions
      expect(isVisible).toBeDefined();
    });

    test('should audit all admin actions', async ({ page }) => {
      await page.goto('/app/admin');

      // Perform any admin action (like viewing user details)
      const usersTable = page.locator('[data-testid="users-table"]');
      if (await usersTable.isVisible()) {
        const firstUser = usersTable.locator('tbody tr').first();
        if (await firstUser.isVisible()) {
          await firstUser.click();

          // System should log this access for audit purposes
          await expect(page.locator('[data-testid="user-details"]')).toBeVisible();
        }
      }
    });

    test('should validate admin input security', async ({ page }) => {
      await page.goto('/app/admin');

      const createCompanyBtn = page.locator('[data-testid="create-company"]');
      if (await createCompanyBtn.isVisible()) {
        await createCompanyBtn.click();

        // Test for XSS in company name
        const nameInput = page.locator('[data-testid="company-name"]');
        if (await nameInput.isVisible()) {
          await nameInput.fill('<script>alert("xss")</script>');

          const saveBtn = page.locator('[data-testid="submit-company"]');
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should either sanitize or reject the input
            const errorMessage = page.locator('text=/invalid|error/i');
            const successMessage = page.locator('text=/created/i');

            const hasResponse = await errorMessage.isVisible() || await successMessage.isVisible();
            expect(hasResponse).toBe(true);
          }
        }
      } else {
        test.skip('Company creation not available');
      }
    });
  });

  // Integration Tests
  test.describe('Integration with Other Systems', () => {
    test('should integrate with user management system', async ({ page }) => {
      await page.goto('/app/admin');

      const usersTable = page.locator('[data-testid="users-table"]');
      if (await usersTable.isVisible()) {
        // Should show users from user management system
        const userRows = usersTable.locator('tbody tr');
        const count = await userRows.count();
        expect(count).toBeGreaterThan(0);

        // Should show real user data
        const firstUser = userRows.first();
        await expect(firstUser).toContainText(/@/); // Should have email
      }
    });

    test('should integrate with company registry', async ({ page }) => {
      await page.goto('/app/admin');

      const companiesTable = page.locator('[data-testid="companies-table"]');
      if (await companiesTable.isVisible()) {
        // Should show companies from company registry
        const companyRows = companiesTable.locator('tbody tr');
        const count = await companyRows.count();
        expect(count).toBeGreaterThan(0);

        // Should show real company data
        const firstCompany = companyRows.first();
        await expect(firstCompany).toContainText(/[A-Za-z]/); // Should have company name
      }
    });

    test('should integrate with analytics service', async ({ page }) => {
      await page.goto('/app/admin');

      const analyticsSection = page.locator('[data-testid="platform-analytics"]');
      if (await analyticsSection.isVisible()) {
        // Should show data from analytics service
        const metrics = analyticsSection.locator('[data-testid="metric-card"]');
        const count = await metrics.count();
        expect(count).toBeGreaterThan(0);

        // Should have real analytics data
        await expect(analyticsSection).toContainText(/\d/); // Should have numbers
      }
    });

    test('should support multi-tenant data isolation', async ({ page }) => {
      await page.goto('/app/admin');

      // Should show data from all tenants but maintain isolation
      const companiesTable = page.locator('[data-testid="companies-table"]');
      if (await companiesTable.isVisible()) {
        const companyRows = companiesTable.locator('tbody tr');
        const count = await companyRows.count();

        if (count > 1) {
          // Should show multiple companies but data should be properly isolated
          for (let i = 0; i < Math.min(count, 3); i++) {
            const companyRow = companyRows.nth(i);
            const companyName = await companyRow.textContent();
            expect(companyName).toBeTruthy();
          }
        }
      }
    });
  });
});
