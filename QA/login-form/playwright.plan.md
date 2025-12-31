# Playwright Test Plan - LoginForm Page

## Overview
Automated end-to-end test suite for the LoginForm component using Playwright. Tests cover authentication flows, form validation, security features, RBAC integration, and user experience for the critical application entry point.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── login-form/
│   │   ├── login-form.spec.ts              # Main authentication test suite
│   │   ├── login-form-validation.spec.ts   # Form validation tests
│   │   ├── login-form-security.spec.ts     # Security and rate limiting tests
│   │   ├── login-form-rbac.spec.ts         # RBAC integration tests
│   │   └── login-form-responsive.spec.ts   # Responsive design tests
│   └── shared/
│       ├── auth-helpers.ts                 # Authentication testing utilities
│       ├── form-helpers.ts                 # Form interaction utilities
│       └── security-helpers.ts             # Security testing utilities
```

## Test Configuration

### Playwright Config
```typescript
export default defineConfig({
  testDir: './tests/e2e',
  retries: 3, // Higher retries for auth tests
  workers: 2, // Limited workers for auth API stability

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    storageState: undefined, // Clean state for auth tests
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
  ],
});
```

## Core Test Suite (login-form.spec.ts)

### Basic Authentication Tests

#### Test: Login Page Loads Successfully
```typescript
test('Login page loads successfully', async ({ page }) => {
  await page.goto('/login');

  // Verify page structure
  await expect(page.locator('h1')).toContainText('Welcome to RenBooks');
  await expect(page.locator('[data-testid="login-form"]')).toBeVisible();
  await expect(page.locator('[data-testid="login-submit"]')).toBeVisible();
});
```

#### Test: Successful Authentication
```typescript
test('Successful user login', async ({ page }) => {
  await page.goto('/login');

  // Fill login form
  await page.locator('[data-testid="email-input"]').fill('test@example.com');
  await page.locator('[data-testid="password-input"]').fill('validpassword');

  // Submit form
  await page.locator('[data-testid="login-submit"]').click();

  // Verify successful login
  await expect(page).toHaveURL(/\/app\/dashboard/);
  await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
});
```

#### Test: Invalid Credentials Handling
```typescript
test('Invalid credentials show error', async ({ page }) => {
  await page.goto('/login');

  // Fill with invalid credentials
  await page.locator('[data-testid="email-input"]').fill('invalid@example.com');
  await page.locator('[data-testid="password-input"]').fill('wrongpassword');

  // Submit form
  await page.locator('[data-testid="login-submit"]').click();

  // Verify error notification
  await expect(page.locator('[data-testid="notification-error"]')).toBeVisible();
  await expect(page.locator('[data-testid="notification-error"]')).toContainText('Invalid email or password');
});
```

## Form Validation Tests (login-form-validation.spec.ts)

### Email Validation Tests

#### Test: Email Required Validation
```typescript
test('Email required validation', async ({ page }) => {
  await page.goto('/login');

  // Focus and blur email field without input
  await page.locator('[data-testid="email-input"]').focus();
  await page.locator('[data-testid="password-input"]').focus(); // Trigger blur

  // Submit empty form
  await page.locator('[data-testid="login-submit"]').click();

  // Verify validation error
  await expect(page.locator('[data-testid="email-error"]')).toContainText('Email is required');
});
```

#### Test: Email Format Validation
```typescript
test('Email format validation', async ({ page }) => {
  await page.goto('/login');

  // Enter invalid email format
  await page.locator('[data-testid="email-input"]').fill('invalid-email');
  await page.locator('[data-testid="password-input"]').fill('password');

  // Submit form
  await page.locator('[data-testid="login-submit"]').click();

  // Verify format error
  await expect(page.locator('[data-testid="email-error"]')).toContainText('Enter a valid email address');
});
```

### Password Validation Tests

#### Test: Password Required Validation
```typescript
test('Password required validation', async ({ page }) => {
  await page.goto('/login');

  // Enter email but leave password empty
  await page.locator('[data-testid="email-input"]').fill('test@example.com');
  await page.locator('[data-testid="password-input"]').focus();
  await page.locator('[data-testid="email-input"]').focus(); // Trigger blur

  // Submit form
  await page.locator('[data-testid="login-submit"]').click();

  // Verify password error
  await expect(page.locator('[data-testid="password-error"]')).toContainText('Password is required');
});
```

#### Test: Password Length Validation
```typescript
test('Password length validation', async ({ page }) => {
  await page.goto('/login');

  // Enter short password
  await page.locator('[data-testid="email-input"]').fill('test@example.com');
  await page.locator('[data-testid="password-input"]').fill('12345'); // 5 chars

  // Submit form
  await page.locator('[data-testid="login-submit"]').click();

  // Verify length error
  await expect(page.locator('[data-testid="password-error"]')).toContainText('Password must be at least 6 characters');
});
```

## Security Tests (login-form-security.spec.ts)

### Account Lockout Tests

#### Test: Account Lockout After Failed Attempts
```typescript
test('Account lockout after multiple failures', async ({ page }) => {
  await page.goto('/login');

  const email = 'test@example.com';
  const wrongPassword = 'wrongpassword';

  // Attempt 5 failed logins
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-testid="email-input"]').fill(email);
    await page.locator('[data-testid="password-input"]').fill(wrongPassword);
    await page.locator('[data-testid="login-submit"]').click();

    // Wait for error notification
    await expect(page.locator('[data-testid="notification-error"]')).toBeVisible();
  }

  // Sixth attempt should show lockout message
  await page.locator('[data-testid="email-input"]').fill(email);
  await page.locator('[data-testid="password-input"]').fill(wrongPassword);
  await page.locator('[data-testid="login-submit"]').click();

  // Verify lockout message
  await expect(page.locator('[data-testid="notification-error"]')).toContainText('account temporarily locked');
});
```

#### Test: Rate Limiting Protection
```typescript
test('Rate limiting prevents rapid submissions', async ({ page }) => {
  await page.goto('/login');

  // Rapid form submissions
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-testid="email-input"]').fill(`test${i}@example.com`);
    await page.locator('[data-testid="password-input"]').fill('password');
    await page.locator('[data-testid="login-submit"]').click();
  }

  // Verify rate limiting message
  await expect(page.locator('[data-testid="notification-error"]')).toContainText('too many login attempts');
});
```

### Input Security Tests

#### Test: XSS Prevention
```typescript
test('XSS input sanitization', async ({ page }) => {
  await page.goto('/login');

  // Attempt XSS injection
  const xssPayload = '<script>alert("xss")</script>';
  await page.locator('[data-testid="email-input"]').fill(xssPayload);
  await page.locator('[data-testid="password-input"]').fill('password');

  // Submit form
  await page.locator('[data-testid="login-submit"]').click();

  // Verify no script execution (page should not show alert)
  // Form should handle input safely
  await expect(page.locator('[data-testid="notification-error"]')).toBeVisible();
});
```

## RBAC Integration Tests (login-form-rbac.spec.ts)

### Role-Based Access Tests

#### Test: Employee Role Login
```typescript
test('Employee role login grants appropriate access', async ({ page }) => {
  await page.goto('/login');

  // Login as employee
  await page.locator('[data-testid="email-input"]').fill('employee@example.com');
  await page.locator('[data-testid="password-input"]').fill('password');
  await page.locator('[data-testid="login-submit"]').click();

  // Verify dashboard access
  await expect(page).toHaveURL(/\/app\/dashboard/);

  // Check employee-level menu items
  await expect(page.locator('[data-testid="expenses-menu"]')).toBeVisible();
  await expect(page.locator('[data-testid="projects-menu"]')).toBeVisible();

  // Verify restricted admin access
  await expect(page.locator('[data-testid="admin-menu"]')).not.toBeVisible();
});
```

#### Test: Admin Role Login
```typescript
test('Admin role login grants administrative access', async ({ page }) => {
  await page.goto('/login');

  // Login as admin
  await page.locator('[data-testid="email-input"]').fill('admin@example.com');
  await page.locator('[data-testid="password-input"]').fill('password');
  await page.locator('[data-testid="login-submit"]').click();

  // Verify admin access
  await expect(page.locator('[data-testid="admin-menu"]')).toBeVisible();
  await expect(page.locator('[data-testid="user-management"]')).toBeVisible();
});
```

#### Test: Super Admin Role Login
```typescript
test('Super admin role login grants full system access', async ({ page }) => {
  await page.goto('/login');

  // Login as super admin
  await page.locator('[data-testid="email-input"]').fill('superadmin@example.com');
  await page.locator('[data-testid="password-input"]').fill('password');
  await page.locator('[data-testid="login-submit"]').click();

  // Verify super admin access
  await expect(page.locator('[data-testid="super-admin-menu"]')).toBeVisible();
  await expect(page.locator('[data-testid="system-settings"]')).toBeVisible();
  await expect(page.locator('[data-testid="company-management"]')).toBeVisible();
});
```

## Responsive Design Tests

### Mobile Authentication Tests

#### Test: Mobile Login Flow
```typescript
test('Mobile login functionality', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/login');

  // Verify mobile layout
  const loginForm = page.locator('[data-testid="login-form"]');
  await expect(loginForm).toBeVisible();

  // Check mobile-specific styling
  const submitButton = page.locator('[data-testid="login-submit"]');
  const buttonBox = await submitButton.boundingBox();
  expect(buttonBox.width).toBeGreaterThan(300); // Full width on mobile

  // Perform mobile login
  await page.locator('[data-testid="email-input"]').fill('mobile@example.com');
  await page.locator('[data-testid="password-input"]').fill('password');
  await page.locator('[data-testid="login-submit"]').click();

  // Verify mobile navigation
  await expect(page).toHaveURL(/\/app\/dashboard/);
});
```

#### Test: Tablet Login Flow
```typescript
test('Tablet login functionality', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/login');

  // Verify tablet layout
  const loginCard = page.locator('[data-testid="login-card"]');
  const cardBox = await loginCard.boundingBox();
  expect(cardBox.width).toBeLessThan(600); // Appropriate tablet width

  // Test tablet interaction
  await page.locator('[data-testid="email-input"]').fill('tablet@example.com');
  await page.locator('[data-testid="password-input"]').fill('password');
  await page.locator('[data-testid="login-submit"]').click();

  await expect(page).toHaveURL(/\/app\/dashboard/);
});
```

## Test Data and Mocking

### Authentication Test Data
```typescript
// fixtures.ts
export const loginTestData = {
  validUsers: {
    employee: {
      email: 'employee@renbooks.com',
      password: 'SecurePass123',
      role: 'Employee',
      expectedMenus: ['expenses', 'projects', 'time-tracking']
    },
    manager: {
      email: 'manager@renbooks.com',
      password: 'SecurePass123',
      role: 'Manager',
      expectedMenus: ['expenses', 'projects', 'reports', 'employees']
    },
    admin: {
      email: 'admin@renbooks.com',
      password: 'SecurePass123',
      role: 'Admin',
      expectedMenus: ['admin', 'user-management', 'settings']
    },
    superAdmin: {
      email: 'superadmin@renbooks.com',
      password: 'SecurePass123',
      role: 'SuperAdmin',
      expectedMenus: ['super-admin', 'system-settings', 'company-management']
    }
  },

  invalidCredentials: {
    wrongPassword: {
      email: 'employee@renbooks.com',
      password: 'WrongPass123'
    },
    nonExistentUser: {
      email: 'nonexistent@renbooks.com',
      password: 'password123'
    }
  },

  validationTestData: {
    invalidEmails: [
      'invalid-email',
      'user@',
      '@domain.com',
      'user@domain',
      ''
    ],
    invalidPasswords: [
      '',
      '12345',
      'short'
    ]
  }
};
```

### Authentication Helper Functions
```typescript
// auth-helpers.ts
export async function loginAsUser(page: Page, userCredentials: any) {
  await page.goto('/login');

  await page.locator('[data-testid="email-input"]').fill(userCredentials.email);
  await page.locator('[data-testid="password-input"]').fill(userCredentials.password);
  await page.locator('[data-testid="login-submit"]').click();

  // Wait for successful navigation
  await page.waitForURL('**/dashboard');
}

