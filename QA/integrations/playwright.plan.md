# Integrations - Playwright Test Plan

## Overview
Automated end-to-end test suite for Integrations functionality using Playwright, focusing on third-party connection management, OAuth flows, synchronization operations, and role-based access control.

## Test Architecture

### Test Structure
```
tests/integrations/
├── integrations.spec.ts          # Main test suite
├── integrations-connections.spec.ts # Connection management tests
├── integrations-sync.spec.ts     # Synchronization tests
├── integrations-security.spec.ts # Security/authorization tests
├── integrations-ui.spec.ts       # UI interaction tests
├── helpers/
│   ├── integrations-helpers.ts   # Page object and utilities
│   ├── oauth-mocks.ts           # OAuth flow mocking
│   ├── api-mocks.ts             # API response mocking
│   └── test-data.ts             # Test data generators
```

### Page Object Model
```typescript
// integrations-helpers.ts
export class IntegrationsPage {
  constructor(private page: Page) {}

  // Navigation
  async goto() { /* ... */ }
  async switchToConnectedTab() { /* ... */ }
  async switchToAvailableTab() { /* ... */ }
  async switchToLogsTab() { /* ... */ }

  // Connection Management
  async openAddIntegrationModal() { /* ... */ }
  async connectProvider(providerName: string) { /* ... */ }
  async disconnectIntegration(integrationId: string) { /* ... */ }

  // Synchronization
  async syncIntegration(integrationId: string) { /* ... */ }
  async getSyncStatus(integrationId: string) { /* ... */ }

  // Data Verification
  async expectIntegrationVisible(integrationName: string) { /* ... */ }
  async expectProviderConnected(providerName: string) { /* ... */ }
  async expectSyncLogEntry(operation: string) { /* ... */ }
  async expectHealthMetrics(integrationId: string, metrics: any) { /* ... */ }

  // Permission Testing
  async expectSyncButtonVisible(integrationId: string, visible: boolean) { /* ... */ }
  async expectDisconnectButtonVisible(integrationId: string, visible: boolean) { /* ... */ }
  async expectAddIntegrationButtonVisible(visible: boolean) { /* ... */ }
}
```

## Test Suites

### 1. Core Functionality Tests

#### INT-001: Page Load & Basic Display
```typescript
test('Integrations page loads correctly for admin user', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Mock admin permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: [
        'integrations:read',
        'integrations:create',
        'integrations:sync'
      ]
    }));
  });

  await integrationsPage.goto();

  // Verify page structure
  await expect(page.locator('h1')).toHaveText('Third-Party Integrations');
  await expect(page.locator('[data-testid="add-integration-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="refresh-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="connected-tab"]')).toBeVisible();
  await expect(page.locator('[data-testid="available-tab"]')).toBeVisible();
  await expect(page.locator('[data-testid="logs-tab"]')).toBeVisible();
});
```

#### INT-002: Permission-Based UI Adaptation
```typescript
test('UI adapts based on user permissions', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Test with limited permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['integrations:read'] // Read-only
    }));
  });

  await integrationsPage.goto();

  // Verify limited UI
  await integrationsPage.expectAddIntegrationButtonVisible(false);
  await integrationsPage.expectSyncButtonVisible('integration-1', false);
  await integrationsPage.expectDisconnectButtonVisible('integration-1', false);

  // Test with full permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: [
        'integrations:read',
        'integrations:create',
        'integrations:sync',
        'integrations:delete'
      ]
    }));
  });

  await page.reload();
  await integrationsPage.expectAddIntegrationButtonVisible(true);
  await integrationsPage.expectSyncButtonVisible('integration-1', true);
  await integrationsPage.expectDisconnectButtonVisible('integration-1', true);
});
```

