#!/usr/bin/env node

const STAGING_API_URL = 'https://d3f1negykc0y7p.cloudfront.net/api';

async function testStagingFixed() {
  console.log('🧪 Testing staging environment after rate limiting fix...\n');

  try {
    // Test 1: Health check
    console.log('1️⃣ Testing health endpoint...');
    const healthResponse = await fetch(`${STAGING_API_URL}/health`);
    console.log(`   Status: ${healthResponse.status}`);
    if (healthResponse.ok) {
      const healthData = await healthResponse.json();
      console.log(`   Response: ${JSON.stringify(healthData)}`);
    }
    console.log('');

    // Test 2: Login
    console.log('2️⃣ Testing login...');
    const loginResponse = await fetch(`${STAGING_API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@renbooks.com',
        password: 'demo123'
      })
    });

    console.log(`   Status: ${loginResponse.status}`);
    if (loginResponse.ok) {
      const loginData = await loginResponse.json();
      console.log(`   Login successful: ${loginData.user.email} (${loginData.user.role})`);
      console.log(`   Company ID: ${loginData.user.companyId}`);
      
      const token = loginData.token;
      
      // Test 3: Get expenses with token
      console.log('\n3️⃣ Testing expenses endpoint with authentication...');
      const expensesResponse = await fetch(`${STAGING_API_URL}/expenses`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Status: ${expensesResponse.status}`);
      if (expensesResponse.ok) {
        const expensesData = await expensesResponse.json();
        console.log(`   Found ${expensesData.length} expenses`);
        if (expensesData.length > 0) {
          console.log(`   Sample expense: ${expensesData[0].description} - $${expensesData[0].amount}`);
        }
      } else {
        const errorData = await expensesResponse.text();
        console.log(`   Error: ${errorData}`);
      }

      // Test 4: Get categories
      console.log('\n4️⃣ Testing categories endpoint...');
      const categoriesResponse = await fetch(`${STAGING_API_URL}/expenses/categories`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Status: ${categoriesResponse.status}`);
      if (categoriesResponse.ok) {
        const categoriesData = await categoriesResponse.json();
        console.log(`   Found ${categoriesData.length} categories`);
        if (categoriesData.length > 0) {
          console.log(`   Categories: ${categoriesData.map(c => c.name).join(', ')}`);
        }
      }

      // Test 5: Check more data to verify seeding
      console.log('\n5️⃣ Checking additional data to verify seeding...');
      
      // Check projects
      const projectsResponse = await fetch(`${STAGING_API_URL}/projects`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Projects Status: ${projectsResponse.status}`);
      if (projectsResponse.ok) {
        const projectsData = await projectsResponse.json();
        console.log(`   Found ${projectsData.length} projects`);
        if (projectsData.length > 0) {
          console.log(`   Sample project: ${projectsData[0].name} (${projectsData[0].status})`);
        }
      }

      // Check clients
      const clientsResponse = await fetch(`${STAGING_API_URL}/clients`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Clients Status: ${clientsResponse.status}`);
      if (clientsResponse.ok) {
        try {
          const clientsData = await clientsResponse.json();
          console.log(`   Found ${clientsData.length} clients`);
          if (clientsData.length > 0) {
            console.log(`   Sample client: ${clientsData[0].name} (${clientsData[0].email})`);
          }
        } catch (error) {
          console.log(`   Error parsing clients response: ${error.message}`);
        }
      } else {
        console.log(`   Clients endpoint error: ${clientsResponse.status}`);
      }

      // Check invoices
      const invoicesResponse = await fetch(`${STAGING_API_URL}/invoices`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Invoices Status: ${invoicesResponse.status}`);
      if (invoicesResponse.ok) {
        try {
          const invoicesData = await invoicesResponse.json();
          console.log(`   Found ${invoicesData.length} invoices`);
        } catch (error) {
          console.log(`   Error parsing invoices response: ${error.message}`);
        }
      } else {
        console.log(`   Invoices endpoint error: ${invoicesResponse.status}`);
      }

      // Test 6: Trigger staging database seeding
      console.log('\n6️⃣ Triggering staging database seeding...');
      
      // Try comprehensive seeding first
      const comprehensiveSeedResponse = await fetch(`${STAGING_API_URL}/dev/comprehensive-seed`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Comprehensive Seeding Status: ${comprehensiveSeedResponse.status}`);
      if (comprehensiveSeedResponse.ok) {
        try {
          const seedData = await comprehensiveSeedResponse.json();
          console.log(`   ✅ Comprehensive seeding successful: ${seedData.message}`);
          if (seedData.summary) {
            console.log(`   📊 Summary: ${JSON.stringify(seedData.summary)}`);
          }
        } catch (error) {
          console.log(`   Error parsing comprehensive seeding response: ${error.message}`);
          const responseText = await comprehensiveSeedResponse.text();
          console.log(`   Response: ${responseText.substring(0, 200)}...`);
        }
      } else {
        const errorText = await comprehensiveSeedResponse.text();
        console.log(`   ❌ Comprehensive seeding failed: ${errorText.substring(0, 200)}...`);
      }

      // Try staging-specific seeding as fallback
      console.log('\n7️⃣ Trying staging-specific seeding...');
      const stagingSeedResponse = await fetch(`${STAGING_API_URL}/dev/seed-staging`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Staging Seeding Status: ${stagingSeedResponse.status}`);
      if (stagingSeedResponse.ok) {
        try {
          const seedData = await stagingSeedResponse.json();
          console.log(`   ✅ Staging seeding successful: ${seedData.message}`);
          if (seedData.summary) {
            console.log(`   📊 Summary: ${JSON.stringify(seedData.summary)}`);
          }
        } catch (error) {
          console.log(`   Error parsing staging seeding response: ${error.message}`);
          const responseText = await stagingSeedResponse.text();
          console.log(`   Response: ${responseText.substring(0, 200)}...`);
        }
      } else {
        const errorText = await stagingSeedResponse.text();
        console.log(`   ❌ Staging seeding failed: ${errorText.substring(0, 200)}...`);
      }

      // Test 8: Verify seeding by checking data again
      console.log('\n8️⃣ Verifying seeding results...');
      
      // Check expenses after seeding
      const expensesAfterResponse = await fetch(`${STAGING_API_URL}/expenses`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      if (expensesAfterResponse.ok) {
        const expensesAfterData = await expensesAfterResponse.json();
        console.log(`   Expenses after seeding: ${expensesAfterData.length}`);
      }

      // Check projects after seeding
      const projectsAfterResponse = await fetch(`${STAGING_API_URL}/projects`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      if (projectsAfterResponse.ok) {
        const projectsAfterData = await projectsAfterResponse.json();
        console.log(`   Projects after seeding: ${projectsAfterData.length}`);
      }

      // Test 9: Multiple rapid requests to test rate limiting
      console.log('\n9️⃣ Testing rate limiting with multiple rapid requests...');
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          fetch(`${STAGING_API_URL}/health`, {
            headers: {
              'Authorization': `Bearer ${token}`,
            }
          }).then(res => ({ status: res.status, index: i }))
        );
      }
      
      const results = await Promise.all(promises);
      const successCount = results.filter(r => r.status === 200).length;
      const rateLimitedCount = results.filter(r => r.status === 429).length;
      
      console.log(`   Successful requests: ${successCount}/10`);
      console.log(`   Rate limited requests: ${rateLimitedCount}/10`);
      
      if (rateLimitedCount === 0) {
        console.log('   ✅ Rate limiting appears to be disabled for staging!');
      } else {
        console.log('   ⚠️  Some requests were rate limited');
      }

    } else {
      const errorData = await loginResponse.text();
      console.log(`   Login failed: ${errorData}`);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testStagingFixed();
