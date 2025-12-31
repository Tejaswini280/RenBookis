# Finance Hub - Playwright Test Plan

## Overview
Automated end-to-end test suite for Finance Hub dashboard functionality using Playwright, focusing on statistics display, navigation workflows, permission-based UI adaptation, responsive design, and cross-module data consistency.

## Test Architecture

### Test Structure
```
tests/finance/
├── finance.spec.ts          # Main dashboard test suite
├── finance-navigation.spec.ts # Navigation and routing tests
├── finance-permissions.spec.ts # Permission-based UI tests
├── finance-responsive.spec.ts  # Responsive design tests
├── finance-data.spec.ts      # Data validation and consistency tests
├── helpers/
│   ├── finance-helpers.ts    # Page object and utilities
│   ├── mock-data.ts         # Test data generators
│   └── permission-helpers.ts # Permission testing utilities
```

### Page Object Model
```typescript
// finance-helpers.ts
export class FinancePage {
  constructor(private page: Page) {}

  // Navigation
  async goto() { /* ... */ }
  async clickQuickAction(action: 'expense' | 'invoice' | 'reports') { /* ... */ }
  async clickModule(module: string) { /* ... */ }

  // Data Verification
  async expectStatistics(expectedStats: any) { /* ... */ }
  async expectModuleVisible(module: string, visible: boolean) { /* ... */ }
  async expectQuickActionVisible(action: string, visible: boolean) { /* ... */ }
  async expectRecentActivityCount(count: number) { /* ... */ }

  // Responsive Testing
  async setViewport(size: 'mobile' | 'tablet' | 'desktop') { /* ... */ }

  // Permission Testing
  async expectUIForRole(role: string) { /* ... */ }
}
```

## Test Suites

### 1. Core Functionality Tests

#### FIN-001: Dashboard Load & Statistics Display
```typescript
test('Finance Hub loads correctly with statistics', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Mock expense and invoice data
  await page.route('/expenses*', route => route.fulfill({
    json: {
      expenses: generateMockExpenses(25),
      total: 25
    }
  }));

  await page.route('/invoices*', route => route.fulfill({
    json: {
      invoices: generateMockInvoices(15),
      total: 15
    }
  }));

  await financePage.goto();

  // Verify page structure
  await expect(page.locator('h1')).toHaveText('Finance Hub');
  await expect(page.locator('[data-testid="expenses-badge"]')).toContainText('25');
  await expect(page.locator('[data-testid="pending-badge"]')).toBeVisible();
  await expect(page.locator('[data-testid="revenue-badge"]')).toContainText('$12,500');

  // Verify statistics cards
  await financePage.expectStatistics({
    totalExpenses: 25,
    pendingInvoices: 3, // Mock data with 3 draft invoices
    totalRevenue: 12500,
    activeVendors: 0
  });

  // Verify quick actions
  await expect(page.locator('[data-testid="quick-actions"]')).toHaveCount(3);

  // Verify module cards
  await expect(page.locator('[data-testid="module-card"]')).toHaveCount(5);
});
```

#### FIN-002: Recent Activity Display
```typescript
test('Recent activity displays correctly', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Mock expense data
  await page.route('/expenses*', route => route.fulfill({
    json: {
      expenses: generateMockExpenses(8) // More than 5 to test limit
    }
  }));

  await financePage.goto();

  // Verify recent activity section
  await expect(page.locator('[data-testid="recent-activity-title"]')).toHaveText('Recent Financial Activity');

  // Verify only 5 most recent expenses shown
  await financePage.expectRecentActivityCount(5);

  // Verify expense details
  const firstActivity = page.locator('[data-testid="activity-item"]').first();
  await expect(firstActivity.locator('[data-testid="expense-description"]')).toBeVisible();
  await expect(firstActivity.locator('[data-testid="expense-amount"]')).toBeVisible();
  await expect(firstActivity.locator('[data-testid="expense-date"]')).toBeVisible();
});
```

#### FIN-003: Empty State Handling
```typescript
test('Empty states display correctly', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Mock empty data
  await page.route('/expenses*', route => route.fulfill({
    json: { expenses: [], total: 0 }
  }));

  await page.route('/invoices*', route => route.fulfill({
    json: { invoices: [], total: 0 }
  }));

  await financePage.goto();

  // Verify statistics show zeros
  await financePage.expectStatistics({
    totalExpenses: 0,
    pendingInvoices: 0,
    totalRevenue: 0,
    activeVendors: 0
  });

  // Verify empty recent activity
  await expect(page.locator('[data-testid="empty-activity"]')).toBeVisible();
  await expect(page.locator('[data-testid="empty-activity"]')).toContainText('No recent expenses');
});
```

### 2. Navigation & Routing Tests

