# Bank Feeds - Playwright Test Plan

## Overview
Automated end-to-end test suite for Bank Feeds functionality using Playwright, focusing on critical user workflows, data integrity, and cross-browser compatibility.

## Test Architecture

### Test Structure
```
tests/
├── bankfeeds/
│   ├── bankfeeds.spec.ts          # Main test suite
│   ├── bankfeeds-import.spec.ts   # CSV import tests
│   ├── bankfeeds-reconcile.spec.ts # Reconciliation tests
│   ├── bankfeeds-rules.spec.ts    # Rules display tests
│   ├── bankfeeds-security.spec.ts # Security/authorization tests
│   └── helpers/
│       ├── bankfeeds-helpers.ts   # Page object and utilities
│       ├── test-data.ts          # Test data generators
│       └── api-mocks.ts          # API mocking utilities
```

### Page Object Model
```typescript
// bankfeeds-helpers.ts
export class BankFeedsPage {
  constructor(private page: Page) {}

  // Navigation
  async goto() { /* ... */ }

  // Actions
  async uploadCSV(filePath: string) { /* ... */ }
  async filterByStatus(status: string) { /* ... */ }
  async matchTransaction(transactionId: string) { /* ... */ }
  async navigateToPage(pageNum: number) { /* ... */ }

  // Assertions
  async expectTransactionCount(count: number) { /* ... */ }
  async expectTransactionStatus(id: string, status: string) { /* ... */ }
  async expectRulesVisible() { /* ... */ }
}
```

## Test Suites

### 1. Core Functionality Tests

#### BF-001: Page Load & Display
```typescript
test('Bank Feeds page loads correctly', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);
  await bankFeedsPage.goto();

  // Verify page structure
  await expect(page.locator('h1')).toHaveText('Bank Feeds');
  await expect(page.locator('[data-testid="upload-csv-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="status-filter"]')).toBeVisible();

  // Verify table presence
  await expect(page.locator('table')).toBeVisible();
  await expect(page.locator('th').filter({ hasText: 'Date' })).toBeVisible();
  await expect(page.locator('th').filter({ hasText: 'Amount' })).toBeVisible();
});
```

#### BF-002: Empty State Display
```typescript
test('Empty state displays correctly', async ({ page }) => {
  // Mock empty API response
  await page.route('/bank/transactions*', route => route.fulfill({
    json: { transactions: [], pagination: { total: 0 } }
  }));

  const bankFeedsPage = new BankFeedsPage(page);
  await bankFeedsPage.goto();

  await expect(page.locator('text=No transactions')).toBeVisible();
  await expect(page.locator('table tbody tr')).toHaveCount(1); // Empty row
});
```

### 2. CSV Import Tests

#### BF-003: Successful CSV Upload
```typescript
test('CSV upload works correctly', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Mock successful upload
  await page.route('**/bank/import', route => route.fulfill({
    json: { success: true, imported: 10 }
  }));

  // Mock data refresh
  await page.route('/bank/transactions*', route => route.fulfill({
    json: {
      transactions: generateMockTransactions(10),
      pagination: { total: 10 }
    }
  }));

  await bankFeedsPage.goto();
  await bankFeedsPage.uploadCSV('test-data/valid-transactions.csv');

  // Verify success message
  await expect(page.locator('.alert-success')).toHaveText('Import complete');

  // Verify data loaded
  await bankFeedsPage.expectTransactionCount(10);
});
```

#### BF-004: Invalid File Upload
```typescript
test('Invalid file type rejected', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  await bankFeedsPage.goto();

  // Try to upload non-CSV file
  await page.setInputFiles('input[type="file"]', 'test-data/invalid-file.txt');

  // Verify error handling
  await expect(page.locator('.alert-error')).toHaveText('Please upload a CSV file.');
});
```

#### BF-005: Large File Upload
```typescript
test('Large CSV upload performance', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Start performance measurement
  const startTime = Date.now();

  await page.route('**/bank/import', async route => {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    route.fulfill({ json: { success: true, imported: 5000 } });
  });

  await bankFeedsPage.goto();
  await bankFeedsPage.uploadCSV('test-data/large-transactions.csv');

  const endTime = Date.now();
  const uploadTime = endTime - startTime;

  // Verify reasonable performance
  expect(uploadTime).toBeLessThan(10000); // Less than 10 seconds
});
```