#### INT-003: Empty State Handling
```typescript
test('Empty state displays correctly', async ({ page }) => {
  // Mock empty integrations
  await page.route('/integrations', route => route.fulfill({
    json: { data: [] }
  }));

  const integrationsPage = new IntegrationsPage(page);
  await integrationsPage.goto();

  await expect(page.locator('[data-testid="empty-state"]')).toBeVisible();
  await expect(page.locator('[data-testid="connect-first-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="integration-card"]')).toHaveCount(0);
});
```

### 2. Connection Management Tests

#### INT-004: Provider Catalog Display
```typescript
test('Provider catalog displays correctly', async ({ page }) => {
  // Mock provider catalog
  await page.route('/integrations/providers', route => route.fulfill({
    json: {
      data: [
        generateMockProvider('quickbooks', 'Accounting'),
        generateMockProvider('stripe', 'Payments')
      ]
    }
  }));

  const integrationsPage = new IntegrationsPage(page);
  await integrationsPage.goto();
  await integrationsPage.switchToAvailableTab();

  // Verify categories
  await expect(page.locator('[data-testid="category-accounting"]')).toBeVisible();
  await expect(page.locator('[data-testid="category-payments"]')).toBeVisible();

  // Verify provider cards
  await expect(page.locator('[data-testid="provider-quickbooks"]')).toBeVisible();
  await expect(page.locator('[data-testid="provider-stripe"]')).toBeVisible();

  // Verify provider details
  const quickbooksCard = page.locator('[data-testid="provider-quickbooks"]');
  await expect(quickbooksCard.locator('[data-testid="provider-name"]')).toHaveText('QuickBooks');
  await expect(quickbooksCard.locator('[data-testid="feature-badges"]')).toBeVisible();
});
```

#### INT-005: OAuth Connection Flow
```typescript
test('OAuth connection flow works correctly', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Mock OAuth initiation
  await page.route('**/integrations/connect', route => route.fulfill({
    json: {
      authUrl: 'https://oauth.example.com/auth?state=xyz123',
      state: 'xyz123'
    }
  }));

  // Mock successful callback
  await page.route('/integrations/callback*', route => route.fulfill({
    json: { success: true }
  }));

  await integrationsPage.goto();
  await integrationsPage.openAddIntegrationModal();

  // Click on OAuth provider
  await page.locator('[data-testid="provider-oauth-btn"]').click();

  // Verify redirect attempt (mocked)
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.locator('[data-testid="provider-oauth-btn"]').click()
  ]);

  // Mock successful OAuth completion
  await popup.close();

  // Verify integration appears in connected list
  await integrationsPage.switchToConnectedTab();
  await integrationsPage.expectIntegrationVisible('New Integration');
});
```

#### INT-006: Integration Disconnection
```typescript
test('Integration disconnection works', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Mock successful disconnection
  await page.route('**/integrations/integration-123', route => route.fulfill({
    json: { success: true }
  }));

  await integrationsPage.goto();

  // Click disconnect button
  await page.locator('[data-testid="disconnect-btn-integration-123"]').click();

  // Handle confirmation dialog
  page.on('dialog', async dialog => {
    expect(dialog.message()).toContain('disconnect this integration');
    await dialog.accept();
  });

  // Verify success notification
  await expect(page.locator('.toast-success')).toContainText('Integration disconnected');

  // Verify integration removed
  await integrationsPage.expectIntegrationVisible('Integration 123', false);
});
```

### 3. Synchronization Tests

#### INT-007: Manual Sync Operation
```typescript
test('Manual sync operation works correctly', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Mock sync initiation
  await page.route('**/integrations/integration-123/sync', route => route.fulfill({
    json: {
      syncId: 'sync-456',
      status: 'Started',
      message: 'Synchronization initiated successfully'
    }
  }));

  // Mock sync completion
  await page.route('/integrations', route => route.fulfill({
    json: {
      data: [{
        id: 'integration-123',
        name: 'QuickBooks',
        status: 'Connected',
        lastSyncAt: new Date().toISOString()
      }]
    }
  }));

  await integrationsPage.goto();

  // Click sync button
  await page.locator('[data-testid="sync-btn-integration-123"]').click();

  // Verify button loading state
  await expect(page.locator('[data-testid="sync-btn-integration-123"]')).toHaveAttribute('disabled');

  // Verify success notification
  await expect(page.locator('.toast-success')).toContainText('Sync Started');

  // Wait for refresh and verify updated sync time
  await page.waitForTimeout(2500);
  await integrationsPage.expectIntegrationVisible('QuickBooks');
});
```

