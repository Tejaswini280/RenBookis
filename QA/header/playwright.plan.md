# Header Component Playwright E2E Test Plan

## Overview
**Test Framework**: Playwright with TypeScript
**Test File**: `tests/e2e/header.spec.ts`
**Page Object**: `HeaderPage` class for reusable header interactions
**Test Coverage**: Complete header functionality across all user roles
**Security Focus**: Authentication state management and role-based access control
**Performance Focus**: Header load times and interaction responsiveness

## Test Architecture

### Page Object Model
```typescript
// HeaderPage class structure
class HeaderPage {
  // Core navigation and authentication
  async goto(): Promise<void>
  async loginAsUser(userType: 'employee' | 'manager' | 'admin' | 'superadmin'): Promise<void>
  async logout(): Promise<void>
  async waitForHeaderLoad(): Promise<void>
  async verifyAuthenticatedState(): Promise<void>

  // Search functionality
  async openGlobalSearch(): Promise<void>
  async performSearch(query: string): Promise<void>
  async selectSearchResult(index: number): Promise<void>
  async closeGlobalSearch(): Promise<void>
  async verifySearchDisabled(): Promise<void>
  async useSearchShortcut(): Promise<void>

  // Company switching (SuperAdmin)
  async switchToCompany(companyName: string): Promise<void>
  async verifyCompanySwitcherVisible(): Promise<void>
  async verifyCompanySwitcherHidden(): Promise<void>
  async getCurrentCompany(): Promise<string>

  // Work session management
  async clockIn(): Promise<void>
  async clockOut(): Promise<void>
  async verifyClockedInStatus(): Promise<void>
  async verifyClockedOutStatus(): Promise<void>
  async getSessionDuration(): Promise<string>
  async verifyIdleWarning(): Promise<void>

  // Notifications
  async openNotifications(): Promise<void>
  async closeNotifications(): Promise<void>
  async verifyNotificationBadge(): Promise<void>
  async verifyNotificationContent(): Promise<void>

  // User profile management
  async openUserDropdown(): Promise<void>
  async closeUserDropdown(): Promise<void>
  async openProfileModal(): Promise<void>
  async updateProfile(profileData: ProfileData): Promise<void>
  async changePassword(currentPassword: string, newPassword: string): Promise<void>
  async setupMFA(): Promise<void>
  async closeProfileModal(): Promise<void>

  // Theme management
  async selectTheme(theme: 'default' | 'RedAIssa'): Promise<void>
  async toggleThemeMode(): Promise<void>
  async verifyThemeApplied(theme: string): Promise<void>

  // Mobile interactions
  async toggleMobileMenu(): Promise<void>
  async openMobileSearch(): Promise<void>
  async verifyMobileLayout(): Promise<void>

  // Utility methods
  async verifyApiHealthIndicator(): Promise<void>
  async waitForLoadingStates(): Promise<void>
  async verifyErrorMessage(message: string): Promise<void>
  async verifySuccessMessage(message: string): Promise<void>
}
```

## Test Scenarios

### 1. Authentication and Header Initialization
**Test Case**: `header-authentication-flow.spec.ts`
```typescript
test('should properly initialize header for authenticated users', async ({ page }) => {
  const headerPage = new HeaderPage(page);

  // Test different user roles
  const userRoles = ['employee', 'manager', 'admin', 'superadmin'] as const;

  for (const role of userRoles) {
    await headerPage.loginAsUser(role);
    await headerPage.waitForHeaderLoad();

    // Verify common authenticated features
    await headerPage.verifyAuthenticatedState();

    // Verify role-specific features
    if (role === 'superadmin') {
      await headerPage.verifyCompanySwitcherVisible();
    } else {
      await headerPage.verifyCompanySwitcherHidden();
    }

    if (['admin', 'superadmin'].includes(role)) {
      await headerPage.verifyApiHealthIndicator();
    }

    await headerPage.logout();
  }
});
```