### 3. Reconciliation Tests

#### BF-006: Transaction Matching
```typescript
test('Transaction matching works', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Setup transaction with match button
  await page.route('/bank/transactions*', route => route.fulfill({
    json: {
      transactions: [{
        id: 'txn-123',
        description: 'Office Supplies',
        amount: -125.50,
        status: 'Unreconciled'
      }],
      pagination: { total: 1 }
    }
  }));

  // Mock match API
  await page.route('**/reconcile/suggest/txn-123', route => route.fulfill({
    json: [{ id: 'exp-456', confidence: 0.95 }]
  }));

  await page.route('**/reconcile/match', route => route.fulfill({
    json: { success: true }
  }));

  await bankFeedsPage.goto();
  await bankFeedsPage.matchTransaction('txn-123');

  // Verify status update
  await bankFeedsPage.expectTransactionStatus('txn-123', 'Matched');
});
```

#### BF-007: Transaction Unmatching
```typescript
test('Transaction unmatching works', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Setup matched transaction
  await page.route('/bank/transactions*', route => route.fulfill({
    json: {
      transactions: [{
        id: 'txn-123',
        status: 'Matched'
      }],
      pagination: { total: 1 }
    }
  }));

  await page.route('**/reconcile/unmatch', route => route.fulfill({
    json: { success: true }
  }));

  await bankFeedsPage.goto();

  // Click unmatch button
  await page.locator('[data-testid="unmatch-btn-txn-123"]').click();

  // Verify status change
  await bankFeedsPage.expectTransactionStatus('txn-123', 'Unreconciled');
});
```

#### BF-008: Match Without Suggestions
```typescript
test('No match suggestions handled', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Mock empty suggestions
  await page.route('**/reconcile/suggest/*', route => route.fulfill({
    json: []
  }));

  await bankFeedsPage.goto();
  await bankFeedsPage.matchTransaction('txn-123');

  // Verify error alert
  await expect(page.locator('.alert-error')).toHaveText('No suggestions found');
});
```

### 4. Filtering & Pagination Tests

#### BF-009: Status Filtering
```typescript
test('Status filtering works', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  await bankFeedsPage.goto();

  // Test "Unreconciled" filter
  await bankFeedsPage.filterByStatus('Unreconciled');
  await expect(page.url()).toContain('status=Unreconciled');

  // Test "Matched" filter
  await bankFeedsPage.filterByStatus('Matched');
  await expect(page.url()).toContain('status=Matched');

  // Test "All" filter
  await bankFeedsPage.filterByStatus('');
  await expect(page.url()).not.toContain('status=');
});
```

#### BF-010: Pagination Navigation
```typescript
test('Pagination works correctly', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Mock paginated data
  await page.route('/bank/transactions?page=1*', route => route.fulfill({
    json: {
      transactions: generateMockTransactions(50),
      pagination: { total: 150 }
    }
  }));

  await page.route('/bank/transactions?page=2*', route => route.fulfill({
    json: {
      transactions: generateMockTransactions(50, 50),
      pagination: { total: 150 }
    }
  }));

  await bankFeedsPage.goto();

  // Verify initial page
  await expect(page.locator('[data-testid="page-info"]')).toHaveText('Page 1 of 3');

  // Navigate to next page
  await page.locator('[data-testid="next-page"]').click();
  await expect(page.locator('[data-testid="page-info"]')).toHaveText('Page 2 of 3');

  // Navigate back
  await page.locator('[data-testid="prev-page"]').click();
  await expect(page.locator('[data-testid="page-info"]')).toHaveText('Page 1 of 3');
});
```

### 5. Rules Display Tests

