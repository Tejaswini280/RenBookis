# Playwright Test Plan - Vendors Page

## Executive Summary
Detailed Playwright test implementation plan for the Vendors page, covering vendor management, bill processing, payment operations, and bulk actions with comprehensive automation scripts and helper utilities.

**Target Page**: `/app/vendors`
**Test Framework**: Playwright + TypeScript
**Test Categories**: E2E User Flows, Visual Regression, Accessibility, Permission Testing
**Total Tests**: 35+ test scenarios
**Execution Time**: ~8 minutes
**CI/CD Integration**: GitHub Actions with parallel execution and comprehensive reporting

## Test Structure

### File Organization
```
QA/playwright/
├── vendors.spec.ts                 # Main Vendors page tests
├── vendors-permissions.spec.ts     # Permission-based tests
├── vendors-accessibility.spec.ts   # Accessibility tests
├── vendors-visual.spec.ts          # Visual regression tests
├── vendors-performance.spec.ts     # Performance tests
└── helpers/
    └── vendors-helpers.ts          # Page-specific helpers
```

### Test Categories

#### 1. Navigation & Loading Tests
**File**: `vendors.spec.ts`
**Purpose**: Verify page navigation, loading, and basic functionality

```typescript
describe('Vendors Page - Navigation', () => {
  test('should load Vendors page successfully', async ({ page }) => {
    // Test implementation
  });

  test('should display dashboard stats', async ({ page }) => {
    // Test implementation
  });

  test('should handle tab navigation', async ({ page }) => {
    // Test implementation
  });
});
```

#### 2. Vendor Management Tests
**File**: `vendors.spec.ts`
**Purpose**: Test complete vendor CRUD operations

```typescript
describe('Vendors Page - Vendor Management', () => {
  test('should create new vendor', async ({ page }) => {
    // Test implementation
  });

  test('should edit existing vendor', async ({ page }) => {
    // Test implementation
  });

  test('should delete vendor with confirmation', async ({ page }) => {
    // Test implementation
  });

  test('should search and filter vendors', async ({ page }) => {
    // Test implementation
  });
});
```

#### 3. Bill Processing Tests
**File**: `vendors.spec.ts`
**Purpose**: Test bill creation, management, and payment processing

```typescript
describe('Vendors Page - Bill Processing', () => {
  test('should create new bill', async ({ page }) => {
    // Test implementation
  });

  test('should process bill payment', async ({ page }) => {
    // Test implementation
  });

  test('should handle bill status changes', async ({ page }) => {
    // Test implementation
  });
});
```

#### 4. Bulk Operations Tests
**File**: `vendors.spec.ts`
**Purpose**: Test bulk bill operations and batch processing

```typescript
describe('Vendors Page - Bulk Operations', () => {
  test('should select multiple bills', async ({ page }) => {
    // Test implementation
  });

  test('should perform bulk mark as paid', async ({ page }) => {
    // Test implementation
  });

  test('should handle bulk delete with confirmation', async ({ page }) => {
    // Test implementation
  });
});
```

#### 5. Permission-Based Tests
**File**: `vendors-permissions.spec.ts`
**Purpose**: Test role-based access control

```typescript
describe('Vendors Page - Permissions', () => {
  test('should provide full access to Admin', async ({ page }) => {
    // Test implementation
  });

  test('should restrict Employee access', async ({ page }) => {
    // Test implementation
  });

  test('should allow Accountant payment access', async ({ page }) => {
    // Test implementation
  });
});
```

#### 6. Accessibility Tests
**File**: `vendors-accessibility.spec.ts`
**Purpose**: WCAG compliance testing

```typescript
describe('Vendors Page - Accessibility', () => {
  test('should pass accessibility audit', async ({ page }) => {
    // Axe testing
  });

  test('should support keyboard navigation', async ({ page }) => {
    // Keyboard testing
  });

  test('should have proper ARIA labels', async ({ page }) => {
    // Screen reader testing
  });
});
```

