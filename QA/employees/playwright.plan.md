# Employees Page Playwright E2E Automation Framework

## Overview
Comprehensive Playwright implementation for HR management testing, covering employee lifecycle management, leave workflows, payroll processing, benefits administration, organizational management, and advanced analytics. The framework uses Page Object Model with specialized components for complex HR operations and multi-user scenarios.

## Framework Architecture

### Directory Structure
```
tests/
├── e2e/
│   ├── employees/
│   │   ├── employees.spec.ts              # Main employee directory tests
│   │   ├── employee-creation.spec.ts      # Employee onboarding workflows
│   │   ├── employee-management.spec.ts    # Profile editing and updates
│   │   ├── leave-management.spec.ts       # Leave request and approval
│   │   ├── payroll-processing.spec.ts     # Payroll calculation and processing
│   │   ├── benefits-admin.spec.ts         # Benefits management
│   │   ├── organization.spec.ts           # Org chart and hierarchy
│   │   ├── analytics-reporting.spec.ts    # HR analytics and reporting
│   │   ├── bulk-operations.spec.ts        # Bulk employee operations
│   │   ├── search-filter.spec.ts          # Search and filtering
│   │   ├── accessibility.spec.ts          # A11y compliance testing
│   │   └── performance.spec.ts            # Performance benchmarks
│   └── global-setup.ts                    # Authentication & data setup
├── page-objects/
│   ├── pages/
│   │   ├── EmployeesPage.ts               # Main employees page
│   │   ├── EmployeeFormPage.ts            # Employee creation form
│   │   ├── EmployeeProfilePage.ts         # Employee profile modal
│   │   ├── LeaveRequestFormPage.ts        # Leave request form
│   │   ├── PayrollPage.ts                 # Payroll management
│   │   ├── BenefitsAdminPage.ts           # Benefits administration
│   │   └── OrganizationChartPage.ts       # Org chart visualization
│   ├── components/
│   │   ├── EmployeeCard.ts                # Employee list item
│   │   ├── EmployeeStats.ts               # Dashboard statistics
│   │   ├── LeaveRequestCard.ts            # Leave request item
│   │   ├── BulkOperations.ts              # Bulk action components
│   │   ├── SearchFilters.ts               # Search and filter UI
│   │   ├── PayrollTable.ts                # Payroll data display
│   │   ├── BenefitsTable.ts               # Benefits management table
│   │   └── OrganizationNode.ts            # Org chart node component
│   └── base/
│       ├── BasePage.ts                    # Common page functionality
│       └── BaseComponent.ts               # Common component functionality
├── utils/
│   ├── test-data.ts                       # Test data factories
│   ├── api-helpers.ts                     # API testing utilities
│   ├── db-helpers.ts                      # Database setup/cleanup
│   ├── auth-helpers.ts                    # Authentication utilities
│   ├── payroll-helpers.ts                 # Payroll calculation utilities
│   └── hr-helpers.ts                      # HR-specific test utilities
└── playwright.config.ts                   # Playwright configuration
```

## Page Object Model Implementation

### BasePage.ts - Common Functionality
```typescript
export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // Navigation
  async goto(path: string): Promise<void> {
    await this.page.goto(path);
    await this.waitForLoad();
  }

  async waitForLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  // Common interactions
  async click(selector: string): Promise<void> {
    await this.page.locator(selector).click();
  }

  async fill(selector: string, value: string): Promise<void> {
    await this.page.locator(selector).fill(value);
  }

  async selectOption(selector: string, value: string): Promise<void> {
    await this.page.locator(selector).selectOption(value);
  }

  // HR-specific helpers
  async selectEmployeeByName(name: string): Promise<void> {
    await this.click(`[data-testid="employee-card"]:has-text("${name}")`);
  }

  async verifyEmployeeExists(name: string): Promise<boolean> {
    return await this.page.locator(`[data-testid="employee-card"]:has-text("${name}")`).isVisible();
  }

  async waitForEmployeeUpdate(name: string, timeout = 5000): Promise<void> {
    await this.page.waitForFunction(
      (employeeName) =>
        document.querySelector(`[data-testid="employee-card"]:has-text("${employeeName}")`) !== null,
      name,
      { timeout }
    );
  }

  // Assertions
  async expectVisible(selector: string): Promise<void> {
    await expect(this.page.locator(selector)).toBeVisible();
  }

  async expectHidden(selector: string): Promise<void> {
    await expect(this.page.locator(selector)).toBeHidden();
  }

  async expectText(selector: string, expectedText: string): Promise<void> {
    await expect(this.page.locator(selector)).toHaveText(expectedText);
  }

  // Toast and notification helpers
  async expectToast(message: string, type: 'success' | 'error' = 'success'): Promise<void> {
    const toast = this.page.locator(`[data-testid="${type}-toast"]`);
    await expect(toast).toContainText(message);
    await expect(toast).toBeVisible({ timeout: 5000 });
  }

  // Real-time update helpers
  async waitForRealtimeUpdate(expectedContent: string, timeout = 5000): Promise<void> {
    await this.page.waitForFunction(
      (content) => document.body.textContent?.includes(content),
      expectedContent,
      { timeout }
    );
  }
}
```

