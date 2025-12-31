# Playwright Test Plan - People Page

## Overview
Automated end-to-end test suite for the People page (HR Hub) using Playwright. Tests cover page functionality, navigation, data display, role-based access, and cross-browser compatibility.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── people/
│   │   ├── people.spec.ts              # Main test suite
│   │   ├── people-navigation.spec.ts   # Navigation tests
│   │   ├── people-rbac.spec.ts         # Role-based access tests
│   │   ├── people-responsive.spec.ts   # Responsive design tests
│   │   └── people-performance.spec.ts  # Performance tests
│   └── shared/
│       ├── fixtures.ts                 # Test data and utilities
│       ├── authentication.ts           # Auth helpers
│       └── api-mocks.ts               # API mocking utilities
```

## Test Configuration

### Playwright Config
```typescript
// playwright.config.ts
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: 2,
  workers: 4,

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 12'] } },
  ],
});
```

## Core Test Suite (people.spec.ts)

### Basic Page Loading Tests

#### Test: Page Loads Successfully
```typescript
test('People page loads successfully', async ({ page }) => {
  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  // Verify page title and basic structure
  await expect(page.locator('h1')).toContainText('People Hub');
  await expect(page.locator('text=Complete workforce management')).toBeVisible();

  // Verify key elements are present
  await expect(page.locator('[data-testid="stats-cards"]')).toBeVisible();
  await expect(page.locator('[data-testid="quick-actions"]')).toBeVisible();
  await expect(page.locator('[data-testid="module-grid"]')).toBeVisible();
});
```

#### Test: Statistics Display Correctly
```typescript
test('Statistics display with data', async ({ page }) => {
  await loginAsUser(page, 'admin');
  await mockEmployeeData(page);

  await page.goto('/app/people');

  // Verify statistics badges
  await expect(page.locator('[data-testid="total-employees"]')).toContainText(/\d+/);
  await expect(page.locator('[data-testid="pending-leave"]')).toContainText(/\d+/);

  // Verify statistics cards
  await expect(page.locator('[data-testid="employees-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="leave-requests-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="hours-card"]')).toBeVisible();
  await expect(page.locator('[data-testid="approvals-card"]')).toBeVisible();
});
```

### Navigation Tests (people-navigation.spec.ts)

#### Test: Quick Actions Navigation
```typescript
test('Quick actions navigate correctly', async ({ page }) => {
  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  // Test Add Employee action
  await page.locator('[data-testid="add-employee-btn"]').click();
  await expect(page).toHaveURL(/\/app\/employees/);
  await page.goBack();

  // Test Log Time action
  await page.locator('[data-testid="log-time-btn"]').click();
  await expect(page).toHaveURL(/\/app\/time-tracking/);
  await page.goBack();

  // Test Approve Requests action
  await page.locator('[data-testid="approve-requests-btn"]').click();
  await expect(page).toHaveURL(/\/app\/leave/);
});
```

#### Test: Module Navigation
```typescript
test('Module cards navigate to correct pages', async ({ page }) => {
  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  const modules = [
    { selector: '[data-testid="employee-management"]', url: '/app/employees' },
    { selector: '[data-testid="time-tracking"]', url: '/app/time-tracking' },
    { selector: '[data-testid="leave-management"]', url: '/app/leave' },
    { selector: '[data-testid="payroll"]', url: '/app/payroll' },
    { selector: '[data-testid="work-tracking"]', url: '/app/work-tracking' },
  ];

  for (const module of modules) {
    await page.locator(module.selector).click();
    await expect(page).toHaveURL(new RegExp(module.url));
    await page.goBack();
  }
});
```

## Role-Based Access Tests (people-rbac.spec.ts)

### Test: SuperAdmin Full Access
```typescript
test('SuperAdmin has full access', async ({ page }) => {
  await loginAsUser(page, 'superadmin');
  await page.goto('/app/people');

  // Verify all elements are visible
  await expect(page.locator('[data-testid="add-employee-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="approve-requests-btn"]')).toBeVisible();

  // Verify all modules are accessible
  const allModules = page.locator('[data-testid="module-card"]');
  await expect(allModules).toHaveCount(5);
});
```

### Test: Employee Restricted Access
```typescript
test('Employee has restricted access', async ({ page }) => {
  await loginAsUser(page, 'employee');
  await page.goto('/app/people');

  // Verify limited quick actions
  await expect(page.locator('[data-testid="add-employee-btn"]')).not.toBeVisible();
  await expect(page.locator('[data-testid="log-time-btn"]')).toBeVisible();

  // Verify limited module access
  await expect(page.locator('[data-testid="payroll"]')).not.toBeVisible();
  await expect(page.locator('[data-testid="work-tracking"]')).not.toBeVisible();
});
```

### Test: HR Manager Access
```typescript
test('HR Manager has appropriate access', async ({ page }) => {
  await loginAsUser(page, 'hrmanager');
  await page.goto('/app/people');

  // Verify HR-specific actions available
  await expect(page.locator('[data-testid="add-employee-btn"]')).toBeVisible();
  await expect(page.locator('[data-testid="approve-requests-btn"]')).toBeVisible();

  // Verify all HR modules visible
  await expect(page.locator('[data-testid="employee-management"]')).toBeVisible();
  await expect(page.locator('[data-testid="leave-management"]')).toBeVisible();
});
```

## Responsive Design Tests (people-responsive.spec.ts)

### Test: Desktop Layout
```typescript
test('Desktop layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  // Verify 4-column stats grid
  const statsGrid = page.locator('[data-testid="stats-grid"]');
  await expect(statsGrid).toHaveCSS('grid-template-columns', /repeat\(4,/);

  // Verify 3-column module grid
  const moduleGrid = page.locator('[data-testid="module-grid"]');
  await expect(moduleGrid).toHaveCSS('grid-template-columns', /repeat\(3,/);
});
```

### Test: Mobile Layout
```typescript
test('Mobile layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  // Verify single column layout
  const statsGrid = page.locator('[data-testid="stats-grid"]');
  await expect(statsGrid).toHaveCSS('grid-template-columns', '1fr');

  // Verify stacked header
  const header = page.locator('[data-testid="page-header"]');
  await expect(header).toHaveCSS('flex-direction', 'column');
});
```

## Performance Tests (people-performance.spec.ts)

### Test: Page Load Performance
```typescript
test('Page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  // Wait for critical content
  await page.waitForSelector('[data-testid="stats-cards"]');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 seconds budget
});
```

### Test: Real-time Updates
```typescript
test('Real-time data updates work', async ({ page, context }) => {
  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  // Get initial count
  const initialCount = await page.locator('[data-testid="pending-leave"]').textContent();

  // Simulate real-time update via API mock
  await mockRealtimeUpdate(page, 'leave:created', {
    employeeId: 'test-employee',
    type: 'Vacation',
    status: 'Pending'
  });

  // Verify count updated
  await expect(page.locator('[data-testid="pending-leave"]')).not.toContainText(initialCount);
});
```

## API Mocking and Test Data

### Mock Employee Data
```typescript
// fixtures.ts
export const mockEmployeeData = {
  employees: [
    {
      id: '1',
      name: 'John Doe',
      email: 'john@example.com',
      role: 'Employee',
      department: 'Engineering',
      position: 'Developer',
      status: 'Active'
    },
    // ... more employees
  ],
  leaveRequests: [
    {
      id: '1',
      employeeId: '1',
      employeeName: 'John Doe',
      type: 'Vacation',
      status: 'Pending',
      startDate: '2024-01-15',
      endDate: '2024-01-20',
      days: 5
    },
    // ... more leave requests
  ]
};
```

### API Mocking Utilities
```typescript
// api-mocks.ts
export async function mockEmployeeAPI(page: Page) {
  await page.route('/api/employees', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockEmployeeData)
    });
  });
}

