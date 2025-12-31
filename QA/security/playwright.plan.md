# Playwright Test Plan - Security Page

## Overview
Automated end-to-end test suite for the Security page using Playwright. Tests cover dashboard display, security metrics visualization, role-based access control, responsive design, and accessibility. The page is currently static but designed for future real-time security monitoring integration.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── security/
│   │   ├── security.spec.ts              # Main test suite
│   │   ├── security-display.spec.ts      # Content display tests
│   │   ├── security-access.spec.ts       # Access control tests
│   │   ├── security-responsive.spec.ts   # Responsive design tests
│   │   └── security-performance.spec.ts  # Performance tests
│   └── shared/
│       ├── fixtures.ts                   # Test data
│       ├── auth-helpers.ts              # Authentication helpers
│       └── visual-regression.ts          # Visual testing utilities
```

## Test Configuration

### Playwright Config
```typescript
export default defineConfig({
  testDir: './tests/e2e',
  retries: 2,
  workers: 3,

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
  ],
});
```

## Core Test Suite (security.spec.ts)

### Basic Page Loading Tests

#### Test: Page Loads Successfully
```typescript
test('Security page loads successfully', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  // Verify page structure
  await expect(page.locator('h1')).toContainText('Security Center');
  await expect(page.locator('text=Manage security settings')).toBeVisible();

  // Verify dashboard cards
  await expect(page.locator('[data-testid="security-score-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="active-sessions-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="failed-logins-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="api-keys-card"]')).toBeVisible();
});
```

#### Test: Access Control Enforcement
```typescript
test('Unauthorized user cannot access security page', async ({ page }) => {
  await loginAsUser(page, 'employee'); // No security permissions

  await page.goto('/app/security');

  // Should be redirected or show access denied
  await expect(page).not.toHaveURL('/app/security');
  await expect(page.locator('text=Access Denied')).toBeVisible();
});
```

## Content Display Tests (security-display.spec.ts)

### Security Metrics Verification

#### Test: Security Score Display
```typescript
test('Security score displays correctly', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  const scoreCard = page.locator('[data-testid="security-score-card"]');

  // Verify card structure
  await expect(scoreCard.locator('[data-testid="card-icon"]')).toHaveAttribute('data-icon', 'shield');
  await expect(scoreCard.locator('[data-testid="card-title"]')).toContainText('Security Score');
  await expect(scoreCard.locator('[data-testid="score-value"]')).toContainText('95%');
  await expect(scoreCard.locator('[data-testid="score-status"]')).toContainText('Excellent security');
});
```

#### Test: All Metrics Display
```typescript
test('All security metrics display correctly', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  // Security Score
  await expect(page.locator('[data-testid="security-score-value"]')).toContainText('95%');

  // Active Sessions
  await expect(page.locator('[data-testid="active-sessions-value"]')).toContainText('24');

  // Failed Logins
  await expect(page.locator('[data-testid="failed-logins-value"]')).toContainText('3');

  // API Keys
  await expect(page.locator('[data-testid="api-keys-value"]')).toContainText('12');
});
```

## Security Alerts Testing

#### Test: Security Alerts Display
```typescript
test('Security alerts display correctly', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  const alertsSection = page.locator('[data-testid="security-alerts"]');

  // Verify section header
  await expect(alertsSection.locator('h3')).toContainText('Security Alerts');

  // Verify three alerts are displayed
  const alertItems = alertsSection.locator('[data-testid="alert-item"]');
  await expect(alertItems).toHaveCount(3);

  // Verify first alert (Failed Login)
  const firstAlert = alertItems.nth(0);
  await expect(firstAlert).toContainText('Multiple Failed Login Attempts');
  await expect(firstAlert).toContainText('IP: 192.168.1.100 - 5 attempts');
  await expect(firstAlert.locator('[data-testid="alert-badge"]')).toContainText('Medium');

  // Verify second alert (Security Audit)
  const secondAlert = alertItems.nth(1);
  await expect(secondAlert).toContainText('Security Audit Completed');
  await expect(secondAlert.locator('[data-testid="alert-badge"]')).toContainText('Low');

  // Verify third alert (Password Policy)
  const thirdAlert = alertItems.nth(2);
  await expect(thirdAlert).toContainText('Password Policy Updated');
  await expect(thirdAlert.locator('[data-testid="alert-badge"]')).toContainText('Info');
});
```

## Access Control Settings Testing

#### Test: Access Control Settings Display
```typescript
test('Access control settings display correctly', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  const accessControlSection = page.locator('[data-testid="access-control"]');

  // Verify section header
  await expect(accessControlSection.locator('h3')).toContainText('Access Control');

  // Verify three settings
  const settingItems = accessControlSection.locator('[data-testid="setting-item"]');
  await expect(settingItems).toHaveCount(3);

  // Verify 2FA setting
  await expect(settingItems.nth(0)).toContainText('Two-Factor Authentication');
  await expect(settingItems.nth(0)).toContainText('Required for all users');
  await expect(settingItems.nth(0).locator('[data-testid="setting-badge"]')).toContainText('Enabled');

  // Verify API Key Rotation setting
  await expect(settingItems.nth(1)).toContainText('API Key Rotation');
  await expect(settingItems.nth(1)).toContainText('90 days automatic rotation');
  await expect(settingItems.nth(1).locator('[data-testid="setting-badge"]')).toContainText('Active');

  // Verify Session Timeout setting
  await expect(settingItems.nth(2)).toContainText('Session Timeout');
  await expect(settingItems.nth(2)).toContainText('30 minutes of inactivity');
  await expect(settingItems.nth(2).locator('[data-testid="setting-badge"]')).toContainText('Configured');
});
```

## Access Control Tests (security-access.spec.ts)

### Role-Based Access Testing

#### Test: SuperAdmin Full Access
```typescript
test('SuperAdmin has full security access', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  // Verify all content is visible
  await expect(page.locator('[data-testid="security-score-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="security-alerts"]')).toBeVisible();
  await expect(page.locator('[data-testid="access-control"]')).toBeVisible();
  await expect(page.locator('[data-testid="security-dashboard-placeholder"]')).toBeVisible();
});
```

#### Test: Auditor Full Access
```typescript
test('Auditor has full security access', async ({ page }) => {
  await loginAsUser(page, 'auditor');
  await page.goto('/app/security');

  // Verify full access to security information
  await expect(page.locator('[data-testid="security-metrics"]')).toBeVisible();
  await expect(page.locator('[data-testid="security-alerts"]')).toBeVisible();
});
```

#### Test: Manager Restricted Access
```typescript
test('Manager has restricted security access', async ({ page }) => {
  await loginAsUser(page, 'manager');
  await page.goto('/app/security');

  // Verify some content is visible but sensitive data may be filtered
  await expect(page.locator('[data-testid="page-title"]')).toBeVisible();
  // Sensitive metrics may be hidden or masked
  await expect(page.locator('[data-testid="security-score-card"]')).not.toBeVisible();
});
```

#### Test: Employee No Access
```typescript
test('Employee cannot access security page', async ({ page }) => {
  await loginAsUser(page, 'employee');

  // Attempt navigation
  await page.goto('/app/security');

  // Verify access denied
  await expect(page).not.toHaveURL('/app/security');
  await expect(page.locator('text=Access Denied')).toBeVisible();
});
```

## Responsive Design Tests (security-responsive.spec.ts)

### Layout Testing

#### Test: Desktop Layout
```typescript
test('Desktop layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  // Verify 4-column metrics grid
  const metricsGrid = page.locator('[data-testid="metrics-grid"]');
  await expect(metricsGrid).toHaveCSS('grid-template-columns', /repeat\(4,/);

  // Verify 2-column content grid
  const contentGrid = page.locator('[data-testid="content-grid"]');
  await expect(contentGrid).toHaveCSS('grid-template-columns', /repeat\(2,/);
});
```

#### Test: Mobile Layout
```typescript
test('Mobile layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  // Verify single column layout
  const metricsGrid = page.locator('[data-testid="metrics-grid"]');
  await expect(metricsGrid).toHaveCSS('grid-template-columns', '1fr');

  // Verify stacked content
  const contentGrid = page.locator('[data-testid="content-grid"]');
  await expect(contentGrid).toHaveCSS('grid-template-columns', '1fr');
});
```

## Performance Tests (security-performance.spec.ts)

### Load Performance

#### Test: Page Load Performance
```typescript
test('Page loads within performance budget', async ({ page }) => {
  await loginAsUser(page, 'superadmin');

  const startTime = Date.now();
  await page.goto('/app/security');

  // Wait for critical content
  await page.waitForSelector('[data-testid="security-score-card"]');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});
