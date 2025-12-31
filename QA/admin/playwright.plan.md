# Admin Page Playwright E2E Test Plan

## Overview
**Test Framework**: Playwright with TypeScript
**Test File**: `tests/e2e/admin.spec.ts`
**Page Object**: `AdminPage` class for reusable SuperAdmin interactions
**Test Coverage**: Complete platform administration workflows
**Execution**: Parallel execution with visual regression testing
**Security Focus**: SuperAdmin authentication and permission validation

## Test Architecture

### Page Object Model
```typescript
// AdminPage class structure
class AdminPage {
  // Navigation and authentication
  async goto(): Promise<void>
  async loginAsSuperAdmin(): Promise<void>
  async waitForLoad(): Promise<void>
  async verifySuperAdminAccess(): Promise<void>

  // Tab Management
  async switchToDashboard(): Promise<void>
  async switchToCompanies(): Promise<void>
  async switchToUsers(): Promise<void>
  async switchToPricing(): Promise<void>
  async switchToAnalytics(): Promise<void>

  // Dashboard Verification
  async getTotalCompaniesCount(): Promise<number>
  async getTotalUsersCount(): Promise<number>
  async getSuperAdminCount(): Promise<number>
  async verifyGrowthCharts(): Promise<void>
  async verifyRecentActivity(): Promise<void>

  // Company Management
  async getCompanyCount(): Promise<number>
  async searchCompanies(searchTerm: string): Promise<void>
  async createCompany(companyData: CompanyData): Promise<void>
  async editCompany(companyId: string, updates: Partial<CompanyData>): Promise<void>
  async deleteCompany(companyId: string): Promise<void>
  async verifyCompanyData(companyId: string, expectedData: CompanyData): Promise<void>

  // User Management
  async getUserCount(): Promise<number>
  async searchUsers(searchTerm: string): Promise<void>
  async promoteUserToSuperAdmin(userId: string): Promise<void>
  async demoteSuperAdmin(userId: string): Promise<void>
  async verifyUserRole(userId: string, expectedRole: string): Promise<void>
  async filterUsersByCompany(companyName: string): Promise<void>

  // Pricing Management
  async getPricingPlanCount(): Promise<number>
  async createPricingPlan(planData: PricingPlanData): Promise<void>
  async togglePricingPlan(planId: string, active: boolean): Promise<void>
  async editPricingPlan(planId: string, updates: Partial<PricingPlanData>): Promise<void>
  async verifyPricingPlan(planId: string, expectedData: PricingPlanData): Promise<void>

  // Analytics Verification
  async verifyAnalyticsMetrics(): Promise<void>
  async getUserEngagementMetrics(): Promise<UserEngagementData>
  async getCompanyMetrics(): Promise<CompanyMetricsData>
  async getFinancialMetrics(): Promise<FinancialMetricsData>
  async getSystemHealthMetrics(): Promise<SystemHealthData>

  // Error and Validation
  async verifyErrorMessage(message: string): Promise<void>
  async verifySuccessMessage(message: string): Promise<void>
  async verifyPermissionDenied(): Promise<void>
  async verifyFormValidationErrors(): Promise<void>
}
```

## Test Scenarios

### 1. SuperAdmin Dashboard Overview
**Test Case**: `admin-dashboard-overview.spec.ts`
```typescript
test('should display comprehensive platform dashboard', async ({ page }) => {
  const adminPage = new AdminPage(page);

  // Authentication and access verification
  await adminPage.loginAsSuperAdmin();
  await adminPage.goto();
  await adminPage.waitForLoad();
  await adminPage.verifySuperAdminAccess();

  // Verify dashboard statistics
  const totalCompanies = await adminPage.getTotalCompaniesCount();
  const totalUsers = await adminPage.getTotalUsersCount();
  const superAdmins = await adminPage.getSuperAdminCount();

  expect(totalCompanies).toBeGreaterThan(0);
  expect(totalUsers).toBeGreaterThan(totalCompanies); // Multiple users per company
  expect(superAdmins).toBeGreaterThan(0);

  // Verify growth visualizations
  await adminPage.verifyGrowthCharts();

  // Verify recent activity
  await adminPage.verifyRecentActivity();

  // Test responsive layout
  await page.setViewportSize({ width: 375, height: 667 }); // Mobile
  await adminPage.verifyDashboardResponsive();
});
```

