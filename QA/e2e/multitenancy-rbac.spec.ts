import { test, expect, request } from '@playwright/test';

const BASE_URL_API = process.env.BASE_URL_API || 'http://localhost:4000';
const BASE_URL_FE = process.env.BASE_URL_FE || 'http://localhost:5173';

async function login(api, email: string, password: string) {
  const res = await api.post(`${BASE_URL_API}/api/auth/login`, {
    data: { email, password }
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body.token).toBeTruthy();
  return body;
}

test.describe('Multitenancy & RBAC', () => {
  test('JWT contains companyId and role', async ({ request }) => {
    const { token, user } = await login(request, 'admin1@example.com', 'password');
    expect(token).toBeTruthy();
    expect(user.companyId).toBeTruthy();
    expect(user.role).toBeTruthy();
  });

  test('Expenses list is tenant-scoped (no cross-company leakage)', async ({ request }) => {
    const { token: tokenA } = await login(request, 'admin1@example.com', 'password');
    const { token: tokenB } = await login(request, 'admin2@example.com', 'password');

    const resA = await request.get(`${BASE_URL_API}/api/expenses`, { headers: { Authorization: `Bearer ${tokenA}` } });
    const resB = await request.get(`${BASE_URL_API}/api/expenses`, { headers: { Authorization: `Bearer ${tokenB}` } });
    expect(resA.ok()).toBeTruthy();
    expect(resB.ok()).toBeTruthy();
    const listA = await resA.json();
    const listB = await resB.json();
    // Heuristic: if any same IDs appear, leakage exists
    const idsA = new Set((listA || []).map((e: any) => e.id));
    const overlap = (listB || []).some((e: any) => idsA.has(e.id));
    expect(overlap).toBeFalsy();
  });

  test('RBAC forbids Employee from approving expenses', async ({ request }) => {
    const { token: empToken } = await login(request, 'employee1@example.com', 'password');
    const res = await request.patch(`${BASE_URL_API}/api/expenses/some-id`, {
      headers: { Authorization: `Bearer ${empToken}` },
      data: { status: 'Approved' }
    });
    expect([401, 403]).toContain(res.status());
  });

  test('Projects list is tenant-scoped', async ({ request }) => {
    const { token: tokenA } = await login(request, 'admin1@example.com', 'password');
    const { token: tokenB } = await login(request, 'admin2@example.com', 'password');
    const resA = await request.get(`${BASE_URL_API}/api/projects`, { headers: { Authorization: `Bearer ${tokenA}` } });
    const resB = await request.get(`${BASE_URL_API}/api/projects`, { headers: { Authorization: `Bearer ${tokenB}` } });
    expect(resA.ok()).toBeTruthy();
    expect(resB.ok()).toBeTruthy();
    const listA = await resA.json();
    const listB = await resB.json();
    const idsA = new Set((listA || []).map((e: any) => e.id));
    const overlap = (listB || []).some((e: any) => idsA.has(e.id));
    expect(overlap).toBeFalsy();
  });

  test('Employees API is tenant-scoped', async ({ request }) => {
    const { token: tokenA } = await login(request, 'admin1@example.com', 'password');
    const { token: tokenB } = await login(request, 'admin2@example.com', 'password');
    const resA = await request.get(`${BASE_URL_API}/api/employees`, { headers: { Authorization: `Bearer ${tokenA}` } });
    const resB = await request.get(`${BASE_URL_API}/api/employees`, { headers: { Authorization: `Bearer ${tokenB}` } });
    expect(resA.ok()).toBeTruthy();
    expect(resB.ok()).toBeTruthy();
    const listA = await resA.json();
    const listB = await resB.json();
    const idsA = new Set((listA?.employees || []).map((e: any) => e.id));
    const overlap = (listB?.employees || []).some((e: any) => idsA.has(e.id));
    expect(overlap).toBeFalsy();
  });

  test('Billing clients and invoices are tenant-scoped', async ({ request }) => {
    const { token: tokenA } = await login(request, 'admin1@example.com', 'password');
    const { token: tokenB } = await login(request, 'admin2@example.com', 'password');
    const resA = await request.get(`${BASE_URL_API}/api/billing`, { headers: { Authorization: `Bearer ${tokenA}` } });
    const resB = await request.get(`${BASE_URL_API}/api/billing`, { headers: { Authorization: `Bearer ${tokenB}` } });
    expect(resA.ok()).toBeTruthy();
    expect(resB.ok()).toBeTruthy();
    const a = await resA.json();
    const b = await resB.json();
    const invA = new Set((a?.invoices || []).map((x: any) => x.id));
    const clA = new Set((a?.clients || []).map((x: any) => x.id));
    const anyOverlap = (b?.invoices || []).some((x: any) => invA.has(x.id)) || (b?.clients || []).some((x: any) => clA.has(x.id));
    expect(anyOverlap).toBeFalsy();
  });
});


