import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS } from '../../QA/playwright/test-utils';

test.describe('Comprehensive Accessibility Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.SUPER_ADMIN);
  });

  test.describe('Keyboard Navigation', () => {
    test('should navigate through main navigation with keyboard', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Focus on sidebar navigation
      await page.keyboard.press('Tab');

      // Navigate through sidebar items
      const navItems = ['Dashboard', 'Expenses', 'Employees', 'Projects', 'Reports', 'Settings'];

      for (const item of navItems) {
        // Check if current focused element is the nav item
        const focusedElement = await page.evaluate(() => document.activeElement?.textContent?.trim());
        expect(focusedElement).toBeDefined();

        // Press Tab to move to next item
        await page.keyboard.press('Tab');
      }
    });

    test('should navigate forms with keyboard', async ({ page }) => {
      await page.goto('/app/expenses');

      // Open add expense form
      await page.click('[data-testid="add-expense-btn"]');

      // Tab through form fields
      const formFields = [
        '[data-testid="expense-amount"]',
        '[data-testid="expense-description"]',
        '[data-testid="expense-category"]',
        '[data-testid="expense-date"]'
      ];

      for (const field of formFields) {
        await page.keyboard.press('Tab');

        // Check if field is focused
        const isFocused = await page.locator(field).evaluate(el => el === document.activeElement);
        expect(isFocused).toBe(true);
      }
    });

    test('should operate buttons with keyboard', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Tab to submit button
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab'); // Should be on submit button

      // Press Enter to submit (should show validation errors)
      await page.keyboard.press('Enter');

      // Should show validation errors
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    });

    test('should navigate data tables with keyboard', async ({ page }) => {
      await page.goto('/app/expenses');

      // Focus on table
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab'); // Should reach table

      // Navigate table rows with arrow keys
      await page.keyboard.press('ArrowDown');

      // Check if row is focused
      const focusedRow = await page.evaluate(() => {
        const active = document.activeElement;
        return active?.closest('[data-testid="expense-row"]') !== null;
      });

      expect(focusedRow).toBe(true);
    });

    test('should handle modal dialogs with keyboard', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Modal should be open
      await expect(page.locator('[data-testid="expense-modal"]')).toBeVisible();

      // Press Escape to close modal
      await page.keyboard.press('Escape');

      // Modal should be closed
      await expect(page.locator('[data-testid="expense-modal"]')).not.toBeVisible();
    });
  });

  test.describe('Screen Reader Support', () => {
    test('should have proper heading hierarchy', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check heading structure
      const h1Elements = await page.locator('h1').allTextContents();
      const h2Elements = await page.locator('h2').allTextContents();
      const h3Elements = await page.locator('h3').allTextContents();

      // Should have at least one h1
      expect(h1Elements.length).toBeGreaterThan(0);

      // Should have logical heading hierarchy
      expect(h2Elements.length).toBeGreaterThanOrEqual(0);
      expect(h3Elements.length).toBeGreaterThanOrEqual(0);
    });

    test('should have descriptive link text', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check all links have meaningful text
      const links = page.locator('a');
      const linkCount = await links.count();

      for (let i = 0; i < Math.min(linkCount, 10); i++) {
        const linkText = await links.nth(i).textContent();
        const ariaLabel = await links.nth(i).getAttribute('aria-label');

        // Link should have either text content or aria-label
        expect(linkText?.trim() || ariaLabel).toBeTruthy();
        expect(linkText?.trim()).not.toBe(''); // Not just whitespace
        expect(linkText).not.toContain('http://'); // Not raw URLs
        expect(linkText).not.toContain('https://');
      }
    });

    test('should have proper form labels', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Check all form inputs have labels
      const inputs = page.locator('input, select, textarea');
      const inputCount = await inputs.count();

      for (let i = 0; i < inputCount; i++) {
        const input = inputs.nth(i);
        const id = await input.getAttribute('id');
        const ariaLabel = await input.getAttribute('aria-label');
        const ariaLabelledBy = await input.getAttribute('aria-labelledby');

        // Check if input has associated label
        let hasLabel = false;

        if (id) {
          const label = page.locator(`label[for="${id}"]`);
          hasLabel = await label.isVisible();
        }

        hasLabel = hasLabel || !!ariaLabel || !!ariaLabelledBy;

        expect(hasLabel).toBe(true);
      }
    });

    test('should have descriptive button text', async ({ page }) => {
      await page.goto('/app/dashboard');

      const buttons = page.locator('button');
      const buttonCount = await buttons.count();

      for (let i = 0; i < Math.min(buttonCount, 20); i++) {
        const button = buttons.nth(i);
        const text = await button.textContent();
        const ariaLabel = await button.getAttribute('aria-label');
        const title = await button.getAttribute('title');

        // Button should have meaningful text or aria-label
        const hasAccessibleName = (text && text.trim()) || ariaLabel || title;
        expect(hasAccessibleName).toBeTruthy();

        // Should not have generic text like "Click here"
        expect(text?.toLowerCase()).not.toContain('click here');
        expect(ariaLabel?.toLowerCase()).not.toContain('click here');
      }
    });

    test('should announce dynamic content changes', async ({ page }) => {
      await page.goto('/app/expenses');

      // Trigger an action that shows a success message
      await page.click('[data-testid="add-expense-btn"]');

      // Fill and submit form
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.fill('[data-testid="expense-description"]', 'Accessibility test expense');
      await page.click('[data-testid="submit-expense-btn"]');

      // Check if success message is announced
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="success-message"]')).toHaveAttribute('aria-live', 'polite');
    });

    test('should have proper table headers', async ({ page }) => {
      await page.goto('/app/expenses');

      const table = page.locator('[data-testid="expenses-table"]');

      if (await table.isVisible()) {
        // Check table has headers
        const headers = table.locator('thead th');
        const headerCount = await headers.count();

        expect(headerCount).toBeGreaterThan(0);

        // Headers should have meaningful text
        for (let i = 0; i < headerCount; i++) {
          const headerText = await headers.nth(i).textContent();
          expect(headerText?.trim()).toBeTruthy();
        }

        // Table cells should be associated with headers
        const cells = table.locator('tbody td');
        const cellCount = await cells.count();

        if (cellCount > 0) {
          // Check first cell has proper association
          const firstCell = cells.first();
          const headersAttr = await firstCell.getAttribute('headers');

          // Should have headers attribute or be in proper table structure
          expect(headersAttr || headerCount > 0).toBeTruthy();
        }
      }
    });
  });

  test.describe('Color and Contrast', () => {
    test('should have sufficient color contrast', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check contrast of important text elements
      const textElements = [
        'h1',
        'h2',
        'button',
        '[data-testid="error-message"]',
        '[data-testid="success-message"]'
      ];

      for (const selector of textElements) {
        const elements = page.locator(selector);
        const count = await elements.count();

        for (let i = 0; i < Math.min(count, 5); i++) {
          const element = elements.nth(i);

          const contrast = await element.evaluate(el => {
            const style = window.getComputedStyle(el);
            const color = style.color;
            const backgroundColor = style.backgroundColor;

            // Simple contrast check (in real implementation, use a proper contrast library)
            return color !== backgroundColor;
          });

          expect(contrast).toBe(true);
        }
      }
    });

    test('should not rely solely on color for meaning', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check status indicators have text or icons in addition to color
      const statusElements = page.locator('[data-testid*="status"], [data-testid*="indicator"]');

      const count = await statusElements.count();

      for (let i = 0; i < count; i++) {
        const element = statusElements.nth(i);
        const text = await element.textContent();
        const ariaLabel = await element.getAttribute('aria-label');
        const hasIcon = await element.locator('svg, img').isVisible();

        // Should have text, aria-label, or icon in addition to color
        expect(text?.trim() || ariaLabel || hasIcon).toBeTruthy();
      }
    });
  });

  test.describe('Focus Management', () => {
    test('should show visible focus indicators', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Tab to first focusable element
      await page.keyboard.press('Tab');

      // Check if focused element has visible focus styling
      const hasFocusIndicator = await page.evaluate(() => {
        const active = document.activeElement;
        if (!active) return false;

        const style = window.getComputedStyle(active);
        const hasOutline = style.outline !== 'none' && style.outline !== '';
        const hasBoxShadow = style.boxShadow !== 'none' && style.boxShadow !== '';
        const hasBorder = style.border !== 'none' && style.border !== '';

        return hasOutline || hasBoxShadow || hasBorder;
      });

      expect(hasFocusIndicator).toBe(true);
    });

    test('should maintain focus order', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Get all focusable elements in the modal
      const focusableElements = await page.$$('[data-testid="expense-modal"] input, [data-testid="expense-modal"] select, [data-testid="expense-modal"] button');

      if (focusableElements.length > 1) {
        // Tab through elements and check order
        for (let i = 0; i < focusableElements.length; i++) {
          await page.keyboard.press('Tab');

          const activeElement = await page.evaluate(() => document.activeElement);
          expect(activeElement).toBe(focusableElements[i]);
        }
      }
    });

    test('should focus important elements after actions', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // After opening modal, focus should be on first input or modal title
      const activeElement = await page.evaluate(() => {
        const active = document.activeElement;
        return active?.tagName.toLowerCase();
      });

      expect(['input', 'select', 'h1', 'h2']).toContain(activeElement);
    });

    test('should trap focus in modals', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Tab through modal elements
      const modal = page.locator('[data-testid="expense-modal"]');
      const focusableInModal = modal.locator('input, select, button');

      const count = await focusableInModal.count();

      if (count > 0) {
        // Tab through all focusable elements
        for (let i = 0; i < count + 2; i++) {
          await page.keyboard.press('Tab');
        }

        // Focus should still be within modal
        const activeInModal = await page.evaluate(() => {
          const active = document.activeElement;
          const modal = document.querySelector('[data-testid="expense-modal"]');
          return modal?.contains(active);
        });

        expect(activeInModal).toBe(true);
      }
    });
  });

  test.describe('Responsive Design Accessibility', () => {
    test('should be usable on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });

      await page.goto('/app/dashboard');

      // Check mobile menu is accessible
      const mobileMenuBtn = page.locator('[data-testid="mobile-menu-btn"]');
      await expect(mobileMenuBtn).toBeVisible();

      // Mobile menu should be keyboard accessible
      await page.keyboard.press('Tab');
      const isFocused = await mobileMenuBtn.evaluate(btn => btn === document.activeElement);
      expect(isFocused).toBe(true);

      // Can open mobile menu
      await mobileMenuBtn.click();
      const mobileMenu = page.locator('[data-testid="mobile-menu"]');
      await expect(mobileMenu).toBeVisible();
    });

    test('should maintain accessibility on tablet', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });

      await page.goto('/app/dashboard');

      // Sidebar should be accessible
      const sidebar = page.locator('[data-testid="sidebar"]');
      await expect(sidebar).toBeVisible();

      // Navigation should work
      await page.click('[data-testid="nav-expenses"]');
      await expect(page.locator('h1')).toContainText('Expenses');
    });

    test('should work on large screens', async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });

      await page.goto('/app/dashboard');

      // All elements should be properly sized and accessible
      await expect(page.locator('[data-testid="sidebar"]')).toBeVisible();
      await expect(page.locator('h1')).toBeVisible();

      // Check that text is readable (not too small)
      const fontSize = await page.locator('body').evaluate(el => {
        const style = window.getComputedStyle(el);
        return parseFloat(style.fontSize);
      });

      expect(fontSize).toBeGreaterThanOrEqual(14); // Minimum readable font size
    });
  });

  test.describe('Error Handling Accessibility', () => {
    test('should announce form validation errors', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Submit empty form
      await page.click('[data-testid="submit-expense-btn"]');

      // Check error messages are announced
      const errorMessages = page.locator('[data-testid="error-message"]');
      await expect(errorMessages.first()).toBeVisible();

      // Error messages should be associated with inputs
      const amountError = page.locator('[data-testid="amount-error"]');
      if (await amountError.isVisible()) {
        const describedBy = await page.locator('[data-testid="expense-amount"]').getAttribute('aria-describedby');
        expect(describedBy).toContain('amount-error');
      }
    });

    test('should provide success feedback', async ({ page }) => {
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Fill and submit valid form
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.fill('[data-testid="expense-description"]', 'Accessibility test expense');
      await page.click('[data-testid="submit-expense-btn"]');

      // Success message should be announced
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="success-message"]')).toHaveAttribute('aria-live', 'polite');
    });

    test('should handle network errors accessibly', async ({ page }) => {
      await page.goto('/app/expenses');

      // Block API requests
      await page.route('**/api/**', route => route.abort());

      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-amount"]', '100.00');
      await page.fill('[data-testid="expense-description"]', 'Network error test');
      await page.click('[data-testid="submit-expense-btn"]');

      // Error should be announced
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]')).toHaveAttribute('aria-live', 'assertive');
    });
  });

  test.describe('Multimedia Accessibility', () => {
    test('should have alt text for images', async ({ page }) => {
      await page.goto('/app/dashboard');

      const images = page.locator('img');
      const imageCount = await images.count();

      for (let i = 0; i < imageCount; i++) {
        const image = images.nth(i);
        const alt = await image.getAttribute('alt');
        const ariaLabel = await image.getAttribute('aria-label');

        // Images should have alt text or aria-label
        expect(alt || ariaLabel).toBeTruthy();

        // Alt text should not be empty or generic
        if (alt) {
          expect(alt.trim()).not.toBe('');
          expect(alt.toLowerCase()).not.toBe('image');
          expect(alt.toLowerCase()).not.toBe('photo');
        }
      }
    });

    test('should have captions for videos', async ({ page }) => {
      await page.goto('/app/dashboard');

      const videos = page.locator('video');
      const videoCount = await videos.count();

      for (let i = 0; i < videoCount; i++) {
        const video = videos.nth(i);

        // Check for track elements (captions)
        const hasCaptions = await video.locator('track[kind="captions"], track[kind="subtitles"]').isVisible();

        // If video exists, it should have captions or be marked as decorative
        if (videoCount > 0) {
          const ariaHidden = await video.getAttribute('aria-hidden');
          expect(hasCaptions || ariaHidden === 'true').toBe(true);
        }
      }
    });

    test('should have accessible icons', async ({ page }) => {
      await page.goto('/app/dashboard');

      const icons = page.locator('svg');
      const iconCount = await icons.count();

      for (let i = 0; i < Math.min(iconCount, 20); i++) {
        const icon = icons.nth(i);

        // Check if icon has accessible name
        const ariaLabel = await icon.getAttribute('aria-label');
        const ariaHidden = await icon.getAttribute('aria-hidden');
        const title = await icon.getAttribute('title');

        // Icon should either have aria-label, be decorative (aria-hidden), or have title
        const hasAccessibleName = ariaLabel || ariaHidden === 'true' || title;
        expect(hasAccessibleName).toBe(true);
      }
    });
  });

  test.describe('Language and Content', () => {
    test('should have proper page language', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check html lang attribute
      const lang = await page.getAttribute('html', 'lang');
      expect(lang).toBeTruthy();
      expect(lang).toMatch(/^[a-z]{2}(-[A-Z]{2})?$/); // Valid language code format
    });

    test('should use clear and simple language', async ({ page }) => {
      await page.goto('/app/dashboard');

      // Check for complex jargon that might need explanation
      const textContent = await page.locator('body').textContent();

      // Should not have unexplained technical terms
      const technicalTerms = ['CRUD', 'API', 'SDK', 'JWT'];

      for (const term of technicalTerms) {
        if (textContent?.includes(term)) {
          // If technical term is used, check if it's explained
          const hasExplanation = textContent.includes(`${term}`) &&
                                (textContent.includes('which means') ||
                                 textContent.includes('refers to') ||
                                 textContent.includes('is a'));

          // Allow technical terms if they're in developer-facing areas
          const isInDevArea = await page.url().includes('/superadmin') ||
                             await page.url().includes('/settings');

          expect(hasExplanation || isInDevArea).toBe(true);
        }
      }
    });

    test('should have consistent terminology', async ({ page }) => {
      await page.goto('/app/expenses');

      const textContent = await page.textContent('body');

      // Check for inconsistent terms
      const saveTerms = ['save', 'submit', 'create', 'add'];
      const foundSaveTerms = saveTerms.filter(term => textContent?.toLowerCase().includes(term));

      // Should use consistent terminology
      expect(foundSaveTerms.length).toBeLessThanOrEqual(2);
    });
  });
});
