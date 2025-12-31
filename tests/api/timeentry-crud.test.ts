import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.js';
import {
  createTestUser,
  createTestCompany,
  createTestRoles,
  cleanupTestData,
  setupTestDatabase
} from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('TimeEntry CRUD API Integration Tests', () => {
  let testCompany: any;
  let testEmployee: any;
  let testManager: any;
  let testProject: any;
  let employeeToken: string;
  let managerToken: string;
  let agent: any;

  beforeAll(async () => {
    const setup = await setupTestDatabase();
    testCompany = setup.company;
    testEmployee = setup.employee;
    testManager = setup.manager;

    // Create test project
    testProject = await prisma.project.create({
      data: {
        name: 'Time Tracking Project',
        description: 'Project for time entry testing',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        status: 'Active',
        budget: 50000,
        companyId: testCompany.id,
        managerId: testManager.id
      }
    });

    employeeToken = `Bearer mock-jwt-token-${testEmployee.id}`;
    managerToken = `Bearer mock-jwt-token-${testManager.id}`;

    agent = request.agent(app);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up time entries between tests
    await prisma.timeEntry.deleteMany({
      where: { companyId: testCompany.id }
    });
  });

  describe('POST /api/time', () => {
    it('should create time entry with valid data', async () => {
      const timeData = {
        projectId: testProject.id,
        date: '2024-01-15',
        startTime: '09:00',
        endTime: '12:30',
        description: 'Working on project features',
        category: 'Development',
        billable: true
      };

      const response = await agent
        .post('/api/time')
        .set('Authorization', employeeToken)
        .send(timeData)
        .expect(201);

      expect(response.body).toMatchObject({
        employeeId: testEmployee.id,
        projectId: testProject.id,
        date: '2024-01-15',
        startTime: '09:00',
        endTime: '12:30',
        hours: 3.5, // 3.5 hours = 3 hours 30 minutes
        description: 'Working on project features',
        category: 'Development',
        billable: true,
        approved: false,
        companyId: testCompany.id
      });

      // Verify database record
      const dbRecord = await prisma.timeEntry.findUnique({
        where: { id: response.body.id }
      });
      expect(dbRecord).toBeTruthy();
      expect(dbRecord?.hours?.toNumber()).toBe(3.5);
    });

    it('should create time entry without project (optional)', async () => {
      const timeData = {
        date: '2024-01-15',
        startTime: '14:00',
        endTime: '16:00',
        description: 'Administrative work',
        category: 'Admin',
        billable: false
      };

      const response = await agent
        .post('/api/time')
        .set('Authorization', employeeToken)
        .send(timeData)
        .expect(201);

      expect(response.body).toMatchObject({
        employeeId: testEmployee.id,
        projectId: null,
        date: '2024-01-15',
        startTime: '14:00',
        endTime: '16:00',
        hours: 2.0,
        description: 'Administrative work',
        category: 'Admin',
        billable: false
      });
    });

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields
        description: 'Missing date and times'
      };

      const response = await agent
        .post('/api/time')
        .set('Authorization', employeeToken)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/required|validation/i);
    });

    it('should validate time range (endTime > startTime)', async () => {
      const invalidData = {
        projectId: testProject.id,
        date: '2024-01-15',
        startTime: '16:00',
        endTime: '14:00', // End time before start time
        description: 'Invalid time range',
        category: 'Development'
      };

      const response = await agent
        .post('/api/time')
        .set('Authorization', employeeToken)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/end time|after start time/i);
    });

    it('should validate maximum hours per day (24)', async () => {
      const invalidData = {
        projectId: testProject.id,
        date: '2024-01-15',
        startTime: '00:00',
        endTime: '25:00', // Invalid time
        description: 'Invalid hours',
        category: 'Development'
      };

      const response = await agent
        .post('/api/time')
        .set('Authorization', employeeToken)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should prevent overlapping time entries on same day', async () => {
      // Create first time entry
      const firstEntry = {
        projectId: testProject.id,
        date: '2024-01-15',
        startTime: '09:00',
        endTime: '12:00',
        description: 'First entry',
        category: 'Development'
      };

      await agent
        .post('/api/time')
        .set('Authorization', employeeToken)
        .send(firstEntry)
        .expect(201);

      // Try to create overlapping entry
      const overlappingEntry = {
        projectId: testProject.id,
        date: '2024-01-15',
        startTime: '11:00', // Overlaps with first entry
        endTime: '14:00',
        description: 'Overlapping entry',
        category: 'Development'
      };

      const response = await agent
        .post('/api/time')
        .set('Authorization', employeeToken)
        .send(overlappingEntry)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/overlap|conflict/i);
    });
  });

  describe('GET /api/time', () => {
    let testEntries: any[] = [];

    beforeEach(async () => {
      // Create test time entries
      testEntries = [];
      const entries = [
        {
          employeeId: testEmployee.id,
          projectId: testProject.id,
          date: new Date('2024-01-15'),
          startTime: new Date('2024-01-15T09:00:00'),
          endTime: new Date('2024-01-15T12:30:00'),
          hours: 3.5,
          description: 'Development work',
          category: 'Development',
          billable: true,
          companyId: testCompany.id
        },
        {
          employeeId: testEmployee.id,
          projectId: null,
          date: new Date('2024-01-16'),
          startTime: new Date('2024-01-16T14:00:00'),
          endTime: new Date('2024-01-16T16:00:00'),
          hours: 2.0,
          description: 'Meeting',
          category: 'Meeting',
          billable: false,
          companyId: testCompany.id
        }
      ];

      for (const entry of entries) {
        const created = await prisma.timeEntry.create({ data: entry });
        testEntries.push(created);
      }
    });

    it('should list time entries for employee', async () => {
      const response = await agent
        .get('/api/time')
        .set('Authorization', employeeToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(2);

      // Should only see own entries
      response.body.forEach((entry: any) => {
        expect(entry.employeeId).toBe(testEmployee.id);
      });
    });

    it('should filter by date range', async () => {
      const response = await agent
        .get('/api/time?startDate=2024-01-15&endDate=2024-01-15')
        .set('Authorization', employeeToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((entry: any) => {
        expect(entry.date).toBe('2024-01-15');
      });
    });

    it('should filter by project', async () => {
      const response = await agent
        .get(`/api/time?projectId=${testProject.id}`)
        .set('Authorization', employeeToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((entry: any) => {
        expect(entry.projectId).toBe(testProject.id);
      });
    });

    it('should filter by billable status', async () => {
      const response = await agent
        .get('/api/time?billable=true')
        .set('Authorization', employeeToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((entry: any) => {
        expect(entry.billable).toBe(true);
      });
    });

    it('should support pagination', async () => {
      const response = await agent
        .get('/api/time?limit=1&page=1')
        .set('Authorization', employeeToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeLessThanOrEqual(1);
    });

    it('should include project and employee details', async () => {
      const response = await agent
        .get('/api/time')
        .set('Authorization', employeeToken)
        .expect(200);

      const entryWithProject = response.body.find((entry: any) => entry.projectId === testProject.id);
      expect(entryWithProject).toHaveProperty('project');
      expect(entryWithProject.project).toMatchObject({
        id: testProject.id,
        name: 'Time Tracking Project'
      });
    });
  });

  describe('GET /api/time/:id', () => {
    let testEntry: any;

    beforeEach(async () => {
      testEntry = await prisma.timeEntry.create({
        data: {
          employeeId: testEmployee.id,
          projectId: testProject.id,
          date: new Date('2024-01-15'),
          startTime: new Date('2024-01-15T09:00:00'),
          endTime: new Date('2024-01-15T12:30:00'),
          hours: 3.5,
          description: 'Detailed work session',
          category: 'Development',
          billable: true,
          companyId: testCompany.id
        }
      });
    });

    it('should get time entry details', async () => {
      const response = await agent
        .get(`/api/time/${testEntry.id}`)
        .set('Authorization', employeeToken)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testEntry.id,
        employeeId: testEmployee.id,
        projectId: testProject.id,
        date: '2024-01-15',
        startTime: '09:00',
        endTime: '12:30',
        hours: 3.5,
        description: 'Detailed work session',
        category: 'Development',
        billable: true,
        approved: false
      });

      expect(response.body).toHaveProperty('project');
      expect(response.body).toHaveProperty('employee');
    });

    it('should return 404 for non-existent entry', async () => {
      const response = await agent
        .get('/api/time/non-existent-id')
        .set('Authorization', employeeToken)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should prevent access to other employees entries', async () => {
      const response = await agent
        .get(`/api/time/${testEntry.id}`)
        .set('Authorization', managerToken) // Manager trying to access employee entry
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });
  });

  describe('PUT /api/time/:id', () => {
    let testEntry: any;

    beforeEach(async () => {
      testEntry = await prisma.timeEntry.create({
        data: {
          employeeId: testEmployee.id,
          projectId: testProject.id,
          date: new Date('2024-01-15'),
          startTime: new Date('2024-01-15T09:00:00'),
          endTime: new Date('2024-01-15T12:00:00'),
          hours: 3.0,
          description: 'Original work session',
          category: 'Development',
          billable: true,
          companyId: testCompany.id
        }
      });
    });

    it('should update time entry with valid data', async () => {
      const updateData = {
        description: 'Updated work session',
        category: 'Testing',
        billable: false,
        endTime: '13:00' // Extend by 1 hour
      };

      const response = await agent
        .put(`/api/time/${testEntry.id}`)
        .set('Authorization', employeeToken)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testEntry.id,
        description: 'Updated work session',
        category: 'Testing',
        billable: false,
        hours: 4.0 // Updated from 3.0 to 4.0
      });

      // Verify database record
      const dbRecord = await prisma.timeEntry.findUnique({
        where: { id: testEntry.id }
      });
      expect(dbRecord?.description).toBe('Updated work session');
      expect(dbRecord?.hours?.toNumber()).toBe(4.0);
    });

    it('should prevent updates to approved entries', async () => {
      // Approve the entry first
      await prisma.timeEntry.update({
        where: { id: testEntry.id },
        data: { approved: true, approvedBy: testManager.id }
      });

      const updateData = {
        description: 'Trying to update approved entry'
      };

      const response = await agent
        .put(`/api/time/${testEntry.id}`)
        .set('Authorization', employeeToken)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/approved|cannot update/i);
    });

    it('should validate updated time ranges', async () => {
      const invalidUpdate = {
        endTime: '08:00' // Before start time
      };

      const response = await agent
        .put(`/api/time/${testEntry.id}`)
        .set('Authorization', employeeToken)
        .send(invalidUpdate)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/time|invalid/i);
    });

    it('should prevent updating other employees entries', async () => {
      const updateData = {
        description: 'Unauthorized update attempt'
      };

      const response = await agent
        .put(`/api/time/${testEntry.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });
  });

  describe('DELETE /api/time/:id', () => {
    let testEntry: any;

    beforeEach(async () => {
      testEntry = await prisma.timeEntry.create({
        data: {
          employeeId: testEmployee.id,
          projectId: testProject.id,
          date: new Date('2024-01-15'),
          startTime: new Date('2024-01-15T09:00:00'),
          endTime: new Date('2024-01-15T12:00:00'),
          hours: 3.0,
          description: 'Entry to be deleted',
          category: 'Development',
          billable: true,
          companyId: testCompany.id
        }
      });
    });

    it('should delete time entry', async () => {
      const response = await agent
        .delete(`/api/time/${testEntry.id}`)
        .set('Authorization', employeeToken)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toMatch(/deleted|success/i);

      // Verify database record is deleted
      const dbRecord = await prisma.timeEntry.findUnique({
        where: { id: testEntry.id }
      });
      expect(dbRecord).toBeNull();
    });

    it('should return 404 for non-existent entry', async () => {
      const response = await agent
        .delete('/api/time/non-existent-id')
        .set('Authorization', employeeToken)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should prevent deletion of approved entries', async () => {
      // Approve the entry first
      await prisma.timeEntry.update({
        where: { id: testEntry.id },
        data: { approved: true, approvedBy: testManager.id }
      });

      const response = await agent
        .delete(`/api/time/${testEntry.id}`)
        .set('Authorization', employeeToken)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/approved|cannot delete/i);

      // Verify record still exists
      const dbRecord = await prisma.timeEntry.findUnique({
        where: { id: testEntry.id }
      });
      expect(dbRecord).toBeTruthy();
    });

    it('should prevent deleting other employees entries', async () => {
      const response = await agent
        .delete(`/api/time/${testEntry.id}`)
        .set('Authorization', managerToken)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);

      // Verify record still exists
      const dbRecord = await prisma.timeEntry.findUnique({
        where: { id: testEntry.id }
      });
      expect(dbRecord).toBeTruthy();
    });
  });

  describe('Manager Approval Workflow', () => {
    let employeeEntry: any;

    beforeEach(async () => {
      employeeEntry = await prisma.timeEntry.create({
        data: {
          employeeId: testEmployee.id,
          projectId: testProject.id,
          date: new Date('2024-01-15'),
          startTime: new Date('2024-01-15T09:00:00'),
          endTime: new Date('2024-01-15T12:00:00'),
          hours: 3.0,
          description: 'Entry for approval',
          category: 'Development',
          billable: true,
          companyId: testCompany.id
        }
      });
    });

    it('should allow manager to approve time entries', async () => {
      const response = await agent
        .put(`/api/time/${employeeEntry.id}`)
        .set('Authorization', managerToken)
        .send({ approved: true })
        .expect(200);

      expect(response.body.approved).toBe(true);
      expect(response.body.approvedBy).toBe(testManager.id);

      // Verify database record
      const dbRecord = await prisma.timeEntry.findUnique({
        where: { id: employeeEntry.id }
      });
      expect(dbRecord?.approved).toBe(true);
      expect(dbRecord?.approvedBy).toBe(testManager.id);
    });

    it('should allow manager to reject time entries', async () => {
      const response = await agent
        .put(`/api/time/${employeeEntry.id}`)
        .set('Authorization', managerToken)
        .send({ approved: false })
        .expect(200);

      expect(response.body.approved).toBe(false);

      // Verify database record
      const dbRecord = await prisma.timeEntry.findUnique({
        where: { id: employeeEntry.id }
      });
      expect(dbRecord?.approved).toBe(false);
    });

    it('should prevent employees from approving their own entries', async () => {
      const response = await agent
        .put(`/api/time/${employeeEntry.id}`)
        .set('Authorization', employeeToken)
        .send({ approved: true })
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/permission|unauthorized/i);
    });
  });

  describe('Time Tracking Analytics', () => {
    beforeEach(async () => {
      // Create multiple time entries for analytics testing
      const entries = [];
      for (let i = 1; i <= 5; i++) {
        entries.push({
          employeeId: testEmployee.id,
          projectId: testProject.id,
          date: new Date(`2024-01-${i.toString().padStart(2, '0')}`),
          startTime: new Date(`2024-01-${i.toString().padStart(2, '0')}T09:00:00`),
          endTime: new Date(`2024-01-${i.toString().padStart(2, '0')}T12:00:00`),
          hours: 3.0,
          description: `Day ${i} work`,
          category: 'Development',
          billable: true,
          companyId: testCompany.id
        });
      }

      await prisma.timeEntry.createMany({ data: entries });
    });

    it('should calculate total hours for date range', async () => {
      const response = await agent
        .get('/api/time/analytics?startDate=2024-01-01&endDate=2024-01-05')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('totalHours');
      expect(response.body.totalHours).toBe(15.0); // 5 days * 3 hours
    });

    it('should calculate billable vs non-billable hours', async () => {
      const response = await agent
        .get('/api/time/analytics?startDate=2024-01-01&endDate=2024-01-05')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('billableHours');
      expect(response.body).toHaveProperty('nonBillableHours');
      expect(response.body.billableHours).toBe(15.0);
      expect(response.body.nonBillableHours).toBe(0);
    });

    it('should group hours by project', async () => {
      const response = await agent
        .get('/api/time/analytics?startDate=2024-01-01&endDate=2024-01-05&groupBy=project')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toHaveProperty('projectBreakdown');
      expect(response.body.projectBreakdown).toHaveProperty(testProject.id.toString());
      expect(response.body.projectBreakdown[testProject.id]).toBe(15.0);
    });
  });
});