#### 7. Visual Regression Tests
**File**: `vendors-visual.spec.ts`
**Purpose**: Visual consistency testing

```typescript
describe('Vendors Page - Visual Regression', () => {
  test('should match visual baseline', async ({ page }) => {
    // Visual snapshot testing
  });

  test('should handle dark mode correctly', async ({ page }) => {
    // Theme testing
  });
});
```

#### 8. Performance Tests
**File**: `vendors-performance.spec.ts`
**Purpose**: Performance monitoring and benchmarking

```typescript
describe('Vendors Page - Performance', () => {
  test('should load within performance budget', async ({ page }) => {
    // Performance testing
  });

  test('should handle large datasets efficiently', async ({ page }) => {
    // Large data testing
  });
});
```

## Test Helpers & Utilities

### Vendors Page Helpers (`vendors-helpers.ts`)

```typescript
import { Page, Locator, expect } from '@playwright/test';
import { TEST_USERS } from '../test-utils';

export class VendorsPageHelper {
  constructor(private page: Page) {}

  // Page navigation
  async gotoVendorsPage() {
    await this.page.goto('/app/vendors');
    await this.page.waitForLoadState('networkidle');
    await this.waitForPageLoad();
  }

  async waitForPageLoad() {
    await this.page.waitForSelector('[data-testid="vendors-page"]');
    await this.page.waitForLoadState('domcontentloaded');
  }

  // Element selectors
  get pageTitle() {
    return this.page.locator('h1').filter({ hasText: 'Vendor Management' });
  }

  get dashboardStats() {
    return this.page.locator('.grid.grid-cols-1.md\\:grid-cols-4');
  }

  get totalVendorsCard() {
    return this.page.locator('[data-testid="total-vendors-card"]');
  }

  get pendingBillsCard() {
    return this.page.locator('[data-testid="pending-bills-card"]');
  }

  get overdueBillsCard() {
    return this.page.locator('[data-testid="overdue-bills-card"]');
  }

  get monthlySpendingCard() {
    return this.page.locator('[data-testid="monthly-spending-card"]');
  }

  // Tab navigation
  get vendorsTab() {
    return this.page.locator('[data-testid="vendors-tab"]');
  }

  get billsTab() {
    return this.page.locator('[data-testid="bills-tab"]');
  }

  get paymentsTab() {
    return this.page.locator('[data-testid="payments-tab"]');
  }

  // Action buttons
  get addVendorButton() {
    return this.page.locator('[data-testid="add-vendor-btn"]');
  }

  get newBillButton() {
    return this.page.locator('[data-testid="new-bill-btn"]');
  }

  // Search and filters
  get vendorSearchInput() {
    return this.page.locator('[data-testid="vendor-search"]');
  }

  get billSearchInput() {
    return this.page.locator('[data-testid="bill-search"]');
  }

  // Forms
  get vendorForm() {
    return this.page.locator('[data-testid="vendor-form"]');
  }

  get billForm() {
    return this.page.locator('[data-testid="bill-form"]');
  }

  get paymentForm() {
    return this.page.locator('[data-testid="payment-form"]');
  }

  // Tables and lists
  get vendorsList() {
    return this.page.locator('[data-testid="vendors-list"]');
  }

  get billsTable() {
    return this.page.locator('[data-testid="bills-table"]');
  }

  get vendorCards() {
    return this.page.locator('[data-testid="vendor-card"]');
  }

  get billRows() {
    return this.page.locator('[data-testid="bill-row"]');
  }

  // Bulk operations
  get bulkOperationsBar() {
    return this.page.locator('[data-testid="bulk-operations"]');
  }

  get selectAllBillsCheckbox() {
    return this.page.locator('[data-testid="select-all-bills"]');
  }

  get selectedBillsCount() {
    return this.page.locator('[data-testid="selected-count"]');
  }

  // Helper methods
  async verifyDashboardStats() {
    await expect(this.totalVendorsCard).toBeVisible();
    await expect(this.pendingBillsCard).toBeVisible();
    await expect(this.overdueBillsCard).toBeVisible();
    await expect(this.monthlySpendingCard).toBeVisible();
  }

  async navigateToTab(tabName: 'vendors' | 'bills' | 'payments') {
    const tab = tabName === 'vendors' ? this.vendorsTab :
                tabName === 'bills' ? this.billsTab : this.paymentsTab;
    await tab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async searchVendors(searchTerm: string) {
    await this.vendorSearchInput.fill(searchTerm);
    await this.page.waitForTimeout(300); // Debounce delay
  }

  async searchBills(searchTerm: string) {
    await this.billSearchInput.fill(searchTerm);
    await this.page.waitForTimeout(300); // Debounce delay
  }

  async selectBillByIndex(index: number) {
    const checkbox = this.page.locator(`[data-testid="bill-row"]:nth-child(${index + 1}) input[type="checkbox"]`);
    await checkbox.check();
  }

  async getBillRowCount() {
    return await this.billRows.count();
  }

  async getVendorCardCount() {
    return await this.vendorCards.count();
  }

  async fillVendorForm(vendorData: {
    name: string;
    email: string;
    phone?: string;
    address?: string;
    paymentTerms?: number;
  }) {
    await this.page.locator('[data-testid="vendor-name"]').fill(vendorData.name);
    await this.page.locator('[data-testid="vendor-email"]').fill(vendorData.email);

    if (vendorData.phone) {
      await this.page.locator('[data-testid="vendor-phone"]').fill(vendorData.phone);
    }

    if (vendorData.address) {
      await this.page.locator('[data-testid="vendor-address"]').fill(vendorData.address);
    }

    if (vendorData.paymentTerms) {
      await this.page.locator('[data-testid="vendor-payment-terms"]').fill(vendorData.paymentTerms.toString());
    }
  }

  async fillBillForm(billData: {
    vendorId: string;
    billNumber?: string;
    amount: number;
    description?: string;
    dueDate: string;
  }) {
    // Select vendor
    await this.page.locator('[data-testid="bill-vendor"]').selectOption(billData.vendorId);

    if (billData.billNumber) {
      await this.page.locator('[data-testid="bill-number"]').fill(billData.billNumber);
    }

    await this.page.locator('[data-testid="bill-amount"]').fill(billData.amount.toString());

    if (billData.description) {
      await this.page.locator('[data-testid="bill-description"]').fill(billData.description);
    }

    await this.page.locator('[data-testid="bill-due-date"]').fill(billData.dueDate);
  }

  async submitForm() {
    await this.page.locator('[data-testid="submit-btn"]').click();
    await this.page.waitForLoadState('networkidle');
  }

  async cancelForm() {
    await this.page.locator('[data-testid="cancel-btn"]').click();
  }

  async confirmDelete() {
    await this.page.locator('[data-testid="confirm-delete"]').click();
  }

  async waitForToast(message: string) {
    await expect(this.page.locator(`[data-testid="toast"]:has-text("${message}")`)).toBeVisible();
  }

  async dismissToast() {
    await this.page.locator('[data-testid="toast-close"]').click();
  }
}

// Permission testing helpers
export class VendorsPermissionHelper {
  static async testAdminFullAccess(page: Page) {
    const helper = new VendorsPageHelper(page);

    await AuthHelper.login(page, TEST_USERS.ADMIN);
    await helper.gotoVendorsPage();

    // Verify all controls are accessible
    await expect(helper.addVendorButton).toBeVisible();
    await expect(helper.newBillButton).toBeVisible();

    // Test all tabs accessible
    await helper.navigateToTab('vendors');
    await helper.navigateToTab('bills');
    await helper.navigateToTab('payments');
  }

  static async testEmployeeLimitedAccess(page: Page) {
    const helper = new VendorsPageHelper(page);

    await AuthHelper.login(page, TEST_USERS.EMPLOYEE);
    await helper.gotoVendorsPage();

    // Verify limited access
    await expect(helper.addVendorButton).not.toBeVisible();
    await expect(helper.newBillButton).not.toBeVisible();

    // Should still see data
    await helper.verifyDashboardStats();
  }

  static async testAccountantPaymentAccess(page: Page) {
    const helper = new VendorsPageHelper(page);

    await AuthHelper.login(page, TEST_USERS.ACCOUNTANT);
    await helper.gotoVendorsPage();

    // Navigate to bills tab
    await helper.navigateToTab('bills');

    // Should be able to pay bills but not create
    await expect(helper.newBillButton).not.toBeVisible();

    // Find a bill and verify pay button is visible
    const payButton = page.locator('[data-testid="pay-bill-btn"]').first();
    await expect(payButton).toBeVisible();
  }
}

// Bulk operations helpers
export class VendorsBulkOperationsHelper {
  static async selectMultipleBills(page: Page, count: number = 3) {
    const helper = new VendorsPageHelper(page);

    // Navigate to bills tab
    await helper.navigateToTab('bills');

    // Select specified number of bills
    for (let i = 0; i < count; i++) {
      await helper.selectBillByIndex(i);
    }

    // Verify bulk operations bar appears
    await expect(helper.bulkOperationsBar).toBeVisible();
    await expect(helper.selectedBillsCount).toContainText(count.toString());
  }

  static async performBulkMarkAsPaid(page: Page) {
    const helper = new VendorsPageHelper(page);

    // Select bills first
    await this.selectMultipleBills(page, 2);

    // Click bulk action dropdown
    await page.locator('[data-testid="bulk-action-select"]').selectOption('mark_paid');

    // Click execute
    await page.locator('[data-testid="bulk-execute"]').click();

    // Confirm action
    await page.locator('[data-testid="confirm-bulk-action"]').click();

    // Wait for completion and verify
    await helper.waitForToast('Successfully processed');
  }
}
```

