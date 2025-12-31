# Playwright Test Plan - MarketingContact Page

## Overview
Automated end-to-end test suite for the MarketingContact page using Playwright. Tests cover contact form functionality, contact information display, FAQ interactions, responsive design, accessibility, and lead generation tracking for the contact and lead capture page.

## Test Suite Structure

### File Organization
```
tests/
├── e2e/
│   ├── marketing-contact/
│   │   ├── marketing-contact.spec.ts              # Main test suite
│   │   ├── marketing-contact-form.spec.ts         # Contact form functionality
│   │   ├── marketing-contact-content.spec.ts      # Contact information verification
│   │   ├── marketing-contact-responsive.spec.ts   # Responsive design
│   │   └── marketing-contact-accessibility.spec.ts # Accessibility testing
│   └── shared/
│       ├── fixtures.ts                            # Test data
│       ├── contact-helpers.ts                     # Contact testing utilities
│       └── form-helpers.ts                        # Form testing utilities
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

## Core Test Suite (marketing-contact.spec.ts)

### Basic Page Loading Tests

#### Test: Page Loads Successfully
```typescript
test('MarketingContact page loads successfully', async ({ page }) => {
  await page.goto('/contact');

  // Verify page structure
  await expect(page.locator('h1')).toContainText('Contact');
  await expect(page.locator('[data-testid="marketing-layout"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-contact"]')).toBeVisible();
  await expect(page.locator('[data-testid="marketing-footer"]')).toBeVisible();
});
```

#### Test: SEO Meta Tags Present
```typescript
test('SEO meta tags are properly configured', async ({ page }) => {
  await page.goto('/contact');

  // Check title
  await expect(page).toHaveTitle('Contact Us - RenBooks | Get in Touch');

  // Check meta description
  const metaDescription = page.locator('meta[name="description"]');
  await expect(metaDescription).toHaveAttribute('content', /Ready to transform/);

  // Check canonical URL
  const canonical = page.locator('link[rel="canonical"]');
  await expect(canonical).toHaveAttribute('href', 'https://renbooks.com/contact');
});
```

## Contact Form Tests (marketing-contact-form.spec.ts)

### Form Display and Structure

#### Test: Contact Form Display
```typescript
test('Contact form displays correctly', async ({ page }) => {
  await page.goto('/contact');

  const contactForm = page.locator('[data-testid="contact-form"]');
  await expect(contactForm).toBeVisible();

  // Check required form fields
  await expect(contactForm.locator('[data-testid="name-input"]')).toBeVisible();
  await expect(contactForm.locator('[data-testid="email-input"]')).toBeVisible();
  await expect(contactForm.locator('[data-testid="message-input"]')).toBeVisible();
  await expect(contactForm.locator('[data-testid="submit-btn"]')).toBeVisible();
});
```

#### Test: Contact Form Validation
```typescript
test('Contact form validates input correctly', async ({ page }) => {
  await page.goto('/contact');

  const contactForm = page.locator('[data-testid="contact-form"]');

  // Try to submit empty form
  await contactForm.locator('[data-testid="submit-btn"]').click();

  // Check for validation errors
  await expect(contactForm.locator('[data-testid="name-error"]')).toBeVisible();
  await expect(contactForm.locator('[data-testid="email-error"]')).toBeVisible();

  // Fill valid data and submit
  await contactForm.locator('[data-testid="name-input"]').fill('John Doe');
  await contactForm.locator('[data-testid="email-input"]').fill('john@example.com');
  await contactForm.locator('[data-testid="message-input"]').fill('Test message');

  await contactForm.locator('[data-testid="submit-btn"]').click();

  // Verify success
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
});
```

#### Test: Contact Form Submission
```typescript
test('Contact form submits successfully', async ({ page }) => {
  await page.goto('/contact');

  const contactForm = page.locator('[data-testid="contact-form"]');

  // Fill out complete form
  await contactForm.locator('[data-testid="name-input"]').fill('Jane Smith');
  await contactForm.locator('[data-testid="email-input"]').fill('jane.smith@company.com');
  await contactForm.locator('[data-testid="company-input"]').fill('Tech Solutions Inc');
  await contactForm.locator('[data-testid="phone-input"]').fill('+1-555-0123');
  await contactForm.locator('[data-testid="inquiry-select"]').selectOption('sales');
  await contactForm.locator('[data-testid="message-input"]').fill('Interested in your bookkeeping solutions for our growing business.');

  // Submit form
  await contactForm.locator('[data-testid="submit-btn"]').click();

  // Verify submission success
  await expect(page.locator('[data-testid="success-message"], [data-testid="thank-you"]')).toBeVisible();
});
```

## Contact Content Tests (marketing-contact-content.spec.ts)

### Contact Information Display

#### Test: Contact Information Display
```typescript
test('Contact information displays accurately', async ({ page }) => {
  await page.goto('/contact');

  // Check for contact information sections
  const contactInfo = page.locator('[data-testid="contact-info"]');
  await expect(contactInfo).toBeVisible();

  // Verify specific contact details
  await expect(page.locator('text=/\\+1/')).toBeVisible(); // Phone number
  await expect(page.locator('text=/@/')).toBeVisible(); // Email address
  await expect(page.locator('text=Street| Avenue| Road')).toBeVisible(); // Address
});
```

#### Test: Business Hours Display
```typescript
test('Business hours are clearly displayed', async ({ page }) => {
  await page.goto('/contact');

  // Check for business hours information
  const businessHours = page.locator('[data-testid="business-hours"], text=/hours|Monday|Tuesday/');
  await expect(businessHours.first()).toBeVisible();

  // Verify hours format
  await expect(page.locator('text=/AM|PM|am|pm/')).toBeVisible();
});
```

#### Test: FAQ Section Functionality
```typescript
test('FAQ section works correctly', async ({ page }) => {
  await page.goto('/contact');

  const faqSection = page.locator('[data-testid="faq-section"]');
  if (await faqSection.isVisible()) {
    // Check for FAQ items
    const faqItems = faqSection.locator('[data-testid="faq-item"]');
    await expect(faqItems).toHaveCountGreaterThan(0);

    // Test FAQ expansion (if accordion)
    const firstFaq = faqItems.first();
    await firstFaq.click();

    // Verify content expansion
    const faqContent = firstFaq.locator('[data-testid="faq-content"]');
    await expect(faqContent).toBeVisible();
  }
});
```

## Responsive Design Tests

### Layout Testing

#### Test: Mobile Contact Layout
```typescript
test('Mobile contact layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/contact');

  // Verify form is mobile-friendly
  const contactForm = page.locator('[data-testid="contact-form"]');
  await expect(contactForm).toBeVisible();

  // Check form field sizing
  const nameInput = contactForm.locator('[data-testid="name-input"]');
  const inputBox = await nameInput.boundingBox();
  expect(inputBox.width).toBeGreaterThan(300); // Adequate width for mobile

  // Verify contact info stacking
  const contactInfo = page.locator('[data-testid="contact-info"]');
  await expect(contactInfo).toBeVisible();
});
```

#### Test: Desktop Contact Layout
```typescript
test('Desktop contact layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/contact');

  // Verify layout uses available space effectively
  const layout = page.locator('[data-testid="marketing-layout"]');
  await expect(layout).toHaveCSS('width', '100%');

  // Check form and contact info side-by-side if applicable
  const contactForm = page.locator('[data-testid="contact-form"]');
  const contactInfo = page.locator('[data-testid="contact-info"]');

  const formBox = await contactForm.boundingBox();
  const infoBox = await contactInfo.boundingBox();

  // On desktop, they should be reasonably aligned
  expect(Math.abs(formBox.y - infoBox.y)).toBeLessThan(100);
});
```

## Accessibility Testing

### Automated Accessibility Checks
```typescript
test('Contact page meets accessibility standards', async ({ page }) => {
  await page.goto('/contact');

  // Run axe accessibility checker
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  // Verify no critical accessibility issues
  const criticalIssues = accessibilityScanResults.violations.filter(
    violation => violation.impact === 'critical'
  );
  expect(criticalIssues).toHaveLength(0);

  // Check for reasonable number of minor issues
  const allIssues = accessibilityScanResults.violations.length;
  expect(allIssues).toBeLessThan(8); // Allow some minor issues for complex form page
});
```

### Form Accessibility Testing
```typescript
test('Contact form is fully accessible', async ({ page }) => {
  await page.goto('/contact');

  const contactForm = page.locator('[data-testid="contact-form"]');

  // Check form labels
  const nameInput = contactForm.locator('[data-testid="name-input"]');
  const nameLabel = contactForm.locator('label[for="' + await nameInput.getAttribute('id') + '"]');
  await expect(nameLabel).toBeVisible();

  // Check required field indicators
  await expect(nameInput).toHaveAttribute('required');

  // Check error message association
  await contactForm.locator('[data-testid="submit-btn"]').click();
  const nameError = contactForm.locator('[data-testid="name-error"]');
  await expect(nameError).toBeVisible();
  await expect(nameError).toHaveAttribute('aria-live', 'polite').or.toHaveAttribute('role', 'alert');
});
```

## Performance Testing

### Load Performance

#### Test: Contact Page Load Performance
```typescript
test('Contact page loads within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/contact');

  // Wait for critical contact content
  await page.waitForSelector('[data-testid="marketing-contact"]');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});