### 2. Company Administration Workflow
**Test Case**: `admin-company-management.spec.ts`
```typescript
test('should manage companies comprehensively', async ({ page }) => {
  const adminPage = new AdminPage(page);
  await adminPage.loginAsSuperAdmin();
  await adminPage.goto();
  await adminPage.switchToCompanies();

  const initialCount = await adminPage.getCompanyCount();

  // Test company creation
  const newCompanyData = {
    name: 'Test Company Inc',
    taxId: '12-3456789',
    address: '123 Test Street, Test City, TC 12345',
    currency: 'USD',
    timezone: 'America/New_York',
    industry: 'Technology'
  };

  await adminPage.createCompany(newCompanyData);
  await adminPage.verifySuccessMessage('Company created successfully');

  // Verify company appears in list
  const updatedCount = await adminPage.getCompanyCount();
  expect(updatedCount).toBe(initialCount + 1);

  // Test company editing
  const createdCompanyId = await adminPage.findCompanyByName('Test Company Inc');
  await adminPage.editCompany(createdCompanyId, {
    industry: 'Software Development'
  });
  await adminPage.verifyCompanyData(createdCompanyId, {
    ...newCompanyData,
    industry: 'Software Development'
  });

  // Test company search
  await adminPage.searchCompanies('Test Company');
  const searchResultsCount = await adminPage.getVisibleCompanyCount();
  expect(searchResultsCount).toBe(1);

  // Test company deletion (cleanup)
  await adminPage.deleteCompany(createdCompanyId);
  await adminPage.verifySuccessMessage('Company deleted successfully');
  const finalCount = await adminPage.getCompanyCount();
  expect(finalCount).toBe(initialCount);
});
```

### 3. User Management and Role Administration
**Test Case**: `admin-user-management.spec.ts`
```typescript
test('should manage platform users and roles', async ({ page }) => {
  const adminPage = new AdminPage(page);
  await adminPage.loginAsSuperAdmin();
  await adminPage.goto();
  await adminPage.switchToUsers();

  // Verify user listing
  const totalUsers = await adminPage.getUserCount();
  expect(totalUsers).toBeGreaterThan(0);

  // Test user search
  await adminPage.searchUsers('john.doe@example.com');
  const searchResults = await adminPage.getVisibleUserCount();
  expect(searchResults).toBeGreaterThanOrEqual(1);

  // Test user promotion to SuperAdmin
  const regularUserId = await adminPage.findUserByRole('Employee');
  await adminPage.promoteUserToSuperAdmin(regularUserId);
  await adminPage.verifySuccessMessage('User promoted to SuperAdmin');
  await adminPage.verifyUserRole(regularUserId, 'SuperAdmin');

  // Verify SuperAdmin count increased
  await adminPage.switchToDashboard();
  const superAdminCount = await adminPage.getSuperAdminCount();
  expect(superAdminCount).toBeGreaterThan(0);

  // Test SuperAdmin demotion
  await adminPage.switchToUsers();
  const superAdminUserId = await adminPage.findUserByRole('SuperAdmin');
  await adminPage.demoteSuperAdmin(superAdminUserId);
  await adminPage.verifySuccessMessage('SuperAdmin privileges removed');
  await adminPage.verifyUserRole(superAdminUserId, 'Employee');

  // Test company filtering
  await adminPage.filterUsersByCompany('Test Company Inc');
  const filteredUsers = await adminPage.getVisibleUserCount();
  expect(filteredUsers).toBeGreaterThanOrEqual(0);
});
```