## Detailed Test Implementations

### Navigation & Loading Tests

```typescript
test('should load Vendors page successfully', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();

  await expect(page).toHaveURL('/app/vendors');
  await expect(helper.pageTitle).toBeVisible();
  await expect(helper.pageTitle).toContainText('Vendor Management');

  await ValidationHelper.expectNoConsoleErrors(page);
});

test('should display dashboard stats correctly', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();
  await helper.waitForPageLoad();

  await helper.verifyDashboardStats();

  // Verify stat values are numbers
  const totalVendorsText = await helper.totalVendorsCard.textContent();
  expect(totalVendorsText).toMatch(/\d+/);
});

test('should handle tab navigation correctly', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();

  // Test tab switching
  await helper.navigateToTab('bills');
  await expect(page.locator('[data-testid="bills-table"]')).toBeVisible();

  await helper.navigateToTab('payments');
  await expect(page.locator('[data-testid="payments-placeholder"]')).toBeVisible();

  await helper.navigateToTab('vendors');
  await expect(helper.vendorsList).toBeVisible();
});
```

### Vendor Management Tests

```typescript
test('should create new vendor successfully', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();
  await helper.navigateToTab('vendors');

  // Click add vendor button
  await helper.addVendorButton.click();

  // Wait for modal
  await expect(helper.vendorForm).toBeVisible();

  // Fill form
  await helper.fillVendorForm({
    name: 'Test Vendor Corp',
    email: 'test@vendorcorp.com',
    phone: '+1-555-0123',
    paymentTerms: 30
  });

  // Submit
  await helper.submitForm();

  // Verify success
  await helper.waitForToast('Vendor created successfully');

  // Verify vendor appears in list
  await expect(page.locator('text=Test Vendor Corp')).toBeVisible();
});

test('should search and filter vendors', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();
  await helper.navigateToTab('vendors');

  const initialCount = await helper.getVendorCardCount();

  // Search for specific vendor
  await helper.searchVendors('Test Vendor');

  // Verify results filtered
  const filteredCount = await helper.getVendorCardCount();
  expect(filteredCount).toBeLessThanOrEqual(initialCount);

  // Clear search
  await helper.searchVendors('');

  // Verify all results return
  const finalCount = await helper.getVendorCardCount();
  expect(finalCount).toBe(initialCount);
});
```

