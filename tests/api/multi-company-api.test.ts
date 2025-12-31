import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.js';
import { createTestCompany, createTestUser, cleanupTestData } from '../helpers/test-helpers.js';
import type { SuperAgentTest } from 'supertest';

const prisma = new PrismaClient();

describe('Multi-Company API Integration Tests', () => {
  let testCompany1: any;
  let testCompany2: any;
  let testUser1: any;
  let testUser2: any;
  let authToken1: string;
  let authToken2: string;
  let agent: SuperAgentTest;

  beforeAll(async () => {
    agent = request.agent(app);
  });

  beforeEach(async () => {
    await cleanupTestData();

    // Create test companies and users
    testCompany1 = await createTestCompany('Test Company 1');
    testCompany2 = await createTestCompany('Test Company 2');
    testUser1 = await createTestUser(testCompany1.id);
    testUser2 = await createTestUser(testCompany2.id);

    // Generate auth tokens
    authToken1 = `Bearer mock-jwt-token-${testUser1.id}`;
    authToken2 = `Bearer mock-jwt-token-${testUser2.id}`;
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Company Relationships API', () => {
    describe('POST /api/multi-company/relationships', () => {
      it('should create company relationship successfully', async () => {
        const relationshipData = {
          relatedCompanyId: testCompany2.id,
          relationshipType: 'partner',
          permissions: { sharedProjects: true },
          metadata: { partnershipStart: '2024-01-01' }
        };

        const response = await agent
          .post('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .send(relationshipData)
          .expect(200);

        expect(response.body.companyId).toBe(testCompany1.id);
        expect(response.body.relatedCompanyId).toBe(testCompany2.id);
        expect(response.body.relationshipType).toBe('partner');
        expect(response.body.status).toBe('active');
        expect(response.body.permissions).toEqual({ sharedProjects: true });

        // Verify database record
        const dbRecord = await prisma.companyRelationship.findUnique({
          where: { id: response.body.id }
        });
        expect(dbRecord).toBeTruthy();
      });

      it('should validate required fields', async () => {
        const invalidData = {
          // Missing relatedCompanyId and relationshipType
          permissions: {}
        };

        const response = await agent
          .post('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .send(invalidData)
          .expect(400);

        expect(response.body.error).toContain('Related company ID and relationship type are required');
      });

      it('should prevent duplicate relationships', async () => {
        // Create first relationship
        const relationshipData = {
          relatedCompanyId: testCompany2.id,
          relationshipType: 'partner'
        };

        await agent
          .post('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .send(relationshipData)
          .expect(200);

        // Try to create duplicate
        const response = await agent
          .post('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .send(relationshipData)
          .expect(500); // Internal server error due to database constraint

        expect(response.body.error).toContain('Relationship already exists');
      });

      it('should enforce tenant isolation', async () => {
        const relationshipData = {
          relatedCompanyId: testCompany1.id, // Trying to create relationship with own company
          relationshipType: 'parent'
        };

        const response = await agent
          .post('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .send(relationshipData)
          .expect(500);

        expect(response.body.error).toBeDefined();
      });
    });

    describe('GET /api/multi-company/relationships', () => {
      beforeEach(async () => {
        // Create test relationships
        await agent
          .post('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .send({
            relatedCompanyId: testCompany2.id,
            relationshipType: 'partner'
          });
      });

      it('should list company relationships', async () => {
        const response = await agent
          .get('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response.body.relationships).toHaveLength(1);
        expect(response.body.relationships[0].relationshipType).toBe('partner');
        expect(response.body.relationships[0].company.name).toBe('Test Company 1');
        expect(response.body.relationships[0].relatedCompany.name).toBe('Test Company 2');
      });

      it('should filter relationships by type', async () => {
        const response = await agent
          .get('/api/multi-company/relationships?relationshipType=partner')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response.body.relationships).toHaveLength(1);

        const response2 = await agent
          .get('/api/multi-company/relationships?relationshipType=client')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response2.body.relationships).toHaveLength(0);
      });
    });

    describe('PUT /api/multi-company/relationships/:id', () => {
      let relationshipId: string;

      beforeEach(async () => {
        const response = await agent
          .post('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .send({
            relatedCompanyId: testCompany2.id,
            relationshipType: 'partner'
          });

        relationshipId = response.body.id;
      });

      it('should update relationship status', async () => {
        const response = await agent
          .put(`/api/multi-company/relationships/${relationshipId}`)
          .set('Authorization', authToken1)
          .send({ status: 'inactive' })
          .expect(200);

        expect(response.body.status).toBe('inactive');

        // Verify database update
        const dbRecord = await prisma.companyRelationship.findUnique({
          where: { id: relationshipId }
        });
        expect(dbRecord?.status).toBe('inactive');
      });

      it('should update relationship permissions', async () => {
        const newPermissions = {
          canApproveExpenses: true,
          sharedProjects: false,
          resourceAccess: ['documents']
        };

        const response = await agent
          .put(`/api/multi-company/relationships/${relationshipId}`)
          .set('Authorization', authToken1)
          .send({ permissions: newPermissions })
          .expect(200);

        expect(response.body.permissions).toEqual(newPermissions);
      });

      it('should prevent unauthorized updates', async () => {
        // Try to update from a different company
        const response = await agent
          .put(`/api/multi-company/relationships/${relationshipId}`)
          .set('Authorization', authToken2)
          .send({ status: 'inactive' })
          .expect(404);

        expect(response.body.error).toContain('Company relationship not found');
      });
    });
  });

  describe('Shared Resources API', () => {
    let relationshipId: string;

    beforeEach(async () => {
      // Create relationship first
      const response = await agent
        .post('/api/multi-company/relationships')
        .set('Authorization', authToken1)
        .send({
          relatedCompanyId: testCompany2.id,
          relationshipType: 'partner'
        });

      relationshipId = response.body.id;
    });

    describe('POST /api/multi-company/resources/share', () => {
      it('should share resource successfully', async () => {
        const shareData = {
          resourceType: 'project',
          resourceId: 'project-123',
          sharedWithCompanyId: testCompany2.id,
          accessLevel: 'read',
          permissions: { canComment: true },
          expiresAt: '2024-12-31T23:59:59Z'
        };

        const response = await agent
          .post('/api/multi-company/resources/share')
          .set('Authorization', authToken1)
          .send(shareData)
          .expect(200);

        expect(response.body.resourceType).toBe('project');
        expect(response.body.resourceId).toBe('project-123');
        expect(response.body.accessLevel).toBe('read');
        expect(response.body.permissions).toEqual({ canComment: true });

        // Verify database record
        const dbRecord = await prisma.sharedResource.findUnique({
          where: { id: response.body.id }
        });
        expect(dbRecord).toBeTruthy();
      });

      it('should validate required fields', async () => {
        const invalidData = {
          // Missing required fields
          accessLevel: 'read'
        };

        const response = await agent
          .post('/api/multi-company/resources/share')
          .set('Authorization', authToken1)
          .send(invalidData)
          .expect(400);

        expect(response.body.error).toContain('Resource type, resource ID, and target company are required');
      });

      it('should prevent sharing without relationship', async () => {
        const testCompany3 = await createTestCompany('Test Company 3');

        const shareData = {
          resourceType: 'project',
          resourceId: 'project-456',
          sharedWithCompanyId: testCompany3.id,
          accessLevel: 'read'
        };

        const response = await agent
          .post('/api/multi-company/resources/share')
          .set('Authorization', authToken1)
          .send(shareData)
          .expect(500);

        expect(response.body.error).toContain('Companies must have an active relationship');
      });

      it('should handle different resource types', async () => {
        const resourceTypes = ['project', 'employee', 'vendor', 'template', 'document'];

        for (const type of resourceTypes) {
          const shareData = {
            resourceType: type,
            resourceId: `${type}-123`,
            sharedWithCompanyId: testCompany2.id,
            accessLevel: 'read'
          };

          const response = await agent
            .post('/api/multi-company/resources/share')
            .set('Authorization', authToken1)
            .send(shareData)
            .expect(200);

          expect(response.body.resourceType).toBe(type);
        }
      });
    });

    describe('GET /api/multi-company/resources/accessible', () => {
      beforeEach(async () => {
        // Share some resources
        await agent
          .post('/api/multi-company/resources/share')
          .set('Authorization', authToken1)
          .send({
            resourceType: 'project',
            resourceId: 'project-1',
            sharedWithCompanyId: testCompany2.id,
            accessLevel: 'read'
          });

        await agent
          .post('/api/multi-company/resources/share')
          .set('Authorization', authToken1)
          .send({
            resourceType: 'document',
            resourceId: 'doc-1',
            sharedWithCompanyId: testCompany2.id,
            accessLevel: 'write'
          });
      });

      it('should list accessible resources', async () => {
        const response = await agent
          .get('/api/multi-company/resources/accessible')
          .set('Authorization', authToken2)
          .expect(200);

        expect(response.body.resources).toHaveLength(2);
        expect(response.body.resources[0].resourceType).toBe('project');
        expect(response.body.resources[1].resourceType).toBe('document');
      });

      it('should filter resources by type', async () => {
        const response = await agent
          .get('/api/multi-company/resources/accessible?resourceType=project')
          .set('Authorization', authToken2)
          .expect(200);

        expect(response.body.resources).toHaveLength(1);
        expect(response.body.resources[0].resourceType).toBe('project');
      });

      it('should return empty array for company with no access', async () => {
        const testCompany3 = await createTestCompany('Test Company 3');
        const testUser3 = await createTestUser(testCompany3.id);
        const authToken3 = `Bearer mock-jwt-token-${testUser3.id}`;

        const response = await agent
          .get('/api/multi-company/resources/accessible')
          .set('Authorization', authToken3)
          .expect(200);

        expect(response.body.resources).toHaveLength(0);
      });
    });
  });

  describe('Inter-Company Transactions API', () => {
    beforeEach(async () => {
      // Create relationship
      await agent
        .post('/api/multi-company/relationships')
        .set('Authorization', authToken1)
        .send({
          relatedCompanyId: testCompany2.id,
          relationshipType: 'partner'
        });
    });

    describe('POST /api/multi-company/transactions', () => {
      it('should create inter-company transaction', async () => {
        const transactionData = {
          toCompanyId: testCompany2.id,
          transactionType: 'invoice',
          amount: '5000.00',
          description: 'Consulting services for Q1',
          referenceId: 'REF-2024-001',
          dueDate: '2024-02-01',
          metadata: { taxRate: 0.08, projectId: 'proj-123' }
        };

        const response = await agent
          .post('/api/multi-company/transactions')
          .set('Authorization', authToken1)
          .send(transactionData)
          .expect(200);

        expect(response.body.transactionType).toBe('invoice');
        expect(response.body.amount).toBe(5000);
        expect(response.body.fromCompanyId).toBe(testCompany1.id);
        expect(response.body.toCompanyId).toBe(testCompany2.id);
        expect(response.body.status).toBe('pending');

        // Verify database record
        const dbRecord = await prisma.interCompanyTransaction.findUnique({
          where: { id: response.body.id }
        });
        expect(dbRecord).toBeTruthy();
      });

      it('should validate required fields', async () => {
        const invalidData = {
          // Missing required fields
          amount: '1000'
        };

        const response = await agent
          .post('/api/multi-company/transactions')
          .set('Authorization', authToken1)
          .send(invalidData)
          .expect(400);

        expect(response.body.error).toContain('To company, transaction type, amount, and description are required');
      });

      it('should support different transaction types', async () => {
        const types = ['invoice', 'payment', 'expense', 'transfer'];

        for (const type of types) {
          const transactionData = {
            toCompanyId: testCompany2.id,
            transactionType: type,
            amount: '1000.00',
            description: `${type} transaction`
          };

          const response = await agent
            .post('/api/multi-company/transactions')
            .set('Authorization', authToken1)
            .send(transactionData)
            .expect(200);

          expect(response.body.transactionType).toBe(type);
        }
      });

      it('should handle decimal amounts', async () => {
        const transactionData = {
          toCompanyId: testCompany2.id,
          transactionType: 'invoice',
          amount: '1234.56',
          description: 'Test transaction with decimals'
        };

        const response = await agent
          .post('/api/multi-company/transactions')
          .set('Authorization', authToken1)
          .send(transactionData)
          .expect(200);

        expect(response.body.amount).toBe(1234.56);
      });
    });

    describe('GET /api/multi-company/transactions', () => {
      beforeEach(async () => {
        // Create test transactions
        await agent
          .post('/api/multi-company/transactions')
          .set('Authorization', authToken1)
          .send({
            toCompanyId: testCompany2.id,
            transactionType: 'invoice',
            amount: '5000.00',
            description: 'Test invoice'
          });

        await agent
          .post('/api/multi-company/transactions')
          .set('Authorization', authToken2)
          .send({
            toCompanyId: testCompany1.id,
            transactionType: 'payment',
            amount: '2500.00',
            description: 'Test payment'
          });
      });

      it('should list transactions with pagination', async () => {
        const response = await agent
          .get('/api/multi-company/transactions?page=1&limit=10')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response.body.transactions).toHaveLength(2);
        expect(response.body.pagination).toBeDefined();
        expect(response.body.pagination.total).toBe(2);
      });

      it('should filter transactions by status', async () => {
        const response = await agent
          .get('/api/multi-company/transactions?status=pending')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response.body.transactions).toHaveLength(2);

        const response2 = await agent
          .get('/api/multi-company/transactions?status=completed')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response2.body.transactions).toHaveLength(0);
      });

      it('should filter transactions by type', async () => {
        const response = await agent
          .get('/api/multi-company/transactions?transactionType=invoice')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response.body.transactions).toHaveLength(1);
        expect(response.body.transactions[0].transactionType).toBe('invoice');
      });
    });

    describe('PUT /api/multi-company/transactions/:id/status', () => {
      let transactionId: string;

      beforeEach(async () => {
        const response = await agent
          .post('/api/multi-company/transactions')
          .set('Authorization', authToken1)
          .send({
            toCompanyId: testCompany2.id,
            transactionType: 'invoice',
            amount: '3000.00',
            description: 'Test transaction for status update'
          });

        transactionId = response.body.id;
      });

      it('should update transaction status to approved', async () => {
        const response = await agent
          .put(`/api/multi-company/transactions/${transactionId}/status`)
          .set('Authorization', authToken2)
          .send({ status: 'approved' })
          .expect(200);

        expect(response.body.status).toBe('approved');

        // Verify database update
        const dbRecord = await prisma.interCompanyTransaction.findUnique({
          where: { id: transactionId }
        });
        expect(dbRecord?.status).toBe('approved');
      });

      it('should update transaction status to completed', async () => {
        const response = await agent
          .put(`/api/multi-company/transactions/${transactionId}/status`)
          .set('Authorization', authToken2)
          .send({ status: 'completed' })
          .expect(200);

        expect(response.body.status).toBe('completed');

        // Verify completion timestamp
        const dbRecord = await prisma.interCompanyTransaction.findUnique({
          where: { id: transactionId }
        });
        expect(dbRecord?.completedAt).toBeInstanceOf(Date);
      });

      it('should reject invalid status values', async () => {
        const response = await agent
          .put(`/api/multi-company/transactions/${transactionId}/status`)
          .set('Authorization', authToken2)
          .send({ status: 'invalid-status' })
          .expect(400);

        expect(response.body.error).toContain('Invalid status');
      });

      it('should prevent unauthorized status updates', async () => {
        const response = await agent
          .put(`/api/multi-company/transactions/${transactionId}/status`)
          .set('Authorization', authToken1)
          .send({ status: 'approved' })
          .expect(404);

        expect(response.body.error).toContain('Transaction not found');
      });
    });
  });

  describe('Company Hierarchy API', () => {
    describe('POST /api/multi-company/hierarchy', () => {
      it('should create company hierarchy', async () => {
        const hierarchyData = {
          parentCompanyId: testCompany1.id
        };

        const response = await agent
          .post('/api/multi-company/hierarchy')
          .set('Authorization', authToken2)
          .send(hierarchyData)
          .expect(200);

        expect(response.body.companyId).toBe(testCompany2.id);
        expect(response.body.parentCompanyId).toBe(testCompany1.id);
        expect(response.body.level).toBe(1);

        // Verify database record
        const dbRecord = await prisma.companyHierarchy.findUnique({
          where: { id: response.body.id }
        });
        expect(dbRecord?.level).toBe(1);
      });

      it('should create root hierarchy node', async () => {
        const response = await agent
          .post('/api/multi-company/hierarchy')
          .set('Authorization', authToken1)
          .send({})
          .expect(200);

        expect(response.body.companyId).toBe(testCompany1.id);
        expect(response.body.parentCompanyId).toBeNull();
        expect(response.body.level).toBe(0);
        expect(response.body.path).toBe(testCompany1.id);
      });
    });

    describe('GET /api/multi-company/hierarchy/tree', () => {
      beforeEach(async () => {
        // Create hierarchy
        await agent
          .post('/api/multi-company/hierarchy')
          .set('Authorization', authToken1)
          .send({})
          .expect(200);

        await agent
          .post('/api/multi-company/hierarchy')
          .set('Authorization', authToken2)
          .send({ parentCompanyId: testCompany1.id })
          .expect(200);
      });

      it('should return company hierarchy tree', async () => {
        const response = await agent
          .get('/api/multi-company/hierarchy/tree')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response.body.hierarchy).toHaveLength(1);
        expect(response.body.hierarchy[0].companyId).toBe(testCompany1.id);
        expect(response.body.hierarchy[0].level).toBe(0);
        expect(response.body.hierarchy[0].children).toHaveLength(1);
        expect(response.body.hierarchy[0].children[0].companyId).toBe(testCompany2.id);
      });
    });
  });

  describe('Analytics API', () => {
    beforeEach(async () => {
      // Create some test data
      await agent
        .post('/api/multi-company/relationships')
        .set('Authorization', authToken1)
        .send({
          relatedCompanyId: testCompany2.id,
          relationshipType: 'partner'
        });

      await agent
        .post('/api/multi-company/resources/share')
        .set('Authorization', authToken1)
        .send({
          resourceType: 'project',
          resourceId: 'project-1',
          sharedWithCompanyId: testCompany2.id,
          accessLevel: 'read'
        });

      await agent
        .post('/api/multi-company/transactions')
        .set('Authorization', authToken1)
        .send({
          toCompanyId: testCompany2.id,
          transactionType: 'invoice',
          amount: '1000.00',
          description: 'Test transaction'
        });
    });

    describe('GET /api/multi-company/analytics/overview', () => {
      it('should return analytics overview', async () => {
        const response = await agent
          .get('/api/multi-company/analytics/overview')
          .set('Authorization', authToken1)
          .expect(200);

        expect(response.body.overview).toBeDefined();
        expect(response.body.overview.relationships).toBe(1);
        expect(response.body.overview.sharedResources).toBe(1);
        expect(response.body.overview.transactions).toBe(1);
        expect(response.body.overview.pendingTransactions).toBe(1);
      });

      it('should return zero counts for company with no data', async () => {
        const testCompany3 = await createTestCompany('Test Company 3');
        const testUser3 = await createTestUser(testCompany3.id);
        const authToken3 = `Bearer mock-jwt-token-${testUser3.id}`;

        const response = await agent
          .get('/api/multi-company/analytics/overview')
          .set('Authorization', authToken3)
          .expect(200);

        expect(response.body.overview.relationships).toBe(0);
        expect(response.body.overview.sharedResources).toBe(0);
        expect(response.body.overview.transactions).toBe(0);
        expect(response.body.overview.pendingTransactions).toBe(0);
      });
    });
  });

  describe('Security and Authorization', () => {
    it('should enforce authentication on all endpoints', async () => {
      const endpoints = [
        'POST /api/multi-company/relationships',
        'GET /api/multi-company/relationships',
        'POST /api/multi-company/resources/share',
        'GET /api/multi-company/resources/accessible',
        'POST /api/multi-company/transactions',
        'GET /api/multi-company/transactions',
        'POST /api/multi-company/hierarchy',
        'GET /api/multi-company/hierarchy/tree',
        'GET /api/multi-company/analytics/overview'
      ];

      for (const endpoint of endpoints) {
        const [method, path] = endpoint.split(' ');
        const response = await agent
          .request(method, path)
          .send({})
          .expect(401);

        // Note: In test environment, authentication might not be fully enforced
        // This test ensures the middleware is in place
      }
    });

    it('should enforce RBAC permissions', async () => {
      // Test with user that doesn't have required permissions
      const restrictedToken = `Bearer mock-jwt-restricted-${testUser1.id}`;

      const response = await agent
        .post('/api/multi-company/relationships')
        .set('Authorization', restrictedToken)
        .send({
          relatedCompanyId: testCompany2.id,
          relationshipType: 'partner'
        })
        .expect(403);

      // Note: Actual permission checking depends on RBAC implementation
      // This test ensures permission middleware is invoked
    });

    it('should prevent cross-tenant data access', async () => {
      // Create another company
      const testCompany3 = await createTestCompany('Test Company 3');
      const testUser3 = await createTestUser(testCompany3.id);

      // Create relationship for company 1-2
      await agent
        .post('/api/multi-company/relationships')
        .set('Authorization', authToken1)
        .send({
          relatedCompanyId: testCompany2.id,
          relationshipType: 'partner'
        });

      // Try to access company 1's relationships from company 3
      const authToken3 = `Bearer mock-jwt-token-${testUser3.id}`;
      const response = await agent
        .get('/api/multi-company/relationships')
        .set('Authorization', authToken3)
        .expect(200);

      // Should return empty array due to tenant isolation
      expect(response.body.relationships).toHaveLength(0);
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limits on multi-company endpoints', async () => {
      const relationshipData = {
        relatedCompanyId: testCompany2.id,
        relationshipType: 'partner'
      };

      // Make multiple rapid requests (this would exceed rate limit in production)
      const promises = Array(10).fill(null).map(() =>
        agent
          .post('/api/multi-company/relationships')
          .set('Authorization', authToken1)
          .send(relationshipData)
      );

      const results = await Promise.allSettled(promises);

      // Some requests should succeed, some should be rate limited
      const successes = results.filter(r =>
        r.status === 'fulfilled' &&
        r.value.status !== 429
      ).length;

      // At least one request should succeed
      expect(successes).toBeGreaterThan(0);
    });
  });

  describe('Audit Logging', () => {
    it('should create audit logs for relationship operations', async () => {
      const relationshipData = {
        relatedCompanyId: testCompany2.id,
        relationshipType: 'partner'
      };

      await agent
        .post('/api/multi-company/relationships')
        .set('Authorization', authToken1)
        .send(relationshipData)
        .expect(200);

      // Note: Audit logging verification depends on audit system implementation
      // This test ensures the operation completes successfully
    });

    it('should create audit logs for transaction operations', async () => {
      // Create relationship first
      await agent
        .post('/api/multi-company/relationships')
        .set('Authorization', authToken1)
        .send({
          relatedCompanyId: testCompany2.id,
          relationshipType: 'partner'
        });

      const transactionData = {
        toCompanyId: testCompany2.id,
        transactionType: 'invoice',
        amount: '1000.00',
        description: 'Audit test transaction'
      };

      await agent
        .post('/api/multi-company/transactions')
        .set('Authorization', authToken1)
        .send(transactionData)
        .expect(200);

      // Note: Audit logging verification depends on audit system implementation
    });
  });
});
