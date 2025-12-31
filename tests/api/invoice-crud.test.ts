import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.ts';
import {
  createTestUser,
  createTestCompany,
  createTestRoles,
  cleanupTestData,
  setupTestDatabase
} from '../helpers/test-helpers.ts';

const prisma = new PrismaClient();

describe('Invoice CRUD API Integration Tests', () => {
  let testCompany: any;
  let testEmployee: any;
  let testManager: any;
  let testClient: any;
  let employeeToken: string;
  let managerToken: string;
  let agent: any;

  beforeAll(async () => {
    const setup = await setupTestDatabase();
    testCompany = setup.company;
    testEmployee = setup.employee;
    testManager = setup.manager;

    // Create test client
    testClient = await prisma.client.create({
      data: {
        name: 'Test Client Corp',
        email: 'billing@testclient.com',
        phone: '+1-555-0199',
        address: '123 Client Street',
        taxId: 'CLIENT123',
        paymentTerms: 30,
        status: 'Active',
        totalBilled: 0,
        totalPaid: 0,
        companyId: testCompany.id
      }
    });

    employeeToken = `Bearer mock-jwt-token-${testEmployee.id}`;
    managerToken = `Bearer mock-jwt-token-${testManager.id}`;

    agent = request.agent(app);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up invoices between tests
    await prisma.invoiceItem.deleteMany({
      where: {
        invoice: {
          companyId: testCompany.id
        }
      }
    });
    await prisma.invoice.deleteMany({
      where: { companyId: testCompany.id }
    });
  });

  describe('POST /api/billing/invoices', () => {
    it('should create invoice with valid data and manager permissions', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-2024-001',
        clientId: testClient.id,
        issueDate: '2024-01-15',
        dueDate: '2024-02-14',
        taxRate: 8.5,
        notes: 'Payment due within 30 days',
        items: [
          {
            description: 'Web Development Services',
            quantity: 40,
            rate: 125.00
          },
          {
            description: 'UI/UX Design',
            quantity: 20,
            rate: 150.00
          }
        ]
      };

      const response = await agent
        .post('/api/billing/invoices')
        .set('Authorization', managerToken)
        .send(invoiceData)
        .expect(201);

      expect(response.body).toMatchObject({
        invoiceNumber: 'INV-2024-001',
        clientId: testClient.id,
        issueDate: '2024-01-15',
        dueDate: '2024-02-14',
        taxRate: 8.5,
        subtotal: 10000, // (40 * 125) + (20 * 150) = 5000 + 3000
        taxAmount: 850, // 10000 * 0.085
        total: 10850, // 10000 + 850
        status: 'Draft',
        companyId: testCompany.id
      });

      // Verify database record
      const dbRecord = await prisma.invoice.findUnique({
        where: { id: response.body.id },
        include: { items: true }
      });
      expect(dbRecord).toBeTruthy();
      expect(dbRecord?.invoiceNumber).toBe('INV-2024-001');
      expect(dbRecord?.items).toHaveLength(2);
      expect(dbRecord?.total?.toNumber()).toBe(10850);
    });

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields
        notes: 'Missing client, dates, and items'
      };

      const response = await agent
        .post('/api/billing/invoices')
        .set('Authorization', managerToken)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/required|validation/i);
    });

    it('should validate date range (dueDate > issueDate)', async () => {
      const invalidData = {
        invoiceNumber: 'INV-2024-002',
        clientId: testClient.id,
        issueDate: '2024-02-15',
        dueDate: '2024-02-10', // Due date before issue date
        taxRate: 8.5,
        items: [
          {
            description: 'Invalid date range test',
            quantity: 1,
            rate: 100.00
          }
        ]
      };

      const response = await agent
        .post('/api/billing/invoices')
        .set('Authorization', managerToken)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/due date|after issue date/i);
    });

    it('should reject creation with insufficient permissions', async () => {
      const invoiceData = {
        invoiceNumber: 'INV-2024-003',
        clientId: testClient.id,
        issueDate: '2024-01-15',
        dueDate: '2024-02-14',
        taxRate: 8.5,
        items: [
          {
            description: 'Permission test',
            quantity: 1,
            rate: 100.00
          }
        ]
      };

      const response = await agent
        .post('/api/billing/invoices')
        .set('Authorization', employeeToken) // Employee token lacks invoice creation permission
        .send(invoiceData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });

    it('should handle duplicate invoice numbers', async () => {
      // Create first invoice
      const invoiceData = {
        invoiceNumber: 'INV-2024-004',
        clientId: testClient.id,
        issueDate: '2024-01-15',
        dueDate: '2024-02-14',
        taxRate: 8.5,
        items: [
          {
            description: 'Duplicate test',
            quantity: 1,
            rate: 100.00
          }
        ]
      };

      await agent
        .post('/api/billing/invoices')
        .set('Authorization', managerToken)
        .send(invoiceData)
        .expect(201);

      // Try to create duplicate
      const response = await agent
        .post('/api/billing/invoices')
        .set('Authorization', managerToken)
        .send(invoiceData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/duplicate|exists/i);
    });
  });

  describe('GET /api/billing/invoices', () => {
    let testInvoice: any;

    beforeEach(async () => {
      // Create test invoice for read tests
      testInvoice = await prisma.invoice.create({
        data: {
          invoiceNumber: 'INV-2024-100',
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
                description: 'Consulting Services',
                quantity: 50,
                rate: 100,
                amount: 5000
              }
            ]
          }
        },
        include: { items: true, client: true }
      });
    });

    it('should list invoices with manager permissions', async () => {
      const response = await agent
        .get('/api/billing/invoices')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);

      const invoice = response.body.find((inv: any) => inv.id === testInvoice.id);
      expect(invoice).toMatchObject({
        invoiceNumber: 'INV-2024-100',
        clientId: testClient.id,
        status: 'Sent',
        total: 5425
      });
    });

    it('should filter invoices by status', async () => {
      const response = await agent
        .get('/api/billing/invoices?status=Sent')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((invoice: any) => {
        expect(invoice.status).toBe('Sent');
      });
    });

    it('should filter invoices by client', async () => {
      const response = await agent
        .get(`/api/billing/invoices?clientId=${testClient.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((invoice: any) => {
        expect(invoice.clientId).toBe(testClient.id);
      });
    });

    it('should paginate results', async () => {
      const response = await agent
        .get('/api/billing/invoices?limit=1&page=1')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeLessThanOrEqual(1);
    });
  });

  describe('GET /api/billing/invoices/:id', () => {
    let testInvoice: any;

    beforeEach(async () => {
      testInvoice = await prisma.invoice.create({
        data: {
          invoiceNumber: 'INV-2024-200',
          clientId: testClient.id,
          issueDate: new Date('2024-01-15'),
          dueDate: new Date('2024-02-14'),
          subtotal: 3000,
          taxRate: 8.5,
          taxAmount: 255,
          total: 3255,
          status: 'Draft',
          notes: 'Test invoice for detail view',
          companyId: testCompany.id,
          items: {
            create: [
              {
                description: 'Development Services',
                quantity: 30,
                rate: 100,
                amount: 3000
              }
            ]
          }
        },
        include: { items: true, client: true }
      });
    });

    it('should get invoice details with manager permissions', async () => {
      const response = await agent
        .get(`/api/billing/invoices/${testInvoice.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testInvoice.id,
        invoiceNumber: 'INV-2024-200',
        clientId: testClient.id,
        issueDate: '2024-01-15',
        dueDate: '2024-02-14',
        subtotal: 3000,
        taxRate: 8.5,
        taxAmount: 255,
        total: 3255,
        status: 'Draft',
        notes: 'Test invoice for detail view',
        companyId: testCompany.id
      });

      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0]).toMatchObject({
        description: 'Development Services',
        quantity: 30,
        rate: 100,
        amount: 3000
      });

      expect(response.body.client).toMatchObject({
        id: testClient.id,
        name: 'Test Client Corp'
      });
    });

    it('should return 404 for non-existent invoice', async () => {
      const response = await agent
        .get('/api/billing/invoices/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should return 403 for invoice from different company', async () => {
      // Create invoice for different company
      const otherCompany = await createTestCompany('Other Company');
      const otherInvoice = await prisma.invoice.create({
        data: {
          invoiceNumber: 'OTHER-001',
          clientId: testClient.id,
          issueDate: new Date('2024-01-15'),
          dueDate: new Date('2024-02-14'),
          subtotal: 1000,
          taxRate: 8.5,
          taxAmount: 85,
          total: 1085,
          status: 'Draft',
          companyId: otherCompany.id
        }
      });

      const response = await agent
        .get(`/api/billing/invoices/${otherInvoice.id}`)
        .set('Authorization', managerToken)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });
  });

  describe('PUT /api/billing/invoices/:id', () => {
    let testInvoice: any;

    beforeEach(async () => {
      testInvoice = await prisma.invoice.create({
        data: {
          invoiceNumber: 'INV-2024-300',
          clientId: testClient.id,
          issueDate: new Date('2024-01-15'),
          dueDate: new Date('2024-02-14'),
          subtotal: 2000,
          taxRate: 8.5,
          taxAmount: 170,
          total: 2170,
          status: 'Draft',
          companyId: testCompany.id,
          items: {
            create: [
              {
                description: 'Initial Services',
                quantity: 20,
                rate: 100,
                amount: 2000
              }
            ]
          }
        },
        include: { items: true }
      });
    });

    it('should update invoice with valid data', async () => {
      const updateData = {
        status: 'Sent',
        notes: 'Updated invoice notes',
        items: [
          {
            description: 'Updated Services',
            quantity: 25,
            rate: 120
          }
        ]
      };

      const response = await agent
        .put(`/api/billing/invoices/${testInvoice.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testInvoice.id,
        invoiceNumber: 'INV-2024-300',
        status: 'Sent',
        notes: 'Updated invoice notes',
        subtotal: 3000, // 25 * 120
        total: 3255 // 3000 + (3000 * 0.085)
      });

      // Verify database record
      const dbRecord = await prisma.invoice.findUnique({
        where: { id: testInvoice.id },
        include: { items: true }
      });
      expect(dbRecord?.status).toBe('Sent');
      expect(dbRecord?.items).toHaveLength(1);
      expect(dbRecord?.items[0].description).toBe('Updated Services');
    });

    it('should validate status transitions', async () => {
      const invalidUpdate = {
        status: 'Paid', // Cannot mark as paid without payment record
        paymentMethod: null
      };

      const response = await agent
        .put(`/api/billing/invoices/${testInvoice.id}`)
        .set('Authorization', managerToken)
        .send(invalidUpdate)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/payment|paid/i);
    });

    it('should reject updates with insufficient permissions', async () => {
      const updateData = {
        status: 'Sent'
      };

      const response = await agent
        .put(`/api/billing/invoices/${testInvoice.id}`)
        .set('Authorization', employeeToken)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });
  });

  describe('DELETE /api/billing/invoices/:id', () => {
    let testInvoice: any;

    beforeEach(async () => {
      testInvoice = await prisma.invoice.create({
        data: {
          invoiceNumber: 'INV-2024-400',
          clientId: testClient.id,
          issueDate: new Date('2024-01-15'),
          dueDate: new Date('2024-02-14'),
          subtotal: 1500,
          taxRate: 8.5,
          taxAmount: 127.5,
          total: 1627.5,
          status: 'Draft',
          companyId: testCompany.id,
          items: {
            create: [
              {
                description: 'Services to be deleted',
                quantity: 15,
                rate: 100,
                amount: 1500
              }
            ]
          }
        }
      });
    });

    it('should delete invoice with manager permissions', async () => {
      const response = await agent
        .delete(`/api/billing/invoices/${testInvoice.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toMatch(/deleted|success/i);

      // Verify database record is deleted
      const dbRecord = await prisma.invoice.findUnique({
        where: { id: testInvoice.id }
      });
      expect(dbRecord).toBeNull();

      // Verify invoice items are also deleted (cascade)
      const dbItems = await prisma.invoiceItem.findMany({
        where: { invoiceId: testInvoice.id }
      });
      expect(dbItems).toHaveLength(0);
    });

    it('should return 404 for non-existent invoice', async () => {
      const response = await agent
        .delete('/api/billing/invoices/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should reject deletion with insufficient permissions', async () => {
      const response = await agent
        .delete(`/api/billing/invoices/${testInvoice.id}`)
        .set('Authorization', employeeToken)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);

      // Verify record still exists
      const dbRecord = await prisma.invoice.findUnique({
        where: { id: testInvoice.id }
      });
      expect(dbRecord).toBeTruthy();
    });

    it('should prevent deletion of paid invoices', async () => {
      // Update invoice to paid status
      await prisma.invoice.update({
        where: { id: testInvoice.id },
        data: {
          status: 'Paid',
          paidDate: new Date(),
          paymentMethod: 'Check'
        }
      });

      const response = await agent
        .delete(`/api/billing/invoices/${testInvoice.id}`)
        .set('Authorization', managerToken)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/paid|cannot delete/i);

      // Verify record still exists
      const dbRecord = await prisma.invoice.findUnique({
        where: { id: testInvoice.id }
      });
      expect(dbRecord).toBeTruthy();
    });
  });

  describe('Bulk Operations', () => {
    let testInvoices: any[] = [];

    beforeEach(async () => {
      // Create multiple test invoices
      testInvoices = [];
      for (let i = 0; i < 3; i++) {
        const invoice = await prisma.invoice.create({
          data: {
            invoiceNumber: `INV-2024-BULK-${i + 1}`,
            clientId: testClient.id,
            issueDate: new Date('2024-01-15'),
            dueDate: new Date('2024-02-14'),
            subtotal: 1000 * (i + 1),
            taxRate: 8.5,
            taxAmount: 85 * (i + 1),
            total: 1085 * (i + 1),
            status: 'Draft',
            companyId: testCompany.id,
            items: {
              create: [
                {
                  description: `Bulk test service ${i + 1}`,
                  quantity: 10 * (i + 1),
                  rate: 100,
                  amount: 1000 * (i + 1)
                }
              ]
            }
          }
        });
        testInvoices.push(invoice);
      }
    });

    it('should bulk update invoice status', async () => {
      const invoiceIds = testInvoices.map(inv => inv.id);

      const response = await agent
        .post('/api/billing/invoices/bulk')
        .set('Authorization', managerToken)
        .send({
          action: 'update_status',
          invoiceIds,
          data: { status: 'Sent' }
        })
        .expect(200);

      expect(response.body).toHaveProperty('processed');
      expect(response.body.processed).toBe(invoiceIds.length);

      // Verify all invoices updated
      const updatedInvoices = await prisma.invoice.findMany({
        where: { id: { in: invoiceIds } }
      });
      updatedInvoices.forEach(invoice => {
        expect(invoice.status).toBe('Sent');
      });
    });

    it('should handle bulk delete operations', async () => {
      const invoiceIds = testInvoices.slice(0, 2).map(inv => inv.id);

      const response = await agent
        .post('/api/billing/invoices/bulk')
        .set('Authorization', managerToken)
        .send({
          action: 'delete',
          invoiceIds
        })
        .expect(200);

      expect(response.body).toHaveProperty('processed');
      expect(response.body.processed).toBe(invoiceIds.length);

      // Verify invoices are deleted
      const deletedInvoices = await prisma.invoice.findMany({
        where: { id: { in: invoiceIds } }
      });
      expect(deletedInvoices).toHaveLength(0);
    });
  });
});