#### FIN-004: Quick Action Navigation
```typescript
test('Quick actions navigate correctly', async ({ page }) => {
  const financePage = new FinancePage(page);
  await financePage.goto();

  // Test Add Expense navigation
  await financePage.clickQuickAction('expense');
  await expect(page).toHaveURL('/app/expenses');

  // Return to dashboard
  await page.goto('/app/finance');
  await financePage.clickQuickAction('invoice');
  await expect(page).toHaveURL('/app/billing');

  // Return to dashboard
  await page.goto('/app/finance');
  await financePage.clickQuickAction('reports');
  await expect(page).toHaveURL('/app/reports');
});
```

#### FIN-005: Module Card Navigation
```typescript
test('Module cards navigate to correct pages', async ({ page }) => {
  const financePage = new FinancePage(page);
  await financePage.goto();

  // Test each module navigation
  const modules = [
    { name: 'Expenses', url: '/app/expenses' },
    { name: 'Billing', url: '/app/billing' },
    { name: 'Vendors', url: '/app/vendors' },
    { name: 'Bank Reconciliation', url: '/app/bank' },
    { name: 'Financial Reports', url: '/app/reports' }
  ];

  for (const module of modules) {
    await financePage.clickModule(module.name);
    await expect(page).toHaveURL(module.url);

    // Return to dashboard for next test
    await page.goto('/app/finance');
  }
});
```

#### FIN-006: Keyboard Navigation
```typescript
test('Keyboard navigation works correctly', async ({ page }) => {
  const financePage = new FinancePage(page);
  await financePage.goto();

  // Test quick action keyboard navigation
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-testid="quick-action-expense"]')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/app/expenses');
});
```

### 3. Permission-Based UI Tests

#### FIN-007: SuperAdmin Interface
```typescript
test('SuperAdmin sees full dashboard interface', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Mock SuperAdmin permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: [
        'finance:dashboard:read',
        'finance:expenses:read',
        'finance:billing:read',
        'finance:reports:read',
        'finance:vendors:read',
        'finance:bank:read',
        'finance:navigation:full'
      ]
    }));
  });

  await financePage.goto();

  // Verify all quick actions visible
  await financePage.expectQuickActionVisible('expense', true);
  await financePage.expectQuickActionVisible('invoice', true);
  await financePage.expectQuickActionVisible('reports', true);

  // Verify all modules visible
  await financePage.expectModuleVisible('Expenses', true);
  await financePage.expectModuleVisible('Billing', true);
  await financePage.expectModuleVisible('Vendors', true);
  await financePage.expectModuleVisible('Bank Reconciliation', true);
  await financePage.expectModuleVisible('Financial Reports', true);
});
```

#### FIN-008: Employee Interface
```typescript
test('Employee sees limited dashboard interface', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Mock Employee permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: [
        'finance:dashboard:read',
        'finance:expenses:read',
        'finance:navigation:basic'
      ]
    }));
  });

  await financePage.goto();

  // Verify limited quick actions
  await financePage.expectQuickActionVisible('expense', true);
  await financePage.expectQuickActionVisible('invoice', false);
  await financePage.expectQuickActionVisible('reports', false);

  // Verify limited modules
  await financePage.expectModuleVisible('Expenses', true);
  await financePage.expectModuleVisible('Billing', false);
  await financePage.expectModuleVisible('Vendors', false);
  await financePage.expectModuleVisible('Bank Reconciliation', false);
  await financePage.expectModuleVisible('Financial Reports', false);
});
```

#### FIN-009: FinanceManager Interface
```typescript
test('FinanceManager sees finance-focused interface', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Mock FinanceManager permissions
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: [
        'finance:dashboard:read',
        'finance:expenses:read',
        'finance:billing:read',
        'finance:reports:read',
        'finance:vendors:read',
        'finance:bank:read',
        'finance:navigation:finance'
      ]
    }));
  });

  await financePage.goto();

  // Verify finance quick actions
  await financePage.expectQuickActionVisible('expense', true);
  await financePage.expectQuickActionVisible('invoice', true);
  await financePage.expectQuickActionVisible('reports', true);

  // Verify finance modules
  await financePage.expectModuleVisible('Expenses', true);
  await financePage.expectModuleVisible('Billing', true);
  await financePage.expectModuleVisible('Vendors', true);
  await financePage.expectModuleVisible('Bank Reconciliation', true);
  await financePage.expectModuleVisible('Financial Reports', true);
});
```

### 4. Responsive Design Tests

