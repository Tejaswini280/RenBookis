# Playwright Test Plan - MarketingFeatures Page

## Overview
Automated end-to-end test suite for the MarketingFeatures page using Playwright. Tests cover feature display, demo request functionality, content verification, responsive design, accessibility, and user interaction tracking for the product features showcase page.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── marketing-features/
│   │   ├── marketing-features.spec.ts              # Main test suite
│   │   ├── marketing-features-content.spec.ts      # Feature content verification
│   │   ├── marketing-features-demo.spec.ts         # Demo request functionality
│   │   ├── marketing-features-responsive.spec.ts   # Responsive design
│   │   └── marketing-features-accessibility.spec.ts # Accessibility testing
│   └── shared/
│       ├── fixtures.ts                             # Test data
│       ├── feature-helpers.ts                      # Feature testing utilities
│       └── demo-helpers.ts                         # Demo request utilities
```

## Test Configuration

### Playwright Config
```typescript
export default defineConfig({
  testDir: './tests/e2e',
  retries: 2,
  workers: 3,

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
  ],
});
```

## Core Test Suite (marketing-features.spec.ts)

### Basic Page Loading Tests

#### Test: Page Loads Successfully
```typescript
test('MarketingFeatures page loads successfully', async ({ page }) => {
  await page.goto('/features');

  // Verify page structure
  await expect(page.locator('h1')).toContainText('Features');
  await expect(page.locator('[data-testid="marketing-layout"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-features"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-footer"]')).toBeVisible();
});
```

#### Test: SEO Meta Tags Present
```typescript
test('SEO meta tags are properly configured', async ({ page }) => {
  await page.goto('/features');

  // Check title
  await expect(page).toHaveTitle('Features - RenBooks | AI-Powered Bookkeeping Solutions');

  // Check meta description
  const metaDescription = page.locator('meta[name="description"]');
  await expect(metaDescription).toHaveAttribute('content', /Discover powerful features/);

  // Check canonical URL
  const canonical = page.locator('link[rel="canonical"]');
  await expect(canonical).toHaveAttribute('href', 'https://renbooks.com/features');
});
```

## Content Verification Tests (marketing-features-content.spec.ts)

### Feature Display Testing

#### Test: Feature Categories Display
```typescript
test('Feature categories display correctly', async ({ page }) => {
  await page.goto('/features');

  const featuresSection = page.locator('[data-testid="features-section"]');

  // Verify categories are present
  const categories = featuresSection.locator('[data-testid="feature-category"]');
  await expect(categories).toHaveCountGreaterThan(1);

  // Verify category labels
  await expect(categories.first()).toBeVisible();
  await expect(categories.first()).toContainText(/[A-Za-z]/); // Has text content
});
```

#### Test: Individual Feature Cards
```typescript
test('Feature cards display complete information', async ({ page }) => {
  await page.goto('/features');

  const featureCards = page.locator('[data-testid="feature-card"]');
  await expect(featureCards).toHaveCountGreaterThan(3);

  // Check first feature card structure
  const firstCard = featureCards.first();
  await expect(firstCard.locator('[data-testid="feature-title"]')).toBeVisible();
  await expect(firstCard.locator('[data-testid="feature-description"]')).toBeVisible();
  await expect(firstCard.locator('[data-testid="feature-icon"]')).toBeVisible();
});
```

#### Test: Feature Screenshots
```typescript
test('Feature screenshots load properly', async ({ page }) => {
  await page.goto('/features');

  const screenshots = page.locator('[data-testid="feature-screenshot"]');
  if (await screenshots.count() > 0) {
    // Check first screenshot
    const firstScreenshot = screenshots.first();
    await expect(firstScreenshot).toBeVisible();

    // Verify image loads
    const img = firstScreenshot.locator('img');
    if (await img.isVisible()) {
      await expect(img).toHaveAttribute('src');
      await expect(img).toHaveAttribute('alt');
    }
  }
});
```

## Demo Request Tests (marketing-features-demo.spec.ts)

### Demo Form Functionality

#### Test: Demo Request Form Display
```typescript
test('Demo request form displays correctly', async ({ page }) => {
  await page.goto('/features');

  const demoForm = page.locator('[data-testid="demo-request-form"]');
  await expect(demoForm).toBeVisible();

  // Check required form fields
  await expect(demoForm.locator('[data-testid="name-input"]')).toBeVisible();
  await expect(demoForm.locator('[data-testid="email-input"]')).toBeVisible();
  await expect(demoForm.locator('[data-testid="submit-btn"]')).toBeVisible();
});
```

#### Test: Demo Request Submission
```typescript
test('Demo request form submits successfully', async ({ page }) => {
  await page.goto('/features');

  const demoForm = page.locator('[data-testid="demo-request-form"]');

  // Fill form
  await demoForm.locator('[data-testid="name-input"]').fill('John Doe');
  await demoForm.locator('[data-testid="email-input"]').fill('john@example.com');
  await demoForm.locator('[data-testid="company-input"]').fill('Acme Corp');

  // Submit form
  await demoForm.locator('[data-testid="submit-btn"]').click();

  // Verify success
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
});
```

#### Test: Demo Form Validation
```typescript
test('Demo request form validates input', async ({ page }) => {
  await page.goto('/features');

  const demoForm = page.locator('[data-testid="demo-request-form"]');

  // Try to submit empty form
  await demoForm.locator('[data-testid="submit-btn"]').click();

  // Check for validation errors
  await expect(demoForm.locator('[data-testid="name-error"]')).toBeVisible();
  await expect(demoForm.locator('[data-testid="email-error"]')).toBeVisible();

  // Fill valid data
  await demoForm.locator('[data-testid="name-input"]').fill('John Doe');
  await demoForm.locator('[data-testid="email-input"]').fill('john@example.com');

  // Submit - should work now
  await demoForm.locator('[data-testid="submit-btn"]').click();
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
});
```

## Responsive Design Tests (marketing-features-responsive.spec.ts)

### Layout Testing

#### Test: Desktop Feature Grid
```typescript
test('Desktop displays features in grid layout', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/features');

  const featureCards = page.locator('[data-testid="feature-card"]');
  const firstCard = featureCards.first();
  const secondCard = featureCards.nth(1);

  // On desktop, cards should be side by side
  const firstBox = await firstCard.boundingBox();
  const secondBox = await secondCard.boundingBox();

  expect(Math.abs(firstBox.y - secondBox.y)).toBeLessThan(50); // Same row
  expect(secondBox.x).toBeGreaterThan(firstBox.x); // Second card to the right
});
```

#### Test: Mobile Feature Stack
```typescript
test('Mobile displays features in single column', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/features');

  const featureCards = page.locator('[data-testid="feature-card"]');
  const firstCard = featureCards.first();
  const secondCard = featureCards.nth(1);

  // On mobile, cards should stack vertically
  const firstBox = await firstCard.boundingBox();
  const secondBox = await secondCard.boundingBox();

  expect(secondBox.y).toBeGreaterThan(firstBox.y + firstBox.height); // Second card below first
});
```

## Accessibility Testing (marketing-features-accessibility.spec.ts)

### Automated Accessibility Checks
```typescript
test('Features page meets accessibility standards', async ({ page }) => {
  await page.goto('/features');

  // Run axe accessibility checker
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Verify no critical accessibility issues
  const criticalIssues = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );
  expect(criticalIssues).toHaveLength(0);

  // Check for reasonable number of minor issues
  const allIssues = accessibilityScanResults.violations.length;
  expect(allIssues).toBeLessThan(8); // Allow some minor issues for complex page
});
```

### Feature Content Accessibility
```typescript
test('Feature content is accessible', async ({ page }) => {
  await page.goto('/features');

  // Check feature cards have proper structure
  const featureCards = page.locator('[data-testid="feature-card"]');
  const firstCard = featureCards.first();

  // Verify heading structure
  await expect(firstCard.locator('h3, h4')).toHaveCountGreaterThan(0);

  // Check for alt text on images
  const images = firstCard.locator('img');
  for (const img of await images.all()) {
    await expect(img).toHaveAttribute('alt');
  }

  // Verify descriptive text
  await expect(firstCard.locator('[data-testid="feature-description"]')).toBeVisible();
});
```

## Performance Testing

### Load Performance

#### Test: Features Page Load Performance
```typescript
test('Features page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/features');

  // Wait for critical content
  await page.waitForSelector('[data-testid="marketing-features"]');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});
