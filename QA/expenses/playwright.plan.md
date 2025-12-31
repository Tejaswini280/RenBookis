# Expenses Page Playwright E2E Automation Framework

## Overview
Comprehensive Playwright implementation for expense management testing, covering critical user workflows, edge cases, and cross-browser compatibility. The framework uses Page Object Model pattern with shared utilities for maintainable, scalable test automation.

## Framework Architecture

### Directory Structure
```
tests/
├── e2e/
│   ├── expenses/
│   │   ├── expenses.spec.ts          # Main expense workflows
│   │   ├── expense-creation.spec.ts  # Creation scenarios
│   │   ├── expense-approval.spec.ts  # Approval workflows
│   │   ├── bulk-operations.spec.ts   # Bulk action testing
│   │   ├── filtering-search.spec.ts  # Filter functionality
│   │   ├── ocr-ai.spec.ts           # OCR and AI features
│   │   └── accessibility.spec.ts    # A11y compliance
│   └── global-setup.ts              # Authentication & data setup
├── page-objects/
│   ├── pages/
│   │   ├── ExpensesPage.ts          # Main expenses page
│   │   ├── ExpenseFormPage.ts       # Expense creation form
│   │   └── ExpenseDetailsPage.ts    # Expense details modal
│   ├── components/
│   │   ├── FilterControls.ts        # Filter UI components
│   │   ├── BulkOperations.ts        # Bulk action components
│   │   ├── ExpenseTable.ts          # Table view component
│   │   ├── ExpenseCard.ts           # Mobile card component
│   │   └── StatusBadge.ts           # Status indicator
│   └── base/
│       ├── BasePage.ts              # Common page functionality
│       └── BaseComponent.ts         # Common component functionality
├── utils/
│   ├── test-data.ts                 # Test data factories
│   ├── api-helpers.ts               # API testing utilities
│   ├── db-helpers.ts                # Database setup/cleanup
│   └── auth-helpers.ts              # Authentication utilities
└── playwright.config.ts             # Playwright configuration
```

## Page Object Model Implementation

### BasePage.ts - Common Functionality
```typescript
export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // Navigation
  async goto(path: string): Promise<void> {
    await this.page.goto(path);
    await this.waitForLoad();
  }

  async waitForLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  // Common interactions
  async click(selector: string): Promise<void> {
    await this.page.locator(selector).click();
  }

  async fill(selector: string, value: string): Promise<void> {
    await this.page.locator(selector).fill(value);
  }

  async selectOption(selector: string, value: string): Promise<void> {
    await this.page.locator(selector).selectOption(value);
  }

  // Assertions
  async expectVisible(selector: string): Promise<void> {
    await expect(this.page.locator(selector)).toBeVisible();
  }

  async expectHidden(selector: string): Promise<void> {
    await expect(this.page.locator(selector)).toBeHidden();
  }

  async expectText(selector: string, expectedText: string): Promise<void> {
    await expect(this.page.locator(selector)).toHaveText(expectedText);
  }

  // Form helpers
  async fillForm(fields: Record<string, string>): Promise<void> {
    for (const [selector, value] of Object.entries(fields)) {
      await this.fill(selector, value);
    }
  }

  async submitForm(selector: string): Promise<void> {
    await this.page.locator(selector).click();
    await this.waitForLoad();
  }

  // Toast and notification helpers
  async expectToast(message: string, type: 'success' | 'error' = 'success'): Promise<void> {
    const toast = this.page.locator(`[data-testid="${type}-toast"]`);
    await expect(toast).toContainText(message);
    await expect(toast).toBeVisible({ timeout: 5000 });
  }

  // Real-time update helpers
  async waitForRealtimeUpdate(expectedText: string, timeout = 5000): Promise<void> {
    await this.page.waitForFunction(
      (text) => document.body.textContent?.includes(text),
      expectedText,
      { timeout }
    );
  }
}
```

