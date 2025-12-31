#!/usr/bin/env node

/**
 * Test User-Employee Flows
 * Verifies that the new User-Employee relationships are working correctly
 */

import { PrismaClient } from '@prisma/client';

async function testUserEmployeeFlows() {
  const prisma = new PrismaClient();

  console.log('🧪 Testing User-Employee Flows');
  console.log('==============================');

  try {
    // Test 1: Get all users and check their employee relationships
    console.log('\n1️⃣ Testing User-Employee Relationships');
    console.log('-------------------------------------');

    const users = await prisma.user.findMany({
      include: {
        employee: true,
        company: true,
        userRoles: {
          include: {
            role: true
          }
        }
      }
    });

    console.log(`Found ${users.length} users:`);
    users.forEach(user => {
      const hasEmployee = user.employee ? '✅' : '❌';
      console.log(`  ${hasEmployee} ${user.name} (${user.email}) - Employee: ${user.employee?.name || 'None'}`);
    });

    // Test 2: Get all employees and check their user relationships
    console.log('\n2️⃣ Testing Employee-User Relationships');
    console.log('------------------------------------');

    const employees = await prisma.employee.findMany({
      include: {
        user: true,
        company: true,
        departmentEntity: true,
        teamEntity: true,
        role: true
      }
    });

    console.log(`Found ${employees.length} employees:`);
    employees.forEach(employee => {
      const hasUser = employee.user ? '✅' : '❌';
      console.log(`  ${hasUser} ${employee.name} (${employee.email}) - User: ${employee.user?.name || 'None'}`);
    });

    // Test 3: Create a new user-employee relationship
    console.log('\n3️⃣ Testing User-Employee Linking');
    console.log('-------------------------------');

    // Find an existing company
    const company = await prisma.company.findFirst();
    if (!company) {
      console.log('❌ No company found for testing');
      return;
    }

    // Find an employee without a user account
    const employeeWithoutUser = await prisma.employee.findFirst({
      where: {
        user: null,
        companyId: company.id
      }
    });

    if (employeeWithoutUser) {
      console.log(`Found employee without user: ${employeeWithoutUser.name}`);

      // Create a user account for this employee
      const testUser = await prisma.user.create({
        data: {
          email: `test.${employeeWithoutUser.email}`,
          name: `${employeeWithoutUser.name} (Test)`,
          password: '$2a$10$test.hashed.password.test',
          companyId: company.id,
          employeeId: employeeWithoutUser.id
        },
        include: {
          employee: true
        }
      });

      console.log(`✅ Created user: ${testUser.name} linked to employee: ${testUser.employee?.name}`);

      // Test 4: Verify the relationship works both ways
      console.log('\n4️⃣ Testing Bidirectional Relationship');
      console.log('------------------------------------');

      // Query from user to employee
      const userFromEmployee = await prisma.user.findUnique({
        where: { id: testUser.id },
        include: { employee: true }
      });

      // Query from employee to user
      const employeeFromUser = await prisma.employee.findUnique({
        where: { id: employeeWithoutUser.id },
        include: { user: true }
      });

      console.log(`User → Employee: ${userFromEmployee?.employee?.name || 'null'}`);
      console.log(`Employee → User: ${employeeFromUser?.user?.name || 'null'}`);

      if (userFromEmployee?.employee?.name && employeeFromUser?.user?.name) {
        console.log('✅ Bidirectional relationship working correctly');
      } else {
        console.log('❌ Bidirectional relationship failed');
      }

      // Clean up test data
      await prisma.user.delete({ where: { id: testUser.id } });
      console.log('🧹 Cleaned up test user');
    } else {
      console.log('ℹ️ No employees without user accounts found');
    }

    // Test 5: Test RBAC role assignments
    console.log('\n5️⃣ Testing RBAC Role Assignments');
    console.log('-------------------------------');

    const roles = await prisma.rBACRole.findMany({
      include: {
        users: true,
        userRoles: true,
        _count: {
          select: { users: true, userRoles: true }
        }
      }
    });

    console.log(`Found ${roles.length} RBAC roles:`);
    roles.forEach(role => {
      console.log(`  ${role.name}: ${role._count.users} direct users, ${role._count.userRoles} role assignments`);
    });

    // Test 6: Test company isolation
    console.log('\n6️⃣ Testing Multi-Tenant Isolation');
    console.log('---------------------------------');

    const companies = await prisma.company.findMany();
    console.log(`Testing data isolation across ${companies.length} companies:`);

    for (const comp of companies) {
      const userCount = await prisma.user.count({ where: { companyId: comp.id } });
      const employeeCount = await prisma.employee.count({ where: { companyId: comp.id } });
      const roleCount = await prisma.rBACRole.count({ where: { companyId: comp.id } });

      console.log(`  ${comp.name}: ${userCount} users, ${employeeCount} employees, ${roleCount} roles`);
    }

    console.log('\n🎉 All User-Employee Flow Tests Completed!');
    console.log('========================================');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the tests
testUserEmployeeFlows().catch(console.error);