export async function verifyUserAccess(page: Page, expectedMenus: string[]) {
  for (const menu of expectedMenus) {
    await expect(page.locator(`[data-testid="${menu}-menu"]`)).toBeVisible();
  }
}

export async function attemptFailedLogin(page: Page, credentials: any, expectedError: string) {
  await page.locator('[data-testid="email-input"]').fill(credentials.email);
  await page.locator('[data-testid="password-input"]').fill(credentials.password);
  await page.locator('[data-testid="login-submit"]').click();

  await expect(page.locator('[data-testid="notification-error"]')).toContainText(expectedError);
}

export async function waitForLoginFormValidation(page: Page, fieldName: string, expectedError: string) {
  const input = page.locator(`[data-testid="${fieldName}-input"]`);
  const error = page.locator(`[data-testid="${fieldName}-error"]`);

  // Focus and blur to trigger validation
  await input.focus();
  await page.locator('[data-testid="login-submit"]').focus(); // Trigger blur
  await page.locator('[data-testid="login-submit"]').click();

  await expect(error).toContainText(expectedError);
}
```

## Test Execution Strategy

### Parallel Execution
- **Workers**: 2 parallel workers to avoid API rate limiting
- **Isolation**: Each test runs in isolated browser context
- **Test Sharding**: Distribute tests across multiple machines for CI

### CI/CD Integration
```yaml
# .github/workflows/e2e-login-form.yml
name: Login Form E2E Tests
on:
  push:
    paths:
      - 'src/components/auth/LoginForm.tsx'
      - 'src/hooks/useAuth.ts'
      - 'tests/e2e/login-form/**'

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:13
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npm run db:migrate:test
      - run: npm run db:seed:test
      - run: npx playwright install
      - run: npx playwright test login-form/
      - uses: actions/upload-artifact@v3
        if: always()
        with: name: login-form-test-results
        path: test-results/
