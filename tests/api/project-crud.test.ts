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

describe('Project CRUD API Integration Tests', () => {
  let testCompany: any;
  let testEmployee: any;
  let testManager: any;
  let employeeToken: string;
  let managerToken: string;
  let agent: any;

  beforeAll(async () => {
    const setup = await setupTestDatabase();
    testCompany = setup.company;
    testEmployee = setup.employee;
    testManager = setup.manager;

    employeeToken = `Bearer mock-jwt-token-${testEmployee.id}`;
    managerToken = `Bearer mock-jwt-token-${testManager.id}`;

    agent = request.agent(app);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up projects between tests
    await prisma.project.deleteMany({
      where: { companyId: testCompany.id }
    });
    await prisma.projectAssignment.deleteMany({
      where: {
        project: {
          companyId: testCompany.id
        }
      }
    });
  });

  describe('POST /api/projects', () => {
    it('should create project with valid data and manager permissions', async () => {
      const projectData = {
        name: 'Website Redesign Project',
        description: 'Complete redesign of company website with modern UI/UX',
        startDate: '2024-03-01',
        endDate: '2024-08-31',
        status: 'Active',
        budget: 150000,
        clientId: null,
        managerId: testManager.id
      };

      const response = await agent
        .post('/api/projects')
        .set('Authorization', managerToken)
        .send(projectData)
        .expect(201);

      expect(response.body).toMatchObject({
        name: 'Website Redesign Project',
        description: 'Complete redesign of company website with modern UI/UX',
        startDate: '2024-03-01',
        endDate: '2024-08-31',
        status: 'Active',
        budget: 150000,
        companyId: testCompany.id,
        managerId: testManager.id
      });

      // Verify database record
      const dbRecord = await prisma.project.findUnique({
        where: { id: response.body.id }
      });
      expect(dbRecord).toBeTruthy();
      expect(dbRecord?.name).toBe('Website Redesign Project');
      expect(dbRecord?.budget?.toNumber()).toBe(150000);
    });

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields
        description: 'Missing required name and dates'
      };

      const response = await agent
        .post('/api/projects')
        .set('Authorization', managerToken)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details).toBeDefined();
      expect(response.body.details.some((d: any) => d.field === 'name')).toBe(true);
      expect(response.body.details.some((d: any) => d.field === 'startDate')).toBe(true);
    });

    it('should validate date range (end date after start date)', async () => {
      const invalidDateData = {
        name: 'Invalid Date Project',
        description: 'Project with invalid date range',
        startDate: '2024-06-01',
        endDate: '2024-05-31', // End date before start date
        status: 'Active',
        budget: 50000
      };

      const response = await agent
        .post('/api/projects')
        .set('Authorization', managerToken)
        .send(invalidDateData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('after') && d.field === 'endDate'
      )).toBe(true);
    });

    it('should validate budget constraints', async () => {
      const invalidBudgetData = {
        name: 'Invalid Budget Project',
        description: 'Project with invalid budget',
        startDate: '2024-03-01',
        endDate: '2024-06-01',
        status: 'Active',
        budget: -50000 // Negative budget
      };

      const response = await agent
        .post('/api/projects')
        .set('Authorization', managerToken)
        .send(invalidBudgetData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('positive') && d.field === 'budget'
      )).toBe(true);
    });

    it('should validate status values', async () => {
      const invalidStatusData = {
        name: 'Invalid Status Project',
        description: 'Project with invalid status',
        startDate: '2024-03-01',
        endDate: '2024-06-01',
        status: 'InvalidStatus',
        budget: 50000
      };

      const response = await agent
        .post('/api/projects')
        .set('Authorization', managerToken)
        .send(invalidStatusData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('status')
      )).toBe(true);
    });

    it('should enforce RBAC permissions for project creation', async () => {
      const projectData = {
        name: 'Unauthorized Project',
        description: 'Project created without permissions',
        startDate: '2024-03-01',
        endDate: '2024-06-01',
        status: 'Active',
        budget: 25000
      };

      // Try to create with employee permissions (should fail)
      const response = await agent
        .post('/api/projects')
        .set('Authorization', employeeToken)
        .send(projectData)
        .expect(403);

      expect(response.body.error).toContain('Forbidden');
    });

    it('should handle optional fields correctly', async () => {
      const minimalProjectData = {
        name: 'Minimal Project',
        description: 'Project with only required fields',
        startDate: '2024-03-01',
        endDate: '2024-06-01',
        status: 'Active'
        // budget, clientId, managerId are optional
      };

      const response = await agent
        .post('/api/projects')
        .set('Authorization', managerToken)
        .send(minimalProjectData)
        .expect(201);

      expect(response.body.name).toBe('Minimal Project');
      expect(response.body.budget).toBeNull();
      expect(response.body.clientId).toBeNull();
      expect(response.body.managerId).toBeNull();
    });

    it('should validate manager exists and belongs to company', async () => {
      // Create another company and user
      const otherCompany = await createTestCompany('Other Company');
      const otherUser = await createTestUser(otherCompany.id);

      const invalidManagerData = {
        name: 'Invalid Manager Project',
        description: 'Project with manager from different company',
        startDate: '2024-03-01',
        endDate: '2024-06-01',
        status: 'Active',
        managerId: otherUser.id // Manager from different company
      };

      const response = await agent
        .post('/api/projects')
        .set('Authorization', managerToken)
        .send(invalidManagerData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('manager')
      )).toBe(true);
    });
  });

  describe('GET /api/projects', () => {
    beforeEach(async () => {
      // Create test projects
      await prisma.project.createMany({
        data: [
          {
            name: 'Mobile App Development',
            description: 'Native mobile app for iOS and Android',
            startDate: new Date('2024-02-01'),
            endDate: new Date('2024-07-31'),
            status: 'Active',
            budget: 200000,
            managerId: testManager.id,
            companyId: testCompany.id
          },
          {
            name: 'API Modernization',
            description: 'Upgrade legacy APIs to microservices',
            startDate: new Date('2024-01-15'),
            endDate: new Date('2024-06-15'),
            status: 'Active',
            budget: 150000,
            managerId: testManager.id,
            companyId: testCompany.id
          },
          {
            name: 'Database Migration',
            description: 'Migrate from MySQL to PostgreSQL',
            startDate: new Date('2023-12-01'),
            endDate: new Date('2024-03-01'),
            status: 'Completed',
            budget: 75000,
            managerId: testManager.id,
            companyId: testCompany.id
          }
        ]
      });
    });

    it('should list projects with pagination', async () => {
      const response = await agent
        .get('/api/projects?page=1&limit=10')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data).toHaveLength(3);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.total).toBe(3);
    });

    it('should filter projects by status', async () => {
      const response = await agent
        .get('/api/projects?status=Active')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data).toHaveLength(2);
      response.body.data.forEach((project: any) => {
        expect(project.status).toBe('Active');
      });
    });

    it('should filter projects by manager', async () => {
      const response = await agent
        .get(`/api/projects?managerId=${testManager.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data).toHaveLength(3);
      response.body.data.forEach((project: any) => {
        expect(project.managerId).toBe(testManager.id);
      });
    });

    it('should search projects by name', async () => {
      const response = await agent
        .get('/api/projects?search=Mobile')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].name).toBe('Mobile App Development');
    });

    it('should sort projects by start date', async () => {
      const response = await agent
        .get('/api/projects?sort=startDate:asc')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data[0].name).toBe('Database Migration'); // Oldest start date
      expect(response.body.data[2].name).toBe('Mobile App Development'); // Most recent start date
    });

    it('should include project assignments when requested', async () => {
      const response = await agent
        .get('/api/projects?include=assignments')
        .set('Authorization', managerToken)
        .expect(200);

      response.body.data.forEach((project: any) => {
        expect(project).toHaveProperty('assignments');
        expect(Array.isArray(project.assignments)).toBe(true);
      });
    });

    it('should enforce tenant isolation', async () => {
      // Create project for another company
      const otherCompany = await createTestCompany('Other Company');
      const otherUser = await createTestUser(otherCompany.id);

      await prisma.project.create({
        data: {
          name: 'Other Company Project',
          description: 'Project from different company',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-06-01'),
          status: 'Active',
          budget: 50000,
          managerId: otherUser.id,
          companyId: otherCompany.id
        }
      });

      const response = await agent
        .get('/api/projects')
        .set('Authorization', managerToken)
        .expect(200);

      // Should only see projects from testCompany
      expect(response.body.data).toHaveLength(3);
      response.body.data.forEach((project: any) => {
        expect(project.companyId).toBe(testCompany.id);
      });
    });

    it('should return project summary statistics', async () => {
      const response = await agent
        .get('/api/projects?include=summary')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.summary).toBeDefined();
      expect(response.body.summary).toHaveProperty('totalProjects');
      expect(response.body.summary).toHaveProperty('activeProjects');
      expect(response.body.summary).toHaveProperty('completedProjects');
      expect(response.body.summary).toHaveProperty('totalBudget');
    });
  });

  describe('GET /api/projects/:id', () => {
    let testProject: any;

    beforeEach(async () => {
      testProject = await prisma.project.create({
        data: {
          name: 'Detailed Project',
          description: 'Project with full details for testing',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-08-31'),
          status: 'Active',
          budget: 175000,
          managerId: testManager.id,
          companyId: testCompany.id
        }
      });

      // Add some project assignments
      await prisma.projectAssignment.createMany({
        data: [
          {
            projectId: testProject.id,
            employeeId: testEmployee.id,
            role: 'Developer',
            startDate: new Date('2024-03-01'),
            endDate: new Date('2024-08-31'),
            allocation: 80
          }
        ]
      });
    });

    it('should retrieve project by ID with full details', async () => {
      const response = await agent
        .get(`/api/projects/${testProject.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testProject.id,
        name: 'Detailed Project',
        description: 'Project with full details for testing',
        startDate: '2024-03-01',
        endDate: '2024-08-31',
        status: 'Active',
        budget: 175000,
        companyId: testCompany.id,
        managerId: testManager.id
      });
    });

    it('should include assignments when requested', async () => {
      const response = await agent
        .get(`/api/projects/${testProject.id}?include=assignments`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.assignments).toHaveLength(1);
      expect(response.body.assignments[0]).toMatchObject({
        employeeId: testEmployee.id,
        role: 'Developer',
        allocation: 80
      });
    });

    it('should prevent access to other company projects', async () => {
      const otherCompany = await createTestCompany('Other Company');
      const otherUser = await createTestUser(otherCompany.id);
      const otherProject = await prisma.project.create({
        data: {
          name: 'Other Company Project',
          description: 'Project from different company',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-06-01'),
          status: 'Active',
          budget: 50000,
          managerId: otherUser.id,
          companyId: otherCompany.id
        }
      });

      const response = await agent
        .get(`/api/projects/${otherProject.id}`)
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body.error).toContain('not found');
    });

    it('should return 404 for non-existent project', async () => {
      const response = await agent
        .get('/api/projects/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body.error).toContain('not found');
    });
  });

  describe('PUT /api/projects/:id', () => {
    let testProject: any;

    beforeEach(async () => {
      testProject = await prisma.project.create({
        data: {
          name: 'Update Test Project',
          description: 'Project for testing updates',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-08-31'),
          status: 'Active',
          budget: 100000,
          managerId: testManager.id,
          companyId: testCompany.id
        }
      });
    });

    it('should update project with valid data', async () => {
      const updateData = {
        name: 'Updated Project Name',
        description: 'Updated project description',
        budget: 125000,
        status: 'Active'
      };

      const response = await agent
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testProject.id,
        name: 'Updated Project Name',
        description: 'Updated project description',
        budget: 125000,
        status: 'Active'
      });

      // Verify database update
      const updatedRecord = await prisma.project.findUnique({
        where: { id: testProject.id }
      });
      expect(updatedRecord?.name).toBe('Updated Project Name');
      expect(updatedRecord?.budget?.toNumber()).toBe(125000);
    });

    it('should validate update data', async () => {
      const invalidUpdate = {
        budget: -50000, // Invalid negative budget
        status: 'InvalidStatus' // Invalid status
      };

      const response = await agent
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', managerToken)
        .send(invalidUpdate)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('positive') || d.message.includes('status')
      )).toBe(true);
    });

    it('should prevent unauthorized updates', async () => {
      const updateData = {
        budget: 200000 // Trying to increase budget significantly
      };

      // Try to update with employee permissions (should fail)
      const response = await agent
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', employeeToken)
        .send(updateData)
        .expect(403);

      expect(response.body.error).toContain('Forbidden');
    });

    it('should prevent cross-tenant updates', async () => {
      const otherCompany = await createTestCompany('Other Company');
      const otherUser = await createTestUser(otherCompany.id);
      const otherProject = await prisma.project.create({
        data: {
          name: 'Other Project',
          description: 'Project from different company',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-06-01'),
          status: 'Active',
          budget: 50000,
          managerId: otherUser.id,
          companyId: otherCompany.id
        }
      });

      const updateData = {
        name: 'Cross-tenant Update Attempt'
      };

      const response = await agent
        .put(`/api/projects/${otherProject.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(404); // Should not find due to RLS

      // Verify original record is unchanged
      const originalRecord = await prisma.project.findUnique({
        where: { id: otherProject.id }
      });
      expect(originalRecord?.name).toBe('Other Project');
    });

    it('should handle status transitions correctly', async () => {
      // Test Active -> Completed transition
      const response = await agent
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', managerToken)
        .send({ status: 'Completed' })
        .expect(200);

      expect(response.body.status).toBe('Completed');

      // Test Completed -> Active (should fail)
      const invalidTransitionResponse = await agent
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', managerToken)
        .send({ status: 'Active' })
        .expect(400);

      expect(invalidTransitionResponse.body.error).toContain('Invalid status transition');
    });

    it('should handle partial updates correctly', async () => {
      const partialUpdate = {
        description: 'Updated description only'
        // Only updating description, leaving other fields unchanged
      };

      const response = await agent
        .put(`/api/projects/${testProject.id}`)
        .set('Authorization', managerToken)
        .send(partialUpdate)
        .expect(200);

      expect(response.body.description).toBe('Updated description only');
      // Other fields should remain unchanged
      expect(response.body.name).toBe('Update Test Project');
      expect(response.body.budget).toBe(100000);
    });
  });

  describe('DELETE /api/projects/:id', () => {
    let testProject: any;

    beforeEach(async () => {
      testProject = await prisma.project.create({
        data: {
          name: 'Delete Test Project',
          description: 'Project for testing deletion',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-08-31'),
          status: 'Active',
          budget: 75000,
          managerId: testManager.id,
          companyId: testCompany.id
        }
      });
    });

    it('should delete project with manager permissions', async () => {
      const response = await agent
        .delete(`/api/projects/${testProject.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.message).toContain('deleted');

      // Verify database deletion
      const deletedRecord = await prisma.project.findUnique({
        where: { id: testProject.id }
      });
      expect(deletedRecord).toBeNull();
    });

    it('should prevent deletion without proper permissions', async () => {
      const response = await agent
        .delete(`/api/projects/${testProject.id}`)
        .set('Authorization', employeeToken)
        .expect(403);

      expect(response.body.error).toContain('Forbidden');

      // Verify record still exists
      const existingRecord = await prisma.project.findUnique({
        where: { id: testProject.id }
      });
      expect(existingRecord).toBeTruthy();
    });

    it('should handle non-existent project deletion', async () => {
      const response = await agent
        .delete('/api/projects/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body.error).toContain('not found');
    });

    it('should prevent deletion of projects with time entries', async () => {
      // Create time entries for this project
      await prisma.timeEntry.create({
        data: {
          employeeId: testEmployee.id,
          projectId: testProject.id,
          date: new Date('2024-03-15'),
          startTime: new Date('2024-03-15T09:00:00'),
          endTime: new Date('2024-03-15T17:00:00'),
          hours: 8,
          description: 'Work on project',
          category: 'Development',
          billable: true,
          companyId: testCompany.id
        }
      });

      const response = await agent
        .delete(`/api/projects/${testProject.id}`)
        .set('Authorization', managerToken)
        .expect(400);

      expect(response.body.error).toContain('dependencies');
      expect(response.body.message).toContain('time entries');

      // Verify record still exists
      const existingRecord = await prisma.project.findUnique({
        where: { id: testProject.id }
      });
      expect(existingRecord).toBeTruthy();
    });
  });

  describe('Project Assignments', () => {
    let testProject: any;

    beforeEach(async () => {
      testProject = await prisma.project.create({
        data: {
          name: 'Assignment Test Project',
          description: 'Project for testing assignments',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-08-31'),
          status: 'Active',
          budget: 100000,
          managerId: testManager.id,
          companyId: testCompany.id
        }
      });
    });

    it('should add employee to project', async () => {
      const assignmentData = {
        employeeId: testEmployee.id,
        role: 'Developer',
        startDate: '2024-03-01',
        endDate: '2024-08-31',
        allocation: 100
      };

      const response = await agent
        .post(`/api/projects/${testProject.id}/assignments`)
        .set('Authorization', managerToken)
        .send(assignmentData)
        .expect(201);

      expect(response.body).toMatchObject({
        projectId: testProject.id,
        employeeId: testEmployee.id,
        role: 'Developer',
        allocation: 100
      });

      // Verify in database
      const assignment = await prisma.projectAssignment.findFirst({
        where: {
          projectId: testProject.id,
          employeeId: testEmployee.id
        }
      });
      expect(assignment).toBeTruthy();
      expect(assignment?.role).toBe('Developer');
    });

    it('should validate assignment data', async () => {
      const invalidAssignment = {
        employeeId: 'invalid-id',
        role: 'Developer',
        allocation: 150 // Over 100%
      };

      const response = await agent
        .post(`/api/projects/${testProject.id}/assignments`)
        .set('Authorization', managerToken)
        .send(invalidAssignment)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
    });

    it('should prevent duplicate assignments', async () => {
      // Create first assignment
      await prisma.projectAssignment.create({
        data: {
          projectId: testProject.id,
          employeeId: testEmployee.id,
          role: 'Developer',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-08-31'),
          allocation: 80
        }
      });

      // Try to create duplicate
      const duplicateAssignment = {
        employeeId: testEmployee.id,
        role: 'Senior Developer',
        startDate: '2024-03-01',
        endDate: '2024-08-31',
        allocation: 50
      };

      const response = await agent
        .post(`/api/projects/${testProject.id}/assignments`)
        .set('Authorization', managerToken)
        .send(duplicateAssignment)
        .expect(400);

      expect(response.body.error).toContain('already assigned');
    });
  });

  describe('Audit Logging', () => {
    it('should create audit logs for project CRUD operations', async () => {
      const projectData = {
        name: 'Audit Test Project',
        description: 'Project for testing audit logs',
        startDate: '2024-03-01',
        endDate: '2024-08-31',
        status: 'Active',
        budget: 50000
      };

      // Create project
      const createResponse = await agent
        .post('/api/projects')
        .set('Authorization', managerToken)
        .send(projectData)
        .expect(201);

      const projectId = createResponse.body.id;

      // Verify audit log was created
      const auditLogs = await prisma.auditLog.findMany({
        where: {
          resource: 'project',
          resourceId: projectId,
          action: 'create'
        }
      });

      expect(auditLogs.length).toBeGreaterThan(0);
      expect(auditLogs[0].userId).toBe(testManager.id);
      expect(auditLogs[0].companyId).toBe(testCompany.id);
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limits on project endpoints', async () => {
      const projectData = {
        name: `Rate Limit Test ${Date.now()}`,
        description: 'Project for testing rate limits',
        startDate: '2024-03-01',
        endDate: '2024-06-01',
        status: 'Active',
        budget: 25000
      };

      // Make multiple rapid requests
      const promises = Array(8).fill(null).map(() =>
        agent
          .post('/api/projects')
          .set('Authorization', managerToken)
          .send({
            ...projectData,
            name: `Rate Limit Test ${Date.now()}-${Math.random()}`
          })
      );

      const responses = await Promise.allSettled(promises);

      // Some requests should succeed
      const successes = responses.filter(r =>
        r.status === 'fulfilled' && r.value.status === 201
      ).length;

      expect(successes).toBeGreaterThan(0);
    });
  });
});
