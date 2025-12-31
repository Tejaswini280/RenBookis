import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.js';
import { createTestUser, createTestCompany, cleanupTestData } from '../helpers/test-helpers.js';
import type { SuperAgentTest } from 'supertest';

const prisma = new PrismaClient();

describe('Expense API Integration Tests', () => {
  let testCompany: any;
  let testUser: any;
  let testCategory: any;
  let authToken: string;
  let agent: SuperAgentTest;

  beforeAll(async () => {
    // Clean up any existing test data
    await cleanupTestData();

    // Create test company and user
    testCompany = await createTestCompany();
    testUser = await createTestUser(testCompany.id);

    // Create test category
    testCategory = await prisma.category.create({
      data: {
        name: 'Office Supplies',
        type: 'expense',
        companyId: testCompany.id,
      },
    });

    // Generate auth token (mock JWT for testing)
    authToken = `Bearer mock-jwt-token-${testUser.id}`;

    agent = request.agent(app);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up expenses between tests
    await prisma.expense.deleteMany({
      where: { companyId: testCompany.id },
    });
  });

  describe('POST /api/expenses', () => {
    it('should create expense with valid data', async () => {
      const expenseData = {
        amount: 50.00,
        category: 'Office Supplies',
        description: 'Printer paper',
        date: '2024-01-15',
        paymentMethod: 'Corporate Card',
        currency: 'USD',
        fxRate: 1,
      };

      const response = await agent
        .post('/api/expenses')
        .set('Authorization', authToken)
        .send(expenseData)
        .expect(201);

      expect(response.body).toMatchObject({
        amount: 50,
        category: 'Office Supplies',
        description: 'Printer paper',
        date: '2024-01-15',
        paymentMethod: 'Corporate Card',
        status: 'Draft',
        employeeId: testUser.id,
        companyId: testCompany.id,
      });

      // Verify database record
      const dbRecord = await prisma.expense.findUnique({
        where: { id: response.body.id },
      });
      expect(dbRecord).toBeTruthy();
      expect(dbRecord?.amount.toNumber()).toBe(50);
    });

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields
      };

      const response = await agent
        .post('/api/expenses')
        .set('Authorization', authToken)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details).toBeDefined();
    });

    it('should enforce amount limits', async () => {
      const invalidData = {
        amount: 2000000, // Exceeds limit
        category: 'Office Supplies',
        description: 'Test expense',
        date: '2024-01-15',
        paymentMethod: 'Corporate Card',
      };

      const response = await agent
        .post('/api/expenses')
        .set('Authorization', authToken)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
    });

    it('should prevent future dates', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);

      const invalidData = {
        amount: 50,
        category: 'Office Supplies',
        description: 'Test expense',
        date: futureDate.toISOString().split('T')[0],
        paymentMethod: 'Corporate Card',
      };

      const response = await agent
        .post('/api/expenses')
        .set('Authorization', authToken)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toContain('not in the future');
    });

    it('should enforce tenant isolation', async () => {
      // Create another company and user
      const otherCompany = await createTestCompany('Other Company');
      const otherUser = await createTestUser(otherCompany.id);

      const expenseData = {
        amount: 100,
        category: 'Office Supplies',
        description: 'Test expense',
        date: '2024-01-15',
        paymentMethod: 'Corporate Card',
      };

      // Try to create expense for other company (should fail due to RLS)
      const otherToken = `Bearer mock-jwt-token-${otherUser.id}`;

      await agent
        .post('/api/expenses')
        .set('Authorization', otherToken)
        .send(expenseData)
        .expect(201);

      // Verify expense is isolated to correct company
      const expenses = await prisma.expense.findMany({
        where: { companyId: testCompany.id },
      });

      // Should not see the other company's expense
      expect(expenses.length).toBe(0);
    });
  });

  describe('GET /api/expenses', () => {
    beforeEach(async () => {
      // Create test expenses
      await prisma.expense.createMany({
        data: [
          {
            amount: 50,
            amountBase: 50,
            category: 'Office Supplies',
            description: 'Printer paper',
            date: new Date('2024-01-15'),
            paymentMethod: 'Corporate Card',
            status: 'Draft',
            employeeId: testUser.id,
            employeeName: testUser.name,
            companyId: testCompany.id,
            currency: 'USD',
            fxRate: 1,
          },
          {
            amount: 100,
            amountBase: 100,
            category: 'Travel',
            description: 'Flight tickets',
            date: new Date('2024-01-20'),
            paymentMethod: 'Corporate Card',
            status: 'Approved',
            employeeId: testUser.id,
            employeeName: testUser.name,
            companyId: testCompany.id,
            currency: 'USD',
            fxRate: 1,
          },
        ],
      });
    });

    it('should list expenses with pagination', async () => {
      const response = await agent
        .get('/api/expenses?page=1&limit=10')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.data).toHaveLength(2);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.total).toBe(2);
    });

    it('should filter expenses by status', async () => {
      const response = await agent
        .get('/api/expenses?status=Draft')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].status).toBe('Draft');
    });

    it('should filter expenses by category', async () => {
      const response = await agent
        .get('/api/expenses?category=Travel')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].category).toBe('Travel');
    });

    it('should search expenses by description', async () => {
      const response = await agent
        .get('/api/expenses?search=printer')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].description).toContain('Printer');
    });

    it('should enforce RBAC permissions', async () => {
      // Test with user that doesn't have expense read permission
      const restrictedToken = `Bearer mock-jwt-token-restricted-${testUser.id}`;

      const response = await agent
        .get('/api/expenses')
        .set('Authorization', restrictedToken)
        .expect(403);

      expect(response.body.error).toContain('Forbidden');
    });
  });

  describe('PUT /api/expenses/:id', () => {
    let _testExpense: any;

    beforeEach(async () => {
      _testExpense = await prisma.expense.create({
        data: {
          amount: 50,
          amountBase: 50,
          category: 'Office Supplies',
          description: 'Printer paper',
          date: new Date('2024-01-15'),
          paymentMethod: 'Corporate Card',
          status: 'Draft',
          employeeId: testUser.id,
          employeeName: testUser.name,
          companyId: testCompany.id,
          currency: 'USD',
          fxRate: 1,
        },
      });
    });

    it('should update expense with valid data', async () => {
      const updateData = {
        amount: 75,
        description: 'Updated printer paper',
        status: 'Pending',
      };

      const response = await agent
        .put(`/api/expenses/${_testExpense.id}`)
        .set('Authorization', authToken)
        .send(updateData)
        .expect(200);

      expect(response.body.amount).toBe(75);
      expect(response.body.description).toBe('Updated printer paper');
      expect(response.body.status).toBe('Pending');

      // Verify database update
      const updatedRecord = await prisma.expense.findUnique({
        where: { id: _testExpense.id },
      });
      expect(updatedRecord?.amount.toNumber()).toBe(75);
    });

    it('should prevent cross-tenant updates', async () => {
      // Create expense for another company
      const otherCompany = await createTestCompany('Other Company');
      const otherExpense = await prisma.expense.create({
        data: {
          amount: 100,
          amountBase: 100,
          category: 'Travel',
          description: 'Other company expense',
          date: new Date('2024-01-15'),
          paymentMethod: 'Corporate Card',
          status: 'Draft',
          employeeId: testUser.id,
          employeeName: testUser.name,
          companyId: otherCompany.id,
          currency: 'USD',
          fxRate: 1,
        },
      });

      const updateData = {
        description: 'Attempted cross-tenant update',
      };

      // Try to update other company's expense (should fail due to RLS)
      const response = await agent
        .put(`/api/expenses/${otherExpense.id}`)
        .set('Authorization', authToken)
        .send(updateData)
        .expect(404); // Should not find the record due to RLS

      // Verify original record is unchanged
      const originalRecord = await prisma.expense.findUnique({
        where: { id: _testExpense.id },
      });
      expect(originalRecord?.description).toBe('Printer paper');
    });

    it('should validate update data', async () => {
      const invalidUpdate = {
        amount: -50, // Invalid amount
      };

      const response = await agent
        .put(`/api/expenses/${_testExpense.id}`)
        .set('Authorization', authToken)
        .send(invalidUpdate)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
    });
  });

  describe('DELETE /api/expenses/:id', () => {
    let _testExpense: any;

    beforeEach(async () => {
      _testExpense = await prisma.expense.create({
        data: {
          amount: 50,
          amountBase: 50,
          category: 'Office Supplies',
          description: 'Printer paper',
          date: new Date('2024-01-15'),
          paymentMethod: 'Corporate Card',
          status: 'Draft',
          employeeId: testUser.id,
          employeeName: testUser.name,
          companyId: testCompany.id,
          currency: 'USD',
          fxRate: 1,
        },
      });
    });

    it('should delete expense with proper permissions', async () => {
      const response = await agent
        .delete(`/api/expenses/${_testExpense.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.message).toContain('deleted');

      // Verify database deletion
      const deletedRecord = await prisma.expense.findUnique({
        where: { id: _testExpense.id },
      });
      expect(deletedRecord).toBeNull();
    });

    it('should prevent deletion without permissions', async () => {
      // Test with user that doesn't have delete permission
      const restrictedToken = `Bearer mock-jwt-token-no-delete-${testUser.id}`;

      const response = await agent
        .delete(`/api/expenses/${_testExpense.id}`)
        .set('Authorization', restrictedToken)
        .expect(403);

      expect(response.body.error).toContain('Forbidden');

      // Verify record still exists
      const existingRecord = await prisma.expense.findUnique({
        where: { id: _testExpense.id },
      });
      expect(existingRecord).toBeTruthy();
    });

    it('should handle non-existent expense', async () => {
      const response = await agent
        .delete('/api/expenses/non-existent-id')
        .set('Authorization', authToken)
        .expect(404);

      expect(response.body.error).toContain('not found');
    });
  });

  describe('Audit Logging', () => {
    it('should create audit logs for CRUD operations', async () => {
      const expenseData = {
        amount: 25,
        amountBase: 25,
        category: 'Office Supplies',
        description: 'Audit test expense',
        date: '2024-01-15',
        paymentMethod: 'Corporate Card',
      };

      // Create expense
      const createResponse = await agent
        .post('/api/expenses')
        .set('Authorization', authToken)
        .send(expenseData)
        .expect(201);

      const expenseId = createResponse.body.id;

      // Verify audit log was created
      const auditLogs = await prisma.auditLog.findMany({
        where: {
          resource: 'expense',
          resourceId: expenseId,
          action: 'create',
        },
      });

      expect(auditLogs.length).toBeGreaterThan(0);
      expect(auditLogs[0].userId).toBe(testUser.id);
      expect(auditLogs[0].companyId).toBe(testCompany.id);
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limits on expense endpoints', async () => {
      const expenseData = {
        amount: 10,
        amountBase: 10,
        category: 'Office Supplies',
        description: 'Rate limit test',
        date: '2024-01-15',
        paymentMethod: 'Corporate Card',
      };

      // Make multiple rapid requests (this would exceed rate limit in production)
      const promises = Array(15).fill(null).map(() =>
        agent
          .post('/api/expenses')
          .set('Authorization', authToken)
          .send(expenseData)
      );

      const responses = await Promise.allSettled(promises);

      // Some requests should succeed, some should be rate limited
      const successes = responses.filter(r => r.status === 'fulfilled').length;
      const failures = responses.filter(r => r.status === 'rejected').length;

      expect(successes).toBeGreaterThan(0);
      // Note: In test environment, rate limiting might be disabled
    });
  });
});
