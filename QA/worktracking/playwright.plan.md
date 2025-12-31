# Work Tracking - Playwright Test Plan

## Overview
Automated end-to-end test suite for Work Tracking functionality using Playwright, focusing on session monitoring, administrative corrections, real-time active session tracking, and role-based access control.

## Test Architecture

### Test Structure
```
tests/worktracking/
├── worktracking.spec.ts          # Main test suite
├── worktracking-sessions.spec.ts # Session history tests
├── worktracking-active.spec.ts   # Active sessions tests
├── worktracking-admin.spec.ts    # Administrative features tests
├── worktracking-security.spec.ts # Security/authorization tests
├── helpers/
│   ├── worktracking-helpers.ts   # Page object and utilities
│   ├── test-data.ts              # Test data generators
│   └── api-mocks.ts              # API mocking utilities
```

### Page Object Model
```typescript
// worktracking-helpers.ts
export class WorkTrackingPage {
  constructor(private page: Page) {}

  // Navigation
  async goto() { /* ... */ }
  async switchToHistoryTab() { /* ... */ }
  async switchToActiveTab() { /* ... */ }

  // Filtering and Search
  async filterByDateRange(startDate: string, endDate: string) { /* ... */ }
  async selectUser(userId: string) { /* ... */ }
  async clearFilters() { /* ... */ }

  // Session Interactions
  async getSessionCount() { /* ... */ }
  async getSessionByIndex(index: number) { /* ... */ }
  async editSession(sessionId: string, updates: any) { /* ... */ }

  // Active Sessions
  async getActiveSessionCount() { /* ... */ }
  async getActiveSessionUsers() { /* ... */ }

  // Assertions
  async expectSummaryStats(expected: any) { /* ... */ }
  async expectSessionVisible(sessionId: string) { /* ... */ }
  async expectEditButtonVisible(sessionId: string, visible: boolean) { /* ... */ }
  async expectActiveTabVisible(visible: boolean) { /* ... */ }
}
```

## Test Suites

### 1. Core Functionality Tests

#### WT-001: Page Load & Basic Display
```typescript
test('Work Tracking page loads correctly for employee', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock employee permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['session:read:self']
    }));
  });

  await workTrackingPage.goto();

  // Verify basic structure
  await expect(page.locator('h1')).toHaveText('Work Tracking');
  await expect(page.locator('[data-testid="session-history-tab"]')).toBeVisible();
  await expect(page.locator('[data-testid="active-sessions-tab"]')).not.toBeVisible();

  // Verify summary cards
  await expect(page.locator('[data-testid="total-sessions-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="total-time-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="average-session-card"]')).toBeVisible();
});
```

#### WT-002: Admin Interface Display
```typescript
test('Work Tracking shows admin features for administrators', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock admin permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['session:read:admin', 'session:monitor:active']
    }));
  });

  await workTrackingPage.goto();

  // Verify admin features are visible
  await expect(page.locator('[data-testid="user-filter"]')).toBeVisible();
  await expect(page.locator('[data-testid="active-sessions-tab"]')).toBeVisible();
  await expect(page.locator('[data-testid="edit-session-btn"]')).toBeVisible();
});
```

#### WT-003: Empty State Handling
```typescript
test('Empty state displays correctly when no sessions', async ({ page }) => {
  // Mock empty API response
  await page.route('/sessions/me*', route => route.fulfill({
    json: {
      sessions: [],
      summary: { totalSessions: 0, totalDurationMinutes: 0, averageSessionMinutes: 0 },
      pagination: { pages: 1 }
    }
  }));

  const workTrackingPage = new WorkTrackingPage(page);
  await workTrackingPage.goto();

  await expect(page.locator('text=No sessions found')).toBeVisible();
  await expect(page.locator('[data-testid="session-card"]')).toHaveCount(0);
});
```

### 2. Session History Tests

#### WT-004: Session Data Display
```typescript
test('Session history displays correctly', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock session data
  await page.route('/sessions/me*', route => route.fulfill({
    json: {
      sessions: [generateMockSession()],
      summary: { totalSessions: 1, totalDurationMinutes: 480, averageSessionMinutes: 480 },
      pagination: { pages: 1 }
    }
  }));

  await workTrackingPage.goto();

  // Verify session display
  const session = page.locator('[data-testid="session-card"]').first();
  await expect(session.locator('[data-testid="login-time"]')).toBeVisible();
  await expect(session.locator('[data-testid="logout-time"]')).toBeVisible();
  await expect(session.locator('[data-testid="duration"]')).toHaveText('8h 0m');
  await expect(session.locator('[data-testid="location"]')).toContainText('New York');
  await expect(session.locator('[data-testid="device"]')).toContainText('Chrome');
});
```

