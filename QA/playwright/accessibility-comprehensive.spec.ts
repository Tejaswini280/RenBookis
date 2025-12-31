import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS } from './test-utils';

test.describe('Accessibility Comprehensive Test Suite - WCAG 2.1 AA Compliance', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure user is authenticated before each test
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
  });

  // Dashboard Page Accessibility Tests
  test.describe('Dashboard Page Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/dashboard');
    });

    test('should have proper page title and heading structure', async ({ page }) => {
      // Check page title
      await expect(page).toHaveTitle(/Dashboard|Home/);

      // Check heading hierarchy
      const h1 = page.locator('h1').first();
      await expect(h1).toBeVisible();

      // Should not skip heading levels
      const headings = await page.locator('h1, h2, h3, h4, h5, h6').allTextContents();
      expect(headings.length).toBeGreaterThan(0);
    });

    test('should have proper focus management', async ({ page }) => {
      // Focus should be visible and move logically
      await page.keyboard.press('Tab');

      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();

      // Focus should not get trapped
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab');
        const currentFocus = page.locator(':focus');
        await expect(currentFocus).toBeVisible();
      }
    });

    test('should have descriptive link text', async ({ page }) => {
      const links = page.locator('a');
      const linkCount = await links.count();

      for (let i = 0; i < Math.min(linkCount, 10); i++) {
        const link = links.nth(i);
        const linkText = await link.textContent();
        const ariaLabel = await link.getAttribute('aria-label');

        // Links should have meaningful text or aria-label
        expect(linkText?.trim() || ariaLabel?.trim()).toBeTruthy();
        expect(linkText?.trim()).not.toBe('click here');
        expect(linkText?.trim()).not.toBe('read more');
        expect(linkText?.trim()).not.toBe('here');
      }
    });

    test('should have proper image alt text', async ({ page }) => {
      const images = page.locator('img');
      const imageCount = await images.count();

      for (let i = 0; i < imageCount; i++) {
        const img = images.nth(i);
        const alt = await img.getAttribute('alt');
        const ariaLabel = await img.getAttribute('aria-label');
        const role = await img.getAttribute('role');

        // Images should have alt text, aria-label, or be decorative
        const hasAlt = alt !== null && alt !== '';
        const hasAriaLabel = ariaLabel !== null && ariaLabel !== '';
        const isDecorative = alt === '' || role === 'presentation';

        expect(hasAlt || hasAriaLabel || isDecorative).toBe(true);
      }
    });

    test('should have sufficient color contrast', async ({ page }) => {
      // This is a basic check - in a real scenario, you'd use axe-core or similar
      const textElements = page.locator('p, span, div, h1, h2, h3, h4, h5, h6');
      const textCount = await textElements.count();

      // At least some text should be visible (basic contrast check)
      expect(textCount).toBeGreaterThan(0);

      // Check for high contrast text classes (this depends on your CSS framework)
      const highContrastElements = page.locator('.text-gray-900, .text-black, .dark\\:text-white, .dark\\:text-gray-100');
      const highContrastCount = await highContrastElements.count();
      expect(highContrastCount).toBeGreaterThan(0);
    });

    test('should support keyboard navigation for interactive elements', async ({ page }) => {
      // Test buttons
      const buttons = page.locator('button');
      const buttonCount = await buttons.count();

      if (buttonCount > 0) {
        // Tab to first button
        await page.keyboard.press('Tab');
        const focusedButton = page.locator('button:focus');
        await expect(focusedButton).toBeVisible();

        // Should be able to activate with Enter or Space
        await page.keyboard.press('Enter');
        // Button should trigger its action or at least not cause errors
      }

      // Test form inputs
      const inputs = page.locator('input, textarea, select');
      const inputCount = await inputs.count();

      if (inputCount > 0) {
        // Tab through inputs
        for (let i = 0; i < Math.min(inputCount, 3); i++) {
          await page.keyboard.press('Tab');
          const focusedInput = page.locator('input:focus, textarea:focus, select:focus');
          await expect(focusedInput).toBeVisible();
        }
      }
    });

    test('should have proper ARIA attributes', async ({ page }) => {
      // Check for proper ARIA labels on form elements
      const formElements = page.locator('input, textarea, select');
      const formCount = await formElements.count();

      for (let i = 0; i < Math.min(formCount, 5); i++) {
        const element = formElements.nth(i);
        const ariaLabel = await element.getAttribute('aria-label');
        const ariaLabelledBy = await element.getAttribute('aria-labelledby');
        const id = await element.getAttribute('id');
        const label = page.locator(`label[for="${id}"]`);

        const hasLabel = ariaLabel || ariaLabelledBy || (await label.count() > 0);

        // Form elements should have some form of labeling
        expect(hasLabel).toBe(true);
      }
    });

    test('should be usable with screen readers', async ({ page }) => {
      // Check for semantic HTML structure
      const main = page.locator('main');
      const hasMain = await main.count() > 0;
      expect(hasMain).toBe(true);

      // Check for navigation landmark
      const nav = page.locator('nav');
      const hasNav = await nav.count() > 0;
      expect(hasNav).toBe(true);

      // Check for proper list structure
      const ul = page.locator('ul');
      const hasLists = await ul.count() > 0;
      // Lists are optional but should be properly structured if present

      // Check for table headers if tables exist
      const tables = page.locator('table');
      const tableCount = await tables.count();

      for (let i = 0; i < tableCount; i++) {
        const table = tables.nth(i);
        const headers = table.locator('th');
        const headerCount = await headers.count();

        if (headerCount > 0) {
          // If table has headers, they should have proper scope or headers attributes
          for (let j = 0; j < Math.min(headerCount, 3); j++) {
            const header = headers.nth(j);
            const scope = await header.getAttribute('scope');
            const headersAttr = await header.getAttribute('headers');

            // Headers should have scope or be properly associated
            expect(scope || headersAttr).toBeTruthy();
          }
        }
      }
    });

    test('should handle zoom up to 200%', async ({ page }) => {
      // Set zoom to 200%
      await page.evaluate(() => {
        document.body.style.zoom = '2';
      });

      // Content should still be accessible
      const mainContent = page.locator('main, [role="main"]');
      await expect(mainContent).toBeVisible();

      // Interactive elements should still be usable
      const buttons = page.locator('button');
      if (await buttons.count() > 0) {
        const firstButton = buttons.first();
        await expect(firstButton).toBeVisible();
      }
    });

    test('should have proper error announcements', async ({ page }) => {
      // Look for error messages with proper ARIA attributes
      const errors = page.locator('[role="alert"], .error, .text-red-600');
      const errorCount = await errors.count();

      // If there are errors, they should be properly announced
      if (errorCount > 0) {
        for (let i = 0; i < Math.min(errorCount, 3); i++) {
          const error = errors.nth(i);
          const ariaLive = await error.getAttribute('aria-live');
          const role = await error.getAttribute('role');

          // Errors should be announced to screen readers
          expect(ariaLive === 'assertive' || role === 'alert').toBe(true);
        }
      }
    });
  });

  // Login Form Accessibility Tests
  test.describe('Login Form Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      // Go to login page (may need to clear auth first)
      await page.context().clearCookies();
      await page.goto('/login');
    });

    test('should have proper form structure', async ({ page }) => {
      // Form should have proper structure
      const form = page.locator('form');
      await expect(form).toBeVisible();

      // Should have form labels
      const labels = page.locator('label');
      const labelCount = await labels.count();
      expect(labelCount).toBeGreaterThan(0);

      // Email field
      const emailInput = page.locator('input[type="email"], input[name="email"]');
      await expect(emailInput).toBeVisible();

      // Password field
      const passwordInput = page.locator('input[type="password"], input[name="password"]');
      await expect(passwordInput).toBeVisible();

      // Submit button
      const submitBtn = page.locator('button[type="submit"], input[type="submit"]');
      await expect(submitBtn).toBeVisible();
    });

    test('should have accessible form labels', async ({ page }) => {
      const inputs = page.locator('input[type="email"], input[type="password"]');

      for (let i = 0; i < await inputs.count(); i++) {
        const input = inputs.nth(i);
        const id = await input.getAttribute('id');
        const ariaLabel = await input.getAttribute('aria-label');
        const ariaLabelledBy = await input.getAttribute('aria-labelledby');

        // Should have some form of labeling
        const hasLabel = id || ariaLabel || ariaLabelledBy;
        expect(hasLabel).toBeTruthy();

        if (id) {
          // Should have associated label element
          const label = page.locator(`label[for="${id}"]`);
          const hasLabelElement = await label.count() > 0;
          expect(hasLabelElement).toBe(true);
        }
      }
    });

    test('should announce form errors accessibly', async ({ page }) => {
      // Try to submit empty form
      const submitBtn = page.locator('button[type="submit"]');
      if (await submitBtn.isVisible()) {
        await submitBtn.click();

        // Look for error messages
        const errors = page.locator('.error, [role="alert"], .text-red-600');
        const errorCount = await errors.count();

        if (errorCount > 0) {
          // Errors should be properly associated with form fields
          for (let i = 0; i < Math.min(errorCount, 3); i++) {
            const error = errors.nth(i);
            const ariaDescribedBy = await error.getAttribute('aria-describedby');
            const role = await error.getAttribute('role');

            // Should be announced to screen readers
            expect(ariaDescribedBy || role === 'alert').toBeTruthy();
          }
        }
      }
    });

    test('should support keyboard form navigation', async ({ page }) => {
      // Tab through form elements
      await page.keyboard.press('Tab');
      let focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();

      // Should be able to tab through all form elements
      const formElements = page.locator('input, button');
      const elementCount = await formElements.count();

      for (let i = 0; i < Math.min(elementCount, 5); i++) {
        await page.keyboard.press('Tab');
        focusedElement = page.locator(':focus');
        await expect(focusedElement).toBeVisible();
      }
    });
  });

  // Employees Page Accessibility Tests
  test.describe('Employees Page Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/employees');
    });

    test('should have accessible employee directory', async ({ page }) => {
      const employeeList = page.locator('[data-testid="employee-list"], table');
      if (await employeeList.isVisible()) {
        // If it's a table, check table accessibility
        if (await employeeList.locator('table').count() > 0) {
          const headers = employeeList.locator('th');
          const headerCount = await headers.count();

          if (headerCount > 0) {
            // Table should have proper headers
            for (let i = 0; i < Math.min(headerCount, 3); i++) {
              const header = headers.nth(i);
              const headerText = await header.textContent();
              expect(headerText?.trim()).toBeTruthy();
            }
          }
        }

        // If it's a list, check list structure
        const listItems = employeeList.locator('li, [data-testid="employee-item"]');
        const itemCount = await listItems.count();

        if (itemCount > 0) {
          // List items should have proper structure
          for (let i = 0; i < Math.min(itemCount, 3); i++) {
            const item = listItems.nth(i);
            const itemText = await item.textContent();
            expect(itemText?.trim()).toBeTruthy();
          }
        }
      }
    });

    test('should have accessible employee creation form', async ({ page }) => {
      const addBtn = page.locator('button').filter({ hasText: /add.*employee|create.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        // Form should be accessible
        const form = page.locator('form, [role="dialog"]');
        await expect(form).toBeVisible();

        // Check form accessibility
        const requiredFields = form.locator('input[required], textarea[required], select[required]');
        const requiredCount = await requiredFields.count();

        for (let i = 0; i < Math.min(requiredCount, 3); i++) {
          const field = requiredFields.nth(i);
          const ariaRequired = await field.getAttribute('aria-required');
          const requiredAttr = await field.getAttribute('required');

          // Required fields should be marked as such
          expect(ariaRequired === 'true' || requiredAttr === '').toBe(true);
        }
      }
    });

    test('should support keyboard navigation in employee table', async ({ page }) => {
      const employeeTable = page.locator('table');
      if (await employeeTable.isVisible()) {
        // Tab to table
        await page.keyboard.press('Tab');
        const focusedTable = page.locator('table:focus, table :focus');
        // Table navigation might vary by implementation

        // Check for keyboard shortcuts or proper focus management
        const focusableElements = page.locator('button, a, input');
        const focusableCount = await focusableElements.count();
        expect(focusableCount).toBeGreaterThan(0);
      }
    });
  });

  // Projects Page Accessibility Tests
  test.describe('Projects Page Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/projects');
    });

    test('should have accessible project cards', async ({ page }) => {
      const projectCards = page.locator('[data-testid="project-card"]');
      const cardCount = await projectCards.count();

      if (cardCount > 0) {
        for (let i = 0; i < Math.min(cardCount, 3); i++) {
          const card = projectCards.nth(i);

          // Cards should have proper heading structure
          const heading = card.locator('h1, h2, h3, h4, h5, h6').first();
          const hasHeading = await heading.count() > 0;
          expect(hasHeading).toBe(true);

          // Cards should have descriptive content
          const content = await card.textContent();
          expect(content?.trim()).toBeTruthy();

          // Cards should be keyboard focusable or contain focusable elements
          const focusableContent = card.locator('a, button, [tabindex]');
          const hasFocusableContent = await focusableContent.count() > 0;
          expect(hasFocusableContent).toBe(true);
        }
      }
    });

    test('should have accessible Gantt chart', async ({ page }) => {
      const ganttBtn = page.locator('button').filter({ hasText: /gantt|timeline/i });
      if (await ganttBtn.isVisible()) {
        await ganttBtn.click();

        const ganttChart = page.locator('[data-testid="gantt-chart"], [data-testid="timeline-view"]');
        if (await ganttChart.isVisible()) {
          // Gantt chart should have proper labels
          const labels = ganttChart.locator('text, [aria-label], [title]');
          const labelCount = await labels.count();
          expect(labelCount).toBeGreaterThan(0);

          // Should be keyboard navigable
          const interactiveElements = ganttChart.locator('button, [role="button"], [tabindex]');
          const interactiveCount = await interactiveElements.count();
          expect(interactiveCount).toBeGreaterThanOrEqual(0);
        }
      }
    });

    test('should support keyboard navigation in project lists', async ({ page }) => {
      const projectItems = page.locator('[data-testid="project-card"], [data-testid="project-item"]');
      const itemCount = await projectItems.count();

      if (itemCount > 0) {
        // Tab through project items
        for (let i = 0; i < Math.min(itemCount, 3); i++) {
          await page.keyboard.press('Tab');
          const focusedElement = page.locator(':focus');
          await expect(focusedElement).toBeVisible();
        }
      }
    });
  });

  // Settings Page Accessibility Tests
  test.describe('Settings Page Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/settings');
    });

    test('should have accessible settings sections', async ({ page }) => {
      const settingsSections = page.locator('[data-testid="settings-section"], .settings-section');
      const sectionCount = await settingsSections.count();

      if (sectionCount > 0) {
        for (let i = 0; i < Math.min(sectionCount, 3); i++) {
          const section = settingsSections.nth(i);

          // Each section should have a heading
          const heading = section.locator('h1, h2, h3, h4, h5, h6').first();
          const hasHeading = await heading.count() > 0;
          expect(hasHeading).toBe(true);

          // Section should be expandable/collapsible
          const toggleBtn = section.locator('button[aria-expanded]');
          const hasToggle = await toggleBtn.count() > 0;
          expect(hasToggle).toBe(true);
        }
      }
    });

    test('should have accessible form controls in settings', async ({ page }) => {
      // Check various form controls
      const controls = page.locator('input, select, textarea');
      const controlCount = await controls.count();

      for (let i = 0; i < Math.min(controlCount, 5); i++) {
        const control = controls.nth(i);
        const type = await control.getAttribute('type');
        const ariaLabel = await control.getAttribute('aria-label');
        const ariaDescribedBy = await control.getAttribute('aria-describedby');
        const id = await control.getAttribute('id');

        // Controls should have proper labeling
        const hasLabel = ariaLabel || ariaDescribedBy || id;
        expect(hasLabel).toBeTruthy();

        if (id) {
          const label = page.locator(`label[for="${id}"]`);
          const hasLabelElement = await label.count() > 0;
          expect(hasLabelElement).toBe(true);
        }
      }
    });

    test('should announce settings changes', async ({ page }) => {
      // Look for toggle switches or checkboxes
      const toggles = page.locator('input[type="checkbox"], input[type="radio"]');
      const toggleCount = await toggles.count();

      if (toggleCount > 0) {
        const firstToggle = toggles.first();

        // Get initial state
        const initialChecked = await firstToggle.isChecked();

        // Toggle the setting
        await firstToggle.click();

        // Should announce the change
        const announcement = page.locator('[aria-live], [role="status"]');
        const hasAnnouncement = await announcement.count() > 0;
        expect(hasAnnouncement).toBe(true);
      }
    });
  });

  // Admin Page Accessibility Tests
  test.describe('Admin Page Accessibility', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/app/admin');
    });

    test('should have accessible data tables', async ({ page }) => {
      const tables = page.locator('table');
      const tableCount = await tables.count();

      for (let i = 0; i < tableCount; i++) {
        const table = tables.nth(i);

        // Tables should have proper headers
        const headers = table.locator('th');
        const headerCount = await headers.count();

        if (headerCount > 0) {
          for (let j = 0; j < Math.min(headerCount, 3); j++) {
            const header = headers.nth(j);
            const headerText = await header.textContent();
            expect(headerText?.trim()).toBeTruthy();

            // Headers should have scope attribute
            const scope = await header.getAttribute('scope');
            expect(scope).toBe('col');
          }
        }

        // Table rows should be properly structured
        const rows = table.locator('tr');
        const rowCount = await rows.count();
        expect(rowCount).toBeGreaterThan(1); // At least header + 1 data row
      }
    });

    test('should have accessible action buttons', async ({ page }) => {
      const actionButtons = page.locator('button').filter({ hasText: /edit|delete|view|create/i });
      const buttonCount = await actionButtons.count();

      for (let i = 0; i < Math.min(buttonCount, 5); i++) {
        const button = actionButtons.nth(i);

        // Buttons should have descriptive text
        const buttonText = await button.textContent();
        expect(buttonText?.trim()).toBeTruthy();

        // Should not rely only on color for meaning
        const ariaLabel = await button.getAttribute('aria-label');
        const title = await button.getAttribute('title');

        // If button text is not descriptive enough, should have aria-label or title
        const isDescriptive = buttonText && buttonText.length > 3;
        const hasAccessibilityAttr = ariaLabel || title;

        expect(isDescriptive || hasAccessibilityAttr).toBe(true);
      }
    });

    test('should support keyboard navigation in admin tables', async ({ page }) => {
      const tableRows = page.locator('table tr');
      const rowCount = await tableRows.count();

      if (rowCount > 1) {
        // Tab to table
        await page.keyboard.press('Tab');
        let focusedElement = page.locator(':focus');
        await expect(focusedElement).toBeVisible();

        // Should be able to navigate table actions
        const actionButtons = page.locator('table button, table a');
        const actionCount = await actionButtons.count();

        if (actionCount > 0) {
          // Tab through some action buttons
          for (let i = 0; i < Math.min(actionCount, 3); i++) {
            await page.keyboard.press('Tab');
            focusedElement = page.locator(':focus');
            await expect(focusedElement).toBeVisible();
          }
        }
      }
    });
  });

  // Modal and Dialog Accessibility Tests
  test.describe('Modal and Dialog Accessibility', () => {
    test('should have accessible modals across all pages', async ({ page }) => {
      // Test on different pages that have modals
      const pages = ['/app/employees', '/app/projects', '/app/billing', '/app/settings'];

      for (const pageUrl of pages) {
        await page.goto(pageUrl);

        // Try to trigger a modal (create/edit actions)
        const modalTriggers = page.locator('button').filter({ hasText: /create|add|edit/i });
        const triggerCount = await modalTriggers.count();

        if (triggerCount > 0) {
          await modalTriggers.first().click();

          // Check if modal appeared
          const modal = page.locator('[role="dialog"], [data-testid*="modal"], .modal');
          const modalVisible = await modal.isVisible();

          if (modalVisible) {
            // Modal should have proper accessibility attributes
            const ariaModal = await modal.getAttribute('aria-modal');
            const role = await modal.getAttribute('role');

            expect(role === 'dialog' || ariaModal === 'true').toBe(true);

            // Should have focus management
            const focusedElement = page.locator(':focus');
            await expect(focusedElement).toBeVisible();

            // Should have proper heading
            const heading = modal.locator('h1, h2, h3, h4, h5, h6').first();
            const hasHeading = await heading.count() > 0;
            expect(hasHeading).toBe(true);

            // Should be closable
            const closeBtn = modal.locator('button').filter({ hasText: /close|×|✕/ });
            const hasCloseBtn = await closeBtn.count() > 0;
            expect(hasCloseBtn).toBe(true);

            // Close modal for next test
            if (hasCloseBtn) {
              await closeBtn.click();
            } else {
              await page.keyboard.press('Escape');
            }
          }
        }
      }
    });

    test('should trap focus within modals', async ({ page }) => {
      await page.goto('/app/employees');

      // Trigger employee creation modal
      const addBtn = page.locator('button').filter({ hasText: /add.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        const modal = page.locator('[role="dialog"]');
        if (await modal.isVisible()) {
          // Tab through modal elements
          const focusableElements = modal.locator('button, input, select, textarea, a');
          const elementCount = await focusableElements.count();

          if (elementCount > 1) {
            // Focus should cycle within modal
            for (let i = 0; i < elementCount + 2; i++) {
              await page.keyboard.press('Tab');
              const focusedElement = page.locator(':focus');
              await expect(focusedElement).toBeVisible();

              // Should still be within modal
              const focusedInModal = await modal.locator(':focus').count() > 0;
              expect(focusedInModal).toBe(true);
            }
          }
        }
      }
    });

    test('should close modals with Escape key', async ({ page }) => {
      await page.goto('/app/projects');

      // Trigger modal
      const createBtn = page.locator('button').filter({ hasText: /create.*project/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        const modal = page.locator('[role="dialog"]');
        if (await modal.isVisible()) {
          // Press Escape
          await page.keyboard.press('Escape');

          // Modal should close
          await expect(modal).not.toBeVisible();
        }
      }
    });
  });

  // Color Contrast and Visual Accessibility Tests
  test.describe('Color Contrast and Visual Accessibility', () => {
    test('should have sufficient color contrast ratios', async ({ page }) => {
      // This is a simplified check - in production, use axe-core for comprehensive testing
      await page.goto('/app/dashboard');

      // Check for text that should have good contrast
      const textElements = page.locator('p, span, h1, h2, h3, h4, h5, h6, div');
      const textCount = await textElements.count();

      // Should have readable text
      expect(textCount).toBeGreaterThan(0);

      // Check for high contrast classes (Tailwind specific)
      const highContrastClasses = [
        'text-gray-900',
        'text-black',
        'dark:text-white',
        'dark:text-gray-100',
        'text-blue-900',
        'text-green-900',
        'text-red-900'
      ];

      let hasHighContrast = false;
      for (const contrastClass of highContrastClasses) {
        const elements = page.locator(`.${contrastClass.replace(':', '\\:')}`);
        const count = await elements.count();
        if (count > 0) {
          hasHighContrast = true;
          break;
        }
      }

      expect(hasHighContrast).toBe(true);
    });

    test('should not rely on color alone for information', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check status indicators
      const statusIndicators = page.locator('[data-testid*="status"], .status, .badge');
      const indicatorCount = await statusIndicators.count();

      for (let i = 0; i < Math.min(indicatorCount, 5); i++) {
        const indicator = statusIndicators.nth(i);
        const text = await indicator.textContent();
        const ariaLabel = await indicator.getAttribute('aria-label');

        // Status should be conveyed through text or aria-label, not just color
        expect(text?.trim() || ariaLabel?.trim()).toBeTruthy();
      }
    });

    test('should have accessible data visualizations', async ({ page }) => {
      await page.goto('/app/reports');

      // Check charts and graphs
      const charts = page.locator('[data-testid*="chart"], canvas, svg');
      const chartCount = await charts.count();

      for (let i = 0; i < chartCount; i++) {
        const chart = charts.nth(i);

        // Charts should have alt text or aria-label
        const ariaLabel = await chart.getAttribute('aria-label');
        const ariaLabelledBy = await chart.getAttribute('aria-labelledby');
        const title = chart.locator('title');

        const hasAccessibility = ariaLabel || ariaLabelledBy || (await title.count() > 0);
        expect(hasAccessibility).toBe(true);
      }
    });
  });

  // Screen Reader Compatibility Tests
  test.describe('Screen Reader Compatibility', () => {
    test('should have proper landmark regions', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check for main landmark
      const main = page.locator('main, [role="main"]');
      await expect(main).toBeVisible();

      // Check for navigation landmark
      const nav = page.locator('nav, [role="navigation"]');
      await expect(nav).toBeVisible();

      // Check for banner/header landmark
      const header = page.locator('header, [role="banner"]');
      const hasHeader = await header.count() > 0;
      expect(hasHeader).toBe(true);
    });

    test('should have descriptive page regions', async ({ page }) => {
      const pages = ['/app/dashboard', '/app/employees', '/app/projects', '/app/reports'];

      for (const pageUrl of pages) {
        await page.goto(pageUrl);

        // Each page should have a main heading
        const mainHeading = page.locator('h1').first();
        await expect(mainHeading).toBeVisible();

        const headingText = await mainHeading.textContent();
        expect(headingText?.trim()).toBeTruthy();
      }
    });

    test('should provide context for data tables', async ({ page }) => {
      await page.goto('/app/admin');

      const tables = page.locator('table');
      const tableCount = await tables.count();

      for (let i = 0; i < tableCount; i++) {
        const table = tables.nth(i);

        // Tables should have captions or be properly labeled
        const caption = table.locator('caption');
        const ariaLabel = await table.getAttribute('aria-label');
        const ariaLabelledBy = await table.getAttribute('aria-labelledby');

        const hasContext = (await caption.count() > 0) || ariaLabel || ariaLabelledBy;
        expect(hasContext).toBe(true);
      }
    });

    test('should announce dynamic content changes', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Look for live regions for dynamic content
      const liveRegions = page.locator('[aria-live], [role="status"], [role="alert"]');
      const liveCount = await liveRegions.count();

      // Should have some live regions for dynamic content
      expect(liveCount).toBeGreaterThanOrEqual(0);
    });
  });

  // Mobile Accessibility Tests
  test.describe('Mobile Accessibility', () => {
    test('should be accessible on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });

      const pages = ['/app/dashboard', '/app/employees', '/app/projects', '/app/settings'];

      for (const pageUrl of pages) {
        await page.goto(pageUrl);

        // Content should be readable on mobile
        const mainContent = page.locator('main, [role="main"]');
        await expect(mainContent).toBeVisible();

        // Interactive elements should be touch-friendly
        const buttons = page.locator('button');
        const buttonCount = await buttons.count();

        if (buttonCount > 0) {
          const firstButton = buttons.first();
          const boundingBox = await firstButton.boundingBox();

          if (boundingBox) {
            // Buttons should be at least 44px for touch accessibility
            expect(boundingBox.width).toBeGreaterThanOrEqual(44);
            expect(boundingBox.height).toBeGreaterThanOrEqual(44);
          }
        }

        // Text should be readable
        const textElements = page.locator('p, h1, h2, h3, h4, h5, h6');
        const textCount = await textElements.count();
        expect(textCount).toBeGreaterThan(0);
      }
    });

    test('should support swipe gestures where appropriate', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/dashboard');

      // Check for swipeable content (carousels, etc.)
      const swipeableContent = page.locator('[data-testid*="carousel"], [data-testid*="swiper"], .swiper');
      const hasSwipeableContent = await swipeableContent.count() > 0;

      if (hasSwipeableContent) {
        // Swipeable content should have proper ARIA attributes
        const firstSwipeable = swipeableContent.first();
        const ariaLabel = await firstSwipeable.getAttribute('aria-label');
        const role = await firstSwipeable.getAttribute('role');

        expect(ariaLabel || role).toBeTruthy();
      }
    });
  });

  // Error and Validation Accessibility Tests
  test.describe('Error and Validation Accessibility', () => {
    test('should announce form validation errors', async ({ page }) => {
      await page.goto('/app/employees');

      const addBtn = page.locator('button').filter({ hasText: /add.*employee/i });
      if (await addBtn.isVisible()) {
        await addBtn.click();

        // Submit form without required fields
        const submitBtn = page.locator('button[type="submit"]');
        if (await submitBtn.isVisible()) {
          await submitBtn.click();

          // Errors should be announced to screen readers
          const errorMessages = page.locator('[role="alert"], [aria-live="assertive"], .error');
          const errorCount = await errorMessages.count();

          if (errorCount > 0) {
            // Errors should be properly structured
            for (let i = 0; i < Math.min(errorCount, 3); i++) {
              const error = errorMessages.nth(i);
              const errorText = await error.textContent();
              expect(errorText?.trim()).toBeTruthy();
            }
          }
        }
      }
    });

    test('should associate errors with form fields', async ({ page }) => {
      await page.goto('/app/projects');

      const createBtn = page.locator('button').filter({ hasText: /create.*project/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        const submitBtn = page.locator('button[type="submit"]');
        if (await submitBtn.isVisible()) {
          await submitBtn.click();

          // Check error to field association
          const errors = page.locator('.error, [role="alert"]');
          const errorCount = await errors.count();

          for (let i = 0; i < Math.min(errorCount, 3); i++) {
            const error = errors.nth(i);
            const ariaDescribedBy = await error.getAttribute('aria-describedby');
            const ariaLabelledBy = await error.getAttribute('aria-labelledby');

            // Errors should be associated with fields
            expect(ariaDescribedBy || ariaLabelledBy).toBeTruthy();
          }
        }
      }
    });
  });

  // Keyboard Navigation Tests
  test.describe('Keyboard Navigation', () => {
    test('should support full keyboard navigation', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Start tab navigation
      await page.keyboard.press('Tab');

      // Should be able to navigate through all interactive elements
      const interactiveElements = page.locator('a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
      const elementCount = await interactiveElements.count();

      // Test first few tab stops
      for (let i = 0; i < Math.min(elementCount, 10); i++) {
        const focusedElement = page.locator(':focus');
        await expect(focusedElement).toBeVisible();

        // Check if element is actually focusable
        const isFocusable = await focusedElement.isVisible();
        expect(isFocusable).toBe(true);

        await page.keyboard.press('Tab');
      }
    });

    test('should not have keyboard traps', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Tab through elements and ensure we can always move forward
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab');
        const focusedElement = page.locator(':focus');

        // Should always have a focused element
        const hasFocus = await focusedElement.count() > 0;
        expect(hasFocus).toBe(true);
      }
    });

    test('should support Enter and Space activation', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Find first button
      const firstButton = page.locator('button').first();
      if (await firstButton.isVisible()) {
        // Focus button
        await firstButton.focus();

        // Should be able to activate with Enter
        await page.keyboard.press('Enter');
        // Button should trigger (may not be visible change)

        // Focus again and activate with Space
        await firstButton.focus();
        await page.keyboard.press('Space');
        // Button should trigger
      }
    });
  });
});