### ExpensesPage.ts - Main Expenses Page
```typescript
export class ExpensesPage extends BasePage {
  // Page selectors
  private readonly addExpenseBtn = '[data-testid="add-expense-btn"]';
  private readonly searchInput = '[data-testid="search-expenses"]';
  private readonly filterToggle = '[data-testid="filter-toggle"]';
  private readonly exportBtn = '[data-testid="export-csv-btn"]';
  private readonly importBtn = '[data-testid="import-csv-btn"]';
  private readonly expenseTable = '[data-testid="expenses-table"]';
  private readonly expenseCards = '[data-testid="expense-cards"]';
  private readonly bulkActions = '[data-testid="bulk-actions"]';

  // Navigation
  async navigateToExpenses(): Promise<void> {
    await this.goto('/app/expenses');
    await this.expectVisible(this.addExpenseBtn);
  }

  // Search and filtering
  async searchExpenses(searchTerm: string): Promise<void> {
    await this.fill(this.searchInput, searchTerm);
    await this.page.keyboard.press('Enter');
    await this.waitForLoad();
  }

  async filterByStatus(status: string): Promise<void> {
    await this.click(this.filterToggle);
    await this.selectOption('[data-testid="status-filter"]', status);
    await this.waitForLoad();
  }

  async filterByCategory(category: string): Promise<void> {
    await this.click(this.filterToggle);
    await this.selectOption('[data-testid="category-filter"]', category);
    await this.waitForLoad();
  }

  async filterByDateRange(fromDate: string, toDate: string): Promise<void> {
    await this.click(this.filterToggle);
    await this.fill('[data-testid="date-from"]', fromDate);
    await this.fill('[data-testid="date-to"]', toDate);
    await this.waitForLoad();
  }

  async clearFilters(): Promise<void> {
    await this.click('[data-testid="clear-filters-btn"]');
    await this.waitForLoad();
  }

  // Expense actions
  async createExpense(expenseData: ExpenseData): Promise<void> {
    await this.click(this.addExpenseBtn);

    const formPage = new ExpenseFormPage(this.page);
    await formPage.fillExpenseForm(expenseData);
    await formPage.submitForm();

    await this.expectToast('Expense added successfully');
  }

  async editExpense(expenseId: string, updates: Partial<ExpenseData>): Promise<void> {
    await this.click(`[data-testid="edit-expense-${expenseId}"]`);

    const formPage = new ExpenseFormPage(this.page);
    await formPage.updateExpenseForm(updates);
    await formPage.submitForm();

    await this.expectToast('Expense updated successfully');
  }

  async approveExpense(expenseId: string, notes?: string): Promise<void> {
    await this.click(`[data-testid="approve-expense-${expenseId}"]`);

    if (notes) {
      await this.fill('[data-testid="approval-notes"]', notes);
    }

    await this.click('[data-testid="confirm-approve"]');
    await this.expectToast('Expense approved successfully');
  }

  async rejectExpense(expenseId: string, reason: string): Promise<void> {
    await this.click(`[data-testid="reject-expense-${expenseId}"]`);
    await this.fill('[data-testid="rejection-reason"]', reason);
    await this.click('[data-testid="confirm-reject"]');
    await this.expectToast('Expense rejected');
  }

  // Bulk operations
  async selectExpenses(expenseIds: string[]): Promise<void> {
    for (const id of expenseIds) {
      await this.click(`[data-testid="select-expense-${id}"]`);
    }
  }

  async selectAllExpenses(): Promise<void> {
    await this.click('[data-testid="select-all-expenses"]');
  }

  async bulkApprove(selectedCount: number): Promise<void> {
    await this.expectVisible(this.bulkActions);
    await this.click('[data-testid="bulk-approve-btn"]');
    await this.click('[data-testid="confirm-bulk-approve"]');

    await this.expectToast(`${selectedCount} expenses approved successfully`);
  }

  async bulkDelete(selectedCount: number): Promise<void> {
    await this.click('[data-testid="bulk-delete-btn"]');
    await this.click('[data-testid="confirm-bulk-delete"]');

    await this.expectToast(`${selectedCount} expenses deleted successfully`);
  }

  // Data retrieval
  async getExpenseCount(): Promise<number> {
    const count = await this.page.locator('[data-testid="expense-row"]').count();
    return count;
  }

  async getExpenseById(expenseId: string): Promise<ExpenseData | null> {
    const row = this.page.locator(`[data-testid="expense-row-${expenseId}"]`);
    if (await row.isVisible()) {
      return {
        id: expenseId,
        description: await row.locator('[data-testid="expense-description"]').textContent(),
        amount: parseFloat(await row.locator('[data-testid="expense-amount"]').textContent() || '0'),
        category: await row.locator('[data-testid="expense-category"]').textContent(),
        status: await row.locator('[data-testid="expense-status"]').textContent(),
        // ... other fields
      } as ExpenseData;
    }
    return null;
  }

  async verifyExpenseInList(expenseData: ExpenseData): Promise<void> {
    const row = this.page.locator('[data-testid="expense-row"]').filter({
      hasText: expenseData.description
    });

    await expect(row).toBeVisible();
    await expect(row.locator('[data-testid="expense-amount"]')).toContainText(
      `$${expenseData.amount.toFixed(2)}`
    );
    await expect(row.locator('[data-testid="expense-category"]')).toContainText(
      expenseData.category
    );
  }

  // File operations
  async exportExpenses(): Promise<void> {
    const downloadPromise = this.page.waitForEvent('download');
    await this.click(this.exportBtn);
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/expenses.*\.csv/);
  }

  async importExpenses(csvPath: string): Promise<void> {
    // Upload CSV file
    const fileInput = this.page.locator('[data-testid="import-csv-input"]');
    await fileInput.setInputFiles(csvPath);

    // Wait for import processing
    await this.expectVisible('[data-testid="import-progress"]');
    await this.expectHidden('[data-testid="import-progress"]');

    await this.expectToast(/Successfully imported \d+ expenses/);
  }

  // Mobile-specific methods
  async verifyMobileLayout(): Promise<void> {
    await this.expectHidden(this.expenseTable);
    await this.expectVisible(this.expenseCards);
  }

  async verifyDesktopLayout(): Promise<void> {
    await this.expectVisible(this.expenseTable);
    await this.expectHidden(this.expenseCards);
  }

  // Real-time update verification
  async verifyRealtimeUpdate(expenseData: ExpenseData): Promise<void> {
    await this.waitForRealtimeUpdate(expenseData.description);
    await this.verifyExpenseInList(expenseData);
  }
}
```