### EmployeesPage.ts - Main Employees Page
```typescript
export class EmployeesPage extends BasePage {
  // Page selectors
  private readonly addEmployeeBtn = '[data-testid="add-employee-btn"]';
  private readonly requestLeaveBtn = '[data-testid="request-leave-btn"]';
  private readonly employeeList = '[data-testid="employee-list"]';
  private readonly employeeCards = '[data-testid="employee-card"]';
  private readonly statsCards = '[data-testid="stats-cards"]';
  private readonly departmentsSection = '[data-testid="departments-section"]';
  private readonly leaveRequestsSection = '[data-testid="leave-requests-table"]';
  private readonly payrollSection = '[data-testid="payroll-overview"]';
  private readonly advancedFeatures = '[data-testid="advanced-features"]';

  // Navigation
  async navigateToEmployees(): Promise<void> {
    await this.goto('/app/employees');
    await this.expectVisible(this.addEmployeeBtn);
  }

  // Employee management
  async createEmployee(employeeData: EmployeeData): Promise<void> {
    await this.click(this.addEmployeeBtn);

    const formPage = new EmployeeFormPage(this.page);
    await formPage.fillEmployeeForm(employeeData);
    await formPage.submitForm();

    await this.expectToast('Employee created successfully');
    await this.waitForEmployeeUpdate(employeeData.name);
  }

  async editEmployee(employeeName: string, updates: Partial<EmployeeData>): Promise<void> {
    await this.selectEmployeeByName(employeeName);
    await this.click(`[data-testid="edit-employee-${employeeName}"]`);

    const formPage = new EmployeeFormPage(this.page);
    await formPage.updateEmployeeForm(updates);
    await formPage.submitForm();

    await this.expectToast('Employee updated successfully');
  }

  async deleteEmployee(employeeName: string): Promise<void> {
    await this.selectEmployeeByName(employeeName);
    await this.click(`[data-testid="delete-employee-${employeeName}"]`);

    // Confirm deletion
    await this.click('[data-testid="confirm-delete"]');

    await this.expectToast('Employee deleted successfully');
    await expect(this.page.locator(`[data-testid="employee-card"]:has-text("${employeeName}")`)).toBeHidden();
  }

  async viewEmployeeProfile(employeeName: string): Promise<void> {
    await this.selectEmployeeByName(employeeName);
    await this.click(`[data-testid="view-profile-${employeeName}"]`);

    const profilePage = new EmployeeProfilePage(this.page);
    await profilePage.verifyProfileLoaded(employeeName);
  }

  // Leave management
  async requestLeave(leaveData: LeaveData): Promise<void> {
    await this.click(this.requestLeaveBtn);

    const leaveFormPage = new LeaveRequestFormPage(this.page);
    await leaveFormPage.fillLeaveRequest(leaveData);
    await leaveFormPage.submitForm();

    await this.expectToast('Leave request submitted successfully');
  }

  async approveLeave(employeeName: string, leaveType: string): Promise<void> {
    const leaveCard = this.page.locator(`${this.leaveRequestsSection} [data-testid="leave-request-row"]`).filter({
      hasText: employeeName
    }).filter({ hasText: leaveType });

    await leaveCard.locator('[data-testid="approve-leave"]').click();
    await this.click('[data-testid="confirm-approve"]');

    await this.expectToast('Leave request approved');
  }

  async rejectLeave(employeeName: string, leaveType: string, reason: string): Promise<void> {
    const leaveCard = this.page.locator(`${this.leaveRequestsSection} [data-testid="leave-request-row"]`).filter({
      hasText: employeeName
    }).filter({ hasText: leaveType });

    await leaveCard.locator('[data-testid="reject-leave"]').click();
    await this.fill('[data-testid="rejection-reason"]', reason);
    await this.click('[data-testid="confirm-reject"]');

    await this.expectToast('Leave request rejected');
  }

  // Payroll management
  async processPayroll(): Promise<void> {
    await this.click('[data-testid="process-payroll-btn"]');

    // Confirm payroll processing
    await this.click('[data-testid="confirm-payroll-run"]');

    // Wait for processing to complete
    await this.expectVisible('[data-testid="payroll-processing"]');
    await this.expectHidden('[data-testid="payroll-processing"]');

    await this.expectToast('Payroll processed successfully');
  }

  async viewPayrollDetails(): Promise<void> {
    await this.click('[data-testid="view-payroll-btn"]');

    const payrollPage = new PayrollPage(this.page);
    await payrollPage.verifyPayrollDataLoaded();
  }

  // Benefits administration
  async openBenefitsAdmin(): Promise<void> {
    await this.click('[data-testid="benefits-admin-btn"]');

    const benefitsPage = new BenefitsAdminPage(this.page);
    await benefitsPage.verifyBenefitsAdminLoaded();
  }

  // Organization chart
  async openOrganizationChart(): Promise<void> {
    await this.click('[data-testid="org-chart-btn"]');

    const orgPage = new OrganizationChartPage(this.page);
    await orgPage.verifyOrgChartLoaded();
  }

  // Data verification
  async getEmployeeCount(): Promise<number> {
    return await this.page.locator(this.employeeCards).count();
  }

  async getPendingLeaveCount(): Promise<number> {
    const statsText = await this.page.locator(`${this.statsCards} [data-testid="pending-leave-count"]`).textContent();
    return parseInt(statsText || '0');
  }

  async verifyEmployeeInDepartment(employeeName: string, department: string): Promise<void> {
    const employeeCard = this.page.locator(`${this.employeeCards}:has-text("${employeeName}")`);
    await expect(employeeCard).toContainText(department);
  }

  async verifyEmployeeSalary(employeeName: string, expectedSalary: number): Promise<void> {
    const employeeCard = this.page.locator(`${this.employeeCards}:has-text("${employeeName}")`);
    await expect(employeeCard.locator('[data-testid="employee-salary"]')).toContainText(
      `$${expectedSalary.toLocaleString()}`
    );
  }

  async verifyEmployeeStatus(employeeName: string, status: string): Promise<void> {
    const employeeCard = this.page.locator(`${this.employeeCards}:has-text("${employeeName}")`);
    const statusBadge = employeeCard.locator('[data-testid="employee-status"]');
    await expect(statusBadge).toHaveText(status);
  }

  // Search and filtering
  async searchEmployees(searchTerm: string): Promise<void> {
    await this.fill('[data-testid="employee-search"]', searchTerm);
    await this.page.keyboard.press('Enter');
    await this.waitForLoad();
  }

  async filterByDepartment(department: string): Promise<void> {
    await this.click('[data-testid="department-filter"]');
    await this.selectOption('[data-testid="department-select"]', department);
    await this.waitForLoad();
  }

  async filterByStatus(status: string): Promise<void> {
    await this.click('[data-testid="status-filter"]');
    await this.selectOption('[data-testid="status-select"]', status);
    await this.waitForLoad();
  }

  // Bulk operations
  async selectEmployees(employeeNames: string[]): Promise<void> {
    for (const name of employeeNames) {
      await this.click(`[data-testid="select-employee-${name}"]`);
    }
  }

  async bulkUpdateStatus(status: string): Promise<void> {
    await this.click('[data-testid="bulk-status-update"]');
    await this.selectOption('[data-testid="bulk-status-select"]', status);
    await this.click('[data-testid="confirm-bulk-update"]');

    await this.expectToast(`Status updated for selected employees`);
  }

  // Analytics
  async verifyAnalyticsVisible(): Promise<void> {
    await this.expectVisible('[data-testid="hr-analytics"]');
  }

  async verifyAnalyticsHidden(): Promise<void> {
    await this.expectHidden('[data-testid="hr-analytics"]');
  }

  async exportAnalytics(): Promise<void> {
    const downloadPromise = this.page.waitForEvent('download');
    await this.click('[data-testid="export-analytics"]');
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/hr-analytics.*\.csv/);
  }
}
```