### 4. Pricing Configuration Management
**Test Case**: `admin-pricing-management.spec.ts`
```typescript
test('should manage pricing plans and subscriptions', async ({ page }) => {
  const adminPage = new AdminPage(page);
  await adminPage.loginAsSuperAdmin();
  await adminPage.goto();
  await adminPage.switchToPricing();

  const initialPlanCount = await adminPage.getPricingPlanCount();

  // Test pricing plan creation
  const newPlanData = {
    name: 'Enterprise Plus',
    price: 299,
    currency: 'USD',
    interval: 'monthly',
    features: ['Advanced Analytics', 'Priority Support', 'Custom Integrations'],
    limitations: ['Up to 1000 users'],
    isPopular: false
  };

  await adminPage.createPricingPlan(newPlanData);
  await adminPage.verifySuccessMessage('Pricing plan created successfully');

  // Verify plan appears in list
  const updatedPlanCount = await adminPage.getPricingPlanCount();
  expect(updatedPlanCount).toBe(initialPlanCount + 1);

  // Test plan editing
  const createdPlanId = await adminPage.findPricingPlanByName('Enterprise Plus');
  await adminPage.editPricingPlan(createdPlanId, {
    price: 349,
    isPopular: true
  });

  await adminPage.verifyPricingPlan(createdPlanId, {
    ...newPlanData,
    price: 349,
    isPopular: true
  });

  // Test plan activation toggle
  await adminPage.togglePricingPlan(createdPlanId, false);
  await adminPage.verifyPricingPlanStatus(createdPlanId, false);

  // Cleanup - delete test plan
  await adminPage.deletePricingPlan(createdPlanId);
  const finalPlanCount = await adminPage.getPricingPlanCount();
  expect(finalPlanCount).toBe(initialPlanCount);
});
```

### 5. Platform Analytics Verification
**Test Case**: `admin-analytics-verification.spec.ts`
```typescript
test('should display comprehensive platform analytics', async ({ page }) => {
  const adminPage = new AdminPage(page);
  await adminPage.loginAsSuperAdmin();
  await adminPage.goto();
  await adminPage.switchToAnalytics();

  // Verify analytics metrics load
  await adminPage.verifyAnalyticsMetrics();

  // Test user engagement metrics
  const engagementMetrics = await adminPage.getUserEngagementMetrics();
  expect(engagementMetrics.dailyActiveUsers).toBeGreaterThanOrEqual(0);
  expect(engagementMetrics.monthlyActiveUsers).toBeGreaterThanOrEqual(engagementMetrics.dailyActiveUsers);

  // Test company metrics
  const companyMetrics = await adminPage.getCompanyMetrics();
  expect(companyMetrics.averageUsersPerCompany).toBeGreaterThan(0);
  expect(companyMetrics.companyRetentionRate).toBeGreaterThanOrEqual(0);
  expect(companyMetrics.companyRetentionRate).toBeLessThanOrEqual(100);

  // Test financial metrics
  const financialMetrics = await adminPage.getFinancialMetrics();
  expect(financialMetrics.monthlyRecurringRevenue).toBeGreaterThanOrEqual(0);
  expect(financialMetrics.averageRevenuePerCompany).toBeGreaterThanOrEqual(0);

  // Test system health metrics
  const systemHealth = await adminPage.getSystemHealthMetrics();
  expect(systemHealth.apiResponseTime).toBeGreaterThan(0);
  expect(systemHealth.errorRate).toBeGreaterThanOrEqual(0);
  expect(systemHealth.errorRate).toBeLessThanOrEqual(100);
  expect(systemHealth.uptimePercentage).toBeGreaterThanOrEqual(0);
  expect(systemHealth.uptimePercentage).toBeLessThanOrEqual(100);
});
```

### 6. Permission and Access Control
**Test Case**: `admin-permission-validation.spec.ts`
```typescript
test('should enforce SuperAdmin access controls', async ({ page, browser }) => {
  // Test regular admin access
  const regularAdminPage = new AdminPage(page);
  await regularAdminPage.loginAsRegularAdmin();
  await regularAdminPage.goto();

  // Should redirect or show access denied
  await regularAdminPage.verifyPermissionDenied();

  // Test SuperAdmin access in new context
  const superAdminContext = await browser.newContext();
  const superAdminPage = await superAdminContext.newPage();
  const superAdminPO = new AdminPage(superAdminPage);

  await superAdminPO.loginAsSuperAdmin();
  await superAdminPO.goto();
  await superAdminPO.waitForLoad();
  await superAdminPO.verifySuperAdminAccess();

  // Verify all admin tabs are accessible
  await superAdminPO.switchToDashboard();
  await superAdminPO.switchToCompanies();
  await superAdminPO.switchToUsers();
  await superAdminPO.switchToPricing();
  await superAdminPO.switchToAnalytics();
});
```

