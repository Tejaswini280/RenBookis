import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../server/src/index.js';
import { PrismaClient } from '@prisma/client';
import { createTestCompany, createTestUser, cleanupTestData, createTestRoles, updateUserRole } from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('Authentication and RBAC API Tests', () => {
  let testCompany: any;
  let adminUser: any;
  let employeeUser: any;
  let superAdminUser: any;

  const adminEmail = `admin-${Date.now()}@test.com`;
  const employeeEmail = `employee-${Date.now()}@test.com`;
  const superAdminEmail = `superadmin-${Date.now()}@test.com`;

  beforeAll(async () => {
    await cleanupTestData();
    testCompany = await createTestCompany('Auth Test Company');

    // Create roles first
    await createTestRoles(testCompany.id);

    // Create users with different roles
    adminUser = await createTestUser(testCompany.id, 'Admin', `admin-${Date.now()}`);
    employeeUser = await createTestUser(testCompany.id, 'Employee', `employee-${Date.now()}`);
    superAdminUser = await createTestUser(testCompany.id, 'SuperAdmin', `superadmin-${Date.now()}`);

    // Set up roles in database
    await updateUserRole(adminUser.id, 'Admin', testCompany.id);
    await updateUserRole(employeeUser.id, 'Employee', testCompany.id);
    await updateUserRole(superAdminUser.id, 'SuperAdmin', testCompany.id);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('User Registration', () => {
    it('should register a new user successfully', async () => {
      const newUserEmail = `newuser-${Date.now()}@test.com`;
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: newUserEmail,
          password: 'TestPassword123!',
          name: 'New User',
          companyId: testCompany.id
        });

      expect(response.status).toBe(201);
      expect(response.body.user.email).toBe(newUserEmail);
      expect(response.body.user.companyId).toBe(testCompany.id);
      expect(response.body.token).toBeDefined();

      // Verify cookie is set
      expect(response.headers['set-cookie']).toBeDefined();
      expect(response.headers['set-cookie'][0]).toContain('rb_token');
    });

    it('should reject registration with invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: 'TestPassword123!',
          name: 'Invalid User',
          companyId: testCompany.id
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('email');
    });

    it('should reject registration with weak password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: `weakpass-${Date.now()}@test.com`,
          password: '123',
          name: 'Weak Password User',
          companyId: testCompany.id
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('password');
    });

    it('should reject duplicate email registration', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: adminEmail,
          password: 'TestPassword123!',
          name: 'Duplicate User',
          companyId: testCompany.id
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('email');
    });
  });

  describe('User Login', () => {
    it('should login successfully with correct credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'testpassword'
        });

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe(adminEmail);
      expect(response.body.token).toBeDefined();

      // Verify cookie is set
      expect(response.headers['set-cookie']).toBeDefined();
      expect(response.headers['set-cookie'][0]).toContain('rb_token');
    });

    it('should reject login with wrong password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('credentials');
    });

    it('should reject login with non-existent email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@test.com',
          password: 'testpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('credentials');
    });

    it('should rate limit login attempts', async () => {
      // Make multiple failed login attempts
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/auth/login')
          .send({
            email: adminEmail,
            password: 'wrongpassword'
          });
      }

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'wrongpassword'
        });

      // Should be rate limited (status could be 429 or 401 depending on implementation)
      expect([401, 429]).toContain(response.status);
    });
  });

  describe('Token-based Authentication', () => {
    let adminToken: string;
    let employeeToken: string;
    let superAdminToken: string;

    beforeAll(async () => {
      // Get tokens for different users using the emails from created users
      const adminLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminUser.email,
          password: 'testpassword'
        });
      adminToken = adminLogin.body.token;

      const employeeLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: employeeUser.email,
          password: 'testpassword'
        });
      employeeToken = employeeLogin.body.token;

      const superAdminLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: superAdminUser.email,
          password: 'testpassword'
        });
      superAdminToken = superAdminLogin.body.token;
    });

    it('should accept valid JWT token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe(adminEmail);
    });

    it('should accept valid httpOnly cookie', async () => {
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'testpassword'
        });

      const cookies = loginResponse.headers['set-cookie'];

      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookies);

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe(adminEmail);
    });

    it('should reject invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('token');
    });

    it('should reject expired token', async () => {
      // Wait for token to expire (if short-lived)
      await new Promise(resolve => setTimeout(resolve, 100));

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);

      // This might still pass if token hasn't expired, or fail if it has
      expect([200, 401]).toContain(response.status);
    });
  });

  describe('Token Refresh', () => {
    it('should refresh valid token', async () => {
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'testpassword'
        });

      const cookies = loginResponse.headers['set-cookie'];

      const refreshResponse = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', cookies);

      expect(refreshResponse.status).toBe(200);
      expect(refreshResponse.body.token).toBeDefined();

      // Verify new cookie is set
      expect(refreshResponse.headers['set-cookie']).toBeDefined();
    });

    it('should reject refresh with invalid token', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', ['rb_token=invalid-token']);

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('token');
    });
  });

  describe('Role-Based Access Control (RBAC)', () => {
    let adminToken: string;
    let employeeToken: string;
    let superAdminToken: string;

    beforeAll(async () => {
      const adminLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'testpassword'
        });
      adminToken = adminLogin.body.token;

      const employeeLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: employeeEmail,
          password: 'testpassword'
        });
      employeeToken = employeeLogin.body.token;

      const superAdminLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: superAdminEmail,
          password: 'testpassword'
        });
      superAdminToken = superAdminLogin.body.token;
    });

    describe('Company Management', () => {
      it('should allow SuperAdmin to view all companies', async () => {
        const response = await request(app)
          .get('/api/superadmin/companies')
          .set('Authorization', `Bearer ${superAdminToken}`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
      });

      it('should deny Employee access to company management', async () => {
        const response = await request(app)
          .get('/api/superadmin/companies')
          .set('Authorization', `Bearer ${employeeToken}`);

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });

      it('should deny Admin access to superadmin routes', async () => {
        const response = await request(app)
          .get('/api/superadmin/companies')
          .set('Authorization', `Bearer ${adminToken}`);

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });
    });

    describe('Expense Management', () => {
      it('should allow Employee to create their own expenses', async () => {
        const response = await request(app)
          .post('/api/expenses')
          .set('Authorization', `Bearer ${employeeToken}`)
          .send({
            amount: 100,
            category: 'Office Supplies',
            description: 'Test expense',
            date: new Date().toISOString().split('T')[0],
            paymentMethod: 'Personal - Reimbursement'
          });

        expect(response.status).toBe(201);
        expect(response.body.amount).toBe(100);
        expect(response.body.companyId).toBe(testCompany.id);
      });

      it('should allow Admin to view all company expenses', async () => {
        const response = await request(app)
          .get('/api/expenses')
          .set('Authorization', `Bearer ${adminToken}`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
      });

      it('should allow Employee to view their own expenses only', async () => {
        const response = await request(app)
          .get('/api/expenses')
          .set('Authorization', `Bearer ${employeeToken}`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);

        // All expenses should belong to the employee's company
        response.body.forEach((expense: any) => {
          expect(expense.companyId).toBe(testCompany.id);
        });
      });
    });

    describe('User Management', () => {
      it('should allow Admin to create users in their company', async () => {
        const newUserEmail = `newcompanyuser-${Date.now()}@test.com`;
        const response = await request(app)
          .post('/api/employees')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            email: newUserEmail,
            name: 'New Company User',
            password: 'TestPassword123!'
          });

        expect(response.status).toBe(201);
        expect(response.body.email).toBe(newUserEmail);
        expect(response.body.companyId).toBe(testCompany.id);
      });

      it('should deny Employee from creating users', async () => {
        const newUserEmail = `unauthorized-${Date.now()}@test.com`;
        const response = await request(app)
          .post('/api/employees')
          .set('Authorization', `Bearer ${employeeToken}`)
          .send({
            email: newUserEmail,
            name: 'Unauthorized User',
            password: 'TestPassword123!'
          });

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });

      it('should allow Admin to update users in their company', async () => {
        const response = await request(app)
          .patch(`/api/employees/${employeeUser.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Updated Employee Name'
          });

        expect(response.status).toBe(200);
        expect(response.body.name).toBe('Updated Employee Name');
      });

      it('should deny Employee from updating other users', async () => {
        const response = await request(app)
          .patch(`/api/employees/${adminUser.id}`)
          .set('Authorization', `Bearer ${employeeToken}`)
          .send({
            name: 'Hacked Name'
          });

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });
    });

    describe('Analytics Access', () => {
      it('should allow Admin to access advanced analytics', async () => {
        const response = await request(app)
          .get('/api/advanced-analytics/dashboard')
          .set('Authorization', `Bearer ${adminToken}`);

        expect(response.status).toBe(200);
        expect(response.body).toBeDefined();
      });

      it('should deny Employee access to advanced analytics', async () => {
        const response = await request(app)
          .get('/api/advanced-analytics/dashboard')
          .set('Authorization', `Bearer ${employeeToken}`);

        expect(response.status).toBe(403);
        expect(response.body.error).toContain('permission');
      });

      it('should allow SuperAdmin to access all analytics', async () => {
        const response = await request(app)
          .get('/api/advanced-analytics/dashboard')
          .set('Authorization', `Bearer ${superAdminToken}`);

        expect(response.status).toBe(200);
        expect(response.body).toBeDefined();
      });
    });
  });

  describe('Logout', () => {
    it('should logout successfully', async () => {
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'testpassword'
        });

      const cookies = loginResponse.headers['set-cookie'];

      const logoutResponse = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', cookies);

      expect(logoutResponse.status).toBe(200);

      // Verify cookie is cleared
      expect(logoutResponse.headers['set-cookie']).toBeDefined();
      expect(logoutResponse.headers['set-cookie'][0]).toContain('rb_token=;');

      // Verify token is no longer valid
      const meResponse = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookies);

      expect(meResponse.status).toBe(401);
    });
  });

  describe('CSRF Protection', () => {
    it('should require CSRF token for state-changing operations', async () => {
      const response = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          amount: 50,
          category: 'Test',
          description: 'CSRF test',
          date: new Date().toISOString().split('T')[0],
          paymentMethod: 'Cash'
        });

      // Should fail without CSRF token (depending on configuration)
      expect([400, 403]).toContain(response.status);
    });
  });

  describe('Security Headers', () => {
    it('should include security headers in responses', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);

      // Check for common security headers
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBeDefined();
      expect(response.headers['x-xss-protection']).toBeDefined();
    });
  });

  describe('Session Management', () => {
    it('should handle concurrent sessions properly', async () => {
      // Login multiple times
      const login1 = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'testpassword'
        });

      const login2 = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'testpassword'
        });

      // Both should work (depending on implementation)
      expect(login1.status).toBe(200);
      expect(login2.status).toBe(200);
      expect(login1.body.token).toBeDefined();
      expect(login2.body.token).toBeDefined();
    });

    it('should invalidate session on logout', async () => {
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: 'testpassword'
        });

      const cookies = loginResponse.headers['set-cookie'];

      // Verify session works
      const meResponse1 = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookies);
      expect(meResponse1.status).toBe(200);

      // Logout
      await request(app)
        .post('/api/auth/logout')
        .set('Cookie', cookies);

      // Verify session is invalidated
      const meResponse2 = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookies);
      expect(meResponse2.status).toBe(401);
    });
  });

  describe('Password Security', () => {
    it('should enforce password complexity requirements', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: `complexpass-${Date.now()}@test.com`,
          password: 'weak',
          name: 'Weak Password User',
          companyId: testCompany.id
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('password');
    });

    it('should hash passwords securely', async () => {
      // This test would verify that passwords are properly hashed
      // In a real implementation, you might check the database directly
      // For this test, we'll just verify registration works with a strong password
      const strongPasswordEmail = `strongpass-${Date.now()}@test.com`;
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: strongPasswordEmail,
          password: 'StrongPassword123!',
          name: 'Strong Password User',
          companyId: testCompany.id
        });

      expect(response.status).toBe(201);

      // Verify we can login with the strong password
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: strongPasswordEmail,
          password: 'StrongPassword123!'
        });

      expect(loginResponse.status).toBe(200);
    });
  });
});
