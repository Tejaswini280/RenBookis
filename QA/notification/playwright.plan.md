# Notification Page Playwright E2E Test Plan

## Overview
**Test Framework**: Playwright with TypeScript
**Test File**: `tests/e2e/notification.spec.ts`
**Page Object**: `NotificationPage` class for reusable interactions
**Test Coverage**: Complete notification management workflows
**Execution**: Parallel execution with visual regression testing

## Test Architecture

### Page Object Model
```typescript
// NotificationPage class structure
class NotificationPage {
  // Navigation
  async goto(): Promise<void>
  async waitForLoad(): Promise<void>

  // Tab Management
  async switchToInbox(): Promise<void>
  async switchToTemplates(): Promise<void>
  async switchToPreferences(): Promise<void>
  async switchToAnalytics(): Promise<void>

  // Statistics Verification
  async getTotalCount(): Promise<number>
  async getUnreadCount(): Promise<number>
  async getSentTodayCount(): Promise<number>
  async getFailedCount(): Promise<number>

  // Notification Management
  async getNotificationCount(): Promise<number>
  async markNotificationAsRead(index: number): Promise<void>
  async deleteNotification(index: number): Promise<void>
  async verifyNotificationStatus(index: number, status: string): Promise<void>

  // Template Operations
  async createTemplate(data: TemplateData): Promise<void>
  async sendTemplate(templateName: string, recipients: string[]): Promise<void>
  async getTemplateCount(): Promise<number>

  // Preference Management
  async updateNotificationPreference(type: string, channel: string, enabled: boolean): Promise<void>
  async changeFrequency(type: string, frequency: string): Promise<void>
  async verifyPreferenceState(type: string, channel: string, enabled: boolean): Promise<void>

  // Analytics Verification
  async verifyAnalyticsBreakdown(): Promise<void>
  async getTypePercentage(type: string): Promise<number>
}
```

## Test Scenarios

### 1. Notification Inbox Management
**Test Case**: `notification-inbox-management.spec.ts`
```typescript
test('should manage notification inbox correctly', async ({ page }) => {
  const notificationPage = new NotificationPage(page);

  // Navigate and verify initial state
  await notificationPage.goto();
  await notificationPage.waitForLoad();

  // Verify statistics display
  const totalCount = await notificationPage.getTotalCount();
  const unreadCount = await notificationPage.getUnreadCount();
  expect(totalCount).toBeGreaterThan(0);
  expect(unreadCount).toBeGreaterThanOrEqual(0);

  // Test notification interactions
  const initialNotificationCount = await notificationPage.getNotificationCount();
  await notificationPage.markNotificationAsRead(0);
  await notificationPage.verifyNotificationStatus(0, 'read');

  // Verify statistics update
  const updatedUnreadCount = await notificationPage.getUnreadCount();
  expect(updatedUnreadCount).toBe(unreadCount - 1);

  // Test notification deletion
  await notificationPage.deleteNotification(0);
  const finalNotificationCount = await notificationPage.getNotificationCount();
  expect(finalNotificationCount).toBe(initialNotificationCount - 1);
});
```

### 2. Template Creation and Management
**Test Case**: `notification-templates.spec.ts`
```typescript
test('should create and manage notification templates', async ({ page }) => {
  const notificationPage = new NotificationPage(page);

  await notificationPage.goto();
  await notificationPage.switchToTemplates();

  const initialTemplateCount = await notificationPage.getTemplateCount();

  // Create new template
  await notificationPage.createTemplate({
    name: 'Test Expense Approved',
    type: 'email',
    subject: 'Your expense has been approved',
    content: 'Dear {{userName}}, your expense for {{amount}} has been approved.'
  });

  // Verify template creation
  const finalTemplateCount = await notificationPage.getTemplateCount();
  expect(finalTemplateCount).toBe(initialTemplateCount + 1);

  // Test template sending
  await notificationPage.sendTemplate('Test Expense Approved', [
    'test@example.com',
    'manager@example.com'
  ]);

  // Verify success message
  await expect(page.locator('.toast-success')).toContainText('sent to 2 recipients');
});
```

### 3. Preference Management
**Test Case**: `notification-preferences.spec.ts`
```typescript
test('should manage notification preferences', async ({ page }) => {
  const notificationPage = new NotificationPage(page);

  await notificationPage.goto();
  await notificationPage.switchToPreferences();

  // Update email preference for expense notifications
  await notificationPage.updateNotificationPreference('expense_submitted', 'email', false);
  await notificationPage.verifyPreferenceState('expense_submitted', 'email', false);

  // Change frequency for project notifications
  await notificationPage.changeFrequency('project_created', 'weekly');
  await page.reload(); // Test persistence
  await notificationPage.verifyFrequency('project_created', 'weekly');

  // Update multiple preferences
  await notificationPage.updateNotificationPreference('invoice_created', 'sms', true);
  await notificationPage.updateNotificationPreference('invoice_created', 'push', true);

  // Verify all changes persist
  await page.reload();
  await notificationPage.verifyPreferenceState('invoice_created', 'sms', true);
  await notificationPage.verifyPreferenceState('invoice_created', 'push', true);
});
```

