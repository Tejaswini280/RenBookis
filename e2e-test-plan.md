# 🧪 E2E Test Plan - RenBooks Critical Workflows

## Executive Summary

### Current Test Coverage
- **Unit Tests**: 27 test files (components, hooks, utilities)
- **API Tests**: 15+ test files (CRUD operations)
- **E2E Tests**: 3 Playwright tests (basic auth only)
- **Coverage Gap**: <5% of critical business workflows tested

### Test Strategy
**Priority Focus**: Authentication, authorization, and core business workflows
**Tools**: Playwright for E2E, Vitest for unit/API, Testing Library for components
**Coverage Target**: 80% of critical user journeys

---

## 🎯 Critical User Journeys

### 1. Authentication & Session Management

#### **Test Case: User Login Flow**
```typescript
// File: tests/e2e/auth/login.spec.ts
test('complete login workflow', async ({ page }) => {
  // Navigate to login page
  await page.goto('/login');

  // Enter credentials
  await page.fill('[data-testid="email"]', 'admin@renbooks.com');
  await page.fill('[data-testid="password"]', 'demo123');

  // Submit login
  await page.click('[data-testid="login-button"]');

  // Verify redirect to dashboard
  await expect(page).toHaveURL('/app/dashboard');

  // Verify user session created
  await expect(page.locator('[data-testid="user-avatar"]')).toBeVisible();

  // Verify session recorded in work tracking
  // API call to verify UserSession created
});
```

#### **Test Case: MFA Login Flow**
```typescript
test('MFA authentication workflow', async ({ page }) => {
  // Login with MFA-enabled user
  await loginWithCredentials(page, 'mfauser@renbooks.com', 'password');

  // Verify MFA challenge displayed
  await expect(page.locator('[data-testid="mfa-code"]')).toBeVisible();

  // Enter valid TOTP code
  await page.fill('[data-testid="mfa-code"]', '123456');

  // Submit MFA
  await page.click('[data-testid="mfa-submit"]');

  // Verify successful login
  await expect(page).toHaveURL('/app/dashboard');
});
```

#### **Test Case: Logout & Session Cleanup**
```typescript
test('logout and session termination', async ({ page }) => {
  // Login first
  await loginAsAdmin(page);

  // Click logout
  await page.click('[data-testid="logout-button"]');

  // Verify redirect to login
  await expect(page).toHaveURL('/login');

  // Verify session marked inactive
  // API verification: UserSession.logoutTime set, isActive: false

  // Verify token invalidated
  await page.goto('/app/dashboard');
  await expect(page).toHaveURL('/login'); // Should redirect
});
```

#### **Test Case: Work Tracking Session Recording**
```typescript
test('work tracking session creation', async ({ page }) => {
  // Login and verify session created
  await loginAsAdmin(page);

  // API: Verify UserSession record created with:
  // - loginTime set
  // - ipAddress captured
  // - deviceInfo parsed
  // - isActive: true

  // Logout and verify session updated
  await logout(page);

  // API: Verify UserSession updated with:
  // - logoutTime set
  // - duration calculated
  // - isActive: false
});
```

### 2. Expense Management Workflow

#### **Test Case: Complete Expense Submission**
```typescript
test('expense creation and approval workflow', async ({ page }) => {
  // Login as employee
  await loginAsEmployee(page);

  // Navigate to expenses
  await page.goto('/app/expenses');

  // Click add expense
  await page.click('[data-testid="add-expense"]');

  // Fill expense form
  await page.fill('[data-testid="amount"]', '150.00');
  await page.selectOption('[data-testid="category"]', 'Office Supplies');
  await page.fill('[data-testid="description"]', 'Test expense');
  await uploadReceipt(page, 'receipt.jpg');

  // Submit expense
  await page.click('[data-testid="submit-expense"]');

  // Verify expense created and in Draft status
  await expect(page.locator('[data-testid="expense-status"]')).toContainText('Draft');

  // Switch to admin user
  await logout(page);
  await loginAsAdmin(page);

  // Navigate to expense approvals
  await page.goto('/app/expenses');

  // Find and approve expense
  await page.click('[data-testid="approve-expense"]');

  // Verify status changed to Approved
  await expect(page.locator('[data-testid="expense-status"]')).toContainText('Approved');
});
```

#### **Test Case: Bulk Expense Operations**
```typescript
test('bulk expense approval', async ({ page }) => {
  // Create multiple expenses as employee
  await loginAsEmployee(page);
  await createMultipleExpenses(page, 3);

  // Login as admin
  await logout(page);
  await loginAsAdmin(page);

  // Select multiple expenses
  await page.check('[data-testid="expense-checkbox"]:nth-child(1)');
  await page.check('[data-testid="expense-checkbox"]:nth-child(2)');

  // Perform bulk approve
  await page.click('[data-testid="bulk-approve"]');

  // Verify all selected expenses approved
  await expect(page.locator('[data-testid="expense-status"]')).toHaveText(['Approved', 'Approved']);
});
```

### 3. RBAC & Permission Testing