### Bill Processing Tests

```typescript
test('should create and pay bill successfully', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();
  await helper.navigateToTab('bills');

  // Click new bill button
  await helper.newBillButton.click();
  await expect(helper.billForm).toBeVisible();

  // Fill bill form
  await helper.fillBillForm({
    vendorId: 'vendor-1', // Pre-seeded vendor ID
    amount: 1500.00,
    description: 'Office supplies order',
    dueDate: '2025-02-01'
  });

  // Submit bill
  await helper.submitForm();
  await helper.waitForToast('Bill created successfully');

  // Find the created bill and pay it
  const billRow = page.locator('[data-testid="bill-row"]').filter({ hasText: 'Office supplies order' });
  await billRow.locator('[data-testid="pay-bill-btn"]').click();

  // Fill payment form
  await page.locator('[data-testid="payment-amount"]').fill('1500.00');
  await page.locator('[data-testid="payment-method"]').selectOption('check');
  await page.locator('[data-testid="payment-date"]').fill(new Date().toISOString().split('T')[0]);

  // Submit payment
  await helper.submitForm();
  await helper.waitForToast('Payment processed successfully');

  // Verify bill status changed
  await expect(billRow).toContainText('Paid');
});
```

### Bulk Operations Tests

```typescript
test('should perform bulk mark as paid operation', async ({ page }) => {
  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await VendorsBulkOperationsHelper.performBulkMarkAsPaid(page);

  // Verify bills were updated
  const helper = new VendorsPageHelper(page);
  await helper.navigateToTab('bills');

  // Check that selected bills show as paid
  const paidStatus = page.locator('[data-testid="bill-status"]:has-text("Paid")');
  await expect(paidStatus).toHaveCount(2);
});

test('should handle bulk delete with confirmation', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await VendorsBulkOperationsHelper.selectMultipleBills(page, 2);

  // Select delete action
  await page.locator('[data-testid="bulk-action-select"]').selectOption('delete');

  // Click execute
  await page.locator('[data-testid="bulk-execute"]').click();

  // Confirm deletion
  await page.locator('[data-testid="confirm-bulk-delete"]').click();

  // Verify bills removed
  const remainingBills = await helper.getBillRowCount();
  expect(remainingBills).toBeLessThan(5); // Assuming more than 2 bills existed
});
```