```

## Cross-Browser Compatibility

### Browser Testing

#### Test: Chrome Compatibility
```typescript
test('Contact page works correctly in Chrome', async ({ page }) => {
  await page.goto('/contact');

  // Basic functionality checks
  await expect(page.locator('[data-testid="marketing-contact"]')).toBeVisible();
  await expect(page.locator('[data-testid="contact-form"]')).toBeVisible();

  // Form check
  const contactForm = page.locator('[data-testid="contact-form"]');
  await expect(contactForm.locator('[data-testid="submit-btn"]')).toBeVisible();
});
```

## Test Data and Mocking

### Static Test Data
```typescript
// fixtures.ts
export const marketingContactTestData = {
  expectedTitle: 'Contact Us - RenBooks | Get in Touch',
  expectedMetaDescription: 'Ready to transform your bookkeeping? Contact our team to learn how RenBooks can streamline your financial operations.',
  expectedCanonical: 'https://renbooks.com/contact',
  keywords: 'contact bookkeeping, accounting support, financial software help, customer service',

  contactForm: {
    validName: 'John Doe',
    validEmail: 'john.doe@example.com',
    validCompany: 'Acme Corp',
    validPhone: '+1-555-0123',
    validInquiry: 'sales',
    validMessage: 'Interested in RenBooks for our accounting needs.'
  },

  contactInfo: {
    phone: '+1 (555) 123-4567',
    email: 'contact@renbooks.com',
    address: '123 Business St, Suite 100, Business City, BC 12345'
  }
};
```

### Contact Testing Utilities
```typescript
// contact-helpers.ts
export async function fillContactForm(page: Page, formData: any) {
  const contactForm = page.locator('[data-testid="contact-form"]');

  await contactForm.locator('[data-testid="name-input"]').fill(formData.validName);
  await contactForm.locator('[data-testid="email-input"]').fill(formData.validEmail);

  if (await contactForm.locator('[data-testid="company-input"]').isVisible()) {
    await contactForm.locator('[data-testid="company-input"]').fill(formData.validCompany);
  }

  if (await contactForm.locator('[data-testid="phone-input"]').isVisible()) {
    await contactForm.locator('[data-testid="phone-input"]').fill(formData.validPhone);
  }

  if (await contactForm.locator('[data-testid="inquiry-select"]').isVisible()) {
    await contactForm.locator('[data-testid="inquiry-select"]').selectOption(formData.validInquiry);
  }

  await contactForm.locator('[data-testid="message-input"]').fill(formData.validMessage);
}

