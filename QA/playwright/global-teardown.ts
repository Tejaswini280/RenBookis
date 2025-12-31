import { FullConfig } from '@playwright/test';

async function globalTeardown(config: FullConfig) {
  console.log('🧹 Cleaning up E2E test environment...');

  // Clean up test data
  try {
    const response = await fetch('http://localhost:4000/api/test/cleanup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (response.ok) {
      console.log('✅ Test data cleaned up');
    } else {
      console.warn('⚠️ Test data cleanup failed');
    }
  } catch (error) {
    console.warn('⚠️ Test data cleanup failed');
  }

  console.log('✨ E2E test cleanup complete!');
}

export default globalTeardown;
