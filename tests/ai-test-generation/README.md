# 🤖 AI-Powered Test Generation System

An intelligent test case generation framework that uses AI to analyze your codebase and automatically generate comprehensive test suites.

## 🚀 Features

- **Intelligent Code Analysis** - Automatically analyzes components, APIs, and business logic
- **Comprehensive Test Generation** - Creates unit, integration, E2E, security, and performance tests
- **Pattern Recognition** - Learns from existing code patterns to generate relevant tests
- **Quality Assurance** - Ensures generated tests meet quality standards
- **CI/CD Integration** - Seamlessly integrates with existing test pipelines
- **Multi-Framework Support** - Generates tests for Vitest, Playwright, and other frameworks

## 📋 Prerequisites

- Node.js 18+
- OpenAI API key
- TypeScript
- Git

## 🛠️ Installation

1. **Install dependencies:**
```bash
npm install --save-dev openai commander tsx
```

2. **Set up OpenAI API key:**
```bash
export OPENAI_API_KEY="your-api-key-here"
```

3. **Initialize configuration:**
```bash
cd tests/ai-test-generation
npx tsx ai-test-runner.ts init
```

4. **Update configuration with your API key:**
```bash
# Edit ai-test-config.json
{
  "openai": {
    "apiKey": "your-actual-api-key-here"
  }
}
```

## 🎯 Usage

### Basic Test Generation

Generate comprehensive tests for your entire application:

```bash
# Generate all test types
npx tsx ai-test-runner.ts generate

# Generate specific test types
npx tsx ai-test-runner.ts generate --patterns crud,api,security

# Use different AI model
npx tsx ai-test-runner.ts generate --model gpt-3.5-turbo

# Custom output directory
npx tsx ai-test-runner.ts generate --output ./custom-tests
```

### Codebase Analysis

Analyze your codebase before generating tests:

```bash
# Analyze components, APIs, and models
npx tsx ai-test-runner.ts analyze

# Analyze test coverage gaps
npx tsx ai-test-runner.ts coverage
```

### Pattern-Based Generation

Generate tests based on specific patterns:

```bash
# Generate CRUD operation tests
npx tsx ai-test-runner.ts patterns --patterns crud

# Generate form validation tests
npx tsx ai-test-runner.ts patterns --patterns forms,validation
```

### Test Execution

Run the generated AI tests:

```bash
# Run all AI-generated tests
npx tsx ai-test-runner.ts run

# Run specific test patterns
npx tsx ai-test-runner.ts run --pattern "CRUD"

# Run in specific browser
npx tsx ai-test-runner.ts run --browser firefox
```

### Test Validation

Validate generated test quality:

```bash
# Validate all generated tests
npx tsx ai-test-runner.ts validate

# Validate tests in custom directory
npx tsx ai-test-runner.ts validate --dir ./my-ai-tests
```

## 📁 Generated Test Structure

```
tests/ai-generated/
├── components/           # Component unit tests
│   ├── Dashboard.test.tsx
│   ├── ExpenseForm.test.tsx
│   └── ...
├── api/                  # API endpoint tests
│   ├── expenses-api.test.ts
│   ├── users-api.test.ts
│   └── ...
├── workflows/            # E2E workflow tests
│   ├── expense-submission.test.ts
│   ├── user-onboarding.test.ts
│   └── ...
├── security/             # Security tests
│   ├── authentication.test.ts
│   ├── authorization.test.ts
│   └── ...
├── performance/          # Performance tests
│   ├── page-load-performance.test.ts
│   ├── api-performance.test.ts
│   └── ...
├── fixtures/             # Test data factories
│   ├── ai-generated-test-data.ts
│   └── ...
└── test-suite-runner.ts  # Test orchestration
```

## ⚙️ Configuration

### Basic Configuration

```json
{
  "openai": {
    "apiKey": "your-api-key",
    "model": "gpt-4",
    "temperature": 0.3,
    "maxTokens": 4000
  },
  "generation": {
    "outputDir": "./tests/ai-generated",
    "testPatterns": ["crud", "api", "component"],
    "coverageGoals": ["happy-path", "edge-cases"]
  }
}
```

### Advanced Configuration

```json
{
  "quality": {
    "minTestScore": 80,
    "requiredCoverage": 85,
    "enforceTypescript": true
  },
  "execution": {
    "parallel": true,
    "workers": 4,
    "retries": 2
  },
  "reporting": {
    "formats": ["json", "html"],
    "coverage": true
  }
}
```

## 🎨 Test Patterns

### CRUD Operations
```typescript
describe('User CRUD Operations', () => {
  test('CREATE - should create user successfully', async () => {
    // AI-generated test
  });

  test('READ - should retrieve user by ID', async () => {
    // AI-generated test
  });

  // UPDATE, DELETE tests...
});
```

