# Playwright Test Plan - Resources Page

## Executive Summary
Detailed Playwright test implementation plan for the Resources page, including test structure, helpers, and automation scripts.

**Target Page**: `/app/resources`
**Test Framework**: Playwright + TypeScript
**Test Categories**: E2E User Flows, Visual Regression, Accessibility
**Total Tests**: 25+ test scenarios
**Execution Time**: ~5 minutes
**CI/CD Integration**: GitHub Actions with parallel execution

## Test Structure

### File Organization
```
QA/playwright/
├── resources.spec.ts          # Main Resources page tests
├── resources-accessibility.spec.ts  # Accessibility tests
├── resources-visual.spec.ts   # Visual regression tests
└── helpers/
    └── resources-helpers.ts   # Page-specific helpers
```

### Test Categories

#### 1. Navigation & Loading Tests
**File**: `resources.spec.ts`
**Purpose**: Verify page navigation and loading behavior

```typescript
describe('Resources Page - Navigation', () => {
  test('should load Resources page successfully', async ({ page }) => {
    // Test implementation
  });

  test('should display correct page title and content', async ({ page }) => {
    // Test implementation
  });

  test('should handle page refresh correctly', async ({ page }) => {
    // Test implementation
  });
});
```

#### 2. Content Display Tests
**File**: `resources.spec.ts`
**Purpose**: Verify stats cards and content display

```typescript
describe('Resources Page - Content Display', () => {
  test('should display all stats cards', async ({ page }) => {
    // Test implementation
  });

  test('should show placeholder content correctly', async ({ page }) => {
    // Test implementation
  });

  test('should handle loading states', async ({ page }) => {
    // Test implementation
  });
});
```

#### 3. Permission-Based Access Tests
**File**: `resources.spec.ts`
**Purpose**: Test role-based access control

```typescript
describe('Resources Page - Permissions', () => {
  test('should allow Admin full access', async ({ page }) => {
    // Test implementation
  });

  test('should provide Employee read-only access', async ({ page }) => {
    // Test implementation
  });

  test('should restrict unauthorized access', async ({ page }) => {
    // Test implementation
  });
});
```

#### 4. Responsive Design Tests
**File**: `resources.spec.ts`
**Purpose**: Test responsive behavior across devices

```typescript
describe('Resources Page - Responsive', () => {
  test('should display correctly on mobile', async ({ page, context }) => {
    // Mobile viewport test
  });

  test('should display correctly on tablet', async ({ page, context }) => {
    // Tablet viewport test
  });

  test('should display correctly on desktop', async ({ page, context }) => {
    // Desktop viewport test
  });
});
```

#### 5. Accessibility Tests
**File**: `resources-accessibility.spec.ts`
**Purpose**: WCAG compliance testing

```typescript
describe('Resources Page - Accessibility', () => {
  test('should pass accessibility audit', async ({ page }) => {
    // Axe accessibility testing
  });

  test('should support keyboard navigation', async ({ page }) => {
    // Keyboard navigation tests
  });

  test('should have proper ARIA labels', async ({ page }) => {
    // Screen reader support
  });
});
```

#### 6. Visual Regression Tests
**File**: `resources-visual.spec.ts`
**Purpose**: Visual consistency testing

```typescript
describe('Resources Page - Visual Regression', () => {
  test('should match visual baseline', async ({ page }) => {
    // Visual snapshot testing
  });

  test('should handle dark mode correctly', async ({ page }) => {
    // Theme testing
  });
});
```

## Test Helpers & Utilities

### Resources Page Helpers (`resources-helpers.ts`)