#### WT-005: Date Filtering
```typescript
test('Date range filtering works correctly', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  await workTrackingPage.goto();

  // Set date range
  await workTrackingPage.filterByDateRange('2024-01-01', '2024-01-31');

  // Verify API call with correct parameters
  const request = page.waitForRequest(req =>
    req.url().includes('/sessions/me') &&
    req.url().includes('startDate=2024-01-01') &&
    req.url().includes('endDate=2024-01-31')
  );

  await workTrackingPage.filterByDateRange('2024-01-01', '2024-01-31');
  await request;

  // Verify clear filters
  await workTrackingPage.clearFilters();
  await expect(page.locator('[data-testid="start-date"]')).toHaveValue('');
  await expect(page.locator('[data-testid="end-date"]')).toHaveValue('');
});
```

#### WT-006: User Filtering (Admin)
```typescript
test('User filtering works for administrators', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock admin user
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['session:read:admin']
    }));
  });

  // Mock users list
  await page.route('/employees', route => route.fulfill({
    json: { employees: [generateMockUser()] }
  }));

  await workTrackingPage.goto();

  // Select user from dropdown
  await workTrackingPage.selectUser('user-123');

  // Verify API call for specific user
  const request = page.waitForRequest(req =>
    req.url().includes('/sessions/admin/user-123')
  );

  await workTrackingPage.selectUser('user-123');
  await request;
});
```

### 3. Administrative Features Tests

#### WT-007: Session Editing
```typescript
test('Session editing works for administrators', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock admin permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['session:update:admin']
    }));
  });

  await workTrackingPage.goto();

  // Mock completed session
  const sessionId = 'session-123';
  await page.route('/sessions/me*', route => route.fulfill({
    json: {
      sessions: [generateMockSession({ id: sessionId, isActive: false })],
      summary: { totalSessions: 1, totalDurationMinutes: 480, averageSessionMinutes: 480 },
      pagination: { pages: 1 }
    }
  }));

  // Click edit button
  await page.locator(`[data-testid="edit-session-btn-${sessionId}"]`).click();

  // Verify modal opens
  await expect(page.locator('[data-testid="edit-session-modal"]')).toBeVisible();

  // Fill form
  await page.fill('[data-testid="logout-time-input"]', '2024-01-15T17:30');
  await page.fill('[data-testid="duration-input"]', '525');
  await page.fill('[data-testid="correction-reason-input"]', 'User reported early logout');

  // Mock successful update
  await page.route(`**/sessions/${sessionId}`, route => route.fulfill({
    json: { success: true }
  }));

  // Submit form
  await page.click('[data-testid="save-changes-btn"]');

  // Verify success message
  await expect(page.locator('.toast-success')).toContainText('Session updated successfully');
});
```

#### WT-008: Edit Permission Enforcement
```typescript
test('Edit functionality hidden for non-admin users', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock employee permissions (no admin rights)
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['session:read:self']
    }));
  });

  await workTrackingPage.goto();

  // Verify no edit buttons visible
  await expect(page.locator('[data-testid="edit-session-btn"]')).toHaveCount(0);

  // Verify active sessions tab hidden
  await workTrackingPage.expectActiveTabVisible(false);
});
```

### 4. Active Sessions Tests

#### WT-009: Active Sessions Display
```typescript
test('Active sessions display correctly for admins', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock admin permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['session:monitor:active']
    }));
  });

  // Mock active sessions data
  await page.route('/sessions/active', route => route.fulfill({
    json: {
      activeSessions: [
        generateMockActiveSession(),
        generateMockActiveSession()
      ]
    }
  }));

  await workTrackingPage.goto();
  await workTrackingPage.switchToActiveTab();

  // Verify summary cards
  await expect(page.locator('[data-testid="active-users-count"]')).toHaveText('2');
  await expect(page.locator('[data-testid="remote-workers-count"]')).toBeVisible();

  // Verify session cards
  await expect(page.locator('[data-testid="active-session-card"]')).toHaveCount(2);
});
```

#### WT-010: Real-time Updates
```typescript
test('Active sessions update automatically', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock initial active sessions
  await page.route('/sessions/active', route => route.fulfill({
    json: { activeSessions: [generateMockActiveSession()] }
  }));

  await workTrackingPage.goto();
  await workTrackingPage.switchToActiveTab();

  await workTrackingPage.expectActiveSessionCount(1);

  // Mock updated active sessions (user logged out)
  await page.route('/sessions/active', route => route.fulfill({
    json: { activeSessions: [] }
  }));

  // Wait for auto-refresh (30 seconds)
  await page.waitForTimeout(31000);

  await workTrackingPage.expectActiveSessionCount(0);
});
```

### 5. Security & Authorization Tests

