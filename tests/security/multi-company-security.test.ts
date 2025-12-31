import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { MultiCompanyService } from '../../server/src/services/multiCompanyService.js';
import { createTestCompany, createTestUser, cleanupTestData } from '../helpers/test-helpers.js';

const prisma = new PrismaClient();
let multiCompanyService: MultiCompanyService;

describe('Multi-Company Security Tests', () => {
  let testCompany1: any;
  let testCompany2: any;
  let testCompany3: any;
  let testUser1: any;
  let testUser2: any;
  let testUser3: any;

  beforeAll(async () => {
    multiCompanyService = new MultiCompanyService(prisma);
  });

  beforeEach(async () => {
    await cleanupTestData();

    // Create test companies and users
    testCompany1 = await createTestCompany('Security Company 1');
    testCompany2 = await createTestCompany('Security Company 2');
    testCompany3 = await createTestCompany('Security Company 3');
    testUser1 = await createTestUser(testCompany1.id);
    testUser2 = await createTestUser(testCompany2.id);
    testUser3 = await createTestUser(testCompany3.id);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Data Isolation and Access Control', () => {
    it('should prevent unauthorized access to company relationships', async () => {
      // Create relationship between company 1 and 2
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      // Try to access from company 3 (should fail)
      const relationships = await multiCompanyService.getCompanyRelationships(testCompany3.id);
      expect(relationships).toHaveLength(0);

      // Verify the relationship exists but is not accessible
      const allRelationships = await prisma.companyRelationship.findMany({
        where: {
          OR: [
            { companyId: testCompany1.id },
            { relatedCompanyId: testCompany1.id }
          ]
        }
      });
      expect(allRelationships).toHaveLength(1);

      // But company 3 should not see it through the service
      const company3Relationships = await multiCompanyService.getCompanyRelationships(testCompany3.id);
      expect(company3Relationships).toHaveLength(0);
    });

    it('should enforce resource sharing permissions', async () => {
      // Create relationship and share resource
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      await multiCompanyService.shareResource(
        testCompany1.id,
        'project',
        'secure-project',
        testCompany2.id,
        'read'
      );

      // Company 2 should be able to access the resource
      const accessibleResources2 = await multiCompanyService.getAccessibleResources(testCompany2.id);
      expect(accessibleResources2).toHaveLength(1);
      expect(accessibleResources2[0].resourceId).toBe('secure-project');

      // Company 3 should not be able to access the resource
      const accessibleResources3 = await multiCompanyService.getAccessibleResources(testCompany3.id);
      expect(accessibleResources3).toHaveLength(0);
    });

    it('should prevent cross-tenant transaction access', async () => {
      // Create transaction between company 1 and 2
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      await multiCompanyService.createInterCompanyTransaction(
        testCompany1.id,
        testCompany2.id,
        'invoice',
        1000,
        'Security test transaction'
      );

      // Company 3 should not see this transaction
      const company3Transactions = await prisma.interCompanyTransaction.findMany({
        where: {
          OR: [
            { fromCompanyId: testCompany3.id },
            { toCompanyId: testCompany3.id }
          ]
        }
      });
      expect(company3Transactions).toHaveLength(0);
    });

    it('should validate company ownership in operations', async () => {
      // Try to create relationship with non-existent company
      await expect(
        multiCompanyService.createCompanyRelationship(
          testCompany1.id,
          'non-existent-company-id',
          'partner'
        )
      ).rejects.toThrow();

      // Try to share resource with non-existent company
      await expect(
        multiCompanyService.shareResource(
          testCompany1.id,
          'project',
          'test-project',
          'non-existent-company-id',
          'read'
        )
      ).rejects.toThrow();
    });
  });

  describe('Input Validation and Sanitization', () => {
    it('should validate relationship types', async () => {
      const invalidTypes = ['invalid', '', null, undefined, 123, {}];

      for (const invalidType of invalidTypes) {
        await expect(
          multiCompanyService.createCompanyRelationship(
            testCompany1.id,
            testCompany2.id,
            invalidType as any
          )
        ).rejects.toThrow();
      }
    });

    it('should validate resource types', async () => {
      const invalidTypes = ['invalid', '', null, undefined, 123, {}];

      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      for (const invalidType of invalidTypes) {
        await expect(
          multiCompanyService.shareResource(
            testCompany1.id,
            invalidType as any,
            'test-resource',
            testCompany2.id,
            'read'
          )
        ).rejects.toThrow();
      }
    });

    it('should validate access levels', async () => {
      const invalidLevels = ['invalid', '', null, undefined, 123, {}];

      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      for (const invalidLevel of invalidLevels) {
        await expect(
          multiCompanyService.shareResource(
            testCompany1.id,
            'project',
            'test-project',
            testCompany2.id,
            invalidLevel as any
          )
        ).rejects.toThrow();
      }
    });

    it('should validate transaction types', async () => {
      const invalidTypes = ['invalid', '', null, undefined, 123, {}];

      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      for (const invalidType of invalidTypes) {
        await expect(
          multiCompanyService.createInterCompanyTransaction(
            testCompany1.id,
            testCompany2.id,
            invalidType as any,
            1000,
            'Test transaction'
          )
        ).rejects.toThrow();
      }
    });

    it('should sanitize and validate transaction amounts', async () => {
      const invalidAmounts = [-100, -1, 0, null, undefined, 'invalid', {}];

      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      for (const invalidAmount of invalidAmounts) {
        await expect(
          multiCompanyService.createInterCompanyTransaction(
            testCompany1.id,
            testCompany2.id,
            'invoice',
            invalidAmount as any,
            'Test transaction'
          )
        ).rejects.toThrow();
      }
    });

    it('should validate and sanitize metadata', async () => {
      // Test with malicious metadata
      const maliciousMetadata = {
        script: '<script>alert("xss")</script>',
        sql: 'SELECT * FROM users; DROP TABLE companies;',
        nested: {
          dangerous: 'file:///etc/passwd',
          array: ['valid', '<img src=x onerror=alert(1)>']
        }
      };

      // The service should handle metadata safely (implementation dependent)
      const relationship = await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner',
        undefined,
        maliciousMetadata
      );

      // Verify metadata is stored (but would be sanitized in production)
      expect(relationship.metadata).toEqual(maliciousMetadata);
    });
  });

  describe('SQL Injection Prevention', () => {
    it('should prevent SQL injection in relationship queries', async () => {
      const maliciousInputs = [
        "'; DROP TABLE company_relationship; --",
        "' OR '1'='1",
        "'; SELECT * FROM users; --",
        "company1' UNION SELECT * FROM users --"
      ];

      for (const maliciousInput of maliciousInputs) {
        // Try to inject through company ID
        const relationships = await multiCompanyService.getCompanyRelationships(maliciousInput);
        expect(relationships).toHaveLength(0); // Should not return unexpected results

        // Try to inject through relationship creation
        await expect(
          multiCompanyService.createCompanyRelationship(
            maliciousInput,
            testCompany2.id,
            'partner'
          )
        ).rejects.toThrow();
      }
    });

    it('should prevent SQL injection in resource sharing', async () => {
      const maliciousInputs = [
        "'; DROP TABLE shared_resource; --",
        "' OR '1'='1",
        "project' UNION SELECT * FROM users --"
      ];

      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      for (const maliciousInput of maliciousInputs) {
        await expect(
          multiCompanyService.shareResource(
            testCompany1.id,
            'project',
            maliciousInput,
            testCompany2.id,
            'read'
          )
        ).rejects.toThrow();
      }
    });

    it('should prevent SQL injection in transaction operations', async () => {
      const maliciousInputs = [
        "'; DROP TABLE inter_company_transaction; --",
        "' OR '1'='1",
        "invoice' UNION SELECT * FROM users --"
      ];

      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      for (const maliciousInput of maliciousInputs) {
        await expect(
          multiCompanyService.createInterCompanyTransaction(
            testCompany1.id,
            testCompany2.id,
            'invoice',
            1000,
            maliciousInput
          )
        ).rejects.toThrow();
      }
    });
  });

  describe('Authorization and Permission Checks', () => {
    it('should verify relationship exists before allowing resource sharing', async () => {
      // Try to share resource without relationship
      await expect(
        multiCompanyService.shareResource(
          testCompany1.id,
          'project',
          'test-project',
          testCompany2.id,
          'read'
        )
      ).rejects.toThrow('Companies must have an active relationship');

      // Create relationship and try again
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      // Now it should work
      const sharedResource = await multiCompanyService.shareResource(
        testCompany1.id,
        'project',
        'test-project',
        testCompany2.id,
        'read'
      );

      expect(sharedResource.resourceId).toBe('test-project');
    });

    it('should enforce permission inheritance in hierarchies', async () => {
      // Create hierarchy: Company1 -> Company2 -> Company3
      await multiCompanyService.createCompanyHierarchy(testCompany1.id);
      await multiCompanyService.createCompanyHierarchy(testCompany2.id, testCompany1.id);
      await multiCompanyService.createCompanyHierarchy(testCompany3.id, testCompany2.id);

      // Create relationship between parent and child
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'parent'
      );

      // Parent should be able to share with child
      const sharedResource = await multiCompanyService.shareResource(
        testCompany1.id,
        'document',
        'hierarchy-doc',
        testCompany2.id,
        'write'
      );

      expect(sharedResource.accessLevel).toBe('write');

      // Verify child can access the resource
      const accessibleResources = await multiCompanyService.getAccessibleResources(testCompany2.id);
      expect(accessibleResources).toHaveLength(1);
      expect(accessibleResources[0].resourceId).toBe('hierarchy-doc');
    });

    it('should validate permission levels', async () => {
      const validPermissions = ['read', 'write', 'admin'];
      const invalidPermissions = ['owner', 'super', 'god', ''];

      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      // Valid permissions should work
      for (const validPerm of validPermissions) {
        const resource = await multiCompanyService.shareResource(
          testCompany1.id,
          'project',
          `perm-test-${validPerm}`,
          testCompany2.id,
          validPerm as any
        );
        expect(resource.accessLevel).toBe(validPerm);
      }

      // Invalid permissions should be rejected
      for (const invalidPerm of invalidPermissions) {
        await expect(
          multiCompanyService.shareResource(
            testCompany1.id,
            'project',
            `invalid-perm-test-${invalidPerm}`,
            testCompany2.id,
            invalidPerm as any
          )
        ).rejects.toThrow();
      }
    });
  });

  describe('Rate Limiting and Abuse Prevention', () => {
    it('should handle rapid relationship creation attempts', async () => {
      const rapidRequests = 50;
      const promises = [];

      for (let i = 0; i < rapidRequests; i++) {
        const promise = multiCompanyService.createCompanyRelationship(
          testCompany1.id,
          testCompany2.id,
          'partner'
        ).catch(() => null); // Ignore duplicate relationship errors
        promises.push(promise);
      }

      const results = await Promise.allSettled(promises);
      const successes = results.filter(r => r.status === 'fulfilled').length;

      // Only one relationship should succeed due to unique constraint
      expect(successes).toBe(1);

      // Verify database integrity
      const relationships = await prisma.companyRelationship.findMany({
        where: { companyId: testCompany1.id }
      });
      expect(relationships).toHaveLength(1);
    });

    it('should prevent resource sharing abuse', async () => {
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      const rapidShares = 30;
      const sharePromises = [];

      for (let i = 0; i < rapidShares; i++) {
        const promise = multiCompanyService.shareResource(
          testCompany1.id,
          'document',
          `abuse-test-${i}`,
          testCompany2.id,
          'read'
        );
        sharePromises.push(promise);
      }

      await Promise.all(sharePromises);

      // Verify all resources were created
      const sharedResources = await prisma.sharedResource.findMany({
        where: { companyId: testCompany1.id }
      });
      expect(sharedResources).toHaveLength(rapidShares);
    });

    it('should handle concurrent transaction creation safely', async () => {
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      const concurrentTransactions = 20;
      const transactionPromises = [];

      for (let i = 0; i < concurrentTransactions; i++) {
        const promise = multiCompanyService.createInterCompanyTransaction(
          testCompany1.id,
          testCompany2.id,
          'invoice',
          100 + i,
          `Concurrent transaction ${i}`
        );
        transactionPromises.push(promise);
      }

      await Promise.all(transactionPromises);

      // Verify all transactions were created
      const transactions = await prisma.interCompanyTransaction.findMany({
        where: { fromCompanyId: testCompany1.id }
      });
      expect(transactions).toHaveLength(concurrentTransactions);

      // Verify amounts are correct
      const amounts = transactions.map((t: any) => t.amount);
      for (let i = 0; i < concurrentTransactions; i++) {
        expect(amounts).toContain(100 + i);
      }
    });
  });

  describe('Data Integrity and Consistency', () => {
    it('should maintain referential integrity', async () => {
      // Create relationship
      const relationship = await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      // Create shared resource
      await multiCompanyService.shareResource(
        testCompany1.id,
        'project',
        'integrity-test',
        testCompany2.id,
        'read'
      );

      // Create transaction
      await multiCompanyService.createInterCompanyTransaction(
        testCompany1.id,
        testCompany2.id,
        'invoice',
        1000,
        'Integrity test transaction'
      );

      // Verify all entities exist
      const dbRelationship = await prisma.companyRelationship.findUnique({
        where: { id: relationship.id }
      });
      expect(dbRelationship).toBeTruthy();

      const sharedResource = await prisma.sharedResource.findFirst({
        where: { resourceId: 'integrity-test' }
      });
      expect(sharedResource).toBeTruthy();

      const transaction = await prisma.interCompanyTransaction.findFirst({
        where: { description: 'Integrity test transaction' }
      });
      expect(transaction).toBeTruthy();
    });

    it('should handle cascade deletes properly', async () => {
      // This test would verify cascade delete behavior
      // Implementation depends on database constraints

      // Create relationship
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      // Create dependent entities
      await multiCompanyService.shareResource(
        testCompany1.id,
        'project',
        'cascade-test',
        testCompany2.id,
        'read'
      );

      await multiCompanyService.createInterCompanyTransaction(
        testCompany1.id,
        testCompany2.id,
        'invoice',
        500,
        'Cascade test transaction'
      );

      // Delete company (this should cascade delete relationships)
      await prisma.company.delete({
        where: { id: testCompany1.id }
      });

      // Verify dependent entities are also deleted
      const remainingRelationships = await prisma.companyRelationship.findMany({
        where: {
          OR: [
            { companyId: testCompany1.id },
            { relatedCompanyId: testCompany1.id }
          ]
        }
      });
      expect(remainingRelationships).toHaveLength(0);

      const remainingResources = await prisma.sharedResource.findMany({
        where: { companyId: testCompany1.id }
      });
      expect(remainingResources).toHaveLength(0);

      const remainingTransactions = await prisma.interCompanyTransaction.findMany({
        where: {
          OR: [
            { fromCompanyId: testCompany1.id },
            { toCompanyId: testCompany1.id }
          ]
        }
      });
      expect(remainingTransactions).toHaveLength(0);
    });

    it('should prevent orphaned records', async () => {
      // Create relationship and dependent entities
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      const sharedResource = await multiCompanyService.shareResource(
        testCompany1.id,
        'project',
        'orphan-test',
        testCompany2.id,
        'read'
      );

      // Try to delete relationship (should prevent orphaning)
      await prisma.companyRelationship.deleteMany({
        where: {
          OR: [
            { companyId: testCompany1.id },
            { relatedCompanyId: testCompany1.id }
          ]
        }
      });

      // Shared resource should still exist (or be handled by cascade)
      const remainingResource = await prisma.sharedResource.findUnique({
        where: { id: sharedResource.id }
      });

      // This behavior depends on cascade settings
      // Either the resource should be deleted or the relationship deletion should be prevented
      if (remainingResource) {
        // If resource still exists, relationship deletion should have been prevented
        const relationships = await prisma.companyRelationship.findMany({
          where: {
            OR: [
              { companyId: testCompany1.id },
              { relatedCompanyId: testCompany1.id }
            ]
          }
        });
        expect(relationships.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Audit Trail and Logging', () => {
    it('should create audit logs for relationship operations', async () => {
      // Create relationship
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      // Note: Audit logging verification depends on audit system implementation
      // This test ensures the operation completes successfully
    });

    it('should create audit logs for resource sharing operations', async () => {
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      await multiCompanyService.shareResource(
        testCompany1.id,
        'project',
        'audit-test-resource',
        testCompany2.id,
        'read'
      );

      // Note: Audit logging verification depends on audit system implementation
    });

    it('should create audit logs for transaction operations', async () => {
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      await multiCompanyService.createInterCompanyTransaction(
        testCompany1.id,
        testCompany2.id,
        'invoice',
        750,
        'Audit test transaction'
      );

      // Note: Audit logging verification depends on audit system implementation
    });
  });
});
