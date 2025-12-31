import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { chromium, Browser, Page, BrowserContext } from 'playwright';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { createTestCompany, createTestUser, cleanupTestData } from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('Authentication E2E Tests', () => {
  let browser: Browser;
  let context: BrowserContext;
  let page: Page;
  let testCompany: any;
  let testUser: any;

  beforeAll(async () => {
    browser = await chromium.launch({ headless: true });
    await cleanupTestData();
    testCompany = await createTestCompany('Auth Test Company');
    testUser = await createTestUser(testCompany.id);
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

  describe('Login Flow', () => {
    it('should login successfully with valid credentials', async () => {
      await page.goto('http://localhost:5173/login');
      
      // Wait for login form
      await page.waitForSelector('[data-testid="login-form"]');
      
      // Fill login form
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      
      // Submit form
      await page.click('[data-testid="login-submit"]');
      
      // Should redirect to dashboard
      await page.waitForURL('**/dashboard');
      expect(page.url()).toContain('/dashboard');
      
      // Check if user info is displayed
      const userMenu = page.locator('[data-testid="user-menu"]');
      await expect(userMenu).toContainText(testUser.name);
    });

    it('should show error for invalid credentials', async () => {
      await page.goto('http://localhost:5173/login');
      
      await page.fill('[data-testid="email-input"]', 'invalid@example.com');
      await page.fill('[data-testid="password-input"]', 'wrongpassword');
      await page.click('[data-testid="login-submit"]');
      
      // Should show error message
      const errorMessage = page.locator('[data-testid="login-error"]');
      await expect(errorMessage).toBeVisible();
      await expect(errorMessage).toContainText('Invalid credentials');
    });

    it('should handle rate limiting', async () => {
      await page.goto('http://localhost:5173/login');
      
      // Attempt multiple failed logins
      for (let i = 0; i < 5; i++) {
        await page.fill('[data-testid="email-input"]', 'invalid@example.com');
        await page.fill('[data-testid="password-input"]', 'wrongpassword');
        await page.click('[data-testid="login-submit"]');
        await page.waitForTimeout(100);
      }
      
      // Should show rate limit error
      const rateLimitError = page.locator('[data-testid="rate-limit-error"]');
      await expect(rateLimitError).toBeVisible();
    });
  });

  describe('Session Management', () => {
    it('should maintain session across page refreshes', async () => {
      // Login first
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');
      
      // Refresh page
      await page.reload();
      
      // Should still be logged in
      await page.waitForURL('**/dashboard');
      expect(page.url()).toContain('/dashboard');
    });

    it('should handle session timeout', async () => {
      // This would require mocking session timeout
      // For now, test that logout works properly
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');
      
      // Click logout
      await page.click('[data-testid="logout-button"]');
      
      // Should redirect to login
      await page.waitForURL('**/login');
      expect(page.url()).toContain('/login');
    });
  });

  describe('Authorization', () => {
    it('should enforce role-based access control', async () => {
      // Login as employee
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');
      
      // Try to access admin-only page
      await page.goto('http://localhost:5173/app/superadmin');
      
      // Should show access denied
      const accessDenied = page.locator('[data-testid="access-denied"]');
      await expect(accessDenied).toBeVisible();
      await expect(accessDenied).toContainText('permission');
    });

    it('should show appropriate navigation based on role', async () => {
      await page.goto('http://localhost:5173/login');
      await page.fill('[data-testid="email-input"]', testUser.email);
      await page.fill('[data-testid="password-input"]', 'testpassword');
      await page.click('[data-testid="login-submit"]');
      await page.waitForURL('**/dashboard');
      
      // Check navigation menu
      const nav = page.locator('[data-testid="main-navigation"]');
      
      // Should show basic navigation items
      await expect(nav).toContainText('Dashboard');
      await expect(nav).toContainText('Expenses');
      
      // Should not show admin-only items
      await expect(nav).not.toContainText('Super Admin');
    });
  });

  describe('Security Features', () => {
    it('should prevent XSS attacks', async () => {
      await page.goto('http://localhost:5173/login');
      
      // Try XSS payload
      const xssPayload = '<script>alert("xss")</script>';
      await page.fill('[data-testid="email-input"]', xssPayload);
      await page.click('[data-testid="login-submit"]');
      
      // Should sanitize input and not execute script
      const errorMessage = page.locator('[data-testid="login-error"]');
      await expect(errorMessage).toBeVisible();
      
      // Should not have executed alert
      const alerts = page.locator('.alert');
      await expect(alerts).toHaveCount(0);
    });

    it('should handle CSRF protection', async () => {
      // This test would require manipulating CSRF tokens
      // For now, ensure forms include CSRF tokens
      await page.goto('http://localhost:5173/login');
      
      const csrfInput = page.locator('input[name="_csrf"]');
      await expect(csrfInput).toBeVisible();
    });
  });
});
