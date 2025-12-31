# Playwright Test Plan - MarketingAbout Page

## Overview
Automated end-to-end test suite for the MarketingAbout page using Playwright. Tests cover page loading, content verification, SEO validation, responsive design, accessibility, and component integration for the company about page.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── marketing-about/
│   │   ├── marketing-about.spec.ts              # Main test suite
│   │   ├── marketing-about-content.spec.ts      # Content verification
│   │   ├── marketing-about-seo.spec.ts          # SEO validation
│   │   ├── marketing-about-responsive.spec.ts   # Responsive design
│   │   └── marketing-about-accessibility.spec.ts # Accessibility testing
│   └── shared/
│       ├── fixtures.ts                          # Test data
│       ├── seo-helpers.ts                       # SEO testing utilities
│       └── content-helpers.ts                   # Content verification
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

## Core Test Suite (marketing-about.spec.ts)

### Basic Page Loading Tests

#### Test: Page Loads Successfully
```typescript
test('MarketingAbout page loads successfully', async ({ page }) => {
  await page.goto('/about');

  // Verify page structure
  await expect(page.locator('h1')).toContainText('About');
  await expect(page.locator('[data-testid="marketing-layout"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-about"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-footer"]')).toBeVisible();
});
```

#### Test: SEO Meta Tags Present
```typescript
test('SEO meta tags are properly configured', async ({ page }) => {
  await page.goto('/about');

  // Check title
  await expect(page).toHaveTitle('About RenBooks - Modern Bookkeeping Reimagined');

  // Check meta description
  const metaDescription = page.locator('meta[name="description"]');
  await expect(metaDescription).toHaveAttribute('content', /Learn about RenBooks/);

  // Check canonical URL
  const canonical = page.locator('link[rel="canonical"]');
  await expect(canonical).toHaveAttribute('href', 'https://renbooks.com/about');
});
```

## Content Verification Tests (marketing-about-content.spec.ts)

### About Content Display

#### Test: Company Information Display
```typescript
test('Company information displays correctly', async ({ page }) => {
  await page.goto('/about');

  const aboutSection = page.locator('[data-testid="marketing-about"]');

  // Verify company content is present
  await expect(aboutSection).toContainText('RenBooks');
  await expect(aboutSection).toContainText('mission');

  // Verify content structure
  await expect(aboutSection.locator('h2, h3')).toHaveCountGreaterThan(1);
  await expect(aboutSection.locator('p')).toHaveCountGreaterThan(3);
});
```

#### Test: Layout Integration
```typescript
test('MarketingLayout and Footer integrate correctly', async ({ page }) => {
  await page.goto('/about');

  // Verify layout wrapper
  await expect(page.locator('[data-testid="marketing-layout"]')).toBeVisible();

  // Verify navigation (if present in layout)
  const navigation = page.locator('[data-testid="marketing-nav"]');
  if (await navigation.isVisible()) {
    await expect(navigation.locator('a')).toHaveCountGreaterThan(1);
  }

  // Verify footer
  const footer = page.locator('[data-testid="marketing-footer"]');
  await expect(footer).toBeVisible();
  await expect(footer).toContainText('©'); // Copyright or similar
});
```

## SEO Validation Tests (marketing-about-seo.spec.ts)

### Meta Tags and Technical SEO

#### Test: Complete SEO Meta Tags
```typescript
test('All SEO meta tags are present and correct', async ({ page }) => {
  await page.goto('/about');

  // Basic meta tags
  await expect(page.locator('meta[name="description"]')).toBeVisible();
  await expect(page.locator('meta[name="keywords"]')).toBeVisible();

  // Canonical URL
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://renbooks.com/about');

  // Viewport and technical tags
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /width=device-width/);
});
```

