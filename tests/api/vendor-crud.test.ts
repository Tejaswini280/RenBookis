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
} from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('Vendor CRUD API Integration Tests', () => {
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
    // Clean up vendors between tests
    await prisma.vendor.deleteMany({
      where: { companyId: testCompany.id }
    });
  });

  describe('POST /api/vendors', () => {
    it('should create vendor with valid data and manager permissions', async () => {
      const vendorData = {
        name: 'Office Supplies Co',
        email: 'orders@officesupplies.com',
        phone: '+1-555-0130',
        address: '456 Supply Street, Warehouse City, WC 67890',
        taxId: 'VEN123456789',
        paymentTerms: 30,
        services: ['Office Supplies', 'Furniture', 'Equipment'],
        payoutTerms: 'Net 30 days'
      };

      const response = await agent
        .post('/api/vendors')
        .set('Authorization', managerToken)
        .send(vendorData)
        .expect(201);

      expect(response.body).toMatchObject({
        name: 'Office Supplies Co',
        email: 'orders@officesupplies.com',
        phone: '+1-555-0130',
        address: '456 Supply Street, Warehouse City, WC 67890',
        taxId: 'VEN123456789',
        paymentTerms: 30,
        services: ['Office Supplies', 'Furniture', 'Equipment'],
        payoutTerms: 'Net 30 days',
        status: 'Active',
        companyId: testCompany.id
      });

      // Verify database record
      const dbRecord = await prisma.vendor.findUnique({
        where: { id: response.body.id }
      });
      expect(dbRecord).toBeTruthy();
      expect(dbRecord?.name).toBe('Office Supplies Co');
      expect(dbRecord?.services).toEqual(['Office Supplies', 'Furniture', 'Equipment']);
    });

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields like name and email
        phone: '+1-555-0130'
      };

      const response = await agent
        .post('/api/vendors')
        .set('Authorization', managerToken)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/required|validation/i);
    });

    it('should validate email uniqueness within company', async () => {
      // Create first vendor
      const firstVendor = {
        name: 'First Vendor',
        email: 'duplicate@vendor.com',
        paymentTerms: 30,
        services: ['Service 1']
      };

      await agent
        .post('/api/vendors')
        .set('Authorization', managerToken)
        .send(firstVendor)
        .expect(201);

      // Try to create duplicate email
      const duplicateVendor = {
        name: 'Second Vendor',
        email: 'duplicate@vendor.com', // Same email
        paymentTerms: 30,
        services: ['Service 2']
      };

      const response = await agent
        .post('/api/vendors')
        .set('Authorization', managerToken)
        .send(duplicateVendor)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/duplicate|exists|unique/i);
    });

    it('should validate tax ID format', async () => {
      const invalidTaxIdData = {
        name: 'Test Vendor',
        email: 'test@vendor.com',
        taxId: 'INVALID-TAX-ID', // Invalid format
        paymentTerms: 30,
        services: ['Testing']
      };

      const response = await agent
        .post('/api/vendors')
        .set('Authorization', managerToken)
        .send(invalidTaxIdData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/tax.*id|format|invalid/i);
    });

    it('should validate services array', async () => {
      const invalidServicesData = {
        name: 'Test Vendor',
        email: 'test@vendor.com',
        paymentTerms: 30,
        services: [] // Empty services array
      };

      const response = await agent
        .post('/api/vendors')
        .set('Authorization', managerToken)
        .send(invalidServicesData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/services|required|empty/i);
    });

    it('should reject creation with insufficient permissions', async () => {
      const vendorData = {
        name: 'Unauthorized Vendor',
        email: 'unauthorized@vendor.com',
        paymentTerms: 30,
        services: ['Unauthorized Service']
      };

      const response = await agent
        .post('/api/vendors')
        .set('Authorization', employeeToken) // Employee lacks vendor creation permission
        .send(vendorData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });

    it('should set default values correctly', async () => {
      const minimalData = {
        name: 'Minimal Vendor',
        email: 'minimal@vendor.com',
        services: ['Basic Service']
        // paymentTerms should default to 30, status to 'Active'
      };

      const response = await agent
        .post('/api/vendors')
        .set('Authorization', managerToken)
        .send(minimalData)
        .expect(201);

      expect(response.body.paymentTerms).toBe(30);
      expect(response.body.status).toBe('Active');
    });
  });

  describe('GET /api/vendors', () => {
    let testVendors: any[] = [];

    beforeEach(async () => {
      // Create test vendors
      testVendors = [];
      const vendors = [
        {
          name: 'Tech Solutions Inc',
          email: 'sales@techsolutions.com',
          phone: '+1-555-0141',
          address: '100 Tech Blvd',
          taxId: 'VEN111111111',
          paymentTerms: 30,
          status: 'Active',
          services: ['Software Development', 'IT Consulting'],
          payoutTerms: 'Net 30',
          companyId: testCompany.id
        },
        {
          name: 'Office Supplies Plus',
          email: 'orders@officesuppliesplus.com',
          phone: '+1-555-0142',
          address: '200 Supply Ave',
          taxId: 'VEN222222222',
          paymentTerms: 45,
          status: 'Active',
          services: ['Office Supplies', 'Stationery'],
          payoutTerms: 'Net 45',
          companyId: testCompany.id
        },
        {
          name: 'Inactive Vendor',
          email: 'contact@inactivevendor.com',
          phone: '+1-555-0143',
          address: '300 Inactive St',
          taxId: 'VEN333333333',
          paymentTerms: 15,
          status: 'Inactive',
          services: ['Inactive Services'],
          payoutTerms: 'Net 15',
          companyId: testCompany.id
        }
      ];

      for (const vendor of vendors) {
        const created = await prisma.vendor.create({ data: vendor });
        testVendors.push(created);
      }
    });

    it('should list all vendors with manager permissions', async () => {
      const response = await agent
        .get('/api/vendors')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(3);

      // Verify structure
      response.body.forEach((vendor: any) => {
        expect(vendor).toHaveProperty('id');
        expect(vendor).toHaveProperty('name');
        expect(vendor).toHaveProperty('email');
        expect(vendor).toHaveProperty('status');
        expect(vendor).toHaveProperty('services');
        expect(vendor.companyId).toBe(testCompany.id);
      });
    });

    it('should filter vendors by status', async () => {
      const response = await agent
        .get('/api/vendors?status=Active')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((vendor: any) => {
        expect(vendor.status).toBe('Active');
      });

      // Should have 2 active vendors
      expect(response.body.length).toBe(2);
    });

    it('should search vendors by name', async () => {
      const response = await agent
        .get('/api/vendors?search=Tech')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe('Tech Solutions Inc');
    });

    it('should search vendors by service', async () => {
      const response = await agent
        .get('/api/vendors?service=Office Supplies')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe('Office Supplies Plus');
    });

    it('should filter by payment terms', async () => {
      const response = await agent
        .get('/api/vendors?paymentTerms=45')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((vendor: any) => {
        expect(vendor.paymentTerms).toBe(45);
      });
    });

    it('should sort vendors by name', async () => {
      const response = await agent
        .get('/api/vendors?sort=name')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      const names = response.body.map((vendor: any) => vendor.name);
      const sortedNames = [...names].sort();
      expect(names).toEqual(sortedNames);
    });

    it('should support pagination', async () => {
      const response = await agent
        .get('/api/vendors?limit=2&page=1')
        .set('Authorization', managerToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeLessThanOrEqual(2);
    });
  });

  describe('GET /api/vendors/:id', () => {
    let testVendor: any;

    beforeEach(async () => {
      testVendor = await prisma.vendor.create({
        data: {
          name: 'Detail Test Vendor',
          email: 'detail@testvendor.com',
          phone: '+1-555-0199',
          address: '123 Detail Street, Test City, TC 12345',
          taxId: 'VEN999999999',
          paymentTerms: 30,
          status: 'Active',
          services: ['Web Development', 'Mobile Apps', 'Consulting'],
          payoutTerms: 'Net 30 days from invoice date',
          companyId: testCompany.id
        }
      });
    });

    it('should get vendor details with manager permissions', async () => {
      const response = await agent
        .get(`/api/vendors/${testVendor.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testVendor.id,
        name: 'Detail Test Vendor',
        email: 'detail@testvendor.com',
        phone: '+1-555-0199',
        address: '123 Detail Street, Test City, TC 12345',
        taxId: 'VEN999999999',
        paymentTerms: 30,
        status: 'Active',
        services: ['Web Development', 'Mobile Apps', 'Consulting'],
        payoutTerms: 'Net 30 days from invoice date',
        companyId: testCompany.id
      });
    });

    it('should return 404 for non-existent vendor', async () => {
      const response = await agent
        .get('/api/vendors/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should return 403 for vendor from different company', async () => {
      // Create vendor for different company
      const otherCompany = await createTestCompany('Other Company');
      const otherVendor = await prisma.vendor.create({
        data: {
          name: 'Other Company Vendor',
          email: 'other@test.com',
          paymentTerms: 30,
          services: ['Other Service'],
          companyId: otherCompany.id
        }
      });

      const response = await agent
        .get(`/api/vendors/${otherVendor.id}`)
        .set('Authorization', managerToken)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });
  });

  describe('PUT /api/vendors/:id', () => {
    let testVendor: any;

    beforeEach(async () => {
      testVendor = await prisma.vendor.create({
        data: {
          name: 'Update Test Vendor',
          email: 'update@testvendor.com',
          phone: '+1-555-0199',
          address: '123 Update Street',
          taxId: 'VEN888888888',
          paymentTerms: 30,
          status: 'Active',
          services: ['Initial Service'],
          payoutTerms: 'Net 30',
          companyId: testCompany.id
        }
      });
    });

    it('should update vendor with valid data', async () => {
      const updateData = {
        name: 'Updated Vendor Name',
        phone: '+1-555-0200',
        address: '456 Updated Street, New City, NC 67890',
        paymentTerms: 45,
        services: ['Updated Service', 'New Service'],
        payoutTerms: 'Net 45 days'
      };

      const response = await agent
        .put(`/api/vendors/${testVendor.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testVendor.id,
        name: 'Updated Vendor Name',
        email: 'update@testvendor.com', // Unchanged
        phone: '+1-555-0200',
        address: '456 Updated Street, New City, NC 67890',
        paymentTerms: 45,
        services: ['Updated Service', 'New Service'],
        payoutTerms: 'Net 45 days'
      });

      // Verify database record
      const dbRecord = await prisma.vendor.findUnique({
        where: { id: testVendor.id }
      });
      expect(dbRecord?.name).toBe('Updated Vendor Name');
      expect(dbRecord?.services).toEqual(['Updated Service', 'New Service']);
    });

    it('should validate email uniqueness on update', async () => {
      // Create another vendor
      const otherVendor = await prisma.vendor.create({
        data: {
          name: 'Other Vendor',
          email: 'other@test.com',
          paymentTerms: 30,
          services: ['Other Service'],
          companyId: testCompany.id
        }
      });

      // Try to update first vendor with duplicate email
      const updateData = {
        email: 'other@test.com' // Duplicate
      };

      const response = await agent
        .put(`/api/vendors/${testVendor.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/duplicate|exists|unique/i);
    });

    it('should allow email update to same value', async () => {
      const updateData = {
        email: 'update@testvendor.com', // Same as current
        name: 'Same Email Vendor'
      };

      const response = await agent
        .put(`/api/vendors/${testVendor.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(200);

      expect(response.body.name).toBe('Same Email Vendor');
    });

    it('should reject updates with insufficient permissions', async () => {
      const updateData = {
        name: 'Unauthorized Update'
      };

      const response = await agent
        .put(`/api/vendors/${testVendor.id}`)
        .set('Authorization', employeeToken)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });

    it('should validate services array on update', async () => {
      const invalidUpdate = {
        services: [] // Empty services
      };

      const response = await agent
        .put(`/api/vendors/${testVendor.id}`)
        .set('Authorization', managerToken)
        .send(invalidUpdate)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/services|required|empty/i);
    });
  });

  describe('DELETE /api/vendors/:id', () => {
    let testVendor: any;

    beforeEach(async () => {
      testVendor = await prisma.vendor.create({
        data: {
          name: 'Delete Test Vendor',
          email: 'delete@testvendor.com',
          paymentTerms: 30,
          status: 'Active',
          services: ['Delete Test Service'],
          companyId: testCompany.id
        }
      });
    });

    it('should delete vendor with manager permissions', async () => {
      const response = await agent
        .delete(`/api/vendors/${testVendor.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toMatch(/deleted|success/i);

      // Verify database record is deleted
      const dbRecord = await prisma.vendor.findUnique({
        where: { id: testVendor.id }
      });
      expect(dbRecord).toBeNull();
    });

    it('should return 404 for non-existent vendor', async () => {
      const response = await agent
        .delete('/api/vendors/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should reject deletion with insufficient permissions', async () => {
      const response = await agent
        .delete(`/api/vendors/${testVendor.id}`)
        .set('Authorization', employeeToken)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);

      // Verify record still exists
      const dbRecord = await prisma.vendor.findUnique({
        where: { id: testVendor.id }
      });
      expect(dbRecord).toBeTruthy();
    });

    it('should prevent deletion of vendors with outstanding bills', async () => {
      // Create a bill for the vendor
      await prisma.bill.create({
        data: {
          billNumber: 'BILL-TEST-001',
          vendorId: testVendor.id,
          issueDate: new Date('2024-01-15'),
          dueDate: new Date('2024-02-14'),
          subtotal: 5000,
          taxRate: 8.5,
          taxAmount: 425,
          total: 5425,
          description: 'Outstanding bill item',
          category: 'Services',
          status: 'Sent',
          createdBy: testManager.id,
          companyId: testCompany.id
        }
      });

      const response = await agent
        .delete(`/api/vendors/${testVendor.id}`)
        .set('Authorization', managerToken)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/outstanding|cannot delete|bills/i);

      // Verify record still exists
      const dbRecord = await prisma.vendor.findUnique({
        where: { id: testVendor.id }
      });
      expect(dbRecord).toBeTruthy();
    });
  });

  describe('Vendor Analytics and Reporting', () => {
    beforeEach(async () => {
      // Create vendors with different payment terms and statuses
      const vendors = [
        {
          name: 'Premium Vendor',
          email: 'premium@test.com',
          paymentTerms: 30,
          status: 'Active',
          services: ['Premium Services'],
          companyId: testCompany.id
        },
        {
          name: 'Standard Vendor',
          email: 'standard@test.com',
          paymentTerms: 45,
          status: 'Active',
          services: ['Standard Services'],
          companyId: testCompany.id
        },
        {
          name: 'Inactive Vendor',
          email: 'inactive@test.com',
          paymentTerms: 15,
          status: 'Inactive',
          services: ['Inactive Services'],
          companyId: testCompany.id
        }
      ];

      await prisma.vendor.createMany({ data: vendors });
    });

    it('should provide vendor payment terms analysis', async () => {
      const response = await agent
        .get('/api/vendors/analytics')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('paymentTermsBreakdown');
      expect(response.body.paymentTermsBreakdown).toHaveProperty('30'); // Premium vendor
      expect(response.body.paymentTermsBreakdown).toHaveProperty('45'); // Standard vendor
      expect(response.body.paymentTermsBreakdown).toHaveProperty('15'); // Inactive vendor
    });

    it('should provide vendor status distribution', async () => {
      const response = await agent
        .get('/api/vendors/analytics')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('statusDistribution');
      expect(response.body.statusDistribution.Active).toBe(2); // Premium + Standard
      expect(response.body.statusDistribution.Inactive).toBe(1); // Inactive vendor
    });

    it('should provide service category breakdown', async () => {
      const response = await agent
        .get('/api/vendors/analytics')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('serviceBreakdown');
      expect(response.body.serviceBreakdown).toHaveProperty('Premium Services');
      expect(response.body.serviceBreakdown).toHaveProperty('Standard Services');
      expect(response.body.serviceBreakdown).toHaveProperty('Inactive Services');
    });
  });
});