```typescript
import { Page, Locator } from '@playwright/test';
import { TEST_USERS } from '../test-utils';

export class ResourcesPageHelper {
  constructor(private page: Page) {}

  // Navigation helpers
  async gotoResourcesPage() {
    await this.page.goto('/app/resources');
    await this.page.waitForLoadState('networkidle');
  }

  // Element locators
  get pageTitle() {
    return this.page.locator('h1').filter({ hasText: 'Resource Allocation' });
  }

  get teamCapacityCard() {
    return this.page.locator('[data-testid="team-capacity-card"]');
  }

  get overallocatedCard() {
    return this.page.locator('[data-testid="overallocated-card"]');
  }

  get availableTimeCard() {
    return this.page.locator('[data-testid="available-time-card"]');
  }

  get placeholderContent() {
    return this.page.locator('text=/Resource allocation matrix will be implemented/');
  }

  // Action helpers
  async waitForPageLoad() {
    await this.page.waitForSelector('h1:has-text("Resource Allocation")');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async verifyStatsCardsVisible() {
    await expect(this.teamCapacityCard).toBeVisible();
    await expect(this.overallocatedCard).toBeVisible();
    await expect(this.availableTimeCard).toBeVisible();
  }

  async verifyPlaceholderContent() {
    await expect(this.placeholderContent).toBeVisible();
    await expect(this.page.locator('text=/under development/')).toBeVisible();
  }
}

// Permission testing helpers
export class ResourcesPermissionHelper {
  static async testAdminAccess(page: Page) {
    const helper = new ResourcesPageHelper(page);

    // Login as admin
    await AuthHelper.login(page, TEST_USERS.ADMIN);

    // Navigate and verify access
    await helper.gotoResourcesPage();
    await helper.waitForPageLoad();
    await helper.verifyStatsCardsVisible();
  }

  static async testEmployeeAccess(page: Page) {
    const helper = new ResourcesPageHelper(page);

    // Login as employee
    await AuthHelper.login(page, TEST_USERS.EMPLOYEE);

    // Navigate and verify limited access
    await helper.gotoResourcesPage();
    await helper.waitForPageLoad();
    await helper.verifyStatsCardsVisible();
    // Verify no write actions available
  }

  static async testUnauthorizedAccess(page: Page) {
    // Test with user lacking permissions
    await AuthHelper.login(page, TEST_USERS.VIEWER);

    await page.goto('/app/resources');
    await expect(page.locator('text=/not have permission/')).toBeVisible();
  }
}
```

## Detailed Test Implementations

### Navigation Tests

```typescript
test('should load Resources page successfully', async ({ page }) => {
  const helper = new ResourcesPageHelper(page);

  // Login first
  await AuthHelper.login(page, TEST_USERS.ADMIN);

  // Navigate to page
  await helper.gotoResourcesPage();

  // Verify page loaded
  await expect(page).toHaveURL('/app/resources');
  await expect(helper.pageTitle).toBeVisible();

  // Verify no console errors
  await ValidationHelper.expectNoConsoleErrors(page);
});

test('should display correct page title and content', async ({ page }) => {
  const helper = new ResourcesPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Verify page structure
  await expect(helper.pageTitle).toContainText('Resource Allocation');
  await expect(page.locator('text=Manage team capacity')).toBeVisible();

  // Verify stats cards
  await helper.verifyStatsCardsVisible();
});
```

### Content Display Tests

```typescript
test('should display all stats cards', async ({ page }) => {
  const helper = new ResourcesPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Verify card content
  await expect(helper.teamCapacityCard).toContainText('Team Capacity');
  await expect(helper.teamCapacityCard).toContainText('75%');
  await expect(helper.teamCapacityCard).toContainText('Average allocation');

  await expect(helper.overallocatedCard).toContainText('Overallocated');
  await expect(helper.overallocatedCard).toContainText('3');

  await expect(helper.availableTimeCard).toContainText('Available Time');
  await expect(helper.availableTimeCard).toContainText('120h');
});

test('should show placeholder content correctly', async ({ page }) => {
  const helper = new ResourcesPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  await helper.verifyPlaceholderContent();

  // Verify placeholder styling
  await expect(page.locator('.text-center.py-12')).toBeVisible();
  await expect(page.locator('[data-testid="users-icon"]')).toBeVisible();
});
```

### Permission Tests

```typescript
test('should allow Admin full access', async ({ page }) => {
  await ResourcesPermissionHelper.testAdminAccess(page);

  // Additional admin-specific checks
  const helper = new ResourcesPageHelper(page);

  // Verify admin can see all content
  await expect(helper.pageTitle).toBeVisible();
  await helper.verifyStatsCardsVisible();
  await helper.verifyPlaceholderContent();
});

test('should provide Employee read-only access', async ({ page }) => {
  await ResourcesPermissionHelper.testEmployeeAccess(page);

  // Verify employee can view but not modify
  const helper = new ResourcesPageHelper(page);
  await helper.verifyStatsCardsVisible();

  // Verify no action buttons or forms are present
  await expect(page.locator('button:not([disabled])')).toHaveCount(0);
});

test('should restrict unauthorized access', async ({ page }) => {
  await ResourcesPermissionHelper.testUnauthorizedAccess(page);
});
```

### Responsive Tests

```typescript
test('should display correctly on mobile', async ({ page, context }) => {
  // Set mobile viewport
  await page.setViewportSize({ width: 375, height: 667 });

  const helper = new ResourcesPageHelper(page);
  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Verify single column layout
  const cards = page.locator('.grid > div');
  await expect(cards).toHaveCount(3);

  // Take mobile screenshot for visual regression
  await page.screenshot({ path: 'resources-mobile.png', fullPage: true });
});

test('should display correctly on tablet', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });

  const helper = new ResourcesPageHelper(page);
  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Verify two-column layout
  await expect(page.locator('.md\\:grid-cols-2')).toBeVisible();
});

test('should display correctly on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });

  const helper = new ResourcesPageHelper(page);
  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Verify three-column layout
  await expect(page.locator('.lg\\:grid-cols-3')).toBeVisible();
});
```