### API Endpoints
```typescript
describe('/api/users/:id', () => {
  test('GET - returns user data', async () => {
    // AI-generated API test
  });

  test('PUT - updates user successfully', async () => {
    // AI-generated API test
  });

  // Error scenarios, validation, etc.
});
```

### Business Workflows
```typescript
test.describe('Expense Approval Workflow', () => {
  test('completes full approval process', async ({ page }) => {
    // AI-generated E2E workflow test
  });

  test('handles rejection scenarios', async ({ page }) => {
    // AI-generated error handling test
  });
});
```

### Security Tests
```typescript
test.describe('Authentication Security', () => {
  test('prevents brute force attacks', async ({ page }) => {
    // AI-generated security test
  });

  test('validates password complexity', async ({ page }) => {
    // AI-generated security test
  });
});
```

## 🔍 Code Analysis Features

### Component Analysis
- **Props & State** - Analyzes component interfaces
- **Dependencies** - Maps import relationships
- **Lifecycle** - Identifies hooks and effects
- **Accessibility** - Checks ARIA attributes

### API Analysis
- **Endpoints** - Maps all route handlers
- **Parameters** - Analyzes request/response schemas
- **Middleware** - Identifies security and validation layers
- **Error Handling** - Maps error response patterns

### Data Model Analysis
- **Schemas** - Analyzes Prisma/database schemas
- **Relationships** - Maps entity relationships
- **Validations** - Identifies constraints and rules
- **Migrations** - Tracks schema evolution

## 📊 Quality Metrics

The AI system ensures generated tests meet quality standards:

- **Test Coverage** - Minimum 85% coverage target
- **Test Quality Score** - AI-evaluated test effectiveness
- **Performance Benchmarks** - Established load testing baselines
- **Security Compliance** - OWASP Top 10 coverage
- **Accessibility Standards** - WCAG 2.1 AA compliance

## 🚀 CI/CD Integration

### GitHub Actions Example
```yaml
name: AI Test Generation
on: [push, pull_request]

jobs:
  ai-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm install

      - name: Generate AI Tests
        run: npx tsx tests/ai-test-generation/ai-test-runner.ts generate
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}

      - name: Validate Generated Tests
        run: npx tsx tests/ai-test-generation/ai-test-runner.ts validate

      - name: Run AI Tests
        run: npx tsx tests/ai-test-generation/ai-test-runner.ts run

      - name: Upload Test Results
        uses: actions/upload-artifact@v3
        with:
          name: ai-test-results
          path: test-results/ai-generated/
```

## 🧠 AI Model Selection

### GPT-4 (Recommended)
- **Best Quality** - Most comprehensive and accurate test generation
- **Advanced Reasoning** - Better understanding of complex business logic
- **Higher Cost** - More expensive API calls

### GPT-3.5-Turbo
- **Fast Generation** - Quick test creation for simpler scenarios
- **Cost Effective** - Lower API costs
- **Good Quality** - Sufficient for most test generation needs

## 🔧 Troubleshooting

### Common Issues

**API Key Issues:**
```bash
# Check API key is set
echo $OPENAI_API_KEY

# Test API connection
curl -H "Authorization: Bearer $OPENAI_API_KEY" https://api.openai.com/v1/models
```

**Test Generation Failures:**
```bash
# Check configuration
cat ai-test-config.json

# Validate TypeScript compilation
npx tsc --noEmit tests/ai-test-generation/ai-test-generator.ts

# Run with debug logging
DEBUG=ai-test:* npx tsx ai-test-runner.ts generate
```

**Test Execution Issues:**
```bash
# Validate generated tests
npx tsx ai-test-runner.ts validate

# Check test framework setup
npx vitest --version
npx playwright --version
```

### Performance Optimization

**Large Codebases:**
- Use `--patterns` to generate tests incrementally
- Focus on critical components first
- Implement caching for repeated analysis

**API Rate Limits:**
- Use GPT-3.5-turbo for faster generation
- Implement request batching
- Add retry logic with exponential backoff

## 📈 Monitoring & Analytics

### Test Quality Metrics
- **Generation Success Rate** - Percentage of successful AI generations
- **Test Execution Pass Rate** - Quality of generated tests
- **Coverage Improvement** - Impact on overall test coverage
- **Maintenance Overhead** - Effort required to maintain generated tests

### AI Learning Loop
The system learns from:
- **Test Execution Results** - Which tests pass/fail
- **Code Changes** - How the codebase evolves
- **Manual Feedback** - Developer input on test quality
- **Performance Metrics** - Test execution speed and reliability

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch
3. **Implement** your enhancement
4. **Add** comprehensive tests
5. **Submit** a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Documentation:** Check this README and inline code comments
- **Issues:** Report bugs and request features on GitHub
- **Discussions:** Join community discussions for best practices
- **Examples:** See the `examples/` directory for sample configurations

---

**Happy Testing with AI! 🚀**