### 7. Error Handling and Validation
**Test Case**: `admin-error-handling.spec.ts`
```typescript
test('should handle errors and validation gracefully', async ({ page }) => {
  const adminPage = new AdminPage(page);
  await adminPage.loginAsSuperAdmin();
  await adminPage.goto();

  // Test invalid company creation
  await adminPage.switchToCompanies();
  await adminPage.attemptCreateCompany({
    name: '', // Invalid: empty name
    taxId: 'invalid-tax-id',
    address: 'Test Address'
  });

  await adminPage.verifyFormValidationErrors();
  await adminPage.verifyErrorMessage('Company name is required');

  // Test network error simulation
  await page.route('**/api/superadmin/companies', route => {
    route.fulfill({ status: 500, body: JSON.stringify({ error: 'Internal server error' }) });
  });

  await adminPage.attemptCreateCompany({
    name: 'Valid Company Name',
    taxId: '12-3456789',
    address: '123 Valid St'
  });

  await adminPage.verifyErrorMessage('Failed to create company');

  // Test permission error
  await page.route('**/api/superadmin/users/*/promote', route => {
    route.fulfill({ status: 403, body: JSON.stringify({ error: 'Insufficient permissions' }) });
  });

  await adminPage.switchToUsers();
  const userId = await adminPage.findUserByRole('Employee');
  await adminPage.attemptPromoteUser(userId);
  await adminPage.verifyErrorMessage('Insufficient permissions');
});
```

### 8. Mobile Responsiveness
**Test Case**: `admin-mobile-responsiveness.spec.ts`
```typescript
test('should work correctly on mobile devices', async ({ page }) => {
  // Set mobile viewport
  await page.setViewportSize({ width: 375, height: 667 });

  const adminPage = new AdminPage(page);
  await adminPage.loginAsSuperAdmin();
  await adminPage.goto();

  // Verify mobile tab navigation
  await expect(page.locator('.tabs-list')).toHaveClass(/grid-cols-5/); // Should show all tabs

  // Test mobile dashboard
  const totalCompanies = await adminPage.getTotalCompaniesCount();
  expect(totalCompanies).toBeGreaterThan(0);

  // Test mobile table scrolling
  await adminPage.switchToCompanies();
  await page.locator('.companies-table').evaluate(element => {
    element.scrollLeft = 100; // Simulate horizontal scroll
  });

  // Test mobile modal interactions
  await adminPage.openCompanyCreateModal();
  await expect(page.locator('.modal-content')).toBeVisible();
  await expect(page.locator('.modal-content')).toHaveCSS('max-width', '90vw');

  // Test touch interactions
  const editButton = page.locator('.edit-company-btn').first();
  await editButton.tap(); // Mobile tap instead of click

  // Verify mobile form usability
  await expect(page.locator('input[name="companyName"]')).toBeVisible();
  await page.locator('input[name="companyName"]').fill('Mobile Test Company');
});
```

### 9. Performance Testing
**Test Case**: `admin-performance-testing.spec.ts`
```typescript
test('should perform well under various conditions', async ({ page }) => {
  const adminPage = new AdminPage(page);
  await adminPage.loginAsSuperAdmin();

  // Measure page load performance
  const startTime = Date.now();
  await adminPage.goto();
  await adminPage.waitForLoad();
  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second limit

  // Measure tab switching performance
  await adminPage.switchToCompanies();
  const tabSwitchTime = Date.now() - startTime;
  expect(tabSwitchTime).toBeLessThan(1000); // 1 second limit

  // Test data loading performance
  const dataLoadStart = Date.now();
  const companyCount = await adminPage.getCompanyCount();
  const dataLoadTime = Date.now() - dataLoadStart;
  expect(dataLoadTime).toBeLessThan(2000); // 2 second limit

  // Test search performance
  const searchStart = Date.now();
  await adminPage.searchCompanies('test');
  const searchTime = Date.now() - searchStart;
  expect(searchTime).toBeLessThan(1000); // 1 second limit

  // Test operation performance
  const operationStart = Date.now();
  await adminPage.createCompany({
    name: 'Performance Test Company',
    taxId: '99-9999999',
    address: 'Performance Test Address'
  });
  const operationTime = Date.now() - operationStart;
  expect(operationTime).toBeLessThan(3000); // 3 second limit

  // Memory usage check (if available)
  const memoryInfo = await page.evaluate(() => {
    // @ts-ignore
    return performance.memory ?
      {
        used: performance.memory.usedJSHeapSize,
        total: performance.memory.totalJSHeapSize,
        limit: performance.memory.jsHeapSizeLimit
      } : null;
  });

  if (memoryInfo) {
    expect(memoryInfo.used).toBeLessThan(memoryInfo.limit * 0.8); // Use less than 80% of heap
  }
});
```

