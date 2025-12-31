# Playwright Test Plan - RegisterForm Page

## Overview
Automated end-to-end test suite for the RegisterForm component using Playwright. Tests cover user registration flows, form validation, company creation, RBAC initialization, security features, and user onboarding for the critical account creation process.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── register-form/
│   │   ├── register-form.spec.ts              # Main registration test suite
│   │   ├── register-form-validation.spec.ts   # Form validation tests
│   │   ├── register-form-security.spec.ts     # Security and rate limiting tests
│   │   ├── register-form-integration.spec.ts  # API and database integration tests
│   │   └── register-form-responsive.spec.ts   # Responsive design tests
│   └── shared/
│       ├── registration-helpers.ts            # Registration testing utilities
│       ├── form-helpers.ts                    # Form interaction utilities
│       └── security-helpers.ts                # Security testing utilities
```

## Test Configuration

### Playwright Config
```typescript
export default defineConfig({
  testDir: './tests/e2e',
  retries: 2, // Moderate retries for registration tests
  workers: 2, // Limited workers to avoid API conflicts

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    storageState: undefined, // Clean state for registration tests
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
  ],
});
```

## Core Test Suite (register-form.spec.ts)

### Basic Registration Tests

#### Test: Registration Page Loads Successfully
```typescript
test('Registration page loads successfully', async ({ page }) => {
  await page.goto('/register');

  // Verify page structure
  await expect(page.locator('h2')).toContainText('Create Your Account');
  await expect(page.locator('[data-testid="register-form"]')).toBeVisible();
  await expect(page.locator('[data-testid="register-submit"]')).toBeVisible();
});
```

#### Test: Successful User Registration
```typescript
test('Successful user registration with company creation', async ({ page }) => {
  await page.goto('/register');

  // Fill registration form
  await page.locator('[data-testid="company-input"]').fill('Test Company');
  await page.locator('[data-testid="first-name-input"]').fill('John');
  await page.locator('[data-testid="last-name-input"]').fill('Doe');
  await page.locator('[data-testid="email-input"]').fill(`john.doe.${Date.now()}@testcompany.com`);
  await page.locator('[data-testid="password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="confirm-password-input"]').fill('SecurePass123');

  // Accept terms
  await page.locator('[data-testid="terms-checkbox"]').check();

  // Submit form
  await page.locator('[data-testid="register-submit"]').click();

  // Verify successful registration
  await expect(page).toHaveURL(/\/login\?message=/);
  await expect(page.locator('[data-testid="notification-success"]')).toBeVisible();
});
```

#### Test: Plan Selection Integration
```typescript
test('Registration with plan selection', async ({ page }) => {
  await page.goto('/register?plan=pro');

  // Verify plan display
  await expect(page.locator('[data-testid="plan-badge"]')).toContainText('Pro');

  // Complete registration
  await page.locator('[data-testid="company-input"]').fill('Plan Test Company');
  await page.locator('[data-testid="first-name-input"]').fill('Jane');
  await page.locator('[data-testid="last-name-input"]').fill('Smith');
  await page.locator('[data-testid="email-input"]').fill(`jane.smith.${Date.now()}@plantest.com`);
  await page.locator('[data-testid="password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="confirm-password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="terms-checkbox"]').check();

  await page.locator('[data-testid="register-submit"]').click();

  // Verify plan integration in success flow
  await expect(page).toHaveURL(/\/login/);
});
```

## Form Validation Tests (register-form-validation.spec.ts)

### Required Field Validation Tests

#### Test: Company Name Required Validation
```typescript
test('Company name required validation', async ({ page }) => {
  await page.goto('/register');

  // Fill all fields except company name
  await fillRegistrationFormExcept(page, 'company');
  await page.locator('[data-testid="terms-checkbox"]').check();

  // Submit form
  await page.locator('[data-testid="register-submit"]').click();

  // Verify validation error
  await expect(page.locator('[data-testid="company-error"]')).toContainText('Company name is required');
});
```

#### Test: Personal Information Validation
```typescript
test('Personal information validation', async ({ page }) => {
  await page.goto('/register');

  // Fill form but leave personal fields empty
  await page.locator('[data-testid="company-input"]').fill('Test Company');
  await page.locator('[data-testid="password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="confirm-password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="terms-checkbox"]').check();

  // Submit form
  await page.locator('[data-testid="register-submit"]').click();

  // Verify validation errors
  await expect(page.locator('[data-testid="first-name-error"]')).toContainText('First name is required');
  await expect(page.locator('[data-testid="last-name-error"]')).toContainText('Last name is required');
  await expect(page.locator('[data-testid="email-error"]')).toContainText('Email is required');
});
```

### Password Validation Tests

#### Test: Password Strength Validation
```typescript
test('Password strength validation', async ({ page }) => {
  await page.goto('/register');

  // Fill form with weak password
  await page.locator('[data-testid="company-input"]').fill('Test Company');
  await page.locator('[data-testid="first-name-input"]').fill('John');
  await page.locator('[data-testid="last-name-input"]').fill('Doe');
  await page.locator('[data-testid="email-input"]').fill('john@test.com');
  await page.locator('[data-testid="password-input"]').fill('123'); // Too short
  await page.locator('[data-testid="confirm-password-input"]').fill('123');
  await page.locator('[data-testid="terms-checkbox"]').check();

  // Submit form
  await page.locator('[data-testid="register-submit"]').click();

  // Verify password error
  await expect(page.locator('[data-testid="password-error"]')).toContainText('Password must be at least 8 characters');
});
```

#### Test: Password Confirmation Validation
```typescript
test('Password confirmation validation', async ({ page }) => {
  await page.goto('/register');

  // Fill form with mismatched passwords
  await page.locator('[data-testid="company-input"]').fill('Test Company');
  await page.locator('[data-testid="first-name-input"]').fill('John');
  await page.locator('[data-testid="last-name-input"]').fill('Doe');
  await page.locator('[data-testid="email-input"]').fill('john@test.com');
  await page.locator('[data-testid="password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="confirm-password-input"]').fill('DifferentPass123');
  await page.locator('[data-testid="terms-checkbox"]').check();

  // Submit form
  await page.locator('[data-testid="register-submit"]').click();

  // Verify confirmation error
  await expect(page.locator('[data-testid="confirm-password-error"]')).toContainText('Passwords do not match');
});
```

## Security Tests (register-form-security.spec.ts)

### Email Uniqueness Tests

#### Test: Duplicate Email Prevention
```typescript
test('Duplicate email registration prevention', async ({ page }) => {
  await page.goto('/register');

  // Use existing email
  const existingEmail = 'existing@test.com';

  // Fill form with existing email
  await page.locator('[data-testid="company-input"]').fill('New Company');
  await page.locator('[data-testid="first-name-input"]').fill('Jane');
  await page.locator('[data-testid="last-name-input"]').fill('Smith');
  await page.locator('[data-testid="email-input"]').fill(existingEmail);
  await page.locator('[data-testid="password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="confirm-password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="terms-checkbox"]').check();

  // Submit form
  await page.locator('[data-testid="register-submit"]').click();

  // Verify duplicate email error
  await expect(page.locator('[data-testid="notification-error"]')).toContainText('Email already exists');
});
```

#### Test: Terms Acceptance Validation
```typescript
test('Terms acceptance validation', async ({ page }) => {
  await page.goto('/register');

  // Fill form but don't accept terms
  await page.locator('[data-testid="company-input"]').fill('Test Company');
  await page.locator('[data-testid="first-name-input"]').fill('John');
  await page.locator('[data-testid="last-name-input"]').fill('Doe');
  await page.locator('[data-testid="email-input"]').fill('john@test.com');
  await page.locator('[data-testid="password-input"]').fill('SecurePass123');
  await page.locator('[data-testid="confirm-password-input"]').fill('SecurePass123');
  // Don't check terms checkbox

  // Submit form
  await page.locator('[data-testid="register-submit"]').click();

  // Verify terms error
  await expect(page.locator('[data-testid="terms-error"]')).toContainText('You must agree to the terms');
});
```

## Integration Tests (register-form-integration.spec.ts)

### API Integration Tests

#### Test: Registration API Success
```typescript
test('Registration API integration success', async ({ page }) => {
  // Mock successful API response
  await page.route('/api/auth/register', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: { id: '123', email: 'test@example.com' },
        message: 'Account created successfully'
      })
    });
  });

  await page.goto('/register');

  // Fill and submit form
  await fillCompleteRegistrationForm(page);

  // Verify API success handling
  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator('[data-testid="notification-success"]')).toBeVisible();
});
```

#### Test: Registration API Error Handling
```typescript
test('Registration API error handling', async ({ page }) => {
  // Mock API error response
  await page.route('/api/auth/register', async route => {
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        error: 'Email already exists'
      })
    });
  });

  await page.goto('/register');

  // Fill and submit form
  await fillCompleteRegistrationForm(page);

  // Verify error handling
  await expect(page.locator('[data-testid="notification-error"]')).toContainText('Email already exists');
  await expect(page).toHaveURL(/\/register/); // Stay on registration page
});
```

## Responsive Design Tests

### Mobile Registration Tests

#### Test: Mobile Registration Flow
```typescript
test('Mobile registration functionality', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/register');

  // Verify mobile layout
  const registerForm = page.locator('[data-testid="register-form"]');
  await expect(registerForm).toBeVisible();

  // Check mobile-specific elements
  const submitButton = page.locator('[data-testid="register-submit"]');
  const buttonBox = await submitButton.boundingBox();
  expect(buttonBox.width).toBeGreaterThan(300); // Full width on mobile

  // Complete mobile registration
  await fillCompleteRegistrationForm(page);

  // Verify mobile success flow
  await expect(page).toHaveURL(/\/login/);
});
```

#### Test: Password Visibility Toggle
```typescript
test('Password visibility toggle functionality', async ({ page }) => {
  await page.goto('/register');

  const passwordInput = page.locator('[data-testid="password-input"]');
  const confirmPasswordInput = page.locator('[data-testid="confirm-password-input"]');
  const passwordToggle = page.locator('[data-testid="password-toggle"]');
  const confirmPasswordToggle = page.locator('[data-testid="confirm-password-toggle"]');

  // Check initial state (password masked)
  await expect(passwordInput).toHaveAttribute('type', 'password');
  await expect(confirmPasswordInput).toHaveAttribute('type', 'password');

  // Toggle password visibility
  await passwordToggle.click();
  await expect(passwordInput).toHaveAttribute('type', 'text');

  // Toggle confirm password visibility
  await confirmPasswordToggle.click();
  await expect(confirmPasswordInput).toHaveAttribute('type', 'text');

  // Toggle back
  await passwordToggle.click();
  await confirmPasswordToggle.click();
  await expect(passwordInput).toHaveAttribute('type', 'password');
  await expect(confirmPasswordInput).toHaveAttribute('type', 'password');
});
```

## Test Data and Mocking

### Registration Test Data
```typescript
// fixtures.ts
export const registrationTestData = {
  validRegistration: {
    companyName: 'Test Company Inc',
    firstName: 'John',
    lastName: 'Doe',
    email: `john.doe.${Date.now()}@testcompany.com`,
    password: 'SecurePass123',
    confirmPassword: 'SecurePass123',
    acceptTerms: true
  },

  invalidData: {
    shortPassword: {
      ...validRegistration,
      password: '123',
      confirmPassword: '123'
    },
    mismatchedPasswords: {
      ...validRegistration,
      password: 'SecurePass123',
      confirmPassword: 'DifferentPass123'
    },
    invalidEmail: {
      ...validRegistration,
      email: 'invalid-email'
    },
    missingCompany: {
      ...validRegistration,
      companyName: ''
    },
    duplicateEmail: {
      ...validRegistration,
      email: 'existing@test.com'
    }
  },

  planTests: [
    { param: 'basic', name: 'Basic' },
    { param: 'pro', name: 'Pro' },
    { param: 'plus', name: 'Plus' }
  ]
};
```

### Registration Helper Functions
```typescript
// registration-helpers.ts
export async function fillCompleteRegistrationForm(page: Page, overrides = {}) {
  const data = { ...registrationTestData.validRegistration, ...overrides };

  await page.locator('[data-testid="company-input"]').fill(data.companyName);
  await page.locator('[data-testid="first-name-input"]').fill(data.firstName);
  await page.locator('[data-testid="last-name-input"]').fill(data.lastName);
  await page.locator('[data-testid="email-input"]').fill(data.email);
  await page.locator('[data-testid="password-input"]').fill(data.password);
  await page.locator('[data-testid="confirm-password-input"]').fill(data.confirmPassword);

  if (data.acceptTerms) {
    await page.locator('[data-testid="terms-checkbox"]').check();
  }
}

