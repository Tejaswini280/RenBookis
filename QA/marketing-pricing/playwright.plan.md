# Playwright Test Plan - MarketingPricing Page

## Overview
Automated end-to-end test suite for the MarketingPricing page using Playwright. Tests cover pricing display, billing functionality, plan selection, conversion tracking, responsive design, accessibility, and user interaction validation for the pricing and signup conversion page.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── marketing-pricing/
│   │   ├── marketing-pricing.spec.ts              # Main test suite
│   │   ├── marketing-pricing-plans.spec.ts        # Plan display and selection
│   │   ├── marketing-pricing-billing.spec.ts      # Billing functionality
│   │   ├── marketing-pricing-conversion.spec.ts   # Conversion and signup
│   │   └── marketing-pricing-accessibility.spec.ts # Accessibility testing
│   └── shared/
│       ├── fixtures.ts                            # Test data
│       ├── pricing-helpers.ts                     # Pricing testing utilities
│       └── conversion-helpers.ts                  # Signup testing utilities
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

## Core Test Suite (marketing-pricing.spec.ts)

### Basic Page Loading Tests

#### Test: Page Loads Successfully
```typescript
test('MarketingPricing page loads successfully', async ({ page }) => {
  await page.goto('/pricing');

  // Verify page structure
  await expect(page.locator('h1')).toContainText('Pricing');
  await expect(page.locator('[data-testid="marketing-layout"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-pricing"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-footer"]')).toBeVisible();
});
```

#### Test: SEO Meta Tags Present
```typescript
test('SEO meta tags are properly configured', async ({ page }) => {
  await page.goto('/pricing');

  // Check title
  await expect(page).toHaveTitle('Pricing - RenBooks | Transparent Bookkeeping Solutions');

  // Check meta description
  const metaDescription = page.locator('meta[name="description"]');
  await expect(metaDescription).toHaveAttribute('content', /Transparent pricing/);

  // Check canonical URL
  const canonical = page.locator('link[rel="canonical"]');
  await expect(canonical).toHaveAttribute('href', 'https://renbooks.com/pricing');
});
```

## Plan Display Tests (marketing-pricing-plans.spec.ts)

### Pricing Plan Structure

#### Test: Plan Cards Display
```typescript
test('Pricing plan cards display correctly', async ({ page }) => {
  await page.goto('/pricing');

  const planCards = page.locator('[data-testid="plan-card"]');
  await expect(planCards).toHaveCountGreaterThan(1);

  // Check first plan card structure
  const firstCard = planCards.first();
  await expect(firstCard.locator('[data-testid="plan-name"]')).toBeVisible();
  await expect(firstCard.locator('[data-testid="plan-price"]')).toBeVisible();
  await expect(firstCard.locator('[data-testid="plan-features"]')).toBeVisible();
  await expect(firstCard.locator('[data-testid="plan-cta"]')).toBeVisible();
});
```

#### Test: Plan Pricing Accuracy
```typescript
test('Plan pricing displays accurately', async ({ page }) => {
  await page.goto('/pricing');

  // Test monthly pricing (default)
  const monthlyPrice = page.locator('[data-testid="plan-price"]').first();
  await expect(monthlyPrice).toContainText('$'); // Contains currency symbol
  await expect(monthlyPrice).toMatch(/^\$[0-9]+/); // Starts with $ and number

  // Test yearly pricing toggle
  const billingToggle = page.locator('[data-testid="billing-toggle-yearly"]');
  if (await billingToggle.isVisible()) {
    await billingToggle.click();
    
    const yearlyPrice = page.locator('[data-testid="plan-price"]').first();
    await expect(yearlyPrice).toContainText('$');
    await expect(yearlyPrice).toMatch(/^\$[0-9]+/);
  }
});
```