### ExpenseFormPage.ts - Expense Creation Form
```typescript
export class ExpenseFormPage extends BasePage {
  // Form selectors
  private readonly descriptionInput = '[data-testid="expense-description"]';
  private readonly amountInput = '[data-testid="expense-amount"]';
  private readonly categorySelect = '[data-testid="expense-category"]';
  private readonly dateInput = '[data-testid="expense-date"]';
  private readonly merchantInput = '[data-testid="expense-merchant"]';
  private readonly paymentMethodSelect = '[data-testid="expense-payment-method"]';
  private readonly notesTextarea = '[data-testid="expense-notes"]';
  private readonly receiptUpload = '[data-testid="receipt-upload"]';
  private readonly submitBtn = '[data-testid="submit-expense"]';
  private readonly cancelBtn = '[data-testid="cancel-expense"]';

  // OCR and AI elements
  private readonly ocrProcessing = '[data-testid="ocr-processing"]';
  private readonly aiSuggestions = '[data-testid="ai-suggestions"]';
  private readonly ocrConfidence = '[data-testid="ocr-confidence"]';

  async fillExpenseForm(expenseData: ExpenseData): Promise<void> {
    await this.fill(this.descriptionInput, expenseData.description);
    await this.fill(this.amountInput, expenseData.amount.toString());
    await this.selectOption(this.categorySelect, expenseData.category);
    await this.fill(this.dateInput, expenseData.date);

    if (expenseData.merchant) {
      await this.fill(this.merchantInput, expenseData.merchant);
    }

    if (expenseData.paymentMethod) {
      await this.selectOption(this.paymentMethodSelect, expenseData.paymentMethod);
    }

    if (expenseData.notes) {
      await this.fill(this.notesTextarea, expenseData.notes);
    }

    if (expenseData.receiptPath) {
      await this.uploadReceipt(expenseData.receiptPath);
    }
  }

  async uploadReceipt(filePath: string): Promise<void> {
    await this.page.locator(this.receiptUpload).setInputFiles(filePath);

    // Wait for OCR processing if enabled
    if (await this.page.locator(this.ocrProcessing).isVisible()) {
      await this.page.waitForSelector(this.ocrProcessing, { state: 'hidden' });
    }
  }

  async verifyOcrResults(expectedData: Partial<ExpenseData>): Promise<void> {
    if (expectedData.amount) {
      await expect(this.page.locator(this.amountInput)).toHaveValue(
        expectedData.amount.toString()
      );
    }

    if (expectedData.merchant) {
      await expect(this.page.locator(this.merchantInput)).toHaveValue(
        expectedData.merchant
      );
    }

    // Verify confidence scores are displayed
    await this.expectVisible(this.ocrConfidence);
  }

  async acceptAiSuggestion(): Promise<void> {
    await this.click('[data-testid="accept-ai-suggestion"]');
  }

  async rejectAiSuggestion(): Promise<void> {
    await this.click('[data-testid="reject-ai-suggestion"]');
  }

  async submitForm(): Promise<void> {
    await this.click(this.submitBtn);
    await this.waitForLoad();
  }

  async cancelForm(): Promise<void> {
    await this.click(this.cancelBtn);
  }

  async verifyFormValidation(field: string, errorMessage: string): Promise<void> {
    const errorSelector = `[data-testid="${field}-error"]`;
    await expect(this.page.locator(errorSelector)).toContainText(errorMessage);
  }

  async verifyRequiredField(field: string): Promise<void> {
    const input = this.page.locator(`[data-testid="expense-${field}"]`);
    await expect(input).toHaveAttribute('required');
  }
}
```