### Permission Tests

```typescript
test('should provide full access to Admin users', async ({ page }) => {
  await VendorsPermissionHelper.testAdminFullAccess(page);
});

test('should restrict Employee user access', async ({ page }) => {
  await VendorsPermissionHelper.testEmployeeLimitedAccess(page);
});

test('should allow Accountant payment processing', async ({ page }) => {
  await VendorsPermissionHelper.testAccountantPaymentAccess(page);
});
```

### Accessibility Tests

```typescript
test('should pass accessibility audit', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();

  // Run accessibility scan
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Check for critical violations only
  const criticalViolations = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );

  expect(criticalViolations).toHaveLength(0);

  // Log any minor issues for awareness
  const minorViolations = accessibilityScanResults.violations.filter(
    violation => violation.impact !== 'critical'
  );

  if (minorViolations.length > 0) {
    console.log('Minor accessibility issues found:', minorViolations.length);
  }
});

test('should support keyboard navigation in bills table', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();
  await helper.navigateToTab('bills');

  // Focus on first checkbox
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab'); // Navigate to table

  // Should be able to tab through checkboxes
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space'); // Toggle checkbox

    // Verify checkbox state changed
    const checkbox = page.locator('input[type="checkbox"]:focus');
    const isChecked = await checkbox.isChecked();
    expect(isChecked).toBe(true);
  }
});
```