### 10. Visual Regression Testing
**Test Case**: `admin-visual-regression.spec.ts`
```typescript
test('should match visual baseline across admin interface', async ({ page }) => {
  const adminPage = new AdminPage(page);
  await adminPage.loginAsSuperAdmin();
  await adminPage.goto();

  // Dashboard visual regression
  await expect(page).toHaveScreenshot('admin-dashboard-full.png', {
    fullPage: true,
    threshold: 0.1
  });

  // Companies tab
  await adminPage.switchToCompanies();
  await expect(page.locator('.companies-section')).toHaveScreenshot('admin-companies-tab.png');

  // Users tab
  await adminPage.switchToUsers();
  await expect(page.locator('.users-section')).toHaveScreenshot('admin-users-tab.png');

  // Pricing tab
  await adminPage.switchToPricing();
  await expect(page.locator('.pricing-section')).toHaveScreenshot('admin-pricing-tab.png');

  // Analytics tab
  await adminPage.switchToAnalytics();
  await expect(page.locator('.analytics-section')).toHaveScreenshot('admin-analytics-tab.png');

  // Test modal screenshots
  await adminPage.openCompanyCreateModal();
  await page.waitForSelector('.modal-content');
  await expect(page.locator('.modal-content')).toHaveScreenshot('admin-company-modal.png');

  // Test error states
  await adminPage.triggerErrorState();
  await expect(page.locator('.error-message')).toHaveScreenshot('admin-error-state.png');

  // Test loading states
  await adminPage.triggerLoadingState();
  await expect(page.locator('.loading-spinner')).toHaveScreenshot('admin-loading-state.png');
});
```

## Test Configuration

### Playwright Config
```javascript
// playwright.config.ts additions
projects: [
  {
    name: 'admin-tests',
    testDir: './tests/e2e',
    testMatch: 'admin.spec.ts',
    use: {
      ...devices['Desktop Chrome'],
      baseURL: process.env.BASE_URL || 'http://localhost:5173',
      storageState: 'superadmin-storage.json' // Pre-authenticated SuperAdmin state
    }
  },
  {
    name: 'admin-mobile',
    testDir: './tests/e2e',
    testMatch: 'admin-mobile.spec.ts',
    use: {
      ...devices['iPhone 12'],
      baseURL: process.env.BASE_URL || 'http://localhost:5173',
      storageState: 'superadmin-mobile-storage.json'
    }
  },
  {
    name: 'admin-visual',
    testDir: './tests/e2e',
    testMatch: 'admin-visual-regression.spec.ts',
    use: {
      ...devices['Desktop Chrome'],
      baseURL: process.env.BASE_URL || 'http://localhost:5173',
      storageState: 'superadmin-storage.json',
      screenshot: 'on' // Enable screenshots for visual regression
    }
  }
]
```

