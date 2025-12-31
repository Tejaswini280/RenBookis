# Playwright Test Plan - MarketingHome Page

## Overview
Automated end-to-end test suite for the MarketingHome page using Playwright. Tests cover SEO validation, content verification, form functionality, responsive design, accessibility, and visual regression testing for the main marketing landing page.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── marketing-home/
│   │   ├── marketing-home.spec.ts              # Main test suite
│   │   ├── marketing-home-seo.spec.ts          # SEO validation
│   │   ├── marketing-home-content.spec.ts      # Content verification
│   │   ├── marketing-home-forms.spec.ts        # Form functionality
│   │   ├── marketing-home-responsive.spec.ts   # Responsive design
│   │   └── marketing-home-accessibility.spec.ts # Accessibility testing
│   └── shared/
│       ├── fixtures.ts                         # Test data
│       ├── seo-helpers.ts                      # SEO testing utilities
│       ├── form-helpers.ts                     # Form testing utilities
│       └── visual-regression.ts                # Visual testing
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

## Core Test Suite (marketing-home.spec.ts)

### Basic Page Loading Tests

#### Test: Page Loads Successfully
```typescript
test('MarketingHome page loads successfully', async ({ page }) => {
  await page.goto('/');

  // Verify page structure
  await expect(page.locator('h1')).toContainText('RenBooks');
  await expect(page.locator('text=Modern Bookkeeping Reimagined')).toBeVisible();

  // Verify main sections
  await expect(page.locator('[data-testid="hero-section"]')).toBeVisible();
  await expect(page.locator('[data-testid="features-section"]')).toBeVisible();
  await expect(page.locator('[data-testid="pricing-section"]')).toBeVisible();
  await expect(page.locator('[data-testid="about-section"]')).toBeVisible();
  await expect(page.locator('[data-testid="contact-section"]')).toBeVisible();
});
```

#### Test: SEO Meta Tags Present
```typescript
test('SEO meta tags are properly configured', async ({ page }) => {
  await page.goto('/');

  // Check title
  await expect(page).toHaveTitle('RenBooks - Modern Bookkeeping Reimagined | AI-Powered Expense Management');

  // Check meta description
  const metaDescription = page.locator('meta[name="description"]');
  await expect(metaDescription).toHaveAttribute('content', /Streamline your financial operations/);

  // Check Open Graph tags
  const ogTitle = page.locator('meta[property="og:title"]');
  await expect(ogTitle).toHaveAttribute('content', /RenBooks - Modern Bookkeeping Reimagined/);
});
```

## SEO Validation Tests (marketing-home-seo.spec.ts)

### Meta Tags and Structured Data

#### Test: Complete SEO Meta Tags
```typescript
test('All SEO meta tags are present and correct', async ({ page }) => {
  await page.goto('/');

  // Basic meta tags
  await expect(page.locator('meta[name="description"]')).toBeVisible();
  await expect(page.locator('meta[name="keywords"]')).toBeVisible();
  await expect(page.locator('meta[name="author"]')).toHaveAttribute('content', 'RenBooks');

  // Open Graph tags
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://renbooks.ai/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://renbooks.ai/og-image.jpg');

  // Twitter Card tags
  await expect(page.locator('meta[property="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  await expect(page.locator('meta[property="twitter:image"]')).toHaveAttribute('content', 'https://renbooks.ai/og-image.jpg');

  // Technical tags
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://renbooks.ai/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /width=device-width/);
});
```

#### Test: JSON-LD Structured Data
```typescript
test('JSON-LD structured data is valid', async ({ page }) => {
  await page.goto('/');

  // Check for JSON-LD script
  const jsonLdScript = page.locator('script[type="application/ld+json"]');
  await expect(jsonLdScript).toBeVisible();

  // Parse and validate structure
  const scriptContent = await jsonLdScript.textContent();
  const structuredData = JSON.parse(scriptContent);

  expect(structuredData['@context']).toBe('https://schema.org');
  expect(structuredData['@type']).toBe('SoftwareApplication');
  expect(structuredData.name).toBe('RenBooks');
  expect(structuredData.aggregateRating.ratingValue).toBe('4.9');
  expect(structuredData.aggregateRating.ratingCount).toBe('2500');
});
```

## Content Verification Tests (marketing-home-content.spec.ts)

### Marketing Components Testing

#### Test: Hero Section Content
```typescript
test('Hero section displays correctly', async ({ page }) => {
  await page.goto('/');

  const heroSection = page.locator('[data-testid="hero-section"]');

  // Verify hero content
  await expect(heroSection.locator('h1')).toContainText('RenBooks');
  await expect(heroSection).toContainText('AI-Powered Expense Management');

  // Verify CTA button
  const ctaButton = heroSection.locator('[data-testid="hero-cta"]');
  await expect(ctaButton).toBeVisible();
  await expect(ctaButton).toContainText(/Start|Get Started|Try Free/);
});
```