### EmployeeFormPage.ts - Employee Creation Form
```typescript
export class EmployeeFormPage extends BasePage {
  // Form selectors
  private readonly nameInput = '[data-testid="employee-name"]';
  private readonly emailInput = '[data-testid="employee-email"]';
  private readonly positionSelect = '[data-testid="employee-position"]';
  private readonly departmentSelect = '[data-testid="employee-department"]';
  private readonly salaryInput = '[data-testid="employee-salary"]';
  private readonly hireDateInput = '[data-testid="employee-hire-date"]';
  private readonly avatarUpload = '[data-testid="employee-avatar"]';
  private readonly submitBtn = '[data-testid="submit-employee"]';
  private readonly cancelBtn = '[data-testid="cancel-employee"]';

  // Emergency contact selectors
  private readonly emergencyNameInput = '[data-testid="emergency-name"]';
  private readonly emergencyPhoneInput = '[data-testid="emergency-phone"]';
  private readonly emergencyEmailInput = '[data-testid="emergency-email"]';

  // Benefits selectors
  private readonly healthInsuranceCheckbox = '[data-testid="health-insurance"]';
  private readonly retirementCheckbox = '[data-testid="retirement-401k"]';
  private readonly ptoInput = '[data-testid="paid-time-off"]';

  async fillEmployeeForm(employeeData: EmployeeData): Promise<void> {
    await this.fill(this.nameInput, employeeData.name);
    await this.fill(this.emailInput, employeeData.email);
    await this.selectOption(this.positionSelect, employeeData.position);
    await this.selectOption(this.departmentSelect, employeeData.department);
    await this.fill(this.salaryInput, employeeData.salary.toString());
    await this.fill(this.hireDateInput, employeeData.hireDate);

    // Emergency contact
    if (employeeData.emergencyContact) {
      await this.fill(this.emergencyNameInput, employeeData.emergencyContact.name);
      await this.fill(this.emergencyPhoneInput, employeeData.emergencyContact.phone);
      if (employeeData.emergencyContact.email) {
        await this.fill(this.emergencyEmailInput, employeeData.emergencyContact.email);
      }
    }

    // Benefits
    if (employeeData.healthInsurance) {
      await this.click(this.healthInsuranceCheckbox);
    }
    if (employeeData.retirement401k) {
      await this.click(this.retirementCheckbox);
    }
    if (employeeData.paidTimeOff) {
      await this.fill(this.ptoInput, employeeData.paidTimeOff.toString());
    }

    // Avatar upload
    if (employeeData.avatarPath) {
      await this.page.locator(this.avatarUpload).setInputFiles(employeeData.avatarPath);
    }
  }

  async updateEmployeeForm(updates: Partial<EmployeeData>): Promise<void> {
    if (updates.name) await this.fill(this.nameInput, updates.name);
    if (updates.email) await this.fill(this.emailInput, updates.email);
    if (updates.position) await this.selectOption(this.positionSelect, updates.position);
    if (updates.department) await this.selectOption(this.departmentSelect, updates.department);
    if (updates.salary) await this.fill(this.salaryInput, updates.salary.toString());
    if (updates.hireDate) await this.fill(this.hireDateInput, updates.hireDate);

    // Handle other field updates...
  }

  async submitForm(): Promise<void> {
    await this.click(this.submitBtn);
    await this.waitForLoad();
  }

  async cancelForm(): Promise<void> {
    await this.click(this.cancelBtn);
  }

  async verifyFormValidation(field: string, errorMessage: string): Promise<void> {
    const errorSelector = `[data-testid="${field}-error"]`;
    await expect(this.page.locator(errorSelector)).toContainText(errorMessage);
  }

  async verifyRequiredField(field: string): Promise<void> {
    const input = this.page.locator(`[data-testid="employee-${field}"]`);
    await expect(input).toHaveAttribute('required');
  }

  async uploadResume(filePath: string): Promise<void> {
    await this.page.locator('[data-testid="resume-upload"]').setInputFiles(filePath);

    // Wait for OCR processing if enabled
    if (await this.page.locator('[data-testid="ocr-processing"]').isVisible()) {
      await this.page.waitForSelector('[data-testid="ocr-processing"]', { state: 'hidden' });
    }
  }

  async verifyOcrResults(expectedData: Partial<EmployeeData>): Promise<void> {
    if (expectedData.position) {
      await expect(this.page.locator(this.positionSelect)).toHaveValue(expectedData.position);
    }
    if (expectedData.email) {
      await expect(this.page.locator(this.emailInput)).toHaveValue(expectedData.email);
    }
  }
}
```