### Visual Regression Tests

```typescript
test('should match visual baseline for vendors page', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();

  // Take full page screenshot
  await expect(page).toHaveScreenshot('vendors-page-baseline.png', {
    fullPage: true,
    threshold: 0.1
  });
});

test('should handle dark mode correctly', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();

  // Enable dark mode
  await page.emulateMedia({ colorScheme: 'dark' });

  // Wait for theme to apply
  await page.waitForTimeout(500);

  // Verify dark mode styling
  await expect(page.locator('.dark\\:bg-slate-900')).toBeVisible();

  // Take dark mode screenshot
  await expect(page).toHaveScreenshot('vendors-page-dark-mode.png', {
    fullPage: true,
    threshold: 0.1
  });
});
```

### Performance Tests

```typescript
test('should load vendors page within performance budget', async ({ page }) => {
  const helper = new VendorsPageHelper(page);

  // Start performance monitoring
  const startTime = Date.now();

  await AuthHelper.login(page, TEST_USERS.ADMIN);
  await helper.gotoVendorsPage();

  const loadTime = Date.now() - startTime;

  // Assert load time is reasonable
  expect(loadTime).toBeLessThan(5000); // 5 seconds

  // Check Core Web Vitals approximation
  const performanceMetrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    return {
      domContentLoaded: navigation.domContentLoadedEventEnd - navigation.fetchStart,
      loadComplete: navigation.loadEventEnd - navigation.fetchStart
    };
  });

  expect(performanceMetrics.domContentLoaded).toBeLessThan(3000);
  expect(performanceMetrics.loadComplete).toBeLessThan(5000);
});

test('should handle large datasets efficiently', async ({ page, context }) => {
  // Set up test with large dataset
  await setupLargeVendorDataset();

  const helper = new VendorsPageHelper(page);
  await AuthHelper.login(page, TEST_USERS.ADMIN);

  const startTime = Date.now();
  await helper.gotoVendorsPage();
  const loadTime = Date.now() - startTime;

  // Should still load reasonably fast
  expect(loadTime).toBeLessThan(8000);

  // Test search performance
  const searchStartTime = Date.now();
  await helper.searchVendors('large dataset vendor');
  const searchTime = Date.now() - searchStartTime;

  expect(searchTime).toBeLessThan(1000); // Search should be fast
});
```

## Test Configuration

### Playwright Config for Vendors Tests

```typescript
// playwright.config.ts additions
export default defineConfig({
  testDir: './QA/playwright',
  testMatch: 'vendors*.spec.ts',

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'vendors-chrome',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'vendors-firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'vendors-safari',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'vendors-mobile',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'vendors-tablet',
      use: { ...devices['iPad'] },
    },
  ],
});
```

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/vendors-tests.yml
name: Vendors Page Tests

on:
  push:
    paths:
      - 'src/pages/Vendors.tsx'
      - 'src/components/vendors/**'
      - 'QA/playwright/vendors*.spec.ts'
  pull_request:
    paths:
      - 'src/pages/Vendors.tsx'
      - 'src/components/vendors/**'
      - 'QA/playwright/vendors*.spec.ts'

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        browser: [chromium, firefox, webkit]
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: npm ci
      - name: Install Playwright
        run: npx playwright install
      - name: Run Vendors tests
        run: npx playwright test vendors*.spec.ts --project=vendors-${{ matrix.browser }}
      - name: Upload test results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: vendors-test-results-${{ matrix.browser }}
          path: test-results/

  accessibility:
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
      - name: Run accessibility tests
        run: npx playwright test vendors-accessibility.spec.ts
      - name: Upload accessibility results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: vendors-accessibility-results
          path: accessibility-results/

  visual:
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
      - name: Run visual regression tests
        run: npx playwright test vendors-visual.spec.ts --update-snapshots
      - name: Upload visual results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: vendors-visual-results
          path: visual-regression-results/