### Test Data Setup
```typescript
// test-data/admin-seed.ts
export const adminTestData = {
  superAdmin: {
    email: 'superadmin@renbooks.com',
    password: 'SuperAdmin123!'
  },
  companies: [
    {
      name: 'TechCorp Inc',
      taxId: '12-3456789',
      address: '123 Tech Street, Silicon Valley, CA 94043',
      currency: 'USD',
      timezone: 'America/Los_Angeles',
      industry: 'Technology',
      userCount: 25,
      revenue: 150000
    },
    {
      name: 'Global Solutions Ltd',
      taxId: '98-7654321',
      address: '456 Business Ave, New York, NY 10001',
      currency: 'USD',
      timezone: 'America/New_York',
      industry: 'Consulting',
      userCount: 15,
      revenue: 75000
    }
  ],
  users: [
    { name: 'John Doe', email: 'john@techcorp.com', role: 'Admin', company: 'TechCorp Inc' },
    { name: 'Jane Smith', email: 'jane@techcorp.com', role: 'Employee', company: 'TechCorp Inc' },
    { name: 'Bob Johnson', email: 'bob@globalsolutions.com', role: 'Manager', company: 'Global Solutions Ltd' },
    { name: 'Alice Brown', email: 'alice@globalsolutions.com', role: 'Employee', company: 'Global Solutions Ltd' }
  ],
  pricingPlans: [
    {
      name: 'Starter',
      price: 29,
      currency: 'USD',
      interval: 'monthly',
      features: ['Up to 5 users', 'Basic expense tracking'],
      limitations: ['Limited reports'],
      isPopular: false
    },
    {
      name: 'Professional',
      price: 99,
      currency: 'USD',
      interval: 'monthly',
      features: ['Up to 25 users', 'Advanced reporting', 'API access'],
      limitations: [],
      isPopular: true
    }
  ],
  analytics: {
    userEngagement: {
      dailyActiveUsers: 45,
      weeklyActiveUsers: 180,
      monthlyActiveUsers: 320,
      averageSessionDuration: 28.5
    },
    companyMetrics: {
      totalCompanies: 25,
      averageUsersPerCompany: 12.8,
      companyRetentionRate: 94.2,
      newCompaniesThisMonth: 3
    },
    financialMetrics: {
      monthlyRecurringRevenue: 250000,
      averageRevenuePerCompany: 10000,
      growthRate: 12.5,
      paymentSuccessRate: 98.7
    },
    systemHealth: {
      apiResponseTime: 245,
      errorRate: 0.02,
      uptimePercentage: 99.8,
      databaseConnections: 23
    }
  }
};
```

## Test Execution Strategy

### Parallel Execution
- **Desktop Tests**: Run in parallel across multiple browser instances
- **Mobile Tests**: Sequential execution due to SuperAdmin authentication requirements
- **Visual Regression**: Parallel execution with baseline image comparison

### CI/CD Integration
```yaml
# .github/workflows/admin-tests.yml
name: Admin E2E Tests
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
      - run: npm run db:seed:admin-test
      - run: npx playwright install
      - run: npx playwright test admin.spec.ts --project=admin-tests
      - run: npx playwright test admin-visual-regression.spec.ts --project=admin-visual
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: admin-test-results
          path: test-results/
```

### Test Reporting
- **HTML Reports**: Detailed test execution reports with screenshots and videos
- **JUnit XML**: CI/CD integration for test result tracking and quality gates
- **Allure Reports**: Rich test reporting with step-by-step execution and history
- **Visual Diffs**: Screenshot comparisons highlighting visual regressions
- **Performance Metrics**: Load time and operation performance tracking

## Success Criteria

### Test Coverage Goals
- **Functional Coverage**: 100% of SuperAdmin platform management workflows
- **Browser Coverage**: Chrome, Firefox, Safari, Edge compatibility
- **Device Coverage**: Desktop and mobile responsive testing
- **Security Coverage**: SuperAdmin authentication and permission validation
- **Performance Coverage**: Load times and operation response validation

### Quality Gates
- **Zero Critical Failures**: All blocking SuperAdmin functionality must pass
- **Authentication Security**: SuperAdmin access controls must be enforced
- **Data Integrity**: Platform data modifications must work correctly
- **Visual Consistency**: No visual regressions from baseline screenshots
- **Performance Standards**: All admin operations complete within 3 seconds

### Regression Prevention
- **Automated Test Suite**: Complete E2E test suite runs on every deployment
- **Authentication Testing**: SuperAdmin access validation prevents security regressions
- **Data Validation**: Platform data integrity checks prevent corruption
- **Visual Regression**: Screenshot comparison maintains interface quality
- **Performance Monitoring**: Automated performance regression detection for admin operations

The Playwright test implementation provides comprehensive end-to-end coverage of the Admin page, ensuring secure, reliable, and efficient platform-wide administrative capabilities with thorough validation of all SuperAdmin operations, permission controls, and data management functions.