## Test Implementation Examples

### Employee Creation Test
```typescript
// tests/e2e/employees/employee-creation.spec.ts
import { test, expect } from '@playwright/test';
import { EmployeesPage } from '../../page-objects/pages/EmployeesPage';
import { createTestEmployee, deleteTestEmployee } from '../../utils/test-data';

test.describe('Employee Creation', () => {
  let employeesPage: EmployeesPage;

  test.beforeEach(async ({ page }) => {
    employeesPage = new EmployeesPage(page);
    await employeesPage.navigateToEmployees();
  });

  test('should create employee successfully', async () => {
    const employeeData = createTestEmployee({
      name: 'John Smith',
      email: 'john.smith@company.com',
      position: 'Software Engineer',
      department: 'Engineering',
      salary: 75000
    });

    const initialCount = await employeesPage.getEmployeeCount();

    await employeesPage.createEmployee(employeeData);

    const finalCount = await employeesPage.getEmployeeCount();
    expect(finalCount).toBe(initialCount + 1);

    await employeesPage.verifyEmployeeExists(employeeData.name);
    await employeesPage.verifyEmployeeInDepartment(employeeData.name, employeeData.department);
    await employeesPage.verifyEmployeeSalary(employeeData.name, employeeData.salary);
  });

  test('should validate required fields', async () => {
    await employeesPage.click(employeesPage.addEmployeeBtn);

    const formPage = new EmployeeFormPage(employeesPage.page);
    await formPage.submitForm();

    await formPage.verifyFormValidation('name', 'Name is required');
    await formPage.verifyFormValidation('email', 'Email is required');
    await formPage.verifyFormValidation('department', 'Department is required');
  });

  test('should handle OCR resume parsing', async () => {
    const employeeData = createTestEmployee({
      resumePath: './test-data/resume.pdf'
    });

    await employeesPage.createEmployee(employeeData);

    const formPage = new EmployeeFormPage(employeesPage.page);
    await formPage.verifyOcrResults({
      position: 'Senior Software Engineer',
      email: 'john.smith@company.com'
    });
  });

  test('should create employee with benefits', async () => {
    const employeeData = createTestEmployee({
      healthInsurance: true,
      retirement401k: true,
      paidTimeOff: 15
    });

    await employeesPage.createEmployee(employeeData);

    // Verify benefits are applied (would need additional API checks)
    // This is a simplified example
  });
});
```