```

## Feature Interaction Testing

### Feature Engagement

#### Test: Feature Card Interactions
```typescript
test('Feature cards respond to user interactions', async ({ page }) => {
  await page.goto('/features');

  const featureCards = page.locator('[data-testid="feature-card"]');
  const firstCard = featureCards.first();

  // Check initial state
  await expect(firstCard).toBeVisible();

  // Test hover interaction (if implemented)
  await firstCard.hover();
  // Verify hover state if applicable

  // Test click interaction (if cards are clickable)
  if (await firstCard.locator('a, button').isVisible()) {
    await firstCard.click();
    // Verify click behavior
  }
});
```

## Cross-Browser Compatibility

### Browser Testing

#### Test: Chrome Compatibility
```typescript
test('Features page works correctly in Chrome', async ({ page }) => {
  await page.goto('/features');

  // Basic functionality checks
  await expect(page.locator('[data-testid="marketing-features"]')).toBeVisible();
  await expect(page.locator('[data-testid="feature-card"]')).toHaveCountGreaterThan(0);

  // Demo form check
  const demoForm = page.locator('[data-testid="demo-request-form"]');
  if (await demoForm.isVisible()) {
    await expect(demoForm.locator('[data-testid="submit-btn"]')).toBeVisible();
  }
});
```

## Test Data and Mocking

### Static Test Data
```typescript
// fixtures.ts
export const marketingFeaturesTestData = {
  expectedTitle: 'Features - RenBooks | AI-Powered Bookkeeping Solutions',
  expectedMetaDescription: 'Discover powerful features including AI-powered expense tracking, real-time analytics, automated workflows, and comprehensive financial insights.',
  expectedCanonical: 'https://renbooks.com/features',
  keywords: 'expense tracking, AI bookkeeping, financial analytics, automated workflows, real-time insights',

  demoForm: {
    validName: 'Jane Smith',
    validEmail: 'jane.smith@company.com',
    validCompany: 'Tech Solutions Inc',
    validMessage: 'Interested in AI expense tracking features'
  },

  featureChecks: {
    minFeatureCount: 5,
    requiredElements: ['title', 'description', 'icon'],
    categories: ['expense_tracking', 'analytics', 'automation', 'reporting']
  }
};
```

### Feature Testing Utilities
```typescript
// feature-helpers.ts
export async function validateFeatureCard(page: Page, cardLocator: Locator) {
  // Check required elements
  await expect(cardLocator.locator('[data-testid="feature-title"]')).toBeVisible();
  await expect(cardLocator.locator('[data-testid="feature-description"]')).toBeVisible();
  await expect(cardLocator.locator('[data-testid="feature-icon"]')).toBeVisible();

  // Check content quality
  const title = await cardLocator.locator('[data-testid="feature-title"]').textContent();
  expect(title.length).toBeGreaterThan(3);
  expect(title.length).toBeLessThan(50);

  const description = await cardLocator.locator('[data-testid="feature-description"]').textContent();
  expect(description.length).toBeGreaterThan(20);
  expect(description.length).toBeLessThan(200);
}

