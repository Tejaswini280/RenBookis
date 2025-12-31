import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

// Test data for different user roles
const testUsers = {
  superAdmin: { email: 'superadmin@renbooks.com', password: 'password123' },
  admin: { email: 'admin@renbooks.com', password: 'password123' },
  manager: { email: 'manager@renbooks.com', password: 'password123' },
  employee: { email: 'employee@renbooks.com', password: 'password123' }
};

// Test data for entities
const testData = {
  expense: {
    description: 'Test Expense',
    amount: '100.00',
    currency: 'INR',
    date: new Date().toISOString().split('T')[0],
    category: 'Travel',
    status: 'PENDING'
  },
  employee: {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@test.com',
    phone: '+91-9876543210',
    role: 'EMPLOYEE',
    salary: '50000',
    currency: 'INR'
  },
  project: {
    name: 'Test Project',
    description: 'A test project for CRUD testing',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    budget: '100000',
    currency: 'INR',
    status: 'ACTIVE'
  },
  client: {
    name: 'Test Client',
    email: 'client@test.com',
    phone: '+91-9876543211',
    address: '123 Test Street, Test City'
  },
  timeEntry: {
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '17:00',
    hours: '8',
    description: 'Test time entry'
  }
};

test.describe('RenBooks CRUD Sweeper Tests', () => {
  let authToken: string;
  let companyId: string;
  const createdEntities: any = {};

  test.beforeAll(async ({ request }) => {
    // Login to get auth token
    const response = await request.post('/auth/login', {
      data: testUsers.admin
    });
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    authToken = data.token;
    companyId = data.user.companyId;
  });

  test.afterAll(async () => {
    // Save created entities for cleanup
    const dbDumpPath = path.join(__dirname, '../db-dumps/crud_test_entities.json');
    fs.writeFileSync(dbDumpPath, JSON.stringify(createdEntities, null, 2));
  });

  test.describe('Expense CRUD Operations', () => {
    test('should create expense', async ({ request }) => {
      const response = await request.post('/expenses', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          ...testData.expense,
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const expense = await response.json();
      createdEntities.expenses = createdEntities.expenses || [];
      createdEntities.expenses.push(expense);
      expect(expense.description).toBe(testData.expense.description);
      expect(expense.amount).toBe(testData.expense.amount);
    });

    test('should read expense', async ({ request }) => {
      const expenseId = createdEntities.expenses[0].id;
      const response = await request.get(`/expenses/${expenseId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const expense = await response.json();
      expect(expense.id).toBe(expenseId);
    });

    test('should list expenses', async ({ request }) => {
      const response = await request.get('/expenses', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const expenses = await response.json();
      expect(Array.isArray(expenses)).toBeTruthy();
      expect(expenses.length).toBeGreaterThan(0);
    });

    test('should update expense', async ({ request }) => {
      const expenseId = createdEntities.expenses[0].id;
      const updateData = { description: 'Updated Test Expense' };
      const response = await request.put(`/expenses/${expenseId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const expense = await response.json();
      expect(expense.description).toBe(updateData.description);
    });

    test('should delete expense', async ({ request }) => {
      const expenseId = createdEntities.expenses[0].id;
      const response = await request.delete(`/expenses/${expenseId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Employee CRUD Operations', () => {
    test('should create employee', async ({ request }) => {
      const response = await request.post('/employees', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          ...testData.employee,
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const employee = await response.json();
      createdEntities.employees = createdEntities.employees || [];
      createdEntities.employees.push(employee);
      expect(employee.firstName).toBe(testData.employee.firstName);
      expect(employee.email).toBe(testData.employee.email);
    });

    test('should read employee', async ({ request }) => {
      const employeeId = createdEntities.employees[0].id;
      const response = await request.get(`/employees/${employeeId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const employee = await response.json();
      expect(employee.id).toBe(employeeId);
    });

    test('should list employees', async ({ request }) => {
      const response = await request.get('/employees', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const employees = await response.json();
      expect(Array.isArray(employees)).toBeTruthy();
      expect(employees.length).toBeGreaterThan(0);
    });

    test('should update employee', async ({ request }) => {
      const employeeId = createdEntities.employees[0].id;
      const updateData = { firstName: 'Jane' };
      const response = await request.put(`/employees/${employeeId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const employee = await response.json();
      expect(employee.firstName).toBe(updateData.firstName);
    });

    test('should delete employee', async ({ request }) => {
      const employeeId = createdEntities.employees[0].id;
      const response = await request.delete(`/employees/${employeeId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Project CRUD Operations', () => {
    test('should create project', async ({ request }) => {
      const response = await request.post('/projects', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          ...testData.project,
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const project = await response.json();
      createdEntities.projects = createdEntities.projects || [];
      createdEntities.projects.push(project);
      expect(project.name).toBe(testData.project.name);
      expect(project.budget).toBe(testData.project.budget);
    });

    test('should read project', async ({ request }) => {
      const projectId = createdEntities.projects[0].id;
      const response = await request.get(`/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const project = await response.json();
      expect(project.id).toBe(projectId);
    });

    test('should list projects', async ({ request }) => {
      const response = await request.get('/projects', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const projects = await response.json();
      expect(Array.isArray(projects)).toBeTruthy();
      expect(projects.length).toBeGreaterThan(0);
    });

    test('should update project', async ({ request }) => {
      const projectId = createdEntities.projects[0].id;
      const updateData = { name: 'Updated Test Project' };
      const response = await request.put(`/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const project = await response.json();
      expect(project.name).toBe(updateData.name);
    });

    test('should delete project', async ({ request }) => {
      const projectId = createdEntities.projects[0].id;
      const response = await request.delete(`/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Client CRUD Operations', () => {
    test('should create client', async ({ request }) => {
      const response = await request.post('/billing/clients', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          ...testData.client,
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const client = await response.json();
      createdEntities.clients = createdEntities.clients || [];
      createdEntities.clients.push(client);
      expect(client.name).toBe(testData.client.name);
      expect(client.email).toBe(testData.client.email);
    });

    test('should read client', async ({ request }) => {
      const clientId = createdEntities.clients[0].id;
      const response = await request.get(`/billing/clients/${clientId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const client = await response.json();
      expect(client.id).toBe(clientId);
    });

    test('should list clients', async ({ request }) => {
      const response = await request.get('/billing/clients', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const clients = await response.json();
      expect(Array.isArray(clients)).toBeTruthy();
      expect(clients.length).toBeGreaterThan(0);
    });

    test('should update client', async ({ request }) => {
      const clientId = createdEntities.clients[0].id;
      const updateData = { name: 'Updated Test Client' };
      const response = await request.put(`/billing/clients/${clientId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const client = await response.json();
      expect(client.name).toBe(updateData.name);
    });

    test('should delete client', async ({ request }) => {
      const clientId = createdEntities.clients[0].id;
      const response = await request.delete(`/billing/clients/${clientId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Time Entry CRUD Operations', () => {
    test('should create time entry', async ({ request }) => {
      const response = await request.post('/time', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          ...testData.timeEntry,
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const timeEntry = await response.json();
      createdEntities.timeEntries = createdEntities.timeEntries || [];
      createdEntities.timeEntries.push(timeEntry);
      expect(timeEntry.hours).toBe(testData.timeEntry.hours);
      expect(timeEntry.description).toBe(testData.timeEntry.description);
    });

    test('should read time entry', async ({ request }) => {
      const timeEntryId = createdEntities.timeEntries[0].id;
      const response = await request.get(`/time/${timeEntryId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const timeEntry = await response.json();
      expect(timeEntry.id).toBe(timeEntryId);
    });

    test('should list time entries', async ({ request }) => {
      const response = await request.get('/time', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const timeEntries = await response.json();
      expect(Array.isArray(timeEntries)).toBeTruthy();
      expect(timeEntries.length).toBeGreaterThan(0);
    });

    test('should update time entry', async ({ request }) => {
      const timeEntryId = createdEntities.timeEntries[0].id;
      const updateData = { description: 'Updated Test Time Entry' };
      const response = await request.put(`/time/${timeEntryId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const timeEntry = await response.json();
      expect(timeEntry.description).toBe(updateData.description);
    });

    test('should delete time entry', async ({ request }) => {
      const timeEntryId = createdEntities.timeEntries[0].id;
      const response = await request.delete(`/time/${timeEntryId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Category CRUD Operations', () => {
    test('should create category', async ({ request }) => {
      const response = await request.post('/expenses/categories', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          name: 'Test Category',
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const category = await response.json();
      createdEntities.categories = createdEntities.categories || [];
      createdEntities.categories.push(category);
      expect(category.name).toBe('Test Category');
    });

    test('should list categories', async ({ request }) => {
      const response = await request.get('/expenses/categories', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const categories = await response.json();
      expect(Array.isArray(categories)).toBeTruthy();
      expect(categories.length).toBeGreaterThan(0);
    });

    test('should delete category', async ({ request }) => {
      const categoryId = createdEntities.categories[0].id;
      const response = await request.delete(`/expenses/categories/${categoryId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Invoice CRUD Operations', () => {
    test('should create invoice', async ({ request }) => {
      const response = await request.post('/billing/invoices', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          clientId: createdEntities.clients[0].id,
          invoiceNumber: 'INV-001',
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          items: [
            {
              description: 'Test Item',
              quantity: 1,
              unitPrice: 100,
              amount: 100
            }
          ],
          subtotal: 100,
          taxAmount: 18,
          total: 118,
          currency: 'INR',
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const invoice = await response.json();
      createdEntities.invoices = createdEntities.invoices || [];
      createdEntities.invoices.push(invoice);
      expect(invoice.invoiceNumber).toBe('INV-001');
      expect(invoice.total).toBe(118);
    });

    test('should read invoice', async ({ request }) => {
      const invoiceId = createdEntities.invoices[0].id;
      const response = await request.get(`/billing/invoices/${invoiceId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const invoice = await response.json();
      expect(invoice.id).toBe(invoiceId);
    });

    test('should list invoices', async ({ request }) => {
      const response = await request.get('/billing/invoices', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const invoices = await response.json();
      expect(Array.isArray(invoices)).toBeTruthy();
      expect(invoices.length).toBeGreaterThan(0);
    });

    test('should update invoice', async ({ request }) => {
      const invoiceId = createdEntities.invoices[0].id;
      const updateData = { invoiceNumber: 'INV-001-UPDATED' };
      const response = await request.put(`/billing/invoices/${invoiceId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const invoice = await response.json();
      expect(invoice.invoiceNumber).toBe(updateData.invoiceNumber);
    });

    test('should delete invoice', async ({ request }) => {
      const invoiceId = createdEntities.invoices[0].id;
      const response = await request.delete(`/billing/invoices/${invoiceId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Payroll CRUD Operations', () => {
    test('should create payroll', async ({ request }) => {
      const response = await request.post('/employees/payroll', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          employeeId: createdEntities.employees[0].id,
          month: new Date().getMonth() + 1,
          year: new Date().getFullYear(),
          basicSalary: 50000,
          allowances: 10000,
          deductions: 5000,
          netPay: 55000,
          currency: 'INR',
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const payroll = await response.json();
      createdEntities.payrolls = createdEntities.payrolls || [];
      createdEntities.payrolls.push(payroll);
      expect(payroll.netPay).toBe(55000);
    });

    test('should read payroll', async ({ request }) => {
      const payrollId = createdEntities.payrolls[0].id;
      const response = await request.get(`/employees/payroll/${payrollId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const payroll = await response.json();
      expect(payroll.id).toBe(payrollId);
    });

    test('should list payrolls', async ({ request }) => {
      const response = await request.get('/employees/payroll', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const payrolls = await response.json();
      expect(Array.isArray(payrolls)).toBeTruthy();
      expect(payrolls.length).toBeGreaterThan(0);
    });

    test('should update payroll', async ({ request }) => {
      const payrollId = createdEntities.payrolls[0].id;
      const updateData = { netPay: 60000 };
      const response = await request.put(`/employees/payroll/${payrollId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const payroll = await response.json();
      expect(payroll.netPay).toBe(updateData.netPay);
    });

    test('should delete payroll', async ({ request }) => {
      const payrollId = createdEntities.payrolls[0].id;
      const response = await request.delete(`/employees/payroll/${payrollId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Leave Request CRUD Operations', () => {
    test('should create leave request', async ({ request }) => {
      const response = await request.post('/employees/leave', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          employeeId: createdEntities.employees[0].id,
          startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          endDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          type: 'ANNUAL',
          reason: 'Test leave request',
          status: 'PENDING',
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const leaveRequest = await response.json();
      createdEntities.leaveRequests = createdEntities.leaveRequests || [];
      createdEntities.leaveRequests.push(leaveRequest);
      expect(leaveRequest.type).toBe('ANNUAL');
      expect(leaveRequest.status).toBe('PENDING');
    });

    test('should read leave request', async ({ request }) => {
      const leaveRequestId = createdEntities.leaveRequests[0].id;
      const response = await request.get(`/employees/leave/${leaveRequestId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const leaveRequest = await response.json();
      expect(leaveRequest.id).toBe(leaveRequestId);
    });

    test('should list leave requests', async ({ request }) => {
      const response = await request.get('/employees/leave', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const leaveRequests = await response.json();
      expect(Array.isArray(leaveRequests)).toBeTruthy();
      expect(leaveRequests.length).toBeGreaterThan(0);
    });

    test('should update leave request', async ({ request }) => {
      const leaveRequestId = createdEntities.leaveRequests[0].id;
      const updateData = { status: 'APPROVED' };
      const response = await request.put(`/employees/leave/${leaveRequestId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const leaveRequest = await response.json();
      expect(leaveRequest.status).toBe(updateData.status);
    });

    test('should delete leave request', async ({ request }) => {
      const leaveRequestId = createdEntities.leaveRequests[0].id;
      const response = await request.delete(`/employees/leave/${leaveRequestId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Project Assignment CRUD Operations', () => {
    test('should create project assignment', async ({ request }) => {
      const response = await request.post('/projects/assignments', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          projectId: createdEntities.projects[0].id,
          employeeId: createdEntities.employees[0].id,
          role: 'DEVELOPER',
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          companyId
        }
      });
      expect(response.ok()).toBeTruthy();
      const assignment = await response.json();
      createdEntities.assignments = createdEntities.assignments || [];
      createdEntities.assignments.push(assignment);
      expect(assignment.role).toBe('DEVELOPER');
    });

    test('should read project assignment', async ({ request }) => {
      const assignmentId = createdEntities.assignments[0].id;
      const response = await request.get(`/projects/assignments/${assignmentId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const assignment = await response.json();
      expect(assignment.id).toBe(assignmentId);
    });

    test('should list project assignments', async ({ request }) => {
      const response = await request.get('/projects/assignments', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
      const assignments = await response.json();
      expect(Array.isArray(assignments)).toBeTruthy();
      expect(assignments.length).toBeGreaterThan(0);
    });

    test('should update project assignment', async ({ request }) => {
      const assignmentId = createdEntities.assignments[0].id;
      const updateData = { role: 'SENIOR_DEVELOPER' };
      const response = await request.put(`/projects/assignments/${assignmentId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: updateData
      });
      expect(response.ok()).toBeTruthy();
      const assignment = await response.json();
      expect(assignment.role).toBe(updateData.role);
    });

    test('should delete project assignment', async ({ request }) => {
      const assignmentId = createdEntities.assignments[0].id;
      const response = await request.delete(`/projects/assignments/${assignmentId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.ok()).toBeTruthy();
    });
  });

  test.describe('Data Integrity Validation', () => {
    test('should maintain referential integrity after CRUD operations', async () => {
      // This test would run SQL assertions to verify data integrity
      // For now, we'll just verify that our created entities are properly linked
      expect(createdEntities.invoices?.[0]?.clientId).toBe(createdEntities.clients?.[0]?.id);
      expect(createdEntities.payrolls?.[0]?.employeeId).toBe(createdEntities.employees?.[0]?.id);
      expect(createdEntities.leaveRequests?.[0]?.employeeId).toBe(createdEntities.employees?.[0]?.id);
      expect(createdEntities.assignments?.[0]?.projectId).toBe(createdEntities.projects?.[0]?.id);
      expect(createdEntities.assignments?.[0]?.employeeId).toBe(createdEntities.employees?.[0]?.id);
    });

    test('should handle concurrent CRUD operations', async ({ request }) => {
      // Test concurrent creation of the same entity
      const promises = Array(3).fill(null).map(() =>
        request.post('/expenses', {
          headers: { Authorization: `Bearer ${authToken}` },
          data: {
            ...testData.expense,
            description: `Concurrent Test ${Date.now()}`,
            companyId
          }
        })
      );
      
      const responses = await Promise.all(promises);
      const successCount = responses.filter(r => r.ok()).length;
      expect(successCount).toBeGreaterThan(0);
    });

    test('should handle invalid data gracefully', async ({ request }) => {
      // Test with invalid data
      const response = await request.post('/expenses', {
        headers: { Authorization: `Bearer ${authToken}` },
        data: {
          description: '',
          amount: 'invalid',
          companyId
        }
      });
      expect(response.status()).toBe(400);
    });
  });
});