### Leave Management Test
```typescript
// tests/e2e/employees/leave-management.spec.ts
import { test } from '@playwright/test';
import { EmployeesPage } from '../../page-objects/pages/EmployeesPage';
import { createTestLeaveRequest } from '../../utils/test-data';

test.describe('Leave Management', () => {
  test('should complete leave request workflow', async ({ browser }) => {
    // Create employee session
    const employeeContext = await browser.newContext();
    const employeePage = await employeeContext.newPage();
    const employeeEmployees = new EmployeesPage(employeePage);

    // Create manager session
    const managerContext = await browser.newContext();
    const managerPage = await managerContext.newPage();
    const managerEmployees = new EmployeesPage(managerPage);

    // Employee requests leave
    await employeeEmployees.navigateToEmployees();
    const leaveData = createTestLeaveRequest({
      type: 'Vacation',
      startDate: '2024-02-01',
      endDate: '2024-02-05',
      reason: 'Family vacation'
    });

    await employeeEmployees.requestLeave(leaveData);

    // Manager approves leave
    await managerEmployees.navigateToEmployees();
    await managerEmployees.approveLeave('Employee Name', 'Vacation');

    // Verify approval in employee view
    await employeeEmployees.expectToast('Leave request approved');

    // Cleanup
    await employeeContext.close();
    await managerContext.close();
  });

  test('should handle leave request validation', async ({ page }) => {
    const employeesPage = new EmployeesPage(page);
    await employeesPage.navigateToEmployees();

    // Try to request leave with invalid dates
    await employeesPage.click(employeesPage.requestLeaveBtn);

    const leaveFormPage = new LeaveRequestFormPage(page);
    await leaveFormPage.fillLeaveRequest({
      type: 'Vacation',
      startDate: '2024-02-05', // End before start
      endDate: '2024-02-01',
      reason: 'Invalid dates'
    });
    await leaveFormPage.submitForm();

    await leaveFormPage.verifyFormValidation('dates', 'End date must be after start date');
  });
});
```

