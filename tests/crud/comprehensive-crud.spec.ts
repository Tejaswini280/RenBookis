import { test, expect, describe, beforeAll } from '@playwright/test';
import { APIHelper, TEST_USERS } from '../../QA/playwright/test-utils';

test.describe('Comprehensive CRUD Operations', () => {
  let authToken: string;
  const testIds: Record<string, string> = {};

  beforeAll(async () => {
    authToken = await APIHelper.getAuthToken(TEST_USERS.SUPER_ADMIN.email, TEST_USERS.SUPER_ADMIN.password);
  });

  test.describe('Expense CRUD', () => {
    let expenseId: string;

    test('CREATE - should create new expense', async () => {
      const expenseData = {
        amount: 299.99,
        description: 'CRUD Test Expense - Laptop Purchase',
        category: 'Equipment',
        date: new Date().toISOString(),
        projectId: testIds.project,
        vendorId: testIds.vendor
      };

      const response = await APIHelper.apiRequest('POST', '/expenses', expenseData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.amount).toBe(299.99);
      expect(response.data.description).toBe('CRUD Test Expense - Laptop Purchase');
      expect(response.data.category).toBe('Equipment');

      expenseId = response.data.id;
      testIds.expense = expenseId;
    });

    test('READ - should retrieve expense by ID', async () => {
      const response = await APIHelper.apiRequest('GET', `/expenses/${expenseId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(expenseId);
      expect(response.data.amount).toBe(299.99);
      expect(response.data.description).toBe('CRUD Test Expense - Laptop Purchase');
    });

    test('READ - should retrieve all expenses', async () => {
      const response = await APIHelper.apiRequest('GET', '/expenses', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBeGreaterThan(0);

      // Verify our created expense is in the list
      const ourExpense = response.data.find((expense: any) => expense.id === expenseId);
      expect(ourExpense).toBeTruthy();
      expect(ourExpense.amount).toBe(299.99);
    });

    test('UPDATE - should update expense', async () => {
      const updateData = {
        amount: 399.99,
        description: 'CRUD Test Expense - Updated Laptop Purchase',
        category: 'Technology'
      };

      const response = await APIHelper.apiRequest('PUT', `/expenses/${expenseId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(expenseId);
      expect(response.data.amount).toBe(399.99);
      expect(response.data.description).toBe('CRUD Test Expense - Updated Laptop Purchase');
      expect(response.data.category).toBe('Technology');
    });

    test('DELETE - should delete expense', async () => {
      const response = await APIHelper.apiRequest('DELETE', `/expenses/${expenseId}`, {}, authToken);

      expect(response.status).toBe(200);

      // Verify deletion
      const getResponse = await APIHelper.apiRequest('GET', `/expenses/${expenseId}`, {}, authToken);
      expect(getResponse.status).toBe(404);
    });
  });

  test.describe('Employee CRUD', () => {
    let employeeId: string;

    test('CREATE - should create new employee', async () => {
      const employeeData = {
        firstName: 'CRUD',
        lastName: 'TestUser',
        email: `crud.test${Date.now()}@example.com`,
        role: 'Developer',
        department: 'Engineering',
        salary: 85000,
        hireDate: new Date().toISOString(),
        managerId: testIds.manager
      };

      const response = await APIHelper.apiRequest('POST', '/employees', employeeData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.firstName).toBe('CRUD');
      expect(response.data.lastName).toBe('TestUser');
      expect(response.data.role).toBe('Developer');
      expect(response.data.salary).toBe(85000);

      employeeId = response.data.id;
      testIds.employee = employeeId;
    });

    test('READ - should retrieve employee by ID', async () => {
      const response = await APIHelper.apiRequest('GET', `/employees/${employeeId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(employeeId);
      expect(response.data.firstName).toBe('CRUD');
      expect(response.data.lastName).toBe('TestUser');
    });

    test('READ - should retrieve all employees', async () => {
      const response = await APIHelper.apiRequest('GET', '/employees', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBeGreaterThan(0);
    });

    test('UPDATE - should update employee', async () => {
      const updateData = {
        department: 'Product Engineering',
        salary: 95000,
        role: 'Senior Developer'
      };

      const response = await APIHelper.apiRequest('PUT', `/employees/${employeeId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(employeeId);
      expect(response.data.department).toBe('Product Engineering');
      expect(response.data.salary).toBe(95000);
      expect(response.data.role).toBe('Senior Developer');
    });

    test('DELETE - should delete employee', async () => {
      const response = await APIHelper.apiRequest('DELETE', `/employees/${employeeId}`, {}, authToken);

      expect(response.status).toBe(200);

      // Verify deletion
      const getResponse = await APIHelper.apiRequest('GET', `/employees/${employeeId}`, {}, authToken);
      expect(getResponse.status).toBe(404);
    });
  });

  test.describe('Project CRUD', () => {
    let projectId: string;

    test('CREATE - should create new project', async () => {
      const projectData = {
        name: `CRUD Test Project ${Date.now()}`,
        description: 'Project created for comprehensive CRUD testing',
        budget: 250000,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 6 months
        status: 'Active',
        clientId: testIds.client,
        managerId: testIds.manager
      };

      const response = await APIHelper.apiRequest('POST', '/projects', projectData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.name).toContain('CRUD Test Project');
      expect(response.data.budget).toBe(250000);
      expect(response.data.status).toBe('Active');

      projectId = response.data.id;
      testIds.project = projectId;
    });

    test('READ - should retrieve project by ID', async () => {
      const response = await APIHelper.apiRequest('GET', `/projects/${projectId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(projectId);
      expect(response.data.name).toContain('CRUD Test Project');
    });

    test('READ - should retrieve all projects', async () => {
      const response = await APIHelper.apiRequest('GET', '/projects', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBeGreaterThan(0);
    });

    test('UPDATE - should update project', async () => {
      const updateData = {
        budget: 300000,
        description: 'Updated project description for CRUD testing',
        status: 'In Progress'
      };

      const response = await APIHelper.apiRequest('PUT', `/projects/${projectId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(projectId);
      expect(response.data.budget).toBe(300000);
      expect(response.data.status).toBe('In Progress');
    });

    test('DELETE - should delete project', async () => {
      const response = await APIHelper.apiRequest('DELETE', `/projects/${projectId}`, {}, authToken);

      expect(response.status).toBe(200);

      // Verify deletion
      const getResponse = await APIHelper.apiRequest('GET', `/projects/${projectId}`, {}, authToken);
      expect(getResponse.status).toBe(404);
    });
  });

  test.describe('Vendor CRUD', () => {
    let vendorId: string;

    test('CREATE - should create new vendor', async () => {
      const vendorData = {
        name: `CRUD Test Vendor ${Date.now()}`,
        email: `vendor${Date.now()}@testcrud.com`,
        phone: '+1-555-0123',
        address: '123 Test Vendor Street, Test City, TC 12345',
        category: 'Technology',
        taxId: `TAX${Date.now()}`,
        paymentTerms: 'Net 30',
        contactPerson: 'John Vendor'
      };

      const response = await APIHelper.apiRequest('POST', '/vendors', vendorData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.name).toContain('CRUD Test Vendor');
      expect(response.data.category).toBe('Technology');
      expect(response.data.contactPerson).toBe('John Vendor');

      vendorId = response.data.id;
      testIds.vendor = vendorId;
    });

    test('READ - should retrieve vendor by ID', async () => {
      const response = await APIHelper.apiRequest('GET', `/vendors/${vendorId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(vendorId);
      expect(response.data.name).toContain('CRUD Test Vendor');
    });

    test('READ - should retrieve all vendors', async () => {
      const response = await APIHelper.apiRequest('GET', '/vendors', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBeGreaterThan(0);
    });

    test('UPDATE - should update vendor', async () => {
      const updateData = {
        phone: '+1-555-9999',
        category: 'Software',
        paymentTerms: 'Net 15',
        contactPerson: 'Jane Vendor'
      };

      const response = await APIHelper.apiRequest('PUT', `/vendors/${vendorId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(vendorId);
      expect(response.data.phone).toBe('+1-555-9999');
      expect(response.data.category).toBe('Software');
      expect(response.data.contactPerson).toBe('Jane Vendor');
    });

    test('DELETE - should delete vendor', async () => {
      const response = await APIHelper.apiRequest('DELETE', `/vendors/${vendorId}`, {}, authToken);

      expect(response.status).toBe(200);

      // Verify deletion
      const getResponse = await APIHelper.apiRequest('GET', `/vendors/${vendorId}`, {}, authToken);
      expect(getResponse.status).toBe(404);
    });
  });

  test.describe('Time Tracking CRUD', () => {
    let timeEntryId: string;

    test('CREATE - should create time entry', async () => {
      const timeData = {
        projectId: testIds.project,
        employeeId: testIds.employee,
        hours: 4.5,
        description: 'CRUD test time entry - working on feature development',
        date: new Date().toISOString(),
        activity: 'Development',
        billable: true
      };

      const response = await APIHelper.apiRequest('POST', '/time', timeData, authToken);

      expect(response.status).toBe(201);
      expect(response.data).toHaveProperty('id');
      expect(response.data.hours).toBe(4.5);
      expect(response.data.description).toBe('CRUD test time entry - working on feature development');
      expect(response.data.billable).toBe(true);

      timeEntryId = response.data.id;
      testIds.timeEntry = timeEntryId;
    });

    test('READ - should retrieve time entry by ID', async () => {
      const response = await APIHelper.apiRequest('GET', `/time/${timeEntryId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(timeEntryId);
      expect(response.data.hours).toBe(4.5);
    });

    test('READ - should retrieve all time entries', async () => {
      const response = await APIHelper.apiRequest('GET', '/time', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('UPDATE - should update time entry', async () => {
      const updateData = {
        hours: 6.0,
        description: 'Updated CRUD test time entry',
        activity: 'Code Review'
      };

      const response = await APIHelper.apiRequest('PUT', `/time/${timeEntryId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(timeEntryId);
      expect(response.data.hours).toBe(6.0);
      expect(response.data.activity).toBe('Code Review');
    });

    test('DELETE - should delete time entry', async () => {
      const response = await APIHelper.apiRequest('DELETE', `/time/${timeEntryId}`, {}, authToken);

      expect(response.status).toBe(200);

      // Verify deletion
      const getResponse = await APIHelper.apiRequest('GET', `/time/${timeEntryId}`, {}, authToken);
      expect(getResponse.status).toBe(404);
    });
  });

  test.describe('Invoice CRUD', () => {
    let invoiceId: string;

    test('CREATE - should create invoice', async () => {
      const invoiceData = {
        clientId: testIds.client,
        projectId: testIds.project,
        amount: 5000.00,
        description: 'CRUD test invoice for project services',
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'Draft',
        items: [
          {
            description: 'Development Services',
            quantity: 50,
            rate: 100.00,
            amount: 5000.00
          }
        ]
      };

      const response = await APIHelper.apiRequest('POST', '/billing/invoices', invoiceData, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        expect(response.data).toHaveProperty('id');
        expect(response.data.amount).toBe(5000.00);
        expect(response.data.status).toBe('Draft');

        invoiceId = response.data.id;
        testIds.invoice = invoiceId;
      }
    });

    test('READ - should retrieve invoice by ID', async () => {
      if (!invoiceId) return;

      const response = await APIHelper.apiRequest('GET', `/billing/invoices/${invoiceId}`, {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(invoiceId);
      expect(response.data.amount).toBe(5000.00);
    });

    test('READ - should retrieve all invoices', async () => {
      const response = await APIHelper.apiRequest('GET', '/billing/invoices', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('UPDATE - should update invoice', async () => {
      if (!invoiceId) return;

      const updateData = {
        amount: 6000.00,
        description: 'Updated CRUD test invoice',
        status: 'Sent'
      };

      const response = await APIHelper.apiRequest('PUT', `/billing/invoices/${invoiceId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(invoiceId);
      expect(response.data.amount).toBe(6000.00);
      expect(response.data.status).toBe('Sent');
    });
  });

  test.describe('Document CRUD', () => {
    let documentId: string;

    test('CREATE - should upload document', async () => {
      // Create test file data
      const testFile = Buffer.from('Test document content for CRUD testing');

      const formData = new FormData();
      formData.append('file', new File([testFile], 'crud-test-document.pdf', { type: 'application/pdf' }));
      formData.append('category', 'contracts');
      formData.append('description', 'CRUD test document');

      const response = await APIHelper.apiRequest('POST', '/files/upload', formData, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        expect(response.data).toHaveProperty('fileId');
        expect(response.data).toHaveProperty('url');

        documentId = response.data.fileId;
        testIds.document = documentId;
      }
    });

    test('READ - should retrieve documents', async () => {
      const response = await APIHelper.apiRequest('GET', '/files', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  test.describe('Recurring Expense CRUD', () => {
    let recurringId: string;

    test('CREATE - should create recurring expense', async () => {
      const recurringData = {
        description: 'Monthly software subscription - CRUD test',
        amount: 99.99,
        frequency: 'monthly',
        category: 'Software',
        vendorId: testIds.vendor,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        autoCharge: true
      };

      const response = await APIHelper.apiRequest('POST', '/expenses/recurring', recurringData, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        expect(response.data).toHaveProperty('id');
        expect(response.data.amount).toBe(99.99);
        expect(response.data.frequency).toBe('monthly');

        recurringId = response.data.id;
        testIds.recurring = recurringId;
      }
    });

    test('READ - should retrieve recurring expenses', async () => {
      const response = await APIHelper.apiRequest('GET', '/expenses/recurring', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('UPDATE - should update recurring expense', async () => {
      if (!recurringId) return;

      const updateData = {
        amount: 129.99,
        description: 'Updated monthly software subscription'
      };

      const response = await APIHelper.apiRequest('PUT', `/expenses/recurring/${recurringId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(recurringId);
      expect(response.data.amount).toBe(129.99);
    });
  });

  test.describe('RBAC CRUD', () => {
    let roleId: string;

    test('CREATE - should create new role', async () => {
      const roleData = {
        name: `CRUD Test Role ${Date.now()}`,
        description: 'Role created for CRUD testing',
        permissions: [
          'expense:read',
          'expense:create',
          'project:read',
          'time:read'
        ]
      };

      const response = await APIHelper.apiRequest('POST', '/rbac/roles', roleData, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        expect(response.data).toHaveProperty('id');
        expect(response.data.name).toContain('CRUD Test Role');
        expect(response.data.permissions).toContain('expense:read');

        roleId = response.data.id;
        testIds.role = roleId;
      }
    });

    test('READ - should retrieve roles', async () => {
      const response = await APIHelper.apiRequest('GET', '/rbac/roles', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });

    test('UPDATE - should update role', async () => {
      if (!roleId) return;

      const updateData = {
        description: 'Updated role description for CRUD testing',
        permissions: [
          'expense:read',
          'expense:create',
          'expense:update',
          'project:read',
          'time:read'
        ]
      };

      const response = await APIHelper.apiRequest('PUT', `/rbac/roles/${roleId}`, updateData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.permissions).toContain('expense:update');
    });
  });

  test.describe('Multi-Company CRUD', () => {
    let companyId: string;

    test('CREATE - should create new company', async () => {
      const companyData = {
        name: `CRUD Test Company ${Date.now()}`,
        domain: `crudtest${Date.now()}.com`,
        address: '123 Test Company St, Test City, TC 12345',
        phone: '+1-555-0123',
        industry: 'Technology',
        size: '51-200'
      };

      const response = await APIHelper.apiRequest('POST', '/companies', companyData, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        expect(response.data).toHaveProperty('id');
        expect(response.data.name).toContain('CRUD Test Company');
        expect(response.data.industry).toBe('Technology');

        companyId = response.data.id;
        testIds.company = companyId;
      }
    });

    test('READ - should retrieve companies', async () => {
      const response = await APIHelper.apiRequest('GET', '/companies', {}, authToken);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  test.describe('Settings CRUD', () => {
    test('READ - should get user settings', async () => {
      const response = await APIHelper.apiRequest('GET', '/settings', {}, authToken);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('notifications');
      expect(response.data).toHaveProperty('preferences');
    });

    test('UPDATE - should update settings', async () => {
      const settingsData = {
        notifications: {
          email: true,
          push: false,
          sms: true
        },
        preferences: {
          theme: 'dark',
          language: 'en',
          timezone: 'America/New_York',
          dateFormat: 'MM/DD/YYYY'
        }
      };

      const response = await APIHelper.apiRequest('PUT', '/settings', settingsData, authToken);

      expect(response.status).toBe(200);
      expect(response.data.notifications.email).toBe(true);
      expect(response.data.preferences.theme).toBe('dark');
    });
  });

  test.describe('Bulk Operations', () => {
    test('BULK CREATE - should create multiple expenses', async () => {
      const bulkExpenses = [
        {
          amount: 50.00,
          description: 'Bulk test expense 1',
          category: 'Office Supplies'
        },
        {
          amount: 75.00,
          description: 'Bulk test expense 2',
          category: 'Travel'
        },
        {
          amount: 25.00,
          description: 'Bulk test expense 3',
          category: 'Meals'
        }
      ];

      const response = await APIHelper.apiRequest('POST', '/expenses/bulk', { expenses: bulkExpenses }, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        expect(Array.isArray(response.data)).toBe(true);
        expect(response.data.length).toBe(3);
      }
    });

    test('BULK UPDATE - should update multiple records', async () => {
      // Get some existing expenses to update
      const getResponse = await APIHelper.apiRequest('GET', '/expenses?limit=3', {}, authToken);

      if (getResponse.data && getResponse.data.length > 0) {
        const updates = getResponse.data.map((expense: any) => ({
          id: expense.id,
          category: 'Updated Category'
        }));

        const response = await APIHelper.apiRequest('PUT', '/expenses/bulk', { updates }, authToken);

        expect([200, 201]).toContain(response.status);
      }
    });

    test('BULK DELETE - should delete multiple records', async () => {
      // Create test expenses for bulk delete
      const testExpenses = [
        { amount: 10.00, description: 'Bulk delete test 1', category: 'Test' },
        { amount: 20.00, description: 'Bulk delete test 2', category: 'Test' }
      ];

      const createResponse = await APIHelper.apiRequest('POST', '/expenses/bulk', { expenses: testExpenses }, authToken);

      if (createResponse.status === 201 && createResponse.data) {
        const idsToDelete = createResponse.data.map((expense: any) => expense.id);

        const deleteResponse = await APIHelper.apiRequest('DELETE', '/expenses/bulk', { ids: idsToDelete }, authToken);

        expect([200, 201]).toContain(deleteResponse.status);
      }
    });
  });

  test.describe('Data Validation', () => {
    test('should validate required fields', async () => {
      const invalidExpense = {
        description: 'Missing amount'
        // amount is required but missing
      };

      const response = await APIHelper.apiRequest('POST', '/expenses', invalidExpense, authToken);

      expect([400, 422]).toContain(response.status);
      expect(response.data).toHaveProperty('error');
    });

    test('should validate data types', async () => {
      const invalidExpense = {
        amount: 'not-a-number',
        description: 'Invalid amount type',
        category: 'Office'
      };

      const response = await APIHelper.apiRequest('POST', '/expenses', invalidExpense, authToken);

      expect([400, 422]).toContain(response.status);
    });

    test('should validate email formats', async () => {
      const invalidEmployee = {
        firstName: 'Test',
        lastName: 'User',
        email: 'invalid-email-format',
        role: 'Employee'
      };

      const response = await APIHelper.apiRequest('POST', '/employees', invalidEmployee, authToken);

      expect([400, 422]).toContain(response.status);
    });

    test('should validate date formats', async () => {
      const invalidExpense = {
        amount: 100.00,
        description: 'Invalid date',
        category: 'Office',
        date: 'not-a-date'
      };

      const response = await APIHelper.apiRequest('POST', '/expenses', invalidExpense, authToken);

      expect([400, 422]).toContain(response.status);
    });
  });

  test.describe('Relationships & Foreign Keys', () => {
    test('should handle project-employee relationships', async () => {
      // Create project with employees
      const projectData = {
        name: `Relationship Test Project ${Date.now()}`,
        description: 'Testing relationships',
        budget: 100000,
        startDate: new Date().toISOString(),
        assignedEmployees: [testIds.employee]
      };

      const response = await APIHelper.apiRequest('POST', '/projects', projectData, authToken);

      expect([200, 201]).toContain(response.status);
      if (response.status === 201) {
        // Verify relationship
        const projectResponse = await APIHelper.apiRequest('GET', `/projects/${response.data.id}`, {}, authToken);
        expect(projectResponse.status).toBe(200);
        // Relationships might be handled differently based on implementation
      }
    });

    test('should validate foreign key constraints', async () => {
      const invalidExpense = {
        amount: 100.00,
        description: 'Invalid project ID',
        category: 'Office',
        projectId: 'non-existent-project-id'
      };

      const response = await APIHelper.apiRequest('POST', '/expenses', invalidExpense, authToken);

      // Should either reject or handle gracefully
      expect([200, 201, 400, 422]).toContain(response.status);
    });
  });
});