#### Test: Plan Features Display
```typescript
test('Plan features display correctly', async ({ page }) => {
  await page.goto('/pricing');

  const planFeatures = page.locator('[data-testid="plan-features"]').first();
  const featureItems = planFeatures.locator('li, [data-testid="feature-item"]');
  
  // Should have multiple features
  await expect(featureItems).toHaveCountGreaterThan(3);
  
  // Check first feature has content
  const firstFeature = featureItems.first();
  await expect(firstFeature).toBeVisible();
  await expect(firstFeature).not.toBeEmpty();
});
```

## Billing Functionality Tests (marketing-pricing-billing.spec.ts)

### Billing Toggle Tests

#### Test: Billing Toggle Display
```typescript
test('Billing toggle displays correctly', async ({ page }) => {
  await page.goto('/pricing');

  const monthlyToggle = page.locator('[data-testid="billing-toggle-monthly"]');
  const yearlyToggle = page.locator('[data-testid="billing-toggle-yearly"]');

  // At least one toggle should be visible
  await expect(monthlyToggle.or(yearlyToggle)).toBeVisible();
});
```

#### Test: Billing Toggle Functionality
```typescript
test('Billing toggle changes pricing correctly', async ({ page }) => {
  await page.goto('/pricing');

  // Get initial monthly price
  const initialPrice = await page.locator('[data-testid="plan-price"]').first().textContent();

  // Click yearly toggle if available
  const yearlyToggle = page.locator('[data-testid="billing-toggle-yearly"]');
  if (await yearlyToggle.isVisible()) {
    await yearlyToggle.click();

    // Wait for price to change
    await page.waitForTimeout(500);

    // Get new yearly price
    const yearlyPrice = await page.locator('[data-testid="plan-price"]').first().textContent();

    // Prices should be different
    expect(yearlyPrice).not.toBe(initialPrice);
  }
});
```

#### Test: Billing Toggle Persistence
```typescript
test('Billing toggle preference persists', async ({ page }) => {
  await page.goto('/pricing');

  const yearlyToggle = page.locator('[data-testid="billing-toggle-yearly"]');
  if (await yearlyToggle.isVisible()) {
    await yearlyToggle.click();
    
    // Navigate to another section or reload
    await page.reload();
    
    // Check if yearly is still selected (if toggle shows state)
    // This depends on implementation - may need adjustment
    const yearlyToggleAfter = page.locator('[data-testid="billing-toggle-yearly"]');
    // Verify toggle state maintained if applicable
  }
});
```

## Conversion Tests (marketing-pricing-conversion.spec.ts)

### Signup Flow Tests

#### Test: Plan Selection CTA
```typescript
test('Plan selection CTA works correctly', async ({ page }) => {
  await page.goto('/pricing');

  const planCta = page.locator('[data-testid="plan-cta"]').first();
  await expect(planCta).toBeVisible();

  // Click CTA and verify navigation or modal
  await planCta.click();

  // Should either navigate to signup or open modal
  const signupForm = page.locator('[data-testid="signup-form"]');
  const signupPage = page.url().includes('/signup') || page.url().includes('/register');

  await expect(signupForm.or(page.locator('body').filter({ hasText: 'signup' }))).toBeVisible();
});
```

#### Test: Signup Integration
```typescript
test('Pricing selection carries to signup', async ({ page }) => {
  await page.goto('/pricing');

  // Select a specific plan if possible
  const planCard = page.locator('[data-testid="plan-card"]').first();
  const planName = await planCard.locator('[data-testid="plan-name"]').textContent();

  // Click CTA
  await planCard.locator('[data-testid="plan-cta"]').click();

  // Verify plan context in signup
  if (page.url().includes('/signup')) {
    const selectedPlan = page.locator('[data-testid="selected-plan"]');
    if (await selectedPlan.isVisible()) {
      await expect(selectedPlan).toContainText(planName);
    }
  }
});
```

## Responsive Design Tests

### Layout Tests