#### INT-008: Sync Status Updates
```typescript
test('Sync status updates correctly', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  await integrationsPage.goto();

  // Initial status
  await integrationsPage.expectSyncStatus('integration-123', 'Connected');

  // Mock status change to syncing
  await page.route('/integrations', route => route.fulfill({
    json: {
      data: [{
        id: 'integration-123',
        name: 'QuickBooks',
        status: 'Syncing'
      }]
    }
  }));

  // Trigger refresh
  await page.locator('[data-testid="refresh-btn"]').click();

  // Verify status update
  await integrationsPage.expectSyncStatus('integration-123', 'Syncing');

  // Verify sync button disabled during sync
  await integrationsPage.expectSyncButtonVisible('integration-123', false);
});
```

### 4. Sync Logs & Monitoring Tests

#### INT-009: Sync Logs Display
```typescript
test('Sync logs display correctly', async ({ page }) => {
  // Mock integrations with sync logs
  await page.route('/integrations', route => route.fulfill({
    json: {
      data: [{
        id: 'integration-123',
        name: 'QuickBooks',
        status: 'Connected',
        syncLogs: [
          generateMockSyncLog('Completed', 45, 2),
          generateMockSyncLog('Failed', 30, 5)
        ]
      }]
    }
  }));

  const integrationsPage = new IntegrationsPage(page);
  await integrationsPage.goto();
  await integrationsPage.switchToLogsTab();

  // Verify log structure
  await expect(page.locator('[data-testid="integration-logs"]')).toHaveCount(1);

  // Verify log entries
  const logEntries = page.locator('[data-testid="log-entry"]');
  await expect(logEntries).toHaveCount(2);

  // Verify first log entry
  const firstLog = logEntries.first();
  await expect(firstLog.locator('[data-testid="log-status"]')).toHaveText('Completed');
  await expect(firstLog.locator('[data-testid="log-processed"]')).toHaveText('45');
  await expect(firstLog.locator('[data-testid="log-failed"]')).toHaveText('2');
});
```

#### INT-010: Health Metrics Display
```typescript
test('Health metrics display correctly', async ({ page }) => {
  // Mock integration with health data
  await page.route('/integrations', route => route.fulfill({
    json: {
      data: [{
        id: 'integration-123',
        name: 'QuickBooks',
        status: 'Connected',
        health: {
          status: 'Healthy',
          lastSync: new Date().toISOString(),
          errorCount: 2,
          successRate: 94.7
        }
      }]
    }
  }));

  const integrationsPage = new IntegrationsPage(page);
  await integrationsPage.goto();

  // Verify health metrics
  await integrationsPage.expectHealthMetrics('integration-123', {
    successRate: '94.7%',
    status: 'Healthy'
  });

  // Verify color coding for success rate
  const successRateElement = page.locator('[data-testid="success-rate-integration-123"]');
  await expect(successRateElement).toHaveClass(/text-green-600/); // High success rate
});
```

### 5. Error Handling Tests

#### INT-011: Connection Failure Handling
```typescript
test('Connection failures handled gracefully', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Mock connection failure
  await page.route('**/integrations/connect', route => route.fulfill({
    status: 500,
    json: { error: 'OAuth provider unavailable' }
  }));

  await integrationsPage.goto();
  await integrationsPage.openAddIntegrationModal();

  // Attempt connection
  await page.locator('[data-testid="provider-oauth-btn"]').click();

  // Verify error notification
  await expect(page.locator('.toast-error')).toContainText('Connection Failed');
  await expect(page.locator('.toast-error')).toContainText('OAuth provider unavailable');

  // Verify modal remains open for retry
  await expect(page.locator('[data-testid="add-integration-modal"]')).toBeVisible();
});
```

