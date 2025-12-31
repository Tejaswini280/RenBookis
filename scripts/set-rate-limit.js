#!/usr/bin/env node

/**
 * Script to temporarily modify rate limiting settings for development
 * Usage: node set-rate-limit.js [enable|disable] [auth_limit]
 * 
 * Examples:
 *   node set-rate-limit.js disable       # Disable rate limiting completely
 *   node set-rate-limit.js enable 100    # Enable rate limiting with auth limit of 100
 *   node set-rate-limit.js reset         # Reset to default settings
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Parse command line arguments
const action = process.argv[2] || 'status';
const authLimit = process.argv[3] || '';

// Create .env.local file if it doesn't exist
const envLocalPath = path.join(__dirname, '..', '.env.local');

// Read existing .env.local if it exists
let envContent = '';
try {
  if (fs.existsSync(envLocalPath)) {
    envContent = fs.readFileSync(envLocalPath, 'utf8');
  }
} catch (err) {
  console.error('Error reading .env.local file:', err);
}

// Parse existing env variables
const envVars = {};
envContent.split('\n').forEach(line => {
  if (line.trim() && !line.startsWith('#')) {
    const [key, value] = line.split('=');
    if (key && value) {
      envVars[key.trim()] = value.trim();
    }
  }
});

// Update env variables based on action
switch (action.toLowerCase()) {
  case 'disable':
    envVars['ENABLE_RATE_LIMIT'] = 'false';
    console.log('✅ Rate limiting disabled');
    break;
  
  case 'enable':
    envVars['ENABLE_RATE_LIMIT'] = 'true';
    if (authLimit && !isNaN(parseInt(authLimit))) {
      envVars['RATE_LIMIT_AUTH_MAX'] = authLimit;
      console.log(`✅ Rate limiting enabled with auth limit of ${authLimit}`);
    } else {
      console.log('✅ Rate limiting enabled with default auth limit');
    }
    break;
  
  case 'reset':
    delete envVars['ENABLE_RATE_LIMIT'];
    delete envVars['RATE_LIMIT_AUTH_MAX'];
    console.log('✅ Rate limiting settings reset to defaults');
    break;
  
  case 'status':
    const enabled = envVars['ENABLE_RATE_LIMIT'] !== 'false';
    const limit = envVars['RATE_LIMIT_AUTH_MAX'] || 'default';
    console.log(`Current rate limiting status: ${enabled ? 'Enabled' : 'Disabled'}`);
    console.log(`Auth rate limit: ${limit}`);
    process.exit(0);
    break;
  
  default:
    console.error('Invalid action. Use "enable", "disable", "reset", or "status"');
    process.exit(1);
}

// Write updated env vars back to .env.local
const newEnvContent = Object.entries(envVars)
  .map(([key, value]) => `${key}=${value}`)
  .join('\n');

fs.writeFileSync(envLocalPath, newEnvContent);
console.log(`Updated settings in ${envLocalPath}`);
console.log('Restart your server for changes to take effect');
