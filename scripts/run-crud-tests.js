#!/usr/bin/env node

/**
 * Comprehensive CRUD Test Runner
 *
 * This script runs all CRUD tests for the RenBooks application and generates
 * detailed coverage reports based on the CRUD_COVERAGE.md analysis.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const TEST_RESULTS_DIR = path.join(__dirname, '..', 'test-results');
const COVERAGE_REPORT_PATH = path.join(TEST_RESULTS_DIR, 'crud-coverage-report.json');

// Ensure test results directory exists
if (!fs.existsSync(TEST_RESULTS_DIR)) {
  fs.mkdirSync(TEST_RESULTS_DIR, { recursive: true });
}

// Test suites to run
const testSuites = [
  {
    name: 'Expense CRUD Tests',
    file: 'tests/api/expense-api.test.ts',
    entity: 'Expense',
    coverage: ['Create', 'Read', 'Update', 'Delete']
  },
  {
    name: 'Employee CRUD Tests',
    file: 'tests/api/employee-crud.test.ts',
    entity: 'Employee',
    coverage: ['Create', 'Read', 'Update', 'Delete']
  },
  {
    name: 'Project CRUD Tests',
    file: 'tests/api/project-crud.test.ts',
    entity: 'Project',
    coverage: ['Create', 'Read', 'Update', 'Delete']
  },
  {
    name: 'Invoice CRUD Tests',
    file: 'tests/api/invoice-crud.test.ts',
    entity: 'Invoice',
    coverage: ['Create', 'Read', 'Update', 'Delete']
  },
  {
    name: 'TimeEntry CRUD Tests',
    file: 'tests/api/timeentry-crud.test.ts',
    entity: 'TimeEntry',
    coverage: ['Create', 'Read', 'Update', 'Delete']
  },
  {
    name: 'Client CRUD Tests',
    file: 'tests/api/client-crud.test.ts',
    entity: 'Client',
    coverage: ['Create', 'Read', 'Update', 'Delete']
  },
  {
    name: 'Vendor CRUD Tests',
    file: 'tests/api/vendor-crud.test.ts',
    entity: 'Vendor',
    coverage: ['Create', 'Read', 'Update', 'Delete']
  }
];

// Test results tracking
const results = {
  summary: {
    totalTests: 0,
    passedTests: 0,
    failedTests: 0,
    skippedTests: 0,
    coverage: 0,
    startTime: new Date().toISOString(),
    endTime: null,
    duration: 0
  },
  suites: [],
  coverage: {
    entities: {},
    operations: {
      Create: { tested: 0, total: 7 }, // One for each entity
      Read: { tested: 0, total: 7 },
      Update: { tested: 0, total: 7 },
      Delete: { tested: 0, total: 7 }
    }
  }
};

function runCommand(command, description) {
  console.log(`\n🔄 ${description}`);
  console.log(`Command: ${command}`);

  try {
    const output = execSync(command, {
      encoding: 'utf8',
      stdio: 'pipe',
      cwd: path.join(__dirname, '..')
    });
    console.log('✅ Success');
    return { success: true, output };
  } catch (error) {
    console.log('❌ Failed');
    console.error(error.stdout || error.stderr);
    return { success: false, error: error.message, output: error.stdout };
  }
}

function parseTestOutput(output) {
  const testResults = {
    passed: 0,
    failed: 0,
    skipped: 0,
    total: 0,
    duration: 0
  };

  // Parse vitest output
  const lines = output.split('\n');

  for (const line of lines) {
    // Look for test result patterns
    const passMatch = line.match(/✓ (.+)/);
    const failMatch = line.match(/✗ (.+)/);
    const skipMatch = line.match(/○ (.+)/);

    if (passMatch) {
      testResults.passed++;
      testResults.total++;
    } else if (failMatch) {
      testResults.failed++;
      testResults.total++;
    } else if (skipMatch) {
      testResults.skipped++;
      testResults.total++;
    }
  }

  return testResults;
}

async function runCrudTests() {
  console.log('🚀 Starting Comprehensive CRUD Test Suite');
  console.log('=' .repeat(50));

  const startTime = Date.now();

  for (const suite of testSuites) {
    console.log(`\n📋 Running ${suite.name}`);
    console.log('-'.repeat(30));

    const suiteResult = {
      name: suite.name,
      entity: suite.entity,
      file: suite.file,
      status: 'running',
      results: null,
      error: null
    };

    // Check if test file exists
    if (!fs.existsSync(path.join(__dirname, '..', suite.file))) {
      console.log(`⚠️  Test file not found: ${suite.file}`);
      suiteResult.status = 'missing';
      suiteResult.error = 'Test file not found';
      results.suites.push(suiteResult);
      continue;
    }

    // Run the test suite
    const command = `npm test ${suite.file} -- --reporter=json`;
    const result = runCommand(command, `Running ${suite.name}`);

    if (result.success) {
      const testResults = parseTestOutput(result.output);
      suiteResult.status = 'completed';
      suiteResult.results = testResults;

      // Update summary
      results.summary.totalTests += testResults.total;
      results.summary.passedTests += testResults.passed;
      results.summary.failedTests += testResults.failed;
      results.summary.skippedTests += testResults.skipped;

      // Update coverage
      results.coverage.entities[suite.entity] = {
        status: testResults.failed === 0 ? 'fully_tested' : 'partial',
        operations: suite.coverage,
        testResults
      };

      suite.coverage.forEach(operation => {
        if (testResults.failed === 0) {
          results.coverage.operations[operation].tested++;
        }
      });

      console.log(`✅ ${suite.name} completed: ${testResults.passed}/${testResults.total} tests passed`);

    } else {
      suiteResult.status = 'failed';
      suiteResult.error = result.error;
      results.suites.push(suiteResult);
      console.log(`❌ ${suite.name} failed: ${result.error}`);
    }

    results.suites.push(suiteResult);
  }

  // Calculate final metrics
  const endTime = Date.now();
  results.summary.endTime = new Date().toISOString();
  results.summary.duration = endTime - startTime;
  results.summary.coverage = (results.summary.passedTests / results.summary.totalTests) * 100;

  // Calculate operation coverage
  Object.keys(results.coverage.operations).forEach(operation => {
    const op = results.coverage.operations[operation];
    op.coverage = (op.tested / op.total) * 100;
  });

  // Generate coverage report
  generateCoverageReport();

  // Print summary
  printSummary();

  return results;
}

function generateCoverageReport() {
  const report = {
    timestamp: new Date().toISOString(),
    summary: results.summary,
    coverage: results.coverage,
    suites: results.suites,
    recommendations: generateRecommendations()
  };

  fs.writeFileSync(COVERAGE_REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\n📊 Coverage report saved to: ${COVERAGE_REPORT_PATH}`);
}

function generateRecommendations() {
  const recommendations = [];

  // Check for failed tests
  const failedSuites = results.suites.filter(s => s.status === 'failed');
  if (failedSuites.length > 0) {
    recommendations.push({
      priority: 'high',
      type: 'fix_failures',
      description: `Fix ${failedSuites.length} failing test suites`,
      items: failedSuites.map(s => s.name)
    });
  }

  // Check for missing test files
  const missingSuites = results.suites.filter(s => s.status === 'missing');
  if (missingSuites.length > 0) {
    recommendations.push({
      priority: 'high',
      type: 'create_missing_tests',
      description: `Create ${missingSuites.length} missing test suites`,
      items: missingSuites.map(s => s.file)
    });
  }

  // Check coverage gaps
  Object.entries(results.coverage.operations).forEach(([operation, data]) => {
    if (data.coverage < 100) {
      recommendations.push({
        priority: 'medium',
        type: 'improve_coverage',
        description: `${operation} operations: ${data.coverage.toFixed(1)}% coverage`,
        items: [`Add ${operation} tests for ${data.total - data.tested} entities`]
      });
    }
  });

  return recommendations;
}

function printSummary() {
  console.log('\n' + '='.repeat(60));
  console.log('📊 CRUD TEST SUITE SUMMARY');
  console.log('='.repeat(60));

  console.log(`\n⏱️  Duration: ${(results.summary.duration / 1000).toFixed(2)}s`);
  console.log(`📈 Overall Coverage: ${results.summary.coverage.toFixed(1)}%`);

  console.log(`\n✅ Passed: ${results.summary.passedTests}`);
  console.log(`❌ Failed: ${results.summary.failedTests}`);
  console.log(`⏭️  Skipped: ${results.summary.skippedTests}`);
  console.log(`📊 Total: ${results.summary.totalTests}`);

  console.log('\n🏆 Operation Coverage:');
  Object.entries(results.coverage.operations).forEach(([operation, data]) => {
    const status = data.coverage >= 80 ? '✅' : data.coverage >= 60 ? '⚠️' : '❌';
    console.log(`   ${status} ${operation}: ${data.tested}/${data.total} (${data.coverage.toFixed(1)}%)`);
  });

  console.log('\n📋 Entity Status:');
  Object.entries(results.coverage.entities).forEach(([entity, data]) => {
    const status = data.status === 'fully_tested' ? '✅' : '⚠️';
    console.log(`   ${status} ${entity}: ${data.testResults.passed}/${data.testResults.total} tests passed`);
  });

  if (results.summary.failedTests > 0) {
    console.log('\n❌ FAILED TEST SUITES:');
    results.suites.filter(s => s.status === 'failed').forEach(suite => {
      console.log(`   • ${suite.name}: ${suite.error}`);
    });
  }

  console.log('\n' + '='.repeat(60));
}

// Main execution
if (require.main === module) {
  runCrudTests()
    .then(() => {
      console.log('\n🎉 CRUD test suite completed!');
      process.exit(results.summary.failedTests > 0 ? 1 : 0);
    })
    .catch((error) => {
      console.error('💥 Test suite failed:', error);
      process.exit(1);
    });
}

module.exports = { runCrudTests, results };