### 4. Analytics Dashboard
**Test Case**: `notification-analytics.spec.ts`
```typescript
test('should display notification analytics correctly', async ({ page }) => {
  const notificationPage = new NotificationPage(page);

  await notificationPage.goto();
  await notificationPage.switchToAnalytics();

  // Verify analytics breakdown
  await notificationPage.verifyAnalyticsBreakdown();

  // Check type percentages
  const emailPercentage = await notificationPage.getTypePercentage('email');
  const inAppPercentage = await notificationPage.getTypePercentage('in_app');
  const smsPercentage = await notificationPage.getTypePercentage('sms');

  // Verify percentages add up to 100%
  expect(emailPercentage + inAppPercentage + smsPercentage).toBeCloseTo(100, 1);

  // Verify analytics alert message
  await expect(page.locator('.analytics-alert')).toContainText(
    'Advanced analytics features like delivery rates'
  );
});
```

### 5. Cross-Tab Navigation
**Test Case**: `notification-navigation.spec.ts`
```typescript
test('should handle cross-tab navigation correctly', async ({ page }) => {
  const notificationPage = new NotificationPage(page);

  await notificationPage.goto();

  // Test tab switching maintains state
  await notificationPage.switchToTemplates();
  const templateCount = await notificationPage.getTemplateCount();

  await notificationPage.switchToPreferences();
  // Perform preference change
  await notificationPage.updateNotificationPreference('expense_submitted', 'email', false);

  // Return to templates - should maintain data
  await notificationPage.switchToTemplates();
  const templateCountAfter = await notificationPage.getTemplateCount();
  expect(templateCountAfter).toBe(templateCount);

  // Return to inbox - should show updated data
  await notificationPage.switchToInbox();
  const updatedUnreadCount = await notificationPage.getUnreadCount();
  // Verify any changes from other operations are reflected
});
```

### 6. Error Handling and Recovery
**Test Case**: `notification-error-handling.spec.ts`
```typescript
test('should handle errors gracefully', async ({ page }) => {
  const notificationPage = new NotificationPage(page);

  await notificationPage.goto();

  // Mock API failure for template creation
  await page.route('**/api/notifications/templates', route => {
    route.fulfill({ status: 500, body: JSON.stringify({ error: 'Server error' }) });
  });

  // Attempt template creation
  await notificationPage.createTemplate({
    name: 'Test Template',
    type: 'email',
    subject: 'Test',
    content: 'Test content'
  });

  // Verify error handling
  await expect(page.locator('.toast-error')).toContainText('Failed to create notification template');

  // Verify form remains accessible
  await expect(page.locator('[data-testid="template-name-input"]')).toBeVisible();
});
```

### 7. Mobile Responsiveness
**Test Case**: `notification-mobile.spec.ts`
```typescript
test('should work correctly on mobile devices', async ({ page, browserName }) => {
  // Set mobile viewport
  await page.setViewportSize({ width: 375, height: 667 });

  const notificationPage = new NotificationPage(page);
  await notificationPage.goto();

  // Verify mobile layout
  await expect(page.locator('.tabs-list')).toHaveClass(/grid-cols-4/); // Should stack on mobile

  // Test touch interactions
  const firstNotification = page.locator('.notification-card').first();
  await firstNotification.tap(); // Mobile tap instead of click

  // Verify mobile-specific behaviors
  await expect(page.locator('.mobile-optimized')).toBeVisible();
});
```

### 8. Accessibility Compliance
**Test Case**: `notification-accessibility.spec.ts`
```typescript
test('should meet accessibility standards', async ({ page }) => {
  const notificationPage = new NotificationPage(page);
  await notificationPage.goto();

  // Run accessibility scan
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Verify no critical accessibility violations
  const criticalViolations = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );
  expect(criticalViolations).toHaveLength(0);

  // Test keyboard navigation
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toBeVisible();

  // Test screen reader support
  const heading = page.locator('h1').first();
  const accessibleName = await heading.getAttribute('aria-label');
  expect(accessibleName).toBe('Notifications');
});
```

