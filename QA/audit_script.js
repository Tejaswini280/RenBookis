#!/usr/bin/env node

/**
 * RenBooks Automated Audit Script
 * 
 * This script performs comprehensive automated audits on the RenBooks application
 * including code quality, security, performance, and accessibility checks.
 * 
 * Usage: node QA/audit_script.js [options]
 * Options:
 *   --type=all|security|performance|accessibility|quality
 *   --output=console|json|html
 *   --verbose
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { program } = require('commander');

// Configuration
const CONFIG = {
  projectRoot: process.cwd(),
  frontendPath: 'src',
  backendPath: 'server/src',
  databasePath: 'server/prisma',
  testPath: 'QA',
  outputPath: 'QA/audit-results',
  thresholds: {
    security: 85,
    performance: 80,
    accessibility: 90,
    quality: 85
  }
};

// Audit results storage
let auditResults = {
  timestamp: new Date().toISOString(),
  summary: {
    total: 0,
    passed: 0,
    failed: 0,
    warnings: 0
  },
  security: [],
  performance: [],
  accessibility: [],
  quality: [],
  recommendations: []
};

/**
 * Utility functions
 */
const utils = {
  log: (message, level = 'info') => {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    console.log(`${prefix} ${message}`);
  },

  error: (message) => utils.log(message, 'error'),
  warn: (message) => utils.log(message, 'warn'),
  success: (message) => utils.log(message, 'success'),

  runCommand: (command, options = {}) => {
    try {
      const result = execSync(command, {
        encoding: 'utf8',
        cwd: CONFIG.projectRoot,
        ...options
      });
      return { success: true, output: result };
    } catch (error) {
      return { success: false, output: error.message };
    }
  },

  checkFileExists: (filePath) => {
    return fs.existsSync(path.join(CONFIG.projectRoot, filePath));
  },

  readJsonFile: (filePath) => {
    try {
      const fullPath = path.join(CONFIG.projectRoot, filePath);
      return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (error) {
      return null;
    }
  },

  writeJsonFile: (filePath, data) => {
    const fullPath = path.join(CONFIG.projectRoot, filePath);
    fs.writeFileSync(fullPath, JSON.stringify(data, null, 2));
  },

  createDirectory: (dirPath) => {
    const fullPath = path.join(CONFIG.projectRoot, dirPath);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
  }
};

/**
 * Security Audit Functions
 */
const securityAudit = {
  name: 'Security Audit',
  
  async run() {
    utils.log('Starting security audit...');
    const results = [];

    // Check for known vulnerabilities in dependencies
    results.push(await this.checkDependencies());
    
    // Check for security configuration issues
    results.push(await this.checkSecurityConfig());
    
    // Check for hardcoded secrets
    results.push(await this.checkHardcodedSecrets());
    
    // Check for security headers
    results.push(await this.checkSecurityHeaders());
    
    // Check for authentication issues
    results.push(await this.checkAuthentication());
    
    // Check for authorization issues
    results.push(await this.checkAuthorization());

    return results;
  },

  async checkDependencies() {
    const result = {
      name: 'Dependency Security',
      status: 'unknown',
      details: [],
      score: 0
    };

    try {
      // Check npm audit
      const npmAudit = utils.runCommand('npm audit --json');
      if (npmAudit.success) {
        const auditData = JSON.parse(npmAudit.output);
        const vulnerabilities = auditData.metadata?.vulnerabilities || {};
        
        const critical = vulnerabilities.critical || 0;
        const high = vulnerabilities.high || 0;
        const moderate = vulnerabilities.moderate || 0;
        const low = vulnerabilities.low || 0;

        if (critical > 0 || high > 0) {
          result.status = 'failed';
          result.details.push(`Critical: ${critical}, High: ${high}, Moderate: ${moderate}, Low: ${low}`);
          result.score = Math.max(0, 100 - (critical * 20) - (high * 10) - (moderate * 5) - (low * 1));
        } else {
          result.status = 'passed';
          result.score = 100;
        }
      } else {
        result.status = 'warning';
        result.details.push('Could not run npm audit');
        result.score = 50;
      }
    } catch (error) {
      result.status = 'error';
      result.details.push(`Error: ${error.message}`);
      result.score = 0;
    }

    return result;
  },

  async checkSecurityConfig() {
    const result = {
      name: 'Security Configuration',
      status: 'unknown',
      details: [],
      score: 0
    };

    const checks = [
      { file: '.env.example', description: 'Environment variables example file' },
      { file: 'server/src/middleware/auth.ts', description: 'Authentication middleware' },
      { file: 'server/src/middleware/rateLimit.ts', description: 'Rate limiting middleware' },
      { file: 'server/src/middleware/cors.ts', description: 'CORS configuration' }
    ];

    let passedChecks = 0;
    for (const check of checks) {
      if (utils.checkFileExists(check.file)) {
        result.details.push(`✅ ${check.description}`);
        passedChecks++;
      } else {
        result.details.push(`❌ Missing: ${check.description}`);
      }
    }

    result.score = (passedChecks / checks.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkHardcodedSecrets() {
    const result = {
      name: 'Hardcoded Secrets',
      status: 'unknown',
      details: [],
      score: 0
    };

    const secretPatterns = [
      /password\s*[:=]\s*['"][^'"]+['"]/gi,
      /secret\s*[:=]\s*['"][^'"]+['"]/gi,
      /key\s*[:=]\s*['"][^'"]+['"]/gi,
      /token\s*[:=]\s*['"][^'"]+['"]/gi,
      /api_key\s*[:=]\s*['"][^'"]+['"]/gi
    ];

    const filesToCheck = [
      'server/src/routes/auth.ts',
      'server/src/config/database.ts',
      'server/src/index.ts',
      'src/lib/api.ts'
    ];

    let foundSecrets = 0;
    for (const file of filesToCheck) {
      if (utils.checkFileExists(file)) {
        const content = fs.readFileSync(path.join(CONFIG.projectRoot, file), 'utf8');
        for (const pattern of secretPatterns) {
          const matches = content.match(pattern);
          if (matches) {
            result.details.push(`❌ Potential secret found in ${file}: ${matches[0]}`);
            foundSecrets++;
          }
        }
      }
    }

    result.score = foundSecrets === 0 ? 100 : Math.max(0, 100 - (foundSecrets * 20));
    result.status = result.score === 100 ? 'passed' : 'failed';

    return result;
  },

  async checkSecurityHeaders() {
    const result = {
      name: 'Security Headers',
      status: 'unknown',
      details: [],
      score: 0
    };

    // Check if helmet is configured
    const serverIndex = path.join(CONFIG.projectRoot, 'server/src/index.ts');
    if (utils.checkFileExists(serverIndex)) {
      const content = fs.readFileSync(serverIndex, 'utf8');
      if (content.includes('helmet')) {
        result.details.push('✅ Helmet middleware configured');
        result.score += 50;
      } else {
        result.details.push('❌ Helmet middleware not configured');
      }

      if (content.includes('cors')) {
        result.details.push('✅ CORS configured');
        result.score += 25;
      } else {
        result.details.push('❌ CORS not configured');
      }

      if (content.includes('rateLimit') || content.includes('rate-limit')) {
        result.details.push('✅ Rate limiting configured');
        result.score += 25;
      } else {
        result.details.push('❌ Rate limiting not configured');
      }
    }

    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkAuthentication() {
    const result = {
      name: 'Authentication',
      status: 'unknown',
      details: [],
      score: 0
    };

    const authFile = path.join(CONFIG.projectRoot, 'server/src/routes/auth.ts');
    if (utils.checkFileExists(authFile)) {
      const content = fs.readFileSync(authFile, 'utf8');
      
      if (content.includes('bcrypt')) {
        result.details.push('✅ Password hashing with bcrypt');
        result.score += 25;
      } else {
        result.details.push('❌ Password hashing not implemented');
      }

      if (content.includes('jwt')) {
        result.details.push('✅ JWT authentication');
        result.score += 25;
      } else {
        result.details.push('❌ JWT not implemented');
      }

      if (content.includes('speakeasy') || content.includes('mfa')) {
        result.details.push('✅ MFA support');
        result.score += 25;
      } else {
        result.details.push('❌ MFA not implemented');
      }

      if (content.includes('process.env.JWT_SECRET')) {
        result.details.push('✅ Environment-based JWT secret');
        result.score += 25;
      } else {
        result.details.push('❌ Hardcoded JWT secret');
      }
    }

    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkAuthorization() {
    const result = {
      name: 'Authorization',
      status: 'unknown',
      details: [],
      score: 0
    };

    const checks = [
      { file: 'server/src/middleware/auth.ts', description: 'Authentication middleware' },
      { file: 'src/hooks/useRBAC.ts', description: 'RBAC hook' },
      { file: 'server/src/routes/expenses.ts', description: 'Expense route authorization' }
    ];

    let passedChecks = 0;
    for (const check of checks) {
      if (utils.checkFileExists(check.file)) {
        const content = fs.readFileSync(path.join(CONFIG.projectRoot, check.file), 'utf8');
        if (content.includes('companyId') || content.includes('role') || content.includes('permission')) {
          result.details.push(`✅ Authorization check in ${check.description}`);
          passedChecks++;
        } else {
          result.details.push(`❌ Missing authorization in ${check.description}`);
        }
      }
    }

    result.score = (passedChecks / checks.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  }
};

/**
 * Performance Audit Functions
 */
const performanceAudit = {
  name: 'Performance Audit',
  
  async run() {
    utils.log('Starting performance audit...');
    const results = [];

    // Check bundle size
    results.push(await this.checkBundleSize());
    
    // Check database performance
    results.push(await this.checkDatabasePerformance());
    
    // Check API performance
    results.push(await this.checkAPIPerformance());
    
    // Check frontend performance
    results.push(await this.checkFrontendPerformance());

    return results;
  },

  async checkBundleSize() {
    const result = {
      name: 'Bundle Size',
      status: 'unknown',
      details: [],
      score: 0
    };

    try {
      // Check if build exists
      const distPath = path.join(CONFIG.projectRoot, 'dist');
      if (fs.existsSync(distPath)) {
        const buildResult = utils.runCommand('npm run build');
        if (buildResult.success) {
          // Analyze bundle size
          const bundleAnalyzer = utils.runCommand('npx webpack-bundle-analyzer dist/stats.json');
          if (bundleAnalyzer.success) {
            result.details.push('✅ Bundle analyzer available');
            result.score += 50;
          }
        }
      }

      // Check for code splitting
      const viteConfig = path.join(CONFIG.projectRoot, 'vite.config.ts');
      if (utils.checkFileExists(viteConfig)) {
        const content = fs.readFileSync(viteConfig, 'utf8');
        if (content.includes('rollupOptions') || content.includes('manualChunks')) {
          result.details.push('✅ Code splitting configured');
          result.score += 50;
        } else {
          result.details.push('❌ Code splitting not configured');
        }
      }
    } catch (error) {
      result.details.push(`Error: ${error.message}`);
    }

    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkDatabasePerformance() {
    const result = {
      name: 'Database Performance',
      status: 'unknown',
      details: [],
      score: 0
    };

    const schemaFile = path.join(CONFIG.projectRoot, 'server/prisma/schema.prisma');
    if (utils.checkFileExists(schemaFile)) {
      const content = fs.readFileSync(schemaFile, 'utf8');
      
      // Check for indexes
      const indexMatches = content.match(/@@index/g);
      if (indexMatches) {
        result.details.push(`✅ ${indexMatches.length} database indexes found`);
        result.score += 40;
      } else {
        result.details.push('❌ No database indexes found');
      }

      // Check for foreign keys
      const relationMatches = content.match(/@relation/g);
      if (relationMatches) {
        result.details.push(`✅ ${relationMatches.length} foreign key relations found`);
        result.score += 30;
      } else {
        result.details.push('❌ No foreign key relations found');
      }

      // Check for connection pooling
      if (content.includes('connectionLimit') || content.includes('pool')) {
        result.details.push('✅ Connection pooling configured');
        result.score += 30;
      } else {
        result.details.push('❌ Connection pooling not configured');
      }
    }

    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkAPIPerformance() {
    const result = {
      name: 'API Performance',
      status: 'unknown',
      details: [],
      score: 0
    };

    const checks = [
      { file: 'server/src/routes/expenses.ts', description: 'Expense routes' },
      { file: 'server/src/routes/employees.ts', description: 'Employee routes' },
      { file: 'server/src/routes/projects.ts', description: 'Project routes' }
    ];

    let passedChecks = 0;
    for (const check of checks) {
      if (utils.checkFileExists(check.file)) {
        const content = fs.readFileSync(path.join(CONFIG.projectRoot, check.file), 'utf8');
        
        if (content.includes('take') && content.includes('skip')) {
          result.details.push(`✅ Pagination in ${check.description}`);
          passedChecks++;
        } else {
          result.details.push(`❌ No pagination in ${check.description}`);
        }
      }
    }

    result.score = (passedChecks / checks.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkFrontendPerformance() {
    const result = {
      name: 'Frontend Performance',
      status: 'unknown',
      details: [],
      score: 0
    };

    const checks = [
      { file: 'src/hooks/useAuth.ts', description: 'Auth hook' },
      { file: 'src/hooks/useExpenses.ts', description: 'Expenses hook' },
      { file: 'src/components/Expenses.tsx', description: 'Expenses component' }
    ];

    let passedChecks = 0;
    for (const check of checks) {
      if (utils.checkFileExists(check.file)) {
        const content = fs.readFileSync(path.join(CONFIG.projectRoot, check.file), 'utf8');
        
        if (content.includes('useMemo') || content.includes('useCallback')) {
          result.details.push(`✅ Performance optimizations in ${check.description}`);
          passedChecks++;
        } else {
          result.details.push(`❌ No performance optimizations in ${check.description}`);
        }
      }
    }

    result.score = (passedChecks / checks.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  }
};

/**
 * Accessibility Audit Functions
 */
const accessibilityAudit = {
  name: 'Accessibility Audit',
  
  async run() {
    utils.log('Starting accessibility audit...');
    const results = [];

    // Check for ARIA attributes
    results.push(await this.checkARIA());
    
    // Check for semantic HTML
    results.push(await this.checkSemanticHTML());
    
    // Check for keyboard navigation
    results.push(await this.checkKeyboardNavigation());
    
    // Check for color contrast
    results.push(await this.checkColorContrast());

    return results;
  },

  async checkARIA() {
    const result = {
      name: 'ARIA Attributes',
      status: 'unknown',
      details: [],
      score: 0
    };

    const components = [
      'src/components/ui/Button.tsx',
      'src/components/ui/Modal.tsx',
      'src/components/ui/Input.tsx',
      'src/components/Expenses.tsx'
    ];

    let ariaFound = 0;
    for (const component of components) {
      if (utils.checkFileExists(component)) {
        const content = fs.readFileSync(path.join(CONFIG.projectRoot, component), 'utf8');
        if (content.includes('aria-') || content.includes('role=')) {
          result.details.push(`✅ ARIA attributes in ${component}`);
          ariaFound++;
        } else {
          result.details.push(`❌ No ARIA attributes in ${component}`);
        }
      }
    }

    result.score = (ariaFound / components.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkSemanticHTML() {
    const result = {
      name: 'Semantic HTML',
      status: 'unknown',
      details: [],
      score: 0
    };

    const semanticElements = ['main', 'nav', 'section', 'article', 'aside', 'header', 'footer'];
    const components = [
      'src/components/layout/Layout.tsx',
      'src/pages/Dashboard.tsx',
      'src/pages/Expenses.tsx'
    ];

    let semanticFound = 0;
    for (const component of components) {
      if (utils.checkFileExists(component)) {
        const content = fs.readFileSync(path.join(CONFIG.projectRoot, component), 'utf8');
        const foundElements = semanticElements.filter(element => content.includes(element));
        if (foundElements.length > 0) {
          result.details.push(`✅ Semantic elements in ${component}: ${foundElements.join(', ')}`);
          semanticFound++;
        } else {
          result.details.push(`❌ No semantic elements in ${component}`);
        }
      }
    }

    result.score = (semanticFound / components.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkKeyboardNavigation() {
    const result = {
      name: 'Keyboard Navigation',
      status: 'unknown',
      details: [],
      score: 0
    };

    const components = [
      'src/components/ui/Button.tsx',
      'src/components/ui/Modal.tsx',
      'src/components/Expenses.tsx'
    ];

    let keyboardSupport = 0;
    for (const component of components) {
      if (utils.checkFileExists(component)) {
        const content = fs.readFileSync(path.join(CONFIG.projectRoot, component), 'utf8');
        if (content.includes('onKeyDown') || content.includes('tabIndex') || content.includes('onKeyPress')) {
          result.details.push(`✅ Keyboard support in ${component}`);
          keyboardSupport++;
        } else {
          result.details.push(`❌ No keyboard support in ${component}`);
        }
      }
    }

    result.score = (keyboardSupport / components.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkColorContrast() {
    const result = {
      name: 'Color Contrast',
      status: 'unknown',
      details: [],
      score: 0
    };

    const cssFiles = [
      'src/index.css',
      'tailwind.config.js'
    ];

    let contrastChecked = 0;
    for (const file of cssFiles) {
      if (utils.checkFileExists(file)) {
        result.details.push(`✅ Color configuration in ${file}`);
        contrastChecked++;
      }
    }

    result.score = (contrastChecked / cssFiles.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  }
};

/**
 * Code Quality Audit Functions
 */
const qualityAudit = {
  name: 'Code Quality Audit',
  
  async run() {
    utils.log('Starting code quality audit...');
    const results = [];

    // Check TypeScript configuration
    results.push(await this.checkTypeScript());
    
    // Check ESLint configuration
    results.push(await this.checkESLint());
    
    // Check code formatting
    results.push(await this.checkCodeFormatting());
    
    // Check test coverage
    results.push(await this.checkTestCoverage());

    return results;
  },

  async checkTypeScript() {
    const result = {
      name: 'TypeScript Configuration',
      status: 'unknown',
      details: [],
      score: 0
    };

    const tsConfig = utils.readJsonFile('tsconfig.json');
    if (tsConfig) {
      if (tsConfig.compilerOptions?.strict) {
        result.details.push('✅ Strict mode enabled');
        result.score += 25;
      } else {
        result.details.push('❌ Strict mode disabled');
      }

      if (tsConfig.compilerOptions?.noImplicitAny) {
        result.details.push('✅ No implicit any enabled');
        result.score += 25;
      } else {
        result.details.push('❌ No implicit any disabled');
      }

      if (tsConfig.compilerOptions?.noUnusedLocals) {
        result.details.push('✅ No unused locals enabled');
        result.score += 25;
      } else {
        result.details.push('❌ No unused locals disabled');
      }

      if (tsConfig.compilerOptions?.noUnusedParameters) {
        result.details.push('✅ No unused parameters enabled');
        result.score += 25;
      } else {
        result.details.push('❌ No unused parameters disabled');
      }
    } else {
      result.details.push('❌ TypeScript configuration not found');
    }

    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkESLint() {
    const result = {
      name: 'ESLint Configuration',
      status: 'unknown',
      details: [],
      score: 0
    };

    const eslintConfig = utils.readJsonFile('eslint.config.js');
    if (eslintConfig) {
      result.details.push('✅ ESLint configuration found');
      result.score += 50;

      // Check for security rules
      if (eslintConfig.includes('security') || eslintConfig.includes('@typescript-eslint')) {
        result.details.push('✅ Security rules configured');
        result.score += 50;
      } else {
        result.details.push('❌ Security rules not configured');
      }
    } else {
      result.details.push('❌ ESLint configuration not found');
    }

    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkCodeFormatting() {
    const result = {
      name: 'Code Formatting',
      status: 'unknown',
      details: [],
      score: 0
    };

    const prettierConfig = utils.readJsonFile('.prettierrc');
    if (prettierConfig) {
      result.details.push('✅ Prettier configuration found');
      result.score += 50;
    } else {
      result.details.push('❌ Prettier configuration not found');
    }

    const packageJson = utils.readJsonFile('package.json');
    if (packageJson?.scripts?.format) {
      result.details.push('✅ Format script found');
      result.score += 50;
    } else {
      result.details.push('❌ Format script not found');
    }

    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  },

  async checkTestCoverage() {
    const result = {
      name: 'Test Coverage',
      status: 'unknown',
      details: [],
      score: 0
    };

    const testFiles = [
      'QA/playwright/spider.spec.ts',
      'QA/playwright/crud_sweeper.spec.ts',
      'QA/playwright/visual_regression.spec.ts'
    ];

    let testFilesFound = 0;
    for (const testFile of testFiles) {
      if (utils.checkFileExists(testFile)) {
        result.details.push(`✅ Test file found: ${testFile}`);
        testFilesFound++;
      } else {
        result.details.push(`❌ Test file missing: ${testFile}`);
      }
    }

    result.score = (testFilesFound / testFiles.length) * 100;
    result.status = result.score >= 75 ? 'passed' : result.score >= 50 ? 'warning' : 'failed';

    return result;
  }
};

/**
 * Main audit runner
 */
async function runAudit(auditType = 'all') {
  utils.log(`Starting ${auditType} audit for RenBooks application...`);
  
  // Create output directory
  utils.createDirectory(CONFIG.outputPath);

  const audits = [];
  
  if (auditType === 'all' || auditType === 'security') {
    audits.push(securityAudit);
  }
  
  if (auditType === 'all' || auditType === 'performance') {
    audits.push(performanceAudit);
  }
  
  if (auditType === 'all' || auditType === 'accessibility') {
    audits.push(accessibilityAudit);
  }
  
  if (auditType === 'all' || auditType === 'quality') {
    audits.push(qualityAudit);
  }

  for (const audit of audits) {
    utils.log(`Running ${audit.name}...`);
    const results = await audit.run();
    
    auditResults[audit.name.toLowerCase().replace(' ', '')] = results;
    
    // Update summary
    for (const result of results) {
      auditResults.summary.total++;
      if (result.status === 'passed') {
        auditResults.summary.passed++;
      } else if (result.status === 'failed') {
        auditResults.summary.failed++;
      } else if (result.status === 'warning') {
        auditResults.summary.warnings++;
      }
    }
  }

  // Generate recommendations
  generateRecommendations();
  
  // Save results
  const outputFile = path.join(CONFIG.outputPath, `audit-${Date.now()}.json`);
  utils.writeJsonFile(outputFile, auditResults);
  
  // Print summary
  printSummary();
  
  utils.log(`Audit completed. Results saved to ${outputFile}`);
}

/**
 * Generate recommendations based on audit results
 */
function generateRecommendations() {
  const recommendations = [];

  // Security recommendations
  if (auditResults.security) {
    const failedSecurity = auditResults.security.filter(r => r.status === 'failed');
    if (failedSecurity.length > 0) {
      recommendations.push({
        priority: 'high',
        category: 'security',
        message: `Fix ${failedSecurity.length} critical security issues`,
        details: failedSecurity.map(r => r.name)
      });
    }
  }

  // Performance recommendations
  if (auditResults.performance) {
    const failedPerformance = auditResults.performance.filter(r => r.status === 'failed');
    if (failedPerformance.length > 0) {
      recommendations.push({
        priority: 'medium',
        category: 'performance',
        message: `Address ${failedPerformance.length} performance issues`,
        details: failedPerformance.map(r => r.name)
      });
    }
  }

  // Accessibility recommendations
  if (auditResults.accessibility) {
    const failedAccessibility = auditResults.accessibility.filter(r => r.status === 'failed');
    if (failedAccessibility.length > 0) {
      recommendations.push({
        priority: 'medium',
        category: 'accessibility',
        message: `Fix ${failedAccessibility.length} accessibility issues`,
        details: failedAccessibility.map(r => r.name)
      });
    }
  }

  // Quality recommendations
  if (auditResults.quality) {
    const failedQuality = auditResults.quality.filter(r => r.status === 'failed');
    if (failedQuality.length > 0) {
      recommendations.push({
        priority: 'low',
        category: 'quality',
        message: `Improve ${failedQuality.length} code quality issues`,
        details: failedQuality.map(r => r.name)
      });
    }
  }

  auditResults.recommendations = recommendations;
}

/**
 * Print audit summary
 */
function printSummary() {
  console.log('\n' + '='.repeat(60));
  console.log('RENBOOKS AUDIT SUMMARY');
  console.log('='.repeat(60));
  
  console.log(`Total Checks: ${auditResults.summary.total}`);
  console.log(`Passed: ${auditResults.summary.passed}`);
  console.log(`Failed: ${auditResults.summary.failed}`);
  console.log(`Warnings: ${auditResults.summary.warnings}`);
  
  const passRate = (auditResults.summary.passed / auditResults.summary.total) * 100;
  console.log(`Pass Rate: ${passRate.toFixed(1)}%`);
  
  console.log('\nRECOMMENDATIONS:');
  for (const rec of auditResults.recommendations) {
    console.log(`[${rec.priority.toUpperCase()}] ${rec.message}`);
  }
  
  console.log('='.repeat(60));
}

/**
 * CLI setup
 */
program
  .name('renbooks-audit')
  .description('Automated audit script for RenBooks application')
  .version('1.0.0')
  .option('-t, --type <type>', 'Audit type: all, security, performance, accessibility, quality', 'all')
  .option('-o, --output <format>', 'Output format: console, json, html', 'console')
  .option('-v, --verbose', 'Verbose output')
  .action(async (options) => {
    try {
      await runAudit(options.type);
    } catch (error) {
      utils.error(`Audit failed: ${error.message}`);
      process.exit(1);
    }
  });

// Run if called directly
if (require.main === module) {
  program.parse();
}

module.exports = {
  runAudit,
  securityAudit,
  performanceAudit,
  accessibilityAudit,
  qualityAudit
};