```

## Visual Regression Testing

### Theme Testing

#### Test: Light Mode Appearance
```typescript
test('Light mode displays correctly', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await setTheme(page, 'light');
  await page.goto('/app/security');

  // Visual regression test
  await expect(page).toHaveScreenshot('security-light-mode.png');
});
```

#### Test: Dark Mode Appearance
```typescript
test('Dark mode displays correctly', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await setTheme(page, 'dark');
  await page.goto('/app/security');

  // Visual regression test
  await expect(page).toHaveScreenshot('security-dark-mode.png');
});
```

## Future Integration Tests

### API Integration (Planned)

#### Test: Dynamic Metrics Loading
```typescript
test('Security metrics load from API', async ({ page }) => {
  // Future test when API integration is implemented
  await loginAsUser(page, 'superadmin');
  await mockSecurityMetricsAPI(page, {
    securityScore: 87,
    activeSessions: 31,
    failedLogins: 7,
    apiKeys: 15
  });

  await page.goto('/app/security');

  // Verify API data is displayed
  await expect(page.locator('[data-testid="security-score-value"]')).toContainText('87%');
  await expect(page.locator('[data-testid="active-sessions-value"]')).toContainText('31');
});
```

#### Test: Real-time Alert Updates
```typescript
test('Real-time security alerts work', async ({ page }) => {
  // Future test when WebSocket integration is implemented
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  // Simulate WebSocket alert
  await mockWebSocketAlert(page, {
    type: 'failed_login',
    severity: 'high',
    title: 'Critical Security Alert',
    description: 'Multiple brute force attempts detected'
  });

  // Verify alert appears without page refresh
  await expect(page.locator('[data-testid="security-alerts"]')).toContainText('Critical Security Alert');
});
```

## Test Data and Mocking

### Static Test Data
```typescript
// fixtures.ts
export const securityTestData = {
  metrics: {
    securityScore: 95,
    activeSessions: 24,
    failedLogins: 3,
    apiKeys: 12
  },
  alerts: [
    {
      type: 'failed_login',
      severity: 'medium',
      title: 'Multiple Failed Login Attempts',
      description: 'IP: 192.168.1.100 - 5 attempts'
    },
    {
      type: 'audit_complete',
      severity: 'low',
      title: 'Security Audit Completed',
      description: 'All systems secure'
    },
    {
      type: 'policy_update',
      severity: 'info',
      title: 'Password Policy Updated',
      description: 'New requirements enforced'
    }
  ],
  settings: [
    {
      name: 'Two-Factor Authentication',
      description: 'Required for all users',
      status: 'Enabled'
    },
    {
      name: 'API Key Rotation',
      description: '90 days automatic rotation',
      status: 'Active'
    },
    {
      name: 'Session Timeout',
      description: '30 minutes of inactivity',
      status: 'Configured'
    }
  ]
};
```

### Authentication Helpers
```typescript
// auth-helpers.ts
export async function loginAsUser(page: Page, role: string) {
  const credentials = {
    superadmin: { email: 'admin@example.com', password: 'admin123' },
    auditor: { email: 'auditor@example.com', password: 'audit123' },
    manager: { email: 'manager@example.com', password: 'mgr123' },
    employee: { email: 'employee@example.com', password: 'emp123' },
  };

  const userCreds = credentials[role as keyof typeof credentials];

  await page.goto('/login');
  await page.fill('[data-testid="email"]', userCreds.email);
  await page.fill('[data-testid="password"]', userCreds.password);
  await page.click('[data-testid="login-btn"]');

  await page.waitForURL(/\/app/);
}
```

## Test Execution Strategy

### Parallel Execution
- **Workers**: 3 parallel workers for efficient execution
- **Isolation**: Each test runs in isolated browser context
- **Cleanup**: Automatic cleanup between tests

### CI/CD Integration
```yaml
# .github/workflows/e2e-security.yml
name: Security Page E2E Tests
on:
  push:
    paths:
      - 'src/pages/Security.tsx'
      - 'tests/e2e/security/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npx playwright install
      - run: npx playwright test security/
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: security-test-results
          path: test-results/
