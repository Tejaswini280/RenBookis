# Playwright Test Plan - AccountingSync Page

## Overview
Automated end-to-end test suite for the AccountingSync page using Playwright. Tests cover sync operations, status display, activity logging, error handling, and role-based access control for accounting integration functionality.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── accounting-sync/
│   │   ├── accounting-sync.spec.ts              # Main test suite
│   │   ├── accounting-sync-operations.spec.ts   # Sync operations
│   │   ├── accounting-sync-errors.spec.ts       # Error scenarios
│   │   ├── accounting-sync-access.spec.ts       # Access control
│   │   └── accounting-sync-performance.spec.ts  # Performance tests
│   └── shared/
│       ├── fixtures.ts                          # Test data
│       ├── api-mocks.ts                         # API mocking utilities
│       └── auth-helpers.ts                      # Authentication helpers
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

## Core Test Suite (accounting-sync.spec.ts)

### Basic Page Loading Tests

#### Test: Page Loads Successfully
```typescript
test('AccountingSync page loads successfully', async ({ page }) => {
  await loginAsUser(page, 'accountant');
  await page.goto('/app/accounting-sync');

  // Verify page structure
  await expect(page.locator('h1')).toContainText('Accounting Sync');
  await expect(page.locator('text=Push invoices and pull payments')).toBeVisible();

  // Verify initial state
  await expect(page.locator('[data-testid="push-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="pull-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="last-push"]')).toContainText('Never');
  await expect(page.locator('[data-testid="last-pull"]')).toContainText('Never');
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('No activity yet');
});
```

#### Test: Responsive Layout
```typescript
test('Responsive layout works correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await loginAsUser(page, 'accountant');
  await page.goto('/app/accounting-sync');

  // Mobile: Cards should stack vertically
  const statusCards = page.locator('[data-testid="status-cards"]');
  await expect(statusCards).toHaveCSS('flex-direction', 'column');

  await page.setViewportSize({ width: 1200, height: 800 });
  // Desktop: Cards should display side-by-side
  await expect(statusCards).toHaveCSS('flex-direction', 'row');
});
```

## Sync Operations Tests (accounting-sync-operations.spec.ts)

### Push Operations

#### Test: Successful Invoice Push
```typescript
test('Successful invoice push operation', async ({ page }) => {
  await loginAsUser(page, 'accountant');
  await mockPushAPI(page, { synced: 15, provider: 'xero' });

  await page.goto('/app/accounting-sync');

  // Click push button
  await page.locator('[data-testid="push-btn"]').click();

  // Verify API call
  const pushRequest = await page.waitForRequest(req =>
    req.url().includes('/accounting/push/invoices') && req.method() === 'POST'
  );
  expect(pushRequest.postDataJSON()).toEqual({});

  // Verify UI updates
  await expect(page.locator('[data-testid="last-push"]')).not.toContainText('Never');
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('Pushed 15 invoices to xero');

  // Verify timestamp format
  const timestamp = await page.locator('[data-testid="last-push"]').textContent();
  expect(timestamp).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}, \d{1,2}:\d{2}:\d{2} (AM|PM)/);
});
```

#### Test: Successful Payment Pull
```typescript
test('Successful payment pull operation', async ({ page }) => {
  await loginAsUser(page, 'accountant');
  await mockPullAPI(page, { pulled: 8, provider: 'xero' });

  await page.goto('/app/accounting-sync');

  // Click pull button
  await page.locator('[data-testid="pull-btn"]').click();

  // Verify API call
  await page.waitForRequest(req =>
    req.url().includes('/accounting/pull/payments') && req.method() === 'POST'
  );

  // Verify UI updates
  await expect(page.locator('[data-testid="last-pull"]')).not.toContainText('Never');
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('Pulled 8 payments from xero');
});
```

## Error Handling Tests (accounting-sync-errors.spec.ts)

### Error Scenarios