#### Test: Title and Description Optimization
```typescript
test('Title and description are SEO optimized', async ({ page }) => {
  await page.goto('/about');

  const title = await page.title();
  expect(title.length).toBeGreaterThan(30);
  expect(title.length).toBeLessThan(70);
  expect(title).toContain('About RenBooks');

  const metaDescription = await page.locator('meta[name="description"]').getAttribute('content');
  expect(metaDescription.length).toBeGreaterThan(120);
  expect(metaDescription.length).toBeLessThan(160);
  expect(metaDescription).toContain('RenBooks');
});
```

## Responsive Design Tests (marketing-about-responsive.spec.ts)

### Layout Testing

#### Test: Desktop Layout
```typescript
test('Desktop layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/about');

  // Verify layout fills screen appropriately
  const layout = page.locator('[data-testid="marketing-layout"]');
  await expect(layout).toHaveCSS('width', '100%');

  // Verify content is readable
  const aboutContent = page.locator('[data-testid="marketing-about"]');
  const fontSize = await aboutContent.evaluate(el => window.getComputedStyle(el).fontSize);
  expect(parseInt(fontSize)).toBeGreaterThan(14); // Readable font size
});
```

#### Test: Mobile Layout
```typescript
test('Mobile layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/about');

  // Verify single column layout
  const aboutSection = page.locator('[data-testid="marketing-about"]');
  await expect(aboutSection).toHaveCSS('width', '100%');

  // Verify footer is accessible
  const footer = page.locator('[data-testid="marketing-footer"]');
  await expect(footer).toBeVisible();

  // Check if footer is at bottom (may require scrolling)
  const footerRect = await footer.boundingBox();
  const viewportHeight = 667;
  expect(footerRect.y).toBeGreaterThan(viewportHeight - 100); // Footer should be near bottom
});
```

## Accessibility Testing (marketing-about-accessibility.spec.ts)

### Automated Accessibility Checks
```typescript
test('Page meets accessibility standards', async ({ page }) => {
  await page.goto('/about');

  // Run axe accessibility checker
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Verify no critical accessibility issues
  const criticalIssues = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );
  expect(criticalIssues).toHaveLength(0);

  // Check for reasonable number of minor issues
  const allIssues = accessibilityScanResults.violations.length;
  expect(allIssues).toBeLessThan(5); // Very few issues expected for simple page
});
```

### Semantic Structure Testing
```typescript
test('Semantic HTML structure is correct', async ({ page }) => {
  await page.goto('/about');

  // Verify heading hierarchy
  const h1Tags = page.locator('h1');
  await expect(h1Tags).toHaveCount(1); // One main h1

  // Verify content has proper structure
  const aboutSection = page.locator('[data-testid="marketing-about"]');
  const headings = aboutSection.locator('h1, h2, h3, h4, h5, h6');
  await expect(headings).toHaveCountGreaterThan(1); // Multiple headings for structure

  // Verify paragraphs exist for content
  const paragraphs = aboutSection.locator('p');
  await expect(paragraphs).toHaveCountGreaterThan(3); // Substantial content
});
```

## Performance Testing

### Load Performance

#### Test: Page Load Performance
```typescript
test('Page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/about');

  // Wait for critical content
  await page.waitForSelector('[data-testid="marketing-about"]');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});
```

## Content Accuracy Testing

### Company Information Verification

#### Test: Content Accuracy
```typescript
test('Company information is accurate and current', async ({ page }) => {
  await page.goto('/about');

  const aboutSection = page.locator('[data-testid="marketing-about"]');

  // Verify RenBooks name appears
  await expect(aboutSection).toContainText('RenBooks');

  // Verify professional content (check for basic company indicators)
  const content = await aboutSection.textContent();
  expect(content.length).toBeGreaterThan(500); // Substantial content
  expect(content).toMatch(/(mission|vision|team|company)/i); // Company-focused content
});
```

## Cross-Browser Compatibility

### Browser Testing

#### Test: Chrome Compatibility
```typescript
test('Page works correctly in Chrome', async ({ page }) => {
  await page.goto('/about');

  // Basic functionality checks
  await expect(page.locator('[data-testid="marketing-about"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-footer"]')).toBeVisible();

  // SEO checks
  await expect(page).toHaveTitle(/About RenBooks/);
});
```

