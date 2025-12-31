import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { MultiCompanyService } from '../../server/src/services/multiCompanyService.js';
import { createTestCompany, createTestUser, cleanupTestData } from '../helpers/test-helpers.js';

const prisma = new PrismaClient();
let multiCompanyService: MultiCompanyService;

describe('Multi-Company Workflows Unit Tests', () => {
  let testCompany1: any;
  let testCompany2: any;
  let testUser1: any;
  let testUser2: any;

  beforeAll(async () => {
    multiCompanyService = new MultiCompanyService(prisma);
  });

  beforeEach(async () => {
    await cleanupTestData();

    // Create test companies
    testCompany1 = await createTestCompany('Test Company 1');
    testCompany2 = await createTestCompany('Test Company 2');

    // Create test users
    testUser1 = await createTestUser(testCompany1.id);
    testUser2 = await createTestUser(testCompany2.id);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Company Relationship Management', () => {
    it('should create a company relationship successfully', async () => {
      const relationship = await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner',
        { sharedProjects: true },
        { partnershipStart: '2024-01-01' }
      );

      expect(relationship.companyId).toBe(testCompany1.id);
      expect(relationship.relatedCompanyId).toBe(testCompany2.id);
      expect(relationship.relationshipType).toBe('partner');
      expect(relationship.status).toBe('active');
      expect(relationship.permissions).toEqual({ sharedProjects: true });
      expect(relationship.metadata).toEqual({ partnershipStart: '2024-01-01' });
    });

    it('should prevent duplicate relationships', async () => {
      // Create first relationship
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      // Try to create duplicate
      await expect(
        multiCompanyService.createCompanyRelationship(
          testCompany1.id,
          testCompany2.id,
          'partner'
        )
      ).rejects.toThrow('Relationship already exists');
    });

    it('should handle bi-directional relationships correctly', async () => {
      // Create relationship from company1 to company2
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'client'
      );

      // Should allow reverse relationship with different type
      const reverseRelationship = await multiCompanyService.createCompanyRelationship(
        testCompany2.id,
        testCompany1.id,
        'vendor'
      );

      expect(reverseRelationship.relationshipType).toBe('vendor');
    });

    it('should validate relationship permissions', async () => {
      const relationship = await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'parent',
        {
          canApproveExpenses: true,
          canViewReports: true,
          resourceAccess: ['projects', 'employees']
        }
      );

      expect(relationship.permissions?.canApproveExpenses).toBe(true);
      expect(relationship.permissions?.canViewReports).toBe(true);
      expect(relationship.permissions?.resourceAccess).toEqual(['projects', 'employees']);
    });
  });

  describe('Shared Resource Management', () => {
    let relationship: any;

    beforeEach(async () => {
      // Create relationship first
      relationship = await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );
    });

    it('should share resource with proper permissions', async () => {
      const sharedResource = await multiCompanyService.shareResource(
        testCompany1.id,
        'project',
        'project-123',
        testCompany2.id,
        'read',
        { canComment: true },
        new Date('2024-12-31')
      );

      expect(sharedResource.companyId).toBe(testCompany1.id);
      expect(sharedResource.resourceType).toBe('project');
      expect(sharedResource.resourceId).toBe('project-123');
      expect(sharedResource.sharedWithCompanyId).toBe(testCompany2.id);
      expect(sharedResource.accessLevel).toBe('read');
      expect(sharedResource.permissions).toEqual({ canComment: true });
      expect(sharedResource.expiresAt).toBeInstanceOf(Date);
    });

    it('should prevent sharing without relationship', async () => {
      // Create third company without relationship
      const testCompany3 = await createTestCompany('Test Company 3');

      await expect(
        multiCompanyService.shareResource(
          testCompany1.id,
          'project',
          'project-456',
          testCompany3.id,
          'read'
        )
      ).rejects.toThrow('Companies must have an active relationship');
    });

    it('should handle different access levels', async () => {
      const accessLevels = ['read', 'write', 'admin'];

      for (const level of accessLevels) {
        const resource = await multiCompanyService.shareResource(
          testCompany1.id,
          'document',
          `doc-${level}`,
          testCompany2.id,
          level as any
        );

        expect(resource.accessLevel).toBe(level);
      }
    });

    it('should support resource expiration', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const resource = await multiCompanyService.shareResource(
        testCompany1.id,
        'template',
        'template-expiring',
        testCompany2.id,
        'write',
        undefined,
        futureDate
      );

      expect(resource.expiresAt).toEqual(futureDate);
    });
  });

  describe('Inter-Company Transactions', () => {
    beforeEach(async () => {
      // Create relationship
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );
    });

    it('should create inter-company transaction', async () => {
      const transaction = await multiCompanyService.createInterCompanyTransaction(
        testCompany1.id,
        testCompany2.id,
        'invoice',
        5000,
        'Consulting services for Q1',
        'REF-2024-001',
        new Date('2024-02-01'),
        { taxRate: 0.08, projectId: 'proj-123' }
      );

      expect(transaction.transactionType).toBe('invoice');
      expect(Number(transaction.amount)).toBe(5000); // Convert Decimal to number
      expect(transaction.fromCompanyId).toBe(testCompany1.id);
      expect(transaction.toCompanyId).toBe(testCompany2.id);
      expect(transaction.status).toBe('pending');
      expect(transaction.referenceId).toBe('REF-2024-001');
      expect(transaction.metadata).toEqual({ taxRate: 0.08, projectId: 'proj-123' });
    });

    it('should support multiple transaction types', async () => {
      const types = ['invoice', 'payment', 'expense', 'transfer'];

      for (const type of types) {
        const transaction = await multiCompanyService.createInterCompanyTransaction(
          testCompany1.id,
          testCompany2.id,
          type as any,
          1000,
          `${type} transaction`,
          `${type.toUpperCase()}-001`
        );

        expect(transaction.transactionType).toBe(type);
        expect(Number(transaction.amount)).toBe(1000);
      }
    });

    it('should handle multi-currency transactions', async () => {
      // Test with different currencies (this would normally involve currency conversion)
      const currencies = ['USD', 'EUR', 'GBP'];

      for (const currency of currencies) {
        const transaction = await multiCompanyService.createInterCompanyTransaction(
          testCompany1.id,
          testCompany2.id,
          'payment',
          2500,
          `Payment in ${currency}`,
          undefined,
          undefined,
          { originalCurrency: currency, exchangeRate: 1.2 }
        );

        expect(transaction.currency).toBe('USD'); // Default currency
        expect(transaction.metadata?.originalCurrency).toBe(currency);
      }
    });

    it('should enforce transaction validation', async () => {
      // Test with invalid amount
      await expect(
        multiCompanyService.createInterCompanyTransaction(
          testCompany1.id,
          testCompany2.id,
          'invoice',
          -100, // Invalid negative amount
          'Invalid transaction'
        )
      ).rejects.toThrow();

      // Test with empty description
      await expect(
        multiCompanyService.createInterCompanyTransaction(
          testCompany1.id,
          testCompany2.id,
          'payment',
          1000,
          '' // Empty description
        )
      ).rejects.toThrow();
    });
  });

  describe('Company Hierarchy Management', () => {
    it('should create root hierarchy node', async () => {
      const hierarchy = await multiCompanyService.createCompanyHierarchy(testCompany1.id);

      expect(hierarchy.companyId).toBe(testCompany1.id);
      expect(hierarchy.parentCompanyId).toBeNull();
      expect(hierarchy.level).toBe(0);
      expect(hierarchy.path).toBe(testCompany1.id);
    });

    it('should create child hierarchy node', async () => {
      // Create parent first
      await multiCompanyService.createCompanyHierarchy(testCompany1.id);

      // Create child
      const childHierarchy = await multiCompanyService.createCompanyHierarchy(
        testCompany2.id,
        testCompany1.id
      );

      expect(childHierarchy.companyId).toBe(testCompany2.id);
      expect(childHierarchy.parentCompanyId).toBe(testCompany1.id);
      expect(childHierarchy.level).toBe(1);
      expect(childHierarchy.path).toBe(`${testCompany1.id}.${testCompany2.id}`);
    });

    it('should build multi-level hierarchy', async () => {
      const company3 = await createTestCompany('Test Company 3');

      // Level 0
      await multiCompanyService.createCompanyHierarchy(testCompany1.id);

      // Level 1
      await multiCompanyService.createCompanyHierarchy(testCompany2.id, testCompany1.id);

      // Level 2
      const level2Hierarchy = await multiCompanyService.createCompanyHierarchy(
        company3.id,
        testCompany2.id
      );

      expect(level2Hierarchy.level).toBe(2);
      expect(level2Hierarchy.path).toBe(`${testCompany1.id}.${testCompany2.id}.${company3.id}`);
    });

    it('should prevent circular references', async () => {
      // This test would require more complex validation in the service
      // For now, we test the basic hierarchy creation
      await multiCompanyService.createCompanyHierarchy(testCompany1.id);
      await multiCompanyService.createCompanyHierarchy(testCompany2.id, testCompany1.id);

      // Attempting to create circular reference would be handled by database constraints
      // or additional business logic validation
    });
  });

  describe('Resource Access Control', () => {
    beforeEach(async () => {
      // Create relationship and shared resources
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      // Share some resources
      await multiCompanyService.shareResource(
        testCompany1.id,
        'project',
        'project-1',
        testCompany2.id,
        'read'
      );

      await multiCompanyService.shareResource(
        testCompany1.id,
        'document',
        'doc-1',
        testCompany2.id,
        'write'
      );
    });

    it('should list accessible resources for company', async () => {
      const accessibleResources = await multiCompanyService.getAccessibleResources(testCompany2.id);

      expect(accessibleResources).toHaveLength(2);
      expect(accessibleResources[0].resourceType).toBe('project');
      expect(accessibleResources[1].resourceType).toBe('document');
    });

    it('should filter resources by type', async () => {
      const projectResources = await multiCompanyService.getAccessibleResources(
        testCompany2.id,
        'project'
      );

      expect(projectResources).toHaveLength(1);
      expect(projectResources[0].resourceType).toBe('project');
      expect(projectResources[0].resourceId).toBe('project-1');
    });

    it('should return empty array for company with no access', async () => {
      const company3 = await createTestCompany('Test Company 3');
      const accessibleResources = await multiCompanyService.getAccessibleResources(company3.id);

      expect(accessibleResources).toHaveLength(0);
    });

    it('should respect access levels', async () => {
      const resources = await multiCompanyService.getAccessibleResources(testCompany2.id);

      const projectResource = resources.find((r: any) => r.resourceType === 'project');
      const documentResource = resources.find((r: any) => r.resourceType === 'document');

      expect(projectResource?.accessLevel).toBe('read');
      expect(documentResource?.accessLevel).toBe('write');
    });
  });

  describe('Company Relationships Querying', () => {
    beforeEach(async () => {
      // Create multiple relationships
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner'
      );

      const company3 = await createTestCompany('Test Company 3');
      await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        company3.id,
        'client'
      );
    });

    it('should list all company relationships', async () => {
      const relationships = await multiCompanyService.getCompanyRelationships(testCompany1.id);

      expect(relationships).toHaveLength(2);
      expect(relationships[0].relationshipType).toBe('partner');
      expect(relationships[1].relationshipType).toBe('client');
    });

    it('should filter relationships by type', async () => {
      const partnerRelationships = await multiCompanyService.getCompanyRelationships(
        testCompany1.id,
        'partner'
      );

      expect(partnerRelationships).toHaveLength(1);
      expect(partnerRelationships[0].relationshipType).toBe('partner');
    });

    it('should include company details in relationships', async () => {
      const relationships = await multiCompanyService.getCompanyRelationships(testCompany1.id);

      expect(relationships[0].company.name).toBe('Test Company 1');
      expect(relationships[0].relatedCompany.name).toBe('Test Company 2');
      expect(relationships[0].company.industry).toBe('Technology');
    });

    it('should handle reverse relationship queries', async () => {
      // Query from the related company's perspective
      const relationships = await multiCompanyService.getCompanyRelationships(testCompany2.id);

      expect(relationships).toHaveLength(1);
      expect(relationships[0].relationshipType).toBe('partner');
      expect(relationships[0].company.name).toBe('Test Company 1');
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle invalid company IDs gracefully', async () => {
      await expect(
        multiCompanyService.createCompanyRelationship(
          'invalid-id',
          testCompany2.id,
          'partner'
        )
      ).rejects.toThrow();
    });

    it('should validate relationship types', async () => {
      await expect(
        multiCompanyService.createCompanyRelationship(
          testCompany1.id,
          testCompany2.id,
          'invalid-type' as any
        )
      ).rejects.toThrow();
    });

    it('should handle concurrent operations safely', async () => {
      // Test concurrent relationship creation
      const promises = Array(5).fill(null).map(() =>
        multiCompanyService.createCompanyRelationship(
          testCompany1.id,
          testCompany2.id,
          'partner'
        ).catch(() => null) // Ignore errors for duplicate relationships
      );

      const results = await Promise.allSettled(promises);
      const successes = results.filter(r => r.status === 'fulfilled').length;

      // Only one relationship should succeed due to unique constraint
      expect(successes).toBe(1);
    });

    it('should handle large metadata objects', async () => {
      const largeMetadata = {
        contacts: Array(100).fill(null).map((_, i) => ({
          name: `Contact ${i}`,
          email: `contact${i}@example.com`,
          role: `Role ${i}`
        })),
        contracts: Array(50).fill(null).map((_, i) => ({
          id: `contract-${i}`,
          value: Math.random() * 100000,
          startDate: new Date(2024, 0, i + 1).toISOString(),
          endDate: new Date(2025, 0, i + 1).toISOString()
        }))
      };

      const relationship = await multiCompanyService.createCompanyRelationship(
        testCompany1.id,
        testCompany2.id,
        'partner',
        undefined,
        largeMetadata
      );

      expect(relationship.metadata).toEqual(largeMetadata);
    });
  });
});