#### BF-011: Rules Grid Display
```typescript
test('Rules display correctly', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Mock rules data
  await page.route('/bank/rules', route => route.fulfill({
    json: [
      { id: 'rule-1', priority: 1, matchText: 'Office Supplies', category: 'Office' },
      { id: 'rule-2', priority: 2, matchText: 'Travel', category: 'Travel' }
    ]
  }));

  await bankFeedsPage.goto();

  await bankFeedsPage.expectRulesVisible();

  // Verify rule content
  await expect(page.locator('[data-testid="rules-grid"]')).toContainText('Priority 1');
  await expect(page.locator('[data-testid="rules-grid"]')).toContainText('Match: Office Supplies');
  await expect(page.locator('[data-testid="rules-grid"]')).toContainText('Category: Office');
});
```

#### BF-012: Empty Rules State
```typescript
test('Empty rules state', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Mock empty rules
  await page.route('/bank/rules', route => route.fulfill({
    json: []
  }));

  await bankFeedsPage.goto();

  await expect(page.locator('[data-testid="rules-grid"]')).toContainText('No rules');
});
```

### 6. Security & Authorization Tests

#### BF-013: Permission-Based UI
```typescript
test('UI adapts to permissions', async ({ page }) => {
  // Mock user without import permission
  await page.evaluate(() => {
    window.localStorage.setItem('user', JSON.stringify({
      permissions: [] // No bank permissions
    }));
  });

  const bankFeedsPage = new BankFeedsPage(page);
  await bankFeedsPage.goto();

  // Upload button should be hidden
  await expect(page.locator('[data-testid="upload-csv-btn"]')).not.toBeVisible();

  // Match buttons should be hidden
  await expect(page.locator('[data-testid="match-btn"]')).toHaveCount(0);
});
```

#### BF-014: API Authorization
```typescript
test('API calls respect permissions', async ({ page }) => {
  const bankFeedsPage = new BankFeedsPage(page);

  // Mock unauthorized API response
  await page.route('**/bank/transactions*', route => route.fulfill({
    status: 403,
    json: { error: 'Forbidden' }
  }));

  await bankFeedsPage.goto();

  // Verify error handling
  await expect(page.locator('.error-message')).toContainText('Forbidden');
});
```

### 7. Performance Tests

#### BF-015: Page Load Performance
```typescript
test('Page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/app/bankfeeds');
  await page.waitForLoadState('networkidle');

  const loadTime = Date.now() - startTime;

  // Assert performance budget
  expect(loadTime).toBeLessThan(3000); // 3 seconds

  // Verify core elements render quickly
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('table')).toBeVisible();
});
```

#### BF-016: Large Dataset Handling
```typescript
test('Handles large datasets efficiently', async ({ page }) => {
  // Mock large dataset
  await page.route('/bank/transactions*', route => route.fulfill({
    json: {
      transactions: generateMockTransactions(1000),
      pagination: { total: 1000 }
    }
  }));

  const startTime = Date.now();

  await page.goto('/app/bankfeeds');
  await page.waitForSelector('table tbody tr:last-child');

  const renderTime = Date.now() - startTime;

  // Assert rendering performance
  expect(renderTime).toBeLessThan(5000); // 5 seconds

  // Verify pagination works with large data
  await expect(page.locator('[data-testid="page-info"]')).toContainText('Page 1 of 20');
});
```

### 8. Accessibility Tests

#### BF-017: Keyboard Navigation
```typescript
test('Keyboard navigation works', async ({ page }) => {
  await page.goto('/app/bankfeeds');

  // Focus on upload button
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-testid="upload-csv-btn"]')).toBeFocused();

  // Navigate to filter
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-testid="status-filter"]')).toBeFocused();

  // Test Enter key activation
  await page.keyboard.press('Enter');
  // Verify filter dropdown opens
});
```

#### BF-018: Screen Reader Support
```typescript
test('Screen reader compatibility', async ({ page }) => {
  await page.goto('/app/bankfeeds');

  // Check table accessibility
  const table = page.locator('table');
  await expect(table).toHaveAttribute('role', 'table');

  // Check table headers
  const headers = page.locator('th');
  for (const header of await headers.all()) {
    await expect(header).toHaveAttribute('scope', 'col');
  }

  // Check button labels
  await expect(page.locator('[data-testid="upload-csv-btn"]')).toHaveAccessibleName();
});
```

### 9. Cross-Browser Tests