#### FIN-010: Mobile Layout
```typescript
test('Mobile layout displays correctly', async ({ page }) => {
  const financePage = new FinancePage(page);

  await financePage.setViewport('mobile');
  await financePage.goto();

  // Verify mobile header layout
  await expect(page.locator('[data-testid="mobile-header"]')).toBeVisible();

  // Verify single column layouts
  await expect(page.locator('[data-testid="quick-actions"]')).toHaveCSS('grid-template-columns', 'repeat(1, minmax(0, 1fr))');
  await expect(page.locator('[data-testid="overview-cards"]')).toHaveCSS('grid-template-columns', 'repeat(1, minmax(0, 1fr))');
  await expect(page.locator('[data-testid="module-grid"]')).toHaveCSS('grid-template-columns', 'repeat(1, minmax(0, 1fr))');

  // Verify touch-friendly interactions
  const quickAction = page.locator('[data-testid="quick-action-card"]').first();
  const box = await quickAction.boundingBox();
  expect(box?.height).toBeGreaterThan(44); // Minimum touch target
});
```

#### FIN-011: Tablet Layout
```typescript
test('Tablet layout optimizes screen usage', async ({ page }) => {
  const financePage = new FinancePage(page);

  await financePage.setViewport('tablet');
  await financePage.goto();

  // Verify tablet grid layouts
  await expect(page.locator('[data-testid="overview-cards"]')).toHaveCSS('grid-template-columns', 'repeat(2, minmax(0, 1fr))');
  await expect(page.locator('[data-testid="module-grid"]')).toHaveCSS('grid-template-columns', 'repeat(2, minmax(0, 1fr))');

  // Verify readable text sizes
  const title = page.locator('h1');
  const fontSize = await title.evaluate(el => window.getComputedStyle(el).fontSize);
  expect(parseInt(fontSize)).toBeGreaterThan(20); // Readable on tablet
});
```

#### FIN-012: Desktop Layout
```typescript
test('Desktop layout maximizes information density', async ({ page }) => {
  const financePage = new FinancePage(page);

  await financePage.setViewport('desktop');
  await financePage.goto();

  // Verify full grid layouts
  await expect(page.locator('[data-testid="overview-cards"]')).toHaveCSS('grid-template-columns', 'repeat(4, minmax(0, 1fr))');
  await expect(page.locator('[data-testid="module-grid"]')).toHaveCSS('grid-template-columns', 'repeat(3, minmax(0, 1fr))');

  // Verify hover effects work
  const moduleCard = page.locator('[data-testid="module-card"]').first();
  await moduleCard.hover();
  await expect(moduleCard).toHaveCSS('box-shadow', /rgba/); // Shadow applied on hover
});
```

### 5. Data Consistency Tests

#### FIN-013: Cross-Module Data Validation
```typescript
test('Dashboard statistics match module data', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Mock consistent data across modules
  const mockExpenses = generateMockExpenses(25);
  const mockInvoices = generateMockInvoices(15);

  await page.route('/expenses*', route => route.fulfill({
    json: { expenses: mockExpenses, total: 25 }
  }));

  await page.route('/invoices*', route => route.fulfill({
    json: { invoices: mockInvoices, total: 15 }
  }));

  await financePage.goto();

  // Navigate to Expenses module
  await financePage.clickModule('Expenses');
  await expect(page).toHaveURL('/app/expenses');

  // Verify expense count matches dashboard
  await expect(page.locator('[data-testid="expense-count"]')).toHaveText('25');

  // Return to dashboard
  await page.goto('/app/finance');

  // Navigate to Billing module
  await financePage.clickModule('Billing');
  await expect(page).toHaveURL('/app/billing');

  // Verify invoice count matches dashboard
  await expect(page.locator('[data-testid="invoice-count"]')).toHaveText('15');
});
```

#### FIN-014: Real-time Data Updates
```typescript
test('Dashboard updates with real-time data changes', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Initial data
  await page.route('/expenses*', route => route.fulfill({
    json: { expenses: generateMockExpenses(10), total: 10 }
  }));

  await financePage.goto();
  await financePage.expectStatistics({ totalExpenses: 10 });

  // Simulate data change (e.g., new expense created)
  await page.route('/expenses*', route => route.fulfill({
    json: { expenses: generateMockExpenses(11), total: 11 }
  }));

  // Trigger data refresh (simulating real-time update)
  await page.reload();
  await financePage.expectStatistics({ totalExpenses: 11 });
});
```

### 6. Error Handling Tests

#### FIN-015: Data Loading Errors
```typescript
test('Handles data loading errors gracefully', async ({ page }) => {
  const financePage = new FinancePage(page);

  // Mock expense loading failure
  await page.route('/expenses*', route => route.fulfill({
    status: 500,
    json: { error: 'Database connection failed' }
  }));

  // Mock invoice loading success
  await page.route('/invoices*', route => route.fulfill({
    json: { invoices: generateMockInvoices(5), total: 5 }
  }));

  await financePage.goto();

  // Verify partial data display
  await financePage.expectStatistics({ totalExpenses: 0, pendingInvoices: 1 });
  await expect(page.locator('.toast-error')).toContainText('Failed to load');

  // Verify dashboard remains functional
  await expect(page.locator('h1')).toBeVisible();
  await financePage.expectQuickActionVisible('expense', true);
});
```