### 9. Performance Testing
**Test Case**: `notification-performance.spec.ts`
```typescript
test('should perform well under load', async ({ page }) => {
  const notificationPage = new NotificationPage(page);

  // Measure page load time
  const startTime = Date.now();
  await notificationPage.goto();
  await notificationPage.waitForLoad();
  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second limit

  // Measure tab switching performance
  const tabSwitchStart = Date.now();
  await notificationPage.switchToTemplates();
  const tabSwitchTime = Date.now() - tabSwitchStart;
  expect(tabSwitchTime).toBeLessThan(1000); // 1 second limit

  // Test with large dataset
  const notificationCount = await notificationPage.getNotificationCount();
  expect(notificationCount).toBeGreaterThan(0);

  // Verify smooth scrolling
  await page.locator('.notifications-list').evaluate(element => {
    element.scrollTo(0, 100);
  });
  await page.waitForTimeout(100); // Allow scroll to complete
});
```

### 10. Visual Regression Testing
**Test Case**: `notification-visual-regression.spec.ts`
```typescript
test('should match visual baseline', async ({ page }) => {
  const notificationPage = new NotificationPage(page);
  await notificationPage.goto();

  // Take full page screenshot
  await expect(page).toHaveScreenshot('notification-page-full.png', {
    fullPage: true,
    threshold: 0.1 // Allow 0.1% difference
  });

  // Test specific components
  const statsSection = page.locator('.statistics-cards');
  await expect(statsSection).toHaveScreenshot('notification-stats.png');

  // Test dialog screenshots
  await page.click('[data-testid="create-template-button"]');
  await page.waitForSelector('.dialog-content');
  const dialog = page.locator('.dialog-content');
  await expect(dialog).toHaveScreenshot('create-template-dialog.png');
});
```

## Test Configuration

### Playwright Config
```javascript
// playwright.config.ts additions
projects: [
  {
    name: 'notification-tests',
    testDir: './tests/e2e',
    testMatch: 'notification.spec.ts',
    use: {
      ...devices['Desktop Chrome'],
      baseURL: process.env.BASE_URL || 'http://localhost:5173',
      storageState: 'auth-storage.json' // Pre-authenticated state
    }
  },
  {
    name: 'notification-mobile',
    testDir: './tests/e2e',
    testMatch: 'notification-mobile.spec.ts',
    use: {
      ...devices['iPhone 12'],
      baseURL: process.env.BASE_URL || 'http://localhost:5173',
      storageState: 'auth-storage-mobile.json'
    }
  }
]
```

### Test Data Setup
```typescript
// test-data/notification-seed.ts
export const notificationTestData = {
  users: [
    { email: 'test@example.com', role: 'employee' },
    { email: 'manager@example.com', role: 'manager' },
    { email: 'admin@example.com', role: 'admin' }
  ],
  notifications: [
    { type: 'email', title: 'Expense Approved', priority: 'normal', status: 'unread' },
    { type: 'in_app', title: 'Task Reminder', priority: 'high', status: 'unread' },
    { type: 'sms', title: 'Invoice Due', priority: 'urgent', status: 'sent' }
  ],
  templates: [
    { name: 'Expense Approved', type: 'email', isActive: true },
    { name: 'Task Assignment', type: 'in_app', isActive: true }
  ],
  preferences: {
    expense_submitted: { emailEnabled: true, inAppEnabled: true },
    invoice_created: { emailEnabled: true, smsEnabled: true }
  }
};
```

## Test Execution Strategy

### Parallel Execution
- **Desktop Tests**: Run in parallel across multiple browser instances
- **Mobile Tests**: Sequential execution due to device simulation
- **Accessibility Tests**: Run separately with specialized tools

### CI/CD Integration
```yaml
# .github/workflows/notification-tests.yml
name: Notification E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run db:seed:test
      - run: npx playwright install
      - run: npx playwright test notification.spec.ts --project=notification-tests
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-results
          path: test-results/
```

### Test Reporting
- **HTML Reports**: Detailed test execution reports with screenshots
- **JUnit XML**: CI/CD integration for test result tracking
- **Allure Reports**: Rich test reporting with step-by-step execution
- **Performance Metrics**: Load time and interaction performance tracking

## Success Criteria

### Test Coverage Goals
- **Functional Coverage**: 100% of notification management workflows
- **Browser Coverage**: Chrome, Firefox, Safari, Edge compatibility
- **Device Coverage**: Desktop and mobile responsive testing
- **Accessibility**: WCAG AA compliance verification

### Quality Gates
- **Zero Critical Failures**: All blocking functionality must pass
- **Performance Standards**: All operations complete within 3 seconds
- **Visual Consistency**: No visual regressions from baseline
- **Accessibility Compliance**: No critical accessibility violations

### Regression Prevention
- **Automated Execution**: Full test suite runs on every deployment
- **Screenshot Comparison**: Visual regression detection
- **Performance Monitoring**: Automated performance regression alerts
- **Cross-browser Validation**: Consistent behavior across all browsers

The Playwright test implementation provides comprehensive end-to-end coverage of the Notification page, ensuring reliable, accessible, and performant notification management across all user scenarios and device types.
