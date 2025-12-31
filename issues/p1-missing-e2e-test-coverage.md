# 🟡 P1 HIGH: Missing E2E Test Coverage for Critical Business Flows

## Issue Summary
Only 3 E2E tests exist covering basic authentication, but 25+ critical user journeys lack test coverage, risking production regressions in core business functionality.

## Priority & Impact
- **Priority**: P1 (High Business Risk)
- **Severity**: High (Regression Risk)
- **Business Impact**: Uncaught bugs in expense approval, billing, employee management
- **Developer Impact**: Low confidence in deployments, manual testing burden

## Technical Details

### Current Test Coverage Gaps
**Existing Tests**: `tests/e2e/` (3 files)
- ✅ `auth-workflow.e2e.test.ts` - Basic login/logout
- ❌ **Missing**: Expense approval workflow
- ❌ **Missing**: Billing & invoicing
- ❌ **Missing**: Employee onboarding
- ❌ **Missing**: Leave request management
- ❌ **Missing**: Project & time tracking
- ❌ **Missing**: RBAC permission validation
- ❌ **Missing**: File upload & OCR processing
- ❌ **Missing**: Multi-company isolation

### Critical Uncovered User Journeys
1. **Expense Management** (Most Critical)
   - Employee submits expense with receipt
   - Manager approves/rejects expense
   - Bulk expense operations
   - Expense reporting and export

2. **Billing & Invoicing**
   - Create and send invoices
   - Process payments
   - Client management
   - Financial reporting

3. **Employee Lifecycle**
   - Employee onboarding
   - Leave request submission/approval
   - Profile management
   - Organization chart updates

4. **Project Management**
   - Project creation and assignment
   - Time tracking and approval
   - Project reporting

5. **Access Control**
   - Role-based permission enforcement
   - Company data isolation
   - Superadmin vs regular user access

## Evidence from Codebase
```bash
# Current E2E test coverage
find tests/e2e -name "*.test.ts" | wc -l
# Output: 3 (only auth tests)

# Frontend pages without E2E coverage
ls src/pages/ | grep -v Marketing | wc -l
# Output: 25+ pages, mostly untested
```

## Remediation Steps

### Phase 1: Test Infrastructure Setup (1 week)
1. **Create test database helpers**
   ```typescript
   // tests/helpers/test-db.ts
   export async function setupTestDatabase() {
     const testDbName = `renbooks_test_${Date.now()}`;
     await createTestDatabase(testDbName);
     await runMigrations(testDbName);
     await seedTestData(testDbName);
     return testDbName;
   }

   export async function createTestUser(role: string = 'Employee') {
     return await prisma.user.create({
       data: {
         email: `test-${Date.now()}@example.com`,
         name: 'Test User',
         password: await bcrypt.hash('testpass', 10),
         companyId: testCompanyId,
         roleId: await getRoleId(role),
       }
     });
   }
   ```

2. **Create authentication helpers**
   ```typescript
   // tests/helpers/auth.ts
   export async function loginAs(page: Page, email: string) {
     await page.goto('/login');
     await page.fill('[data-testid="email"]', email);
     await page.fill('[data-testid="password"]', process.env.TEST_USER_PASSWORD || 'testpass');
     await page.click('[data-testid="login-submit"]');
     await page.waitForURL(/\/app\//);
   }
   ```

3. **Setup Playwright configuration**
   ```typescript
   // playwright.config.ts
   export default defineConfig({
     projects: [
       {
         name: 'chromium',
         use: { ...devices['Desktop Chrome'] },
         fullyParallel: true,
       }
     ],
     workers: 4,
     retries: 2,
     reporter: [['html'], ['junit', { outputFile: 'test-results/junit.xml' }]],
   });
   ```

### Phase 2: Core Business Flow Tests (3 weeks)
1. **Expense Management E2E Tests**
   ```typescript
   // tests/e2e/expense-workflow.e2e.test.ts
   describe('Expense Management', () => {
     test('should complete expense submission and approval', async ({ page, browser }) => {
       // Employee submits expense
       const employeePage = page;
       await loginAs(employeePage, 'employee@test.com');

       await employeePage.goto('/app/expenses');
       await employeePage.click('[data-testid="add-expense"]');

       // Fill expense form
       await employeePage.fill('[data-testid="description"]', 'Business lunch');
       await employeePage.fill('[data-testid="amount"]', '45.50');
       await employeePage.selectOption('[data-testid="category"]', 'Meals');
       await employeePage.setInputFiles('[data-testid="receipt"]', './test-files/receipt.jpg');

       await employeePage.click('[data-testid="submit-expense"]');

       // Manager approves
       const managerPage = await browser.newPage();
       await loginAs(managerPage, 'manager@test.com');

       await managerPage.goto('/app/expenses');
       await managerPage.click('[data-testid="approve-expense"]');

       // Verify approval
       await expect(employeePage.locator('[data-testid="expense-status"]'))
         .toContainText('Approved');
     });
   });
   ```

2. **Billing Workflow Tests**
   ```typescript
   // tests/e2e/billing-workflow.e2e.test.ts
   describe('Billing & Invoicing', () => {
     test('should create and process invoice', async ({ page }) => {
       await loginAs(page, 'accountant@test.com');
       await page.goto('/app/billing');

       // Create invoice
       await page.click('[data-testid="create-invoice"]');
       await page.selectOption('[data-testid="client"]', 'Acme Corp');
       await page.fill('[data-testid="amount"]', '5000.00');
       await page.click('[data-testid="save-invoice"]');

       // Send and mark as paid
       await page.click('[data-testid="send-invoice"]');
       await page.click('[data-testid="mark-paid"]');

       await expect(page.locator('[data-testid="invoice-status"]'))
         .toContainText('Paid');
     });
   });
   ```

