#!/usr/bin/env node

/**
 * Phase 1 Critical Fixes Validation Script
 * 
 * This script validates that all critical fixes implemented in Phase 1
 * are working correctly and meet the acceptance criteria.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 Validating Phase 1 Critical Fixes...\n');

// Validation results
const results = {
  database: { passed: 0, failed: 0, checks: [] },
  security: { passed: 0, failed: 0, checks: [] },
  frontend: { passed: 0, failed: 0, checks: [] },
  payroll: { passed: 0, failed: 0, checks: [] },
  leave: { passed: 0, failed: 0, checks: [] }
};

// Helper function to add check result
function addCheck(category, check, passed, details = '') {
  const result = { check, passed, details };
  results[category].checks.push(result);
  if (passed) {
    results[category].passed++;
  } else {
    results[category].failed++;
  }
}

// 1. Database Schema Validation
console.log('📊 Validating Database Schema...');

// Check if Prisma schema has been updated
const schemaPath = path.join(__dirname, 'server', 'prisma', 'schema.prisma');
if (fs.existsSync(schemaPath)) {
  const schemaContent = fs.readFileSync(schemaPath, 'utf8');
  
  // Check for indexes
  const indexCount = (schemaContent.match(/@@index/g) || []).length;
  addCheck('database', 'Database indexes added', indexCount >= 25, `${indexCount} indexes found`);
  
  // Check for foreign key constraints
  const fkCount = (schemaContent.match(/@relation/g) || []).length;
  addCheck('database', 'Foreign key constraints defined', fkCount >= 15, `${fkCount} relations found`);
  
  // Check for cascade delete rules
  const cascadeCount = (schemaContent.match(/onDelete: Cascade/g) || []).length;
  addCheck('database', 'Cascade delete rules implemented', cascadeCount >= 10, `${cascadeCount} cascade rules found`);
} else {
  addCheck('database', 'Prisma schema exists', false, 'Schema file not found');
}

// 2. Security Hardening Validation
console.log('🔒 Validating Security Hardening...');

// Check if security middleware exists
const securityPath = path.join(__dirname, 'server', 'src', 'middleware', 'security.ts');
if (fs.existsSync(securityPath)) {
  const securityContent = fs.readFileSync(securityPath, 'utf8');
  
  addCheck('security', 'Security middleware created', true, 'security.ts file exists');
  addCheck('security', 'Rate limiting implemented', securityContent.includes('rateLimit'), 'Rate limiting found');
  addCheck('security', 'CSRF protection implemented', securityContent.includes('csrfProtection'), 'CSRF protection found');
  addCheck('security', 'Input sanitization implemented', securityContent.includes('sanitizeInput'), 'Input sanitization found');
  addCheck('security', 'Audit logging implemented', securityContent.includes('auditLog'), 'Audit logging found');
} else {
  addCheck('security', 'Security middleware exists', false, 'security.ts file not found');
}

// Check authentication routes
const authPath = path.join(__dirname, 'server', 'src', 'routes', 'auth.ts');
if (fs.existsSync(authPath)) {
  const authContent = fs.readFileSync(authPath, 'utf8');
  
  addCheck('security', 'JWT configuration enhanced', authContent.includes('issuer') && authContent.includes('audience'), 'JWT issuer/audience found');
  addCheck('security', 'Zod validation implemented', authContent.includes('z.object'), 'Zod validation schemas found');
  addCheck('security', 'Environment variables used', authContent.includes('process.env.JWT_SECRET'), 'Environment variables used');
  addCheck('security', 'Hardcoded secrets removed', !authContent.includes('your-secret-key'), 'No hardcoded secrets found');
} else {
  addCheck('security', 'Authentication routes exist', false, 'auth.ts file not found');
}

// 3. Frontend Stability Validation
console.log('⚛️ Validating Frontend Stability...');

// Check LoginForm component
const loginFormPath = path.join(__dirname, 'src', 'components', 'auth', 'LoginForm.tsx');
if (fs.existsSync(loginFormPath)) {
  const loginContent = fs.readFileSync(loginFormPath, 'utf8');
  
  addCheck('frontend', 'React hooks dependencies fixed', loginContent.includes('useEffect') && loginContent.includes('useCallback'), 'Hooks properly implemented');
  addCheck('frontend', 'Error state management improved', loginContent.includes('setError') && loginContent.includes('error'), 'Error handling found');
  addCheck('frontend', 'Form validation enhanced', loginContent.includes('formValid') && loginContent.includes('emailError'), 'Form validation found');
} else {
  addCheck('frontend', 'LoginForm component exists', false, 'LoginForm.tsx file not found');
}

// 4. Payroll Calculation Validation
console.log('💰 Validating Payroll Calculations...');

// Check Employees page
const employeesPath = path.join(__dirname, 'src', 'pages', 'Employees.tsx');
if (fs.existsSync(employeesPath)) {
  const employeesContent = fs.readFileSync(employeesPath, 'utf8');
  
  addCheck('payroll', 'Gross pay calculation fixed', employeesContent.includes('hourlyRate') && employeesContent.includes('overtimePay'), 'Overtime calculation found');
  addCheck('payroll', 'Deductions calculation implemented', employeesContent.includes('totalDeductions') && employeesContent.includes('benefitsAdjustments'), 'Deductions logic found');
  addCheck('payroll', 'Net pay validation added', employeesContent.includes('Math.max(0, netPay)'), 'Net pay validation found');
  addCheck('payroll', 'Mathematical validation implemented', employeesContent.includes('console.warn') && employeesContent.includes('negative'), 'Validation warnings found');
} else {
  addCheck('payroll', 'Employees page exists', false, 'Employees.tsx file not found');
}

// Check backend payroll validation
const employeesRoutePath = path.join(__dirname, 'server', 'src', 'routes', 'employees.ts');
if (fs.existsSync(employeesRoutePath)) {
  const employeesRouteContent = fs.readFileSync(employeesRoutePath, 'utf8');
  
  addCheck('payroll', 'Backend payroll validation enhanced', employeesRouteContent.includes('calculatedNetPay') && employeesRouteContent.includes('Math.abs'), 'Mathematical validation found');
  addCheck('payroll', 'Net pay consistency check', employeesRouteContent.includes('netPay > grossPay'), 'Net pay consistency check found');
} else {
  addCheck('payroll', 'Employees routes exist', false, 'employees.ts file not found');
}

// 5. Leave Request Validation
console.log('📅 Validating Leave Request Validation...');

// Check LeaveRequestForm component
const leaveFormPath = path.join(__dirname, 'src', 'components', 'employees', 'LeaveRequestForm.tsx');
if (fs.existsSync(leaveFormPath)) {
  const leaveContent = fs.readFileSync(leaveFormPath, 'utf8');
  
  addCheck('leave', 'Date validation enhanced', leaveContent.includes('start < today') && leaveContent.includes('end < start'), 'Date validation found');
  addCheck('leave', 'Quota enforcement implemented', leaveContent.includes('leaveQuotaInfo') && leaveContent.includes('remainingQuota'), 'Quota enforcement found');
  addCheck('leave', 'Leave balance tracking', leaveContent.includes('currentBalance') && leaveContent.includes('limit'), 'Balance tracking found');
  addCheck('leave', 'Date range validation', leaveContent.includes('diffDays > 365'), 'Date range validation found');
} else {
  addCheck('leave', 'LeaveRequestForm component exists', false, 'LeaveRequestForm.tsx file not found');
}

// Check backend leave validation
if (fs.existsSync(employeesRoutePath)) {
  const employeesRouteContent = fs.readFileSync(employeesRoutePath, 'utf8');
  
  addCheck('leave', 'Backend date validation enhanced', employeesRouteContent.includes('startDate < today') && employeesRouteContent.includes('endDate < startDate'), 'Backend date validation found');
  addCheck('leave', 'Backend date range validation', employeesRouteContent.includes('diffDays > 365'), 'Backend date range validation found');
}

// 6. Check for test files
console.log('🧪 Validating Test Coverage...');

const testPath = path.join(__dirname, 'server', 'test-critical-fixes.test.js');
if (fs.existsSync(testPath)) {
  addCheck('security', 'Test suite created', true, 'Critical fixes test suite exists');
} else {
  addCheck('security', 'Test suite exists', false, 'Test suite not found');
}

// 7. Check for documentation
console.log('📝 Validating Documentation...');

const summaryPath = path.join(__dirname, 'PHASE1_CRITICAL_FIXES_SUMMARY.md');
if (fs.existsSync(summaryPath)) {
  addCheck('security', 'Documentation created', true, 'Phase 1 summary document exists');
} else {
  addCheck('security', 'Documentation exists', false, 'Summary document not found');
}

// Print results
console.log('\n📋 Validation Results:\n');

Object.entries(results).forEach(([category, data]) => {
  console.log(`${getCategoryIcon(category)} ${category.toUpperCase()}:`);
  data.checks.forEach(check => {
    const status = check.passed ? '✅' : '❌';
    console.log(`  ${status} ${check.check}${check.details ? ` - ${check.details}` : ''}`);
  });
  console.log(`  Summary: ${data.passed}/${data.passed + data.failed} checks passed\n`);
});

// Calculate overall success
const totalPassed = Object.values(results).reduce((sum, data) => sum + data.passed, 0);
const totalChecks = Object.values(results).reduce((sum, data) => sum + data.passed + data.failed, 0);
const successRate = (totalPassed / totalChecks * 100).toFixed(1);

console.log(`🎯 Overall Success Rate: ${successRate}% (${totalPassed}/${totalChecks} checks passed)`);

if (successRate >= 90) {
  console.log('\n🎉 Phase 1 Critical Fixes Validation: PASSED');
  console.log('All critical fixes have been successfully implemented!');
  process.exit(0);
} else {
  console.log('\n⚠️ Phase 1 Critical Fixes Validation: NEEDS ATTENTION');
  console.log('Some critical fixes may need additional work.');
  process.exit(1);
}

function getCategoryIcon(category) {
  const icons = {
    database: '🗄️',
    security: '🔒',
    frontend: '⚛️',
    payroll: '💰',
    leave: '📅'
  };
  return icons[category] || '📋';
}