export async function submitContactForm(page: Page) {
  const contactForm = page.locator('[data-testid="contact-form"]');
  await contactForm.locator('[data-testid="submit-btn"]').click();

  // Verify success
  await expect(page.locator('[data-testid="success-message"], [data-testid="thank-you"]')).toBeVisible();
}

export async function verifyContactInfo(page: Page, contactData: any) {
  // Check phone number
  if (contactData.phone) {
    await expect(page.locator(`text=/${contactData.phone.replace(/[()-\s]/g, '.*')}/`)).toBeVisible();
  }

  // Check email
  if (contactData.email) {
    await expect(page.locator(`text=${contactData.email}`)).toBeVisible();
  }

  // Check address elements
  if (contactData.address) {
    const addressParts = contactData.address.split(',');
    for (const part of addressParts.slice(0, 2)) { // Check first two parts
      await expect(page.locator(`text=${part.trim()}`)).toBeVisible();
    }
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
# .github/workflows/e2e-marketing-contact.yml
name: Marketing Contact E2E Tests
on:
  push:
    paths:
      - 'src/pages/MarketingContact.tsx'
      - 'src/components/marketing/**'
      - 'tests/e2e/marketing-contact/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npx playwright install
      - run: npx playwright test marketing-contact/
      - uses: actions/upload-artifact@v3
        if: always()
        with: name: marketing-contact-test-results
        path: test-results/
```

## Success Metrics

### Test Coverage Goals
- **Page Loading**: 100% successful page loads with contact form display
- **Form Functionality**: 100% contact form validation and submission work
- **Contact Information**: 100% contact details display accurately
- **Responsive Layouts**: 100% breakpoint behaviors validated
- **Accessibility**: 95% WCAG compliance achieved

### Performance Benchmarks
- **Test Execution**: < 8 minutes for full suite
- **Page Load**: < 3 seconds
- **Form Submission**: < 2 seconds for form processing
- **Content Rendering**: < 1 second for contact information display

### Quality Metrics
- **Form Success Rate**: 100% successful contact form submissions with valid data
- **Contact Accuracy**: 100% contact information verified against official sources
- **SEO Compliance**: 100% required meta tags present
- **Cross-browser Consistency**: 100% feature compatibility
- **Accessibility Score**: >90% WCAG compliance

## Maintenance Considerations

### Test Stability
- **Static Content**: High stability for current static contact implementation
- **Form Changes**: Tests need updates when contact form fields change
- **Contact Updates**: Tests may need updates when contact information changes
- **Validation Rules**: Test updates required for form validation changes

### Content Change Management
- **Contact Information Updates**: Automated detection of contact detail changes
- **Form Field Changes**: Test modifications for new or changed form fields
- **FAQ Updates**: Test adjustments for FAQ content changes
- **Business Hours Changes**: Test updates for hours and availability changes

### Future Evolution
- **Dynamic Forms**: Tests will need expansion when forms become dynamic
- **CRM Integration**: Additional tests for lead creation and CRM sync
- **Live Chat**: Tests for real-time chat functionality
- **Multi-language**: Tests for international contact page versions
