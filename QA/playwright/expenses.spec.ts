import { test, expect } from '@playwright/test';

test.describe('Expenses Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    
    // Login first
    await page.locator('input[type="email"]').fill('admin@renbooks.com');
    await page.locator('input[type="password"]').fill('demo123');
    await page.locator('button[type="submit"]').click();
    
    // Navigate to expenses
    await page.goto('http://localhost:5173/expenses');
  });

  test('should display expenses page', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Expenses');
    await expect(page.locator('button:has-text("Add Expense")')).toBeVisible();
  });

  test('should open add expense modal', async ({ page }) => {
    await page.locator('button:has-text("Add Expense")').click();
    await expect(page.locator('h2:has-text("Add Expense")')).toBeVisible();
  });

  test('should validate expense form fields', async ({ page }) => {
    await page.locator('button:has-text("Add Expense")').click();
    
    // Try to submit without required fields
    await page.locator('button:has-text("Save")').click();
    
    // Should show validation errors
    await expect(page.locator('text=Amount is required')).toBeVisible();
    await expect(page.locator('text=Description is required')).toBeVisible();
  });

  test('should add new expense', async ({ page }) => {
    await page.locator('button:has-text("Add Expense")').click();
    
    // Fill form
    await page.locator('input[name="amount"]').fill('100.50');
    await page.locator('input[name="description"]').fill('Test expense');
    await page.locator('input[name="category"]').fill('Office Supplies');
    await page.locator('input[name="date"]').fill('2024-12-19');
    
    await page.locator('button:has-text("Save")').click();
    
    // Should close modal and show success
    await expect(page.locator('h2:has-text("Add Expense")')).not.toBeVisible();
  });

  test('should filter expenses', async ({ page }) => {
    // Add a test expense first
    await page.locator('button:has-text("Add Expense")').click();
    await page.locator('input[name="amount"]').fill('200.00');
    await page.locator('input[name="description"]').fill('Filter test expense');
    await page.locator('input[name="category"]').fill('Travel');
    await page.locator('input[name="date"]').fill('2024-12-19');
    await page.locator('button:has-text("Save")').click();
    
    // Test category filter
    await page.locator('select[name="category"]').selectOption('Travel');
    await expect(page.locator('text=Filter test expense')).toBeVisible();
    
    // Test date filter
    await page.locator('input[name="startDate"]').fill('2024-12-01');
    await page.locator('input[name="endDate"]').fill('2024-12-31');
    await expect(page.locator('text=Filter test expense')).toBeVisible();
  });

  test('should edit existing expense', async ({ page }) => {
    // First add an expense
    await page.locator('button:has-text("Add Expense")').click();
    await page.locator('input[name="amount"]').fill('150.00');
    await page.locator('input[name="description"]').fill('Original description');
    await page.locator('input[name="category"]').fill('Meals');
    await page.locator('input[name="date"]').fill('2024-12-19');
    await page.locator('button:has-text("Save")').click();
    
    // Edit the expense
    await page.locator('button[aria-label="Edit"]').first().click();
    await page.locator('input[name="description"]').fill('Updated description');
    await page.locator('button:has-text("Save")').click();
    
    // Verify update
    await expect(page.locator('text=Updated description')).toBeVisible();
  });

  test('should delete expense', async ({ page }) => {
    // First add an expense
    await page.locator('button:has-text("Add Expense")').click();
    await page.locator('input[name="amount"]').fill('75.00');
    await page.locator('input[name="description"]').fill('Delete test expense');
    await page.locator('input[name="category"]').fill('Utilities');
    await page.locator('input[name="date"]').fill('2024-12-19');
    await page.locator('button:has-text("Save")').click();
    
    // Delete the expense
    await page.locator('button[aria-label="Delete"]').first().click();
    await page.locator('button:has-text("Confirm")').click();
    
    // Verify deletion
    await expect(page.locator('text=Delete test expense')).not.toBeVisible();
  });
});