### 2. Global Search Functionality
**Test Case**: `header-global-search.spec.ts`
```typescript
test('should provide comprehensive search experience', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Test search button access
  await headerPage.openGlobalSearch();
  await expect(page.locator('.global-search-modal')).toBeVisible();

  // Test keyboard shortcut
  await page.keyboard.press('Escape'); // Close modal
  await headerPage.useSearchShortcut();
  await expect(page.locator('.global-search-modal')).toBeVisible();

  // Test search functionality
  await headerPage.performSearch('office supplies');
  await expect(page.locator('.search-results')).toBeVisible();

  // Test result interaction
  await headerPage.selectSearchResult(0);
  await expect(page).toHaveURL(/\/expenses/); // Verify navigation

  await headerPage.closeGlobalSearch();
});

test('should handle search feature flag', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Disable search feature
  await page.evaluate(() => {
    localStorage.setItem('renbooks_search_enabled', 'false');
  });

  await page.reload();
  await headerPage.verifySearchDisabled();

  // Re-enable search
  await page.evaluate(() => {
    localStorage.setItem('renbooks_search_enabled', 'true');
  });

  await page.reload();
  await headerPage.openGlobalSearch(); // Should work now
});
```

### 3. Work Session Management
**Test Case**: `header-work-sessions.spec.ts`
```typescript
test('should manage work sessions end-to-end', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Verify initial off-duty state
  await headerPage.verifyClockedOutStatus();

  // Clock in
  await headerPage.clockIn();
  await headerPage.verifyClockedInStatus();

  // Verify timer starts
  const initialDuration = await headerPage.getSessionDuration();
  expect(initialDuration).toMatch(/\d{2}:\d{2}:\d{2}/);

  // Wait a moment and verify timer updates
  await page.waitForTimeout(2000);
  const updatedDuration = await headerPage.getSessionDuration();
  expect(updatedDuration).not.toBe(initialDuration);

  // Clock out
  await headerPage.clockOut();
  await headerPage.verifyClockedOutStatus();
});

test('should handle session conflicts', async ({ page, browser }) => {
  // Create multiple sessions to simulate conflict
  const headerPage1 = new HeaderPage(page);
  const context2 = await browser.newContext();
  const page2 = await context2.newPage();
  const headerPage2 = new HeaderPage(page2);

  await headerPage1.loginAsUser('employee');
  await headerPage2.loginAsUser('employee'); // Same user, different session

  // Trigger conflict resolution
  await expect(page.locator('.session-conflict-modal')).toBeVisible();

  // Resolve conflict
  await page.locator('.resolve-conflict-btn').click();
  await expect(page.locator('.session-conflict-modal')).not.toBeVisible();
});
```

### 4. Company Switching (SuperAdmin)
**Test Case**: `header-company-switching.spec.ts`
```typescript
test('should allow SuperAdmin company switching', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('superadmin');

  const initialCompany = await headerPage.getCurrentCompany();

  // Switch to different company
  await headerPage.switchToCompany('Global Solutions Ltd');

  // Verify switching message
  await expect(page.locator('.switching-message')).toBeVisible();

  // Wait for reload and verify new company
  await page.waitForLoadState('networkidle');
  const newCompany = await headerPage.getCurrentCompany();
  expect(newCompany).toBe('Global Solutions Ltd');
  expect(newCompany).not.toBe(initialCompany);
});

test('should restrict company switching to SuperAdmin', async ({ page }) => {
  const userRoles = ['employee', 'manager', 'admin'] as const;

  for (const role of userRoles) {
    const headerPage = new HeaderPage(page);
    await headerPage.loginAsUser(role);
    await headerPage.verifyCompanySwitcherHidden();
    await headerPage.logout();
  }
});
```

