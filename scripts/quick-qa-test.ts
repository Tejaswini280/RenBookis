/**
 * Quick QA Test Script for Frontend UI Audit Results
 * Validates key fixes without full Playwright setup
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

interface TestResult {
  test: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  message: string;
  details?: any;
}

class QATester {
  private results: TestResult[] = [];

  async runTests(): Promise<void> {
    console.log('🚀 Starting Frontend UI QA Tests...\n');

    // Test 1: Design Tokens Exist
    this.testDesignTokens();

    // Test 2: Chart Theme System
    this.testChartThemeSystem();

    // Test 3: Hard-coded Colors Removed
    this.testHardCodedColors();

    // Test 4: Build Success
    this.testBuildSuccess();

    // Test 5: Theme Switching CSS
    this.testThemeSwitching();

    // Test 6: Focus States CSS
    this.testFocusStates();

    this.printResults();
  }

  private testDesignTokens(): void {
    const testName = 'Design Tokens System';
    try {
      const tokensPath = path.join(process.cwd(), 'src/styles/tokens.css');
      if (!fs.existsSync(tokensPath)) {
        this.results.push({ test: testName, status: 'FAIL', message: 'tokens.css file not found' });
        return;
      }

      const content = fs.readFileSync(tokensPath, 'utf-8');

      // Check for key token categories
      const checks = [
        { pattern: /--color-primary-500/, desc: 'Primary color tokens' },
        { pattern: /--font-size-base/, desc: 'Typography tokens' },
        { pattern: /--space-4/, desc: 'Spacing tokens' },
        { pattern: /--shadow-sm/, desc: 'Shadow tokens' },
        { pattern: /--radius-lg/, desc: 'Border radius tokens' },
        { pattern: /\.dark/, desc: 'Dark theme overrides' },
      ];

      const passedChecks = checks.filter(check => check.pattern.test(content));

      if (passedChecks.length === checks.length) {
        this.results.push({
          test: testName,
          status: 'PASS',
          message: 'All design token categories present',
          details: { tokenCount: (content.match(/--[\w-]+:/g) || []).length }
        });
      } else {
        const failedChecks = checks.filter(check => !check.pattern.test(content));
        this.results.push({
          test: testName,
          status: 'FAIL',
          message: `Missing token categories: ${failedChecks.map(c => c.desc).join(', ')}`
        });
      }
    } catch (error) {
      this.results.push({ test: testName, status: 'FAIL', message: error.message });
    }
  }

  private testChartThemeSystem(): void {
    const testName = 'Chart Theme System';
    try {
      const chartThemePath = path.join(process.cwd(), 'src/lib/chart-theme.ts');
      if (!fs.existsSync(chartThemePath)) {
        this.results.push({ test: testName, status: 'FAIL', message: 'chart-theme.ts file not found' });
        return;
      }

      const content = fs.readFileSync(chartThemePath, 'utf-8');

      // Check for key functions and exports
      const checks = [
        { pattern: /createChartData/, desc: 'createChartData function' },
        { pattern: /lineChartOptions/, desc: 'lineChartOptions export' },
        { pattern: /barChartOptions/, desc: 'barChartOptions export' },
        { pattern: /updateChartColors/, desc: 'updateChartColors function' },
        { pattern: /getComputedStyle/, desc: 'Dynamic CSS custom property access' },
        { pattern: /--color-chart-/, desc: 'Chart color token references' },
      ];

      const passedChecks = checks.filter(check => check.pattern.test(content));

      if (passedChecks.length === checks.length) {
        this.results.push({
          test: testName,
          status: 'PASS',
          message: 'Chart theme system fully implemented',
          details: { functions: passedChecks.length }
        });
      } else {
        const failedChecks = checks.filter(check => !check.pattern.test(content));
        this.results.push({
          test: testName,
          status: 'FAIL',
          message: `Missing: ${failedChecks.map(c => c.desc).join(', ')}`
        });
      }
    } catch (error) {
      this.results.push({ test: testName, status: 'FAIL', message: error.message });
    }
  }

  private testHardCodedColors(): void {
    const testName = 'Hard-coded Colors Removal';
    try {
      // Check Settings.tsx
      const settingsPath = path.join(process.cwd(), 'src/pages/Settings.tsx');
      const rbacPath = path.join(process.cwd(), 'src/pages/RBACManagement.tsx');

      let passedFiles = 0;
      let totalFiles = 2;

      // Check Settings.tsx for theme tokens
      if (fs.existsSync(settingsPath)) {
        const content = fs.readFileSync(settingsPath, 'utf-8');
        const hasThemeTokens = /var\(--color-[\w-]+\)/.test(content);
        const hasHexColors = /#[0-9a-fA-F]{6}/.test(content);

        if (hasThemeTokens && !hasHexColors) {
          passedFiles++;
        }
      }

      // Check RBACManagement.tsx
      if (fs.existsSync(rbacPath)) {
        const content = fs.readFileSync(rbacPath, 'utf-8');
        const hasThemeTokens = /var\(--color-[\w-]+\)/.test(content);
        const hasHexColors = /#[0-9a-fA-F]{6}/.test(content);

        if (hasThemeTokens && !hasHexColors) {
          passedFiles++;
        }
      }

      if (passedFiles === totalFiles) {
        this.results.push({
          test: testName,
          status: 'PASS',
          message: 'All audited components use theme tokens',
          details: { filesChecked: totalFiles }
        });
      } else {
        this.results.push({
          test: testName,
          status: 'FAIL',
          message: `${passedFiles}/${totalFiles} files migrated to theme tokens`
        });
      }
    } catch (error) {
      this.results.push({ test: testName, status: 'FAIL', message: error.message });
    }
  }

  private testBuildSuccess(): void {
    const testName = 'Build Compatibility';
    try {
      // Run build command
      execSync('npm run build', { stdio: 'pipe', timeout: 60000 });

      this.results.push({
        test: testName,
        status: 'PASS',
        message: 'Build completed successfully'
      });
    } catch (error) {
      this.results.push({
        test: testName,
        status: 'FAIL',
        message: 'Build failed',
        details: error.message
      });
    }
  }

  private testThemeSwitching(): void {
    const testName = 'Theme Switching CSS';
    try {
      // Check both index.css and tokens.css
      const cssFiles = [
        path.join(process.cwd(), 'src/index.css'),
        path.join(process.cwd(), 'src/styles/tokens.css')
      ];

      let combinedContent = '';
      cssFiles.forEach(file => {
        if (fs.existsSync(file)) {
          combinedContent += fs.readFileSync(file, 'utf-8');
        }
      });

      // Check for dark theme class and CSS custom properties
      const checks = [
        { pattern: /\.dark/, desc: 'Dark theme class selector' },
        { pattern: /--bg-primary/, desc: 'Background token definition' },
        { pattern: /--fg-primary/, desc: 'Foreground token definition' },
        { pattern: /--border-primary/, desc: 'Border token definition' },
      ];

      const passedChecks = checks.filter(check => check.pattern.test(combinedContent));

      if (passedChecks.length === checks.length) {
        this.results.push({
          test: testName,
          status: 'PASS',
          message: 'Theme switching CSS implemented',
          details: { selectors: passedChecks.length }
        });
      } else {
        const failedChecks = checks.filter(check => !check.pattern.test(combinedContent));
        this.results.push({
          test: testName,
          status: 'FAIL',
          message: `Missing: ${failedChecks.map(c => c.desc).join(', ')}`
        });
      }
    } catch (error) {
      this.results.push({ test: testName, status: 'FAIL', message: error.message });
    }
  }

  private testFocusStates(): void {
    const testName = 'Focus States Implementation';
    try {
      const cssPath = path.join(process.cwd(), 'src/index.css');
      const content = fs.readFileSync(cssPath, 'utf-8');

      // Check for focus state implementations
      const checks = [
        { pattern: /\.focus-visible-ring/, desc: 'Focus ring utility class' },
        { pattern: /focus-visible:outline-none/, desc: 'Focus outline removal' },
        { pattern: /focus-visible:ring-2/, desc: 'Focus ring styling' },
        { pattern: /var\(--border-focus\)/, desc: 'Focus color token' },
        { pattern: /prefers-contrast/, desc: 'High contrast support' },
      ];

      const passedChecks = checks.filter(check => check.pattern.test(content));

      if (passedChecks.length === checks.length) {
        this.results.push({
          test: testName,
          status: 'PASS',
          message: 'Accessibility focus states implemented',
          details: { features: passedChecks.length }
        });
      } else {
        const failedChecks = checks.filter(check => !check.pattern.test(content));
        this.results.push({
          test: testName,
          status: 'FAIL',
          message: `Missing: ${failedChecks.map(c => c.desc).join(', ')}`
        });
      }
    } catch (error) {
      this.results.push({ test: testName, status: 'FAIL', message: error.message });
    }
  }

  private printResults(): void {
    console.log('📊 QA Test Results\n');

    const passed = this.results.filter(r => r.status === 'PASS').length;
    const failed = this.results.filter(r => r.status === 'FAIL').length;
    const skipped = this.results.filter(r => r.status === 'SKIP').length;

    this.results.forEach(result => {
      const icon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⏭️';
      console.log(`${icon} ${result.test}: ${result.message}`);
      if (result.details) {
        console.log(`   Details: ${JSON.stringify(result.details)}`);
      }
    });

    console.log(`\n🎯 Summary: ${passed} passed, ${failed} failed, ${skipped} skipped`);

    if (failed === 0) {
      console.log('\n🎉 All QA tests passed! Frontend UI fixes are working correctly.');
    } else {
      console.log(`\n⚠️ ${failed} tests failed. Review and fix before deployment.`);
    }
  }
}

// Run the tests
async function main() {
  const tester = new QATester();
  await tester.runTests();
}

main().catch(console.error);
