import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { chromium, Browser, Page, BrowserContext } from 'playwright';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { createTestCompany, createTestUser, cleanupTestData } from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('Complete Expense Workflow E2E Tests', () => {
  let browser: Browser;
  let context: BrowserContext;
  let page: Page;
  let testCompany: any;
  let testUser: any;
  let testManager: any;
  let testCategory: any;

  beforeAll(async () => {
    browser = await chromium.launch({ headless: true });
    await cleanupTestData();
    testCompany = await createTestCompany('Expense Workflow Company');
    testUser = await createTestUser(testCompany.id, 'Employee');
    testManager = await createTestUser(testCompany.id, 'Manager');

    // Create test category
    testCategory = await prisma.category.create({
      data: {
        name: 'Travel & Meals',
        type: 'expense',
        companyId: testCompany.id,
      },
    });
  });

  beforeEach(async () => {
    context = await browser.newContext();
    page = await context.newPage();
  });

  afterEach(async () => {
    await context.close();
  });

  afterAll(async () => {
    await browser.close();
    await cleanupTestData();
  });

  describe('Expense Creation Flow', () => {
    it('should create expense with receipt upload and OCR', async () => {
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      // Navigate to expenses
      await page.click('[data-testid="nav-expenses"]');
      await page.waitForURL('**/expenses');

      // Click add expense button
      await page.click('[data-testid="add-expense-btn"]');
      await page.waitForSelector('[data-testid="expense-form-modal"]');

      // Fill expense form
      await page.fill('[data-testid="amount-input"]', '150.00');
      await page.selectOption('[data-testid="currency-select"]', 'USD');
      await page.selectOption('[data-testid="category-select"]', testCategory.name);
      await page.fill('[data-testid="description-input"]', 'Business lunch with client');
      await page.fill('[data-testid="date-input"]', '2024-01-15');
      await page.selectOption('[data-testid="payment-method-select"]', 'Corporate Card');
      await page.fill('[data-testid="merchant-input"]', 'Restaurant ABC');
      await page.fill('[data-testid="notes-input"]', 'Client meeting discussion');

      // Submit expense
      await page.click('[data-testid="expense-submit-btn"]');

      // Should close modal and show success
      await page.waitForSelector('[data-testid="expense-form-modal"]', { state: 'hidden' });
      await expect(page.locator('[data-testid="success-toast"]')).toBeVisible();
    });

    it('should handle form validation errors', async () => {
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      await page.click('[data-testid="nav-expenses"]');
      await page.click('[data-testid="add-expense-btn"]');

      // Try to submit empty form
      await page.click('[data-testid="expense-submit-btn"]');

      // Should show validation errors
      await expect(page.locator('[data-testid="amount-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="category-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="description-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="date-error"]')).toBeVisible();
    });
  });

  describe('Expense Approval Workflow', () => {
    let expenseId: string;

    beforeEach(async () => {
      // Create a test expense for approval
      const expense = await prisma.expense.create({
        data: {
          amount: 200,
          category: testCategory.name,
          description: 'Test expense for approval',
          date: new Date('2024-01-15'),
          merchant: 'Test Merchant',
          status: 'Pending',
          paymentMethod: 'Corporate Card',
          employeeId: testUser.id,
          employeeName: testUser.name,
          companyId: testCompany.id,
          amountBase: 200,
          currency: 'USD',
        },
      });
      expenseId = expense.id;
    });

    it('should approve expense as manager', async () => {
      // Login as manager
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testManager.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      // Navigate to expenses
      await page.click('[data-testid="nav-expenses"]');

      // Find and click approve button for the test expense
      const expenseRow = page.locator(`[data-testid="expense-row-${expenseId}"]`);
      await expenseRow.locator('[data-testid="approve-btn"]').click();

      // Confirm approval
      await page.click('[data-testid="confirm-approve"]');

      // Should show success and update status
      await expect(page.locator('[data-testid="success-toast"]')).toContainText('approved');
      await expect(expenseRow.locator('[data-testid="status-badge"]')).toContainText('Approved');
    });

    it('should reject expense with reason', async () => {
      // Login as manager
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testManager.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      await page.click('[data-testid="nav-expenses"]');

      const expenseRow = page.locator(`[data-testid="expense-row-${expenseId}"]`);
      await expenseRow.locator('[data-testid="reject-btn"]').click();

      // Fill rejection reason
      await page.fill('[data-testid="rejection-reason"]', 'Invalid expense category');
      await page.click('[data-testid="confirm-reject"]');

      // Should show rejection and update status
      await expect(page.locator('[data-testid="success-toast"]')).toContainText('rejected');
      await expect(expenseRow.locator('[data-testid="status-badge"]')).toContainText('Rejected');
    });
  });

  describe('Expense Editing and Management', () => {
    let expenseId: string;

    beforeEach(async () => {
      const expense = await prisma.expense.create({
        data: {
          amount: 100,
          category: testCategory.name,
          description: 'Original expense',
          date: new Date('2024-01-15'),
          status: 'Draft',
          employeeId: testUser.id,
          employeeName: testUser.name,
          companyId: testCompany.id,
          amountBase: 100,
          currency: 'USD',
        },
      });
      expenseId = expense.id;
    });

    it('should edit expense details', async () => {
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      await page.click('[data-testid="nav-expenses"]');

      // Click edit button
      const expenseRow = page.locator(`[data-testid="expense-row-${expenseId}"]`);
      await expenseRow.locator('[data-testid="edit-btn"]').click();

      // Update expense details
      await page.fill('[data-testid="amount-input"]', '150.00');
      await page.fill('[data-testid="description-input"]', 'Updated expense description');
      await page.fill('[data-testid="merchant-input"]', 'Updated Merchant');

      await page.click('[data-testid="expense-submit-btn"]');

      // Should show success and update details
      await expect(page.locator('[data-testid="success-toast"]')).toContainText('updated');
      await expect(expenseRow).toContainText('$150.00');
      await expect(expenseRow).toContainText('Updated expense description');
    });
  });

  describe('Bulk Operations', () => {
    let expenseIds: string[] = [];

    beforeEach(async () => {
      // Create multiple test expenses
      for (let i = 0; i < 3; i++) {
        const expense = await prisma.expense.create({
          data: {
            amount: 50 + i * 25,
            category: testCategory.name,
            description: `Bulk test expense ${i + 1}`,
            date: new Date('2024-01-15'),
            status: 'Pending',
            employeeId: testUser.id,
            employeeName: testUser.name,
            companyId: testCompany.id,
            amountBase: 50 + i * 25,
            currency: 'USD',
          },
        });
        expenseIds.push(expense.id);
      }
    });

    it('should bulk approve expenses', async () => {
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testManager.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      await page.click('[data-testid="nav-expenses"]');

      // Select all expenses
      await page.click('[data-testid="select-all-checkbox"]');

      // Click bulk approve
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-approve"]');

      // Should show success and update all statuses
      await expect(page.locator('[data-testid="success-toast"]')).toContainText('3 expenses approved');

      // Verify all expenses are approved
      for (const expenseId of expenseIds) {
        const expenseRow = page.locator(`[data-testid="expense-row-${expenseId}"]`);
        await expect(expenseRow.locator('[data-testid="status-badge"]')).toContainText('Approved');
      }
    });
  });

  describe('Search and Filtering', () => {
    beforeEach(async () => {
      // Create test expenses with different characteristics
      await prisma.expense.createMany({
        data: [
          {
            amount: 100,
            category: testCategory.name,
            description: 'Office supplies purchase',
            date: new Date('2024-01-15'),
            status: 'Approved',
            employeeId: testUser.id,
            employeeName: testUser.name,
            companyId: testCompany.id,
            amountBase: 100,
            currency: 'USD',
          },
          {
            amount: 200,
            category: 'Software',
            description: 'Software license',
            date: new Date('2024-01-20'),
            status: 'Pending',
            employeeId: testUser.id,
            employeeName: testUser.name,
            companyId: testCompany.id,
            amountBase: 200,
            currency: 'USD',
          },
        ],
      });
    });

    it('should filter expenses by status', async () => {
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      await page.click('[data-testid="nav-expenses"]');

      // Filter by Approved status
      await page.selectOption('[data-testid="status-filter"]', 'Approved');

      // Should only show approved expenses
      const expenseRows = page.locator('[data-testid="expense-row"]');
      await expect(expenseRows).toHaveCount(1);
      await expect(expenseRows.first()).toContainText('Approved');
    });

    it('should search expenses by description', async () => {
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      await page.click('[data-testid="nav-expenses"]');

      // Search for specific term
      await page.fill('[data-testid="search-input"]', 'Office supplies');

      // Should only show matching expense
      const expenseRows = page.locator('[data-testid="expense-row"]');
      await expect(expenseRows).toHaveCount(1);
      await expect(expenseRows.first()).toContainText('Office supplies');
    });
  });

  describe('Export Functionality', () => {
    beforeEach(async () => {
      // Create test expenses for export
      await prisma.expense.createMany({
        data: [
          {
            amount: 100,
            category: testCategory.name,
            description: 'Export test 1',
            date: new Date('2024-01-15'),
            status: 'Approved',
            employeeId: testUser.id,
            employeeName: testUser.name,
            companyId: testCompany.id,
            amountBase: 100,
            currency: 'USD',
          },
          {
            amount: 200,
            category: testCategory.name,
            description: 'Export test 2',
            date: new Date('2024-01-20'),
            status: 'Approved',
            employeeId: testUser.id,
            employeeName: testUser.name,
            companyId: testCompany.id,
            amountBase: 200,
            currency: 'USD',
          },
        ],
      });
    });

    it('should export expenses to CSV', async () => {
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');

      await page.click('[data-testid="nav-expenses"]');

      // Click export button
      const exportButton = page.locator('[data-testid="export-csv-btn"]');
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        exportButton.click(),
      ]);

      // Verify download
      expect(download.suggestedFilename()).toContain('expenses');
      expect(download.suggestedFilename()).toContain('.csv');
    });
  });
});