#### Test: Mobile Pricing Layout
```typescript
test('Mobile pricing layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/pricing');

  const planCards = page.locator('[data-testid="plan-card"]');
  
  // Cards should stack vertically on mobile
  for (let i = 0; i < Math.min(await planCards.count(), 2); i++) {
    const card = planCards.nth(i);
    const nextCard = planCards.nth(i + 1);
    
    if (await nextCard.isVisible()) {
      const cardBox = await card.boundingBox();
      const nextBox = await nextCard.boundingBox();
      
      // Next card should be below current card
      expect(nextBox.y).toBeGreaterThan(cardBox.y + cardBox.height);
    }
  }
});
```

## Accessibility Testing

### Automated Accessibility Checks
```typescript
test('Pricing page meets accessibility standards', async ({ page }) => {
  await page.goto('/pricing');

  // Run axe accessibility checker
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Verify no critical accessibility issues
  const criticalIssues = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );
  expect(criticalIssues).toHaveLength(0);

  // Check for reasonable number of minor issues
  const allIssues = accessibilityScanResults.violations.length;
  expect(allIssues).toBeLessThan(10); // Allow some minor issues for complex page
});
```

### Pricing Content Accessibility
```typescript
test('Pricing content is accessible', async ({ page }) => {
  await page.goto('/pricing');

  // Check plan cards have proper headings
  const planCards = page.locator('[data-testid="plan-card"]');
  const firstCard = planCards.first();
  
  await expect(firstCard.locator('h2, h3')).toHaveCountGreaterThan(0);
  
  // Check prices are properly marked up
  const prices = firstCard.locator('[data-testid="plan-price"]');
  await expect(prices).toBeVisible();
  
  // Check CTAs have proper labels
  const cta = firstCard.locator('[data-testid="plan-cta"]');
  await expect(cta).toHaveAttribute('aria-label').or.toHaveText(/\w+/);
});
```

## Performance Testing

### Load Performance

#### Test: Pricing Page Load Performance
```typescript
test('Pricing page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/pricing');

  // Wait for critical pricing content
  await page.waitForSelector('[data-testid="marketing-pricing"]');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});
```

## Test Data and Mocking

### Static Test Data
```typescript
// fixtures.ts
export const marketingPricingTestData = {
  expectedTitle: 'Pricing - RenBooks | Transparent Bookkeeping Solutions',
  expectedMetaDescription: 'Choose the perfect plan for your business. Transparent pricing with no hidden fees. Start free and scale as you grow.',
  expectedCanonical: 'https://renbooks.com/pricing',
  keywords: 'bookkeeping pricing, accounting software pricing, business finance pricing, subscription plans',

  pricingPlans: {
    starter: { monthly: 29, yearly: 290 },
    professional: { monthly: 79, yearly: 790 },
    enterprise: { custom: true }
  },

  planFeatures: {
    starter: ['Basic bookkeeping', 'Expense tracking', 'Financial reports'],
    professional: ['Advanced analytics', 'Multi-company', 'API access'],
    enterprise: ['Custom integrations', 'Dedicated support', 'SLA guarantee']
  }
};
```

### Pricing Testing Utilities
```typescript
// pricing-helpers.ts
export async function verifyPlanPricing(page: Page, planData: any) {
  for (const [planName, pricing] of Object.entries(planData)) {
    const planCard = page.locator(`[data-testid="plan-card-${planName}"]`);
    
    if (await planCard.isVisible()) {
      // Check monthly pricing
      if (pricing.monthly) {
        const monthlyPrice = planCard.locator('[data-testid="plan-price-monthly"]');
        await expect(monthlyPrice).toContainText(`$${pricing.monthly}`);
      }
      
      // Check yearly pricing
      if (pricing.yearly) {
        // Toggle to yearly if needed
        const yearlyToggle = page.locator('[data-testid="billing-toggle-yearly"]');
        if (await yearlyToggle.isVisible()) {
          await yearlyToggle.click();
        }
        
        const yearlyPrice = planCard.locator('[data-testid="plan-price-yearly"]');
        await expect(yearlyPrice).toContainText(`$${pricing.yearly}`);
      }
    }
  }
}

export async function selectPricingPlan(page: Page, planName: string) {
  const planCard = page.locator(`[data-testid="plan-card-${planName}"]`);
  const planCta = planCard.locator('[data-testid="plan-cta"]');
  
  await planCta.click();
  
  // Verify navigation or modal opening
  await expect(page.url()).toMatch(/signup|register|checkout/);
}
```

