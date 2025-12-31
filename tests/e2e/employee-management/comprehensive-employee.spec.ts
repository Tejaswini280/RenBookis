import { test, expect, Page } from '@playwright/test';
import { TestHelpers } from '../../e2e/utils/test-helpers';

// Test data constants
const TEST_USERS = {
  SUPER_ADMIN: {
    email: 'superadmin@test.com',
    password: 'Test@123456',
    role: 'SuperAdmin'
  },
  ADMIN: {
    email: 'admin@test.com',
    password: 'Test@123456',
    role: 'Admin'
  },
  MANAGER: {
    email: 'manager@test.com',
    password: 'Test@123456',
    role: 'Manager'
  },
  EMPLOYEE: {
    email: 'employee@test.com',
    password: 'Test@123456',
    role: 'Employee'
  },
  HR_MANAGER: {
    email: 'hr@test.com',
    password: 'Test@123456',
    role: 'HR'
  }
};

const EMPLOYEE_DATA = {
  basic: {
    name: 'John Smith',
    email: 'john.smith@company.com',
    position: 'Software Engineer',
    department: 'Engineering',
    salary: 85000,
    hireDate: '2024-01-15',
    phone: '+1-555-0123',
    address: '123 Main St, Anytown, ST 12345',
    dateOfBirth: '1990-05-15',
    nationality: 'American',
    maritalStatus: 'Single',
    emergencyContactName: 'Jane Smith',
    emergencyContactPhone: '+1-555-0124'
  },
  senior: {
    name: 'Sarah Johnson',
    email: 'sarah.johnson@company.com',
    position: 'Senior Manager',
    department: 'Engineering',
    salary: 125000,
    hireDate: '2022-03-01',
    phone: '+1-555-0125',
    address: '456 Oak Ave, Somewhere, ST 67890',
    dateOfBirth: '1985-08-20',
    nationality: 'American',
    maritalStatus: 'Married',
    emergencyContactName: 'Mike Johnson',
    emergencyContactPhone: '+1-555-0126'
  },
  contractor: {
    name: 'Alex Chen',
    email: 'alex.chen@contractor.com',
    position: 'Consultant',
    department: 'Consulting',
    salary: 120000,
    hireDate: '2024-02-01',
    phone: '+1-555-0127',
    address: '789 Pine St, Elsewhere, ST 54321',
    dateOfBirth: '1988-12-10',
    nationality: 'Canadian',
    maritalStatus: 'Single',
    contractEndDate: '2024-12-31',
    emergencyContactName: 'Lisa Chen',
    emergencyContactPhone: '+1-555-0128'
  }
};

const EDUCATION_DATA = [
  {
    institution: 'University of Technology',
    degree: 'Bachelor of Science',
    field: 'Computer Science',
    startDate: '2016-09-01',
    endDate: '2020-05-15',
    gpa: '3.8'
  },
  {
    institution: 'Tech Institute',
    degree: 'Master of Science',
    field: 'Software Engineering',
    startDate: '2020-09-01',
    endDate: '2022-05-15',
    gpa: '3.9'
  }
];

const EXPERIENCE_DATA = [
  {
    company: 'Previous Tech Corp',
    position: 'Software Developer',
    startDate: '2020-06-01',
    endDate: '2022-12-31',
    description: 'Developed web applications using React and Node.js',
    skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL'],
    achievements: ['Led team of 3 developers', 'Improved performance by 40%', 'Implemented CI/CD pipeline']
  },
  {
    company: 'StartupXYZ',
    position: 'Senior Developer',
    startDate: '2023-01-01',
    endDate: '2023-12-31',
    description: 'Built scalable microservices architecture',
    skills: ['Docker', 'Kubernetes', 'AWS', 'Microservices'],
    achievements: ['Designed microservices architecture', 'Reduced deployment time by 60%']
  }
];

