/*
  Minimal E2E smoke checks for API endpoints.
  Requires server running locally on port 4000 with seeded data.
*/

const baseUrl = process.env.BASE_URL || 'http://localhost:4000';

type Json = Record<string, any>;

function logStep(title: string) {
  console.log(`\n=== ${title} ===`);
}

async function request(method: string, path: string, body?: any, token?: string, extraHeaders?: Record<string, string>) {
  const headers: Record<string, string> = { ...(extraHeaders || {}) };
  if (!(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;
  // CSRF and cookie jar handling
  // simple in-memory cookie jar
  (globalThis as any).__cookie = (globalThis as any).__cookie || '';
  if ((globalThis as any).__cookie) headers['cookie'] = (globalThis as any).__cookie;
  if (method !== 'GET' && method !== 'HEAD' && (globalThis as any).__csrf) headers['X-CSRF-Token'] = (globalThis as any).__csrf;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body != null ? JSON.stringify(body) : undefined,
  });
  // capture CSRF token and cookies from response
  const csrfHeader = res.headers.get('x-csrf-token');
  if (csrfHeader) (globalThis as any).__csrf = csrfHeader;
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) {
    // simplistic parse: take first cookie pair
    const cookiePair = setCookie.split(';')[0];
    const existing = (globalThis as any).__cookie || '';
    const other = existing
      .split(';')
      .filter(Boolean)
      .filter((c: string) => c.trim().split('=')[0] !== cookiePair.split('=')[0])
      .join('; ');
    (globalThis as any).__cookie = other ? `${other}; ${cookiePair}` : cookiePair;
  }
  const contentType = res.headers.get('content-type') || '';
  let data: any = null;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else if (contentType.includes('application/pdf')) {
    data = await res.arrayBuffer();
  } else if (contentType.includes('text/')) {
    data = await res.text();
  } else {
    try { data = await res.text(); } catch { /* ignore */ }
  }
  return { res, data };
}

async function waitForHealth(timeoutMs = 15000) {
  const start = Date.now();
   
  while (true) {
    try {
      const { res } = await request('GET', '/api/health');
      if (res.ok) return;
    } catch {}
    if (Date.now() - start > timeoutMs) throw new Error('Health check timed out');
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function main() {
  logStep('Health');
  await waitForHealth();
  console.log('OK');

  logStep('Auth: login');
  const { data: login } = await request('POST', '/api/auth/login', {
    email: process.env.SMOKE_EMAIL || 'admin@renbooks.com',
    password: process.env.SMOKE_PASSWORD || 'demo123',
  });
  if (!login?.token) throw new Error('Login failed');
  const {token} = login;
  console.log('Token acquired');

  logStep('Expenses: list');
  const expensesList = await request('GET', '/api/expenses', undefined, token);
  console.log('Count:', Array.isArray(expensesList.data) ? expensesList.data.length : 'n/a');

  logStep('Expenses: create');
  const expCreate = await request('POST', '/api/expenses', {
    amount: 42.5,
    currency: 'USD',
    fxRate: 1,
    category: 'Software',
    description: 'Smoke test expense',
    status: 'Draft',
  }, token);
  if (!expCreate.res.ok) throw new Error('Create expense failed');
  const expenseId = (expCreate.data as Json)?.id as string;
  console.log('Created expense:', expenseId);

  logStep('Employees: list + pick employee');
  const employees = await request('GET', '/api/employees', undefined, token);
  const employeeId = employees?.data?.employees?.[0]?.id as string | undefined;
  if (!employeeId) throw new Error('No employee found');
  console.log('Using employee:', employeeId);

  logStep('Employees: leave create');
  const start = new Date(Date.now() + 3 * 24 * 3600 * 1000);
  const end = new Date(Date.now() + 4 * 24 * 3600 * 1000);
  const leaveCreate = await request('POST', '/api/employees/leave', {
    employeeId,
    type: 'Vacation',
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    reason: 'Smoke test',
  }, token);
  if (!leaveCreate.res.ok) throw new Error('Leave create failed');
  const leaveId = (leaveCreate.data as Json)?.id as string;
  console.log('Leave created:', leaveId);

  logStep('Employees: leave approve (PATCH)');
  const leavePatch = await request('PATCH', `/api/employees/leave/${leaveId}`, { status: 'Approved' }, token);
  if (!leavePatch.res.ok) throw new Error('Leave update failed');
  console.log('Leave updated status:', (leavePatch.data as Json)?.status);

  logStep('Files: upload (PDF)');
  const fd = new FormData();
  const pdfContent = '%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n';
  const blob = new Blob([pdfContent], { type: 'application/pdf' });
  fd.append('file', blob as any, 'smoke.pdf');
  const upload = await request('POST', '/api/files/upload', fd, token, {});
  if (!upload.res.ok) throw new Error('Upload failed');
  const fileUrl = (upload.data as Json)?.url as string;
  console.log('Uploaded URL:', fileUrl);

  logStep('Files: link');
  const link = await request('POST', '/api/files/link', {
    name: 'smoke.txt',
    url: fileUrl,
    contentType: 'text/plain',
  }, token);
  if (!link.res.ok) throw new Error('Link failed');
  console.log('Linked file id:', (link.data as Json)?.id || 'n/a');

  logStep('Files: list');
  const list = await request('GET', '/api/files/list', undefined, token);
  if (!list.res.ok) throw new Error('List failed');
  console.log('Files listed:', Array.isArray(list.data) ? list.data.length : 'n/a');

  logStep('Integrations: list/connect/disconnect');
  const integrations = await request('GET', '/api/integrations', undefined, token);
  const integId: string | undefined = integrations?.data?.[0]?.id;
  if (integId) {
    const connect = await request('POST', `/api/integrations/${integId}/connect`, {}, token);
    if (!connect.res.ok) throw new Error('Integration connect failed');
    const disconnect = await request('POST', `/api/integrations/${integId}/disconnect`, {}, token);
    if (!disconnect.res.ok) throw new Error('Integration disconnect failed');
    console.log('Integration connect/disconnect OK');
  } else {
    console.log('No integrations found');
  }

  logStep('Reports: expense-summary.pdf');
  const pdf = await request('GET', '/api/reports/expense-summary.pdf', undefined, token);
  if (!pdf.res.ok) throw new Error('PDF report failed');
  const ctype = pdf.res.headers.get('content-type') || '';
  console.log('Content-Type:', ctype);

  console.log('\nAll smoke checks passed.');
}

main().catch((e) => {
  console.error('Smoke checks failed:', e?.message || e);
  process.exit(1);
});