#### WT-011: API Authorization
```typescript
test('API calls respect user permissions', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock employee permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['session:read:self']
    }));
  });

  await workTrackingPage.goto();

  // Attempt to access admin endpoints should fail
  await page.route('/sessions/active', route => route.fulfill({
    status: 403,
    json: { error: 'Forbidden' }
  }));

  await workTrackingPage.switchToActiveTab();

  // Should show error or hide tab
  await expect(page.locator('[data-testid="active-sessions-content"]')).not.toBeVisible();
});
```

#### WT-012: Data Isolation
```typescript
test('Users can only see their own sessions', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock employee permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      id: 'user-123',
      permissions: ['session:read:self']
    }));
  });

  // Mock API to return sessions for different user
  await page.route('/sessions/me*', route => route.fulfill({
    json: {
      sessions: [{
        id: 'session-456',
        user: { name: 'Other User', email: 'other@company.com' }
      }],
      summary: { totalSessions: 1, totalDurationMinutes: 480, averageSessionMinutes: 480 },
      pagination: { pages: 1 }
    }
  }));

  await workTrackingPage.goto();

  // Should not display sessions for other users
  await expect(page.locator('[data-testid="session-card"]')).toHaveCount(0);
});
```

### 6. Performance Tests

#### WT-013: Page Load Performance
```typescript
test('Page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/app/worktracking');
  await page.waitForLoadState('networkidle');

  const loadTime = Date.now() - startTime;

  // Assert performance budget
  expect(loadTime).toBeLessThan(3000); // 3 seconds

  // Verify core elements render quickly
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('[data-testid="total-sessions-card"]')).toBeVisible();
});
```

#### WT-014: Large Dataset Handling
```typescript
test('Handles large session datasets efficiently', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock large dataset
  await page.route('/sessions/me*', route => route.fulfill({
    json: {
      sessions: generateMockSessions(100), // 100 sessions
      summary: { totalSessions: 100, totalDurationMinutes: 48000, averageSessionMinutes: 480 },
      pagination: { pages: 5 }
    }
  }));

  const startTime = Date.now();

  await workTrackingPage.goto();
  await page.waitForSelector('[data-testid="session-card"]:nth-child(20)');

  const renderTime = Date.now() - startTime;

  // Assert rendering performance
  expect(renderTime).toBeLessThan(5000); // 5 seconds

  // Verify pagination works
  await expect(page.locator('[data-testid="pagination-info"]')).toContainText('Page 1 of 5');
});
```

### 7. Error Handling Tests

#### WT-015: Network Error Recovery
```typescript
test('Handles network errors gracefully', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock network failure
  await page.route('/sessions/me*', route => route.abort());

  await workTrackingPage.goto();

  // Verify error handling
  await expect(page.locator('.toast-error')).toContainText('Failed to load session data');

  // Verify UI remains functional
  await expect(page.locator('h1')).toBeVisible();
});
```

#### WT-016: API Error Display
```typescript
test('Displays API errors appropriately', async ({ page }) => {
  const workTrackingPage = new WorkTrackingPage(page);

  // Mock API error
  await page.route('/sessions/me*', route => route.fulfill({
    status: 500,
    json: { error: 'Internal server error' }
  }));

  await workTrackingPage.goto();

  // Verify error display
  await expect(page.locator('.toast-error')).toBeVisible();

  // Verify graceful degradation
  await expect(page.locator('[data-testid="total-sessions-card"]')).toBeVisible();
});
```

### 8. Accessibility Tests

#### WT-017: Keyboard Navigation
```typescript
test('Keyboard navigation works correctly', async ({ page }) => {
  await page.goto('/app/worktracking');

  // Focus management
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-testid="session-history-tab"]')).toBeFocused();

  // Tab through interactive elements
  await page.keyboard.press('Tab');
  // Verify focus moves logically

  // Test modal keyboard interaction
  // (Assuming edit modal is open)
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter'); // Should activate focused element
});
```

#### WT-018: Screen Reader Support
```typescript
test('Screen reader compatibility', async ({ page }) => {
  await page.goto('/app/worktracking');

  // Check semantic structure
  await expect(page.locator('h1')).toHaveAttribute('id');
  await expect(page.locator('[role="tablist"]')).toBeVisible();

  // Check table accessibility
  const sessionCard = page.locator('[data-testid="session-card"]').first();
  await expect(sessionCard).toHaveAttribute('aria-labelledby');

  // Check status announcements
  await expect(page.locator('[data-testid="session-status"]')).toHaveAttribute('aria-label');
});
```

## Test Configuration