#### BF-019: Browser Compatibility
```typescript
// Run on multiple browsers
test.describe('Cross-browser compatibility', () => {
  test('Chrome', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium');
    // Chrome-specific tests
    await page.goto('/app/bankfeeds');
    // Verify Chrome-specific behavior
  });

  test('Firefox', async ({ page, browserName }) => {
    test.skip(browserName !== 'firefox');
    // Firefox-specific tests
  });

  test('Safari', async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit');
    // Safari-specific tests
  });
});
```

### 10. Mobile Responsiveness Tests

#### BF-020: Mobile Layout
```typescript
test('Mobile responsive design', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE

  await page.goto('/app/bankfeeds');

  // Check mobile layout
  await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();

  // Test horizontal scroll for table
  const table = page.locator('table');
  const scrollWidth = await table.evaluate(el => el.scrollWidth);
  const clientWidth = await table.evaluate(el => el.clientWidth);

  expect(scrollWidth).toBeGreaterThan(clientWidth); // Table scrolls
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
    video: 'retain-on-failure'
  }
});
```

### Test Data Generators
```typescript
// test-data.ts
export function generateMockTransactions(count: number, offset = 0) {
  return Array.from({ length: count }, (_, i) => ({
    id: `txn-${offset + i}`,
    date: new Date(Date.now() - (i * 86400000)).toISOString(),
    description: `Transaction ${offset + i}`,
    amount: Math.random() * 1000 - 500,
    currency: 'USD',
    merchant: `Merchant ${i % 10}`,
    status: ['Unreconciled', 'Matched'][i % 2]
  }));
}
```

## CI/CD Integration

### GitHub Actions Workflow
```yaml
# .github/workflows/bankfeeds-tests.yml
name: Bank Feeds Tests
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
      - run: npm run test:bankfeeds
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-results
          path: test-results/
```

### Test Reporting
```typescript
// Custom reporter for detailed results
export default class BankFeedsReporter {
  onTestEnd(test, result) {
    if (result.status === 'failed') {
      // Send to monitoring system
      // Generate detailed failure reports
      // Capture screenshots/videos
    }
  }
}
```

## Test Maintenance

### Flaky Test Handling
```typescript
// Retry configuration for flaky tests
test('potentially flaky test', async ({ page }) => {
  await expect(async () => {
    // Test logic that might be flaky
    await page.reload();
    await expect(page.locator('.data')).toBeVisible();
  }).toPass({
    intervals: [1_000, 2_000, 5_000],
    timeout: 30_000
  });
});
```

### Visual Regression Testing
```typescript
test('visual regression', async ({ page }) => {
  await page.goto('/app/bankfeeds');

  // Take screenshot for comparison
  await expect(page).toHaveScreenshot('bankfeeds-page.png', {
    threshold: 0.1 // Allow 10% difference
  });
});
```

## Performance Benchmarks

### Target Metrics
- **Page Load Time**: < 3 seconds
- **API Response Time**: < 500ms
- **UI Responsiveness**: < 100ms for interactions
- **Memory Usage**: < 100MB for large datasets
- **Bundle Size**: < 500KB for JS assets

### Performance Monitoring
```typescript
test('performance monitoring', async ({ page }) => {
  const client = await page.context().newCDPSession(page);

  await client.send('Performance.enable');

  await page.goto('/app/bankfeeds');

  const metrics = await client.send('Performance.getMetrics');

  // Analyze Core Web Vitals
  const lcp = metrics.metrics.find(m => m.name === 'LargestContentfulPaint');
  const fid = metrics.metrics.find(m => m.name === 'FirstInputDelay');

  expect(lcp.value).toBeLessThan(2500); // LCP < 2.5s
  expect(fid.value).toBeLessThan(100);  // FID < 100ms
});
```

## Success Criteria

### Test Coverage
- **Critical Paths**: 100% coverage
- **Happy Paths**: 100% coverage
- **Error Paths**: 90% coverage
- **Edge Cases**: 75% coverage

### Quality Gates
- All critical tests passing
- No performance regressions
- Accessibility score > 90
- Cross-browser compatibility verified
- Security tests passing

### Maintenance Metrics
- Test execution time < 10 minutes
- Flaky test rate < 2%
- Test code coverage > 85%