#### Test: Push Operation Failure
```typescript
test('Push operation failure handling', async ({ page }) => {
  await loginAsUser(page, 'accountant');
  await mockPushAPIFailure(page, 500);

  await page.goto('/app/accounting-sync');

  const initialTimestamp = await page.locator('[data-testid="last-push"]').textContent();

  // Click push button
  await page.locator('[data-testid="push-btn"]').click();

  // Verify error handling
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('Push failed');

  // Verify timestamp unchanged
  const finalTimestamp = await page.locator('[data-testid="last-push"]').textContent();
  expect(finalTimestamp).toBe(initialTimestamp);
});
```

#### Test: Network Timeout
```typescript
test('Network timeout handling', async ({ page }) => {
  await loginAsUser(page, 'accountant');

  // Mock slow API that times out
  await page.route('/api/accounting/push/invoices*', async route => {
    // Delay response to simulate timeout
    await new Promise(resolve => setTimeout(resolve, 35000));
    await route.fulfill({ status: 200, json: { synced: 5, provider: 'xero' } });
  });

  await page.goto('/app/accounting-sync');

  // Start operation
  const operationPromise = page.locator('[data-testid="push-btn"]').click();

  // Wait for timeout (assuming 30s timeout)
  await expect(operationPromise).rejects.toThrow();

  // Verify error logged
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('Push failed');
});
```

## Access Control Tests (accounting-sync-access.spec.ts)

### Role-Based Access

#### Test: Authorized User Access
```typescript
test('Authorized user has full access', async ({ page }) => {
  await loginAsUser(page, 'accountant');
  await page.goto('/app/accounting-sync');

  // Verify all elements visible
  await expect(page.locator('[data-testid="push-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="pull-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="status-cards"]')).toBeVisible();
  await expect(page.locator('[data-testid="activity-log"]')).toBeVisible();
});
```

#### Test: Unauthorized User Access
```typescript
test('Unauthorized user cannot access', async ({ page }) => {
  await loginAsUser(page, 'employee'); // No sync permissions

  // Attempt to navigate
  await page.goto('/app/accounting-sync');

  // Should be redirected or show access denied
  await expect(page).not.toHaveURL('/app/accounting-sync');
  // Or verify access denied message
  await expect(page.locator('text=Access Denied')).toBeVisible();
});
```

## Performance Tests (accounting-sync-performance.spec.ts)

### Load Performance

#### Test: Page Load Performance
```typescript
test('Page loads within performance budget', async ({ page }) => {
  await loginAsUser(page, 'accountant');

  const startTime = Date.now();
  await page.goto('/app/accounting-sync');

  // Wait for critical content
  await page.waitForSelector('[data-testid="push-btn"]');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});
```

#### Test: Operation Performance
```typescript
test('Sync operations complete within time limit', async ({ page }) => {
  await loginAsUser(page, 'accountant');
  await mockPushAPI(page, { synced: 100, provider: 'xero' });

  await page.goto('/app/accounting-sync');

  const startTime = Date.now();
  await page.locator('[data-testid="push-btn"]').click();

  // Wait for UI update
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('Pushed 100 invoices');

  const operationTime = Date.now() - startTime;
  expect(operationTime).toBeLessThan(30000); // 30 second budget
});
```

## API Mocking and Test Data

### Mock API Utilities
```typescript
// api-mocks.ts
export async function mockPushAPI(page: Page, response: { synced: number, provider: string }) {
  await page.route('/api/accounting/push/invoices*', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response)
    })
  );
}

export async function mockPullAPI(page: Page, response: { pulled: number, provider: string }) {
  await page.route('/api/accounting/pull/payments*', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response)
    })
  );
}

export async function mockPushAPIFailure(page: Page, statusCode: number) {
  await page.route('/api/accounting/push/invoices*', route =>
    route.fulfill({
      status: statusCode,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Sync failed' })
    })
  );
}
```

### Test Data Fixtures
```typescript
// fixtures.ts
export const syncTestData = {
  successfulPush: { synced: 15, provider: 'xero' },
  successfulPull: { pulled: 8, provider: 'xero' },
  largeSync: { synced: 1000, provider: 'xero' },
  zeroSync: { synced: 0, provider: 'xero' },
  errorResponse: { error: 'Provider API unavailable' }
};
```

## Authentication Helpers

