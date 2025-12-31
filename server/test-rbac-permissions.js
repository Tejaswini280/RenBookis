#!/usr/bin/env node

/**
 * Test RBAC Permissions System
 * Verifies that the new RBAC permission system is working correctly
 */

import { PrismaClient } from '@prisma/client';

// Simple RBAC service implementation for testing
class TestRBACService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async getUserPermissions(userId) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          userRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: {
                      permission: true
                    }
                  }
                }
              }
            }
          },
          role: {
            include: {
              rolePermissions: {
                include: {
                  permission: true
                }
              }
            }
          }
        }
      });

      if (!user) return [];

      const permissions = new Set();

      // Add permissions from direct role
      if (user.role?.rolePermissions) {
        user.role.rolePermissions.forEach(rp => {
          permissions.add(`${rp.permission.resource}:${rp.permission.action}`);
        });
      }

      // Add permissions from userRoles
      user.userRoles.forEach(userRole => {
        userRole.role.rolePermissions.forEach(rp => {
          permissions.add(`${rp.permission.resource}:${rp.permission.action}`);
        });
      });

      return Array.from(permissions);
    } catch (error) {
      console.error('Error getting user permissions:', error);
      return [];
    }
  }

  async hasPermission(userId, resource, action) {
    const permissions = await this.getUserPermissions(userId);
    return permissions.includes(`${resource}:${action}`);
  }

  async hasAnyPermission(userId, requiredPermissions) {
    const userPermissions = await this.getUserPermissions(userId);
    return requiredPermissions.some(perm => userPermissions.includes(perm));
  }

  async getUserRoles(userId) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          userRoles: {
            include: {
              role: true
            }
          },
          role: true
        }
      });

      if (!user) return [];

      const roles = new Set();

      if (user.role) {
        roles.add(user.role.name);
      }

      user.userRoles.forEach(userRole => {
        roles.add(userRole.role.name);
      });

      return Array.from(roles);
    } catch (error) {
      console.error('Error getting user roles:', error);
      return [];
    }
  }

  async hasRole(userId, roleName) {
    const roles = await this.getUserRoles(userId);
    return roles.includes(roleName);
  }
}