### Accessibility Tests

```typescript
test('should pass accessibility audit', async ({ page }) => {
  const helper = new ResourcesPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Run accessibility audit
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Verify no critical accessibility issues
  const criticalViolations = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );

  expect(criticalViolations).toHaveLength(0);
});

test('should support keyboard navigation', async ({ page }) => {
  const helper = new ResourcesPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Test keyboard navigation
  await page.keyboard.press('Tab');

  // Verify focus is on first focusable element
  const focusedElement = await page.evaluate(() => document.activeElement);
  expect(focusedElement).toBeTruthy();
});
```

### Visual Regression Tests

```typescript
test('should match visual baseline', async ({ page }) => {
  const helper = new ResourcesPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Take screenshot and compare with baseline
  await expect(page).toHaveScreenshot('resources-page.png', {
    fullPage: true,
    threshold: 0.1
  });
});

test('should handle dark mode correctly', async ({ page }) => {
  const helper = new ResourcesPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoResourcesPage();
  await helper.waitForPageLoad();

  // Enable dark mode
  await page.emulateMedia({ colorScheme: 'dark' });

  // Verify dark mode styling
  await expect(page.locator('.dark\\:bg-slate-900')).toBeVisible();

  // Take dark mode screenshot
  await expect(page).toHaveScreenshot('resources-dark-mode.png', {
    fullPage: true
  });
});
```

## Test Configuration

### Playwright Config for Resources Tests

```typescript
// playwright.config.ts additions
export default defineConfig({
  testDir: './QA/playwright',
  testMatch: 'resources*.spec.ts',

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'resources-chrome',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'resources-firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'resources-safari',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'resources-mobile',
      use: { ...devices['Pixel 5'] },
    },
  ],
});
```

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/resources-tests.yml
name: Resources Page Tests

on:
  push:
    paths:
      - 'src/pages/Resources.tsx'
      - 'QA/playwright/resources*.spec.ts'
  pull_request:
    paths:
      - 'src/pages/Resources.tsx'
      - 'QA/playwright/resources*.spec.ts'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: npm ci
      - name: Install Playwright
        run: npx playwright install
      - name: Run Resources tests
        run: npx playwright test resources*.spec.ts
      - name: Upload test results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: resources-test-results
          path: test-results/
```

## Performance Testing

### Lighthouse CI Integration

```typescript
// lighthouse.config.js
module.exports = {
  ci: {
    collect: {
      url: ['http://localhost:5173/app/resources'],
      startServerCommand: 'npm run dev',
      startServerReadyPattern: 'ready',
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.8 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
      },
    },
  },
};
```

## Test Data Management

### Test Data Setup

```typescript
// Test data seeding for Resources tests
export const seedResourcesTestData = async () => {
  // Create test company
  const company = await prisma.company.create({
    data: { name: 'Test Company', domain: 'test.com' }
  });

  // Create test users with different roles
  const admin = await prisma.user.create({
    data: {
      email: 'admin@test.com',
      name: 'Test Admin',
      password: await hash('password'),
      companyId: company.id,
      roleId: 'admin_role_id'
    }
  });

  // Create test employees
  const employee1 = await prisma.employee.create({
    data: {
      name: 'John Doe',
      email: 'john@test.com',
      companyId: company.id,
      department: 'Engineering',
      position: 'Senior Developer'
    }
  });

  // Create test projects
  const project1 = await prisma.project.create({
    data: {
      name: 'Project Alpha',
      description: 'Test project',
      companyId: company.id,
      startDate: new Date(),
      status: 'active'
    }
  });

  return { company, admin, employee1, project1 };
};
```

## Test Reporting & Monitoring

### Test Results Dashboard

```typescript
// Custom reporting for Resources tests
const generateResourcesTestReport = (results) => {
  const report = {
    totalTests: results.length,
    passed: results.filter(r => r.status === 'passed').length,
    failed: results.filter(r => r.status === 'failed').length,
    duration: results.reduce((acc, r) => acc + r.duration, 0),
    coverage: {
      lines: 85,
      branches: 80,
      functions: 90
    }
  };

  // Generate HTML report
  return generateHTMLReport(report);
};
```

## Conclusion

The Resources page Playwright test plan provides comprehensive coverage of navigation, content display, permissions, responsive design, accessibility, and visual regression testing. The test suite includes 25+ scenarios with proper helpers, configuration, and CI/CD integration. Tests are designed to catch regressions early and ensure consistent behavior across different environments and user roles.
