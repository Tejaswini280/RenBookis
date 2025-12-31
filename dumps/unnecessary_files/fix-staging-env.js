#!/usr/bin/env node

// Script to fix staging environment configuration
import fs from 'fs';

console.log('🔧 Fixing staging environment configuration...');

// Read the current task definition
const taskDefPath = './current-task-def.json';
const taskDef = JSON.parse(fs.readFileSync(taskDefPath, 'utf8'));

// Find the NODE_ENV environment variable and change it from 'production' to 'staging'
const containerDef = taskDef.containerDefinitions[0];
const envVars = containerDef.environment;

const nodeEnvVar = envVars.find(env => env.name === 'NODE_ENV');
if (nodeEnvVar) {
  console.log(`📝 Changing NODE_ENV from '${nodeEnvVar.value}' to 'staging'`);
  nodeEnvVar.value = 'staging';
} else {
  console.log('📝 Adding NODE_ENV=staging');
  envVars.push({
    name: 'NODE_ENV',
    value: 'staging'
  });
}

// Write the updated task definition
fs.writeFileSync(taskDefPath, JSON.stringify(taskDef, null, 2));

console.log('✅ Staging environment configuration updated!');
console.log('📋 Next steps:');
console.log('1. Deploy the updated task definition to ECS');
console.log('2. The rate limiting should now be disabled for staging');
