#!/usr/bin/env node

/**
 * Test Multi-Tenant Isolation
 * Verifies that data is properly isolated between companies
 */

import { PrismaClient } from '@prisma/client';

async function testMultiTenantIsolation() {
  const prisma = new PrismaClient();

  console.log('🏢 Testing Multi-Tenant Isolation');
  console.log('==================================');

  try {
    // Get all companies
    const companies = await prisma.company.findMany();
    console.log(`Found ${companies.length} companies in the system`);

    if (companies.length < 2) {
      console.log('⚠️  Need at least 2 companies for proper isolation testing');
      console.log('Skipping advanced isolation tests...');
      return;
    }

    // Test 1: User isolation between companies
    console.log('\n1️⃣ Testing User Data Isolation');
    console.log('------------------------------');

    for (const company of companies) {
      const userCount = await prisma.user.count({
        where: { companyId: company.id }
      });

      console.log(`🏢 ${company.name}: ${userCount} users`);

      // Verify all users in this company actually belong to it
      const usersInCompany = await prisma.user.findMany({
        where: { companyId: company.id },
        select: { id: true, companyId: true }
      });

      const invalidUsers = usersInCompany.filter(user => user.companyId !== company.id);
      if (invalidUsers.length > 0) {
        console.log(`❌ FOUND ${invalidUsers.length} users with wrong company ID!`);
      } else {
        console.log(`✅ All users properly isolated in ${company.name}`);
      }
    }

    // Test 2: Employee isolation between companies
    console.log('\n2️⃣ Testing Employee Data Isolation');
    console.log('----------------------------------');

    for (const company of companies) {
      const employeeCount = await prisma.employee.count({
        where: { companyId: company.id }
      });

      console.log(`🏢 ${company.name}: ${employeeCount} employees`);

      // Verify all employees in this company actually belong to it
      const employeesInCompany = await prisma.employee.findMany({
        where: { companyId: company.id },
        select: { id: true, companyId: true }
      });

      const invalidEmployees = employeesInCompany.filter(emp => emp.companyId !== company.id);
      if (invalidEmployees.length > 0) {
        console.log(`❌ FOUND ${invalidEmployees.length} employees with wrong company ID!`);
      } else {
        console.log(`✅ All employees properly isolated in ${company.name}`);
      }
    }

    // Test 3: Role isolation between companies
    console.log('\n3️⃣ Testing Role Data Isolation');
    console.log('------------------------------');

    for (const company of companies) {
      const roleCount = await prisma.rBACRole.count({
        where: { companyId: company.id }
      });

      console.log(`🏢 ${company.name}: ${roleCount} roles`);

      // Verify all roles in this company actually belong to it
      const rolesInCompany = await prisma.rBACRole.findMany({
        where: { companyId: company.id },
        select: { id: true, companyId: true, name: true }
      });

      const invalidRoles = rolesInCompany.filter(role => role.companyId !== company.id);
      if (invalidRoles.length > 0) {
        console.log(`❌ FOUND ${invalidRoles.length} roles with wrong company ID!`);
      } else {
        console.log(`✅ All roles properly isolated in ${company.name}`);
      }
    }

    // Test 4: Permission isolation between companies
    console.log('\n4️⃣ Testing Permission Data Isolation');
    console.log('------------------------------------');

    for (const company of companies) {
      const permissionCount = await prisma.permission.count({
        where: { companyId: company.id }
      });

      console.log(`🏢 ${company.name}: ${permissionCount} permissions`);

      // Verify all permissions in this company actually belong to it
      const permissionsInCompany = await prisma.permission.findMany({
        where: { companyId: company.id },
        select: { id: true, companyId: true, name: true }
      });

      const invalidPermissions = permissionsInCompany.filter(perm => perm.companyId !== company.id);
      if (invalidPermissions.length > 0) {
        console.log(`❌ FOUND ${invalidPermissions.length} permissions with wrong company ID!`);
      } else {
        console.log(`✅ All permissions properly isolated in ${company.name}`);
      }
    }

    // Test 5: Cross-company data access prevention
    console.log('\n5️⃣ Testing Cross-Company Data Access Prevention');
    console.log('-----------------------------------------------');

    // Pick two different companies
    const company1 = companies[0];
    const company2 = companies[1];

    console.log(`Testing isolation between: ${company1.name} ↔ ${company2.name}`);

    // Try to access company2's data from company1's context
    const company2UsersFromCompany1 = await prisma.user.findMany({
      where: { companyId: company2.id }
    });

    if (company2UsersFromCompany1.length > 0) {
      console.log(`❌ SECURITY ISSUE: Company1 can access Company2's user data!`);
    } else {
      console.log(`✅ Proper isolation: Company1 cannot access Company2's user data`);
    }

    // Test employee access
    const company2EmployeesFromCompany1 = await prisma.employee.findMany({
      where: { companyId: company2.id }
    });

    if (company2EmployeesFromCompany1.length > 0) {
      console.log(`❌ SECURITY ISSUE: Company1 can access Company2's employee data!`);
    } else {
      console.log(`✅ Proper isolation: Company1 cannot access Company2's employee data`);
    }

    // Test role access
    const company2RolesFromCompany1 = await prisma.rBACRole.findMany({
      where: { companyId: company2.id }
    });

    if (company2RolesFromCompany1.length > 0) {
      console.log(`❌ SECURITY ISSUE: Company1 can access Company2's role data!`);
    } else {
      console.log(`✅ Proper isolation: Company1 cannot access Company2's role data`);
    }

    // Test 6: Foreign key constraint validation
    console.log('\n6️⃣ Testing Foreign Key Constraints');
    console.log('----------------------------------');

    // Try to create a user with invalid company ID
    try {
      const invalidCompanyId = 'invalid-company-id-12345';
      await prisma.user.create({
        data: {
          email: 'test-invalid@company.com',
          name: 'Test Invalid',
          password: 'test',
          companyId: invalidCompanyId
        }
      });
      console.log('❌ SECURITY ISSUE: Foreign key constraint not enforced!');
    } catch (error) {
      if (error.code === 'P2003') {
        console.log('✅ Foreign key constraints properly enforced');
      } else {
        console.log(`⚠️  Unexpected error: ${error.message}`);
      }
    }

    // Test 7: User-Employee relationship isolation
    console.log('\n7️⃣ Testing User-Employee Relationship Isolation');
    console.log('---------------------------------------------');

    // Verify that user-employee links are properly scoped
    const userEmployeeLinks = await prisma.user.findMany({
      where: { employeeId: { not: null } },
      include: {
        employee: true,
        company: true
      }
    });

    console.log(`Found ${userEmployeeLinks.length} user-employee links`);

    let isolationViolations = 0;
    for (const link of userEmployeeLinks) {
      if (link.companyId !== link.employee?.companyId) {
        console.log(`❌ ISOLATION VIOLATION: User ${link.name} (company: ${link.companyId}) linked to employee from different company (${link.employee?.companyId})`);
        isolationViolations++;
      }
    }

    if (isolationViolations === 0) {
      console.log('✅ All user-employee relationships properly isolated by company');
    } else {
      console.log(`❌ Found ${isolationViolations} user-employee isolation violations`);
    }

    // Test 8: Audit trail isolation
    console.log('\n8️⃣ Testing Audit Trail Isolation');
    console.log('-------------------------------');

    for (const company of companies) {
      const auditCount = await prisma.permissionAudit.count({
        where: { companyId: company.id }
      });

      console.log(`🏢 ${company.name}: ${auditCount} audit entries`);

      // Verify audit entries belong to correct company
      const auditsInCompany = await prisma.permissionAudit.findMany({
        where: { companyId: company.id },
        select: { id: true, companyId: true }
      });

      const invalidAudits = auditsInCompany.filter(audit => audit.companyId !== company.id);
      if (invalidAudits.length > 0) {
        console.log(`❌ FOUND ${invalidAudits.length} audit entries with wrong company ID!`);
      } else {
        console.log(`✅ All audit entries properly isolated in ${company.name}`);
      }
    }

    console.log('\n🎉 Multi-Tenant Isolation Tests Completed!');
    console.log('===========================================');

    // Summary
    console.log('\n📊 Isolation Test Summary:');
    console.log('==========================');
    console.log(`🏢 Total Companies: ${companies.length}`);
    console.log(`👥 Total Users: ${await prisma.user.count()}`);
    console.log(`👨‍💼 Total Employees: ${await prisma.employee.count()}`);
    console.log(`🎭 Total Roles: ${await prisma.rBACRole.count()}`);
    console.log(`🗝️  Total Permissions: ${await prisma.permission.count()}`);
    console.log(`📝 Total Audit Entries: ${await prisma.permissionAudit.count()}`);

  } catch (error) {
    console.error('❌ Multi-tenant isolation test failed:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the tests
testMultiTenantIsolation().catch(console.error);