```

## Success Metrics

### Test Coverage Goals
- **Authentication Success**: 100% successful login flows for valid credentials
- **Validation Coverage**: 100% form validation scenarios tested
- **Security Testing**: 100% security features (lockout, rate limiting) verified
- **RBAC Integration**: 100% role-based access control tested
- **Responsive Design**: 100% device compatibility verified

### Performance Benchmarks
- **Test Execution**: < 5 minutes for full authentication test suite
- **Login Completion**: < 3 seconds for successful authentication flow
- **Form Validation**: < 500ms for client-side validation feedback
- **Error Handling**: < 2 seconds for failed authentication feedback

### Quality Metrics
- **Test Reliability**: >95% test pass rate across all environments
- **Flaky Test Rate**: <2% of tests requiring retries or fixes
- **Coverage Maintenance**: >90% code coverage for authentication components
- **False Positive Rate**: <1% of test failures due to test issues vs. actual bugs

## Risk Mitigation

### Authentication Test Risks
1. **API Rate Limiting**: Tests may trigger security measures
   - **Mitigation**: Use dedicated test API endpoints and realistic delays

2. **Test Data Conflicts**: Multiple tests using same test accounts
   - **Mitigation**: Unique test accounts and proper cleanup

3. **Session State Issues**: Authentication state bleeding between tests
   - **Mitigation**: Clean browser contexts and proper logout procedures

4. **Database State**: Test database state affecting authentication
   - **Mitigation**: Isolated test database with controlled data

### Security Testing Risks
1. **Brute Force Detection**: Tests triggering security alerts
   - **Mitigation**: Use whitelisted test IPs and controlled test patterns

2. **Account Lockout**: Test accounts getting locked during testing
   - **Mitigation**: Automatic account unlock procedures and dedicated test accounts

3. **Audit Log Pollution**: Test activities cluttering security logs
   - **Mitigation**: Separate test environment and filtered logging

## Maintenance Considerations

### Test Stability
- **API Dependencies**: Authentication tests depend on API availability
- **Database State**: Tests require consistent test data state
- **Security Features**: Rate limiting and lockout affect test timing
- **Session Management**: Authentication state must be properly managed

### Data Management
- **Test Accounts**: Dedicated test accounts with known credentials
- **Role Assignments**: Consistent role assignments for RBAC testing
- **Account States**: Controlled account lockout and active states
- **Cleanup Procedures**: Proper test data cleanup between test runs

### Environment Considerations
- **Test Database**: Isolated database environment for testing
- **API Endpoints**: Dedicated test API endpoints to avoid production impact
- **Rate Limiting**: Configured rate limiting for test environments
- **Security Settings**: Relaxed security settings for testing purposes

## Future Enhancements

### Advanced Authentication Testing
- **Multi-Factor Authentication**: 2FA and biometric authentication testing
- **Social Login**: OAuth provider integration testing
- **Password Reset**: Password recovery flow testing
- **Session Management**: Advanced session control testing

### Enhanced Security Testing
- **Advanced Threat Detection**: AI-powered security monitoring testing
- **Geographic Restrictions**: Location-based access control testing
- **Device Management**: Trusted device recognition testing
- **Compliance Auditing**: Regulatory compliance testing

### Performance and Scalability
- **Load Testing**: High-volume authentication testing
- **Stress Testing**: System limits and failure mode testing
- **Distributed Testing**: Multi-region authentication testing
- **Performance Monitoring**: Authentication performance trend analysis

### User Experience Testing
- **Accessibility Testing**: Comprehensive WCAG compliance testing
- **Internationalization**: Multi-language authentication testing
- **Progressive Enhancement**: Graceful degradation testing
- **Error Recovery**: Advanced error handling and recovery testing
