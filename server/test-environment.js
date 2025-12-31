#!/usr/bin/env node

// Test environment configuration
console.log('🔧 Testing environment configuration...');
console.log('NODE_ENV:', process.env.NODE_ENV);

// Import the config
import { config } from './src/config/environment.js';

console.log('Environment config:', {
  environment: config.environment,
  isDevelopment: config.isDevelopment,
  isProduction: config.isProduction,
  port: config.port
});

// Test rate limiting logic
const isDevelopment = config.isDevelopment;
const isStaging = config.environment === 'staging';
const shouldSkipRateLimit = isDevelopment || isStaging;

console.log('Rate limiting check:', {
  isDevelopment,
  isStaging,
  shouldSkipRateLimit,
  willSkipRateLimit: shouldSkipRateLimit ? 'YES' : 'NO'
});

if (shouldSkipRateLimit) {
  console.log('✅ Rate limiting should be DISABLED for this environment');
} else {
  console.log('❌ Rate limiting will be ENABLED for this environment');
}