#### INT-012: Sync Failure Handling
```typescript
test('Sync failures handled appropriately', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Mock sync failure
  await page.route('**/integrations/integration-123/sync', route => route.fulfill({
    status: 400,
    json: { error: 'Integration API rate limit exceeded' }
  }));

  await integrationsPage.goto();

  // Attempt sync
  await page.locator('[data-testid="sync-btn-integration-123"]').click();

  // Verify error notification
  await expect(page.locator('.toast-error')).toContainText('Sync Failed');
  await expect(page.locator('.toast-error')).toContainText('rate limit exceeded');

  // Verify button re-enables
  await expect(page.locator('[data-testid="sync-btn-integration-123"]')).not.toHaveAttribute('disabled');
});
```

### 6. Security & Authorization Tests

#### INT-013: Permission Enforcement
```typescript
test('API calls respect user permissions', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Mock limited permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: ['integrations:read']
    }));
  });

  await integrationsPage.goto();

  // Attempt unauthorized sync (should be blocked by UI)
  await expect(page.locator('[data-testid="sync-btn"]')).toHaveCount(0);

  // Direct API call attempt (mock permission denial)
  await page.route('**/integrations/integration-123/sync', route => route.fulfill({
    status: 403,
    json: { error: 'Insufficient permissions' }
  }));

  // If somehow triggered, should show error
  await expect(page.locator('.toast-error')).toContainText('Insufficient permissions');
});
```

#### INT-014: Company Data Isolation
```typescript
test('Company data properly isolated', async ({ page }) => {
  const integrationsPage = new IntegrationsPage(page);

  // Mock user from Company A
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      companyId: 'company-a',
      permissions: ['integrations:read']
    }));
  });

  // Mock integrations from different companies
  await page.route('/integrations', route => route.fulfill({
    json: {
      data: [{
        id: 'integration-company-a',
        name: 'Company A Integration',
        companyId: 'company-a'
      }]
    }
  }));

  await integrationsPage.goto();

  // Should only see Company A integrations
  await integrationsPage.expectIntegrationVisible('Company A Integration');
  await expect(page.locator('[data-testid="integration-card"]')).toHaveCount(1);

  // Verify no Company B data
  await integrationsPage.expectIntegrationVisible('Company B Integration', false);
});
```

### 7. Performance Tests

#### INT-015: Page Load Performance
```typescript
test('Page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/app/integrations');
  await page.waitForLoadState('networkidle');

  const loadTime = Date.now() - startTime;

  // Assert performance budget
  expect(loadTime).toBeLessThan(3000); // 3 seconds

  // Verify core elements render quickly
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('[data-testid="connected-tab"]')).toBeVisible();
});
```

#### INT-016: Large Provider Catalog Performance
```typescript
test('Handles large provider catalog efficiently', async ({ page }) => {
  // Mock large provider catalog
  await page.route('/integrations/providers', route => route.fulfill({
    json: {
      data: generateMockProviders(50) // 50 providers across categories
    }
  }));

  const startTime = Date.now();

  const integrationsPage = new IntegrationsPage(page);
  await integrationsPage.goto();
  await integrationsPage.switchToAvailableTab();

  await page.waitForSelector('[data-testid="provider-card"]:nth-child(50)');

  const renderTime = Date.now() - startTime;

  // Assert rendering performance
  expect(renderTime).toBeLessThan(5000); // 5 seconds

  // Verify all providers loaded
  await expect(page.locator('[data-testid="provider-card"]')).toHaveCount(50);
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
export function generateMockIntegration(overrides = {}) {
  return {
    id: 'integration-123',
    name: 'QuickBooks Online',
    provider: 'quickbooks',
    status: 'Connected',
    lastSyncAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
    syncFrequency: 3600000,
    health: {
      status: 'Healthy',
      lastSync: new Date().toISOString(),
      errorCount: 2,
      successRate: 94.7
    },
    syncLogs: [
      generateMockSyncLog('Completed', 45, 2),
      generateMockSyncLog('Failed', 30, 5)
    ],
    ...overrides
  };
}

export function generateMockProvider(id: string, category: string, overrides = {}) {
  return {
    id,
    name: id.charAt(0).toUpperCase() + id.slice(1),
    description: `Integration with ${id} platform`,
    features: ['API Access', 'Webhooks', 'Real-time Sync'],
    category,
    oauth: true,
    ...overrides
  };
}

export function generateMockSyncLog(status: string, processed: number, failed: number) {
  return {
    id: `log-${Date.now()}`,
    operation: 'sync_invoices',
    status,
    recordsProcessed: processed,
    recordsFailed: failed,
    startedAt: new Date(Date.now() - 3600000).toISOString(),
    completedAt: status === 'Completed' ? new Date().toISOString() : null
  };
}
```

