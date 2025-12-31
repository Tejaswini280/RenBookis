#!/usr/bin/env node

/**
 * Test RBAC Caching Performance
 * Verifies that permission caching is working correctly
 */

import { PrismaClient } from '@prisma/client';
import { RBACService } from './src/services/rbacService.js';

async function testRBACCaching() {
  const prisma = new PrismaClient();
  const rbacService = new RBACService(prisma);

  console.log('🚀 Testing RBAC Permission Caching');
  console.log('===================================');

  try {
    // Get a test user
    const testUser = await prisma.user.findFirst({
      include: {
        userRoles: {
          include: {
            role: true
          }
        },
        role: true
      }
    });

    if (!testUser) {
      console.log('❌ No users found for testing');
      return;
    }

    console.log(`👤 Testing with user: ${testUser.name} (${testUser.email})`);

    // Test 1: First call should hit database
    console.log('\n1️⃣ Testing First Call (Database Hit)');
    console.log('------------------------------------');

    const startTime1 = Date.now();
    const permissions1 = await rbacService.getUserPermissions(testUser.id);
    const endTime1 = Date.now();

    console.log(`📊 Permissions loaded: ${permissions1.length}`);
    console.log(`⚡ First call time: ${endTime1 - startTime1}ms`);
    console.log(`💾 Cache stats: ${JSON.stringify(rbacService.getCacheStats())}`);

    // Test 2: Second call should hit cache
    console.log('\n2️⃣ Testing Second Call (Cache Hit)');
    console.log('-----------------------------------');

    const startTime2 = Date.now();
    const permissions2 = await rbacService.getUserPermissions(testUser.id);
    const endTime2 = Date.now();

    console.log(`📊 Permissions loaded: ${permissions2.length}`);
    console.log(`⚡ Second call time: ${endTime2 - startTime2}ms`);
    console.log(`💾 Cache stats: ${JSON.stringify(rbacService.getCacheStats())}`);

    // Verify results are identical
    const permissionsMatch = JSON.stringify(permissions1.sort()) === JSON.stringify(permissions2.sort());
    console.log(`✅ Results identical: ${permissionsMatch}`);

    // Test 3: Test role caching
    console.log('\n3️⃣ Testing Role Caching');
    console.log('-----------------------');

    const startTime3 = Date.now();
    const roles1 = await rbacService.getUserRoles(testUser.id);
    const endTime3 = Date.now();

    console.log(`🎭 Roles loaded: ${roles1.join(', ')}`);
    console.log(`⚡ Role load time: ${endTime3 - startTime3}ms`);

    // Second role call should be from cache
    const startTime4 = Date.now();
    const roles2 = await rbacService.getUserRoles(testUser.id);
    const endTime4 = Date.now();

    console.log(`⚡ Cached role load time: ${endTime4 - startTime4}ms`);
    console.log(`✅ Roles identical: ${JSON.stringify(roles1.sort()) === JSON.stringify(roles2.sort())}`);

    // Test 4: Test cache invalidation
    console.log('\n4️⃣ Testing Cache Invalidation');
    console.log('------------------------------');

    console.log('💾 Cache before invalidation:', rbacService.getCacheStats());

    // Invalidate cache for this user
    rbacService.invalidateUserCache(testUser.id);

    console.log('💾 Cache after invalidation:', rbacService.getCacheStats());

    // Next call should hit database again
    const startTime5 = Date.now();
    const permissions3 = await rbacService.getUserPermissions(testUser.id);
    const endTime5 = Date.now();

    console.log(`⚡ Post-invalidation time: ${endTime5 - startTime5}ms`);
    console.log(`💾 Cache after re-population:`, rbacService.getCacheStats());

    // Test 5: Test cache expiration (simulate)
    console.log('\n5️⃣ Testing Cache Expiration');
    console.log('----------------------------');

    // Manually expire cache by setting old timestamp
    if (rbacService.cache && rbacService.cache[testUser.id]) {
      rbacService.cache[testUser.id].timestamp = Date.now() - (6 * 60 * 1000); // 6 minutes ago
    }

    const startTime6 = Date.now();
    const permissions4 = await rbacService.getUserPermissions(testUser.id);
    const endTime6 = Date.now();

    console.log(`⚡ Expired cache reload time: ${endTime6 - startTime6}ms`);

    // Test 6: Test cache cleanup
    console.log('\n6️⃣ Testing Cache Cleanup');
    console.log('------------------------');

    // Add some expired entries to cache
    rbacService.cache['fake-user-1'] = {
      permissions: ['test:permission'],
      roles: ['Test'],
      timestamp: Date.now() - (10 * 60 * 1000) // 10 minutes ago
    };

    rbacService.cache['fake-user-2'] = {
      permissions: ['test:permission2'],
      roles: ['Test2'],
      timestamp: Date.now() - (15 * 60 * 1000) // 15 minutes ago
    };

    console.log('💾 Cache before cleanup:', rbacService.getCacheStats());

    rbacService.cleanExpiredCache();

    console.log('💾 Cache after cleanup:', rbacService.getCacheStats());

    // Test 7: Performance comparison
    console.log('\n7️⃣ Performance Comparison');
    console.log('--------------------------');

    // Clear cache and test multiple calls
    rbacService.clearCache();

    const iterations = 5;
    let totalDbTime = 0;
    let totalCacheTime = 0;

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      await rbacService.getUserPermissions(testUser.id);
      const end = Date.now();
      totalDbTime += (end - start);
    }

    // Now all should be cached
    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      await rbacService.getUserPermissions(testUser.id);
      const end = Date.now();
      totalCacheTime += (end - start);
    }

    console.log(`📊 Average DB time: ${(totalDbTime / iterations).toFixed(2)}ms`);
    console.log(`📊 Average cache time: ${(totalCacheTime / iterations).toFixed(2)}ms`);
    console.log(`🚀 Performance improvement: ${((totalDbTime - totalCacheTime) / totalDbTime * 100).toFixed(1)}%`);

    console.log('\n🎉 RBAC Caching Tests Completed!');
    console.log('================================');

    console.log('\n📈 Final Cache Statistics:');
    console.log('===========================');
    console.log(JSON.stringify(rbacService.getCacheStats(), null, 2));

  } catch (error) {
    console.error('❌ RBAC Caching test failed:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the tests
testRBACCaching().catch(console.error);