export async function submitRegistrationForm(page: Page) {
  await page.locator('[data-testid="register-submit"]').click();
}

export async function verifyRegistrationSuccess(page: Page) {
  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator('[data-testid="notification-success"]')).toBeVisible();
}

export async function verifyRegistrationError(page: Page, expectedError: string) {
  await expect(page.locator('[data-testid="notification-error"]')).toContainText(expectedError);
  await expect(page).toHaveURL(/\/register/);
}

export async function verifyFormValidationError(page: Page, fieldName: string, expectedError: string) {
  const errorLocator = page.locator(`[data-testid="${fieldName}-error"]`);
  await expect(errorLocator).toContainText(expectedError);
}

export async function generateUniqueEmail(baseEmail: string): Promise<string> {
  const timestamp = Date.now();
  const [local, domain] = baseEmail.split('@');
  return `${local}.${timestamp}@${domain}`;
}
```

## Test Execution Strategy

### Parallel Execution
- **Workers**: 2 parallel workers to avoid API conflicts during registration
- **Isolation**: Each test runs in isolated browser context
- **Test Sharding**: Distribute tests across multiple machines for CI

### CI/CD Integration
```yaml
# .github/workflows/e2e-register-form.yml
name: Register Form E2E Tests
on:
  push:
    paths:
      - 'src/components/auth/RegisterForm.tsx'
      - 'src/hooks/useAuth.ts'
      - 'tests/e2e/register-form/**'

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
      - run: npx playwright test register-form/
      - uses: actions/upload-artifact@v3
        if: always()
        with: name: register-form-test-results
        path: test-results/