### Payroll Processing Test
```typescript
// tests/e2e/employees/payroll-processing.spec.ts
import { test } from '@playwright/test';
import { EmployeesPage } from '../../page-objects/pages/EmployeesPage';
import { createTestEmployees } from '../../utils/test-data';

test.describe('Payroll Processing', () => {
  test('should process payroll successfully', async ({ page }) => {
    // Setup test employees
    await createTestEmployees(5);

    const employeesPage = new EmployeesPage(page);
    await employeesPage.navigateToEmployees();

    // Process payroll
    await employeesPage.processPayroll();

    // Verify payroll results
    await employeesPage.viewPayrollDetails();

    const payrollPage = new PayrollPage(page);
    const payrollCount = await payrollPage.getPayrollRecordCount();
    expect(payrollCount).toBe(5); // One record per employee

    // Verify calculations (simplified)
    const totalGross = await payrollPage.getTotalGrossPay();
    expect(totalGross).toBeGreaterThan(0);
  });

  test('should require confirmation for payroll processing', async ({ page }) => {
    const employeesPage = new EmployeesPage(page);
    await employeesPage.navigateToEmployees();

    // Try to process without confirmation
    await employeesPage.click('[data-testid="process-payroll-btn"]');

    // Should show confirmation dialog
    await employeesPage.expectVisible('[data-testid="payroll-confirmation"]');

    // Cancel should not process
    await employeesPage.click('[data-testid="cancel-payroll"]');
    await employeesPage.expectHidden('[data-testid="payroll-processing"]');
  });
});
```

## Test Data Management

### Test Data Factories
```typescript
// utils/test-data.ts
export interface EmployeeData {
  id?: string;
  name: string;
  email: string;
  position: string;
  department: string;
  salary: number;
  hireDate: string;
  avatarPath?: string;
  resumePath?: string;
  healthInsurance?: boolean;
  retirement401k?: boolean;
  paidTimeOff?: number;
  emergencyContact?: {
    name: string;
    phone: string;
    email?: string;
  };
}

export interface LeaveData {
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export function createTestEmployee(overrides: Partial<EmployeeData> = {}): EmployeeData {
  const baseEmail = `test.employee.${Date.now()}@company.com`;

  return {
    name: 'Test Employee',
    email: baseEmail,
    position: 'Software Engineer',
    department: 'Engineering',
    salary: 75000,
    hireDate: new Date().toISOString().split('T')[0],
    healthInsurance: false,
    retirement401k: false,
    paidTimeOff: 10,
    emergencyContact: {
      name: 'Emergency Contact',
      phone: '+1-555-0123',
      email: 'emergency@contact.com'
    },
    ...overrides
  };
}

export async function createTestEmployees(count: number): Promise<EmployeeData[]> {
  const employees = [];
  for (let i = 0; i < count; i++) {
    const employee = createTestEmployee({
      name: `Test Employee ${i + 1}`,
      email: `test.employee.${i + 1}.${Date.now()}@company.com`
    });
    employees.push(await apiCreateEmployee(employee));
  }
  return employees;
}

export function createTestLeaveRequest(overrides: Partial<LeaveData> = {}): LeaveData {
  return {
    type: 'Vacation',
    startDate: '2024-02-01',
    endDate: '2024-02-05',
    reason: 'Test leave request',
    ...overrides
  };
}

export async function cleanupTestEmployees(employees: EmployeeData[]): Promise<void> {
  for (const employee of employees) {
    await apiDeleteEmployee(employee.id);
  }
}
```