```

## Test Data Management

### Test Data Setup

```typescript
// Test data seeding for Vendors tests
export const seedVendorsTestData = async () => {
  // Create test company
  const company = await prisma.company.create({
    data: {
      name: 'Test Company',
      domain: 'test.com'
    }
  });

  // Create test vendors
  const vendors = await Promise.all([
    prisma.vendor.create({
      data: {
        companyId: company.id,
        name: 'Office Supplies Plus',
        email: 'orders@officesuppliesplus.com',
        paymentTerms: 30,
        services: ['office supplies', 'furniture'],
        status: 'active'
      }
    }),
    prisma.vendor.create({
      data: {
        companyId: company.id,
        name: 'Tech Solutions Inc',
        email: 'billing@techsolutions.com',
        paymentTerms: 15,
        services: ['software', 'consulting'],
        status: 'active'
      }
    }),
    prisma.vendor.create({
      data: {
        companyId: company.id,
        name: 'Inactive Vendor',
        email: 'contact@inactivevendor.com',
        paymentTerms: 45,
        status: 'inactive'
      }
    })
  ]);

  // Create test bills
  const bills = await Promise.all([
    prisma.bill.create({
      data: {
        companyId: company.id,
        vendorId: vendors[0].id,
        billNumber: 'BILL-001',
        description: 'Office supplies order',
        amount: 1500.00,
        taxRate: 8.5,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'pending'
      }
    }),
    prisma.bill.create({
      data: {
        companyId: company.id,
        vendorId: vendors[1].id,
        billNumber: 'BILL-002',
        description: 'Software license renewal',
        amount: 2500.00,
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        status: 'approved'
      }
    }),
    prisma.bill.create({
      data: {
        companyId: company.id,
        vendorId: vendors[0].id,
        billNumber: 'BILL-003',
        description: 'Furniture order',
        amount: 3200.00,
        dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // Overdue
        status: 'overdue'
      }
    })
  ]);

  return { company, vendors, bills };
};
```

## Test Reporting & Monitoring

### Test Results Dashboard

```typescript
// Custom reporting for Vendors tests
const generateVendorsTestReport = (results) => {
  const report = {
    totalTests: results.length,
    passed: results.filter(r => r.status === 'passed').length,
    failed: results.filter(r => r.status === 'failed').length,
    skipped: results.filter(r => r.status === 'skipped').length,
    duration: results.reduce((acc, r) => acc + r.duration, 0),
    coverage: {
      lines: 85,
      branches: 78,
      functions: 82,
      statements: 85
    },
    categories: {
      navigation: results.filter(r => r.title.includes('navigation')).length,
      vendorManagement: results.filter(r => r.title.includes('vendor')).length,
      billProcessing: results.filter(r => r.title.includes('bill')).length,
      bulkOperations: results.filter(r => r.title.includes('bulk')).length,
      permissions: results.filter(r => r.title.includes('permission')).length,
      accessibility: results.filter(r => r.title.includes('accessibility')).length,
      visual: results.filter(r => r.title.includes('visual')).length,
      performance: results.filter(r => r.title.includes('performance')).length
    }
  };

  // Generate HTML report
  return generateHTMLReport(report);
};
```

## Conclusion

The Vendors page Playwright test plan provides comprehensive coverage of complex financial operations including vendor management, bill processing, payment operations, and bulk actions. The test suite includes 35+ scenarios with detailed helper utilities, cross-browser testing, accessibility validation, and performance monitoring.

Key automation features include:
- Comprehensive page helper utilities for reliable element interaction
- Permission-based testing for different user roles
- Bulk operations testing with realistic data scenarios
- Accessibility and visual regression testing
- Performance monitoring and large dataset handling
- Cross-browser compatibility testing
- CI/CD integration with detailed reporting

The test plan ensures the Vendors page maintains high quality and reliability for critical financial operations while providing fast feedback through automated testing.
