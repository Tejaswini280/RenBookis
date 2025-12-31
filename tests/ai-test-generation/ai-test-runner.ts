#!/usr/bin/env tsx

import { AITestGenerator } from './ai-test-generator';
import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';

const program = new Command();

program
  .name('ai-test-runner')
  .description('AI-powered test case generation for RenBooks')
  .version('1.0.0');

program
  .command('generate')
  .description('Generate AI-powered tests')
  .option('-m, --model <model>', 'OpenAI model to use', 'gpt-4')
  .option('-t, --temperature <temp>', 'AI temperature (0-1)', parseFloat, 0.3)
  .option('-o, --output <dir>', 'Output directory', './tests/ai-generated')
  .option('-p, --patterns <patterns>', 'Test patterns to generate', 'crud,api,component,workflow,security,performance')
  .option('-g, --goals <goals>', 'Coverage goals', 'happy-path,edge-cases,error-scenarios')
  .action(async (options) => {
    console.log('🚀 Starting AI Test Generation...');
    console.log('Configuration:');
    console.log(`  Model: ${options.model}`);
    console.log(`  Temperature: ${options.temperature}`);
    console.log(`  Output: ${options.output}`);
    console.log(`  Patterns: ${options.patterns}`);
    console.log(`  Goals: ${options.goals}`);
    console.log('');

    const config = {
      model: options.model as 'gpt-4' | 'gpt-3.5-turbo',
      temperature: options.temperature,
      maxTokens: 4000,
      coverageGoals: options.goals.split(','),
      testPatterns: options.patterns.split(','),
      excludePatterns: ['node_modules/**', 'dist/**', 'build/**', 'coverage/**'],
      outputDir: options.output
    };

    const generator = new AITestGenerator(config);

    try {
      await generator.generateTests();
      console.log('\n✅ AI test generation completed successfully!');
      console.log(`📁 Generated tests are available in: ${options.output}`);
    } catch (error) {
      console.error('\n❌ AI test generation failed:', error);
      process.exit(1);
    }
  });

program
  .command('analyze')
  .description('Analyze codebase for test generation insights')
  .action(async () => {
    console.log('🔍 Analyzing codebase...');

    const generator = new AITestGenerator();

    try {
      // Run analysis only
      await generator.analyzeCodebase();
      await generator.analyzeCoverageGaps();

      console.log('✅ Codebase analysis completed!');
    } catch (error) {
      console.error('❌ Analysis failed:', error);
      process.exit(1);
    }
  });

program
  .command('patterns')
  .description('Generate pattern-based tests')
  .option('-p, --patterns <patterns>', 'Test patterns to generate', 'crud')
  .action(async (options) => {
    console.log('🎯 Generating pattern-based tests...');

    const generator = new AITestGenerator({
      testPatterns: options.patterns.split(',')
    });

    try {
      await generator.generatePatternBasedTests();
      console.log('✅ Pattern-based test generation completed!');
    } catch (error) {
      console.error('❌ Pattern generation failed:', error);
      process.exit(1);
    }
  });

program
  .command('coverage')
  .description('Analyze test coverage gaps')
  .action(async () => {
    console.log('📊 Analyzing test coverage gaps...');

    const generator = new AITestGenerator();

    try {
      await generator.analyzeCodebase();
      await generator.analyzeCoverageGaps();

      console.log('✅ Coverage analysis completed!');
    } catch (error) {
      console.error('❌ Coverage analysis failed:', error);
      process.exit(1);
    }
  });

program
  .command('init')
  .description('Initialize AI test generation configuration')
  .action(() => {
    const configPath = './ai-test-config.json';
    const defaultConfig = {
      openai: {
        apiKey: process.env.OPENAI_API_KEY || 'your-api-key-here',
        model: 'gpt-4',
        temperature: 0.3,
        maxTokens: 4000
      },
      generation: {
        outputDir: './tests/ai-generated',
        testPatterns: [
          'crud-operations',
          'business-workflows',
          'api-endpoints',
          'ui-components',
          'security-testing',
          'performance-testing'
        ],
        coverageGoals: [
          'happy-path',
          'edge-cases',
          'error-scenarios',
          'security',
          'performance'
        ],
        excludePatterns: [
          'node_modules/**',
          'dist/**',
          'build/**',
          'coverage/**',
          'tests/ai-generated/**'
        ]
      },
      execution: {
        parallel: true,
        retries: 2,
        timeout: 30000,
        browsers: ['chromium', 'firefox', 'webkit']
      },
      reporting: {
        format: 'json',
        output: './test-results/ai-generated',
        coverage: true,
        screenshots: true
      }
    };

    fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2));
    console.log(`✅ AI test configuration created: ${configPath}`);
    console.log('Please update the OpenAI API key in the configuration file.');
  });