### Playwright Config
```javascript
// playwright.config.ts
export default defineConfig({
  testDir: './tests',
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] }
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] }
    },
    {
      name: 'mobile',
      use: { ...devices['iPhone 12'] }
    }
  ],
  use: {
    baseURL: 'http://localhost:5173',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10000,
    navigationTimeout: 30000
  },
  expect: {
    timeout: 10000
  }
});
```

### Test Data Generators
```typescript
// test-data.ts
export function generateMockSession(overrides = {}) {
  return {
    id: 'session-123',
    loginTime: '2024-01-15T09:00:00Z',
    logoutTime: '2024-01-15T17:00:00Z',
    duration: 480,
    activeDuration: 450,
    ipAddress: '192.168.1.100',
    geoLocation: {
      country: 'United States',
      city: 'New York',
      region: 'NY',
      timezone: 'America/New_York'
    },
    deviceInfo: {
      browser: 'Chrome',
      os: 'macOS',
      device: 'Desktop'
    },
    isActive: false,
    user: {
      name: 'John Doe',
      email: 'john@company.com'
    },
    ...overrides
  };
}

export function generateMockActiveSession(overrides = {}) {
  return {
    id: 'active-session-123',
    loginTime: '2024-01-15T09:00:00Z',
    ipAddress: '192.168.1.100',
    geoLocation: {
      country: 'United States',
      city: 'New York',
      region: 'NY'
    },
    deviceInfo: {
      browser: 'Chrome',
      os: 'macOS',
      device: 'Desktop'
    },
    user: {
      name: 'Jane Smith',
      email: 'jane@company.com',
      avatar: 'https://example.com/avatar.jpg'
    },
    company: {
      name: 'Acme Corp'
    },
    ...overrides
  };
}
```

## CI/CD Integration

### GitHub Actions Workflow
```yaml
# .github/workflows/worktracking-tests.yml
name: Work Tracking Tests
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
      - run: npx playwright install
      - run: npm run test:worktracking
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: worktracking-test-results
          path: test-results/
```

## Test Maintenance

### Flaky Test Handling
```typescript
// Retry configuration for real-time tests
test('potentially flaky real-time test', async ({ page }) => {
  await expect(async () => {
    // Test that might be affected by timing
    await page.goto('/app/worktracking');
    await page.locator('[data-testid="active-sessions-tab"]').click();

    // Wait for potential auto-refresh
    await page.waitForTimeout(32000); // Slightly over 30 seconds

    await expect(page.locator('[data-testid="active-session-card"]')).toBeVisible();
  }).toPass({
    intervals: [1_000, 2_000, 5_000],
    timeout: 60_000
  });
});
```

### Visual Regression Testing
```typescript
test('visual regression for session cards', async ({ page }) => {
  await page.goto('/app/worktracking');

  // Take screenshot of session list
  await expect(page.locator('[data-testid="session-list"]')).toHaveScreenshot(
    'session-list.png',
    { threshold: 0.1 }
  );
});
```

## Performance Benchmarks

### Target Metrics
- **Page Load Time**: < 3 seconds
- **API Response Time**: < 1 second for session queries
- **Real-time Update Latency**: < 30 seconds
- **Memory Usage**: < 150MB for large datasets
- **Bundle Size**: < 600KB for work tracking JS

### Performance Monitoring
```typescript
test('performance monitoring', async ({ page }) => {
  const client = await page.context().newCDPSession(page);

  await client.send('Performance.enable');

  await page.goto('/app/worktracking');

  const metrics = await client.send('Performance.getMetrics');

  // Monitor Core Web Vitals
  const lcp = metrics.metrics.find(m => m.name === 'LargestContentfulPaint');
  const fid = metrics.metrics.find(m => m.name === 'FirstInputDelay');

  expect(lcp.value).toBeLessThan(2500); // LCP < 2.5s
  expect(fid.value).toBeLessThan(100);  // FID < 100ms

  // Monitor custom metrics
  const sessionLoadTime = await page.evaluate(() => {
    // Custom performance measurement
    return performance.getEntriesByName('session-api-call')[0]?.duration;
  });

  expect(sessionLoadTime).toBeLessThan(1000); // API call < 1s
});
```

## Success Criteria

### Test Coverage
- **Critical Paths**: 100% coverage (session viewing, admin corrections)
- **Happy Paths**: 100% coverage (normal user workflows)
- **Error Paths**: 90% coverage (API failures, permission errors)
- **Edge Cases**: 80% coverage (missing data, large datasets)

### Quality Gates
- All high-priority tests passing
- No security vulnerabilities
- Performance benchmarks met
- Accessibility standards achieved
- Real-time features working reliably
- Cross-browser compatibility verified

### Maintenance Metrics
- Test execution time < 12 minutes
- Flaky test rate < 3%
- Test code coverage > 85%
- Automated test reliability > 95%