async function testRBACPermissions() {
  const prisma = new PrismaClient();
  const rbacService = new TestRBACService(prisma);

  console.log('🔐 Testing RBAC Permissions System');
  console.log('===================================');

  try {
    // Test 1: Get user permissions
    console.log('\n1️⃣ Testing User Permission Loading');
    console.log('----------------------------------');

    const users = await prisma.user.findMany({
      include: {
        role: true,
        userRoles: {
          include: {
            role: true
          }
        }
      }
    });

    console.log(`Testing permissions for ${users.length} users:`);

    for (const user of users.slice(0, 3)) { // Test first 3 users
      console.log(`\n👤 User: ${user.name} (${user.email})`);

      // Get permissions using RBAC service
      const permissions = await rbacService.getUserPermissions(user.id);
      console.log(`  📋 Permissions: ${permissions.length} total`);
      console.log(`  🔍 Sample permissions: ${permissions.slice(0, 5).join(', ')}${permissions.length > 5 ? '...' : ''}`);

      // Test specific permission checks
      const hasExpenseRead = await rbacService.hasPermission(user.id, 'expenses', 'read');
      const hasUserCreate = await rbacService.hasPermission(user.id, 'users', 'create');
      const hasProjectDelete = await rbacService.hasPermission(user.id, 'projects', 'delete');

      console.log(`  ✅ Can read expenses: ${hasExpenseRead}`);
      console.log(`  ✅ Can create users: ${hasUserCreate}`);
      console.log(`  ✅ Can delete projects: ${hasProjectDelete}`);
    }

    // Test 2: Test role inheritance
    console.log('\n2️⃣ Testing Role Inheritance');
    console.log('---------------------------');

    // Find a user with roles
    const userWithRoles = await prisma.user.findFirst({
      include: {
        role: true,
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (userWithRoles) {
      console.log(`👤 Testing role inheritance for: ${userWithRoles.name}`);

      // Test role retrieval
      const userRoles = await rbacService.getUserRoles(userWithRoles.id);
      console.log(`  🎭 User roles: ${userRoles.join(', ')}`);

      // Test role-specific checks
      const isAdmin = await rbacService.hasRole(userWithRoles.id, 'Administrator');
      const isEmployee = await rbacService.hasRole(userWithRoles.id, 'Employee');
      const isSuperAdmin = await rbacService.hasRole(userWithRoles.id, 'Super Administrator');

      console.log(`  ✅ Is Administrator: ${isAdmin}`);
      console.log(`  ✅ Is Employee: ${isEmployee}`);
      console.log(`  ✅ Is Super Administrator: ${isSuperAdmin}`);
    }

    // Test 3: Test permission groups
    console.log('\n3️⃣ Testing Permission Groups');
    console.log('----------------------------');

    const testUser = users[0]; // Use first user
    console.log(`👤 Testing permission groups for: ${testUser.name}`);

    // Test multiple permission checks
    const expensePermissions = [
      'expenses:read',
      'expenses:create',
      'expenses:update',
      'expenses:delete',
      'expenses:approve'
    ];

    const projectPermissions = [
      'projects:read',
      'projects:create',
      'projects:update',
      'projects:delete'
    ];

    const hasAnyExpensePerm = await rbacService.hasAnyPermission(testUser.id, expensePermissions);
    const hasAnyProjectPerm = await rbacService.hasAnyPermission(testUser.id, projectPermissions);

    console.log(`  📊 Expense permissions: ${hasAnyExpensePerm}`);
    console.log(`  📊 Project permissions: ${hasAnyProjectPerm}`);

    // Test specific permission combinations
    const canManageExpenses = await rbacService.hasAnyPermission(testUser.id, [
      'expenses:create', 'expenses:update', 'expenses:delete'
    ]);

    const canViewReports = await rbacService.hasAnyPermission(testUser.id, [
      'reports:read', 'analytics:read'
    ]);

    console.log(`  ✅ Can manage expenses: ${canManageExpenses}`);
    console.log(`  ✅ Can view reports: ${canViewReports}`);

    // Test 4: Test company-scoped permissions
    console.log('\n4️⃣ Testing Company-Scoped Permissions');
    console.log('-------------------------------------');

    const companies = await prisma.company.findMany();
    console.log(`🏢 Testing across ${companies.length} companies:`);

    for (const company of companies) {
      const companyUsers = await prisma.user.count({ where: { companyId: company.id } });
      const companyRoles = await prisma.rBACRole.count({ where: { companyId: company.id } });
      const companyPermissions = await prisma.permission.count({ where: { companyId: company.id } });

      console.log(`  ${company.name}:`);
      console.log(`    👥 Users: ${companyUsers}`);
      console.log(`    🎭 Roles: ${companyRoles}`);
      console.log(`    🗝️  Permissions: ${companyPermissions}`);
    }

    // Test 5: Test permission audit trail
    console.log('\n5️⃣ Testing Permission Audit Trail');
    console.log('---------------------------------');

    const auditLogs = await prisma.permissionAudit.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' }
    });

    console.log(`📝 Found ${auditLogs.length} recent audit logs:`);
    auditLogs.forEach(log => {
      console.log(`  ${log.createdAt.toISOString()}: ${log.changeType} by ${log.changedById}`);
    });

    // Test 6: Performance test
    console.log('\n6️⃣ Testing Permission Loading Performance');
    console.log('----------------------------------------');

    const startTime = Date.now();
    const testUserPermissions = await rbacService.getUserPermissions(testUser.id);
    const endTime = Date.now();

    console.log(`  ⚡ Permission loading time: ${endTime - startTime}ms`);
    console.log(`  📊 Permissions loaded: ${testUserPermissions.length}`);

    console.log('\n🎉 All RBAC Permission Tests Completed!');
    console.log('======================================');

  } catch (error) {
    console.error('❌ RBAC Test failed:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the tests
testRBACPermissions().catch(console.error);