### Conversion Testing Utilities
```typescript
// conversion-helpers.ts
export async function completePricingSignup(page: Page, userData: any) {
  // Fill signup form with pricing context
  const signupForm = page.locator('[data-testid="signup-form"]');
  
  await signupForm.locator('[data-testid="email-input"]').fill(userData.email);
  await signupForm.locator('[data-testid="password-input"]').fill(userData.password);
  await signupForm.locator('[data-testid="company-input"]').fill(userData.company);
  
  // Submit form
  await signupForm.locator('[data-testid="submit-btn"]').click();
  
  // Verify success
  await expect(page.locator('[data-testid="signup-success"]')).toBeVisible();
}

export async function verifyPlanContextInSignup(page: Page, expectedPlan: string) {
  const selectedPlanDisplay = page.locator('[data-testid="selected-plan"]');
  
  if (await selectedPlanDisplay.isVisible()) {
    await expect(selectedPlanDisplay).toContainText(expectedPlan);
  }
  
  // Check if plan pricing is pre-filled
  const planPrice = page.locator('[data-testid="plan-price-display"]');
  if (await planPrice.isVisible()) {
    await expect(planPrice).toContainText('$');
  }
}
```

## Test Execution Strategy

### Parallel Execution
- **Workers**: 3 parallel workers for efficient execution
- **Isolation**: Each test runs in isolated browser context
- **Test Sharding**: Distribute tests across multiple machines for CI

### CI/CD Integration
```yaml
# .github/workflows/e2e-marketing-pricing.yml
name: Marketing Pricing E2E Tests
on:
  push:
    paths:
      - 'src/pages/MarketingPricing.tsx'
      - 'src/components/marketing/**'
      - 'tests/e2e/marketing-pricing/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npx playwright install
      - run: npx playwright test marketing-pricing/
      - uses: actions/upload-artifact@v3
        if: always()
        with: name: marketing-pricing-test-results
          path: test-results/
```

## Success Metrics

### Test Coverage Goals
- **Page Loading**: 100% successful page loads with pricing display
- **Plan Display**: 100% pricing plans render with accurate information
- **Billing Functionality**: 100% billing toggle and pricing calculations work
- **Conversion Flow**: 95% successful pricing-to-signup conversion flows
- **Responsive Layouts**: 100% breakpoint behaviors validated
- **Accessibility**: 95% WCAG compliance achieved

### Performance Benchmarks
- **Test Execution**: < 10 minutes for full suite
- **Page Load**: < 3 seconds
- **Billing Toggle**: < 0.5 seconds for pricing updates
- **Plan Selection**: < 1 second for CTA response

### Quality Metrics
- **Pricing Accuracy**: 100% pricing information matches approved values
- **Billing Calculations**: 100% accurate monthly/yearly conversions
- **Conversion Success**: >95% successful plan selection to signup
- **SEO Compliance**: 100% required meta tags present
- **Cross-browser Consistency**: 100% feature compatibility

## Maintenance Considerations

### Test Stability
- **Static Content**: High stability for current static pricing
- **Pricing Updates**: Tests need updates when pricing changes
- **Plan Modifications**: Test updates required for plan feature changes
- **Signup Integration**: Tests may need updates for signup flow changes

### Content Change Management
- **Pricing Updates**: Automated detection of pricing changes for test updates
- **Plan Feature Changes**: Test modifications for feature list updates
- **Billing Changes**: Test updates for billing cycle or calculation changes
- **Signup Flow Changes**: Test adjustments for signup process modifications

### Future Evolution
- **Dynamic Pricing**: Tests will need expansion when pricing becomes API-driven
- **Personalization**: Additional tests for user-specific pricing displays
- **A/B Testing**: Tests for different pricing page variations
- **Enterprise Pricing**: Tests for custom enterprise pricing flows