#### Test: Features Section Content
```typescript
test('Features section displays all features', async ({ page }) => {
  await page.goto('/');

  const featuresSection = page.locator('[data-testid="features-section"]');

  // Verify section header
  await expect(featuresSection.locator('h2')).toContainText('Features');

  // Verify multiple features are displayed
  const featureCards = featuresSection.locator('[data-testid="feature-card"]');
  await expect(featureCards).toHaveCountGreaterThan(3);

  // Verify each feature has required elements
  const firstFeature = featureCards.first();
  await expect(firstFeature.locator('[data-testid="feature-icon"]')).toBeVisible();
  await expect(firstFeature.locator('[data-testid="feature-title"]')).toBeVisible();
  await expect(firstFeature.locator('[data-testid="feature-description"]')).toBeVisible();
});
```

#### Test: Pricing Section Content
```typescript
test('Pricing section displays plans correctly', async ({ page }) => {
  await page.goto('/');

  const pricingSection = page.locator('[data-testid="pricing-section"]');

  // Verify section header
  await expect(pricingSection.locator('h2')).toContainText('Pricing');

  // Verify pricing plans
  const pricingCards = pricingSection.locator('[data-testid="pricing-card"]');
  await expect(pricingCards).toHaveCountGreaterThan(1);

  // Verify plan structure (check first plan)
  const firstPlan = pricingCards.first();
  await expect(firstPlan.locator('[data-testid="plan-name"]')).toBeVisible();
  await expect(firstPlan.locator('[data-testid="plan-price"]')).toBeVisible();
  await expect(firstPlan.locator('[data-testid="plan-features"]')).toBeVisible();
  await expect(firstPlan.locator('[data-testid="plan-cta"]')).toBeVisible();
});
```

## Form Functionality Tests (marketing-home-forms.spec.ts)

### Contact Form Testing

#### Test: Contact Form Validation
```typescript
test('Contact form validates required fields', async ({ page }) => {
  await page.goto('/');

  const contactSection = page.locator('[data-testid="contact-section"]');
  const contactForm = contactSection.locator('[data-testid="contact-form"]');

  // Try to submit empty form
  await contactForm.locator('[data-testid="submit-btn"]').click();

  // Check for validation errors
  await expect(contactForm.locator('[data-testid="name-error"]')).toBeVisible();
  await expect(contactForm.locator('[data-testid="email-error"]')).toBeVisible();

  // Fill required fields
  await contactForm.locator('[data-testid="name-input"]').fill('John Doe');
  await contactForm.locator('[data-testid="email-input"]').fill('john@example.com');

  // Submit form
  await contactForm.locator('[data-testid="submit-btn"]').click();

  // Verify success message or form submission
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
});
```

#### Test: Newsletter Signup
```typescript
test('Newsletter signup works correctly', async ({ page }) => {
  await page.goto('/');

  // Find newsletter signup (could be in footer or dedicated section)
  const newsletterForm = page.locator('[data-testid="newsletter-form"]');

  // Fill email
  await newsletterForm.locator('[data-testid="email-input"]').fill('test@example.com');

  // Submit
  await newsletterForm.locator('[data-testid="submit-btn"]').click();

  // Verify success
  await expect(page.locator('[data-testid="newsletter-success"]')).toBeVisible();
});
```

## Responsive Design Tests (marketing-home-responsive.spec.ts)

### Layout Testing

#### Test: Desktop Layout
```typescript
test('Desktop layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/');

  // Verify hero section spans full width
  const heroSection = page.locator('[data-testid="hero-section"]');
  await expect(heroSection).toHaveCSS('width', '100%');

  // Verify pricing cards are in a row
  const pricingCards = page.locator('[data-testid="pricing-card"]');
  const firstCard = pricingCards.first();
  const secondCard = pricingCards.nth(1);

  // Cards should be side by side (flex or grid layout)
  const firstRect = await firstCard.boundingBox();
  const secondRect = await secondCard.boundingBox();

  expect(firstRect.y).toBe(secondRect.y); // Same row
  expect(secondRect.x).toBeGreaterThan(firstRect.x); // Second card to the right
});
```

#### Test: Mobile Layout
```typescript
test('Mobile layout stacks correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');

  // Verify sections stack vertically
  const heroSection = page.locator('[data-testid="hero-section"]');
  const featuresSection = page.locator('[data-testid="features-section"]');
  const pricingSection = page.locator('[data-testid="pricing-section"]');

  const heroRect = await heroSection.boundingBox();
  const featuresRect = await featuresSection.boundingBox();
  const pricingRect = await pricingSection.boundingBox();

  // Sections should stack vertically
  expect(featuresRect.y).toBeGreaterThan(heroRect.y + heroRect.height);
  expect(pricingRect.y).toBeGreaterThan(featuresRect.y + featuresRect.height);

  // Verify pricing cards stack
  const pricingCards = page.locator('[data-testid="pricing-card"]');
  const firstCard = pricingCards.first();
  const secondCard = pricingCards.nth(1);

  const firstRect = await firstCard.boundingBox();
  const secondRect = await secondCard.boundingBox();

  // Cards should stack vertically on mobile
  expect(secondRect.y).toBeGreaterThan(firstRect.y + firstRect.height);
});
```

