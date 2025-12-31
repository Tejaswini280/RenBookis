import fetch from 'node-fetch';

const baseUrl = 'http://localhost:4000';

async function testSuperAdmin() {
  console.log('🧪 Testing SuperAdmin functionality...');

  try {
    // First, try to get a CSRF token and authenticate
    console.log('1. Testing health endpoint...');
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const health = await healthRes.json();
    console.log('✅ Health check passed:', health.status);

    // Try to authenticate as superadmin
    console.log('2. Testing authentication...');
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'rounie.samel@renbooks.ai',
        password: 'demo123' // From seed file
      })
    });

    if (loginRes.ok) {
      const loginData = await loginRes.json();
      console.log('✅ Login successful');

      // Extract token from cookies
      const setCookie = loginRes.headers.get('set-cookie');
      if (setCookie) {
        const authToken = setCookie.split(';')[0]; // Get the cookie value
        console.log('3. Testing SuperAdmin dashboard...');
        const dashboardRes = await fetch(`${baseUrl}/api/superadmin/dashboard`, {
          headers: {
            'Cookie': authToken,
            'Content-Type': 'application/json'
          }
        });

        if (dashboardRes.ok) {
          const dashboard = await dashboardRes.json();
          console.log('✅ Dashboard loaded successfully');
          console.log('   - Companies:', dashboard.overview?.totalCompanies || 'N/A');
          console.log('   - Users:', dashboard.overview?.totalUsers || 'N/A');
        } else {
          console.log('❌ Dashboard failed:', dashboardRes.status, await dashboardRes.text());
        }

        console.log('4. Testing SuperAdmin companies...');
        const companiesRes = await fetch(`${baseUrl}/api/superadmin/companies`, {
          headers: {
            'Cookie': authToken,
            'Content-Type': 'application/json'
          }
        });

        if (companiesRes.ok) {
          const companies = await companiesRes.json();
          console.log('✅ Companies loaded successfully');
          console.log('   - Total companies:', companies.companies?.length || 0);
        } else {
          console.log('❌ Companies failed:', companiesRes.status, await companiesRes.text());
        }
      } else {
        console.log('❌ No auth token received');
      }
    } else {
      console.log('❌ Login failed:', loginRes.status, await loginRes.text());
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testSuperAdmin();