## Test Implementation Examples

### Basic Expense Creation Test
```typescript
// tests/e2e/expenses/expense-creation.spec.ts
import { test, expect } from '@playwright/test';
import { ExpensesPage } from '../../page-objects/pages/ExpensesPage';
import { createTestExpense, deleteTestExpense } from '../../utils/test-data';

test.describe('Expense Creation', () => {
  let expensesPage: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    expensesPage = new ExpensesPage(page);
    await expensesPage.navigateToExpenses();
  });

  test('should create expense successfully', async () => {
    const expenseData = createTestExpense({
      description: 'Test expense for lunch',
      amount: 25.50,
      category: 'Meals'
    });

    const initialCount = await expensesPage.getExpenseCount();

    await expensesPage.createExpense(expenseData);

    const finalCount = await expensesPage.getExpenseCount();
    expect(finalCount).toBe(initialCount + 1);

    await expensesPage.verifyExpenseInList(expenseData);
  });

  test('should validate required fields', async () => {
    await expensesPage.click(expensesPage.addExpenseBtn);

    const formPage = new ExpenseFormPage(expensesPage.page);
    await formPage.submitForm();

    await formPage.verifyFormValidation('description', 'Description is required');
    await formPage.verifyFormValidation('amount', 'Amount is required');
    await formPage.verifyFormValidation('category', 'Category is required');
  });

  test('should handle OCR receipt upload', async () => {
    const expenseData = createTestExpense({
      receiptPath: './test-data/receipt.jpg'
    });

    await expensesPage.createExpense(expenseData);

    // Verify OCR processing occurred
    const formPage = new ExpenseFormPage(expensesPage.page);
    await formPage.verifyOcrResults({
      amount: expenseData.amount,
      merchant: 'Test Restaurant'
    });
  });
});
```