#### Test: Firefox Compatibility
```typescript
test('Page works correctly in Firefox', async ({ page }) => {
  await page.goto('/about');

  // Consistent behavior with Chrome
  await expect(page.locator('[data-testid="marketing-about"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-footer"]')).toBeVisible();
});
```

## Test Data and Mocking

### Static Test Data
```typescript
// fixtures.ts
export const marketingAboutTestData = {
  expectedTitle: 'About RenBooks - Modern Bookkeeping Reimagined',
  expectedMetaDescription: 'Learn about RenBooks\' mission to revolutionize bookkeeping with AI-powered automation, real-time insights, and modern financial management.',
  expectedCanonical: 'https://renbooks.com/about',
  keywords: 'bookkeeping, accounting software, financial management, AI automation, business finance',

  contentChecks: {
    companyName: 'RenBooks',
    minContentLength: 500,
    requiredTerms: ['mission', 'vision', 'team', 'company']
  }
};
```

### SEO Testing Utilities
```typescript
// seo-helpers.ts
export async function validateAboutPageSEO(page: Page) {
  // Title validation
  const title = await page.title();
  expect(title).toContain('About RenBooks');
  expect(title.length).toBeGreaterThan(30);

  // Meta description validation
  const metaDesc = await page.locator('meta[name="description"]').getAttribute('content');
  expect(metaDesc).toContain('RenBooks');
  expect(metaDesc.length).toBeGreaterThan(120);

  // Canonical URL validation
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(canonical).toBe('https://renbooks.com/about');

  return { title, metaDesc, canonical };
}
```

## Test Execution Strategy

### Parallel Execution
- **Workers**: 3 parallel workers for efficient execution
- **Isolation**: Each test runs in isolated browser context
- **Test Sharding**: Distribute tests across multiple machines for CI

### CI/CD Integration
```yaml
# .github/workflows/e2e-marketing-about.yml
name: Marketing About E2E Tests
on:
  push:
    paths:
      - 'src/pages/MarketingAbout.tsx'
      - 'src/components/marketing/**'
      - 'tests/e2e/marketing-about/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npx playwright install
      - run: npx playwright test marketing-about/
      - uses: actions/upload-artifact@v3
        if: always()
        with: name: marketing-about-test-results
          path: test-results/
```

## Success Metrics

### Test Coverage Goals
- **Page Loading**: 100% successful page loads
- **SEO Elements**: 100% meta tags and canonical URLs verified
- **Content Display**: 100% company information display verified
- **Responsive Layouts**: 100% breakpoint behaviors validated
- **Accessibility**: 95% WCAG compliance achieved

### Performance Benchmarks
- **Test Execution**: < 6 minutes for full suite
- **Page Load**: < 3 seconds
- **SEO Validation**: < 2 seconds per test
- **Content Verification**: < 1 second per test

### Quality Metrics
- **SEO Compliance**: 100% required meta tags present
- **Content Accuracy**: 100% verified company information
- **Accessibility Score**: >90% WCAG compliance
- **Cross-browser Consistency**: 100% feature compatibility

## Maintenance Considerations

### Test Stability
- **Static Content**: High stability for current static implementation
- **SEO Updates**: Tests need updates when meta tags change
- **Content Updates**: Tests may need updates when about content changes
- **Component Changes**: Marketing component updates may affect test selectors

### Content Change Management
- **About Content Updates**: Automated detection of content changes
- **SEO Meta Updates**: Version control for meta tag changes
- **Component Refactoring**: Test selector updates for component changes
- **Brand Updates**: Visual regression updates for brand changes

### Future Evolution
- **Dynamic Content**: Tests will need expansion when API integration is added
- **Team Member Updates**: Additional tests for dynamic team information
- **Achievement Updates**: Tests for dynamic company achievement display
- **News Integration**: Tests for company news and press release features
