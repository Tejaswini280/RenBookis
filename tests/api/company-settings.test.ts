import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.js';

const prisma = new PrismaClient();

describe('Company settings - autoApproveThreshold', () => {
  let agent: any;
  let email = `settings-${Date.now()}@test.com`;

  beforeAll(async () => {
    agent = request.agent(app);
    await agent
      .post('/api/auth/register')
      .send({ email, name: 'Settings User', password: 'StrongPass!234', role: 'Admin', companyName: 'Settings Co' })
      .expect(200);
  });

  afterAll(async () => {
    try { await prisma.user.deleteMany({ where: { email } }); } catch {}
    await prisma.$disconnect();
  });

  it('reads and updates autoApproveThreshold', async () => {
    const me = await agent.get('/api/companies/me').expect(200);
    expect(me.body).toBeTruthy();

    // Update threshold
    const updated = await agent
      .patch('/api/companies/me')
      .send({ autoApproveThreshold: 99.99 })
      .expect(200);

    expect(Number(updated.body.autoApproveThreshold)).toBeCloseTo(99.99, 2);

    // Persisted in DB
    const company = await prisma.company.findUnique({ where: { id: updated.body.id } });
    // @ts-ignore Decimal to string/number conversion
    const threshold = company?.autoApproveThreshold ? Number(company.autoApproveThreshold as any) : 0;
    expect(threshold).toBeCloseTo(99.99, 2);
  });
});


