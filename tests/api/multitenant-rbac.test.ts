import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../server/src/index.js';
import { PrismaClient } from '../../server/node_modules/@prisma/client';

const prisma = new PrismaClient();

describe('Multi-tenant isolation and RBAC', () => {
  let agentA: request.SuperAgentTest;
  let agentB: request.SuperAgentTest;
  let agentC: request.SuperAgentTest;
  let companyAId = '';
  let companyBId = '';
  let expenseAId = '';
  let expenseBId = '';

  const emailA = `adminA+${Date.now()}@test.com`;
  const emailB = `adminB+${Date.now()}@test.com`;
  const emailC = `employeeC+${Date.now()}@test.com`;

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    agentC = request.agent(app);

    // Register Admin in Company A
    await agentA
      .post('/api/auth/register')
      .send({ email: emailA, name: 'Admin A', password: 'StrongPass!234', role: 'Admin', companyName: 'Company A' })
      .expect(200);

    // Register Admin in Company B
    await agentB
      .post('/api/auth/register')
      .send({ email: emailB, name: 'Admin B', password: 'StrongPass!234', role: 'Admin', companyName: 'Company B' })
      .expect(200);

    // Register Employee in Company A
    await agentC
      .post('/api/auth/register')
      .send({ email: emailC, name: 'Employee C', password: 'StrongPass!234', role: 'Employee', companyName: 'Company A' })
      .expect(200);

    // Capture companies
    const meA = await agentA.get('/api/companies/me').expect(200);
    const meB = await agentB.get('/api/companies/me').expect(200);
    companyAId = meA.body.id;
    companyBId = meB.body.id;
    expect(companyAId).toBeTruthy();
    expect(companyBId).toBeTruthy();
    expect(companyAId).not.toEqual(companyBId);
  });

  afterAll(async () => {
    // Cleanup users created (best-effort)
    try { await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB, emailC] } } }); } catch {}
    await prisma.$disconnect();
  });

  it('allows each tenant to create and read their own expenses only', async () => {
    // Create expense in Company A
    const createdA = await agentA
      .post('/api/expenses')
      .send({ amount: 25.5, currency: 'USD', fxRate: 1, category: 'Travel', description: 'Taxi', date: new Date().toISOString().slice(0,10) })
      .expect(200);
    expenseAId = createdA.body.id;
    expect(expenseAId).toBeTruthy();

    // Create expense in Company B
    const createdB = await agentB
      .post('/api/expenses')
      .send({ amount: 10, currency: 'USD', fxRate: 1, category: 'Meals', description: 'Coffee', date: new Date().toISOString().slice(0,10) })
      .expect(200);
    expenseBId = createdB.body.id;
    expect(expenseBId).toBeTruthy();

    // Company B cannot view Company A expense
    await agentB.get(`/api/expenses/${expenseAId}`).expect(403);
    // Company A cannot view Company B expense
    await agentA.get(`/api/expenses/${expenseBId}`).expect(403);
  });

  it('enforces RBAC: Employee cannot create categories', async () => {
    // Employee (agentC) tries to create expense category -> forbidden by role
    await agentC
      .post('/api/expenses/categories')
      .send({ name: 'SecretCat', type: 'Other' })
      .expect(403);
  });

  it('enforces bank endpoints isolation by company', async () => {
    // Import some CSV into A
    const csv = 'date,description,amount\n2024-01-01,Test,12.34';
    await agentA
      .post('/api/bank/import')
      .attach('file', Buffer.from(csv), { filename: 'import.csv', contentType: 'text/csv' })
      .expect(200);

    // A sees transactions
    const listA = await agentA.get('/api/bank/transactions').expect(200);
    expect(Array.isArray(listA.body)).toBeTruthy();

    // B should not see A's transactions
    const listB = await agentB.get('/api/bank/transactions').expect(200);
    // Different tenants should not share same first transaction id
    if (Array.isArray(listB.body) && listB.body.length && Array.isArray(listA.body) && listA.body.length) {
      expect(listB.body[0].id).not.toEqual(listA.body[0].id);
    }
  });
});