```

## Accessibility Testing

### Automated Accessibility Checks
```typescript
test('Security page meets accessibility standards', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/security');

  // Run accessibility audit
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Verify no critical accessibility issues
  const criticalIssues = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );
  expect(criticalIssues).toHaveLength(0);
});
```

## Success Metrics

### Test Coverage Goals
- **UI Elements**: 100% of static elements verified
- **Role Permissions**: 100% of access control scenarios
- **Responsive Layouts**: 100% of breakpoint behaviors
- **Visual Consistency**: 100% of theme variations

### Performance Benchmarks
- **Test Execution**: < 8 minutes for full suite
- **Page Load**: < 3 seconds
- **Visual Regression**: < 5 seconds per theme test
- **Memory Usage**: < 80MB during test execution

### Quality Metrics
- **Flakiness Rate**: < 2% of tests fail intermittently
- **False Positives**: < 1% of test failures are false alarms
- **Visual Differences**: < 1px average difference in visual regression
- **Accessibility Score**: 95%+ WCAG compliance

## Maintenance Considerations

### Test Stability
- **Static Content**: Tests remain stable with current static implementation
- **Visual Regression**: Baseline screenshots need updates with UI changes
- **Role Testing**: Authentication setup must remain consistent

### Future Evolution
- **API Integration**: Tests will need API mocking when dynamic data is added
- **Real-time Features**: WebSocket testing when live updates are implemented
- **Interactive Elements**: Additional tests when controls become functional

### Scalability
- **Test Data**: Easily extensible with additional mock scenarios
- **Parallel Execution**: Tests designed for parallel execution
- **CI Performance**: Optimized for fast CI/CD pipeline execution