export async function validateFeatureGrid(page: Page) {
  const featureCards = page.locator('[data-testid="feature-card"]');
  const cardCount = await featureCards.count();
  expect(cardCount).toBeGreaterThan(3);

  // Validate each card
  for (let i = 0; i < Math.min(cardCount, 5); i++) {
    await validateFeatureCard(page, featureCards.nth(i));
  }
}
```

### Demo Request Utilities
```typescript
// demo-helpers.ts
export async function fillDemoForm(page: Page, formData: any) {
  const demoForm = page.locator('[data-testid="demo-request-form"]');

  await demoForm.locator('[data-testid="name-input"]').fill(formData.validName);
  await demoForm.locator('[data-testid="email-input"]').fill(formData.validEmail);

  if (await demoForm.locator('[data-testid="company-input"]').isVisible()) {
    await demoForm.locator('[data-testid="company-input"]').fill(formData.validCompany);
  }

  if (await demoForm.locator('[data-testid="message-input"]').isVisible()) {
    await demoForm.locator('[data-testid="message-input"]').fill(formData.validMessage);
  }
}

export async function submitDemoForm(page: Page) {
  const demoForm = page.locator('[data-testid="demo-request-form"]');
  await demoForm.locator('[data-testid="submit-btn"]').click();

  // Wait for success message or redirect
  await expect(page.locator('[data-testid="success-message"], [data-testid="thank-you"]')).toBeVisible();
}
```

## Test Execution Strategy

### Parallel Execution
- **Workers**: 3 parallel workers for efficient execution
- **Isolation**: Each test runs in isolated browser context
- **Test Sharding**: Distribute tests across multiple machines for CI

### CI/CD Integration
```yaml
# .github/workflows/e2e-marketing-features.yml
name: Marketing Features E2E Tests
on:
  push:
    paths:
      - 'src/pages/MarketingFeatures.tsx'
      - 'src/components/marketing/**'
      - 'tests/e2e/marketing-features/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npx playwright install
      - run: npx playwright test marketing-features/
      - uses: actions/upload-artifact@v3
        if: always()
        with: name: marketing-features-test-results
          path: test-results/
```

## Success Metrics

### Test Coverage Goals
- **Page Loading**: 100% successful page loads with all features
- **Feature Display**: 100% feature cards render with complete information
- **Demo Functionality**: 100% demo request form validation and submission
- **Responsive Layouts**: 100% breakpoint behaviors validated
- **Accessibility**: 95% WCAG compliance achieved

### Performance Benchmarks
- **Test Execution**: < 8 minutes for full suite
- **Page Load**: < 3 seconds
- **Feature Rendering**: < 1 second for feature grid display
- **Demo Submission**: < 2 seconds for form processing

### Quality Metrics
- **Feature Accuracy**: 100% feature descriptions match product capabilities
- **Demo Success Rate**: >95% successful demo request submissions
- **SEO Compliance**: 100% required meta tags present
- **Cross-browser Consistency**: 100% feature compatibility
- **Accessibility Score**: >85% WCAG compliance

## Maintenance Considerations

### Test Stability
- **Static Content**: High stability for current static implementation
- **Feature Updates**: Tests may need updates when features are added/changed
- **Form Changes**: Demo form modifications require test updates
- **Screenshot Updates**: Visual regression tests need screenshot updates

### Content Change Management
- **Feature Additions**: Automated detection of new features for test updates
- **Content Updates**: Version control for feature descriptions and screenshots
- **Category Changes**: Test updates required for feature categorization changes
- **Demo Form Changes**: Test modifications for form field changes

### Future Evolution
- **Dynamic Features**: Tests will need expansion when features become dynamic
- **Personalization**: Additional tests for user-specific feature recommendations
- **A/B Testing**: Tests for different feature presentation variations
- **Advanced Interactions**: Tests for interactive feature demonstrations