## Accessibility Testing (marketing-home-accessibility.spec.ts)

### Automated Accessibility Checks
```typescript
test('Page meets accessibility standards', async ({ page }) => {
  await page.goto('/');

  // Run axe accessibility checker
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Verify no critical accessibility issues
  const criticalIssues = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );
  expect(criticalIssues).toHaveLength(0);

  // Check for reasonable number of minor issues
  const allIssues = accessibilityScanResults.violations.length;
  expect(allIssues).toBeLessThan(10); // Allow some minor issues
});
```

### Semantic Structure Testing
```typescript
test('Semantic HTML structure is correct', async ({ page }) => {
  await page.goto('/');

  // Verify heading hierarchy
  const h1Tags = page.locator('h1');
  await expect(h1Tags).toHaveCount(1); // One main h1

  const h2Tags = page.locator('h2');
  await expect(h2Tags).toHaveCountGreaterThan(3); // Multiple sections

  // Verify form labels
  const forms = page.locator('form');
  for (const form of await forms.all()) {
    const inputs = form.locator('input[required]');
    for (const input of await inputs.all()) {
      const inputId = await input.getAttribute('id');
      const label = form.locator(`label[for="${inputId}"]`);
      await expect(label).toBeVisible();
    }
  }
});
```

## Visual Regression Testing

### Theme and Appearance

#### Test: Light Mode Appearance
```typescript
test('Light mode appearance matches baseline', async ({ page }) => {
  await page.goto('/');

  // Ensure light mode
  await page.emulateMedia({ colorScheme: 'light' });

  // Visual regression test
  await expect(page).toHaveScreenshot('marketing-home-light-mode.png', {
    fullPage: true,
    threshold: 0.1 // Allow 10% difference for dynamic content
  });
});
```

#### Test: Dark Mode Appearance
```typescript
test('Dark mode appearance matches baseline', async ({ page }) => {
  await page.goto('/');

  // Force dark mode if supported
  await page.emulateMedia({ colorScheme: 'dark' });

  // Visual regression test
  await expect(page).toHaveScreenshot('marketing-home-dark-mode.png', {
    fullPage: true,
    threshold: 0.1
  });
});
```

## Performance Testing

### Load Performance

#### Test: Page Load Performance
```typescript
test('Page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/');

  // Wait for critical content
  await page.waitForSelector('[data-testid="hero-section"]');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget

  // Check for performance issues
  const performanceEntries = await page.evaluate(() =>
    performance.getEntriesByType('navigation')
  );
  const navigationEntry = performanceEntries[0] as PerformanceNavigationTiming;

  expect(navigationEntry.loadEventEnd - navigationEntry.fetchStart).toBeLessThan(3000);
});
```

## Social Media Testing

### Open Graph Validation

#### Test: Facebook Sharing Preview
```typescript
test('Open Graph tags work for Facebook sharing', async ({ page }) => {
  await page.goto('/');

  // Check Open Graph implementation
  const ogTags = {
    type: 'website',
    url: 'https://renbooks.ai/',
    title: /RenBooks/,
    description: /AI-powered/,
    image: 'https://renbooks.ai/og-image.jpg'
  };

  for (const [property, expectedValue] of Object.entries(ogTags)) {
    const ogTag = page.locator(`meta[property="og:${property}"]`);
    if (typeof expectedValue === 'string') {
      await expect(ogTag).toHaveAttribute('content', expectedValue);
    } else {
      await expect(ogTag).toHaveAttribute('content', expectedValue);
    }
  }
});
```

## Test Data and Mocking

### Static Test Data
```typescript
// fixtures.ts
export const marketingHomeTestData = {
  expectedTitle: 'RenBooks - Modern Bookkeeping Reimagined | AI-Powered Expense Management',
  expectedMetaDescription: 'Streamline your financial operations with AI-powered expense tracking, intelligent insights, and real-time collaboration. Modern bookkeeping platform for growing businesses.',

  heroContent: {
    headline: 'RenBooks',
    subheadline: 'Modern Bookkeeping Reimagined',
    ctaText: /Start|Get Started|Try Free/
  },

  structuredData: {
    context: 'https://schema.org',
    type: 'SoftwareApplication',
    name: 'RenBooks',
    rating: '4.9',
    reviewCount: '2500'
  },

  contactForm: {
    validName: 'John Doe',
    validEmail: 'john.doe@example.com',
    validCompany: 'Acme Corp',
    validMessage: 'Interested in your bookkeeping solution'
  }
};
```