### 5. Profile Management
**Test Case**: `header-profile-management.spec.ts`
```typescript
test('should manage user profiles comprehensively', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Open profile modal
  await headerPage.openUserDropdown();
  await page.locator('button:has-text("Profile Settings")').click();
  await expect(page.locator('.profile-modal')).toBeVisible();

  // Update profile information
  const profileData = {
    name: 'John Updated',
    phone: '+1987654321',
    designation: 'Senior Engineer'
  };

  await headerPage.updateProfile(profileData);
  await headerPage.verifySuccessMessage('Profile saved successfully');

  // Test password change
  await page.locator('.profile-tab-password').click();
  await headerPage.changePassword('oldpassword123', 'newpassword123');
  await headerPage.verifySuccessMessage('Password changed successfully');

  // Test MFA setup (if available)
  await page.locator('.profile-tab-mfa').click();
  await headerPage.setupMFA();
  await headerPage.verifySuccessMessage('MFA enabled successfully');

  await headerPage.closeProfileModal();
});
```

### 6. Theme Management
**Test Case**: `header-theme-management.spec.ts`
```typescript
test('should manage themes and appearance', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Test theme selection
  await headerPage.openUserDropdown();
  await headerPage.selectTheme('RedAIssa');
  await headerPage.verifyThemeApplied('RedAIssa');

  // Test theme mode toggle
  await headerPage.toggleThemeMode();
  await headerPage.verifyThemeApplied('dark');

  // Test theme persistence
  await page.reload();
  await headerPage.verifyThemeApplied('dark');

  // Test theme combination
  await headerPage.selectTheme('RedAIssa');
  await headerPage.verifyThemeApplied('RedAIssa-dark');
});
```

### 7. Mobile Responsiveness
**Test Case**: `header-mobile-responsiveness.spec.ts`
```typescript
test('should work correctly on mobile devices', async ({ page }) => {
  // Set mobile viewport
  await page.setViewportSize({ width: 375, height: 667 });

  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Verify mobile layout
  await headerPage.verifyMobileLayout();

  // Test mobile menu
  await headerPage.toggleMobileMenu();
  await expect(page.locator('.mobile-menu')).toBeVisible();

  // Test mobile search
  await headerPage.openMobileSearch();
  await expect(page.locator('.mobile-search-modal')).toBeVisible();

  // Test mobile work session
  await headerPage.clockIn();
  await expect(page.locator('.mobile-timer-badge')).toBeVisible();

  // Test touch interactions
  const clockButton = page.locator('.mobile-clock-btn');
  await clockButton.tap(); // Mobile tap instead of click
});
```

### 8. Error Handling and Recovery
**Test Case**: `header-error-handling.spec.ts`
```typescript
test('should handle errors gracefully', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Test network error during profile update
  await page.route('**/api/users/me', route => {
    route.fulfill({ status: 500, body: JSON.stringify({ error: 'Server error' }) });
  });

  await headerPage.openProfileModal();
  await headerPage.updateProfile({ name: 'Test Name' });
  await headerPage.verifyErrorMessage('Failed to save profile');

  // Test authentication error
  await page.route('**/api/sessions/start', route => {
    route.fulfill({ status: 401, body: JSON.stringify({ error: 'Unauthorized' }) });
  });

  await headerPage.clockIn();
  await headerPage.verifyErrorMessage('Failed to clock in');

  // Test offline functionality
  await page.context().setOffline(true);
  await headerPage.clockIn();
  await headerPage.verifySuccessMessage('Clocked in offline');
});
```

### 9. Performance Testing
**Test Case**: `header-performance-testing.spec.ts`
```typescript
test('should perform well under various conditions', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Measure initial load time
  const startTime = Date.now();
  await headerPage.waitForHeaderLoad();
  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(2000); // 2 second limit

  // Measure search performance
  const searchStart = Date.now();
  await headerPage.openGlobalSearch();
  await headerPage.performSearch('test query');
  const searchTime = Date.now() - searchStart;
  expect(searchTime).toBeLessThan(1000); // 1 second limit

  // Measure theme switching
  const themeStart = Date.now();
  await headerPage.selectTheme('RedAIssa');
  const themeTime = Date.now() - themeStart;
  expect(themeTime).toBeLessThan(500); // 500ms limit

  // Test memory usage (if available)
  const memoryInfo = await page.evaluate(() => {
    // @ts-ignore
    return performance.memory ?
      {
        used: performance.memory.usedJSHeapSize,
        total: performance.memory.totalJSHeapSize
      } : null;
  });

  if (memoryInfo) {
    // Memory usage should not exceed reasonable limits
    expect(memoryInfo.used).toBeLessThan(50 * 1024 * 1024); // 50MB limit
  }
});
```

