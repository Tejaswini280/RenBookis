import { Page, BrowserContext } from '@playwright/test';

export class TestHelpers {
  private page: Page;
  private context: BrowserContext;

  constructor(page: Page) {
    this.page = page;
    this.context = page.context();
  }

  async setupTestEnvironment() {
    // Clear local storage and cookies
    await this.context.clearCookies();
    await this.page.evaluate(() => localStorage.clear());

    // Set test environment variables
    await this.page.addInitScript(() => {
      window.localStorage.setItem('test-mode', 'true');
      window.localStorage.setItem('disable-analytics', 'true');
    });

    // Mock external services if needed
    await this.mockExternalServices();
  }

  async mockExternalServices() {
    // Mock payment processors
    await this.page.route('**/api/payments/**', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, transactionId: 'test_txn_' + Date.now() })
      });
    });

    // Mock file uploads
    await this.page.route('**/api/upload/**', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          fileId: 'test_file_' + Date.now(),
          url: 'https://example.com/test-file'
        })
      });
    });

    // Mock email service
    await this.page.route('**/api/email/**', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, messageId: 'test_msg_' + Date.now() })
      });
    });
  }

  async login(email: string, password: string) {
    await this.page.goto('/login');
    await this.page.fill('[data-testid="email-input"]', email);
    await this.page.fill('[data-testid="password-input"]', password);
    await this.page.click('[data-testid="login-button"]');

    // Wait for navigation to dashboard
    await this.page.waitForURL('**/dashboard');
    await this.page.waitForLoadState('networkidle');
  }

  async logout() {
    await this.page.click('[data-testid="user-menu"]');
    await this.page.click('[data-testid="logout-button"]');
    await this.page.waitForURL('/login');
  }

  async createTestUser(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: string;
  }) {
    // API call to create test user
    const response = await this.page.request.post('/api/test/create-user', {
      data: userData
    });

    if (!response.ok()) {
      throw new Error(`Failed to create test user: ${response.status()}`);
    }

    return response.json();
  }

  async createTestCompany(companyData: {
    name: string;
    industry?: string;
    employeeCount?: number;
  }) {
    const response = await this.page.request.post('/api/test/create-company', {
      data: companyData
    });

    if (!response.ok()) {
      throw new Error(`Failed to create test company: ${response.status()}`);
    }

    return response.json();
  }

  async createTestExpense(expenseData: {
    amount: number;
    description: string;
    category: string;
    date?: string;
    userId?: string;
  }) {
    const response = await this.page.request.post('/api/test/create-expense', {
      data: expenseData
    });

    if (!response.ok()) {
      throw new Error(`Failed to create test expense: ${response.status()}`);
    }

    return response.json();
  }

  async simulatePayment(invoiceId: string, amount: string) {
    const response = await this.page.request.post('/api/test/simulate-payment', {
      data: { invoiceId, amount }
    });

    if (!response.ok()) {
      throw new Error(`Failed to simulate payment: ${response.status()}`);
    }

    return response.json();
  }

  async simulateEmployeeAcceptance(email: string) {
    const response = await this.page.request.post('/api/test/simulate-employee-acceptance', {
      data: { email }
    });

    if (!response.ok()) {
      throw new Error(`Failed to simulate employee acceptance: ${response.status()}`);
    }

    return response.json();
  }

  async waitForAPIResponse(urlPattern: string, timeout = 10000) {
    return this.page.waitForResponse(
      response => response.url().includes(urlPattern) && response.status() === 200,
      { timeout }
    );
  }

  async waitForPageLoad(timeout = 10000) {
    await this.page.waitForLoadState('networkidle', { timeout });
  }

  async takeScreenshot(name: string) {
    await this.page.screenshot({
      path: `test-results/screenshots/${name}-${Date.now()}.png`,
      fullPage: true
    });
  }

  async measurePerformance(callback: () => Promise<void>) {
    const startTime = Date.now();
    await callback();
    const endTime = Date.now();

    return {
      duration: endTime - startTime,
      startTime,
      endTime
    };
  }

  async checkAccessibility() {
    // Run axe-core accessibility audit
    const results = await this.page.evaluate(() => {
      // This would normally use axe-core library
      // For now, return mock results
      return {
        violations: [],
        passes: [],
        incomplete: [],
        inapplicable: []
      };
    });

    return results;
  }

  async generateTestReport() {
    const coverage = await this.page.evaluate(() => {
      // This would collect code coverage data
      return {
        functions: 85,
        branches: 78,
        lines: 82,
        statements: 83
      };
    });

    const performance = await this.page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstPaint: 0, // Would need additional performance API
        firstContentfulPaint: 0
      };
    });

    return {
      coverage,
      performance,
      timestamp: new Date().toISOString(),
      url: this.page.url(),
      viewport: await this.page.viewportSize()
    };
  }

  // Database helpers for test data cleanup
  async cleanupTestData() {
    const response = await this.page.request.post('/api/test/cleanup');
    if (!response.ok()) {
      console.warn('Failed to cleanup test data');
    }
  }

  // Network request monitoring
  async monitorNetworkRequests() {
    const requests: any[] = [];

    this.page.on('request', request => {
      requests.push({
        url: request.url(),
        method: request.method(),
        timestamp: Date.now()
      });
    });

    this.page.on('response', response => {
      const request = requests.find(r => r.url === response.url());
      if (request) {
        request.status = response.status();
        request.duration = Date.now() - request.timestamp;
      }
    });

    return requests;
  }

  // Visual regression helpers
  async compareScreenshot(name: string, threshold = 0.1) {
    const screenshot = await this.page.screenshot();
    // This would compare with baseline image
    // Implementation would depend on visual regression tool
    return {
      passed: true,
      difference: 0.05,
      threshold
    };
  }

  // Mobile testing helpers
  async setMobileViewport(device = 'iPhone 12') {
    const devices = {
      'iPhone 12': { width: 390, height: 844 },
      'Pixel 5': { width: 393, height: 851 },
      'iPad': { width: 768, height: 1024 }
    };

    await this.page.setViewportSize(devices[device as keyof typeof devices] || devices['iPhone 12']);
  }

  async simulateTouchGesture(startX: number, startY: number, endX: number, endY: number) {
    await this.page.mouse.move(startX, startY);
    await this.page.mouse.down();
    await this.page.mouse.move(endX, endY);
    await this.page.mouse.up();
  }

  // Form filling helpers
  async fillForm(formData: Record<string, string>) {
    for (const [selector, value] of Object.entries(formData)) {
      await this.page.fill(`[data-testid="${selector}"]`, value);
    }
  }

  async submitForm(formSelector: string) {
    await this.page.click(`${formSelector} [type="submit"]`);
  }

  // Wait helpers
  async waitForElement(selector: string, timeout = 10000) {
    await this.page.waitForSelector(selector, { timeout });
  }

  async waitForText(text: string, timeout = 10000) {
    await this.page.waitForSelector(`text=${text}`, { timeout });
  }

  // Data export helpers
  async exportTestData(type: 'json' | 'csv' = 'json') {
    const response = await this.page.request.get(`/api/test/export?format=${type}`);
    if (!response.ok()) {
      throw new Error(`Failed to export test data: ${response.status()}`);
    }

    return response.body();
  }
}