### SEO Testing Utilities
```typescript
// seo-helpers.ts
export async function validateMetaTags(page: Page) {
  const title = await page.title();
  expect(title.length).toBeGreaterThan(30);
  expect(title.length).toBeLessThan(70);

  const metaDescription = await page.locator('meta[name="description"]').getAttribute('content');
  expect(metaDescription.length).toBeGreaterThan(120);
  expect(metaDescription.length).toBeLessThan(160);

  return { title, metaDescription };
}

export async function validateStructuredData(page: Page) {
  const jsonLdScript = await page.locator('script[type="application/ld+json"]').textContent();
  const structuredData = JSON.parse(jsonLdScript);

  expect(structuredData['@context']).toBe('https://schema.org');
  expect(structuredData['@type']).toBe('SoftwareApplication');

  return structuredData;
}
```

## Test Execution Strategy

### Parallel Execution
- **Workers**: 3 parallel workers for efficient execution
- **Isolation**: Each test runs in isolated browser context
- **Test Sharding**: Distribute tests across multiple machines for CI

### CI/CD Integration
```yaml
# .github/workflows/e2e-marketing-home.yml
name: Marketing Home E2E Tests
on:
  push:
    paths:
      - 'src/pages/MarketingHome.tsx'
      - 'src/components/marketing/**'
      - 'tests/e2e/marketing-home/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npx playwright install
      - run: npx playwright test marketing-home/
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: marketing-home-test-results
          path: test-results/
```

## Success Metrics

### Test Coverage Goals
- **SEO Elements**: 100% of meta tags and structured data verified
- **Content Sections**: 100% of marketing components tested
- **Form Functionality**: 95% of form validation and submission scenarios
- **Responsive Layouts**: 100% of breakpoint behaviors validated
- **Accessibility**: 90% of WCAG guidelines verified

### Performance Benchmarks
- **Test Execution**: < 10 minutes for full suite
- **Page Load**: < 3 seconds
- **Visual Regression**: < 5 seconds per theme comparison
- **Memory Usage**: < 100MB during test execution

### Quality Metrics
- **SEO Compliance**: 100% meta tags and structured data present
- **Content Accuracy**: 100% marketing copy matches requirements
- **Form Success Rate**: >95% form submission success
- **Visual Consistency**: <1% visual regression differences
- **Accessibility Score**: >90% WCAG compliance

## Maintenance Considerations

### Test Stability
- **Static Content**: High stability for current static implementation
- **Visual Baselines**: Regular updates for design changes
- **Content Updates**: Tests need updates when marketing copy changes
- **SEO Changes**: Tests adapt to SEO optimization changes

### Content Change Management
- **Marketing Copy Updates**: Automated detection of content changes
- **A/B Testing**: Support for content variation testing
- **Internationalization**: Multi-language content testing
- **Dynamic Content**: Future API-driven content testing

### Performance Monitoring
- **Regression Detection**: Automatic detection of performance regressions
- **SEO Monitoring**: Search ranking and visibility tracking
- **Conversion Tracking**: Marketing effectiveness measurement
- **User Experience**: Real user monitoring and feedback

## Future Enhancement Testing

### Dynamic Content Testing (Future)
```typescript
test('Dynamic marketing content loads correctly', async ({ page }) => {
  // Future test when API integration is added
  await mockMarketingContentAPI(page, {
    heroHeadline: 'New Dynamic Headline',
    features: [/* dynamic features */]
  });

  await page.goto('/');

  await expect(page.locator('[data-testid="hero-headline"]')).toContainText('New Dynamic Headline');
});
```

### A/B Testing Validation (Future)
```typescript
test('A/B testing variants display correctly', async ({ page }) => {
  // Future test when A/B testing is implemented
  await setABTestVariant(page, 'variant_a');

  await page.goto('/');

  await expect(page.locator('[data-testid="hero-cta"]')).toContainText('Variant A Button Text');
});
```

### Lead Generation Testing (Future)
```typescript
test('Lead generation integrates with CRM', async ({ page }) => {
  // Future test when CRM integration is added
  await mockCRMAPI(page);

  await page.goto('/');

  // Fill and submit contact form
  await fillContactForm(page, testData.contactForm);
  await submitContactForm(page);

  // Verify CRM API was called
  const crmRequest = await page.waitForRequest(req =>
    req.url().includes('/api/leads') && req.method() === 'POST'
  );

  const requestData = crmRequest.postDataJSON();
  expect(requestData.email).toBe(testData.contactForm.validEmail);
});
```

This comprehensive test plan ensures the MarketingHome page maintains high quality, effective marketing performance, and excellent user experience across all supported platforms and devices.
