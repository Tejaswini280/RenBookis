import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.js';
import {
  createTestUser,
  createTestCompany,
  createTestRoles,
  cleanupTestData,
  setupTestDatabase
} from '../helpers/test-helpers.ts';

const prisma = new PrismaClient();

describe('Client CRUD API Integration Tests', () => {
  let testCompany: any;
  let testEmployee: any;
  let testManager: any;
  let employeeToken: string;
  let managerToken: string;
  let agent: any;

  beforeAll(async () => {
    const setup = await setupTestDatabase();
    testCompany = setup.company;
    testEmployee = setup.employee;
    testManager = setup.manager;

    employeeToken = `Bearer mock-jwt-token-${testEmployee.id}`;
    managerToken = `Bearer mock-jwt-token-${testManager.id}`;

    agent = request.agent(app);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up clients between tests
    await prisma.client.deleteMany({
      where: { companyId: testCompany.id }
    });
  });

  describe('POST /api/billing/clients', () => {
    it('should create client with valid data and manager permissions', async () => {
      const clientData = {
        name: 'Acme Corporation',
        email: 'billing@acme.com',
        phone: '+1-555-0123',
        address: '123 Business Ave, Suite 100, Business City, BC 12345',
        taxId: 'TAX123456789',
        paymentTerms: 30
      };

      const response = await agent
        .post('/api/billing/clients')
        .set('Authorization', managerToken)
        .send(clientData)
        .expect(201);

      expect(response.body).toMatchObject({
        name: 'Acme Corporation',
        email: 'billing@acme.com',
        phone: '+1-555-0123',
        address: '123 Business Ave, Suite 100, Business City, BC 12345',
        taxId: 'TAX123456789',
        paymentTerms: 30,
        status: 'Active',
        totalBilled: 0,
        totalPaid: 0,
        companyId: testCompany.id
      });

      // Verify database record
      const dbRecord = await prisma.client.findUnique({
        where: { id: response.body.id }
      });
      expect(dbRecord).toBeTruthy();
      expect(dbRecord?.name).toBe('Acme Corporation');
      expect(dbRecord?.email).toBe('billing@acme.com');
    });

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields like name and email
        phone: '+1-555-0123'
      };

      const response = await agent
        .post('/api/billing/clients')
        .set('Authorization', managerToken)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/required|validation/i);
    });

    it('should validate email uniqueness within company', async () => {
      // Create first client
      const firstClient = {
        name: 'First Client',
        email: 'duplicate@test.com',
        paymentTerms: 30
      };

      await agent
        .post('/api/billing/clients')
        .set('Authorization', managerToken)
        .send(firstClient)
        .expect(201);

      // Try to create duplicate email
      const duplicateClient = {
        name: 'Second Client',
        email: 'duplicate@test.com', // Same email
        paymentTerms: 30
      };

      const response = await agent
        .post('/api/billing/clients')
        .set('Authorization', managerToken)
        .send(duplicateClient)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/duplicate|exists|unique/i);
    });

    it('should validate tax ID format', async () => {
      const invalidTaxIdData = {
        name: 'Test Client',
        email: 'test@client.com',
        taxId: 'INVALID-TAX-ID', // Invalid format
        paymentTerms: 30
      };

      const response = await agent
        .post('/api/billing/clients')
        .set('Authorization', managerToken)
        .send(invalidTaxIdData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/tax.*id|format|invalid/i);
    });

    it('should validate payment terms range', async () => {
      const invalidTermsData = {
        name: 'Test Client',
        email: 'test@client.com',
        paymentTerms: 365 // Too high
      };

      const response = await agent
        .post('/api/billing/clients')
        .set('Authorization', managerToken)
        .send(invalidTermsData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/payment.*terms|range|invalid/i);
    });

    it('should reject creation with insufficient permissions', async () => {
      const clientData = {
        name: 'Unauthorized Client',
        email: 'unauthorized@test.com',
        paymentTerms: 30
      };

      const response = await agent
        .post('/api/billing/clients')
        .set('Authorization', employeeToken) // Employee lacks client creation permission
        .send(clientData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });

    it('should set default values correctly', async () => {
      const minimalData = {
        name: 'Minimal Client',
        email: 'minimal@test.com'
        // paymentTerms should default to 30
      };

      const response = await agent
        .post('/api/billing/clients')
        .set('Authorization', managerToken)
        .send(minimalData)
        .expect(201);

      expect(response.body.paymentTerms).toBe(30);
      expect(response.body.status).toBe('Active');
      expect(response.body.totalBilled).toBe(0);
      expect(response.body.totalPaid).toBe(0);
    });
  });

  describe('GET /api/billing/clients', () => {
    let testClients: any[] = [];

    beforeEach(async () => {
      // Create test clients
      testClients = [];
      const clients = [
        {
          name: 'Tech Solutions Inc',
          email: 'billing@techsolutions.com',
          phone: '+1-555-0101',
          address: '100 Tech Street',
          taxId: 'TAX111111111',
          paymentTerms: 30,
          status: 'Active',
          totalBilled: 50000,
          totalPaid: 45000,
          companyId: testCompany.id
        },
        {
          name: 'Global Services Ltd',
          email: 'accounts@globalservices.com',
          phone: '+1-555-0102',
          address: '200 Global Ave',
          taxId: 'TAX222222222',
          paymentTerms: 45,
          status: 'Active',
          totalBilled: 75000,
          totalPaid: 75000,
          companyId: testCompany.id
        },
        {
          name: 'Startup Co',
          email: 'finance@startup.co',
          phone: '+1-555-0103',
          address: '300 Startup Blvd',
          taxId: 'TAX333333333',
          paymentTerms: 15,
          status: 'Inactive',
          totalBilled: 25000,
          totalPaid: 20000,
          companyId: testCompany.id
        }
      ];

      for (const client of clients) {
        const created = await prisma.client.create({ data: client });
        testClients.push(created);
      }
    });

    it('should list all clients with manager permissions', async () => {
      const response = await agent
        .get('/api/billing/clients')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(3);

      // Verify structure
      response.body.forEach((client: any) => {
        expect(client).toHaveProperty('id');
        expect(client).toHaveProperty('name');
        expect(client).toHaveProperty('email');
        expect(client).toHaveProperty('status');
        expect(client).toHaveProperty('totalBilled');
        expect(client).toHaveProperty('totalPaid');
        expect(client.companyId).toBe(testCompany.id);
      });
    });

    it('should filter clients by status', async () => {
      const response = await agent
        .get('/api/billing/clients?status=Active')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((client: any) => {
        expect(client.status).toBe('Active');
      });

      // Should have 2 active clients
      expect(response.body.length).toBe(2);
    });

    it('should search clients by name', async () => {
      const response = await agent
        .get('/api/billing/clients?search=Tech')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe('Tech Solutions Inc');
    });

    it('should search clients by email', async () => {
      const response = await agent
        .get('/api/billing/clients?search=globalservices')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].email).toBe('accounts@globalservices.com');
    });

    it('should sort clients by name', async () => {
      const response = await agent
        .get('/api/billing/clients?sort=name')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      const names = response.body.map((client: any) => client.name);
      const sortedNames = [...names].sort();
      expect(names).toEqual(sortedNames);
    });

    it('should support pagination', async () => {
      const response = await agent
        .get('/api/billing/clients?limit=2&page=1')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeLessThanOrEqual(2);
    });

    it('should calculate outstanding balance correctly', async () => {
      const response = await agent
        .get('/api/billing/clients')
        .set('Authorization', managerToken)
        .expect(200);

      const techClient = response.body.find((c: any) => c.name === 'Tech Solutions Inc');
      expect(techClient).toBeTruthy();
      expect(techClient.totalBilled).toBe(50000);
      expect(techClient.totalPaid).toBe(45000);
      // Should calculate outstanding balance
      expect(techClient.outstandingBalance).toBe(5000);
    });
  });

  describe('GET /api/billing/clients/:id', () => {
    let testClient: any;

    beforeEach(async () => {
      testClient = await prisma.client.create({
        data: {
          name: 'Detail Test Client',
          email: 'detail@testclient.com',
          phone: '+1-555-0199',
          address: '123 Detail Street, Test City, TC 12345',
          taxId: 'TAX999999999',
          paymentTerms: 30,
          status: 'Active',
          totalBilled: 100000,
          totalPaid: 95000,
          companyId: testCompany.id
        }
      });
    });

    it('should get client details with manager permissions', async () => {
      const response = await agent
        .get(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testClient.id,
        name: 'Detail Test Client',
        email: 'detail@testclient.com',
        phone: '+1-555-0199',
        address: '123 Detail Street, Test City, TC 12345',
        taxId: 'TAX999999999',
        paymentTerms: 30,
        status: 'Active',
        totalBilled: 100000,
        totalPaid: 95000,
        outstandingBalance: 5000,
        companyId: testCompany.id
      });
    });

    it('should return 404 for non-existent client', async () => {
      const response = await agent
        .get('/api/billing/clients/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should return 403 for client from different company', async () => {
      // Create client for different company
      const otherCompany = await createTestCompany('Other Company');
      const otherClient = await prisma.client.create({
        data: {
          name: 'Other Company Client',
          email: 'other@test.com',
          paymentTerms: 30,
          status: 'Active',
          totalBilled: 0,
          totalPaid: 0,
          companyId: otherCompany.id
        }
      });

      const response = await agent
        .get(`/api/billing/clients/${otherClient.id}`)
        .set('Authorization', managerToken)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });
  });

  describe('PUT /api/billing/clients/:id', () => {
    let testClient: any;

    beforeEach(async () => {
      testClient = await prisma.client.create({
        data: {
          name: 'Update Test Client',
          email: 'update@testclient.com',
          phone: '+1-555-0199',
          address: '123 Update Street',
          taxId: 'TAX888888888',
          paymentTerms: 30,
          status: 'Active',
          totalBilled: 50000,
          totalPaid: 45000,
          companyId: testCompany.id
        }
      });
    });

    it('should update client with valid data', async () => {
      const updateData = {
        name: 'Updated Client Name',
        phone: '+1-555-0200',
        address: '456 Updated Street, New City, NC 67890',
        paymentTerms: 45,
        status: 'Active'
      };

      const response = await agent
        .put(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testClient.id,
        name: 'Updated Client Name',
        email: 'update@testclient.com', // Unchanged
        phone: '+1-555-0200',
        address: '456 Updated Street, New City, NC 67890',
        paymentTerms: 45,
        status: 'Active'
      });

      // Verify database record
      const dbRecord = await prisma.client.findUnique({
        where: { id: testClient.id }
      });
      expect(dbRecord?.name).toBe('Updated Client Name');
      expect(dbRecord?.phone).toBe('+1-555-0200');
      expect(dbRecord?.paymentTerms).toBe(45);
    });

    it('should validate email uniqueness on update', async () => {
      // Create another client
      const otherClient = await prisma.client.create({
        data: {
          name: 'Other Client',
          email: 'other@test.com',
          paymentTerms: 30,
          status: 'Active',
          totalBilled: 0,
          totalPaid: 0,
          companyId: testCompany.id
        }
      });

      // Try to update first client with duplicate email
      const updateData = {
        email: 'other@test.com' // Duplicate
      };

      const response = await agent
        .put(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/duplicate|exists|unique/i);
    });

    it('should allow email update to same value', async () => {
      const updateData = {
        email: 'update@testclient.com', // Same as current
        name: 'Same Email Client'
      };

      const response = await agent
        .put(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(200);

      expect(response.body.name).toBe('Same Email Client');
    });

    it('should reject updates with insufficient permissions', async () => {
      const updateData = {
        name: 'Unauthorized Update'
      };

      const response = await agent
        .put(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', employeeToken)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });

    it('should validate tax ID format on update', async () => {
      const invalidUpdate = {
        taxId: 'INVALID-FORMAT'
      };

      const response = await agent
        .put(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', managerToken)
        .send(invalidUpdate)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/tax.*id|format|invalid/i);
    });
  });

  describe('DELETE /api/billing/clients/:id', () => {
    let testClient: any;

    beforeEach(async () => {
      testClient = await prisma.client.create({
        data: {
          name: 'Delete Test Client',
          email: 'delete@testclient.com',
          paymentTerms: 30,
          status: 'Active',
          totalBilled: 25000,
          totalPaid: 25000,
          companyId: testCompany.id
        }
      });
    });

    it('should delete client with manager permissions', async () => {
      const response = await agent
        .delete(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toMatch(/deleted|success/i);

      // Verify database record is deleted
      const dbRecord = await prisma.client.findUnique({
        where: { id: testClient.id }
      });
      expect(dbRecord).toBeNull();
    });

    it('should return 404 for non-existent client', async () => {
      const response = await agent
        .delete('/api/billing/clients/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should reject deletion with insufficient permissions', async () => {
      const response = await agent
        .delete(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', employeeToken)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);

      // Verify record still exists
      const dbRecord = await prisma.client.findUnique({
        where: { id: testClient.id }
      });
      expect(dbRecord).toBeTruthy();
    });

    it('should prevent deletion of clients with outstanding invoices', async () => {
      // Create an invoice for the client
      await prisma.invoice.create({
        data: {
          invoiceNumber: 'INV-TEST-001',
          clientId: testClient.id,
          issueDate: new Date('2024-01-15'),
          dueDate: new Date('2024-02-14'),
          subtotal: 5000,
          taxRate: 8.5,
          taxAmount: 425,
          total: 5425,
          status: 'Sent',
          companyId: testCompany.id,
          items: {
            create: [
              {
                description: 'Outstanding invoice item',
                quantity: 1,
                rate: 5000,
                amount: 5000
              }
            ]
          }
        }
      });

      // Update client to have outstanding balance
      await prisma.client.update({
        where: { id: testClient.id },
        data: {
          totalBilled: 5000,
          totalPaid: 0
        }
      });

      const response = await agent
        .delete(`/api/billing/clients/${testClient.id}`)
        .set('Authorization', managerToken)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/outstanding|cannot delete|invoices/i);

      // Verify record still exists
      const dbRecord = await prisma.client.findUnique({
        where: { id: testClient.id }
      });
      expect(dbRecord).toBeTruthy();
    });
  });

  describe('Client Analytics and Reporting', () => {
    beforeEach(async () => {
      // Create clients with different billing histories
      const clients = [
        {
          name: 'High Value Client',
          email: 'high@test.com',
          paymentTerms: 30,
          status: 'Active',
          totalBilled: 200000,
          totalPaid: 195000,
          companyId: testCompany.id
        },
        {
          name: 'Medium Value Client',
          email: 'medium@test.com',
          paymentTerms: 45,
          status: 'Active',
          totalBilled: 100000,
          totalPaid: 100000,
          companyId: testCompany.id
        },
        {
          name: 'Low Value Client',
          email: 'low@test.com',
          paymentTerms: 15,
          status: 'Inactive',
          totalBilled: 25000,
          totalPaid: 20000,
          companyId: testCompany.id
        }
      ];

      await prisma.client.createMany({ data: clients });
    });

    it('should calculate total outstanding balance across all clients', async () => {
      const response = await agent
        .get('/api/billing/clients/analytics')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('totalOutstanding');
      expect(response.body.totalOutstanding).toBe(10000); // 200000 - 195000 + 25000 - 20000
    });

    it('should provide client payment status breakdown', async () => {
      const response = await agent
        .get('/api/billing/clients/analytics')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('paymentStatus');
      expect(response.body.paymentStatus).toHaveProperty('current'); // 100000 total paid
      expect(response.body.paymentStatus).toHaveProperty('overdue'); // 5000 outstanding
      expect(response.body.paymentStatus).toHaveProperty('atRisk'); // Clients with outstanding balances
    });

    it('should identify top clients by revenue', async () => {
      const response = await agent
        .get('/api/billing/clients/analytics?sort=totalBilled&limit=5')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body.topClients)).toBe(true);
      expect(response.body.topClients[0].name).toBe('High Value Client');
      expect(response.body.topClients[0].totalBilled).toBe(200000);
    });
  });
});