#### **Test Case: Role-Based Access Control**
```typescript
test('RBAC permission enforcement', async ({ page }) => {
  // Login as employee (limited permissions)
  await loginAsEmployee(page);

  // Try to access admin-only page
  await page.goto('/app/rbac');

  // Verify access denied
  await expect(page.locator('[data-testid="access-denied"]')).toBeVisible();

  // Try admin-only action
  await page.goto('/app/expenses');
  await page.click('[data-testid="expense-checkbox"]');
  await expect(page.locator('[data-testid="bulk-approve"]')).not.toBeVisible();

  // Login as admin
  await logout(page);
  await loginAsAdmin(page);

  // Verify admin access works
  await page.goto('/app/rbac');
  await expect(page.locator('[data-testid="rbac-matrix"]')).toBeVisible();
});
```

#### **Test Case: Work Tracking Permissions**
```typescript
test('work tracking access control', async ({ page }) => {
  // Login as employee
  await loginAsEmployee(page);

  // Try to access work tracking
  await page.goto('/app/work-tracking');

  // Verify access granted (session:read permission)
  await expect(page.locator('[data-testid="session-history"]')).toBeVisible();

  // Verify admin-only features hidden
  await expect(page.locator('[data-testid="admin-corrections"]')).not.toBeVisible();

  // Login as admin
  await logout(page);
  await loginAsAdmin(page);

  // Verify full access
  await page.goto('/app/work-tracking');
  await expect(page.locator('[data-testid="admin-corrections"]')).toBeVisible();
});
```

### 4. File Upload & Document Management

#### **Test Case: Receipt Upload & OCR**
```typescript
test('receipt upload and OCR processing', async ({ page }) => {
  // Login and navigate to expenses
  await loginAsEmployee(page);
  await page.goto('/app/expenses');

  // Add new expense with receipt
  await page.click('[data-testid="add-expense"]');
  await page.fill('[data-testid="amount"]', '75.50');
  await page.selectOption('[data-testid="category"]', 'Meals');

  // Upload receipt image
  const fileInput = page.locator('[data-testid="receipt-upload"]');
  await fileInput.setInputFiles('./test-files/receipt.jpg');

  // Verify OCR processing starts
  await expect(page.locator('[data-testid="ocr-processing"]')).toBeVisible();

  // Wait for OCR completion
  await expect(page.locator('[data-testid="ocr-complete"]')).toBeVisible();

  // Verify auto-filled data
  await expect(page.locator('[data-testid="merchant"]')).toHaveValue('Auto-filled from OCR');
});
```

### 5. Real-time Features

#### **Test Case: Live Notifications**
```typescript
test('real-time expense notifications', async ({ page, context }) => {
  // Open two browser contexts (admin and employee)
  const adminPage = page;
  const employeePage = await context.newPage();

  // Login as admin in first tab
  await loginAsAdmin(adminPage);
  await adminPage.goto('/app/dashboard');

  // Login as employee in second tab
  await loginAsEmployee(employeePage);
  await employeePage.goto('/app/expenses');

  // Employee creates expense
  await employeePage.click('[data-testid="add-expense"]');
  await employeePage.fill('[data-testid="amount"]', '100.00');
  await employeePage.fill('[data-testid="description"]', 'Test expense');
  await employeePage.click('[data-testid="submit-expense"]');

  // Verify admin receives notification
  await expect(adminPage.locator('[data-testid="notification-bell"]')).toHaveClass(/has-notification/);

  // Click notification
  await adminPage.click('[data-testid="notification-bell"]');

  // Verify notification content
  await expect(adminPage.locator('[data-testid="notification-item"]')).toContainText('New expense submitted');
});
```

---

## 🛠️ Test Infrastructure

### Test Setup Scripts

#### **Global Test Helpers**
```typescript
// tests/e2e/helpers/auth.ts
export async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await page.fill('[data-testid="email"]', 'admin@renbooks.com');
  await page.fill('[data-testid="password"]', 'demo123');
  await page.click('[data-testid="login-button"]');
  await expect(page).toHaveURL('/app/dashboard');
}

export async function loginAsEmployee(page: Page) {
  await page.goto('/login');
  await page.fill('[data-testid="email"]', 'employee@renbooks.com');
  await page.fill('[data-testid="password"]', 'demo123');
  await page.click('[data-testid="login-button"]');
  await expect(page).toHaveURL('/app/dashboard');
}

export async function logout(page: Page) {
  await page.click('[data-testid="user-menu"]');
  await page.click('[data-testid="logout-button"]');
  await expect(page).toHaveURL('/login');
}
```

#### **Database Test Helpers**
```typescript
// tests/e2e/helpers/database.ts
export async function resetTestData() {
  // Call dev seed endpoint
  await fetch('/api/dev/seed', { method: 'POST' });
}

export async function createTestExpense(data: ExpenseData) {
  const response = await fetch('/api/expenses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return response.json();
}
```

### Test Data Management

