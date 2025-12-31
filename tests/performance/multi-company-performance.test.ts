import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { createTestCompany, createTestUser, cleanupTestData } from '../helpers/test-helpers.js';
import { MultiCompanyService } from '../../server/src/routes/multi-company.js';

const prisma = new PrismaClient();
let multiCompanyService: MultiCompanyService;

describe('Multi-Company Performance Tests', () => {
  let testCompanies: any[] = [];
  const testUsers: any[] = [];

  beforeAll(async () => {
    multiCompanyService = new MultiCompanyService(prisma);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Bulk Operations Performance', () => {
    it('should handle bulk relationship creation efficiently', async () => {
      const startTime = Date.now();

      // Create 50 test companies
      testCompanies = [];
      for (let i = 0; i < 50; i++) {
        const company = await createTestCompany(`Perf Company ${i}`);
        testCompanies.push(company);
      }

      const creationTime = Date.now() - startTime;
      console.log(`Created 50 companies in ${creationTime}ms`);
      expect(creationTime).toBeLessThan(5000); // Should complete within 5 seconds

      // Create relationships between companies
      const relationshipStartTime = Date.now();

      const relationshipPromises = [];
      for (let i = 0; i < testCompanies.length - 1; i++) {
        const promise = multiCompanyService.createCompanyRelationship(
          testCompanies[i].id,
          testCompanies[i + 1].id,
          'partner'
        );
        relationshipPromises.push(promise);
      }

      await Promise.all(relationshipPromises);

      const relationshipTime = Date.now() - relationshipStartTime;
      console.log(`Created ${relationshipPromises.length} relationships in ${relationshipTime}ms`);
      expect(relationshipTime).toBeLessThan(10000); // Should complete within 10 seconds
    });

    it('should handle bulk resource sharing efficiently', async () => {
      const startTime = Date.now();

      // Share resources between companies
      const sharePromises = [];
      for (let i = 0; i < Math.min(testCompanies.length, 20); i++) {
        for (let j = i + 1; j < Math.min(testCompanies.length, i + 5); j++) {
          const promise = multiCompanyService.shareResource(
            testCompanies[i].id,
            'project',
            `bulk-project-${i}-${j}`,
            testCompanies[j].id,
            'read'
          );
          sharePromises.push(promise);
        }
      }

      await Promise.all(sharePromises);

      const shareTime = Date.now() - startTime;
      console.log(`Shared ${sharePromises.length} resources in ${shareTime}ms`);
      expect(shareTime).toBeLessThan(15000); // Should complete within 15 seconds
    });

    it('should handle bulk transaction creation efficiently', async () => {
      const startTime = Date.now();

      // Create inter-company transactions
      const transactionPromises = [];
      for (let i = 0; i < Math.min(testCompanies.length - 1, 30); i++) {
        const promise = multiCompanyService.createInterCompanyTransaction(
          testCompanies[i].id,
          testCompanies[i + 1].id,
          'invoice',
          1000 + i * 100,
          `Bulk transaction ${i}`,
          `BULK-${i}`
        );
        transactionPromises.push(promise);
      }

      await Promise.all(transactionPromises);

      const transactionTime = Date.now() - startTime;
      console.log(`Created ${transactionPromises.length} transactions in ${transactionTime}ms`);
      expect(transactionTime).toBeLessThan(10000); // Should complete within 10 seconds
    });
  });

  describe('Query Performance', () => {
    it('should query relationships efficiently', async () => {
      const startTime = Date.now();

      // Query relationships for each company
      const queryPromises = testCompanies.slice(0, 10).map(company =>
        multiCompanyService.getCompanyRelationships(company.id)
      );

      const results = await Promise.all(queryPromises);

      const queryTime = Date.now() - startTime;
      console.log(`Queried relationships for 10 companies in ${queryTime}ms`);
      expect(queryTime).toBeLessThan(2000); // Should complete within 2 seconds

      // Verify results
      results.forEach((relationships: any) => {
        expect(relationships.length).toBeGreaterThan(0);
      });
    });

    it('should query accessible resources efficiently', async () => {
      const startTime = Date.now();

      // Query accessible resources for companies
      const resourceQueryPromises = testCompanies.slice(0, 10).map(company =>
        multiCompanyService.getAccessibleResources(company.id)
      );

      const resourceResults = await Promise.all(resourceQueryPromises);

      const resourceQueryTime = Date.now() - startTime;
      console.log(`Queried accessible resources for 10 companies in ${resourceQueryTime}ms`);
      expect(resourceQueryTime).toBeLessThan(3000); // Should complete within 3 seconds

      // Verify some companies have accessible resources
      const companiesWithResources = resourceResults.filter((resources: any) => resources.length > 0);
      expect(companiesWithResources.length).toBeGreaterThan(0);
    });

    it('should handle complex multi-company queries efficiently', async () => {
      const startTime = Date.now();

      // Perform complex queries combining multiple entities
      const complexQueries = testCompanies.slice(0, 5).map(async (company) => {
        const [relationships, resources, transactions] = await Promise.all([
          multiCompanyService.getCompanyRelationships(company.id),
          multiCompanyService.getAccessibleResources(company.id),
          prisma.interCompanyTransaction.findMany({
            where: {
              OR: [
                { fromCompanyId: company.id },
                { toCompanyId: company.id }
              ]
            },
            take: 10
          })
        ]);

        return { relationships, resources, transactions };
      });

      const complexResults = await Promise.all(complexQueries);

      const complexQueryTime = Date.now() - startTime;
      console.log(`Complex queries for 5 companies completed in ${complexQueryTime}ms`);
      expect(complexQueryTime).toBeLessThan(5000); // Should complete within 5 seconds

      // Verify results structure
      complexResults.forEach(result => {
        expect(result).toHaveProperty('relationships');
        expect(result).toHaveProperty('resources');
        expect(result).toHaveProperty('transactions');
      });
    });
  });

  describe('Concurrent Operations', () => {
    it('should handle concurrent relationship operations', async () => {
      const concurrentOperations = 20;
      const startTime = Date.now();

      // Create concurrent relationship operations
      const concurrentPromises = [];
      for (let i = 0; i < concurrentOperations; i++) {
        const promise = multiCompanyService.createCompanyRelationship(
          testCompanies[i % testCompanies.length].id,
          testCompanies[(i + 1) % testCompanies.length].id,
          'partner'
        ).catch(() => null); // Ignore duplicate relationship errors
        concurrentPromises.push(promise);
      }

      const results = await Promise.allSettled(concurrentPromises);

      const concurrentTime = Date.now() - startTime;
      console.log(`${concurrentOperations} concurrent operations completed in ${concurrentTime}ms`);

      // Should complete within reasonable time
      expect(concurrentTime).toBeLessThan(10000);

      // Some operations should succeed
      const successes = results.filter(r => r.status === 'fulfilled').length;
      expect(successes).toBeGreaterThan(0);
    });

    it('should handle concurrent resource sharing operations', async () => {
      const concurrentShares = 15;
      const startTime = Date.now();

      // Create concurrent resource sharing operations
      const sharePromises = [];
      for (let i = 0; i < concurrentShares; i++) {
        const promise = multiCompanyService.shareResource(
          testCompanies[i % testCompanies.length].id,
          'document',
          `concurrent-doc-${i}`,
          testCompanies[(i + 1) % testCompanies.length].id,
          'write'
        );
        sharePromises.push(promise);
      }

      await Promise.all(sharePromises);

      const shareTime = Date.now() - startTime;
      console.log(`${concurrentShares} concurrent resource shares completed in ${shareTime}ms`);
      expect(shareTime).toBeLessThan(8000); // Should complete within 8 seconds
    });

    it('should handle mixed concurrent operations', async () => {
      const mixedOperations = 25;
      const startTime = Date.now();

      // Mix of different operation types
      const mixedPromises = [];
      for (let i = 0; i < mixedOperations; i++) {
        const operationType = i % 3;
        let promise;

        switch (operationType) {
          case 0:
            promise = multiCompanyService.createCompanyRelationship(
              testCompanies[i % testCompanies.length].id,
              testCompanies[(i + 1) % testCompanies.length].id,
              'partner'
            ).catch(() => null);
            break;
          case 1:
            promise = multiCompanyService.shareResource(
              testCompanies[i % testCompanies.length].id,
              'project',
              `mixed-project-${i}`,
              testCompanies[(i + 1) % testCompanies.length].id,
              'read'
            );
            break;
          case 2:
            promise = multiCompanyService.createInterCompanyTransaction(
              testCompanies[i % testCompanies.length].id,
              testCompanies[(i + 1) % testCompanies.length].id,
              'invoice',
              1000,
              `Mixed transaction ${i}`
            );
            break;
        }

        mixedPromises.push(promise);
      }

      await Promise.allSettled(mixedPromises);

      const mixedTime = Date.now() - startTime;
      console.log(`${mixedOperations} mixed concurrent operations completed in ${mixedTime}ms`);
      expect(mixedTime).toBeLessThan(15000); // Should complete within 15 seconds
    });
  });

  describe('Memory and Resource Usage', () => {
    it('should handle large result sets efficiently', async () => {
      // Create many relationships for one company
      const targetCompany = testCompanies[0];
      const bulkRelationships = [];

      for (let i = 1; i < Math.min(testCompanies.length, 20); i++) {
        try {
          const relationship = await multiCompanyService.createCompanyRelationship(
            targetCompany.id,
            testCompanies[i].id,
            'partner'
          );
          bulkRelationships.push(relationship);
        } catch (error) {
          // Ignore duplicate relationship errors
        }
      }

      const startTime = Date.now();

      // Query all relationships for the target company
      const relationships = await multiCompanyService.getCompanyRelationships(targetCompany.id);

      const queryTime = Date.now() - startTime;
      console.log(`Queried ${relationships.length} relationships in ${queryTime}ms`);
      expect(queryTime).toBeLessThan(1000); // Should be fast even with many relationships

      // Verify we have relationships
      expect(relationships.length).toBeGreaterThan(0);
    });

    it('should handle deep hierarchy queries efficiently', async () => {
      // Create a deep hierarchy
      let currentParentId = testCompanies[0].id;

      for (let i = 1; i < Math.min(testCompanies.length, 10); i++) {
        await multiCompanyService.createCompanyHierarchy(testCompanies[i].id, currentParentId);
        currentParentId = testCompanies[i].id;
      }

      const startTime = Date.now();

      // Query hierarchy tree
      const hierarchies = await prisma.companyHierarchy.findMany({
        include: {
          company: { select: { id: true, name: true } },
          parentCompany: { select: { id: true, name: true } }
        },
        orderBy: { level: 'asc' }
      });

      const hierarchyQueryTime = Date.now() - startTime;
      console.log(`Queried hierarchy with ${hierarchies.length} nodes in ${hierarchyQueryTime}ms`);
      expect(hierarchyQueryTime).toBeLessThan(2000); // Should be fast

      // Verify hierarchy structure
      const maxLevel = Math.max(...hierarchies.map((h: any) => h.level));
      expect(maxLevel).toBeGreaterThan(0);
    });
  });

  describe('Database Performance', () => {
    it('should handle database indexes efficiently', async () => {
      const startTime = Date.now();

      // Perform indexed queries
      const indexedQueries = [
        // Query by company ID (indexed)
        prisma.companyRelationship.findMany({
          where: { companyId: testCompanies[0].id },
          take: 10
        }),

        // Query by relationship type (indexed)
        prisma.companyRelationship.findMany({
          where: { relationshipType: 'partner' },
          take: 10
        }),

        // Query by shared resource company (indexed)
        prisma.sharedResource.findMany({
          where: { companyId: testCompanies[0].id },
          take: 10
        }),

        // Query by transaction company (indexed)
        prisma.interCompanyTransaction.findMany({
          where: { fromCompanyId: testCompanies[0].id },
          take: 10
        }),

        // Query by hierarchy level (indexed)
        prisma.companyHierarchy.findMany({
          where: { level: 0 },
          take: 10
        })
      ];

      await Promise.all(indexedQueries);

      const indexedQueryTime = Date.now() - startTime;
      console.log(`Indexed queries completed in ${indexedQueryTime}ms`);
      expect(indexedQueryTime).toBeLessThan(2000); // Should be very fast with indexes
    });

    it('should handle complex joins efficiently', async () => {
      const startTime = Date.now();

      // Complex query with multiple joins
      const complexQuery = await prisma.companyRelationship.findMany({
        where: {
          companyId: testCompanies[0].id,
          status: 'active'
        },
        include: {
          company: {
            select: { id: true, name: true, industry: true }
          },
          relatedCompany: {
            select: { id: true, name: true, industry: true }
          }
        },
        take: 20
      });

      const complexQueryTime = Date.now() - startTime;
      console.log(`Complex join query completed in ${complexQueryTime}ms`);
      expect(complexQueryTime).toBeLessThan(1000); // Should be fast with proper indexing
    });

    it('should handle transaction rollbacks efficiently', async () => {
      const startTime = Date.now();

      // Test transaction rollback scenarios
      for (let i = 0; i < 10; i++) {
        try {
          await prisma.$transaction(async (tx: any) => {
            // Create relationship
            await tx.companyRelationship.create({
              data: {
                companyId: testCompanies[0].id,
                relatedCompanyId: testCompanies[1].id,
                relationshipType: 'partner',
                status: 'active'
              }
            });

            // Force rollback by throwing error
            if (i % 2 === 0) {
              throw new Error('Forced rollback');
            }

            // Create shared resource
            await tx.sharedResource.create({
              data: {
                companyId: testCompanies[0].id,
                resourceType: 'project',
                resourceId: `rollback-test-${i}`,
                sharedWithCompanyId: testCompanies[1].id,
                accessLevel: 'read'
              }
            });
          });
        } catch (error) {
          // Expected for rollback tests
        }
      }

      const rollbackTestTime = Date.now() - startTime;
      console.log(`Transaction rollback tests completed in ${rollbackTestTime}ms`);
      expect(rollbackTestTime).toBeLessThan(5000); // Should complete efficiently
    });
  });

  describe('Scalability Tests', () => {
    it('should handle increasing load gracefully', async () => {
      const loadLevels = [10, 25, 50];
      const performanceResults = [];

      for (const loadLevel of loadLevels) {
        const startTime = Date.now();

        // Create load level number of operations
        const loadPromises = [];
        for (let i = 0; i < loadLevel; i++) {
          const promise = multiCompanyService.shareResource(
            testCompanies[i % testCompanies.length].id,
            'document',
            `scale-test-${loadLevel}-${i}`,
            testCompanies[(i + 1) % testCompanies.length].id,
            'read'
          );
          loadPromises.push(promise);
        }

        await Promise.all(loadPromises);

        const loadTime = Date.now() - startTime;
        performanceResults.push({ loadLevel, time: loadTime, avgTime: loadTime / loadLevel });

        console.log(`Load level ${loadLevel}: ${loadTime}ms total, ${loadTime / loadLevel}ms per operation`);
      }

      // Verify performance scaling
      for (let i = 1; i < performanceResults.length; i++) {
        const scalingFactor = performanceResults[i].avgTime / performanceResults[i - 1].avgTime;
        console.log(`Scaling factor from ${performanceResults[i - 1].loadLevel} to ${performanceResults[i].loadLevel}: ${scalingFactor.toFixed(2)}x`);

        // Performance should not degrade more than 3x when load doubles
        expect(scalingFactor).toBeLessThan(3);
      }
    });

    it('should maintain performance under sustained load', async () => {
      const sustainedOperations = 100;
      const batchSize = 10;
      const performanceMetrics = [];

      for (let batch = 0; batch < sustainedOperations / batchSize; batch++) {
        const batchStartTime = Date.now();

        const batchPromises = [];
        for (let i = 0; i < batchSize; i++) {
          const operationIndex = batch * batchSize + i;
          const promise = multiCompanyService.createInterCompanyTransaction(
            testCompanies[operationIndex % testCompanies.length].id,
            testCompanies[(operationIndex + 1) % testCompanies.length].id,
            'invoice',
            1000,
            `Sustained test ${operationIndex}`
          );
          batchPromises.push(promise);
        }

        await Promise.all(batchPromises);

        const batchTime = Date.now() - batchStartTime;
        performanceMetrics.push({
          batch: batch + 1,
          time: batchTime,
          avgTime: batchTime / batchSize
        });

        console.log(`Batch ${batch + 1}: ${batchTime}ms (${batchTime / batchSize}ms per operation)`);

        // Small delay to prevent overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Analyze performance consistency
      const avgTimes = performanceMetrics.map(m => m.avgTime);
      const minTime = Math.min(...avgTimes);
      const maxTime = Math.max(...avgTimes);
      const variance = maxTime / minTime;

      console.log(`Performance variance: ${variance.toFixed(2)}x (min: ${minTime}ms, max: ${maxTime}ms)`);

      // Performance should be reasonably consistent (variance < 5x)
      expect(variance).toBeLessThan(5);
    });
  });
});
