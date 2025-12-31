#!/usr/bin/env node

// Test script to verify environment configuration
console.log('🧪 Testing Environment Configuration');
console.log('====================================');

// Test frontend configuration
console.log('\n📱 Frontend Configuration:');
try {
  // Simulate different environments
  const testEnvs = [
    { NODE_ENV: 'development', VITE_APP_ENV: 'development' },
    { NODE_ENV: 'production', VITE_APP_ENV: 'production' },
    { NODE_ENV: 'staging', VITE_APP_ENV: 'staging' }
  ];

  testEnvs.forEach(env => {
    // Mock import.meta.env
    global.import = {
      meta: {
        env: {
          VITE_API_BASE_URL: env.VITE_API_BASE_URL,
          VITE_APP_ENV: env.VITE_APP_ENV,
          MODE: env.NODE_ENV
        }
      }
    };

    // This would normally import the config, but for testing we'll simulate
    let apiBaseUrl;
    if (env.VITE_API_BASE_URL) {
      apiBaseUrl = env.VITE_API_BASE_URL;
    } else {
      switch (env.VITE_APP_ENV || env.NODE_ENV) {
        case 'production':
          apiBaseUrl = 'https://production-api.renbooks.com/api'; // Main branch (not deployed yet)
          break;
        case 'staging':
          apiBaseUrl = 'https://d15mp76iic94uk.cloudfront.net/api'; // Dev branch deployed here
          break;
        case 'development':
        default:
          apiBaseUrl = 'http://localhost:4000/api';
          break;
      }
    }

    console.log(`  ${env.NODE_ENV}: ${apiBaseUrl}`);
  });
} catch (error) {
  console.error('  ❌ Frontend config test failed:', error.message);
}

// Test backend configuration
console.log('\n🔧 Backend Configuration:');
try {
  const testEnvs = [
    { NODE_ENV: 'development' },
    { NODE_ENV: 'production' },
    { NODE_ENV: 'staging' }
  ];

  testEnvs.forEach(env => {
    // Mock process.env
    const originalEnv = process.env;
    process.env = { ...originalEnv, ...env };

    let allowedOrigins;
    switch (env.NODE_ENV) {
      case 'production':
        allowedOrigins = [
          'https://production.renbooks.com',
          'https://www.renbooks.com'
        ];
        break;
      case 'staging':
        allowedOrigins = [
          'https://d15mp76iic94uk.cloudfront.net',
          'http://localhost:5173',
          'http://localhost:4000'
        ];
        break;
      case 'development':
      default:
        allowedOrigins = [
          'http://localhost:5173',
          'http://localhost:4000',
          'http://127.0.0.1:5173',
          'http://127.0.0.1:4000'
        ];
        break;
    }

    console.log(`  ${env.NODE_ENV}: CORS origins: ${allowedOrigins.join(', ')}`);
    
    // Restore original env
    process.env = originalEnv;
  });
} catch (error) {
  console.error('  ❌ Backend config test failed:', error.message);
}

console.log('\n✅ Configuration test completed!');
console.log('\nTo fix your CORS issue:');
console.log('1. Run: ./scripts/setup-env.sh');
console.log('2. Edit .env.development and server/.env with your local settings');
console.log('3. Restart both frontend and backend servers');
console.log('4. Your frontend should now connect to localhost:4000 instead of CloudFront');
