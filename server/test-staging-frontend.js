#!/usr/bin/env node

// Test staging frontend and API connectivity
import fetch from 'node-fetch';

const STAGING_FRONTEND_URL = 'https://d3f1negykc0y7p.cloudfront.net';
const STAGING_API_URL = 'https://api-staging.renbooks.com'; // Adjust this URL as needed

async function testStagingFrontend() {
  console.log('🔍 Testing staging frontend connectivity...\n');

  try {
    // Test frontend accessibility
    console.log('1. Testing frontend accessibility...');
    const frontendResponse = await fetch(STAGING_FRONTEND_URL);
    console.log(`   Frontend Status: ${frontendResponse.status} ${frontendResponse.statusText}`);
    
    if (frontendResponse.ok) {
      console.log('   ✅ Frontend is accessible');
    } else {
      console.log('   ❌ Frontend is not accessible');
    }

    // Test API endpoints (if available)
    console.log('\n2. Testing API endpoints...');
    
    // Test health check endpoint
    try {
      const healthResponse = await fetch(`${STAGING_API_URL}/health`);
      console.log(`   Health Check: ${healthResponse.status} ${healthResponse.statusText}`);
    } catch (error) {
      console.log(`   Health Check: ❌ ${error.message}`);
    }

    // Test data endpoints
    const endpoints = [
      '/api/companies',
      '/api/expenses',
      '/api/projects',
      '/api/employees',
      '/api/time-entries'
    ];

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(`${STAGING_API_URL}${endpoint}`);
        const data = await response.json();
        console.log(`   ${endpoint}: ${response.status} (${data?.length || 0} records)`);
      } catch (error) {
        console.log(`   ${endpoint}: ❌ ${error.message}`);
      }
    }

    console.log('\n3. Recommendations:');
    console.log('   - If frontend is accessible but shows no data, the database needs seeding');
    console.log('   - If API endpoints are failing, check the backend deployment');
    console.log('   - If frontend is not accessible, check the CloudFront distribution');

  } catch (error) {
    console.error('❌ Error testing staging frontend:', error.message);
  }
}

testStagingFrontend();