### Login Utility
```typescript
// auth-helpers.ts
export async function loginAsUser(page: Page, role: string) {
  const credentials = {
    superadmin: { email: 'admin@example.com', password: 'admin123' },
    accountant: { email: 'accountant@example.com', password: 'acct123' },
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
- **Workers**: 3 parallel workers for balanced execution
- **Isolation**: Each test runs in isolated browser context
- **Cleanup**: Automatic cleanup of mock routes and state

### CI/CD Integration
```yaml
# .github/workflows/e2e-accounting-sync.yml
name: Accounting Sync E2E Tests
on:
  push:
    paths:
      - 'src/pages/AccountingSync.tsx'
      - 'tests/e2e/accounting-sync/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npx playwright install
      - run: npx playwright test accounting-sync/
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: accounting-sync-test-results
          path: test-results/
```

## Activity Logging Tests

### Log Management

#### Test: Activity Log Updates
```typescript
test('Activity log maintains chronological order', async ({ page }) => {
  await loginAsUser(page, 'accountant');
  await mockPushAPI(page, { synced: 5, provider: 'xero' });
  await mockPullAPI(page, { pulled: 3, provider: 'xero' });

  await page.goto('/app/accounting-sync');

  // Perform push operation
  await page.locator('[data-testid="push-btn"]').click();
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('Pushed 5 invoices');

  // Perform pull operation
  await page.locator('[data-testid="pull-btn"]').click();
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('Pulled 3 payments');

  // Verify order (newest first)
  const logEntries = page.locator('[data-testid="log-entry"]');
  await expect(logEntries.first()).toContainText('Pulled 3 payments');
  await expect(logEntries.nth(1)).toContainText('Pushed 5 invoices');
});
```

#### Test: Log Entry Limit
```typescript
test('Activity log limits to 100 entries', async ({ page }) => {
  await loginAsUser(page, 'accountant');

  // Mock 105 successful operations
  for (let i = 0; i < 105; i++) {
    await mockPushAPI(page, { synced: i + 1, provider: 'xero' });
  }

  await page.goto('/app/accounting-sync');

  // Perform operations (this would need to be scripted)
  // Verify only 100 entries displayed
  const logEntries = page.locator('[data-testid="log-entry"]');
  await expect(logEntries).toHaveCount(100);
});
```

## State Persistence Tests

### State Management

#### Test: State Lost on Refresh
```typescript
test('State resets on page refresh', async ({ page }) => {
  await loginAsUser(page, 'accountant');
  await mockPushAPI(page, { synced: 10, provider: 'xero' });

  await page.goto('/app/accounting-sync');

  // Perform operation
  await page.locator('[data-testid="push-btn"]').click();
  await expect(page.locator('[data-testid="last-push"]')).not.toContainText('Never');

  // Refresh page
  await page.reload();

  // Verify state reset
  await expect(page.locator('[data-testid="last-push"]')).toContainText('Never');
  await expect(page.locator('[data-testid="activity-log"]')).toContainText('No activity yet');
});
```

## Success Metrics

### Test Coverage Goals
- **API Interactions**: 100% of push/pull operations
- **Error Scenarios**: 95% of error conditions
- **UI States**: 90% of component states
- **User Roles**: 85% of permission combinations

### Performance Benchmarks
- **Test Execution**: < 10 minutes for full suite
- **Page Load**: < 3 seconds
- **Operation Completion**: < 30 seconds
- **Memory Usage**: < 100MB during tests

### Quality Metrics
- **Flakiness Rate**: < 3% of tests fail intermittently
- **False Positives**: < 1% of test failures are false alarms
- **Debugging Time**: < 5 minutes average to diagnose failures

## Maintenance Considerations

### Test Stability
- **API Mocking**: Centralized mock utilities for consistent responses
- **Timing Issues**: Adequate waits for async operations
- **Race Conditions**: Proper sequencing of operations and assertions

### Test Data Management
- **Dynamic Data**: Generate test data for each test run
- **Isolation**: Test data doesn't affect other tests
- **Cleanup**: Automatic cleanup after each test

### CI/CD Integration
- **Fast Feedback**: Run accounting sync tests on relevant changes
- **Parallel Execution**: Distribute tests across multiple runners
- **Artifact Collection**: Preserve screenshots and videos for debugging
