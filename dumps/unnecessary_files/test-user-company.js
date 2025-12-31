#!/usr/bin/env node

const STAGING_API_URL = 'https://d3f1negykc0y7p.cloudfront.net/api';

async function testUserCompany() {
  console.log('🔍 Testing user company ID...\n');

  try {
    // Login to get token
    console.log('1️⃣ Logging in...');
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

    if (loginResponse.ok) {
      const loginData = await loginResponse.json();
      console.log(`✅ Login successful: ${loginData.user.email}`);
      console.log(`📋 User company ID: ${loginData.user.companyId}`);
      console.log(`🔑 Token: ${loginData.token.substring(0, 50)}...`);
      
      // Decode JWT token to see the payload
      const tokenParts = loginData.token.split('.');
      if (tokenParts.length === 3) {
        const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
        console.log(`\n🔍 JWT Payload:`);
        console.log(`   - User ID: ${payload.sub}`);
        console.log(`   - Company ID: ${payload.companyId}`);
        console.log(`   - Role: ${payload.role}`);
        console.log(`   - Expires: ${new Date(payload.exp * 1000).toISOString()}`);
      }
      
      // Test expenses endpoint
      console.log('\n2️⃣ Testing expenses endpoint...');
      const expensesResponse = await fetch(`${STAGING_API_URL}/expenses`, {
        headers: {
          'Authorization': `Bearer ${loginData.token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Status: ${expensesResponse.status}`);
      if (expensesResponse.ok) {
        const expensesData = await expensesResponse.json();
        console.log(`   Found ${expensesData.length} expenses`);
      } else {
        const errorText = await expensesResponse.text();
        console.log(`   Error: ${errorText}`);
      }

      // Try to trigger seeding via basic seed endpoint
      console.log('\n3️⃣ Trying basic seeding endpoint...');
      const basicSeedResponse = await fetch(`${STAGING_API_URL}/dev/seed`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${loginData.token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log(`   Basic Seed Status: ${basicSeedResponse.status}`);
      if (basicSeedResponse.ok) {
        try {
          const seedData = await basicSeedResponse.json();
          console.log(`   ✅ Basic seeding successful: ${seedData.message}`);
        } catch (error) {
          console.log(`   Error parsing basic seed response: ${error.message}`);
        }
      } else {
        const errorText = await basicSeedResponse.text();
        console.log(`   ❌ Basic seeding failed: ${errorText.substring(0, 200)}...`);
      }
      
    } else {
      const errorData = await loginResponse.text();
      console.log(`❌ Login failed: ${errorData}`);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testUserCompany();
