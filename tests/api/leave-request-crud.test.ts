import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.js';
import { createTestUser, createTestCompany } from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('Leave Request CRUD Operations', () => {
  let testCompany: any;
  let testEmployee: any;
  let testManager: any;
  let authToken: string;
  let managerToken: string;
  let testLeaveRequest: any;

  beforeAll(async () => {
    // Create test company and users
    testCompany = await createTestCompany();
    const testUser = await createTestUser(testCompany.id);
    const managerUser = await createTestUser(testCompany.id, 'Manager');

    // Create employee records
    testEmployee = await prisma.employee.create({
      data: {
        userId: testUser.id,
        companyId: testCompany.id,
        name: testUser.name,
        email: testUser.email,
        department: 'Engineering',
        position: 'Software Engineer',
        salary: 75000,
        hireDate: new Date('2023-01-01'),
        status: 'Active',
      }
    });

    testManager = await prisma.employee.create({
      data: {
        userId: managerUser.id,
        companyId: testCompany.id,
        name: managerUser.name,
        email: managerUser.email,
        department: 'Engineering',
        position: 'Engineering Manager',
        salary: 95000,
        hireDate: new Date('2022-01-01'),
        status: 'Active',
      }
    });

    // Login to get tokens (using default test password)
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmployee.email,
        password: 'demo123'
      });

    authToken = loginResponse.body.token;

    const managerLoginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testManager.email,
        password: 'demo123'
      });

    managerToken = managerLoginResponse.body.token;
  });

  afterAll(async () => {
    // Cleanup
    await prisma.leaveRequest.deleteMany({
      where: { employee: { companyId: testCompany?.id } }
    });
    await prisma.employee.deleteMany({
      where: { companyId: testCompany?.id }
    });
    await prisma.user.deleteMany({
      where: { companyId: testCompany?.id }
    });
    if (testCompany?.id) {
      await prisma.company.delete({
        where: { id: testCompany.id }
      });
    }
  });

  describe('POST /api/employees/leave - Create Leave Request', () => {
    it('should create a leave request successfully', async () => {
      const leaveData = {
        startDate: '2025-02-01',
        endDate: '2025-02-05',
        leaveType: 'Vacation',
        reason: 'Family vacation'
      };

      const response = await request(app)
        .post('/api/employees/leave')
        .set('Authorization', `Bearer ${authToken}`)
        .send(leaveData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.startDate).toBe(leaveData.startDate);
      expect(response.body.endDate).toBe(leaveData.endDate);
      expect(response.body.leaveType).toBe(leaveData.leaveType);
      expect(response.body.reason).toBe(leaveData.reason);
      expect(response.body.status).toBe('Pending');

      testLeaveRequest = response.body;
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/employees/leave')
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should validate date order', async () => {
      const invalidLeaveData = {
        startDate: '2025-02-05',
        endDate: '2025-02-01', // End before start
        leaveType: 'Sick',
        reason: 'Test'
      };

      const response = await request(app)
        .post('/api/employees/leave')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidLeaveData);

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/employees - Read Leave Requests', () => {
    it('should return leave requests in employee list', async () => {
      const response = await request(app)
        .get('/api/employees')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);

      const employeeWithLeave = response.body.find((emp: any) =>
        emp.leaveRequests && emp.leaveRequests.length > 0
      );

      if (employeeWithLeave) {
        expect(employeeWithLeave.leaveRequests[0]).toHaveProperty('id');
        expect(employeeWithLeave.leaveRequests[0]).toHaveProperty('startDate');
        expect(employeeWithLeave.leaveRequests[0]).toHaveProperty('endDate');
        expect(employeeWithLeave.leaveRequests[0]).toHaveProperty('status');
      }
    });
  });

  describe('PATCH /api/employees/leave/:id - Update Leave Request', () => {
    it('should allow employee to update their own leave request details', async () => {
      const updateData = {
        reason: 'Updated family vacation reason'
      };

      const response = await request(app)
        .patch(`/api/employees/leave/${testLeaveRequest.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.reason).toBe(updateData.reason);
      expect(response.body.status).toBe('Pending'); // Status unchanged
    });

    it('should allow manager to approve leave request', async () => {
      const updateData = {
        status: 'Approved',
        approvedBy: testManager.id,
        notes: 'Approved for vacation'
      };

      const response = await request(app)
        .patch(`/api/employees/leave/${testLeaveRequest.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('Approved');
      expect(response.body.approvedBy).toBe(testManager.id);
      expect(response.body.notes).toBe(updateData.notes);
    });

    it('should allow manager to reject leave request', async () => {
      // Create another leave request for rejection test
      const leaveData = {
        startDate: '2025-03-01',
        endDate: '2025-03-02',
        leaveType: 'Personal',
        reason: 'Personal matters'
      };

      const createResponse = await request(app)
        .post('/api/employees/leave')
        .set('Authorization', `Bearer ${authToken}`)
        .send(leaveData);

      const newLeaveRequest = createResponse.body;

      const updateData = {
        status: 'Rejected',
        approvedBy: testManager.id,
        notes: 'Cannot approve at this time'
      };

      const response = await request(app)
        .patch(`/api/employees/leave/${newLeaveRequest.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('Rejected');
      expect(response.body.approvedBy).toBe(testManager.id);
    });

    it('should prevent employee from approving their own request', async () => {
      const updateData = {
        status: 'Approved'
      };

      const response = await request(app)
        .patch(`/api/employees/leave/${testLeaveRequest.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData);

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('Insufficient permissions');
    });

    it('should prevent non-owner from modifying leave details', async () => {
      const updateData = {
        reason: 'Trying to modify someone else\'s leave'
      };

      const response = await request(app)
        .patch(`/api/employees/leave/${testLeaveRequest.id}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send(updateData);

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('Only the request owner can modify');
    });

    it('should handle invalid leave request ID', async () => {
      const response = await request(app)
        .patch('/api/employees/leave/invalid-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ reason: 'Test' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Leave request not found');
    });

    it('should validate date changes', async () => {
      const updateData = {
        startDate: '2025-02-10',
        endDate: '2025-02-08' // Invalid: end before start
      };

      const response = await request(app)
        .patch(`/api/employees/leave/${testLeaveRequest.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData);

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('DELETE /api/employees/leave/:id - Delete Leave Request', () => {
    it('should delete leave request successfully', async () => {
      const response = await request(app)
        .delete(`/api/employees/leave/${testLeaveRequest.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deleted');
    });

    it('should handle non-existent leave request', async () => {
      const response = await request(app)
        .delete('/api/employees/leave/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Leave request not found');
    });
  });

  describe('RBAC and Security', () => {
    it('should enforce company scope isolation', async () => {
      // Create another company and user
      const otherCompany = await createTestCompany('Other Company');
      const otherUser = await createTestUser(otherCompany.id);
      const otherEmployee = await prisma.employee.create({
        data: {
          user: otherUser.id,
          companyId: otherCompany.id,
          name: otherUser.name,
          email: otherUser.email,
          department: 'Engineering',
          position: 'Software Engineer',
          salary: 75000,
          hireDate: new Date('2023-01-01'),
          status: 'Active',
        }
      });

      const otherLoginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: otherEmployee.email,
          password: 'demo123'
        });

      const otherToken = otherLoginResponse.body.token;

      // Try to access leave request from different company
      const response = await request(app)
        .patch(`/api/employees/leave/${testLeaveRequest.id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ reason: 'Cross-company attack' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Leave request not found');

      // Cleanup
      await prisma.employee.deleteMany({ where: { companyId: otherCompany.id } });
      await prisma.user.deleteMany({ where: { companyId: otherCompany.id } });
      await prisma.company.delete({ where: { id: otherCompany.id } });
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .patch(`/api/employees/leave/${testLeaveRequest.id}`)
        .send({ reason: 'No auth test' });

      expect(response.status).toBe(401);
    });
  });
});
