import { chromium, FullConfig } from '@playwright/test';

async function globalSetup(config: FullConfig) {
  console.log('🚀 Setting up E2E test environment...');

  // Check if backend is running
  try {
    const response = await fetch('http://localhost:4000/api/health');
    if (!response.ok) {
      throw new Error('Backend health check failed');
    }
    console.log('✅ Backend is running');
  } catch (error) {
    console.error('❌ Backend is not running. Please start the backend server first.');
    process.exit(1);
  }

  // Check if frontend is running
  try {
    const response = await fetch('http://localhost:5173');
    if (!response.ok) {
      throw new Error('Frontend health check failed');
    }
    console.log('✅ Frontend is running');
  } catch (error) {
    console.error('❌ Frontend is not running. Please start the frontend server first.');
    process.exit(1);
  }

  // Seed test data if needed
  console.log('🌱 Seeding test data...');
  try {
    const response = await fetch('http://localhost:4000/api/test/seed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        environment: 'test',
        cleanExisting: true
      })
    });

    if (response.ok) {
      console.log('✅ Test data seeded successfully');
    } else {
      console.warn('⚠️ Test data seeding failed, continuing with existing data');
    }
  } catch (error) {
    console.warn('⚠️ Test data seeding failed, continuing with existing data');
  }

  console.log('🎯 E2E test environment setup complete!');
}

export default globalSetup;
