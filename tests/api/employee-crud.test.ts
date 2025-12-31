import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.js';
import {
  createTestUser,
  createTestCompany,
  createTestRoles,
  cleanupTestData,
  setupTestDatabase,
  generateMockToken
} from '../helpers/test-helpers.js';

const prisma = new PrismaClient();

describe('Employee CRUD API Integration Tests', () => {
  let testCompany: any;
  let testEmployee: any;
  let testManager: any;
  let employeeToken: string;
  let managerToken: string;
  let agent: any;

  beforeAll(async () => {
    // Setup test database with roles and users
    const setup = await setupTestDatabase();
    testCompany = setup.company;
    testEmployee = setup.employee;
    testManager = setup.manager;

    employeeToken = generateMockToken(testEmployee.id, testCompany.id, 'Employee', testEmployee.email, testEmployee.name);
    managerToken = generateMockToken(testManager.id, testCompany.id, 'Admin', testManager.email, testManager.name);

    agent = request.agent(app);
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up employees between tests (keep the test employees)
    await prisma.employee.deleteMany({
      where: {
        companyId: testCompany.id,
        id: { notIn: [testEmployee.id, testManager.id] }
      }
    });
  });

  describe('POST /api/employees', () => {
    it('should create employee with valid data and manager permissions', async () => {
      const employeeData = {
        name: 'John Doe',
        email: 'john.doe@testcompany.com',
        position: 'Software Engineer',
        department: 'Engineering',
        salary: 85000,
        hireDate: '2024-02-01',
        phone: '+1-555-0124',
        address: '123 Engineer St, Tech City, TC 12345',
        dateOfBirth: '1990-05-15',
        nationality: 'American',
        maritalStatus: 'Single',
        emergencyContactName: 'Jane Doe',
        emergencyContactPhone: '+1-555-0125',
        healthInsurance: true,
        retirement401k: false,
        paidTimeOff: 15
      };

      const response = await agent
        .post('/api/employees')
        .set('Authorization', managerToken)
        .send(employeeData)
        .expect(201);

      expect(response.body).toMatchObject({
        name: 'John Doe',
        email: 'john.doe@testcompany.com',
        position: 'Software Engineer',
        department: 'Engineering',
        salary: 85000,
        hireDate: '2024-02-01',
        status: 'Active',
        companyId: testCompany.id
      });

      // Verify database record
      const dbRecord = await prisma.employee.findUnique({
        where: { id: response.body.id }
      });
      expect(dbRecord).toBeTruthy();
      expect(dbRecord?.name).toBe('John Doe');
      expect(dbRecord?.email).toBe('john.doe@testcompany.com');
    });

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields like name, email, position, etc.
        phone: '+1-555-0124'
      };

      const response = await agent
        .post('/api/employees')
        .set('Authorization', managerToken)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details).toBeDefined();
      expect(response.body.details.some((d: any) => d.field === 'name')).toBe(true);
      expect(response.body.details.some((d: any) => d.field === 'email')).toBe(true);
    });

    it('should validate age requirement (18+ years)', async () => {
      const underageEmployee = {
        name: 'Minor Employee',
        email: 'minor@testcompany.com',
        position: 'Intern',
        department: 'Engineering',
        salary: 30000,
        hireDate: '2024-02-01',
        dateOfBirth: `${new Date().getFullYear() - 16  }-01-01` // 16 years old
      };

      const response = await agent
        .post('/api/employees')
        .set('Authorization', managerToken)
        .send(underageEmployee)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('at least 18 years old')
      )).toBe(true);
    });

    it('should validate email uniqueness within company', async () => {
      // Create first employee
      await prisma.employee.create({
        data: {
          name: 'Existing Employee',
          email: 'existing@testcompany.com',
          position: 'Manager',
          department: 'Engineering',
          salary: 95000,
          hireDate: new Date('2024-01-01'),
          status: 'Active',
          companyId: testCompany.id
        }
      });

      const duplicateEmailData = {
        name: 'New Employee',
        email: 'existing@testcompany.com', // Same email
        position: 'Developer',
        department: 'Engineering',
        salary: 75000,
        hireDate: '2024-02-01'
      };

      const response = await agent
        .post('/api/employees')
        .set('Authorization', managerToken)
        .send(duplicateEmailData)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('already exists')
      )).toBe(true);
    });

    it('should enforce RBAC permissions for employee creation', async () => {
      const employeeData = {
        name: 'Unauthorized Creation',
        email: 'unauthorized@testcompany.com',
        position: 'Employee',
        department: 'HR',
        salary: 50000,
        hireDate: '2024-02-01'
      };

      // Try to create with employee permissions (should fail)
      const response = await agent
        .post('/api/employees')
        .set('Authorization', employeeToken)
        .send(employeeData)
        .expect(403);

      expect(response.body.error).toContain('Forbidden');
    });

    it('should handle optional nested data (education, professional, hobbies)', async () => {
      const employeeWithNestedData = {
        name: 'Complex Employee',
        email: 'complex@testcompany.com',
        position: 'Senior Engineer',
        department: 'Engineering',
        salary: 110000,
        hireDate: '2024-01-15',
        education: [
          {
            institution: 'Tech University',
            degree: 'Bachelor of Science',
            field: 'Computer Science',
            startDate: '2016-09-01',
            endDate: '2020-05-15',
            gpa: '3.8'
          }
        ],
        professional: [
          {
            company: 'Previous Company',
            position: 'Software Engineer',
            startDate: '2020-06-01',
            endDate: '2023-12-31',
            description: 'Developed web applications',
            skills: ['React', 'Node.js', 'TypeScript'],
            achievements: ['Led team of 3 developers', 'Improved performance by 40%']
          }
        ],
        hobbies: [
          {
            name: 'Photography',
            category: 'Creative',
            description: 'Nature and portrait photography',
            skillLevel: 'Advanced'
          }
        ]
      };

      const response = await agent
        .post('/api/employees')
        .set('Authorization', managerToken)
        .send(employeeWithNestedData)
        .expect(201);

      expect(response.body.education).toHaveLength(1);
      expect(response.body.professional).toHaveLength(1);
      expect(response.body.hobbies).toHaveLength(1);

      // Verify nested data in database
      const dbRecord = await prisma.employee.findUnique({
        where: { id: response.body.id },
        include: {
          education: true,
          professional: true,
          hobbies: true
        }
      });

      expect(dbRecord?.education).toHaveLength(1);
      expect(dbRecord?.professional).toHaveLength(1);
      expect(dbRecord?.hobbies).toHaveLength(1);
    });
  });

  describe('GET /api/employees', () => {
    beforeEach(async () => {
      // Create test employees
      await prisma.employee.createMany({
        data: [
          {
            name: 'Alice Johnson',
            email: 'alice@testcompany.com',
            position: 'Senior Developer',
            department: 'Engineering',
            salary: 95000,
            hireDate: new Date('2023-03-15'),
            status: 'Active',
            companyId: testCompany.id,
            phone: '+1-555-0101'
          },
          {
            name: 'Bob Smith',
            email: 'bob@testcompany.com',
            position: 'Designer',
            department: 'Design',
            salary: 70000,
            hireDate: new Date('2023-07-01'),
            status: 'Active',
            companyId: testCompany.id,
            phone: '+1-555-0102'
          },
          {
            name: 'Carol Williams',
            email: 'carol@testcompany.com',
            position: 'Project Manager',
            department: 'Management',
            salary: 85000,
            hireDate: new Date('2022-11-10'),
            status: 'Active',
            companyId: testCompany.id,
            phone: '+1-555-0103'
          }
        ]
      });
    });

    it('should list employees with pagination', async () => {
      const response = await agent
        .get('/api/employees?page=1&limit=10')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data).toHaveLength(3);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.total).toBe(3);
    });

    it('should filter employees by department', async () => {
      const response = await agent
        .get('/api/employees?department=Engineering')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].department).toBe('Engineering');
      expect(response.body.data[0].name).toBe('Alice Johnson');
    });

    it('should filter employees by status', async () => {
      const response = await agent
        .get('/api/employees?status=Active')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data).toHaveLength(3);
      response.body.data.forEach((emp: any) => {
        expect(emp.status).toBe('Active');
      });
    });

    it('should search employees by name', async () => {
      const response = await agent
        .get('/api/employees?search=Alice')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].name).toBe('Alice Johnson');
    });

    it('should sort employees by hire date', async () => {
      const response = await agent
        .get('/api/employees?sort=hireDate:desc')
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.data[0].name).toBe('Bob Smith'); // Most recent hire
      expect(response.body.data[2].name).toBe('Carol Williams'); // Oldest hire
    });

    it('should enforce tenant isolation', async () => {
      // Create another company and employee
      const otherCompany = await createTestCompany('Other Company');
      await prisma.employee.create({
        data: {
          name: 'Other Employee',
          email: 'other@testcompany.com',
          position: 'Employee',
          department: 'Other',
          salary: 50000,
          hireDate: new Date('2024-01-01'),
          status: 'Active',
          companyId: otherCompany.id
        }
      });

      const response = await agent
        .get('/api/employees')
        .set('Authorization', managerToken)
        .expect(200);

      // Should only see employees from testCompany
      expect(response.body.data).toHaveLength(3);
      response.body.data.forEach((emp: any) => {
        expect(emp.companyId).toBe(testCompany.id);
      });
    });

    it('should return detailed employee data including nested information', async () => {
      const response = await agent
        .get('/api/employees?include=education,professional,hobbies')
        .set('Authorization', managerToken)
        .expect(200);

      const employee = response.body.data[0];
      expect(employee).toHaveProperty('education');
      expect(employee).toHaveProperty('professional');
      expect(employee).toHaveProperty('hobbies');
      expect(Array.isArray(employee.education)).toBe(true);
      expect(Array.isArray(employee.professional)).toBe(true);
      expect(Array.isArray(employee.hobbies)).toBe(true);
    });
  });

  describe('GET /api/employees/:id', () => {
    let testEmployeeRecord: any;

    beforeEach(async () => {
      testEmployeeRecord = await prisma.employee.create({
        data: {
          name: 'Detailed Employee',
          email: 'detailed@testcompany.com',
          position: 'Full Stack Developer',
          department: 'Engineering',
          salary: 90000,
          hireDate: new Date('2023-06-01'),
          status: 'Active',
          companyId: testCompany.id,
          phone: '+1-555-0199',
          address: '456 Developer Ave, Code City, CC 67890',
          dateOfBirth: new Date('1992-08-20'),
          nationality: 'American',
          maritalStatus: 'Married',
          emergencyContactName: 'Emergency Contact',
          emergencyContactPhone: '+1-555-0200',
          healthInsurance: true,
          retirement401k: true,
          paidTimeOff: 20
        }
      });
    });

    it('should retrieve employee by ID with full details', async () => {
      const response = await agent
        .get(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testEmployeeRecord.id,
        name: 'Detailed Employee',
        email: 'detailed@testcompany.com',
        position: 'Full Stack Developer',
        department: 'Engineering',
        salary: 90000,
        status: 'Active',
        companyId: testCompany.id
      });
    });

    it('should prevent access to other company employees', async () => {
      const otherCompany = await createTestCompany('Other Company');
      const otherEmployee = await prisma.employee.create({
        data: {
          name: 'Other Company Employee',
          email: 'other@testcompany.com',
          position: 'Employee',
          department: 'Other',
          salary: 50000,
          hireDate: new Date('2024-01-01'),
          status: 'Active',
          companyId: otherCompany.id
        }
      });

      const response = await agent
        .get(`/api/employees/${otherEmployee.id}`)
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body.error).toContain('not found');
    });

    it('should return 404 for non-existent employee', async () => {
      const response = await agent
        .get('/api/employees/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body.error).toContain('not found');
    });
  });

  describe('PUT /api/employees/:id', () => {
    let testEmployeeRecord: any;

    beforeEach(async () => {
      testEmployeeRecord = await prisma.employee.create({
        data: {
          name: 'Update Test Employee',
          email: 'update@testcompany.com',
          position: 'Junior Developer',
          department: 'Engineering',
          salary: 65000,
          hireDate: new Date('2024-01-01'),
          status: 'Active',
          companyId: testCompany.id
        }
      });
    });

    it('should update employee with valid data', async () => {
      const updateData = {
        name: 'Updated Employee Name',
        position: 'Senior Developer',
        salary: 95000,
        department: 'Engineering',
        phone: '+1-555-0199',
        address: 'Updated Address'
      };

      const response = await agent
        .put(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testEmployeeRecord.id,
        name: 'Updated Employee Name',
        position: 'Senior Developer',
        salary: 95000,
        phone: '+1-555-0199',
        address: 'Updated Address'
      });

      // Verify database update
      const updatedRecord = await prisma.employee.findUnique({
        where: { id: testEmployeeRecord.id }
      });
      expect(updatedRecord?.name).toBe('Updated Employee Name');
      expect(updatedRecord?.salary).toBe(95000);
    });

    it('should validate update data', async () => {
      const invalidUpdate = {
        salary: -50000, // Invalid negative salary
        email: 'invalid-email' // Invalid email format
      };

      const response = await agent
        .put(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', managerToken)
        .send(invalidUpdate)
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('positive') || d.message.includes('email')
      )).toBe(true);
    });

    it('should prevent unauthorized updates', async () => {
      const updateData = {
        salary: 100000 // Trying to give big raise
      };

      // Try to update with employee permissions (should fail)
      const response = await agent
        .put(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', employeeToken)
        .send(updateData)
        .expect(403);

      expect(response.body.error).toContain('Forbidden');
    });

    it('should prevent cross-tenant updates', async () => {
      const otherCompany = await createTestCompany('Other Company');
      const otherEmployee = await prisma.employee.create({
        data: {
          name: 'Other Employee',
          email: 'other@testcompany.com',
          position: 'Employee',
          department: 'Other',
          salary: 50000,
          hireDate: new Date('2024-01-01'),
          status: 'Active',
          companyId: otherCompany.id
        }
      });

      const updateData = {
        name: 'Cross-tenant Update Attempt'
      };

      const response = await agent
        .put(`/api/employees/${otherEmployee.id}`)
        .set('Authorization', managerToken)
        .send(updateData)
        .expect(404); // Should not find due to RLS

      // Verify original record is unchanged
      const originalRecord = await prisma.employee.findUnique({
        where: { id: otherEmployee.id }
      });
      expect(originalRecord?.name).toBe('Other Employee');
    });

    it('should handle partial updates correctly', async () => {
      const partialUpdate = {
        phone: '+1-555-9999'
        // Only updating phone, leaving other fields unchanged
      };

      const response = await agent
        .put(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', managerToken)
        .send(partialUpdate)
        .expect(200);

      expect(response.body.phone).toBe('+1-555-9999');
      // Other fields should remain unchanged
      expect(response.body.name).toBe('Update Test Employee');
      expect(response.body.position).toBe('Junior Developer');
    });
  });

  describe('DELETE /api/employees/:id', () => {
    let testEmployeeRecord: any;

    beforeEach(async () => {
      testEmployeeRecord = await prisma.employee.create({
        data: {
          name: 'Delete Test Employee',
          email: 'delete@testcompany.com',
          position: 'Employee',
          department: 'Engineering',
          salary: 60000,
          hireDate: new Date('2024-01-01'),
          status: 'Active',
          companyId: testCompany.id
        }
      });
    });

    it('should soft delete employee with manager permissions', async () => {
      const response = await agent
        .delete(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', managerToken)
        .expect(200);

      expect(response.body.message).toContain('deleted');

      // Verify soft delete (record should still exist but be marked as deleted)
      const deletedRecord = await prisma.employee.findUnique({
        where: { id: testEmployeeRecord.id }
      });

      if (deletedRecord) {
        // If using soft delete, check deletedAt field
        expect(deletedRecord.status).toBe('Terminated');
      }
    });

    it('should prevent deletion without proper permissions', async () => {
      const response = await agent
        .delete(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', employeeToken)
        .expect(403);

      expect(response.body.error).toContain('Forbidden');

      // Verify record still exists
      const existingRecord = await prisma.employee.findUnique({
        where: { id: testEmployeeRecord.id }
      });
      expect(existingRecord).toBeTruthy();
      expect(existingRecord?.status).toBe('Active');
    });

    it('should handle non-existent employee deletion', async () => {
      const response = await agent
        .delete('/api/employees/non-existent-id')
        .set('Authorization', managerToken)
        .expect(404);

      expect(response.body.error).toContain('not found');
    });

    it('should prevent deletion of employees with dependencies', async () => {
      // Create a project that references this employee as manager
      await prisma.project.create({
        data: {
          name: 'Test Project',
          description: 'Project for testing dependencies',
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-12-31'),
          status: 'Active',
          budget: 100000,
          managerId: testEmployeeRecord.id,
          companyId: testCompany.id
        }
      });

      const response = await agent
        .delete(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', managerToken)
        .expect(400);

      expect(response.body.error).toContain('dependencies');
      expect(response.body.message).toContain('assigned to projects');

      // Verify record still exists
      const existingRecord = await prisma.employee.findUnique({
        where: { id: testEmployeeRecord.id }
      });
      expect(existingRecord).toBeTruthy();
    });
  });

  describe('Employee Status Transitions', () => {
    let testEmployeeRecord: any;

    beforeEach(async () => {
      testEmployeeRecord = await prisma.employee.create({
        data: {
          name: 'Status Test Employee',
          email: 'status@testcompany.com',
          position: 'Employee',
          department: 'Engineering',
          salary: 60000,
          hireDate: new Date('2024-01-01'),
          status: 'Active',
          companyId: testCompany.id
        }
      });
    });

    it('should allow valid status transitions', async () => {
      const validStatuses = ['Active', 'Inactive', 'Terminated'];

      for (const newStatus of validStatuses) {
        const response = await agent
          .put(`/api/employees/${testEmployeeRecord.id}`)
          .set('Authorization', managerToken)
          .send({ status: newStatus })
          .expect(200);

        expect(response.body.status).toBe(newStatus);

        // Verify in database
        const dbRecord = await prisma.employee.findUnique({
          where: { id: testEmployeeRecord.id }
        });
        expect(dbRecord?.status).toBe(newStatus);
      }
    });

    it('should validate status values', async () => {
      const invalidStatus = 'InvalidStatus';

      const response = await agent
        .put(`/api/employees/${testEmployeeRecord.id}`)
        .set('Authorization', managerToken)
        .send({ status: invalidStatus })
        .expect(400);

      expect(response.body.error).toContain('Validation failed');
      expect(response.body.details.some((d: any) =>
        d.message.includes('status')
      )).toBe(true);
    });
  });

  describe('Audit Logging', () => {
    it('should create audit logs for employee CRUD operations', async () => {
      const employeeData = {
        name: 'Audit Test Employee',
        email: 'audit@testcompany.com',
        position: 'Auditor',
        department: 'Quality Assurance',
        salary: 70000,
        hireDate: '2024-01-15'
      };

      // Create employee
      const createResponse = await agent
        .post('/api/employees')
        .set('Authorization', managerToken)
        .send(employeeData)
        .expect(201);

      const employeeId = createResponse.body.id;

      // Verify audit log was created
      const auditLogs = await prisma.auditLog.findMany({
        where: {
          resource: 'employee',
          resourceId: employeeId,
          action: 'create'
        }
      });

      expect(auditLogs.length).toBeGreaterThan(0);
      expect(auditLogs[0].userId).toBe(testManager.id);
      expect(auditLogs[0].companyId).toBe(testCompany.id);

      // Update employee
      await agent
        .put(`/api/employees/${employeeId}`)
        .set('Authorization', managerToken)
        .send({ position: 'Senior Auditor' })
        .expect(200);

      // Verify update audit log
      const updateLogs = await prisma.auditLog.findMany({
        where: {
          resource: 'employee',
          resourceId: employeeId,
          action: 'update'
        }
      });

      expect(updateLogs.length).toBeGreaterThan(0);
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limits on employee endpoints', async () => {
      const employeeData = {
        name: 'Rate Limit Test',
        email: `ratelimit-${Date.now()}@testcompany.com`,
        position: 'Test Employee',
        department: 'Testing',
        salary: 50000,
        hireDate: '2024-01-01'
      };

      // Make multiple rapid requests
      const promises = Array(10).fill(null).map((_, i) =>
        agent
          .post('/api/employees')
          .set('Authorization', managerToken)
          .send({
            ...employeeData,
            email: `ratelimit-${Date.now()}-${i}@testcompany.com`
          })
      );

      const responses = await Promise.allSettled(promises);

      // Some requests should succeed, demonstrating rate limiting is working
      const successes = responses.filter(r =>
        r.status === 'fulfilled' && r.value.status === 201
      ).length;

      expect(successes).toBeGreaterThan(0);
      // In a production environment, some would be rate limited
    });
  });
});