### 10. Accessibility Testing
**Test Case**: `header-accessibility-testing.spec.ts`
```typescript
test('should meet accessibility standards', async ({ page }) => {
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Run axe-core accessibility scan
  const accessibilityScan = await new AxeBuilder({ page }).analyze();
  expect(accessibilityScan.violations).toEqual([]);

  // Test keyboard navigation
  await page.keyboard.press('Tab');
  let focusedElement = await page.evaluate(() => document.activeElement?.tagName);
  expect(focusedElement).toBe('BUTTON'); // First focusable element

  // Test global search shortcut
  await page.keyboard.press('Meta+k'); // Cmd+K on Mac
  await expect(page.locator('.global-search-modal')).toBeVisible();

  // Test screen reader support
  const searchButton = page.locator('[aria-label="Search"]');
  await expect(searchButton).toHaveAttribute('aria-label', 'Search');

  // Test focus management
  await headerPage.openProfileModal();
  const firstInput = page.locator('input').first();
  await expect(firstInput).toBeFocused();

  // Test color contrast (programmatic check would be ideal)
  // For now, verify theme classes are applied correctly
  await headerPage.selectTheme('RedAIssa');
  const header = page.locator('header');
  await expect(header).toHaveClass(/RedAIssa/);
});
```

### 11. Security Testing
**Test Case**: `header-security-testing.spec.ts`
```typescript
test('should maintain security boundaries', async ({ page }) => {
  const headerPage = new HeaderPage(page);

  // Test role-based feature access
  const roles = ['employee', 'manager', 'admin', 'superadmin'] as const;

  for (const role of roles) {
    await headerPage.loginAsUser(role);

    // Verify SuperAdmin-only features
    if (role === 'superadmin') {
      await headerPage.verifyCompanySwitcherVisible();
    } else {
      await headerPage.verifyCompanySwitcherHidden();
    }

    // Verify Admin-only features
    if (['admin', 'superadmin'].includes(role)) {
      await headerPage.verifyApiHealthIndicator();
    }

    await headerPage.logout();
  }
});

test('should prevent unauthorized API access', async ({ page }) => {
  // Test that header doesn't make unauthorized API calls
  const headerPage = new HeaderPage(page);
  await headerPage.loginAsUser('employee');

  // Attempt SuperAdmin-only operation
  const companySwitcher = page.locator('.company-switcher');
  await expect(companySwitcher).not.toBeVisible();

  // Verify no unauthorized API calls were made
  const requests = [];
  page.on('request', request => {
    if (request.url().includes('/superadmin/')) {
      requests.push(request.url());
    }
  });

  // Trigger some actions that shouldn't make SuperAdmin calls
  await headerPage.openGlobalSearch();
  await headerPage.performSearch('test');

  expect(requests.length).toBe(0); // No SuperAdmin API calls should be made
});
```

## Test Configuration

### Playwright Config Additions
```javascript
// playwright.config.ts additions for header tests
projects: [
  {
    name: 'header-tests',
    testDir: './tests/e2e',
    testMatch: 'header.spec.ts',
    use: {
      ...devices['Desktop Chrome'],
      baseURL: process.env.BASE_URL || 'http://localhost:5173',
      storageState: undefined // We'll handle authentication in tests
    }
  },
  {
    name: 'header-mobile',
    testDir: './tests/e2e',
    testMatch: 'header-mobile.spec.ts',
    use: {
      ...devices['iPhone 12'],
      baseURL: process.env.BASE_URL || 'http://localhost:5173'
    }
  },
  {
    name: 'header-accessibility',
    testDir: './tests/e2e',
    testMatch: 'header-accessibility.spec.ts',
    use: {
      ...devices['Desktop Chrome'],
      baseURL: process.env.BASE_URL || 'http://localhost:5173'
    }
  }
]
```

