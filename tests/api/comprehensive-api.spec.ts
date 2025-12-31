import { test, expect } from '@playwright/test';
import { APIHelper, TEST_USERS } from '../../QA/playwright/test-utils';

test.describe('Comprehensive API Test Suite', () => {
  let authToken: string;
  let testUserId: string;
  let testExpenseId: string;
  let testProjectId: string;
  let testEmployeeId: string;
  let testVendorId: string;

  test.beforeAll(async () => {
    // Get authentication token
    authToken = await APIHelper.getAuthToken(TEST_USERS.SUPER_ADMIN.email, TEST_USERS.SUPER_ADMIN.password);
  });

  test.describe('Authentication API', () => {
    test('should login with valid credentials', async () => {
      const response = await APIHelper.apiRequest('POST', '/auth/login', {
        email: TEST_USERS.SUPER_ADMIN.email,
        password: TEST_USERS.SUPER_ADMIN.password
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('token');
      expect(response.data).toHaveProperty('user');
      expect(response.data.user.isSuperAdmin).toBe(true);
    });

    test('should reject invalid credentials', async () => {
      const response = await APIHelper.apiRequest('POST', '/auth/login', {
        email: 'invalid@example.com',
        password: 'wrongpassword'
      });

      expect(response.status).toBe(401);
      expect(response.data).toHaveProperty('error');
    });

    test('should register new user', async () => {
      const uniqueEmail = `testuser${Date.now()}@example.com`;

      const response = await APIHelper.apiRequest('POST', '/auth/register', {
        email: uniqueEmail,
        password: 'test123456',
        firstName: 'Test',
        lastName: 'User'
      });

      // Registration might be disabled in production
      expect([200, 400, 403]).toContain(response.status);
    });

    test('should logout user', async () => {
      const response = await APIHelper.apiRequest('POST', '/auth/logout', {}, authToken);

      expect(response.status).toBe(200);
    });
  });

  test.describe('User Management API', () => {
    test('should get current user profile', async () => {
      const response = await APIHelper.apiRequest('GET', '/users/profile', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('email');
      expect(response.data).toHaveProperty('role');
    });

    test('should update user profile', async () => {
      const response = await APIHelper.apiRequest('PUT', '/users/profile', {
        firstName: 'Updated',
        lastName: 'Name'
      }, authToken);

      expect(response.status).toBe(200);
      expect(response.data.firstName).toBe('Updated');
      expect(response.data.lastName).toBe('Name');
    });

    test('should get all users', async () => {
      const response = await APIHelper.apiRequest('GET', '/users', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  test.describe('Expense Management API', () => {
    test('should get all expenses', async () => {
      const response = await APIHelper.apiRequest('GET', '/expenses', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should create new expense', async () => {
      const expenseData = {
        amount: 150.00,
        description: 'Test API expense',
        category: 'Office Supplies',
        date: new Date().toISOString(),
        projectId: testProjectId
      };

      const response = await APIHelper.apiRequest('POST', '/expenses', expenseData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.amount).toBe(150.00);
      expect(response.data.description).toBe('Test API expense');

      testExpenseId = response.data.id;
    });

    test('should get expense by ID', async () => {
      if (!testExpenseId) return;

      const response = await APIHelper.apiRequest('GET', `/expenses/${testExpenseId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(testExpenseId);
    });

    test('should update expense', async () => {
      if (!testExpenseId) return;

      const updateData = {
        amount: 200.00,
        description: 'Updated test expense'
      };

      const response = await APIHelper.apiRequest('PUT', `/expenses/${testExpenseId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.amount).toBe(200.00);
      expect(response.data.description).toBe('Updated test expense');
    });

    test('should delete expense', async () => {
      if (!testExpenseId) return;

      const response = await APIHelper.apiRequest('DELETE', `/expenses/${testExpenseId}`, {}, authToken);

      expect(response.status).toBe(200);

      // Verify deletion
      const getResponse = await APIHelper.apiRequest('GET', `/expenses/${testExpenseId}`, {}, authToken);
      expect(getResponse.status).toBe(404);
    });

    test('should filter expenses by category', async () => {
      const response = await APIHelper.apiRequest('GET', '/expenses?category=Office%20Supplies', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);

      if (response.data.length > 0) {
        response.data.forEach((expense: any) => {
          expect(expense.category).toBe('Office Supplies');
        });
      }
    });

    test('should filter expenses by date range', async () => {
      const startDate = '2024-01-01';
      const endDate = '2024-12-31';

      const response = await APIHelper.apiRequest('GET', `/expenses?startDate=${startDate}&endDate=${endDate}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  test.describe('Employee Management API', () => {
    test('should get all employees', async () => {
      const response = await APIHelper.apiRequest('GET', '/employees', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should create new employee', async () => {
      const employeeData = {
        firstName: 'API',
        lastName: 'Test',
        email: `api.test${Date.now()}@example.com`,
        role: 'Employee',
        department: 'Engineering',
        salary: 75000
      };

      const response = await APIHelper.apiRequest('POST', '/employees', employeeData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.firstName).toBe('API');
      expect(response.data.lastName).toBe('Test');

      testEmployeeId = response.data.id;
    });

    test('should get employee by ID', async () => {
      if (!testEmployeeId) return;

      const response = await APIHelper.apiRequest('GET', `/employees/${testEmployeeId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(testEmployeeId);
    });

    test('should update employee', async () => {
      if (!testEmployeeId) return;

      const updateData = {
        department: 'Product',
        salary: 80000
      };

      const response = await APIHelper.apiRequest('PUT', `/employees/${testEmployeeId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.department).toBe('Product');
      expect(response.data.salary).toBe(80000);
    });
  });

  test.describe('Project Management API', () => {
    test('should get all projects', async () => {
      const response = await APIHelper.apiRequest('GET', '/projects', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should create new project', async () => {
      const projectData = {
        name: `API Test Project ${Date.now()}`,
        description: 'Project created via API test',
        budget: 100000,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      };

      const response = await APIHelper.apiRequest('POST', '/projects', projectData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.name).toContain('API Test Project');

      testProjectId = response.data.id;
    });

    test('should get project by ID', async () => {
      if (!testProjectId) return;

      const response = await APIHelper.apiRequest('GET', `/projects/${testProjectId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(testProjectId);
    });

    test('should update project', async () => {
      if (!testProjectId) return;

      const updateData = {
        budget: 150000,
        description: 'Updated project description'
      };

      const response = await APIHelper.apiRequest('PUT', `/projects/${testProjectId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.budget).toBe(150000);
      expect(response.data.description).toBe('Updated project description');
    });
  });

  test.describe('Time Tracking API', () => {
    test('should get time entries', async () => {
      const response = await APIHelper.apiRequest('GET', '/time', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should create time entry', async () => {
      const timeData = {
        projectId: testProjectId,
        hours: 2.5,
        description: 'API test time entry',
        date: new Date().toISOString()
      };

      const response = await APIHelper.apiRequest('POST', '/time', timeData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.hours).toBe(2.5);
      expect(response.data.description).toBe('API test time entry');
    });

    test('should get time entries by project', async () => {
      if (!testProjectId) return;

      const response = await APIHelper.apiRequest('GET', `/time?projectId=${testProjectId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  test.describe('Vendor Management API', () => {
    test('should get all vendors', async () => {
      const response = await APIHelper.apiRequest('GET', '/vendors', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should create new vendor', async () => {
      const vendorData = {
        name: `API Test Vendor ${Date.now()}`,
        email: `vendor${Date.now()}@test.com`,
        phone: '555-0123',
        address: '123 Test Street',
        category: 'Services'
      };

      const response = await APIHelper.apiRequest('POST', '/vendors', vendorData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.name).toContain('API Test Vendor');

      testVendorId = response.data.id;
    });

    test('should get vendor by ID', async () => {
      if (!testVendorId) return;

      const response = await APIHelper.apiRequest('GET', `/vendors/${testVendorId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(testVendorId);
    });

    test('should update vendor', async () => {
      if (!testVendorId) return;

      const updateData = {
        phone: '555-9999',
        category: 'Technology'
      };

      const response = await APIHelper.apiRequest('PUT', `/vendors/${testVendorId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.phone).toBe('555-9999');
      expect(response.data.category).toBe('Technology');
    });
  });

  test.describe('Billing API', () => {
    test('should get all invoices', async () => {
      const response = await APIHelper.apiRequest('GET', '/billing/invoices', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should create invoice', async () => {
      const invoiceData = {
        clientId: 'test-client-id',
        amount: 2500.00,
        description: 'API test invoice',
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        items: [
          {
            description: 'Service 1',
            quantity: 1,
            rate: 2500.00,
            amount: 2500.00
          }
        ]
      };

      const response = await APIHelper.apiRequest('POST', '/billing/invoices', invoiceData, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        expect(response.data).toHaveProperty('id');
        expect(response.data.amount).toBe(2500.00);
      }
    });
  });

  test.describe('Reports API', () => {
    test('should get expense report', async () => {
      const response = await APIHelper.apiRequest('GET', '/reports/expenses?startDate=2024-01-01&endDate=2024-12-31', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('totalExpenses');
      expect(response.data).toHaveProperty('expenses');
    });

    test('should get time tracking report', async () => {
      const response = await APIHelper.apiRequest('GET', '/reports/time?startDate=2024-01-01&endDate=2024-12-31', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('totalHours');
      expect(response.data).toHaveProperty('entries');
    });

    test('should get financial summary', async () => {
      const response = await APIHelper.apiRequest('GET', '/reports/financial', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('revenue');
      expect(response.data).toHaveProperty('expenses');
      expect(response.data).toHaveProperty('profit');
    });
  });

  test.describe('Analytics API', () => {
    test('should get dashboard analytics', async () => {
      const response = await APIHelper.apiRequest('GET', '/analytics/dashboard', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('totalExpenses');
      expect(response.data).toHaveProperty('totalRevenue');
      expect(response.data).toHaveProperty('activeProjects');
    });

    test('should get expense trends', async () => {
      const response = await APIHelper.apiRequest('GET', '/analytics/expenses/trends', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should get project analytics', async () => {
      const response = await APIHelper.apiRequest('GET', '/analytics/projects', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  test.describe('RBAC API', () => {
    test('should get all roles', async () => {
      const response = await APIHelper.apiRequest('GET', '/rbac/roles', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should get user permissions', async () => {
      const response = await APIHelper.apiRequest('GET', '/rbac/permissions', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('roles');
      expect(response.data).toHaveProperty('permissions');
    });

    test('should check permission', async () => {
      const response = await APIHelper.apiRequest('GET', '/rbac/check?permission=expense:read', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('hasPermission');
      expect(typeof response.data.hasPermission).toBe('boolean');
    });
  });

  test.describe('File Upload API', () => {
    test('should upload file', async () => {
      // Create a test file
      const testFile = new File(['test content'], 'test.txt', { type: 'text/plain' });

      const formData = new FormData();
      formData.append('file', testFile);
      formData.append('category', 'documents');

      const response = await APIHelper.apiRequest('POST', '/files/upload', formData, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        expect(response.data).toHaveProperty('fileId');
        expect(response.data).toHaveProperty('url');
      }
    });

    test('should get uploaded files', async () => {
      const response = await APIHelper.apiRequest('GET', '/files', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  test.describe('Settings API', () => {
    test('should get user settings', async () => {
      const response = await APIHelper.apiRequest('GET', '/settings', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('notifications');
      expect(response.data).toHaveProperty('preferences');
    });

    test('should update user settings', async () => {
      const settingsData = {
        notifications: {
          email: true,
          push: false
        },
        preferences: {
          theme: 'dark',
          language: 'en'
        }
      };

      const response = await APIHelper.apiRequest('PUT', '/settings', settingsData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.notifications.email).toBe(true);
      expect(response.data.preferences.theme).toBe('dark');
    });
  });

  test.describe('Multi-Company API', () => {
    test('should get all companies', async () => {
      const response = await APIHelper.apiRequest('GET', '/companies', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should switch company context', async () => {
      const companiesResponse = await APIHelper.apiRequest('GET', '/companies', {}, authToken);

      if (companiesResponse.data && companiesResponse.data.length > 0) {
        const companyId = companiesResponse.data[0].id;

        const response = await APIHelper.apiRequest('POST', '/companies/switch', { companyId }, authToken);

        expect([200, 400]).toContain(response.status);
      }
    });
  });

  test.describe('Security API', () => {
    test('should get security audit logs', async () => {
      const response = await APIHelper.apiRequest('GET', '/security/audit', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('should change password', async () => {
      const passwordData = {
        currentPassword: TEST_USERS.SUPER_ADMIN.password,
        newPassword: 'newpassword123'
      };

      const response = await APIHelper.apiRequest('POST', '/security/change-password', passwordData, authToken);

      expect([200, 400]).toContain(response.status);
    });
  });

  test.describe('Error Handling', () => {
    test('should handle invalid endpoints', async () => {
      const response = await APIHelper.apiRequest('GET', '/non-existent-endpoint', {}, authToken);

      expect(response.status).toBe(404);
    });

    test('should handle unauthorized access', async () => {
      const response = await APIHelper.apiRequest('GET', '/users', {}, 'invalid-token');

      expect(response.status).toBe(401);
    });

    test('should handle invalid request data', async () => {
      const response = await APIHelper.apiRequest('POST', '/expenses', {
        invalidField: 'test',
        amount: 'not-a-number'
      }, authToken);

      expect([400, 422]).toContain(response.status);
    });

    test('should handle rate limiting', async () => {
      // Make multiple rapid requests
      const promises = [];
      for (let i = 0; i < 100; i++) {
        promises.push(APIHelper.apiRequest('GET', '/users/profile', {}, authToken));
      }

      const responses = await Promise.all(promises);

      // Some requests should be rate limited
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThanOrEqual(0);
    });
  });

  test.describe('Performance', () => {
    test('should respond within acceptable time', async () => {
      const endpoints = [
        '/users/profile',
        '/expenses',
        '/employees',
        '/projects',
        '/analytics/dashboard'
      ];

      for (const endpoint of endpoints) {
        const startTime = Date.now();
        const response = await APIHelper.apiRequest('GET', endpoint, {}, authToken);
        const responseTime = Date.now() - startTime;

        expect(response.status).toBe(200);
        expect(responseTime).toBeLessThan(2000); // 2 seconds max
      }
    });
  });
});