export async function mockRealtimeUpdate(page: Page, event: string, data: any) {
  // Simulate WebSocket message
  await page.evaluate(({ event, data }) => {
    window.postMessage({ type: 'realtime', event, data }, '*');
  }, { event, data });
}
```

## Authentication Helpers

### Login Utility
```typescript
// authentication.ts
export async function loginAsUser(page: Page, role: string) {
  const credentials = {
    superadmin: { email: 'admin@example.com', password: 'admin123' },
    admin: { email: 'admin@example.com', password: 'admin123' },
    hrmanager: { email: 'hr@example.com', password: 'hr123' },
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

### CI/CD Integration
```yaml
# .github/workflows/e2e.yml
name: E2E Tests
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
      - run: npm run build
      - run: npx playwright install
      - run: npx playwright test --project=chromium
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-results
          path: test-results/
```

### Parallel Execution
- **Workers**: 4 parallel workers for faster execution
- **Sharding**: Tests distributed across multiple machines in CI
- **Isolation**: Each test runs in isolated browser context

### Reporting and Monitoring
- **HTML Reports**: Detailed test reports with screenshots
- **Allure Reports**: Rich test reporting with history
- **Slack Integration**: Failure notifications
- **Performance Monitoring**: Load time tracking

## Test Maintenance

### Page Object Model
```typescript
// page-objects/PeoplePage.ts
export class PeoplePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto('/app/people');
  }

  async getEmployeeCount() {
    return this.page.locator('[data-testid="total-employees"]').textContent();
  }

  async clickAddEmployee() {
    await this.page.locator('[data-testid="add-employee-btn"]').click();
  }

  // ... more methods
}
```

### Test Data Management
- **Dynamic Test Data**: Generated for each test run
- **Cleanup**: Automatic test data cleanup
- **Isolation**: Test data doesn't affect other tests
- **Versioning**: Test data versions with application changes

## Accessibility Testing

### Automated Accessibility Checks
```typescript
test('Page meets accessibility standards', async ({ page }) => {
  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  // Run axe accessibility checker
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});
```

### Keyboard Navigation Tests
```typescript
test('Keyboard navigation works', async ({ page }) => {
  await loginAsUser(page, 'admin');
  await page.goto('/app/people');

  // Tab through interactive elements
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('data-testid', 'add-employee-btn');

  // Activate with Enter
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/app\/employees/);
});
```

## Success Metrics

### Test Coverage Goals
- **Line Coverage**: > 80% of People page components
- **Branch Coverage**: > 75% for conditional logic
- **Function Coverage**: > 90% of exported functions

### Performance Benchmarks
- **Test Execution Time**: < 10 minutes for full suite
- **Flakiness Rate**: < 5% test failures due to flakiness
- **CI Pipeline Time**: < 15 minutes total

### Quality Gates
- **Zero Critical Failures**: All critical tests must pass
- **< 5% Test Failures**: Acceptable failure rate for non-critical tests
- **Accessibility Score**: > 95% axe accessibility compliance
- **Performance Budget**: All performance tests within budget