### Test Data Setup
```typescript
// test-data/header-seed.ts
export const headerTestData = {
  users: {
    employee: {
      email: 'john.doe@techcorp.com',
      password: 'Employee123!',
      role: 'Employee',
      expectedFeatures: ['search', 'profile', 'sessions']
    },
    manager: {
      email: 'jane.manager@techcorp.com',
      password: 'Manager123!',
      role: 'Manager',
      expectedFeatures: ['search', 'profile', 'sessions', 'team-management']
    },
    admin: {
      email: 'admin@techcorp.com',
      password: 'Admin123!',
      role: 'Admin',
      expectedFeatures: ['search', 'profile', 'sessions', 'api-health']
    },
    superadmin: {
      email: 'superadmin@renbooks.com',
      password: 'SuperAdmin123!',
      role: 'SuperAdmin',
      expectedFeatures: ['search', 'profile', 'sessions', 'api-health', 'company-switching']
    }
  },
  companies: [
    {
      id: 'comp_123',
      name: 'TechCorp Inc',
      userCount: 25,
      industry: 'Technology'
    },
    {
      id: 'comp_456',
      name: 'Global Solutions Ltd',
      userCount: 15,
      industry: 'Consulting'
    }
  ],
  searchData: {
    expenses: [
      { id: 'exp_1', description: 'Office Supplies', amount: 150.00 },
      { id: 'exp_2', description: 'Software License', amount: 299.99 }
    ],
    employees: [
      { id: 'emp_1', name: 'John Doe', email: 'john.doe@techcorp.com' },
      { id: 'emp_2', name: 'Jane Smith', email: 'jane.smith@techcorp.com' }
    ]
  },
  themeConfigurations: {
    default: { primaryColor: '#3B82F6', background: 'white' },
    redAissa: { primaryColor: '#E50914', background: 'custom' },
    dark: { primaryColor: '#3B82F6', background: 'dark' }
  }
};
```

## Test Execution Strategy

### Parallel Execution
- **Desktop Tests**: Run in parallel across multiple browser instances
- **Mobile Tests**: Sequential execution due to viewport-specific requirements
- **Accessibility Tests**: Sequential execution for axe-core scanning
- **Security Tests**: Sequential execution for proper authentication flow testing

### CI/CD Integration
```yaml
# .github/workflows/header-tests.yml
name: Header E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run db:seed:header-test
      - run: npx playwright install
      - run: npx playwright test header.spec.ts --project=header-tests
      - run: npx playwright test header-accessibility.spec.ts --project=header-accessibility
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: header-test-results
          path: test-results/
```

### Success Criteria

### Test Coverage Goals
- **Functional Coverage**: 100% header feature coverage across all user roles
- **Browser Coverage**: Chrome, Firefox, Safari, Edge compatibility
- **Device Coverage**: Desktop and mobile responsive testing
- **Security Coverage**: 100% role-based access control validation
- **Accessibility Coverage**: WCAG AA compliance for all header interactions

### Quality Gates
- **Zero Security Vulnerabilities**: All role-based access controls enforced
- **Performance Standards**: Header operations complete within 2 seconds
- **Cross-browser Consistency**: No browser-specific header functionality gaps
- **Accessibility Compliance**: Zero axe-core violations for header interactions
- **Authentication Integrity**: Header state correctly reflects authentication status

### Regression Prevention
- **Automated Test Suite**: Complete header test suite runs on every deployment
- **Authentication Testing**: Login/logout flows validated on every build
- **Role-based Testing**: Permission boundaries tested across all user roles
- **Visual Regression**: Header appearance tested across themes and viewports
- **Performance Monitoring**: Automated performance regression detection for header operations

The Playwright test implementation provides comprehensive end-to-end coverage of the Header component, ensuring secure, reliable, and accessible navigation functionality across all user roles and device types with thorough validation of authentication, permissions, and user experience flows.