test.describe('Comprehensive Employee Management - TC-EMP-001 to TC-EMP-XXX', () => {
  let helpers: TestHelpers;

  test.beforeEach(async ({ page }) => {
    helpers = new TestHelpers(page);
    await helpers.setupTestEnvironment();
  });

  // TC-EMP-001: Page Access & Authentication
  test.describe('TC-EMP-001: Employee Page Access Control', () => {
    test('should redirect unauthenticated users to login', async ({ page }) => {
      await page.goto('/app/employees');
      await expect(page).toHaveURL(/\/login/);
    });

    test('should allow Employee to access basic self-service features', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      // Should see own profile and basic info
      await expect(page.locator('[data-testid="my-profile"]')).toBeVisible();
      await expect(page.locator('[data-testid="personal-info"]')).toBeVisible();

      // Should not see other employees or admin features
      await expect(page.locator('[data-testid="all-employees"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="add-employee-btn"]')).not.toBeVisible();
    });

    test('should allow Manager to access team management features', async ({ page }) => {
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      // Should see team members
      await expect(page.locator('[data-testid="team-members"]')).toBeVisible();
      await expect(page.locator('[data-testid="performance-reviews"]')).toBeVisible();

      // Should not see full HR admin features
      await expect(page.locator('[data-testid="payroll-admin"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="company-settings"]')).not.toBeVisible();
    });

    test('should allow HR Manager full employee lifecycle management', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      // Should see all HR features
      await expect(page.locator('[data-testid="add-employee-btn"]')).toBeVisible();
      await expect(page.locator('[data-testid="employee-directory"]')).toBeVisible();
      await expect(page.locator('[data-testid="payroll-management"]')).toBeVisible();
      await expect(page.locator('[data-testid="benefits-admin"]')).toBeVisible();
      await expect(page.locator('[data-testid="reports-hr"]')).toBeVisible();
    });

    test('should allow Admin access to system administration', async ({ page }) => {
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/employees');

      // Should see all features including system admin
      await expect(page.locator('[data-testid="add-employee-btn"]')).toBeVisible();
      await expect(page.locator('[data-testid="system-settings"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-logs"]')).toBeVisible();
      await expect(page.locator('[data-testid="user-management"]')).toBeVisible();
    });

    test('should enforce company data isolation', async ({ page, browser }) => {
      // Create employee in company A
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);
      await page.click('[data-testid="save-employee-btn"]');

      // Switch to company B context
      const newContext = await browser.newContext();
      const newPage = await newContext.newPage();
      const newHelpers = new TestHelpers(newPage);
      await newHelpers.setupTestEnvironment();

      await newHelpers.login('companyB-admin@test.com', 'Test@123456');
      await newPage.goto('/app/employees');

      // Should not see company A employee
      await expect(newPage.locator(`text=${EMPLOYEE_DATA.basic.name}`)).not.toBeVisible();

      await newContext.close();
    });

    test('should handle session timeout gracefully', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      // Simulate session timeout
      await page.evaluate(() => {
        localStorage.removeItem('auth_token');
        sessionStorage.clear();
      });

      // Try to access protected feature
      await page.click('[data-testid="edit-profile-btn"]');

      // Should redirect to login
      await expect(page).toHaveURL(/\/login/);
    });
  });

  // TC-EMP-002: Employee Creation - Basic Flow
  test.describe('TC-EMP-002: Employee Creation (Happy Path)', () => {
    test('should create employee with minimum required fields', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Fill minimum required fields
      await page.fill('[data-testid="employee-name"]', EMPLOYEE_DATA.basic.name);
      await page.fill('[data-testid="employee-email"]', EMPLOYEE_DATA.basic.email);
      await page.selectOption('[data-testid="employee-position"]', EMPLOYEE_DATA.basic.position);
      await page.selectOption('[data-testid="employee-department"]', EMPLOYEE_DATA.basic.department);
      await page.fill('[data-testid="employee-salary"]', EMPLOYEE_DATA.basic.salary.toString());
      await page.fill('[data-testid="employee-hire-date"]', EMPLOYEE_DATA.basic.hireDate);

      await page.click('[data-testid="save-employee-btn"]');

      // Verify success
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      await expect(page.locator(`text=${EMPLOYEE_DATA.basic.name}`)).toBeVisible();
      await expect(page.locator('[data-testid="employee-status"]')).toContainText('Active');
    });

    test('should create employee with complete profile information', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Fill all basic information
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);

      // Add contact information
      await page.fill('[data-testid="employee-phone"]', EMPLOYEE_DATA.basic.phone);
      await page.fill('[data-testid="employee-address"]', EMPLOYEE_DATA.basic.address);

      // Add personal information
      await page.fill('[data-testid="employee-dob"]', EMPLOYEE_DATA.basic.dateOfBirth);
      await page.selectOption('[data-testid="employee-nationality"]', EMPLOYEE_DATA.basic.nationality);
      await page.selectOption('[data-testid="employee-marital-status"]', EMPLOYEE_DATA.basic.maritalStatus);

      // Add emergency contact
      await page.fill('[data-testid="emergency-contact-name"]', EMPLOYEE_DATA.basic.emergencyContactName);
      await page.fill('[data-testid="emergency-contact-phone"]', EMPLOYEE_DATA.basic.emergencyContactPhone);

      await page.click('[data-testid="save-employee-btn"]');

      // Verify all information is saved
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      await expect(page.locator(`text=${EMPLOYEE_DATA.basic.name}`)).toBeVisible();
      await expect(page.locator(`text=${EMPLOYEE_DATA.basic.phone}`)).toBeVisible();
    });

    test('should create employee with education and experience', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);

      // Add education
      await page.click('[data-testid="add-education-btn"]');
      for (const education of EDUCATION_DATA) {
        await page.fill('[data-testid="education-institution"]', education.institution);
        await page.selectOption('[data-testid="education-degree"]', education.degree);
        await page.fill('[data-testid="education-field"]', education.field);
        await page.fill('[data-testid="education-start-date"]', education.startDate);
        await page.fill('[data-testid="education-end-date"]', education.endDate);
        await page.fill('[data-testid="education-gpa"]', education.gpa);
        await page.click('[data-testid="save-education-btn"]');
      }

      // Add work experience
      await page.click('[data-testid="add-experience-btn"]');
      for (const experience of EXPERIENCE_DATA) {
        await page.fill('[data-testid="experience-company"]', experience.company);
        await page.fill('[data-testid="experience-position"]', experience.position);
        await page.fill('[data-testid="experience-start-date"]', experience.startDate);
        await page.fill('[data-testid="experience-end-date"]', experience.endDate);
        await page.fill('[data-testid="experience-description"]', experience.description);

        // Add skills
        for (const skill of experience.skills) {
          await page.fill('[data-testid="skill-input"]', skill);
          await page.click('[data-testid="add-skill-btn"]');
        }

        // Add achievements
        for (const achievement of experience.achievements) {
          await page.fill('[data-testid="achievement-input"]', achievement);
          await page.click('[data-testid="add-achievement-btn"]');
        }

        await page.click('[data-testid="save-experience-btn"]');
      }

      await page.click('[data-testid="save-employee-btn"]');

      // Verify education and experience are saved
      await expect(page.locator('[data-testid="education-section"]')).toContainText('University of Technology');
      await expect(page.locator('[data-testid="experience-section"]')).toContainText('Previous Tech Corp');
    });

    test('should upload and process profile picture', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);

      // Upload profile picture
      const fileInput = page.locator('[data-testid="profile-picture-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/profile-picture.jpg');

      await page.click('[data-testid="save-employee-btn"]');

      // Verify profile picture is processed and displayed
      await expect(page.locator('[data-testid="profile-picture"]')).toBeVisible();
      await expect(page.locator('[data-testid="profile-picture"]')).toHaveAttribute('src', /profile-picture/);
    });

    test('should send welcome email to new employee', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);
      await page.click('[data-testid="save-employee-btn"]');

      // Check for email notification (in test environment, this might be mocked)
      await expect(page.locator('[data-testid="email-sent-notification"]')).toBeVisible();

      // In real implementation, you would check email service
      // For now, verify the UI indicates email was sent
      await expect(page.locator('[data-testid="welcome-email-status"]')).toContainText('sent');
    });

    test('should update employee statistics and reports', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      const initialCount = await page.locator('[data-testid="total-employees-count"]').textContent();

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);
      await page.click('[data-testid="save-employee-btn"]');

      // Verify employee count updated
      const updatedCount = await page.locator('[data-testid="total-employees-count"]').textContent();
      expect(parseInt(updatedCount || '0')).toBe(parseInt(initialCount || '0') + 1);

      // Verify department statistics updated
      await expect(page.locator('[data-testid="engineering-count"]')).toContainText('1');
    });
  });

  // TC-EMP-003: Employee Form Validation
  test.describe('TC-EMP-003: Employee Creation Form Validation', () => {
    test('should validate required fields', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await page.click('[data-testid="save-employee-btn"]');

      // Check validation errors for required fields
      await expect(page.locator('[data-testid="error-name"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-email"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-position"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-department"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-salary"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-hire-date"]')).toBeVisible();
    });

    test('should validate email format and uniqueness', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Test invalid email format
      await page.fill('[data-testid="employee-email"]', 'invalid-email');
      await page.click('[data-testid="save-employee-btn"]');
      await expect(page.locator('[data-testid="error-email"]')).toContainText('valid email');

      // Test duplicate email
      await page.fill('[data-testid="employee-email"]', TEST_USERS.EMPLOYEE.email); // Existing email
      await page.click('[data-testid="save-employee-btn"]');
      await expect(page.locator('[data-testid="error-email"]')).toContainText('already exists');
    });

    test('should validate age requirement (18+ years)', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Fill required fields first
      await page.fill('[data-testid="employee-name"]', 'Minor Employee');
      await page.fill('[data-testid="employee-email"]', 'minor@test.com');
      await page.selectOption('[data-testid="employee-position"]', 'Intern');
      await page.selectOption('[data-testid="employee-department"]', 'Engineering');
      await page.fill('[data-testid="employee-salary"]', '30000');
      await page.fill('[data-testid="employee-hire-date"]', '2024-01-15');

      // Set date of birth to make employee under 18
      const under18Date = new Date();
      under18Date.setFullYear(under18Date.getFullYear() - 16); // 16 years old
      const dobString = under18Date.toISOString().split('T')[0];

      await page.fill('[data-testid="employee-dob"]', dobString);
      await page.click('[data-testid="save-employee-btn"]');

      await expect(page.locator('[data-testid="error-dob"]')).toContainText('at least 18');
    });

    test('should validate salary ranges and formats', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Test negative salary
      await page.fill('[data-testid="employee-salary"]', '-50000');
      await page.click('[data-testid="save-employee-btn"]');
      await expect(page.locator('[data-testid="error-salary"]')).toContainText('positive');

      // Test excessively high salary
      await page.fill('[data-testid="employee-salary"]', '10000000');
      await page.click('[data-testid="save-employee-btn"]');
      await expect(page.locator('[data-testid="error-salary"]')).toContainText('exceeds maximum');

      // Test non-numeric salary
      await page.fill('[data-testid="employee-salary"]', 'not-a-number');
      await page.click('[data-testid="save-employee-btn"]');
      await expect(page.locator('[data-testid="error-salary"]')).toContainText('numeric');
    });

    test('should validate hire date constraints', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Test future hire date
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);
      const futureDateString = futureDate.toISOString().split('T')[0];

      await page.fill('[data-testid="employee-hire-date"]', futureDateString);
      await page.click('[data-testid="save-employee-btn"]');
      await expect(page.locator('[data-testid="error-hire-date"]')).toContainText('future');
    });

    test('should validate file upload constraints', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      // Try to upload invalid file type
      const fileInput = page.locator('[data-testid="profile-picture-upload"]');
      await fileInput.setInputFiles('./tests/fixtures/invalid-file.exe');
      await expect(page.locator('[data-testid="error-profile-picture"]')).toContainText('file type');

      // Try to upload oversized file
      await fileInput.setInputFiles('./tests/fixtures/huge-file.jpg');
      await expect(page.locator('[data-testid="error-profile-picture"]')).toContainText('file size');
    });

    test('should validate phone number formats', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');

      await page.fill('[data-testid="employee-phone"]', 'invalid-phone');
      await page.click('[data-testid="save-employee-btn"]');
      await expect(page.locator('[data-testid="error-phone"]')).toContainText('valid phone');
    });

    test('should handle network errors during submission', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);

      // Disconnect network before submission
      await page.context().setOffline(true);
      await page.click('[data-testid="save-employee-btn"]');

      // Should show network error
      await expect(page.locator('[data-testid="network-error"]')).toBeVisible();

      // Restore connection and retry
      await page.context().setOffline(false);
      await page.click('[data-testid="retry-btn"]');

      // Should succeed
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should validate education date ranges', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);

      await page.click('[data-testid="add-education-btn"]');

      // Set end date before start date
      await page.fill('[data-testid="education-start-date"]', '2020-09-01');
      await page.fill('[data-testid="education-end-date"]', '2019-05-15');
      await page.click('[data-testid="save-education-btn"]');

      await expect(page.locator('[data-testid="error-education-dates"]')).toContainText('end date after start');
    });

    test('should validate experience date ranges', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);

      await page.click('[data-testid="add-experience-btn"]');

      // Set end date before start date
      await page.fill('[data-testid="experience-start-date"]', '2022-01-01');
      await page.fill('[data-testid="experience-end-date"]', '2021-12-31');
      await page.click('[data-testid="save-experience-btn"]');

      await expect(page.locator('[data-testid="error-experience-dates"]')).toContainText('end date after start');
    });
  });

  // TC-EMP-004: Employee Directory and Search
  test.describe('TC-EMP-004: Employee Directory & Search Functionality', () => {
    test.beforeEach(async ({ page }) => {
      // Create test employees
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/employees');

      const employees = [
        EMPLOYEE_DATA.basic,
        EMPLOYEE_DATA.senior,
        { ...EMPLOYEE_DATA.basic, name: 'Bob Wilson', department: 'Sales', position: 'Sales Manager' },
        { ...EMPLOYEE_DATA.basic, name: 'Carol Brown', department: 'Marketing', position: 'Marketing Specialist' },
        { ...EMPLOYEE_DATA.basic, name: 'David Lee', department: 'Engineering', position: 'DevOps Engineer' }
      ];

      for (const employee of employees) {
        await page.click('[data-testid="add-employee-btn"]');
        await helpers.fillEmployeeForm(employee);
        await page.click('[data-testid="save-employee-btn"]');
        await page.waitForSelector('[data-testid="success-message"]');
      }
    });

    test('should display employee directory with pagination', async ({ page }) => {
      await page.reload(); // Refresh to see all employees

      // Should show paginated results
      await expect(page.locator('[data-testid="employee-card"]')).toHaveCount(10); // Default page size
      await expect(page.locator('[data-testid="pagination-controls"]')).toBeVisible();
    });

    test('should filter employees by department', async ({ page }) => {
      await page.selectOption('[data-testid="department-filter"]', 'Engineering');
      await page.click('[data-testid="apply-filters-btn"]');

      const employees = page.locator('[data-testid="employee-card"]');
      await expect(employees).toHaveCountGreaterThan(0);

      // Verify all shown employees are in Engineering
      const employeeCount = await employees.count();
      for (let i = 0; i < employeeCount; i++) {
        await expect(employees.nth(i)).toContainText('Engineering');
      }
    });

    test('should filter employees by position', async ({ page }) => {
      await page.selectOption('[data-testid="position-filter"]', 'Manager');
      await page.click('[data-testid="apply-filters-btn"]');

      const employees = page.locator('[data-testid="employee-card"]');
      await expect(employees).toHaveCountGreaterThan(0);

      // Should show managers
      await expect(page.locator('[data-testid="employee-list"]')).toContainText('Manager');
    });

    test('should filter employees by status', async ({ page }) => {
      await page.selectOption('[data-testid="status-filter"]', 'Active');
      await page.click('[data-testid="apply-filters-btn"]');

      const employees = page.locator('[data-testid="employee-card"]');
      const employeeCount = await employees.count();

      for (let i = 0; i < employeeCount; i++) {
        await expect(employees.nth(i)).toContainText('Active');
      }
    });

    test('should search employees by name', async ({ page }) => {
      await page.fill('[data-testid="search-input"]', 'John');
      await page.click('[data-testid="search-btn"]');

      await expect(page.locator('[data-testid="employee-list"]')).toContainText('John Smith');
      await expect(page.locator('[data-testid="employee-list"]')).toContainText('Sarah Johnson');
      await expect(page.locator('[data-testid="employee-list"]')).not.toContainText('Bob Wilson');
    });

    test('should search employees by email', async ({ page }) => {
      await page.fill('[data-testid="search-input"]', 'sarah');
      await page.click('[data-testid="search-btn"]');

      await expect(page.locator('[data-testid="employee-list"]')).toContainText('Sarah Johnson');
      await expect(page.locator('[data-testid="employee-list"]')).toHaveCount(1);
    });

    test('should combine multiple filters', async ({ page }) => {
      await page.selectOption('[data-testid="department-filter"]', 'Engineering');
      await page.selectOption('[data-testid="status-filter"]', 'Active');
      await page.fill('[data-testid="search-input"]', 'John');
      await page.click('[data-testid="apply-filters-btn"]');

      // Should show only John Smith (Engineering + Active + name contains John)
      await expect(page.locator('[data-testid="employee-card"]')).toHaveCount(1);
      await expect(page.locator('[data-testid="employee-list"]')).toContainText('John Smith');
    });

    test('should sort employees by different criteria', async ({ page }) => {
      // Sort by name
      await page.selectOption('[data-testid="sort-by"]', 'name');
      await page.click('[data-testid="sort-asc"]');

      const firstEmployee = page.locator('[data-testid="employee-card"]').first();
      await expect(firstEmployee).toContainText('Bob Wilson'); // Alphabetical order

      // Sort by hire date
      await page.selectOption('[data-testid="sort-by"]', 'hireDate');
      await page.click('[data-testid="sort-desc"]');

      const firstByHireDate = page.locator('[data-testid="employee-card"]').first();
      // Should show most recently hired first
    });

    test('should export employee directory', async ({ page }) => {
      const downloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="export-employees-btn"]');
      const download = await downloadPromise;

      expect(download.suggestedFilename()).toContain('employees');
      expect(download.suggestedFilename()).toMatch(/\.(csv|xlsx)$/);
    });

    test('should handle large employee directories efficiently', async ({ page }) => {
      // Create 200 employees for performance testing
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);

      for (let i = 0; i < 200; i++) {
        const employee = {
          ...EMPLOYEE_DATA.basic,
          name: `Bulk Employee ${i}`,
          email: `bulk${i}@test.com`
        };

        await helpers.createTestEmployee(employee);
      }

      await page.reload();

      const startTime = Date.now();
      await page.selectOption('[data-testid="department-filter"]', 'Engineering');
      await page.click('[data-testid="apply-filters-btn"]');

      // Wait for results
      await page.waitForSelector('[data-testid="employee-card]');
      const filterTime = Date.now() - startTime;

      // Should complete within 3 seconds
      expect(filterTime).toBeLessThan(3000);
    });
  });

  // TC-EMP-005: Employee Profile Management
  test.describe('TC-EMP-005: Employee Profile Management', () => {
    let testEmployeeId: string;

    test.beforeEach(async ({ page }) => {
      // Create a test employee
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="add-employee-btn"]');
      await helpers.fillEmployeeForm(EMPLOYEE_DATA.basic);
      await page.click('[data-testid="save-employee-btn"]');

      // Get the created employee ID
      await page.waitForSelector('[data-testid="employee-card"]');
      testEmployeeId = await page.locator('[data-testid="employee-card"]').first().getAttribute('data-employee-id') || '';
    });

    test('should allow employees to update their own basic information', async ({ page }) => {
      // Switch to employee view
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="edit-profile-btn"]');

      // Update personal information
      await page.fill('[data-testid="employee-phone"]', '+1-555-0999');
      await page.fill('[data-testid="employee-address"]', 'Updated Address, New City, ST 99999');
      await page.selectOption('[data-testid="employee-marital-status"]', 'Married');

      await page.click('[data-testid="save-profile-btn"]');

      // Verify updates
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="employee-phone-display"]')).toContainText('+1-555-0999');
    });

    test('should allow employees to update emergency contacts', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="edit-emergency-contact-btn"]');

      await page.fill('[data-testid="emergency-contact-name"]', 'Updated Contact');
      await page.fill('[data-testid="emergency-contact-phone"]', '+1-555-0888');
      await page.fill('[data-testid="emergency-relationship"]', 'Spouse');

      await page.click('[data-testid="save-emergency-contact-btn"]');

      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });

    test('should allow employees to add and update education', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="edit-education-btn"]');
      await page.click('[data-testid="add-education-btn"]');

      await page.fill('[data-testid="education-institution"]', 'Self-Study University');
      await page.selectOption('[data-testid="education-degree"]', 'Certification');
      await page.fill('[data-testid="education-field"]', 'Cloud Architecture');
      await page.fill('[data-testid="education-start-date"]', '2023-01-01');
      await page.fill('[data-testid="education-end-date"]', '2023-12-31');

      await page.click('[data-testid="save-education-btn"]');

      await expect(page.locator('[data-testid="education-section"]')).toContainText('Self-Study University');
    });

    test('should allow employees to add work experience', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="edit-experience-btn"]');
      await page.click('[data-testid="add-experience-btn"]');

      await page.fill('[data-testid="experience-company"]', 'Freelance Projects');
      await page.fill('[data-testid="experience-position"]', 'Independent Consultant');
      await page.fill('[data-testid="experience-start-date"]', '2023-06-01');
      await page.fill('[data-testid="experience-end-date"]', '2023-12-31');
      await page.fill('[data-testid="experience-description"]', 'Consulting on various web development projects');

      await page.click('[data-testid="save-experience-btn"]');

      await expect(page.locator('[data-testid="experience-section"]')).toContainText('Freelance Projects');
    });

    test('should prevent employees from updating restricted fields', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      // Should not see salary field
      await expect(page.locator('[data-testid="employee-salary"]')).not.toBeVisible();

      // Should not see hire date field
      await expect(page.locator('[data-testid="employee-hire-date"]')).not.toBeVisible();

      // Should not see position/department change options
      await expect(page.locator('[data-testid="employee-position"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="employee-department"]')).not.toBeVisible();
    });

    test('should track profile update history', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="edit-profile-btn"]');
      await page.fill('[data-testid="employee-phone"]', '+1-555-0777');
      await page.click('[data-testid="save-profile-btn"]');

      // Check update history
      await page.click('[data-testid="profile-history-btn"]');

      await expect(page.locator('[data-testid="update-history"]')).toContainText('Phone number updated');
      await expect(page.locator('[data-testid="update-timestamp"]')).toBeVisible();
    });

    test('should validate profile update data', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="edit-profile-btn"]');

      // Try invalid phone number
      await page.fill('[data-testid="employee-phone"]', 'invalid-phone');
      await page.click('[data-testid="save-profile-btn"]');

      await expect(page.locator('[data-testid="error-phone"]')).toBeVisible();
    });
  });

  // TC-EMP-006: Leave Request Management
  test.describe('TC-EMP-006: Leave Request Management', () => {
    test('should allow employees to submit leave requests', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="request-leave-btn"]');

      await page.selectOption('[data-testid="leave-type"]', 'Vacation');
      await page.fill('[data-testid="leave-start-date"]', '2024-02-01');
      await page.fill('[data-testid="leave-end-date"]', '2024-02-05');
      await page.fill('[data-testid="leave-reason"]', 'Family vacation');

      await page.click('[data-testid="submit-leave-request-btn"]');

      await expect(page.locator('[data-testid="success-message"]')).toContainText('Leave request submitted');
      await expect(page.locator('[data-testid="leave-status"]')).toContainText('Pending');
    });

    test('should validate leave request dates', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="request-leave-btn"]');

      // End date before start date
      await page.selectOption('[data-testid="leave-type"]', 'Sick');
      await page.fill('[data-testid="leave-start-date"]', '2024-02-05');
      await page.fill('[data-testid="leave-end-date"]', '2024-02-01');
      await page.fill('[data-testid="leave-reason"]', 'Test');

      await page.click('[data-testid="submit-leave-request-btn"]');

      await expect(page.locator('[data-testid="error-leave-dates"]')).toContainText('end date after start');
    });

    test('should allow managers to approve leave requests', async ({ page }) => {
      // Employee submits request
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="request-leave-btn"]');
      await page.selectOption('[data-testid="leave-type"]', 'Vacation');
      await page.fill('[data-testid="leave-start-date"]', '2024-03-01');
      await page.fill('[data-testid="leave-end-date"]', '2024-03-03');
      await page.fill('[data-testid="leave-reason"]', 'Personal time');
      await page.click('[data-testid="submit-leave-request-btn"]');

      // Manager approves
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="pending-leave-requests"]');
      await page.click('[data-testid="approve-leave-btn"]');
      await page.fill('[data-testid="approval-comments"]', 'Approved for vacation');
      await page.click('[data-testid="confirm-approval-btn"]');

      // Verify approval
      await expect(page.locator('[data-testid="leave-status"]')).toContainText('Approved');
    });

    test('should allow managers to reject leave requests', async ({ page }) => {
      // Employee submits request
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="request-leave-btn"]');
      await page.selectOption('[data-testid="leave-type"]', 'Personal');
      await page.fill('[data-testid="leave-start-date"]', '2024-04-01');
      await page.fill('[data-testid="leave-end-date"]', '2024-04-02');
      await page.fill('[data-testid="leave-reason"]', 'Personal matters');
      await page.click('[data-testid="submit-leave-request-btn"]');

      // Manager rejects
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="pending-leave-requests"]');
      await page.click('[data-testid="reject-leave-btn"]');
      await page.fill('[data-testid="rejection-reason"]', 'Cannot approve at this time');
      await page.click('[data-testid="confirm-rejection-btn"]');

      // Verify rejection
      await expect(page.locator('[data-testid="leave-status"]')).toContainText('Rejected');
    });

    test('should track leave balance and prevent over-allocation', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      // Check current leave balance
      await expect(page.locator('[data-testid="vacation-balance"]')).toBeVisible();

      // Try to request more leave than available
      await page.click('[data-testid="request-leave-btn"]');
      await page.selectOption('[data-testid="leave-type"]', 'Vacation');
      await page.fill('[data-testid="leave-start-date"]', '2024-05-01');
      await page.fill('[data-testid="leave-end-date"]', '2024-05-30'); // 30 days
      await page.fill('[data-testid="leave-reason"]', 'Excessive leave request');

      await page.click('[data-testid="submit-leave-request-btn"]');

      await expect(page.locator('[data-testid="error-leave-balance"]')).toContainText('insufficient balance');
    });

    test('should send notifications for leave status changes', async ({ page }) => {
      // Employee submits request
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="request-leave-btn"]');
      await page.selectOption('[data-testid="leave-type"]', 'Sick');
      await page.fill('[data-testid="leave-start-date"]', '2024-06-01');
      await page.fill('[data-testid="leave-end-date"]', '2024-06-01');
      await page.fill('[data-testid="leave-reason"]', 'Medical appointment');
      await page.click('[data-testid="submit-leave-request-btn"]');

      // Manager approves
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="pending-leave-requests"]');
      await page.click('[data-testid="approve-leave-btn"]');
      await page.click('[data-testid="confirm-approval-btn"]');

      // Check for notification
      await expect(page.locator('[data-testid="notification-toast"]')).toBeVisible();
    });

    test('should maintain comprehensive leave audit trail', async ({ page }) => {
      // Employee submits request
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="request-leave-btn"]');
      await page.selectOption('[data-testid="leave-type"]', 'Vacation');
      await page.fill('[data-testid="leave-start-date"]', '2024-07-01');
      await page.fill('[data-testid="leave-end-date"]', '2024-07-05');
      await page.fill('[data-testid="leave-reason"]', 'Summer vacation');
      await page.click('[data-testid="submit-leave-request-btn"]');

      // Manager approves
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="pending-leave-requests"]');
      await page.click('[data-testid="approve-leave-btn"]');
      await page.fill('[data-testid="approval-comments"]', 'Enjoy your vacation!');
      await page.click('[data-testid="confirm-approval-btn"]');

      // Check audit trail
      await page.click('[data-testid="leave-audit-trail-btn"]');

      await expect(page.locator('[data-testid="audit-entry"]')).toHaveCount(2); // Submitted + Approved
      await expect(page.locator('[data-testid="audit-entry"]:nth-child(1)')).toContainText('Submitted');
      await expect(page.locator('[data-testid="audit-entry"]:nth-child(2)')).toContainText('Approved');
    });
  });

  // TC-EMP-007: Benefits Administration
  test.describe('TC-EMP-007: Benefits Administration', () => {
    test('should allow employees to enroll in benefits', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="benefits-tab"]');
      await page.click('[data-testid="enroll-health-insurance-btn"]');

      // Select plan options
      await page.selectOption('[data-testid="health-plan"]', 'Premium Plan');
      await page.selectOption('[data-testid="coverage-level"]', 'Family');

      // Add dependents
      await page.click('[data-testid="add-dependent-btn"]');
      await page.fill('[data-testid="dependent-name"]', 'Spouse Name');
      await page.selectOption('[data-testid="dependent-relationship"]', 'Spouse');
      await page.fill('[data-testid="dependent-dob"]', '1985-03-15');

      await page.click('[data-testid="submit-enrollment-btn"]');

      await expect(page.locator('[data-testid="enrollment-success"]')).toBeVisible();
      await expect(page.locator('[data-testid="benefits-status"]')).toContainText('Enrolled');
    });

    test('should allow employees to manage 401k contributions', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="benefits-tab"]');
      await page.click('[data-testid="manage-401k-btn"]');

      await page.fill('[data-testid="contribution-percentage"]', '6');
      await page.selectOption('[data-testid="investment-plan"]', 'Balanced Fund');

      await page.click('[data-testid="update-401k-btn"]');

      await expect(page.locator('[data-testid="401k-update-success"]')).toBeVisible();
      await expect(page.locator('[data-testid="contribution-display"]')).toContainText('6%');
    });

    test('should display benefits summaries and costs', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="benefits-tab"]');

      // Check benefits summary
      await expect(page.locator('[data-testid="benefits-summary"]')).toBeVisible();
      await expect(page.locator('[data-testid="monthly-cost"]')).toBeVisible();
      await expect(page.locator('[data-testid="employer-contribution"]')).toBeVisible();
      await expect(page.locator('[data-testid="employee-contribution"]')).toBeVisible();
    });

    test('should handle open enrollment periods', async ({ page }) => {
      // Test during open enrollment
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="benefits-tab"]');

      // Should show enrollment options during open enrollment
      await expect(page.locator('[data-testid="open-enrollment-banner"]')).toBeVisible();
      await expect(page.locator('[data-testid="change-plan-btn"]')).toBeEnabled();
    });

    test('should restrict changes outside open enrollment', async ({ page }) => {
      // Test outside open enrollment period
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="benefits-tab"]');

      // Should show restrictions outside open enrollment
      await expect(page.locator('[data-testid="enrollment-closed-banner"]')).toBeVisible();
      await expect(page.locator('[data-testid="change-plan-btn"]')).toBeDisabled();
    });
  });

  // TC-EMP-008: Performance Management
  test.describe('TC-EMP-008: Performance Management', () => {
    test('should allow managers to create performance reviews', async ({ page }) => {
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="performance-tab"]');
      await page.click('[data-testid="create-review-btn"]');

      await page.selectOption('[data-testid="review-employee"]', 'John Smith');
      await page.selectOption('[data-testid="review-type"]', 'Annual Review');
      await page.fill('[data-testid="review-period-start"]', '2023-01-01');
      await page.fill('[data-testid="review-period-end"]', '2023-12-31');

      await page.click('[data-testid="save-review-btn"]');

      await expect(page.locator('[data-testid="review-created-success"]')).toBeVisible();
    });

    test('should allow managers to complete performance reviews', async ({ page }) => {
      // Create review first
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="performance-tab"]');
      await page.click('[data-testid="create-review-btn"]');

      await page.selectOption('[data-testid="review-employee"]', 'John Smith');
      await page.selectOption('[data-testid="review-type"]', 'Annual Review');
      await page.fill('[data-testid="review-period-start"]', '2023-01-01');
      await page.fill('[data-testid="review-period-end"]', '2023-12-31');
      await page.click('[data-testid="save-review-btn"]');

      // Complete the review
      await page.click('[data-testid="complete-review-btn"]');

      // Fill review criteria
      await page.selectOption('[data-testid="performance-rating"]', 'Exceeds Expectations');
      await page.fill('[data-testid="review-comments"]', 'Outstanding performance this year');
      await page.fill('[data-testid="goals-achieved"]', 'Exceeded all quarterly goals');
      await page.fill('[data-testid="development-areas"]', 'Continue developing leadership skills');

      await page.click('[data-testid="submit-review-btn"]');

      await expect(page.locator('[data-testid="review-completed-success"]')).toBeVisible();
    });

    test('should allow employees to view their performance reviews', async ({ page }) => {
      // Manager completes review
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="performance-tab"]');
      await page.click('[data-testid="pending-reviews"]');
      await page.click('[data-testid="complete-review-btn"]');

      await page.selectOption('[data-testid="performance-rating"]', 'Meets Expectations');
      await page.fill('[data-testid="review-comments"]', 'Good performance overall');
      await page.click('[data-testid="submit-review-btn"]');

      // Employee views review
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="performance-tab"]');

      await expect(page.locator('[data-testid="performance-review"]')).toBeVisible();
      await expect(page.locator('[data-testid="review-rating"]')).toContainText('Meets Expectations');
      await expect(page.locator('[data-testid="review-comments"]')).toContainText('Good performance overall');
    });

    test('should support self-assessment submissions', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="performance-tab"]');
      await page.click('[data-testid="self-assessment-btn"]');

      await page.fill('[data-testid="self-rating"]', 'Exceeds Expectations');
      await page.fill('[data-testid="achievements"]', 'Led three major projects to completion');
      await page.fill('[data-testid="challenges"]', 'Managing remote team coordination');
      await page.fill('[data-testid="goals"]', 'Obtain project management certification');

      await page.click('[data-testid="submit-self-assessment-btn"]');

      await expect(page.locator('[data-testid="assessment-submitted"]')).toBeVisible();
    });

    test('should track performance improvement plans', async ({ page }) => {
      await helpers.login(TEST_USERS.MANAGER.email, TEST_USERS.MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="performance-tab"]');
      await page.click('[data-testid="improvement-plans"]');
      await page.click('[data-testid="create-improvement-plan-btn"]');

      await page.selectOption('[data-testid="plan-employee"]', 'John Smith');
      await page.fill('[data-testid="plan-description"]', 'Improve project management skills');
      await page.fill('[data-testid="plan-goals"]', 'Complete PM certification within 6 months');
      await page.fill('[data-testid="plan-timeline"]', '6 months');
      await page.fill('[data-testid="plan-support"]', 'Training budget and mentoring sessions');

      await page.click('[data-testid="save-improvement-plan-btn"]');

      await expect(page.locator('[data-testid="plan-created-success"]')).toBeVisible();
    });
  });

  // TC-EMP-009: Payroll Processing
  test.describe('TC-EMP-009: Payroll Processing', () => {
    test('should allow HR to process payroll runs', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="payroll-tab"]');
      await page.click('[data-testid="process-payroll-btn"]');

      await page.fill('[data-testid="pay-period-start"]', '2024-01-01');
      await page.fill('[data-testid="pay-period-end"]', '2024-01-15');
      await page.selectOption('[data-testid="pay-frequency"]', 'Bi-weekly');

      await page.click('[data-testid="calculate-payroll-btn"]');

      // Verify payroll calculations
      await expect(page.locator('[data-testid="payroll-summary"]')).toBeVisible();
      await expect(page.locator('[data-testid="total-gross-pay"]')).toBeVisible();
      await expect(page.locator('[data-testid="total-deductions"]')).toBeVisible();
      await expect(page.locator('[data-testid="total-net-pay"]')).toBeVisible();
    });

    test('should calculate employee pay correctly', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="payroll-tab"]');
      await page.click('[data-testid="view-employee-payroll"]');
      await page.click('[data-testid="calculate-employee-pay-btn"]');

      // Verify individual employee calculations
      await expect(page.locator('[data-testid="gross-pay"]')).toBeVisible();
      await expect(page.locator('[data-testid="tax-deductions"]')).toBeVisible();
      await expect(page.locator('[data-testid="benefit-deductions"]')).toBeVisible();
      await expect(page.locator('[data-testid="net-pay"]')).toBeVisible();

      // Verify tax calculations
      await expect(page.locator('[data-testid="federal-tax"]')).toBeVisible();
      await expect(page.locator('[data-testid="state-tax"]')).toBeVisible();
      await expect(page.locator('[data-testid="social-security"]')).toBeVisible();
      await expect(page.locator('[data-testid="medicare"]')).toBeVisible();
    });

    test('should handle payroll approvals and processing', async ({ page }) => {
      // HR processes payroll
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="payroll-tab"]');
      await page.click('[data-testid="process-payroll-btn"]');

      await page.fill('[data-testid="pay-period-start"]', '2024-01-16');
      await page.fill('[data-testid="pay-period-end"]', '2024-01-31');
      await page.click('[data-testid="calculate-payroll-btn"]');

      await page.click('[data-testid="submit-for-approval-btn"]');

      // Admin approves payroll
      await helpers.login(TEST_USERS.ADMIN.email, TEST_USERS.ADMIN.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="payroll-tab"]');
      await page.click('[data-testid="approve-payroll-btn"]');

      await expect(page.locator('[data-testid="payroll-approved"]')).toBeVisible();
    });

    test('should allow employees to view pay stubs', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="payroll-tab"]');
      await page.click('[data-testid="view-pay-stubs-btn"]');

      // Should show recent pay periods
      await expect(page.locator('[data-testid="pay-period-item"]')).toHaveCountGreaterThan(0);

      // Click on a pay stub
      await page.click('[data-testid="pay-period-item"]:first-child');

      // Verify pay stub details
      await expect(page.locator('[data-testid="pay-stub-details"]')).toBeVisible();
      await expect(page.locator('[data-testid="gross-pay-amount"]')).toBeVisible();
      await expect(page.locator('[data-testid="net-pay-amount"]')).toBeVisible();
      await expect(page.locator('[data-testid="deductions-breakdown"]')).toBeVisible();
    });

    test('should support direct deposit setup', async ({ page }) => {
      await helpers.login(TEST_USERS.EMPLOYEE.email, TEST_USERS.EMPLOYEE.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="payroll-tab"]');
      await page.click('[data-testid="direct-deposit-setup-btn"]');

      // Fill bank information
      await page.fill('[data-testid="bank-name"]', 'First National Bank');
      await page.fill('[data-testid="account-number"]', '123456789');
      await page.fill('[data-testid="routing-number"]', '021000021');
      await page.selectOption('[data-testid="account-type"]', 'Checking');

      await page.click('[data-testid="save-direct-deposit-btn"]');

      await expect(page.locator('[data-testid="direct-deposit-saved"]')).toBeVisible();
    });
  });

  // TC-EMP-010: Reporting and Analytics
  test.describe('TC-EMP-010: HR Reporting and Analytics', () => {
    test('should generate headcount reports', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="reports-tab"]');
      await page.click('[data-testid="headcount-report-btn"]');

      // Configure report
      await page.fill('[data-testid="report-start-date"]', '2024-01-01');
      await page.fill('[data-testid="report-end-date"]', '2024-12-31');
      await page.click('[data-testid="generate-report-btn"]');

      // Verify report content
      await expect(page.locator('[data-testid="headcount-chart"]')).toBeVisible();
      await expect(page.locator('[data-testid="department-breakdown"]')).toBeVisible();
      await expect(page.locator('[data-testid="hire-turnover-stats"]')).toBeVisible();
    });

    test('should generate compensation reports', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="reports-tab"]');
      await page.click('[data-testid="compensation-report-btn"]');

      await page.selectOption('[data-testid="compensation-group-by"]', 'Department');
      await page.click('[data-testid="generate-report-btn"]');

      // Verify compensation analytics
      await expect(page.locator('[data-testid="salary-distribution"]')).toBeVisible();
      await expect(page.locator('[data-testid="department-averages"]')).toBeVisible();
      await expect(page.locator('[data-testid="pay-equity-analysis"]')).toBeVisible();
    });

    test('should track diversity and inclusion metrics', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="reports-tab"]');
      await page.click('[data-testid="diversity-report-btn"]');

      // Verify diversity metrics
      await expect(page.locator('[data-testid="gender-distribution"]')).toBeVisible();
      await expect(page.locator('[data-testid="ethnicity-breakdown"]')).toBeVisible();
      await expect(page.locator('[data-testid="age-demographics"]')).toBeVisible();
    });

    test('should export HR reports in multiple formats', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      await page.click('[data-testid="reports-tab"]');
      await page.click('[data-testid="export-reports-btn"]');

      // Export as PDF
      const pdfDownloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="export-pdf-btn"]');
      const pdfDownload = await pdfDownloadPromise;
      expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/);

      // Export as Excel
      const excelDownloadPromise = page.waitForEvent('download');
      await page.click('[data-testid="export-excel-btn"]');
      const excelDownload = await excelDownloadPromise;
      expect(excelDownload.suggestedFilename()).toMatch(/\.(xlsx|xls)$/);
    });

    test('should provide real-time HR dashboard', async ({ page }) => {
      await helpers.login(TEST_USERS.HR_MANAGER.email, TEST_USERS.HR_MANAGER.password);
      await page.goto('/app/employees');

      // Check dashboard metrics
      await expect(page.locator('[data-testid="total-employees"]')).toBeVisible();
      await expect(page.locator('[data-testid="open-positions"]')).toBeVisible();
      await expect(page.locator('[data-testid="pending-leave"]')).toBeVisible();
      await expect(page.locator('[data-testid="turnover-rate"]')).toBeVisible();
      await expect(page.locator('[data-testid="avg-salary"]')).toBeVisible();

      // Verify real-time updates
      await expect(page.locator('[data-testid="last-updated"]')).toBeVisible();
    });
  });
});