#### FIN-016: Navigation Error Handling
```typescript
test('Handles navigation errors appropriately', async ({ page }) => {
  const financePage = new FinancePage(page);
  await financePage.goto();

  // Attempt navigation to non-existent module
  await page.evaluate(() => {
    window.history.pushState({}, '', '/app/nonexistent');
  });

  // Should redirect or show error
  await expect(page.locator('.error-page')).toBeVisible();
  // OR
  await expect(page).toHaveURL('/app/finance'); // Redirect to dashboard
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
    },
    {
      name: 'tablet',
      use: { ...devices['iPad'] }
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
// mock-data.ts
export function generateMockExpenses(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `exp-${i + 1}`,
    description: `Expense ${i + 1}`,
    merchant: `Vendor ${i % 5}`,
    category: ['Office', 'Travel', 'Software', 'Marketing'][i % 4],
    amount: Math.random() * 1000 + 50,
    date: new Date(Date.now() - (i * 86400000)).toISOString()
  }));
}

export function generateMockInvoices(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `inv-${i + 1}`,
    status: i < 3 ? 'Draft' : 'Paid',
    total: Math.random() * 5000 + 500,
    paidAt: i >= 3 ? new Date(Date.now() - (i * 86400000)).toISOString() : null
  }));
}
```

## CI/CD Integration

### GitHub Actions Workflow
```yaml
# .github/workflows/finance-tests.yml
name: Finance Hub Tests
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
      - run: npm run test:finance
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: finance-test-results
          path: test-results/
```

## Test Maintenance

### Flaky Test Handling
```typescript
// Retry configuration for data-dependent tests
test('Dashboard statistics update', async ({ page }) => {
  await expect(async () => {
    const financePage = new FinancePage(page);
    await financePage.goto();

    // Wait for data to load
    await page.waitForSelector('[data-testid="total-expenses"]');

    await financePage.expectStatistics({ totalExpenses: 25 });
  }).toPass({
    intervals: [1_000, 2_000, 5_000],
    timeout: 30_000
  });
});
```

### Visual Regression Testing
```typescript
test('Dashboard visual regression', async ({ page }) => {
  const financePage = new FinancePage(page);
  await financePage.goto();

  // Take screenshot of dashboard
  await expect(page.locator('[data-testid="finance-dashboard"]')).toHaveScreenshot(
    'finance-dashboard.png',
    { threshold: 0.1 }
  );
});
```

## Performance Benchmarks

### Target Metrics
- **Page Load Time**: < 3 seconds
- **Data Load Time**: < 2 seconds for hooks
- **Navigation Time**: < 500ms for SPA routing
- **Memory Usage**: < 150MB for dashboard
- **Bundle Size**: < 500KB for finance components

### Performance Monitoring
```typescript
test('Performance monitoring', async ({ page }) => {
  const client = await page.context().newCDPSession(page);

  await client.send('Performance.enable');

  const financePage = new FinancePage(page);
  await financePage.goto();

  const metrics = await client.send('Performance.getMetrics');

  // Monitor Core Web Vitals
  const lcp = metrics.metrics.find(m => m.name === 'LargestContentfulPaint');
  const fid = metrics.metrics.find(m => m.name === 'FirstInputDelay');

  expect(lcp.value).toBeLessThan(2500); // LCP < 2.5s
  expect(fid.value).toBeLessThan(100);  // FID < 100ms

  // Monitor custom metrics
  const navigationTime = await page.evaluate(() => {
    const navEntries = performance.getEntriesByType('navigation');
    return navEntries[0]?.loadEventEnd - navEntries[0]?.fetchStart;
  });

  expect(navigationTime).toBeLessThan(3000); // Page load < 3s
});
```

## Success Criteria

### Test Coverage
- **Critical Paths**: 100% coverage (dashboard loading, navigation, permissions)
- **Happy Paths**: 100% coverage (normal user workflows)
- **Error Paths**: 90% coverage (data loading failures, navigation errors)
- **Edge Cases**: 80% coverage (empty states, large datasets, permission boundaries)

### Quality Gates
- All high-priority tests passing
- Permission enforcement verified across all user roles
- Data consistency maintained between dashboard and modules
- Navigation working correctly for all authorized modules
- Responsive design functional across all screen sizes

### Maintenance Metrics
- Test execution time < 12 minutes
- Flaky test rate < 3%
- Test code coverage > 85%
- Performance benchmarks maintained