#### **Test User Accounts**
```json
{
  "admin": {
    "email": "admin@renbooks.com",
    "password": "demo123",
    "role": "Admin",
    "permissions": ["*"]
  },
  "employee": {
    "email": "employee@renbooks.com",
    "password": "demo123",
    "role": "Employee",
    "permissions": ["expense:create", "session:read"]
  },
  "accountant": {
    "email": "accountant@renbooks.com",
    "password": "demo123",
    "role": "Accountant",
    "permissions": ["expense:approve", "report:view"]
  }
}
```

#### **Test File Assets**
```
tests/e2e/assets/
├── receipts/
│   ├── valid-receipt.jpg
│   ├── large-file.pdf (15MB - should fail)
│   └── malicious.exe (should be rejected)
├── documents/
│   ├── expense-report.xlsx
│   └── timesheet.csv
└── images/
    ├── avatar.jpg
    └── company-logo.png
```

---

## 📊 Test Execution Strategy

### CI/CD Integration

#### **GitHub Actions Workflow**
```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: npm ci
      - name: Setup database
        run: |
          docker run -d --name postgres -e POSTGRES_PASSWORD=test postgres:14
          npm run db:migrate
          npm run db:seed:test
      - name: Run E2E tests
        run: npx playwright test
      - name: Upload test results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-results
          path: test-results/
```

### Test Environments

#### **Test Database Configuration**
```typescript
// tests/e2e/config/database.ts
export const testDbConfig = {
  url: process.env.TEST_DATABASE_URL || 'postgresql://test:test@localhost:5432/renbooks_test',
  seedScript: './server/prisma/seeds/test-seed.ts'
};
```

#### **Test Server Configuration**
```typescript
// tests/e2e/config/server.ts
export const testServerConfig = {
  port: 4001,
  frontendUrl: 'http://localhost:5173',
  apiUrl: 'http://localhost:4001',
  environment: 'test'
};
```

---

## 📈 Test Coverage Metrics

### Target Coverage by Feature

| Feature Category | Current Coverage | Target Coverage | Priority |
|------------------|------------------|-----------------|----------|
| Authentication | 10% | 95% | P0 |
| Authorization | 5% | 90% | P0 |
| Expense Management | 15% | 85% | P0 |
| Work Tracking | 0% | 95% | P0 |
| File Upload | 20% | 80% | P1 |
| Real-time Features | 0% | 70% | P1 |
| Admin Functions | 5% | 75% | P1 |
| Reports | 10% | 60% | P2 |

### Test Execution Times

#### **Expected Test Durations**
- **Unit Tests**: < 2 minutes
- **API Tests**: < 5 minutes
- **E2E Tests**: < 15 minutes
- **Full Test Suite**: < 25 minutes

---

## 🚨 Test Failure Handling

### Critical Test Failures

#### **Authentication Failures**
```
If login tests fail:
1. Check JWT configuration
2. Verify database connectivity
3. Check session creation logic
4. Validate cookie settings
```

#### **Authorization Failures**
```
If RBAC tests fail:
1. Check permission definitions
2. Verify middleware configuration
3. Validate role assignments
4. Check session permissions
```

#### **Work Tracking Failures**
```
If session tests fail:
1. Verify UserSession model
2. Check migration status
3. Validate session creation logic
4. Test duration calculations
```

### Automated Failure Analysis

#### **Screenshot & Video Capture**
```typescript
// playwright.config.ts
export default defineConfig({
  use: {
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  reporter: [
    ['html'],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['github']
  ]
});
```

---

## 📋 Implementation Roadmap

### Phase 1: Core Authentication (Week 1)
1. **Complete Auth Test Suite**
   - Login/logout flows
   - MFA verification
   - Session management
   - Work tracking validation

2. **Test Infrastructure Setup**
   - Database seeding for tests
   - Test user management
   - Helper functions library

### Phase 2: Business Logic Testing (Week 2)
1. **Expense Management Tests**
   - CRUD operations
   - Approval workflows
   - Bulk operations
   - File upload integration

2. **RBAC Permission Tests**
   - Role-based access control
   - Permission enforcement
   - Admin vs employee features

### Phase 3: Advanced Features (Week 3)
1. **Real-time Testing**
   - WebSocket connections
   - Live notifications
   - Collaborative features

2. **Integration Testing**
   - Third-party integrations
   - File processing (OCR)
   - Report generation

### Phase 4: Performance & Security (Week 4)
1. **Performance Testing**
   - Load testing scenarios
   - Response time validation
   - Memory leak detection

2. **Security Testing**
   - SQL injection attempts
   - XSS prevention
   - CSRF protection
   - File upload security

---

## 🏆 Success Criteria

### Test Coverage Targets
- **Line Coverage**: >80% for critical paths
- **Branch Coverage**: >75% for business logic
- **E2E Coverage**: 100% of critical user journeys

### Quality Gates
- **All P0 tests pass** before deployment
- **No security test regressions**
- **Performance benchmarks met**
- **Zero critical accessibility issues**

### Continuous Improvement
- **Weekly test coverage reports**
- **Monthly performance benchmark reviews**
- **Quarterly security testing updates**
- **Automated regression prevention**

---

*This comprehensive E2E test plan ensures RenBooks' critical business workflows are thoroughly validated, with special focus on the new work tracking feature and authentication security.*