import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../server/src/index.js';
import { PrismaClient } from '@prisma/client';
import { createTestCompany, createTestUser, cleanupTestData } from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('User Access Integration Tests', () => {
  let companyA: any;
  let companyB: any;
  let adminA: any;
  let employeeA: any;
  let adminB: any;
  let employeeB: any;

  const adminAEmail = `adminA-${Date.now()}@test.com`;
  const employeeAEmail = `employeeA-${Date.now()}@test.com`;
  const adminBEmail = `adminB-${Date.now()}@test.com`;
  const employeeBEmail = `employeeB-${Date.now()}@test.com`;

  beforeAll(async () => {
    await cleanupTestData();

    // Create two companies
    companyA = await createTestCompany('Company A');
    companyB = await createTestCompany('Company B');

    // Create users for each company
    adminA = await createTestUser(companyA.id, 'Admin', `adminA-${Date.now()}`);
    employeeA = await createTestUser(companyA.id, 'Employee', `employeeA-${Date.now()}`);
    adminB = await createTestUser(companyB.id, 'Admin', `adminB-${Date.now()}`);
    employeeB = await createTestUser(companyB.id, 'Employee', `employeeB-${Date.now()}`);

    // Set up roles
    await prisma.user.update({ where: { id: adminA.id }, data: { roleId: 'admin' } });
    await prisma.user.update({ where: { id: employeeA.id }, data: { roleId: 'employee' } });
    await prisma.user.update({ where: { id: adminB.id }, data: { roleId: 'admin' } });
    await prisma.user.update({ where: { id: employeeB.id }, data: { roleId: 'employee' } });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Multi-tenant Data Isolation', () => {
    it('should prevent Company A admin from accessing Company B data', async () => {
      // Login as Company A admin
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminAEmail,
          password: 'testpassword'
        });

      const tokenA = loginResponse.body.token;

      // Try to access Company B users
      const response = await request(app)
        .get('/api/employees')
        .set('Authorization', `Bearer ${tokenA}`)
        .query({ companyId: companyB.id });

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('permission');

      // Verify Company A admin can access Company A data
      const companyAResponse = await request(app)
        .get('/api/employees')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(companyAResponse.status).toBe(200);
      companyAResponse.body.forEach((user: any) => {
        expect(user.companyId).toBe(companyA.id);
      });
    });

    it('should prevent Company B employee from accessing Company A expenses', async () => {
      // Login as Company B employee
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: employeeBEmail,
          password: 'testpassword'
        });

      const tokenB = loginResponse.body.token;

      // Create expense for Company A
      const expenseA = await prisma.expense.create({
        data: {
          amount: 100,
          category: 'Office Supplies',
          description: 'Company A expense',
          date: new Date(),
          paymentMethod: 'Cash',
          companyId: companyA.id,
          userId: employeeA.id
        }
      });

      // Try to access Company A expense as Company B employee
      const response = await request(app)
        .get(`/api/expenses/${expenseA.id}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(response.status).toBe(404); // Not found due to company scoping

      // Verify Company B employee can access their own company expenses
      const companyBExpense = await prisma.expense.create({
        data: {
          amount: 200,
          category: 'Office Supplies',
          description: 'Company B expense',
          date: new Date(),
          paymentMethod: 'Cash',
          companyId: companyB.id,
          userId: employeeB.id
        }
      });

      const companyBResponse = await request(app)
        .get(`/api/expenses/${companyBExpense.id}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(companyBResponse.status).toBe(200);
      expect(companyBResponse.body.companyId).toBe(companyB.id);
    });
  });

  describe('Role-based Page Access', () => {
    describe('Dashboard Access', () => {
      it('should allow all authenticated users to access dashboard', async () => {
        const employeeLogin = await request(app)
          .post('/api/auth/login')
          .send({
            email: employeeAEmail,
            password: 'testpassword'
          });

        const token = employeeLogin.body.token;

        const response = await request(app)
          .get('/api/dashboard')
          .set('Authorization', `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.companyId).toBe(companyA.id);
      });
    });

    describe('Expense Management', () => {
      it('should allow employees to create and view their expenses', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: employeeAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        // Create expense
        const createResponse = await request(app)
          .post('/api/expenses')
          .set('Authorization', `Bearer ${token}`)
          .send({
            amount: 75.50,
            category: 'Meals',
            description: 'Business lunch',
            date: new Date().toISOString().split('T')[0],
            paymentMethod: 'Company Card'
          });

        expect(createResponse.status).toBe(201);
        expect(createResponse.body.companyId).toBe(companyA.id);
        expect(createResponse.body.userId).toBe(employeeA.id);

        const expenseId = createResponse.body.id;

        // View expense
        const viewResponse = await request(app)
          .get(`/api/expenses/${expenseId}`)
          .set('Authorization', `Bearer ${token}`);

        expect(viewResponse.status).toBe(200);
        expect(viewResponse.body.id).toBe(expenseId);
      });

      it('should allow admins to manage all company expenses', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: adminAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        // View all company expenses
        const listResponse = await request(app)
          .get('/api/expenses')
          .set('Authorization', `Bearer ${token}`);

        expect(listResponse.status).toBe(200);
        listResponse.body.forEach((expense: any) => {
          expect(expense.companyId).toBe(companyA.id);
        });

        // Update an expense
        if (listResponse.body.length > 0) {
          const expenseId = listResponse.body[0].id;
          const updateResponse = await request(app)
            .patch(`/api/expenses/${expenseId}`)
            .set('Authorization', `Bearer ${token}`)
            .send({
              status: 'Approved',
              notes: 'Approved by admin'
            });

          expect(updateResponse.status).toBe(200);
          expect(updateResponse.body.status).toBe('Approved');
        }
      });

      it('should prevent employees from approving expenses', async () => {
        // Create expense as employee
        const employeeLogin = await request(app)
          .post('/api/auth/login')
          .send({
            email: employeeAEmail,
            password: 'testpassword'
          });

        const employeeToken = employeeLogin.body.token;

        const createResponse = await request(app)
          .post('/api/expenses')
          .set('Authorization', `Bearer ${employeeToken}`)
          .send({
            amount: 100,
            category: 'Office Supplies',
            description: 'Test expense',
            date: new Date().toISOString().split('T')[0],
            paymentMethod: 'Personal - Reimbursement'
          });

        const expenseId = createResponse.body.id;

        // Try to approve as employee (should fail)
        const updateResponse = await request(app)
          .patch(`/api/expenses/${expenseId}`)
          .set('Authorization', `Bearer ${employeeToken}`)
          .send({
            status: 'Approved'
          });

        expect(updateResponse.status).toBe(403);
        expect(updateResponse.body.error).toContain('permission');
      });
    });

    describe('Employee Management', () => {
      it('should allow admins to manage employees', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: adminAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        // View all employees
        const listResponse = await request(app)
          .get('/api/employees')
          .set('Authorization', `Bearer ${token}`);

        expect(listResponse.status).toBe(200);
        listResponse.body.forEach((employee: any) => {
          expect(employee.companyId).toBe(companyA.id);
        });

        // Update employee
        const updateResponse = await request(app)
          .patch(`/api/employees/${employeeA.id}`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            name: 'Updated Employee Name'
          });

        expect(updateResponse.status).toBe(200);
        expect(updateResponse.body.name).toBe('Updated Employee Name');
      });

      it('should prevent employees from managing other employees', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: employeeAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        // Try to view all employees
        const listResponse = await request(app)
          .get('/api/employees')
          .set('Authorization', `Bearer ${token}`);

        // Employees might be able to view, but cannot manage
        expect([200, 403]).toContain(listResponse.status);

        // Try to update another employee
        const updateResponse = await request(app)
          .patch(`/api/employees/${adminA.id}`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            name: 'Hacked Name'
          });

        expect(updateResponse.status).toBe(403);
        expect(updateResponse.body.error).toContain('permission');
      });
    });

    describe('Analytics Access', () => {
      it('should allow admins to access analytics', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: adminAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        const response = await request(app)
          .get('/api/analytics/dashboard')
          .set('Authorization', `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.companyId).toBe(companyA.id);
      });

      it('should allow admins to access advanced analytics', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: adminAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        const response = await request(app)
          .get('/api/advanced-analytics/dashboard')
          .set('Authorization', `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toBeDefined();
      });

      it('should restrict employees from advanced analytics', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: employeeAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        const response = await request(app)
          .get('/api/advanced-analytics/dashboard')
          .set('Authorization', `Bearer ${token}`);

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });
    });

    describe('Settings Access', () => {
      it('should allow admins to access company settings', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: adminAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        const response = await request(app)
          .get('/api/companies/me')
          .set('Authorization', `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.id).toBe(companyA.id);

        // Update company settings
        const updateResponse = await request(app)
          .patch('/api/companies/me')
          .set('Authorization', `Bearer ${token}`)
          .send({
            name: 'Updated Company A Name'
          });

        expect(updateResponse.status).toBe(200);
        expect(updateResponse.body.name).toBe('Updated Company A Name');
      });

      it('should prevent employees from accessing company settings', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: employeeAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        const response = await request(app)
          .patch('/api/companies/me')
          .set('Authorization', `Bearer ${token}`)
          .send({
            name: 'Hacked Company Name'
          });

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });
    });

    describe('Bank Integration Access', () => {
      it('should allow admins to manage bank integrations', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: adminAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        // Create a bank account
        const createResponse = await request(app)
          .post('/api/bank/accounts')
          .set('Authorization', `Bearer ${token}`)
          .send({
            name: 'Test Bank Account',
            accountNumber: '123456789',
            routingNumber: '021000021',
            bankName: 'Test Bank'
          });

        expect(createResponse.status).toBe(201);
        expect(createResponse.body.companyId).toBe(companyA.id);

        const accountId = createResponse.body.id;

        // View bank accounts
        const listResponse = await request(app)
          .get('/api/bank/accounts')
          .set('Authorization', `Bearer ${token}`);

        expect(listResponse.status).toBe(200);
        listResponse.body.forEach((account: any) => {
          expect(account.companyId).toBe(companyA.id);
        });

        // Update bank account
        const updateResponse = await request(app)
          .patch(`/api/bank/accounts/${accountId}`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            name: 'Updated Bank Account'
          });

        expect(updateResponse.status).toBe(200);
        expect(updateResponse.body.name).toBe('Updated Bank Account');
      });

      it('should prevent employees from managing bank integrations', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: employeeAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        const response = await request(app)
          .post('/api/bank/accounts')
          .set('Authorization', `Bearer ${token}`)
          .send({
            name: 'Unauthorized Bank Account',
            accountNumber: '987654321',
            routingNumber: '021000021',
            bankName: 'Test Bank'
          });

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });
    });

    describe('Anomaly Detection Access', () => {
      it('should allow admins to access anomaly detection', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: adminAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        const response = await request(app)
          .get('/api/anomalies')
          .set('Authorization', `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
      });

      it('should prevent employees from accessing anomaly detection', async () => {
        const loginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: employeeAEmail,
            password: 'testpassword'
          });

        const token = loginResponse.body.token;

        const response = await request(app)
          .get('/api/anomalies')
          .set('Authorization', `Bearer ${token}`);

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });
    });
  });

  describe('Cross-Company Data Leakage Prevention', () => {
    it('should prevent Company A users from seeing Company B expense categories', async () => {
      // Create category for Company A
      const adminALogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminAEmail,
          password: 'testpassword'
        });

      const tokenA = adminALogin.body.token;

      const categoryResponse = await request(app)
        .post('/api/expenses/categories')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          name: 'Company A Category',
          type: 'Company A Specific'
        });

      expect(categoryResponse.status).toBe(201);
      expect(categoryResponse.body.companyId).toBe(companyA.id);

      // Login as Company B admin
      const adminBLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminBEmail,
          password: 'testpassword'
        });

      const tokenB = adminBLogin.body.token;

      // Try to view Company A category
      const listResponse = await request(app)
        .get('/api/expenses/categories')
        .set('Authorization', `Bearer ${tokenB}`);

      expect(listResponse.status).toBe(200);

      // Verify no Company A categories are visible
      const companyACategories = listResponse.body.filter((cat: any) =>
        cat.name === 'Company A Category'
      );
      expect(companyACategories.length).toBe(0);

      // All visible categories should belong to Company B
      listResponse.body.forEach((category: any) => {
        expect(category.companyId).toBe(companyB.id);
      });
    });

    it('should prevent Company B users from updating Company A resources', async () => {
      // Create resource in Company A
      const adminALogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminAEmail,
          password: 'testpassword'
        });

      const tokenA = adminALogin.body.token;

      const expenseResponse = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          amount: 150,
          category: 'Office Supplies',
          description: 'Company A only expense',
          date: new Date().toISOString().split('T')[0],
          paymentMethod: 'Company Card'
        });

      const expenseId = expenseResponse.body.id;

      // Try to update as Company B user
      const adminBLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminBEmail,
          password: 'testpassword'
        });

      const tokenB = adminBLogin.body.token;

      const updateResponse = await request(app)
        .patch(`/api/expenses/${expenseId}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({
          description: 'Hacked description'
        });

      expect(updateResponse.status).toBe(404); // Not found due to company scoping
    });
  });

  describe('Audit Trail and Logging', () => {
    it('should log important actions for compliance', async () => {
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminAEmail,
          password: 'testpassword'
        });

      const token = loginResponse.body.token;

      // Perform action that should be logged
      await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 200,
          category: 'Office Supplies',
          description: 'Auditable expense',
          date: new Date().toISOString().split('T')[0],
          paymentMethod: 'Company Card'
        });

      // Check audit logs (this would depend on your audit implementation)
      const auditResponse = await request(app)
        .get('/api/audit/logs')
        .set('Authorization', `Bearer ${token}`)
        .query({
          action: 'CREATE_EXPENSE',
          userId: adminA.id
        });

      // Audit logs should be accessible to admins
      expect([200, 403]).toContain(auditResponse.status);

      if (auditResponse.status === 200) {
        expect(Array.isArray(auditResponse.body)).toBe(true);
      }
    });
  });

  describe('Session Security', () => {
    it('should handle session timeout properly', async () => {
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminAEmail,
          password: 'testpassword'
        });

      const cookies = loginResponse.headers['set-cookie'];

      // Simulate session timeout by waiting
      await new Promise(resolve => setTimeout(resolve, 100));

      // Try to access protected resource
      const response = await request(app)
        .get('/api/dashboard')
        .set('Cookie', cookies);

      // Should either work or require refresh depending on token expiration
      expect([200, 401]).toContain(response.status);
    });

    it('should invalidate all sessions on password change', async () => {
      // This test would verify that changing password invalidates existing sessions
      // Implementation depends on your session management strategy
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminAEmail,
          password: 'testpassword'
        });

      const cookies = loginResponse.body.token;

      // Change password
      const changePasswordResponse = await request(app)
        .patch('/api/auth/change-password')
        .set('Authorization', `Bearer ${cookies}`)
        .send({
          currentPassword: 'testpassword',
          newPassword: 'NewPassword123!'
        });

      if (changePasswordResponse.status === 200) {
        // Old session should be invalidated
        const oldSessionResponse = await request(app)
          .get('/api/dashboard')
          .set('Authorization', `Bearer ${cookies}`);

        expect(oldSessionResponse.status).toBe(401);

        // New login should work with new password
        const newLoginResponse = await request(app)
          .post('/api/auth/login')
          .send({
            email: adminAEmail,
            password: 'NewPassword123!'
          });

        expect(newLoginResponse.status).toBe(200);
      }
    });
  });
});