```

## Success Metrics

### Test Coverage Goals
- **Registration Success**: 100% successful account creation with valid data
- **Form Validation**: 100% validation scenarios tested for all fields
- **Security Testing**: 100% security features (uniqueness, terms, passwords) verified
- **API Integration**: 100% registration API communication tested
- **Responsive Design**: 100% device compatibility verified

### Performance Benchmarks
- **Test Execution**: < 4 minutes for full registration test suite
- **Registration Completion**: < 3 seconds for successful registration flow
- **Form Validation**: < 300ms for client-side validation feedback
- **API Response**: < 2 seconds for registration API calls

### Quality Metrics
- **Test Reliability**: >96% test pass rate across all environments
- **Flaky Test Rate**: <2% of tests requiring retries or fixes
- **Coverage Maintenance**: >95% code coverage for registration components
- **False Positive Rate**: <1% of test failures due to test issues vs. actual bugs

## Risk Mitigation

### Registration Test Risks
1. **API Rate Limiting**: Tests may trigger security measures
   - **Mitigation**: Use dedicated test API endpoints and realistic delays

2. **Database State Conflicts**: Multiple tests creating same user/company
   - **Mitigation**: Unique test data generation and proper cleanup

3. **Email Uniqueness Conflicts**: Tests using same email addresses
   - **Mitigation**: Timestamp-based unique email generation

4. **Network Timing Issues**: API response timing affecting tests
   - **Mitigation**: Appropriate wait conditions and retry logic

### Security Testing Risks
1. **Rate Limit Activation**: Tests triggering account lockout
   - **Mitigation**: Controlled test execution and rate limit awareness

2. **Security Alert Generation**: Tests creating false security alerts
   - **Mitigation**: Test environment isolation and alert filtering

3. **Data Persistence**: Test data remaining in production-like databases
   - **Mitigation**: Comprehensive test data cleanup and isolation

## Maintenance Considerations

### Test Stability
- **API Dependencies**: Registration tests depend on API availability
- **Database State**: Tests require clean database state
- **Unique Data Generation**: Email uniqueness requirements
- **Rate Limiting**: Security features affect test timing

### Data Management
- **Test User Cleanup**: Automatic cleanup of test user accounts
- **Company Cleanup**: Removal of test company records
- **Email Domain Management**: Unique domain generation for testing
- **Database Isolation**: Separate test database environments

### Environment Considerations
- **Test Database**: Isolated database for registration testing
- **API Endpoints**: Dedicated test endpoints to avoid production impact
- **Rate Limiting**: Configured rate limiting for test environments
- **Email Handling**: Mock email services for verification testing

## Future Enhancements

### Advanced Registration Testing
- **Email Verification**: Account activation email testing
- **Social Registration**: OAuth provider integration testing
- **Bulk Registration**: Team member invitation testing
- **Company Verification**: Business verification process testing

### Enhanced Security Testing
- **Advanced Validation**: Real-time email and domain verification testing
- **Fraud Detection**: Registration fraud prevention testing
- **Compliance Testing**: GDPR/CCPA compliance verification
- **Audit Logging**: Comprehensive security event logging testing

### Performance and Scalability
- **Load Testing**: High-volume registration scenario testing
- **Concurrent Testing**: Multiple simultaneous registration testing
- **Database Performance**: Registration database operation testing
- **API Scalability**: Registration API performance under load

### User Experience Testing
- **Progressive Enhancement**: Advanced form feature testing
- **Accessibility Testing**: Comprehensive assistive technology support
- **Internationalization**: Multi-language registration testing
- **Mobile Optimization**: Advanced mobile registration experience testing