program
  .command('run')
  .description('Run generated AI tests')
  .option('-d, --dir <dir>', 'Directory containing AI-generated tests', './tests/ai-generated')
  .option('-p, --pattern <pattern>', 'Test pattern to run')
  .option('-b, --browser <browser>', 'Browser to use', 'chromium')
  .action(async (options) => {
    console.log('🏃 Running AI-generated tests...');

    const testDir = options.dir;
    const pattern = options.pattern;
    const browser = options.browser;

    if (!fs.existsSync(testDir)) {
      console.error(`❌ Test directory not found: ${testDir}`);
      process.exit(1);
    }

    // Build test command
    let testCommand = 'npx vitest run';

    if (pattern) {
      testCommand += ` --testNamePattern="${pattern}"`;
    }

    if (browser && browser !== 'chromium') {
      testCommand += ` --browser=${browser}`;
    }

    testCommand += ` ${testDir}`;

    console.log(`Executing: ${testCommand}`);

    const { exec } = require('child_process');
    const child = exec(testCommand);

    child.stdout.on('data', (data: string) => {
      console.log(data);
    });

    child.stderr.on('data', (data: string) => {
      console.error(data);
    });

    child.on('close', (code: number) => {
      if (code === 0) {
        console.log('✅ AI-generated tests completed successfully!');
      } else {
        console.log(`❌ AI-generated tests failed with exit code: ${code}`);
      }
      process.exit(code);
    });
  });

program
  .command('validate')
  .description('Validate generated AI tests')
  .option('-d, --dir <dir>', 'Directory containing AI-generated tests', './tests/ai-generated')
  .action(async (options) => {
    console.log('✅ Validating AI-generated tests...');

    const testDir = options.dir;

    if (!fs.existsSync(testDir)) {
      console.error(`❌ Test directory not found: ${testDir}`);
      process.exit(1);
    }

    let validTests = 0;
    let invalidTests = 0;

    function validateTestFile(filePath: string): void {
      try {
        const content = fs.readFileSync(filePath, 'utf-8');

        // Basic validation checks
        const checks = [
          { name: 'Has describe block', check: content.includes('describe(') },
          { name: 'Has test block', check: content.includes('test(') || content.includes('it(') },
          { name: 'Has expect statements', check: content.includes('expect(') },
          { name: 'Proper imports', check: content.includes('import') || content.includes('from') },
          { name: 'No syntax errors', check: (() => {
            try {
              // Basic syntax check by attempting to parse
              new Function(content.replace(/import\s+.*?\s+from\s+['"].*?['"];?\s*/g, '').replace(/export\s+/g, ''));
              return true;
            } catch {
              return false;
            }
          })() }
        ];

        const failedChecks = checks.filter(c => !c.check);

        if (failedChecks.length === 0) {
          console.log(`✅ ${path.relative(testDir, filePath)}`);
          validTests++;
        } else {
          console.log(`❌ ${path.relative(testDir, filePath)}`);
          failedChecks.forEach(check => {
            console.log(`   - Missing: ${check.name}`);
          });
          invalidTests++;
        }
      } catch (error) {
        console.log(`❌ ${path.relative(testDir, filePath)} - Read error: ${error}`);
        invalidTests++;
      }
    }

    function walkDirectory(dir: string): void {
      const files = fs.readdirSync(dir);

      for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
          walkDirectory(filePath);
        } else if (file.endsWith('.test.ts') || file.endsWith('.test.tsx') || file.endsWith('.spec.ts')) {
          validateTestFile(filePath);
        }
      }
    }

    walkDirectory(testDir);

    console.log(`\n📊 Validation Summary:`);
    console.log(`   Valid tests: ${validTests}`);
    console.log(`   Invalid tests: ${invalidTests}`);
    console.log(`   Total tests: ${validTests + invalidTests}`);

    if (invalidTests > 0) {
      console.log('\n⚠️  Some tests may need manual review and fixes.');
      process.exit(1);
    } else {
      console.log('\n✅ All AI-generated tests passed validation!');
    }
  });

program
  .command('clean')
  .description('Clean AI-generated test files')
  .option('-d, --dir <dir>', 'Directory to clean', './tests/ai-generated')
  .option('-f, --force', 'Force deletion without confirmation')
  .action(async (options) => {
    const testDir = options.dir;
    const force = options.force;

    if (!fs.existsSync(testDir)) {
      console.log(`ℹ️  Directory not found: ${testDir}`);
      return;
    }

    if (!force) {
      console.log(`⚠️  This will delete all files in: ${testDir}`);
      console.log('Add --force to confirm deletion.');
      return;
    }

    function deleteDirectory(dir: string): void {
      if (fs.existsSync(dir)) {
        fs.readdirSync(dir).forEach((file) => {
          const filePath = path.join(dir, file);
          if (fs.lstatSync(filePath).isDirectory()) {
            deleteDirectory(filePath);
          } else {
            fs.unlinkSync(filePath);
          }
        });
        fs.rmdirSync(dir);
      }
    }

    deleteDirectory(testDir);
    console.log(`🗑️  Cleaned AI-generated test directory: ${testDir}`);
  });

// Error handling
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the CLI
program.parse();
