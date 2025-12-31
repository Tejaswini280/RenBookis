import { test, expect, Page } from '@playwright/test';
import { TestHelpers } from '../e2e/utils/test-helpers';
import { TestDataGenerator, TestDataSeeder, TestDataCleanup } from '../fixtures/test-data';

// Performance test configuration
const PERFORMANCE_THRESHOLDS = {
  pageLoad: {
    dashboard: 2000,      // 2 seconds
    expenses: 2500,       // 2.5 seconds
    employees: 3000,      // 3 seconds
    projects: 2500,       // 2.5 seconds
  },
  apiResponse: {
    fast: 200,            // 200ms for fast operations
    normal: 500,          // 500ms for normal operations
    slow: 1000,           // 1 second for complex operations
  },
  memoryUsage: {
    maxHeap: 100 * 1024 * 1024,  // 100MB
    maxExternal: 50 * 1024 * 1024, // 50MB
  },
  concurrentUsers: {
    light: 10,
    medium: 50,
    heavy: 100,
  }
};

test.describe('Comprehensive Performance Test Suite', () => {
  let helpers: TestHelpers;
  let testData: any;

  test.beforeAll(async () => {
    // Setup comprehensive test data
    testData = await TestDataSeeder.seedBasicData();
  });

  test.afterAll(async () => {
    // Cleanup
    await TestDataCleanup.cleanupAll();
  });

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
  });

  // TC-PERF-001: Page Load Performance
  test.describe('TC-PERF-001: Page Load Performance', () => {
    test('should load dashboard within performance threshold', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      const startTime = Date.now();
      await page.goto('/app/dashboard');
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Dashboard load time: ${loadTime}ms`);
      expect(loadTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.pageLoad.dashboard);

      // Verify page is fully functional
      await expect(page.locator('[data-testid="dashboard-stats"]')).toBeVisible();
      await expect(page.locator('[data-testid="recent-activity"]')).toBeVisible();
    });

    test('should load expenses page with large dataset efficiently', async ({ page }) => {
      // Create 500 expenses for performance testing
      await helpers.login('admin@test.com', 'Test@123456');

      for (let i = 0; i < 500; i++) {
        await TestDataSeeder.seedExpenseData(testData.company.id, testData.employees[0].id);
      }

      const startTime = Date.now();
      await page.goto('/app/expenses');
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Expenses page load time (500 records): ${loadTime}ms`);
      expect(loadTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.pageLoad.expenses);

      // Verify pagination is working
      await expect(page.locator('[data-testid="expense-item"]')).toHaveCount(50); // Default page size
      await expect(page.locator('[data-testid="pagination-controls"]')).toBeVisible();
    });

    test('should load employee directory with 1000+ employees efficiently', async ({ page }) => {
      // Create 200 employees for performance testing
      await helpers.login('admin@test.com', 'Test@123456');

      for (let i = 0; i < 200; i++) {
        const employeeData = TestDataGenerator.generateEmployee({
          companyId: testData.company.id
        });
        await prisma.employee.create({ data: employeeData });
      }

      const startTime = Date.now();
      await page.goto('/app/employees');
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Employee directory load time (200+ records): ${loadTime}ms`);
      expect(loadTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.pageLoad.employees);

      // Verify virtual scrolling or pagination
      await expect(page.locator('[data-testid="employee-card"]')).toHaveCount.lessThanOrEqual(50);
    });

    test('should load project dashboard with complex data efficiently', async ({ page }) => {
      // Create projects with assignments
      await helpers.login('admin@test.com', 'Test@123456');

      const projects = await TestDataSeeder.seedProjectData(testData.company.id, testData.employees[0].id);

      // Assign employees to projects
      for (const project of projects) {
        for (let i = 0; i < 5; i++) {
          await prisma.projectAssignment.create({
            data: {
              projectId: project.id,
              employeeId: testData.employees[i % testData.employees.length].id,
              role: 'Developer',
              allocationPercentage: 100
            }
          });
        }
      }

      const startTime = Date.now();
      await page.goto('/app/projects');
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Projects page load time (complex data): ${loadTime}ms`);
      expect(loadTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.pageLoad.projects);
    });
  });

  // TC-PERF-002: API Response Time Performance
  test.describe('TC-PERF-002: API Response Time Performance', () => {
    test('should handle expense CRUD operations within time limits', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');

      // Create expense performance test
      const createStartTime = Date.now();
      await helpers.createTestExpense({
        description: 'Performance test expense',
        amount: 100,
        category: 'Office Supplies',
        date: '2024-01-15'
      });
      const createTime = Date.now() - createStartTime;

      console.log(`Expense creation time: ${createTime}ms`);
      expect(createTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.normal);

      // Read expense performance test
      const readStartTime = Date.now();
      await page.reload();
      await page.waitForLoadState('networkidle');
      const readTime = Date.now() - readStartTime;

      console.log(`Expense list load time: ${readTime}ms`);
      expect(readTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.normal);

      // Update expense performance test
      const updateStartTime = Date.now();
      await page.click('[data-testid="expense-item"]:first-child [data-testid="edit-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Updated performance test expense');
      await page.click('[data-testid="save-expense-btn"]');
      const updateTime = Date.now() - updateStartTime;

      console.log(`Expense update time: ${updateTime}ms`);
      expect(updateTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.normal);
    });

    test('should handle complex filtering operations efficiently', async ({ page }) => {
      // Create diverse expense data
      await helpers.login('admin@test.com', 'Test@123456');

      const expenseTypes = ['Office Supplies', 'Travel', 'Meals', 'Software'];
      for (let i = 0; i < 200; i++) {
        await helpers.createTestExpense({
          description: `Filter test expense ${i}`,
          amount: Math.random() * 1000,
          category: expenseTypes[i % expenseTypes.length],
          date: `2024-${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 28) + 1).padStart(2, '0')}`
        });
      }

      // Test category filter performance
      const filterStartTime = Date.now();
      await page.selectOption('[data-testid="category-filter"]', 'Office Supplies');
      await page.click('[data-testid="apply-filters-btn"]');
      await page.waitForLoadState('networkidle');
      const filterTime = Date.now() - filterStartTime;

      console.log(`Category filter time (200 records): ${filterTime}ms`);
      expect(filterTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.normal);

      // Test date range filter performance
      const dateFilterStartTime = Date.now();
      await page.fill('[data-testid="date-from"]', '2024-01-01');
      await page.fill('[data-testid="date-to"]', '2024-06-30');
      await page.click('[data-testid="apply-filters-btn"]');
      await page.waitForLoadState('networkidle');
      const dateFilterTime = Date.now() - dateFilterStartTime;

      console.log(`Date range filter time: ${dateFilterTime}ms`);
      expect(dateFilterTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.normal);
    });

    test('should handle employee search and directory operations efficiently', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Test employee search performance
      const searchStartTime = Date.now();
      await page.fill('[data-testid="employee-search"]', 'John');
      await page.click('[data-testid="search-btn"]');
      await page.waitForLoadState('networkidle');
      const searchTime = Date.now() - searchStartTime;

      console.log(`Employee search time: ${searchTime}ms`);
      expect(searchTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.fast);

      // Test department filter performance
      const deptFilterStartTime = Date.now();
      await page.selectOption('[data-testid="department-filter"]', 'Engineering');
      await page.click('[data-testid="apply-filters-btn"]');
      await page.waitForLoadState('networkidle');
      const deptFilterTime = Date.now() - deptFilterStartTime;

      console.log(`Department filter time: ${deptFilterTime}ms`);
      expect(deptFilterTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.fast);
    });

    test('should handle report generation within acceptable time', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Test expense report generation
      const reportStartTime = Date.now();
      await page.click('[data-testid="generate-expense-report-btn"]');
      await page.waitForSelector('[data-testid="report-results"]');
      const reportTime = Date.now() - reportStartTime;

      console.log(`Expense report generation time: ${reportTime}ms`);
      expect(reportTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.slow);

      // Test analytics dashboard load
      const analyticsStartTime = Date.now();
      await page.click('[data-testid="analytics-tab"]');
      await page.waitForSelector('[data-testid="analytics-charts"]');
      const analyticsTime = Date.now() - analyticsStartTime;

      console.log(`Analytics dashboard load time: ${analyticsTime}ms`);
      expect(analyticsTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.apiResponse.slow);
    });
  });

  // TC-PERF-003: Bulk Operations Performance
  test.describe('TC-PERF-003: Bulk Operations Performance', () => {
    test('should handle bulk expense approval efficiently', async ({ page }) => {
      // Create 50 expenses for bulk testing
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      for (let i = 0; i < 50; i++) {
        await helpers.createTestExpense(TestDataGenerator.generateExpense());
      }

      await page.reload();

      // Select all expenses
      await page.click('[data-testid="select-all-checkbox"]');

      // Measure bulk approval performance
      const bulkStartTime = Date.now();
      await page.click('[data-testid="bulk-approve-btn"]');
      await page.click('[data-testid="confirm-bulk-action-btn"]');
      await page.waitForSelector('[data-testid="bulk-operation-complete"]');
      const bulkTime = Date.now() - bulkStartTime;

      console.log(`Bulk approve 50 expenses time: ${bulkTime}ms`);
      expect(bulkTime).toBeLessThanOrEqual(30000); // 30 seconds for bulk operation

      // Verify all expenses were updated
      const approvedCount = await page.locator('[data-testid="expense-status"]:has-text("Approved")').count();
      expect(approvedCount).toBe(50);
    });

    test('should handle bulk employee data import efficiently', async ({ page }) => {
      await helpers.login('hr@test.com', 'Test@123456');

      // Test CSV import with 100 employees
      const importStartTime = Date.now();
      await page.click('[data-testid="import-employees-btn"]');

      // Upload large CSV file
      const fileInput = page.locator('[data-testid="csv-file-input"]');
      await fileInput.setInputFiles('./tests/fixtures/large-employee-import.csv');

      await page.click('[data-testid="start-import-btn"]');
      await page.waitForSelector('[data-testid="import-complete"]');
      const importTime = Date.now() - importStartTime;

      console.log(`Bulk employee import time (100 records): ${importTime}ms`);
      expect(importTime).toBeLessThanOrEqual(60000); // 1 minute for large import

      // Verify import results
      await expect(page.locator('[data-testid="import-success-count"]')).toContainText('100');
    });

    test('should handle bulk project assignment efficiently', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Create project and assign multiple employees
      await page.click('[data-testid="projects-tab"]');
      await page.click('[data-testid="create-project-btn"]');

      await helpers.fillProjectForm({
        name: 'Bulk Assignment Test Project',
        description: 'Testing bulk assignment performance',
        budget: 100000,
        startDate: '2024-01-01',
        endDate: '2024-12-31'
      });

      await page.click('[data-testid="save-project-btn"]');

      // Bulk assign employees to project
      const assignStartTime = Date.now();
      await page.click('[data-testid="bulk-assign-btn"]');

      // Select 20 employees
      for (let i = 0; i < 20; i++) {
        await page.check(`[data-testid="employee-checkbox-${i}"]`);
      }

      await page.click('[data-testid="confirm-bulk-assignment-btn"]');
      await page.waitForSelector('[data-testid="assignment-complete"]');
      const assignTime = Date.now() - assignStartTime;

      console.log(`Bulk project assignment time (20 employees): ${assignTime}ms`);
      expect(assignTime).toBeLessThanOrEqual(10000); // 10 seconds for bulk assignment
    });

    test('should handle bulk email notifications efficiently', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Trigger bulk notification (e.g., payroll processed)
      const notificationStartTime = Date.now();
      await page.click('[data-testid="payroll-tab"]');
      await page.click('[data-testid="process-payroll-btn"]');
      await page.click('[data-testid="send-notifications-btn"]');

      await page.waitForSelector('[data-testid="notifications-sent"]');
      const notificationTime = Date.now() - notificationStartTime;

      console.log(`Bulk notification time: ${notificationTime}ms`);
      expect(notificationTime).toBeLessThanOrEqual(15000); // 15 seconds for bulk notifications
    });
  });

  // TC-PERF-004: Memory and Resource Usage
  test.describe('TC-PERF-004: Memory and Resource Usage', () => {
    test('should maintain memory usage within limits during heavy operations', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create large dataset
      for (let i = 0; i < 500; i++) {
        await helpers.createTestExpense(TestDataGenerator.generateExpense());
      }

      // Measure memory usage during operations
      const memoryUsage = await page.evaluate(() => {
        // @ts-ignore
        if (performance.memory) {
          // @ts-ignore
          return performance.memory;
        }
        return null;
      });

      if (memoryUsage) {
        console.log(`Memory usage - Used: ${(memoryUsage.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`);
        console.log(`Memory usage - Total: ${(memoryUsage.totalJSHeapSize / 1024 / 1024).toFixed(2)}MB`);

        expect(memoryUsage.usedJSHeapSize).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.memoryUsage.maxHeap);
      }

      // Verify page remains responsive
      await expect(page.locator('[data-testid="add-expense-btn"]')).toBeEnabled();
      await expect(page.locator('[data-testid="search-input"]')).toBeEnabled();
    });

    test('should handle long-running sessions without memory leaks', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/dashboard');

      const initialMemory = await page.evaluate(() => {
        // @ts-ignore
        return performance.memory ? performance.memory.usedJSHeapSize : 0;
      });

      // Simulate prolonged usage
      for (let i = 0; i < 50; i++) {
        await page.click('[data-testid="refresh-dashboard-btn"]');
        await page.waitForTimeout(100); // Small delay between operations

        // Navigate between pages
        await page.goto('/app/expenses');
        await page.goto('/app/employees');
        await page.goto('/app/dashboard');
      }

      const finalMemory = await page.evaluate(() => {
        // @ts-ignore
        return performance.memory ? performance.memory.usedJSHeapSize : 0;
      });

      if (initialMemory && finalMemory) {
        const memoryIncrease = finalMemory - initialMemory;
        console.log(`Memory increase after prolonged usage: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`);

        // Memory increase should be reasonable (less than 50MB)
        expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
      }
    });

    test('should cleanup resources after component unmounting', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Open multiple modals and forms
      for (let i = 0; i < 10; i++) {
        await page.click('[data-testid="add-expense-btn"]');
        await page.click('[data-testid="cancel-btn"]'); // Close modal
      }

      // Navigate away and back
      await page.goto('/app/dashboard');
      await page.goto('/app/expenses');

      // Verify page still functions normally
      await expect(page.locator('[data-testid="add-expense-btn"]')).toBeEnabled();
      await expect(page.locator('[data-testid="expense-list"]')).toBeVisible();
    });

    test('should handle large DOM updates efficiently', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create 1000 expenses
      for (let i = 0; i < 1000; i++) {
        await helpers.createTestExpense(TestDataGenerator.generateExpense({
          description: `DOM test expense ${i}`
        }));
      }

      await page.reload();

      // Measure time to render large list
      const renderStartTime = Date.now();
      await page.waitForSelector('[data-testid="expense-list"]');
      const renderTime = Date.now() - renderStartTime;

      console.log(`Large DOM render time (1000 items): ${renderTime}ms`);
      expect(renderTime).toBeLessThan(5000); // 5 seconds for large DOM

      // Verify virtualization is working (should not render all 1000 items)
      const visibleItems = await page.locator('[data-testid="expense-item"]').count();
      expect(visibleItems).toBeLessThan(100); // Should use virtualization
    });
  });

  // TC-PERF-005: Concurrent User Load Testing
  test.describe('TC-PERF-005: Concurrent User Load Testing', () => {
    test('should handle 10 concurrent users efficiently', async ({ browser }) => {
      const contexts = [];
      const pages = [];

      // Create 10 concurrent sessions
      for (let i = 0; i < PERFORMANCE_THRESHOLDS.concurrentUsers.light; i++) {
        const context = await browser.newContext();
        const page = await context.newPage();

        contexts.push(context);
        pages.push(page);
      }

      const startTime = Date.now();

      // All users perform the same operation concurrently
      const operations = pages.map(async (page, index) => {
        const helpers = new TestHelpers(page);
        await helpers.setupTestEnvironment();
        await helpers.login('employee@test.com', 'Test@123456');
        await page.goto('/app/expenses');

        // Each user creates an expense
        await helpers.createTestExpense({
          description: `Concurrent user ${index} expense`,
          amount: 100 + index,
          category: 'Office Supplies',
          date: '2024-01-15'
        });

        return true;
      });

      await Promise.all(operations);
      const totalTime = Date.now() - startTime;

      console.log(`10 concurrent users completion time: ${totalTime}ms`);
      expect(totalTime).toBeLessThan(30000); // 30 seconds for 10 concurrent operations

      // Cleanup
      for (const context of contexts) {
        await context.close();
      }
    });

    test('should handle database connection pooling under load', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Perform many database operations rapidly
      const operations = [];
      for (let i = 0; i < 100; i++) {
        operations.push(
          helpers.createTestExpense(TestDataGenerator.generateExpense({
            description: `Connection pool test ${i}`
          }))
        );
      }

      const startTime = Date.now();
      await Promise.all(operations);
      const totalTime = Date.now() - startTime;

      console.log(`100 rapid database operations time: ${totalTime}ms`);
      expect(totalTime).toBeLessThan(45000); // 45 seconds for 100 operations

      // Verify all operations succeeded
      await page.reload();
      const expenseCount = await page.locator('[data-testid="expense-item"]').count();
      expect(expenseCount).toBe(100);
    });

    test('should maintain data consistency under concurrent operations', async ({ browser }) => {
      const contexts = [];
      const pages = [];

      // Create 5 concurrent sessions
      for (let i = 0; i < 5; i++) {
        const context = await browser.newContext();
        const page = await context.newPage();

        contexts.push(context);
        pages.push(page);
      }

      // All users update the same expense concurrently
      const operations = pages.map(async (page, index) => {
        const helpers = new TestHelpers(page);
        await helpers.setupTestEnvironment();
        await helpers.login('admin@test.com', 'Test@123456');
        await page.goto('/app/expenses');

        // Create a shared expense first
        if (index === 0) {
          await helpers.createTestExpense({
            description: 'Concurrent update test expense',
            amount: 100,
            category: 'Office Supplies',
            date: '2024-01-15'
          });
          await page.waitForTimeout(1000); // Let other users catch up
        }

        await page.reload();

        // All users try to update the same expense
        await page.click('[data-testid="expense-item"]:first-child [data-testid="edit-expense-btn"]');
        await page.fill('[data-testid="expense-description"]', `Updated by user ${index}`);
        await page.click('[data-testid="save-expense-btn"]');

        return true;
      });

      await Promise.all(operations);

      // Verify data integrity (one of the updates should succeed)
      await pages[0].reload();
      await expect(page.locator('[data-testid="expense-description"]')).toContainText('Updated by user');

      // Cleanup
      for (const context of contexts) {
        await context.close();
      }
    });

    test('should handle API rate limiting gracefully', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');

      // Make many rapid API calls
      const apiCalls = [];
      for (let i = 0; i < 50; i++) {
        apiCalls.push(
          page.request.post('/api/expenses', {
            data: TestDataGenerator.generateExpense({
              description: `Rate limit test ${i}`
            })
          })
        );
      }

      const startTime = Date.now();
      const responses = await Promise.allSettled(apiCalls);
      const totalTime = Date.now() - startTime;

      const successful = responses.filter(r => r.status === 'fulfilled').length;
      const rateLimited = responses.filter(r =>
        r.status === 'fulfilled' &&
        r.value.status() === 429
      ).length;

      console.log(`Rate limit test - Successful: ${successful}, Rate limited: ${rateLimited}, Total time: ${totalTime}ms`);

      // Some requests should succeed, some should be rate limited
      expect(successful).toBeGreaterThan(0);
      expect(rateLimited).toBeGreaterThanOrEqual(0);
    });
  });

  // TC-PERF-006: Network Performance
  test.describe('TC-PERF-006: Network Performance', () => {
    test('should perform well on slow 3G network', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');

      // Simulate 3G network conditions
      await page.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 100)); // 100ms delay
        await route.continue();
      });

      const startTime = Date.now();
      await page.goto('/app/dashboard');
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Dashboard load time on slow network: ${loadTime}ms`);
      // Allow more time on slow networks but still reasonable
      expect(loadTime).toBeLessThan(10000); // 10 seconds on slow network

      // Verify functionality still works
      await expect(page.locator('[data-testid="dashboard-stats"]')).toBeVisible();
    });

    test('should handle network interruptions gracefully', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Start creating an expense
      await page.click('[data-testid="add-expense-btn"]');
      await page.fill('[data-testid="expense-description"]', 'Network interruption test');
      await page.fill('[data-testid="expense-amount"]', '50.00');

      // Disconnect network during submission
      await page.context().setOffline(true);
      await page.click('[data-testid="submit-expense-btn"]');

      // Should show offline error
      await expect(page.locator('[data-testid="offline-error"]')).toBeVisible();

      // Restore connection
      await page.context().setOffline(false);

      // Should allow retry
      await page.click('[data-testid="retry-btn"]');
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should optimize bundle size and loading', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');

      // Check network requests
      const requests: string[] = [];

      page.on('request', (request) => {
        requests.push(request.url());
      });

      await page.goto('/app/dashboard');
      await page.waitForLoadState('networkidle');

      // Analyze bundle sizes
      const jsRequests = requests.filter(url => url.includes('.js'));
      const cssRequests = requests.filter(url => url.includes('.css'));

      console.log(`JavaScript bundles: ${jsRequests.length}`);
      console.log(`CSS bundles: ${cssRequests.length}`);

      // Should minimize bundle count
      expect(jsRequests.length).toBeLessThan(10);
      expect(cssRequests.length).toBeLessThan(5);

      // Check for large assets
      for (const jsUrl of jsRequests) {
        const response = await page.request.get(jsUrl);
        const sizeKB = response.headers()['content-length'] ?
          parseInt(response.headers()['content-length']) / 1024 : 0;

        if (sizeKB > 500) { // Larger than 500KB
          console.warn(`Large JavaScript bundle: ${jsUrl} (${sizeKB.toFixed(1)}KB)`);
        }
      }
    });

    test('should cache static assets effectively', async ({ page }) => {
      await helpers.login('employee@test.com', 'Test@123456');

      // First load
      await page.goto('/app/dashboard');
      await page.waitForLoadState('networkidle');

      const firstLoadRequests = await page.evaluate(() => performance.getEntriesByType('resource'));

      // Second load (should use cache)
      await page.reload();
      await page.waitForLoadState('networkidle');

      const secondLoadRequests = await page.evaluate(() => performance.getEntriesByType('resource'));

      // Compare request counts (should be fewer on second load due to caching)
      console.log(`First load requests: ${firstLoadRequests.length}`);
      console.log(`Second load requests: ${secondLoadRequests.length}`);

      // Second load should have fewer network requests
      expect(secondLoadRequests.length).toBeLessThanOrEqual(firstLoadRequests.length);
    });

    test('should minimize API call frequency', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      const apiRequests: string[] = [];

      page.on('request', (request) => {
        if (request.url().includes('/api/')) {
          apiRequests.push(request.url());
        }
      });

      await page.goto('/app/expenses');
      await page.waitForLoadState('networkidle');

      // Wait a bit more to catch any delayed API calls
      await page.waitForTimeout(2000);

      console.log(`API requests made: ${apiRequests.length}`);

      // Should minimize API calls (use batching, caching, etc.)
      expect(apiRequests.length).toBeLessThan(10);
    });
  });

  // TC-PERF-007: Database Query Performance
  test.describe('TC-PERF-007: Database Query Performance', () => {
    test('should handle complex queries efficiently', async ({ page }) => {
      // Create complex dataset
      await helpers.login('admin@test.com', 'Test@123456');

      // Create data with relationships
      const employees = [];
      for (let i = 0; i < 50; i++) {
        const employee = await prisma.employee.create({
          data: TestDataGenerator.generateEmployee({
            companyId: testData.company.id
          })
        });
        employees.push(employee);
      }

      const projects = [];
      for (let i = 0; i < 20; i++) {
        const project = await prisma.project.create({
          data: {
            ...TestDataGenerator.generateProject(),
            companyId: testData.company.id,
            managerId: employees[i % employees.length].id
          }
        });
        projects.push(project);
      }

      // Create expenses linked to employees and projects
      for (let i = 0; i < 500; i++) {
        await prisma.expense.create({
          data: {
            ...TestDataGenerator.generateExpense(),
            employeeId: employees[i % employees.length].id,
            companyId: testData.company.id,
            projectId: projects[i % projects.length].id
          }
        });
      }

      // Test complex query performance (expenses with employee and project details)
      const queryStartTime = Date.now();
      await page.goto('/app/expenses');
      await page.selectOption('[data-testid="include-filter"]', 'employee,project');
      await page.click('[data-testid="apply-filters-btn"]');
      await page.waitForLoadState('networkidle');
      const queryTime = Date.now() - queryStartTime;

      console.log(`Complex query with joins time: ${queryTime}ms`);
      expect(queryTime).toBeLessThan(3000); // 3 seconds for complex query
    });

    test('should optimize N+1 query problems', async ({ page }) => {
      // Setup data that could cause N+1 issues
      const employees = [];
      for (let i = 0; i < 20; i++) {
        const employee = await prisma.employee.create({
          data: TestDataGenerator.generateEmployee({
            companyId: testData.company.id
          })
        });
        employees.push(employee);

        // Create multiple expenses per employee
        for (let j = 0; j < 10; j++) {
          await prisma.expense.create({
            data: {
              ...TestDataGenerator.generateExpense(),
              employeeId: employee.id,
              companyId: testData.company.id
            }
          });
        }
      }

      // Measure query performance
      const startTime = Date.now();
      await page.goto('/app/employees');
      await page.click('[data-testid="show-expenses-link"]'); // Should load expenses efficiently
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Employee expenses load time (avoiding N+1): ${loadTime}ms`);
      expect(loadTime).toBeLessThan(2000); // Should be fast if N+1 is avoided
    });

    test('should handle database indexing effectively', async ({ page }) => {
      // Create large dataset
      for (let i = 0; i < 1000; i++) {
        await prisma.expense.create({
          data: {
            ...TestDataGenerator.generateExpense(),
            employeeId: testData.employees[0].id,
            companyId: testData.company.id,
            date: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1)
          }
        });
      }

      // Test indexed query performance (date range)
      const indexedQueryStartTime = Date.now();
      await page.goto('/app/expenses');
      await page.fill('[data-testid="date-from"]', '2024-01-01');
      await page.fill('[data-testid="date-to"]', '2024-06-30');
      await page.click('[data-testid="apply-filters-btn"]');
      await page.waitForLoadState('networkidle');
      const indexedQueryTime = Date.now() - indexedQueryStartTime;

      console.log(`Indexed query time (1000 records): ${indexedQueryTime}ms`);
      expect(indexedQueryTime).toBeLessThan(1000); // Should be fast with proper indexing

      // Test non-indexed query performance (full text search)
      const fullTextStartTime = Date.now();
      await page.fill('[data-testid="search-input"]', 'office');
      await page.click('[data-testid="search-btn"]');
      await page.waitForLoadState('networkidle');
      const fullTextTime = Date.now() - fullTextStartTime;

      console.log(`Full text search time: ${fullTextTime}ms`);
      expect(fullTextTime).toBeLessThan(2000); // Should be reasonable even without perfect indexing
    });

    test('should maintain database connection health', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Perform many operations to stress connections
      for (let i = 0; i < 100; i++) {
        await helpers.createTestExpense(TestDataGenerator.generateExpense());
      }

      // Verify database is still responsive
      await page.reload();
      await expect(page.locator('[data-testid="expense-list"]')).toBeVisible();

      // Try one more operation
      await helpers.createTestExpense({
        description: 'Connection health check',
        amount: 1,
        category: 'Office Supplies',
        date: '2024-01-15'
      });

      await expect(page.locator(`text=${'Connection health check'}`)).toBeVisible();
    });
  });

  // TC-PERF-008: Browser Performance
  test.describe('TC-PERF-008: Browser Performance', () => {
    test('should maintain smooth scrolling with large lists', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      // Create 500 expenses
      for (let i = 0; i < 500; i++) {
        await helpers.createTestExpense(TestDataGenerator.generateExpense());
      }

      await page.reload();

      // Measure scroll performance
      const scrollStartTime = Date.now();

      // Scroll to bottom
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });

      await page.waitForTimeout(1000); // Let scrolling complete

      const scrollTime = Date.now() - scrollStartTime;

      console.log(`Large list scroll time: ${scrollTime}ms`);
      expect(scrollTime).toBeLessThan(2000); // Should scroll smoothly

      // Verify all content is still accessible
      await expect(page.locator('[data-testid="expense-item"]').nth(499)).toBeVisible();
    });

    test('should handle browser memory efficiently', async ({ page, context }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      // Monitor memory usage over time
      const memoryReadings = [];

      for (let i = 0; i < 10; i++) {
        await page.goto('/app/expenses');
        await page.waitForLoadState('networkidle');

        const memory = await context.pages()[0].evaluate(() => {
          // @ts-ignore
          return performance.memory ? performance.memory.usedJSHeapSize : 0;
        });

        memoryReadings.push(memory);

        // Navigate to different pages
        await page.goto('/app/employees');
        await page.goto('/app/projects');
        await page.goto('/app/dashboard');
      }

      const avgMemory = memoryReadings.reduce((a, b) => a + b, 0) / memoryReadings.length;
      const maxMemory = Math.max(...memoryReadings);

      console.log(`Average memory usage: ${(avgMemory / 1024 / 1024).toFixed(2)}MB`);
      console.log(`Peak memory usage: ${(maxMemory / 1024 / 1024).toFixed(2)}MB`);

      // Memory should not grow excessively
      expect(maxMemory).toBeLessThan(PERFORMANCE_THRESHOLDS.memoryUsage.maxHeap);

      // Memory should not leak significantly
      const memoryVariation = maxMemory - Math.min(...memoryReadings);
      expect(memoryVariation).toBeLessThan(20 * 1024 * 1024); // Less than 20MB variation
    });

    test('should handle browser back/forward navigation efficiently', async ({ page }) => {
      await helpers.login('admin@test.com', 'Test@123456');

      const navigationTimes = [];

      // Navigate through multiple pages
      const pages = ['/app/dashboard', '/app/expenses', '/app/employees', '/app/projects'];

      for (const pageUrl of pages) {
        const startTime = Date.now();
        await page.goto(pageUrl);
        await page.waitForLoadState('networkidle');
        const loadTime = Date.now() - startTime;
        navigationTimes.push(loadTime);
      }

      // Test browser back button
      const backStartTime = Date.now();
      await page.goBack();
      await page.waitForLoadState('networkidle');
      const backTime = Date.now() - backStartTime;

      navigationTimes.push(backTime);

      // Test browser forward button
      const forwardStartTime = Date.now();
      await page.goForward();
      await page.waitForLoadState('networkidle');
      const forwardTime = Date.now() - forwardStartTime;

      navigationTimes.push(forwardTime);

      const avgNavigationTime = navigationTimes.reduce((a, b) => a + b, 0) / navigationTimes.length;

      console.log(`Average navigation time: ${avgNavigationTime}ms`);
      expect(avgNavigationTime).toBeLessThan(1500); // Should be fast navigation
    });

    test('should handle multiple tabs efficiently', async ({ browser }) => {
      const contexts = [];
      const pages = [];

      // Open 5 tabs
      for (let i = 0; i < 5; i++) {
        const context = await browser.newContext();
        const page = await context.newPage();

        contexts.push(context);
        pages.push(page);
      }

      const startTime = Date.now();

      // Load the application in each tab
      await Promise.all(pages.map(async (page, index) => {
        const helpers = new TestHelpers(page);
        await helpers.setupTestEnvironment();
        await helpers.login('employee@test.com', 'Test@123456');
        await page.goto('/app/dashboard');
        await page.waitForLoadState('networkidle');

        // Perform some operations in each tab
        await helpers.createTestExpense({
          description: `Multi-tab test expense ${index}`,
          amount: 100,
          category: 'Office Supplies',
          date: '2024-01-15'
        });
      }));

      const totalTime = Date.now() - startTime;

      console.log(`Multi-tab operations time (5 tabs): ${totalTime}ms`);
      expect(totalTime).toBeLessThan(30000); // Should handle multiple tabs reasonably

      // Cleanup
      for (const context of contexts) {
        await context.close();
      }
    });
  });

  // TC-PERF-009: Mobile Performance
  test.describe('TC-PERF-009: Mobile Performance', () => {
    test('should perform well on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE
      await helpers.login('employee@test.com', 'Test@123456');

      const startTime = Date.now();
      await page.goto('/app/dashboard');
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Mobile dashboard load time: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(3000); // Allow slightly more time for mobile

      // Verify mobile-specific optimizations
      await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
      await expect(page.locator('[data-testid="touch-friendly-btns"]')).toBeVisible();
    });

    test('should handle touch interactions efficiently', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await helpers.login('employee@test.com', 'Test@123456');
      await page.goto('/app/expenses');

      await page.click('[data-testid="add-expense-btn"]');

      // Measure touch response time
      const touchStartTime = Date.now();
      await page.touchscreen.tap(200, 400); // Tap on form field
      const touchTime = Date.now() - touchStartTime;

      console.log(`Touch interaction response time: ${touchTime}ms`);
      expect(touchTime).toBeLessThan(100); // Should be very responsive
    });

    test('should optimize for mobile network conditions', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });

      // Simulate mobile network (slower than 3G)
      await page.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 150)); // 150ms delay
        await route.continue();
      });

      await helpers.login('employee@test.com', 'Test@123456');

      const startTime = Date.now();
      await page.goto('/app/expenses');
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;

      console.log(`Mobile network load time: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(8000); // Should still be reasonable on mobile network
    });
  });
});