### Authentication Helpers
```typescript
// utils/auth-helpers.ts
export async function loginAsRole(
  page: Page,
  role: 'employee' | 'manager' | 'hr-manager' | 'admin' = 'employee'
): Promise<void> {
  const credentials = getTestCredentials(role);

  await page.goto('/login');
  await page.fill('[data-testid="email"]', credentials.email);
  await page.fill('[data-testid="password"]', credentials.password);
  await page.click('[data-testid="login-btn"]');

  await page.waitForURL('/app/dashboard');
}

export async function createAuthenticatedPage(
  browser: Browser,
  role: 'employee' | 'manager' | 'hr-manager' | 'admin' = 'employee'
): Promise<Page> {
  const context = await browser.newContext({
    storageState: `./auth-storage/${role}.json`
  });
  const page = await context.newPage();
  return page;
}
```

## Playwright Configuration

### playwright.config.ts
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',

  globalSetup: require.resolve('./tests/e2e/global-setup.ts'),

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/employee.json',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        trace: 'retain-on-failure',
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/employee.json',
      },
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/employee.json',
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['iPhone 12'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/employee.json',
      },
    },
    {
      name: 'manager',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/manager.json',
      },
    },
    {
      name: 'hr-manager',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/hr-manager.json',
      },
    },
    {
      name: 'admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/admin.json',
      },
    }
  ],

  use: {
    actionTimeout: 10000,
    navigationTimeout: 30000,
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
  },

  reporter: [
    ['html'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/results.xml' }]
  ],
});
```

## Test Execution & CI/CD Integration

### Package.json Scripts
```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e:employees": "playwright test tests/e2e/employees/",
    "test:e2e:ui": "playwright test --headed",
    "test:e2e:debug": "playwright test --debug",
    "test:e2e:report": "playwright show-report",
    "test:accessibility": "playwright test --grep accessibility"
  }
}
```

### CI/CD Pipeline Integration
```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - run: npm run test:e2e
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-results
          path: test-results/
```

### Performance & Visual Regression
```typescript
// Performance test
test('should load employee directory within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/app/employees');
  await page.waitForLoadState('networkidle');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});

// Visual regression test
test('should match employee directory visual baseline', async ({ page }) => {
  const employeesPage = new EmployeesPage(page);
  await employeesPage.navigateToEmployees();

  await expect(page).toHaveScreenshot('employee-directory.png', {
    fullPage: true,
    threshold: 0.1
  });
});

// Accessibility test
test('should meet WCAG 2.1 AA accessibility standards', async ({ page }) => {
  const employeesPage = new EmployeesPage(page);
  await employeesPage.navigateToEmployees();

  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  expect(accessibilityScanResults.violations.filter(
    v => v.impact === 'critical' || v.impact === 'serious'
  )).toHaveLength(0);
});
```

## Test Coverage & Quality Metrics

### Coverage Goals
- **Page Objects**: 100% method coverage
- **Critical Workflows**: All happy path and error scenarios for employee lifecycle
- **Cross-browser**: Chrome, Firefox, Safari, Mobile Safari compatibility
- **Mobile**: iOS Safari and responsive design for HR on-the-go
- **Accessibility**: WCAG 2.1 AA compliance for all HR interactions

### Quality Gates
- **Employee Creation**: 100% success rate for valid data
- **Leave Workflows**: 100% approval/rejection functionality
- **Payroll Processing**: 100% calculation accuracy
- **Security**: Zero unauthorized data access
- **Performance**: All operations under 3-second response time

### Maintenance Strategy
- **Page Object Updates**: Automated when HR UI changes detected
- **Test Data Refresh**: Regular cleanup of test employee data
- **Screenshot Updates**: Automated baseline updates for visual tests
- **Flaky Test Management**: Retry logic and investigation process for complex HR workflows

This comprehensive Playwright framework ensures the Employees page maintains high quality through automated testing of all critical HR functionality, complex business workflows, and multi-user scenarios essential for enterprise HR management.
