import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '../../server/node_modules/@prisma/client';
import { app } from '../../server/src/index.js';

const prisma = new PrismaClient();

describe('Auth cookie flow', () => {
  let email = `user-${Date.now()}@test.com`;
  let password = 'Test@12345';

  afterAll(async () => {
    try { await prisma.user.deleteMany({ where: { email } }); } catch {}
    await prisma.$disconnect();
  });

  it('registers, sets cookie, validates session, refreshes, and logs out', async () => {
    const agent = request.agent(app);

    // Register
    const register = await agent
      .post('/api/auth/register')
      .send({ email, name: 'Cookie User', password, role: 'Admin', companyName: 'Cookie Co' })
      .expect(200);

    // Cookie should be set
    const setCookie = register.headers['set-cookie'] as unknown;
    const cookieArr = Array.isArray(setCookie) ? setCookie : (setCookie ? [setCookie as string] : []);
    expect(cookieArr.some((c: string) => c.includes('rb_token'))).toBeTruthy();

    // Validate session (should work without Authorization header)
    const validate = await agent
      .get('/api/auth/validate-session')
      .expect(200);
    expect(validate.body.valid).toBe(true);

    // Refresh token - should set cookie again
    const refresh = await agent
      .post('/api/auth/refresh-token')
      .expect(200);
    const refreshCookie = refresh.headers['set-cookie'] as unknown;
    const refreshCookieArr = Array.isArray(refreshCookie) ? refreshCookie : (refreshCookie ? [refreshCookie as string] : []);
    expect(refreshCookieArr.some((c: string) => c.includes('rb_token'))).toBeTruthy();

    // Logout - should clear cookie
    await agent.post('/api/auth/logout').expect(200);

    // Validate session should now fail
    await agent.get('/api/auth/validate-session').expect(401);
  });
});