### Approval Workflow Test
```typescript
// tests/e2e/expenses/expense-approval.spec.ts
import { test } from '@playwright/test';
import { ExpensesPage } from '../../page-objects/pages/ExpensesPage';
import { createTestUser, createTestExpense } from '../../utils/test-data';

test.describe('Expense Approval Workflow', () => {
  test('should complete approval workflow', async ({ browser }) => {
    // Create employee context
    const employeeContext = await browser.newContext();
    const employeePage = await employeeContext.newPage();
    const employeeExpenses = new ExpensesPage(employeePage);

    // Create manager context
    const managerContext = await browser.newContext();
    const managerPage = await managerContext.newContext();
    const managerExpenses = new ExpensesPage(managerPage);

    // Employee creates expense
    await employeeExpenses.navigateToExpenses();
    const expenseData = createTestExpense({
      description: 'Client meeting expense',
      amount: 150.00,
      category: 'Travel'
    });

    await employeeExpenses.createExpense(expenseData);
    await employeeExpenses.submitForApproval(expenseData.id);

    // Manager approves expense
    await managerExpenses.navigateToExpenses();
    await managerExpenses.filterByStatus('Pending');
    await managerExpenses.approveExpense(expenseData.id, 'Approved for business travel');

    // Verify approval in employee view
    await employeeExpenses.verifyRealtimeUpdate({
      ...expenseData,
      status: 'Approved'
    });

    // Cleanup
    await employeeContext.close();
    await managerContext.close();
  });
});
```

### Bulk Operations Test
```typescript
// tests/e2e/expenses/bulk-operations.spec.ts
import { test } from '@playwright/test';
import { ExpensesPage } from '../../page-objects/pages/ExpensesPage';
import { createMultipleTestExpenses } from '../../utils/test-data';

test.describe('Bulk Operations', () => {
  let expensesPage: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    expensesPage = new ExpensesPage(page);
    await expensesPage.navigateToExpenses();
  });

  test('should bulk approve expenses', async () => {
    // Create multiple pending expenses
    const expenses = await createMultipleTestExpenses(5, {
      status: 'Pending',
      category: 'Meals'
    });

    const expenseIds = expenses.map(e => e.id);

    // Select and bulk approve
    await expensesPage.selectExpenses(expenseIds);
    await expensesPage.bulkApprove(5);

    // Verify all expenses approved
    for (const expense of expenses) {
      const updatedExpense = await expensesPage.getExpenseById(expense.id);
      expect(updatedExpense?.status).toBe('Approved');
    }
  });

  test('should handle bulk operation limits', async () => {
    // Create more than limit
    const expenses = await createMultipleTestExpenses(150, {
      status: 'Pending'
    });

    // Try to select all
    await expensesPage.selectAllExpenses();

    // Verify only 100 can be selected (limit)
    const selectedCount = await expensesPage.getSelectedCount();
    expect(selectedCount).toBe(100);
  });
});
```

## Test Data Management

### Test Data Factories
```typescript
// utils/test-data.ts
export interface ExpenseData {
  id?: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  merchant?: string;
  paymentMethod?: string;
  notes?: string;
  status?: string;
  receiptPath?: string;
}

export function createTestExpense(overrides: Partial<ExpenseData> = {}): ExpenseData {
  return {
    description: 'Test expense',
    amount: 50.00,
    category: 'Meals',
    date: new Date().toISOString().split('T')[0],
    merchant: 'Test Merchant',
    paymentMethod: 'Personal - Reimbursement',
    status: 'Draft',
    ...overrides
  };
}

export async function createMultipleTestExpenses(
  count: number,
  overrides: Partial<ExpenseData> = {}
): Promise<ExpenseData[]> {
  const expenses = [];
  for (let i = 0; i < count; i++) {
    const expense = createTestExpense({
      description: `Test expense ${i + 1}`,
      ...overrides
    });
    expenses.push(await apiCreateExpense(expense));
  }
  return expenses;
}

export async function cleanupTestExpenses(expenses: ExpenseData[]): Promise<void> {
  for (const expense of expenses) {
    await apiDeleteExpense(expense.id);
  }
}
```

### Authentication Helpers
```typescript
// utils/auth-helpers.ts
export async function loginAsUser(
  page: Page,
  userType: 'employee' | 'manager' | 'admin' = 'employee'
): Promise<void> {
  const credentials = getTestCredentials(userType);

  await page.goto('/login');
  await page.fill('[data-testid="email"]', credentials.email);
  await page.fill('[data-testid="password"]', credentials.password);
  await page.click('[data-testid="login-btn"]');

  await page.waitForURL('/app/dashboard');
}

export async function createAuthenticatedPage(
  browser: Browser,
  userType: 'employee' | 'manager' | 'admin' = 'employee'
): Promise<Page> {
  const context = await browser.newContext({
    storageState: `auth-${userType}.json`
  });
  const page = await context.newPage();
  return page;
}
```

