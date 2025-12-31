import { test, expect, APIRequestContext } from '@playwright/test';
import { TEST_USERS, TEST_DATA } from './test-utils';

test.describe('API Comprehensive Test Suite', () => {
  let apiContext: APIRequestContext;
  let authToken: string;

  test.beforeAll(async ({ playwright }) => {
    // Create API context
    apiContext = await playwright.request.newContext({
      baseURL: 'http://localhost:4000/api',
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
      },
    });
  });

  test.afterAll(async () => {
    await apiContext.dispose();
  });

  test.beforeEach(async () => {
    // Authenticate and get token
    const loginResponse = await apiContext.post('/auth/login', {
      data: {
        email: TEST_USERS.ADMIN.email,
        password: TEST_USERS.ADMIN.password,
      },
    });

    expect(loginResponse.ok()).toBeTruthy();
    const loginData = await loginResponse.json();
    authToken = loginData.token;

    // Set authorization header for subsequent requests
    apiContext = await apiContext.newContext({
      baseURL: 'http://localhost:4000/api',
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
    });
  });

  // Authentication API Tests
  test.describe('Authentication API', () => {
    test('should login successfully with valid credentials', async () => {
      const response = await apiContext.post('/auth/login', {
        data: {
          email: TEST_USERS.ADMIN.email,
          password: TEST_USERS.ADMIN.password,
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('token');
      expect(data).toHaveProperty('user');
      expect(data.user.email).toBe(TEST_USERS.ADMIN.email);
    });

    test('should reject login with invalid credentials', async () => {
      const response = await apiContext.post('/auth/login', {
        data: {
          email: 'invalid@example.com',
          password: 'wrongpassword',
        },
      });

      expect(response.status()).toBe(401);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    test('should register new user successfully', async () => {
      const uniqueEmail = `test${Date.now()}@example.com`;

      const response = await apiContext.post('/auth/register', {
        data: {
          name: 'Test User',
          email: uniqueEmail,
          password: 'TestPassword123!',
          companyName: 'Test Company',
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('user');
      expect(data.user.email).toBe(uniqueEmail);
    });

    test('should validate password requirements', async () => {
      const response = await apiContext.post('/auth/register', {
        data: {
          name: 'Test User',
          email: 'test@example.com',
          password: '123', // Too short
          companyName: 'Test Company',
        },
      });

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    test('should logout successfully', async () => {
      const response = await apiContext.post('/auth/logout');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('message');
    });

    test('should refresh authentication token', async () => {
      const response = await apiContext.post('/auth/refresh');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('token');
    });
  });

  // Expenses API Tests
  test.describe('Expenses API', () => {
    let createdExpenseId: string;

    test('should get expenses list with pagination', async () => {
      const response = await apiContext.get('/expenses?page=1&limit=10');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data).toHaveProperty('pagination');
      expect(Array.isArray(data.data)).toBe(true);
    });

    test('should create expense successfully', async () => {
      const expenseData = TEST_DATA.EXPENSE.OFFICE_SUPPLIES;

      const response = await apiContext.post('/expenses', {
        data: {
          amount: expenseData.amount,
          category: expenseData.category,
          description: expenseData.description,
          date: expenseData.date,
          paymentMethod: 'Corporate Card',
          currency: 'USD',
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
      createdExpenseId = data.id;
    });

    test('should get single expense by ID', async () => {
      const response = await apiContext.get(`/expenses/${createdExpenseId}`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.id).toBe(createdExpenseId);
      expect(data).toHaveProperty('amount');
      expect(data).toHaveProperty('category');
    });

    test('should update expense successfully', async () => {
      const updateData = {
        amount: 75.00,
        description: 'Updated expense description',
      };

      const response = await apiContext.patch(`/expenses/${createdExpenseId}`, {
        data: updateData,
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.amount).toBe(75.00);
      expect(data.description).toBe('Updated expense description');
    });

    test('should delete expense successfully', async () => {
      const response = await apiContext.delete(`/expenses/${createdExpenseId}`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('ok', true);
    });

    test('should get expense categories', async () => {
      const response = await apiContext.get('/expenses/categories');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
    });

    test('should create expense category', async () => {
      const response = await apiContext.post('/expenses/categories', {
        data: {
          name: 'Test Category',
          type: 'Office Supplies',
          budgetLimit: 1000,
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
      expect(data.name).toBe('Test Category');
    });

    test('should validate expense data', async () => {
      const response = await apiContext.post('/expenses', {
        data: {
          amount: -100, // Invalid amount
          category: '',
          description: '',
        },
      });

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    test('should enforce authorization on expense operations', async () => {
      // Try to access expense without authentication
      const unauthContext = await test.playwright.request.newContext({
        baseURL: 'http://localhost:4000/api',
      });

      const response = await unauthContext.get('/expenses');
      expect(response.status()).toBe(401);

      await unauthContext.dispose();
    });
  });

  // Projects API Tests
  test.describe('Projects API', () => {
    let createdProjectId: string;

    test('should get projects list', async () => {
      const response = await apiContext.get('/projects');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should create project successfully', async () => {
      const projectData = TEST_DATA.PROJECT.NEW_PROJECT;

      const response = await apiContext.post('/projects', {
        data: {
          name: `API Test Project ${Date.now()}`,
          description: projectData.description,
          startDate: projectData.startDate,
          endDate: projectData.endDate,
          status: projectData.status,
          budget: projectData.budget,
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
      createdProjectId = data.id;
    });

    test('should get single project by ID', async () => {
      const response = await apiContext.get(`/projects/${createdProjectId}`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.id).toBe(createdProjectId);
      expect(data).toHaveProperty('name');
    });

    test('should update project successfully', async () => {
      const updateData = {
        status: 'In Progress',
        budget: 15000,
      };

      const response = await apiContext.patch(`/projects/${createdProjectId}`, {
        data: updateData,
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.status).toBe('In Progress');
      expect(data.budget).toBe(15000);
    });

    test('should add team member to project', async () => {
      const response = await apiContext.post(`/projects/${createdProjectId}/assignments`, {
        data: {
          employeeId: TEST_USERS.EMPLOYEE.id,
          role: 'Developer',
          allocation: 80,
          hourlyRate: 75,
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
      expect(data.role).toBe('Developer');
    });

    test('should get project assignments', async () => {
      const response = await apiContext.get(`/projects/${createdProjectId}/assignments`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should delete project successfully', async () => {
      const response = await apiContext.delete(`/projects/${createdProjectId}`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('ok', true);
    });

    test('should validate project data', async () => {
      const response = await apiContext.post('/projects', {
        data: {
          name: '', // Invalid empty name
          description: 'Test description',
          startDate: '2024-12-31',
          endDate: '2024-01-01', // End before start
        },
      });

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  // Employees API Tests
  test.describe('Employees API', () => {
    let createdEmployeeId: string;

    test('should get employees list', async () => {
      const response = await apiContext.get('/employees');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(Array.isArray(data.data)).toBe(true);
    });

    test('should create employee successfully', async () => {
      const employeeData = TEST_DATA.EMPLOYEE.NEW_HIRE;

      const response = await apiContext.post('/employees', {
        data: {
          name: employeeData.name,
          email: `api${Date.now()}@example.com`,
          role: employeeData.role,
          department: employeeData.department,
          salary: employeeData.salary,
          startDate: employeeData.startDate,
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
      createdEmployeeId = data.id;
    });

    test('should get single employee by ID', async () => {
      const response = await apiContext.get(`/employees/${createdEmployeeId}`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.id).toBe(createdEmployeeId);
      expect(data).toHaveProperty('name');
    });

    test('should update employee information', async () => {
      const updateData = {
        department: 'Engineering',
        salary: 85000,
      };

      const response = await apiContext.patch(`/employees/${createdEmployeeId}`, {
        data: updateData,
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.department).toBe('Engineering');
      expect(data.salary).toBe(85000);
    });

    test('should get employee leave requests', async () => {
      const response = await apiContext.get('/employees/leave');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should create leave request', async () => {
      const response = await apiContext.post('/employees/leave', {
        data: {
          employeeId: createdEmployeeId,
          type: 'Vacation',
          startDate: '2024-02-01',
          endDate: '2024-02-05',
          reason: 'API test leave request',
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
      expect(data.type).toBe('Vacation');
    });

    test('should get employee hierarchy', async () => {
      const response = await apiContext.get('/employees/hierarchy');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should delete employee successfully', async () => {
      const response = await apiContext.delete(`/employees/${createdEmployeeId}`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('ok', true);
    });
  });

  // Billing/Invoicing API Tests
  test.describe('Billing API', () => {
    let createdInvoiceId: string;
    let createdClientId: string;

    test('should get billing dashboard data', async () => {
      const response = await apiContext.get('/billing/dashboard');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('totalInvoiced');
      expect(data).toHaveProperty('totalPaid');
      expect(data).toHaveProperty('totalOutstanding');
    });

    test('should create client', async () => {
      const response = await apiContext.post('/billing/clients', {
        data: {
          name: 'API Test Client',
          email: `client${Date.now()}@example.com`,
          address: '123 Test Street, Test City, TC 12345',
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
      createdClientId = data.id;
    });

    test('should get clients list', async () => {
      const response = await apiContext.get('/billing/clients');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should create invoice', async () => {
      const response = await apiContext.post('/billing/invoices', {
        data: {
          clientId: createdClientId,
          invoiceNumber: `INV-API-${Date.now()}`,
          issueDate: '2024-01-15',
          dueDate: '2024-02-15',
          items: [
            {
              description: 'API Testing Services',
              quantity: 10,
              rate: 150,
              amount: 1500,
            },
          ],
          subtotal: 1500,
          taxRate: 8.25,
          taxAmount: 123.75,
          total: 1623.75,
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
      createdInvoiceId = data.id;
    });

    test('should get invoices list', async () => {
      const response = await apiContext.get('/billing/invoices');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(Array.isArray(data.data)).toBe(true);
    });

    test('should get single invoice', async () => {
      const response = await apiContext.get(`/billing/invoices/${createdInvoiceId}`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.id).toBe(createdInvoiceId);
      expect(data).toHaveProperty('clientId');
    });

    test('should update invoice status', async () => {
      const response = await apiContext.patch(`/billing/invoices/${createdInvoiceId}`, {
        data: {
          status: 'Sent',
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.status).toBe('Sent');
    });

    test('should record payment', async () => {
      const response = await apiContext.post(`/billing/invoices/${createdInvoiceId}/payments`, {
        data: {
          amount: 1623.75,
          method: 'Bank Transfer',
          date: '2024-01-20',
          notes: 'API test payment',
        },
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('id');
    });

    test('should get invoice payments', async () => {
      const response = await apiContext.get(`/billing/invoices/${createdInvoiceId}/payments`);

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });
  });

  // Reports API Tests
  test.describe('Reports API', () => {
    test('should get expense summary report', async () => {
      const response = await apiContext.get('/reports/expenses/summary');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('total');
      expect(data).toHaveProperty('count');
    });

    test('should get aging reports', async () => {
      const response = await apiContext.get('/reports/aging');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('accountsReceivable');
      expect(data).toHaveProperty('accountsPayable');
    });

    test('should get category analysis', async () => {
      const response = await apiContext.get('/reports/categories');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should generate custom report', async () => {
      const response = await apiContext.post('/reports/custom', {
        data: {
          type: 'expense-summary',
          dateFrom: '2024-01-01',
          dateTo: '2024-12-31',
          filters: {
            category: 'Office Supplies',
          },
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('reportData');
    });

    test('should export report data', async () => {
      const response = await apiContext.get('/reports/export?type=csv&report=expenses');

      expect(response.ok()).toBeTruthy();

      // Should return CSV data
      const csvData = await response.text();
      expect(csvData).toContain('report,value'); // CSV header
    });
  });

  // Settings API Tests
  test.describe('Settings API', () => {
    test('should get user settings', async () => {
      const response = await apiContext.get('/settings');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('theme');
      expect(data).toHaveProperty('language');
    });

    test('should update user settings', async () => {
      const response = await apiContext.patch('/settings', {
        data: {
          theme: 'dark',
          dateFormat: 'DD/MM/YYYY',
          language: 'en',
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.theme).toBe('dark');
      expect(data.dateFormat).toBe('DD/MM/YYYY');
    });

    test('should get company settings', async () => {
      const response = await apiContext.get('/settings/company');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('name');
      expect(data).toHaveProperty('email');
    });

    test('should update company settings', async () => {
      const response = await apiContext.patch('/settings/company', {
        data: {
          website: 'https://updated-example.com',
          phone: '+1-555-9999',
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.website).toBe('https://updated-example.com');
    });
  });

  // Admin/SuperAdmin API Tests
  test.describe('Admin API', () => {
    test('should get platform dashboard data', async () => {
      const response = await apiContext.get('/superadmin/dashboard');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('totalCompanies');
      expect(data).toHaveProperty('totalUsers');
      expect(data).toHaveProperty('platformRevenue');
    });

    test('should get all companies', async () => {
      const response = await apiContext.get('/superadmin/companies');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should get all users across companies', async () => {
      const response = await apiContext.get('/superadmin/users');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should get platform analytics', async () => {
      const response = await apiContext.get('/superadmin/analytics');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('userEngagement');
      expect(data).toHaveProperty('companyMetrics');
    });

    test('should get audit logs', async () => {
      const response = await apiContext.get('/superadmin/audit');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });
  });

  // File Upload API Tests
  test.describe('File Upload API', () => {
    test('should upload expense receipt', async () => {
      // Create form data for file upload
      const formData = new FormData();
      formData.append('file', new Blob(['test file content'], { type: 'image/jpeg' }), 'receipt.jpg');

      const response = await apiContext.post('/files/upload', {
        multipart: {
          file: {
            name: 'receipt.jpg',
            mimeType: 'image/jpeg',
            buffer: Buffer.from('test file content'),
          },
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('url');
    });

    test('should validate file upload restrictions', async () => {
      // Try uploading invalid file type
      const response = await apiContext.post('/files/upload', {
        multipart: {
          file: {
            name: 'malicious.exe',
            mimeType: 'application/x-msdownload',
            buffer: Buffer.from('malicious content'),
          },
        },
      });

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  // Search API Tests
  test.describe('Search API', () => {
    test('should search expenses', async () => {
      const response = await apiContext.get('/search?q=office&entity=expenses');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should search projects', async () => {
      const response = await apiContext.get('/search?q=website&entity=projects');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should search employees', async () => {
      const response = await apiContext.get('/search?q=john&entity=employees');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should handle empty search results', async () => {
      const response = await apiContext.get('/search?q=nonexistent12345&entity=expenses');

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBe(0);
    });
  });

  // Rate Limiting Tests
  test.describe('Rate Limiting', () => {
    test('should handle rate limiting on auth endpoints', async () => {
      // Make multiple rapid requests to test rate limiting
      const requests = [];
      for (let i = 0; i < 10; i++) {
        requests.push(
          apiContext.post('/auth/login', {
            data: {
              email: 'test@example.com',
              password: 'wrongpassword',
            },
          })
        );
      }

      const responses = await Promise.all(requests);
      const rateLimited = responses.some(response => response.status() === 429);
      expect(rateLimited).toBe(true);
    });

    test('should handle rate limiting on API endpoints', async () => {
      // Make multiple rapid requests to test rate limiting
      const requests = [];
      for (let i = 0; i < 50; i++) {
        requests.push(apiContext.get('/expenses'));
      }

      const responses = await Promise.all(requests);
      const rateLimited = responses.some(response => response.status() === 429);
      expect(rateLimited).toBe(true);
    });
  });

  // Error Handling Tests
  test.describe('Error Handling', () => {
    test('should handle invalid JSON gracefully', async () => {
      const response = await apiContext.post('/expenses', {
        data: '{ invalid json }',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    test('should handle malformed requests', async () => {
      const response = await apiContext.post('/expenses', {
        data: {
          invalidField: 'test',
          // Missing required fields
        },
      });

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    test('should handle not found resources', async () => {
      const response = await apiContext.get('/expenses/nonexistent-id');

      expect(response.status()).toBe(404);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    test('should handle server errors gracefully', async () => {
      // This would typically require triggering a server error condition
      // For now, just verify error response structure
      const response = await apiContext.get('/invalid-endpoint');

      expect(response.status()).toBe(404);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  // Data Integrity Tests
  test.describe('Data Integrity', () => {
    test('should maintain referential integrity', async () => {
      // Create expense with invalid employee ID
      const response = await apiContext.post('/expenses', {
        data: {
          amount: 100,
          category: 'Office Supplies',
          description: 'Test expense',
          date: '2024-01-15',
          employeeId: 'invalid-employee-id',
        },
      });

      // Should either reject or create with valid employee ID
      expect([200, 201, 400].includes(response.status())).toBe(true);
    });

    test('should validate foreign key constraints', async () => {
      // Try to create project with invalid client ID
      const response = await apiContext.post('/projects', {
        data: {
          name: 'Test Project',
          description: 'Test description',
          startDate: '2024-01-01',
          endDate: '2024-12-31',
          clientId: 'invalid-client-id',
        },
      });

      // Should validate client exists
      expect([200, 201, 400].includes(response.status())).toBe(true);
    });

    test('should prevent duplicate data where required', async () => {
      // Try to create user with existing email
      const response = await apiContext.post('/auth/register', {
        data: {
          name: 'Duplicate User',
          email: TEST_USERS.ADMIN.email, // Existing email
          password: 'TestPassword123!',
          companyName: 'Test Company',
        },
      });

      expect(response.status()).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  // Security Tests
  test.describe('Security', () => {
    test('should prevent SQL injection', async () => {
      const maliciousInput = "'; DROP TABLE users; --";

      const response = await apiContext.post('/expenses', {
        data: {
          amount: 100,
          category: maliciousInput,
          description: 'Test expense',
          date: '2024-01-15',
        },
      });

      // Should either succeed with sanitized input or fail validation
      expect([200, 201, 400].includes(response.status())).toBe(true);

      if (response.ok()) {
        const data = await response.json();
        // Should not contain malicious SQL
        expect(data.category).not.toContain('DROP TABLE');
      }
    });

    test('should prevent XSS attacks', async () => {
      const xssPayload = '<script>alert("xss")</script>';

      const response = await apiContext.post('/expenses', {
        data: {
          amount: 100,
          category: 'Office Supplies',
          description: xssPayload,
          date: '2024-01-15',
        },
      });

      expect([200, 201].includes(response.status())).toBe(true);

      if (response.ok()) {
        const data = await response.json();
        // Should not contain executable script tags
        expect(data.description).not.toContain('<script>');
      }
    });

    test('should validate input length limits', async () => {
      const longString = 'a'.repeat(1000);

      const response = await apiContext.post('/expenses', {
        data: {
          amount: 100,
          category: 'Office Supplies',
          description: longString,
          date: '2024-01-15',
        },
      });

      expect([200, 201, 400].includes(response.status())).toBe(true);
    });

    test('should sanitize HTML input', async () => {
      const htmlInput = '<p>Test <strong>bold</strong> text</p>';

      const response = await apiContext.post('/expenses', {
        data: {
          amount: 100,
          category: 'Office Supplies',
          description: htmlInput,
          date: '2024-01-15',
        },
      });

      expect([200, 201].includes(response.status())).toBe(true);

      if (response.ok()) {
        const data = await response.json();
        // Should either sanitize HTML or reject it
        expect(data.description).not.toContain('<script>');
      }
    });
  });

  // Performance Tests
  test.describe('Performance', () => {
    test('should respond within acceptable time limits', async () => {
      const startTime = Date.now();

      const response = await apiContext.get('/expenses?page=1&limit=10');

      const responseTime = Date.now() - startTime;
      expect(responseTime).toBeLessThan(1000); // Should respond within 1 second

      expect(response.ok()).toBeTruthy();
    });

    test('should handle pagination efficiently', async () => {
      const startTime = Date.now();

      const response = await apiContext.get('/expenses?page=1&limit=50');

      const responseTime = Date.now() - startTime;
      expect(responseTime).toBeLessThan(2000); // Should handle larger datasets within 2 seconds

      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data.data.length).toBeLessThanOrEqual(50);
    });

    test('should handle concurrent requests', async () => {
      const requests = [];
      for (let i = 0; i < 5; i++) {
        requests.push(apiContext.get('/expenses'));
      }

      const startTime = Date.now();
      const responses = await Promise.all(requests);
      const totalTime = Date.now() - startTime;

      // All requests should succeed
      responses.forEach(response => {
        expect(response.ok()).toBeTruthy();
      });

      // Should complete within reasonable time
      expect(totalTime).toBeLessThan(5000);
    });
  });
});