3. **Employee Management Tests**
   ```typescript
   // tests/e2e/employee-management.e2e.test.ts
   describe('Employee Management', () => {
     test('should complete employee onboarding', async ({ page }) => {
       await loginAs(page, 'hr@test.com');
       await page.goto('/app/employees');

       await page.click('[data-testid="add-employee"]');
       await page.fill('[data-testid="name"]', 'John Smith');
       await page.fill('[data-testid="email"]', 'john@test.com');
       await page.click('[data-testid="save-employee"]');

       await expect(page.locator('[data-testid="employee-list"]'))
         .toContainText('John Smith');
     });
   });
   ```

### Phase 3: Advanced Feature Tests (2 weeks)
1. **RBAC Permission Tests**
   ```typescript
   // tests/e2e/rbac-validation.e2e.test.ts
   describe('RBAC Access Control', () => {
     test('should enforce role-based permissions', async ({ page, browser }) => {
       // Test employee cannot access admin features
       const employeePage = page;
       await loginAs(employeePage, 'employee@test.com');

       await employeePage.goto('/app/rbac');
       await expect(employeePage.locator('[data-testid="permission-denied"]'))
         .toBeVisible();

       // Test manager can approve expenses
       const managerPage = await browser.newPage();
       await loginAs(managerPage, 'manager@test.com');

       await managerPage.goto('/app/expenses');
       await expect(managerPage.locator('[data-testid="approve-expense"]'))
         .toBeVisible();
     });
   });
   ```

2. **Multi-Company Isolation Tests**
   ```typescript
   // tests/e2e/multi-company-isolation.e2e.test.ts
   describe('Multi-Company Isolation', () => {
     test('should prevent cross-company data access', async ({ browser }) => {
       const companyAPage = await browser.newPage();
       const companyBPage = await browser.newPage();

       await loginAs(companyAPage, 'admin@companyA.com');
       await loginAs(companyBPage, 'admin@companyB.com');

       // Company A creates expense
       await companyAPage.goto('/app/expenses');
       await companyAPage.click('[data-testid="add-expense"]');
       await companyAPage.fill('[data-testid="description"]', 'Company A expense');
       await companyAPage.click('[data-testid="submit-expense"]');

       // Verify Company B cannot see it
       await companyBPage.goto('/app/expenses');
       await expect(companyBPage.locator('[data-testid="expense-list"]'))
         .not.toContainText('Company A expense');
     });
   });
   ```

### Phase 4: CI/CD Integration & Monitoring (1 week)
1. **GitHub Actions Workflow**
   ```yaml
   # .github/workflows/e2e-tests.yml
   name: E2E Tests
   on: [push, pull_request]

   jobs:
     e2e:
       runs-on: ubuntu-latest
       services:
         postgres:
           image: postgres:14
         redis:
           image: redis:7

       steps:
         - uses: actions/checkout@v3
         - uses: actions/setup-node@v3
           with:
             node-version: '18'

         - name: Install dependencies
           run: npm ci

         - name: Setup test database
           run: npm run db:test:setup

         - name: Run E2E tests
           run: npx playwright test

         - name: Upload results
           uses: actions/upload-artifact@v3
           if: always()
           with:
             name: test-results
             path: test-results/
   ```

2. **Test Result Monitoring**
   ```typescript
   // scripts/monitor-test-results.js
   // Track test success rates over time
   // Alert on test failures
   // Generate test coverage reports
   ```

## Files to Create/Modify
- `tests/e2e/expense-workflow.e2e.test.ts` (new)
- `tests/e2e/billing-workflow.e2e.test.ts` (new)
- `tests/e2e/employee-management.e2e.test.ts` (new)
- `tests/e2e/rbac-validation.e2e.test.ts` (new)
- `tests/e2e/multi-company-isolation.e2e.test.ts` (new)
- `tests/helpers/test-db.ts` (new)
- `tests/helpers/auth.ts` (new)
- `playwright.config.ts` (update)
- `.github/workflows/e2e-tests.yml` (new)

## Acceptance Criteria
- [ ] 8 critical user journeys have E2E test coverage
- [ ] All P0 business flows tested (expense approval, billing, employee mgmt)
- [ ] E2E tests run in < 5 minutes on CI/CD
- [ ] Test success rate > 95%
- [ ] No flaky tests in main branch
- [ ] Test results integrated into development workflow

## Rollback Plan
- E2E tests are additive, no existing functionality affected
- Tests can be skipped with environment variables
- Gradual rollout of test suites

## Timeline
- **Week 1**: Test infrastructure setup
- **Weeks 2-4**: Core business flow tests
- **Weeks 5-6**: Advanced feature tests
- **Week 7**: CI/CD integration and monitoring

## Success Metrics
- **Coverage**: 100% of critical user journeys
- **Reliability**: > 95% test pass rate
- **Speed**: < 5 minutes execution time
- **Integration**: Tests run on every PR and deployment

## Related Issues
- TEST-001: Implement comprehensive E2E test suite
- CI-002: Add automated testing to deployment pipeline
- QUAL-003: Improve release quality assurance