## CI/CD Integration

### GitHub Actions Workflow
```yaml
# .github/workflows/integrations-tests.yml
name: Integrations Tests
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
      - run: npm run test:integrations
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: integrations-test-results
          path: test-results/
```

## Test Maintenance

### Flaky Test Handling
```typescript
// Retry configuration for OAuth tests
test('OAuth connection flow', async ({ page }) => {
  await expect(async () => {
    // OAuth flow that might be timing-sensitive
    const integrationsPage = new IntegrationsPage(page);
    await integrationsPage.connectProvider('quickbooks');

    // Wait for OAuth redirect and callback
    await page.waitForURL('**/integrations/callback*');

    await integrationsPage.expectIntegrationVisible('QuickBooks Online');
  }).toPass({
    intervals: [1_000, 2_000, 5_000],
    timeout: 30_000
  });
});
```

### Visual Regression Testing
```typescript
test('Integration cards visual regression', async ({ page }) => {
  await page.goto('/app/integrations');

  // Take screenshot of integration grid
  await expect(page.locator('[data-testid="integrations-grid"]')).toHaveScreenshot(
    'integrations-grid.png',
    { threshold: 0.1 }
  );
});
```

## Performance Benchmarks

### Target Metrics
- **Page Load Time**: < 3 seconds
- **OAuth Redirect Time**: < 5 seconds
- **Sync Operation Time**: < 30 seconds
- **Provider Catalog Load**: < 2 seconds
- **Memory Usage**: < 200MB for large catalogs

### Performance Monitoring
```typescript
test('Performance monitoring', async ({ page }) => {
  const client = await page.context().newCDPSession(page);

  await client.send('Performance.enable');

  await page.goto('/app/integrations');

  const metrics = await client.send('Performance.getMetrics');

  // Monitor Core Web Vitals
  const lcp = metrics.metrics.find(m => m.name === 'LargestContentfulPaint');
  const fid = metrics.metrics.find(m => m.name === 'FirstInputDelay');

  expect(lcp.value).toBeLessThan(2500); // LCP < 2.5s
  expect(fid.value).toBeLessThan(100);  // FID < 100ms

  // Monitor custom metrics
  const apiLoadTime = await page.evaluate(() => {
    return performance.getEntriesByName('integrations-api-call')[0]?.duration;
  });

  expect(apiLoadTime).toBeLessThan(1000); // API call < 1s
});
```

## Success Criteria

### Test Coverage
- **Critical Paths**: 100% coverage (connection flows, sync operations)
- **Happy Paths**: 100% coverage (normal user workflows)
- **Error Paths**: 90% coverage (OAuth failures, sync errors)
- **Edge Cases**: 80% coverage (empty states, permission boundaries)

### Quality Gates
- All high-priority tests passing
- OAuth flows working reliably
- Permission enforcement verified
- Sync operations error-free
- Cross-browser compatibility confirmed

### Maintenance Metrics
- Test execution time < 15 minutes
- Flaky test rate < 3%
- Test code coverage > 85%
- OAuth success rate in tests > 95%