## Playwright Configuration

### playwright.config.ts
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',

  // Global setup for authentication
  globalSetup: require.resolve('./tests/e2e/global-setup.ts'),

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/employee.json',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        trace: 'retain-on-failure',
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/employee.json',
      },
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/employee.json',
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['iPhone 12'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/employee.json',
      },
    },
    {
      name: 'manager',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/manager.json',
      },
    },
    {
      name: 'admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/admin.json',
      },
    }
  ],

  use: {
    actionTimeout: 10000,
    navigationTimeout: 30000,
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
  },

  reporter: [
    ['html'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/results.xml' }]
  ],
});
```

### Global Setup for Authentication
```typescript
// tests/e2e/global-setup.ts
import { chromium, Browser, Page } from 'playwright';

async function authenticateUser(
  browser: Browser,
  userType: string,
  credentials: { email: string; password: string }
): Promise<void> {
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('/login');
    await page.fill('[data-testid="email"]', credentials.email);
    await page.fill('[data-testid="password"]', credentials.password);
    await page.click('[data-testid="login-btn"]');
    await page.waitForURL('/app/dashboard');

    // Save authentication state
    await context.storageState({ path: `./auth-storage/${userType}.json` });
  } finally {
    await context.close();
  }
}

export default async function globalSetup(): Promise<void> {
  const browser = await chromium.launch();

  try {
    // Authenticate different user types
    await authenticateUser(browser, 'employee', {
      email: 'employee@test.com',
      password: 'password123'
    });

    await authenticateUser(browser, 'manager', {
      email: 'manager@test.com',
      password: 'password123'
    });

    await authenticateUser(browser, 'admin', {
      email: 'admin@test.com',
      password: 'password123'
    });
  } finally {
    await browser.close();
  }
}
```

## Test Execution & CI/CD Integration

### Package.json Scripts
```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e:expenses": "playwright test tests/e2e/expenses/",
    "test:e2e:ui": "playwright test --headed",
    "test:e2e:debug": "playwright test --debug",
    "test:e2e:report": "playwright show-report",
    "test:accessibility": "playwright test --grep accessibility"
  }
}
```

### CI/CD Pipeline Integration
```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - run: npm run test:e2e
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-results
          path: test-results/
```

### Performance & Visual Regression
```typescript
// Visual regression test
test('should match visual baseline', async ({ page }) => {
  const expensesPage = new ExpensesPage(page);
  await expensesPage.navigateToExpenses();

  // Take screenshot and compare
  await expect(page).toHaveScreenshot('expenses-page.png', {
    fullPage: true,
    threshold: 0.1
  });
});

// Performance test
test('should load within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/app/expenses');
  await page.waitForLoadState('networkidle');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});
```

## Test Coverage & Quality Metrics

### Coverage Goals
- **Page Objects**: 100% method coverage
- **Critical Workflows**: All happy path and error scenarios
- **Cross-browser**: Chrome, Firefox, Safari compatibility
- **Mobile**: iOS Safari and responsive design
- **Accessibility**: WCAG 2.1 AA compliance

### Quality Gates
- ✅ All critical user workflows automated
- ✅ Cross-browser compatibility verified
- ✅ Mobile responsiveness tested
- ✅ Accessibility compliance checked
- ✅ Performance benchmarks met
- ✅ Visual regression stable

### Maintenance Strategy
- **Page Object Updates**: Automated when UI changes detected
- **Test Data Refresh**: Regular cleanup of test data
- **Screenshot Updates**: Automated baseline updates for visual tests
- **Flaky Test Management**: Retry logic and investigation process

This comprehensive Playwright framework ensures the Expenses page maintains high quality through automated testing of all critical functionality, user workflows, and technical requirements.
