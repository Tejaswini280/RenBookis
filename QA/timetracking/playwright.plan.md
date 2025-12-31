# TimeTracking Page Playwright E2E Automation Framework

## Overview
Comprehensive Playwright implementation for time tracking testing, covering live timer operations, manual entry workflows, approval processes, AI-powered suggestions, project integration, and enterprise reporting. The framework uses Page Object Model with specialized components for real-time features, multi-user scenarios, and complex time management workflows.

## Framework Architecture

### Directory Structure
```
tests/
├── e2e/
│   ├── timetracking/
│   │   ├── timer.spec.ts                     # Live timer functionality
│   │   ├── time-entry.spec.ts                # Manual entry workflows
│   │   ├── approval-workflow.spec.ts         # Approval and rejection
│   │   ├── ai-suggestions.spec.ts            # AI-powered features
│   │   ├── project-tracking.spec.ts          # Project time allocation
│   │   ├── reporting-analytics.spec.ts       # Reports and analytics
│   │   ├── bulk-operations.spec.ts           # Bulk time management
│   │   ├── real-time-sync.spec.ts            # Live synchronization
│   │   ├── mobile-experience.spec.ts         # Mobile responsiveness
│   │   ├── accessibility.spec.ts             # A11y compliance
│   │   └── performance.spec.ts               # Performance benchmarks
│   └── global-setup.ts                       # Authentication & data setup
├── page-objects/
│   ├── pages/
│   │   ├── TimeTrackingPage.ts               # Main time tracking page
│   │   ├── TimeEntryFormPage.ts              # Manual entry form
│   │   ├── TimerComponent.ts                 # Live timer controls
│   │   ├── ApprovalQueuePage.ts              # Approval management
│   │   ├── TimeReportsPage.ts                # Reporting interface
│   │   └── SuggestionsPanel.ts               # AI suggestions
│   ├── components/
│   │   ├── TimeEntryCard.ts                  # Individual entry display
│   │   ├── TimeEntryTable.ts                 # Table view component
│   │   ├── BulkActions.ts                    # Bulk operation controls
│   │   ├── ProjectSelector.ts                # Project association
│   │   ├── DateTimePickers.ts                # Date/time selection
│   │   └── StatusIndicators.ts               # Approval status display
│   └── base/
│       ├── BasePage.ts                       # Common page functionality
│       └── BaseComponent.ts                  # Common component functionality
├── utils/
│   ├── test-data.ts                          # Test data factories
│   ├── api-helpers.ts                        # API testing utilities
│   ├── db-helpers.ts                         # Database setup/cleanup
│   ├── auth-helpers.ts                       # Authentication utilities
│   ├── timer-helpers.ts                      # Timer testing utilities
│   └── time-helpers.ts                       # Time tracking test utilities
└── playwright.config.ts                      # Playwright configuration
```

## Page Object Model Implementation

### BasePage.ts - Common Functionality
```typescript
export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // Navigation
  async goto(path: string): Promise<void> {
    await this.page.goto(path);
    await this.waitForLoad();
  }

  async waitForLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  // Common time tracking helpers
  async selectTimeEntryByDescription(description: string): Promise<void> {
    await this.click(`[data-testid="time-entry"]:has-text("${description}")`);
  }

  async verifyTimeEntryExists(description: string, hours: number): Promise<void> {
    const entry = this.page.locator(`[data-testid="time-entry"]:has-text("${description}")`);
    await expect(entry).toBeVisible();
    await expect(entry.locator('[data-testid="entry-hours"]')).toContainText(hours.toFixed(2));
  }

  async waitForTimerUpdate(expectedTime: string, timeout = 10000): Promise<void> {
    await this.page.waitForFunction(
      (time) => document.querySelector('[data-testid="timer-display"]')?.textContent?.includes(time),
      expectedTime,
      { timeout }
    );
  }

  async waitForRealtimeUpdate(entryDescription: string, timeout = 5000): Promise<void> {
    await this.page.waitForFunction(
      (desc) => document.body.textContent?.includes(desc),
      entryDescription,
      { timeout }
    );
  }

  // Assertions
  async expectTimerRunning(): Promise<void> {
    await expect(this.page.locator('[data-testid="timer-status"]')).toContainText('Running');
  }

  async expectTimerPaused(): Promise<void> {
    await expect(this.page.locator('[data-testid="timer-status"]')).toContainText('Paused');
  }

  async expectTimeEntryApproved(description: string): Promise<void> {
    const entry = this.page.locator(`[data-testid="time-entry"]:has-text("${description}")`);
    await expect(entry.locator('[data-testid="approval-badge"]')).toContainText('Approved');
  }
}
```

### TimeTrackingPage.ts - Main Time Tracking Page
```typescript
export class TimeTrackingPage extends BasePage {
  // Page selectors
  private readonly timerDisplay = '[data-testid="timer-display"]';
  private readonly timerDescription = '[data-testid="timer-description"]';
  private readonly timerProject = '[data-testid="timer-project"]';
  private readonly startTimerBtn = '[data-testid="start-timer"]';
  private readonly pauseTimerBtn = '[data-testid="pause-timer"]';
  private readonly stopTimerBtn = '[data-testid="stop-timer"]';
  private readonly addEntryBtn = '[data-testid="add-time-entry"]';
  private readonly timeEntriesTable = '[data-testid="time-entries-table"]';
  private readonly approvalQueue = '[data-testid="approval-queue"]';
  private readonly suggestionsPanel = '[data-testid="suggestions-panel"]';

  // Navigation
  async navigateToTimeTracking(): Promise<void> {
    await this.goto('/app/timetracking');
    await this.expectVisible(this.timerDisplay);
  }

  // Timer operations
  async startTimer(description: string, projectId?: string): Promise<void> {
    // Ensure description is provided
    if (!description.trim()) {
      throw new Error('Timer description is required');
    }

    await this.fill(this.timerDescription, description);

    if (projectId) {
      await this.selectOption(this.timerProject, projectId);
    }

    await this.click(this.startTimerBtn);
    await this.expectTimerRunning();
  }

  async pauseTimer(): Promise<void> {
    await this.click(this.pauseTimerBtn);
    await this.expectTimerPaused();
  }

  async stopTimer(): Promise<void> {
    await this.click(this.stopTimerBtn);

    // Wait for time entry creation
    await this.page.waitForSelector('[data-testid="time-entry"]', { timeout: 10000 });

    // Verify timer reset
    await expect(this.page.locator(this.timerDisplay)).toContainText('00:00:00');
    await expect(this.page.locator('[data-testid="timer-status"]')).toContainText('Stopped');
  }

  async getTimerDisplay(): Promise<string> {
    return await this.page.locator(this.timerDisplay).textContent() || '';
  }

  async waitForTimerToReach(targetTime: string): Promise<void> {
    await this.waitForTimerUpdate(targetTime, 60000); // Wait up to 1 minute
  }

  // Manual entry operations
  async createManualEntry(entryData: TimeEntryData): Promise<void> {
    await this.click(this.addEntryBtn);

    const formPage = new TimeEntryFormPage(this.page);
    await formPage.fillTimeEntryForm(entryData);
    await formPage.submitForm();

    await this.expectToast('Time entry created successfully');
    await this.waitForRealtimeUpdate(entryData.description);
  }

  async editTimeEntry(originalDescription: string, updates: Partial<TimeEntryData>): Promise<void> {
    await this.selectTimeEntryByDescription(originalDescription);
    await this.click(`[data-testid="edit-time-entry"]`);

    const formPage = new TimeEntryFormPage(this.page);
    await formPage.updateTimeEntryForm(updates);
    await formPage.submitForm();

    await this.expectToast('Time entry updated successfully');
  }

  async deleteTimeEntry(description: string): Promise<void> {
    await this.selectTimeEntryByDescription(description);
    await this.click(`[data-testid="delete-time-entry"]`);

    // Confirm deletion
    await this.click('[data-testid="confirm-delete"]');

    await this.expectToast('Time entry deleted successfully');
    await expect(this.page.locator(`[data-testid="time-entry"]:has-text("${description}")`)).toBeHidden();
  }

  // Approval operations
  async approveTimeEntry(description: string): Promise<void> {
    const entryRow = this.page.locator(`${this.timeEntriesTable} [data-testid="time-entry"]:has-text("${description}")`);
    await entryRow.locator('[data-testid="approve-time-entry"]').click();

    await this.expectTimeEntryApproved(description);
    await this.expectToast('Time entry approved');
  }

  async rejectTimeEntry(description: string, reason: string): Promise<void> {
    const entryRow = this.page.locator(`${this.timeEntriesTable} [data-testid="time-entry"]:has-text("${description}")`);
    await entryRow.locator('[data-testid="reject-time-entry"]').click();

    await this.fill('[data-testid="rejection-reason"]', reason);
    await this.click('[data-testid="confirm-reject"]');

    await this.expectToast('Time entry rejected');
  }

  async getPendingApprovalsCount(): Promise<number> {
    const queueSection = this.page.locator(this.approvalQueue);
    const countText = await queueSection.locator('[data-testid="pending-count"]').textContent();
    return parseInt(countText || '0');
  }

  // AI Suggestions operations
  async acceptSuggestion(suggestionText: string): Promise<void> {
    const suggestion = this.page.locator(`${this.suggestionsPanel} [data-testid="suggestion"]:has-text("${suggestionText}")`);
    await suggestion.locator('[data-testid="accept-suggestion"]').click();

    await this.expectToast('Suggestion accepted');
  }

  async rejectSuggestion(suggestionText: string): Promise<void> {
    const suggestion = this.page.locator(`${this.suggestionsPanel} [data-testid="suggestion"]:has-text("${suggestionText}")`);
    await suggestion.locator('[data-testid="reject-suggestion"]').click();

    await expect(suggestion).toBeHidden();
  }

  // Bulk operations
  async selectTimeEntries(descriptions: string[]): Promise<void> {
    for (const description of descriptions) {
      await this.click(`[data-testid="time-entry"]:has-text("${description}") [data-testid="select-entry"]`);
    }
  }

  async bulkApproveSelected(): Promise<void> {
    await this.click('[data-testid="bulk-approve"]');
    await this.click('[data-testid="confirm-bulk-approve"]');

    await this.expectToast('Selected entries approved');
  }

  // Reporting
  async generateReport(filters: ReportFilters): Promise<void> {
    await this.click('[data-testid="generate-report"]');

    if (filters.employeeId) {
      await this.selectOption('[data-testid="report-employee"]', filters.employeeId);
    }

    if (filters.projectId) {
      await this.selectOption('[data-testid="report-project"]', filters.projectId);
    }

    if (filters.startDate) {
      await this.fill('[data-testid="report-start-date"]', filters.startDate);
    }

    if (filters.endDate) {
      await this.fill('[data-testid="report-end-date"]', filters.endDate);
    }

    await this.click('[data-testid="run-report"]');
    await this.page.waitForSelector('[data-testid="report-results"]', { timeout: 30000 });
  }

  async exportReport(format: 'csv' | 'excel' | 'pdf'): Promise<void> {
    const downloadPromise = this.page.waitForEvent('download');
    await this.click(`[data-testid="export-${format}"]`);
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(new RegExp(`time-report.*\.${format === 'excel' ? 'xlsx' : format}`));
  }

  // Data verification
  async getTimeEntriesCount(): Promise<number> {
    return await this.page.locator('[data-testid="time-entry"]').count();
  }

  async verifyTimeEntryDetails(description: string, expectedData: Partial<TimeEntryData>): Promise<void> {
    const entry = this.page.locator(`[data-testid="time-entry"]:has-text("${description}")`);

    if (expectedData.hours) {
      await expect(entry.locator('[data-testid="entry-hours"]')).toContainText(expectedData.hours.toFixed(2));
    }

    if (expectedData.projectName) {
      await expect(entry.locator('[data-testid="entry-project"]')).toContainText(expectedData.projectName);
    }

    if (expectedData.category) {
      await expect(entry.locator('[data-testid="entry-category"]')).toContainText(expectedData.category);
    }

    if (expectedData.status) {
      await expect(entry.locator('[data-testid="entry-status"]')).toContainText(expectedData.status);
    }
  }

  async verifyTimerState(expectedState: 'stopped' | 'running' | 'paused'): Promise<void> {
    const statusElement = this.page.locator('[data-testid="timer-status"]');

    switch (expectedState) {
      case 'stopped':
        await expect(statusElement).toContainText('Stopped');
        await expect(this.page.locator(this.timerDisplay)).toContainText('00:00:00');
        break;
      case 'running':
        await expect(statusElement).toContainText('Running');
        break;
      case 'paused':
        await expect(statusElement).toContainText('Paused');
        break;
    }
  }
}
```

### TimeEntryFormPage.ts - Manual Entry Form
```typescript
export class TimeEntryFormPage extends BasePage {
  // Form selectors
  private readonly employeeSelect = '[data-testid="employee-select"]';
  private readonly projectSelect = '[data-testid="project-select"]';
  private readonly dateInput = '[data-testid="date-input"]';
  private readonly startTimeInput = '[data-testid="start-time"]';
  private readonly endTimeInput = '[data-testid="end-time"]';
  private readonly hoursInput = '[data-testid="hours-input"]';
  private readonly categorySelect = '[data-testid="category-select"]';
  private readonly billableCheckbox = '[data-testid="billable-checkbox"]';
  private readonly descriptionTextarea = '[data-testid="description-textarea"]';
  private readonly submitBtn = '[data-testid="submit-form"]';
  private readonly cancelBtn = '[data-testid="cancel-form"]';

  async fillTimeEntryForm(entryData: TimeEntryData): Promise<void> {
    // Employee selection (conditional based on role)
    if (entryData.employeeId && await this.page.locator(this.employeeSelect).isVisible()) {
      await this.selectOption(this.employeeSelect, entryData.employeeId);
    }

    // Project selection
    if (entryData.projectId) {
      await this.selectOption(this.projectSelect, entryData.projectId);
    }

    // Date and time
    await this.fill(this.dateInput, entryData.date);
    await this.fill(this.startTimeInput, entryData.startTime);

    if (entryData.endTime) {
      await this.fill(this.endTimeInput, entryData.endTime);
    }

    // Hours (auto-calculated or manual)
    if (entryData.hours) {
      await this.fill(this.hoursInput, entryData.hours.toString());
    }

    // Category
    if (entryData.category) {
      await this.selectOption(this.categorySelect, entryData.category);
    }

    // Billable status
    if (entryData.billable !== undefined) {
      const isChecked = await this.page.locator(this.billableCheckbox).isChecked();
      if (entryData.billable !== isChecked) {
        await this.click(this.billableCheckbox);
      }
    }

    // Description
    await this.fill(this.descriptionTextarea, entryData.description);
  }

  async updateTimeEntryForm(updates: Partial<TimeEntryData>): Promise<void> {
    // Only fill fields that are being updated
    if (updates.projectId) {
      await this.selectOption(this.projectSelect, updates.projectId);
    }

    if (updates.description) {
      await this.fill(this.descriptionTextarea, updates.description);
    }

    if (updates.hours) {
      await this.fill(this.hoursInput, updates.hours.toString());
    }

    // Add other updateable fields as needed...
  }

  async submitForm(): Promise<void> {
    await this.click(this.submitBtn);
    await this.waitForLoad();
  }

  async cancelForm(): Promise<void> {
    await this.click(this.cancelBtn);
  }

  async verifyFormValidation(field: string, errorMessage: string): Promise<void> {
    const errorSelector = `[data-testid="${field}-error"]`;
    await expect(this.page.locator(errorSelector)).toContainText(errorMessage);
  }

  async verifyHoursAutoCalculation(expectedHours: number): Promise<void> {
    await expect(this.page.locator(this.hoursInput)).toHaveValue(expectedHours.toFixed(2));
  }

  async verifyRequiredFields(): Promise<void> {
    const requiredFields = [this.dateInput, this.hoursInput, this.descriptionTextarea];
    for (const field of requiredFields) {
      await expect(this.page.locator(field)).toHaveAttribute('required');
    }
  }
}
```

## Test Implementation Examples

### Timer Functionality Test
```typescript
// tests/e2e/timetracking/timer.spec.ts
import { test, expect } from '@playwright/test';
import { TimeTrackingPage } from '../../page-objects/pages/TimeTrackingPage';

test.describe('Live Timer Functionality', () => {
  let timeTrackingPage: TimeTrackingPage;

  test.beforeEach(async ({ page }) => {
    timeTrackingPage = new TimeTrackingPage(page);
    await timeTrackingPage.navigateToTimeTracking();
  });

  test('should start and display timer correctly', async () => {
    const description = 'Development work on feature X';

    await timeTrackingPage.startTimer(description);
    await timeTrackingPage.verifyTimerState('running');

    // Wait for timer to run for a few seconds
    await timeTrackingPage.page.waitForTimeout(3000);

    // Verify timer is incrementing (should not be 00:00:00)
    const timerDisplay = await timeTrackingPage.getTimerDisplay();
    expect(timerDisplay).not.toBe('00:00:00');
  });

  test('should pause and resume timer', async () => {
    await timeTrackingPage.startTimer('Test task');
    await timeTrackingPage.page.waitForTimeout(2000);

    const timeBeforePause = await timeTrackingPage.getTimerDisplay();
    await timeTrackingPage.pauseTimer();
    await timeTrackingPage.verifyTimerState('paused');

    // Wait and verify timer doesn't increment while paused
    await timeTrackingPage.page.waitForTimeout(2000);
    const timeAfterPause = await timeTrackingPage.getTimerDisplay();
    expect(timeAfterPause).toBe(timeBeforePause);

    // Resume and verify timer continues
    await timeTrackingPage.click('[data-testid="resume-timer"]');
    await timeTrackingPage.verifyTimerState('running');
    await timeTrackingPage.page.waitForTimeout(1000);

    const timeAfterResume = await timeTrackingPage.getTimerDisplay();
    expect(timeAfterResume).not.toBe(timeAfterPause);
  });

  test('should stop timer and create time entry', async () => {
    const description = 'Timer test entry';

    await timeTrackingPage.startTimer(description);
    await timeTrackingPage.page.waitForTimeout(5000); // Run for 5 seconds
    await timeTrackingPage.stopTimer();

    // Verify timer reset
    await timeTrackingPage.verifyTimerState('stopped');

    // Verify time entry created
    await timeTrackingPage.verifyTimeEntryExists(description, 0.08); // ~5 seconds = 0.08 hours
  });

  test('should require description to start timer', async () => {
    // Try to start timer without description
    await timeTrackingPage.click('[data-testid="start-timer"]');

    // Should show error or prevent starting
    await expect(timeTrackingPage.page.locator('[data-testid="timer-error"]')).toBeVisible();
  });

  test('should handle long-running timer sessions', async () => {
    await timeTrackingPage.startTimer('Long running task');

    // Simulate a longer timer session (mock the timer for testing)
    await timeTrackingPage.page.evaluate(() => {
      // Mock timer to show 2 hours elapsed
      const timerDisplay = document.querySelector('[data-testid="timer-display"]');
      if (timerDisplay) {
        timerDisplay.textContent = '02:00:00';
      }
    });

    await timeTrackingPage.stopTimer();

    // Verify 2-hour entry created
    await timeTrackingPage.verifyTimeEntryExists('Long running task', 2.0);
  });
});
```

### Manual Entry Test
```typescript
// tests/e2e/timetracking/time-entry.spec.ts
import { test } from '@playwright/test';
import { TimeTrackingPage } from '../../page-objects/pages/TimeTrackingPage';
import { TimeEntryFormPage } from '../../page-objects/pages/TimeEntryFormPage';
import { createTestTimeEntry } from '../../utils/test-data';

test.describe('Manual Time Entry', () => {
  test('should create time entry with all fields', async ({ page }) => {
    const timeTrackingPage = new TimeTrackingPage(page);
    await timeTrackingPage.navigateToTimeTracking();

    const entryData = createTestTimeEntry({
      description: 'Manual entry test',
      hours: 4.5,
      projectId: 'test-project-id',
      category: 'Development',
      billable: true
    });

    await timeTrackingPage.createManualEntry(entryData);

    // Verify entry appears with correct data
    await timeTrackingPage.verifyTimeEntryExists(entryData.description, entryData.hours);
    await timeTrackingPage.verifyTimeEntryDetails(entryData.description, {
      projectName: 'Test Project',
      category: entryData.category,
      status: 'Pending'
    });
  });

  test('should auto-calculate hours from time range', async ({ page }) => {
    const timeTrackingPage = new TimeTrackingPage(page);
    await timeTrackingPage.navigateToTimeTracking();

    await timeTrackingPage.click('[data-testid="add-time-entry"]');

    const formPage = new TimeEntryFormPage(page);
    await formPage.fill(this.dateInput, '2024-01-15');
    await formPage.fill(this.startTimeInput, '09:00');
    await formPage.fill(this.endTimeInput, '17:00'); // 8 hours

    // Verify hours auto-calculated
    await formPage.verifyHoursAutoCalculation(8.0);

    await formPage.fill(this.descriptionTextarea, 'Full day work');
    await formPage.submitForm();

    await timeTrackingPage.verifyTimeEntryExists('Full day work', 8.0);
  });

  test('should validate required fields', async ({ page }) => {
    const timeTrackingPage = new TimeTrackingPage(page);
    await timeTrackingPage.navigateToTimeTracking();

    await timeTrackingPage.click('[data-testid="add-time-entry"]');

    const formPage = new TimeEntryFormPage(page);
    await formPage.submitForm();

    // Verify validation errors
    await formPage.verifyFormValidation('date', 'Date is required');
    await formPage.verifyFormValidation('hours', 'Hours is required');
    await formPage.verifyFormValidation('description', 'Description is required');
  });

  test('should handle time entries without project', async ({ page }) => {
    const timeTrackingPage = new TimeTrackingPage(page);
    await timeTrackingPage.navigateToTimeTracking();

    const entryData = createTestTimeEntry({
      description: 'No project entry',
      projectId: undefined // No project
    });

    await timeTrackingPage.createManualEntry(entryData);

    // Verify entry shows "No Project"
    await timeTrackingPage.verifyTimeEntryDetails('No project entry', {
      projectName: 'No Project'
    });
  });
});
```

### Approval Workflow Test
```typescript
// tests/e2e/timetracking/approval-workflow.spec.ts
import { test } from '@playwright/test';
import { TimeTrackingPage } from '../../page-objects/pages/TimeTrackingPage';

test.describe('Approval Workflow', () => {
  test('manager can approve team member time entry', async ({ browser }) => {
    // Create employee session
    const employeeContext = await browser.newContext();
    const employeePage = await employeeContext.newPage();
    const employeeTimeTracking = new TimeTrackingPage(employeePage);

    // Create manager session
    const managerContext = await browser.newContext();
    const managerPage = await managerContext.newPage();
    const managerTimeTracking = new TimeTrackingPage(managerPage);

    // Employee creates time entry
    await employeeTimeTracking.navigateToTimeTracking();
    await employeeTimeTracking.createManualEntry({
      description: 'Work that needs approval',
      hours: 6.0,
      date: '2024-01-15'
    });

    // Manager approves entry
    await managerTimeTracking.navigateToTimeTracking();

    // Verify entry appears in approval queue
    const pendingCount = await managerTimeTracking.getPendingApprovalsCount();
    expect(pendingCount).toBeGreaterThan(0);

    await managerTimeTracking.approveTimeEntry('Work that needs approval');

    // Verify approval in employee view
    await employeeTimeTracking.reload();
    await employeeTimeTracking.expectTimeEntryApproved('Work that needs approval');

    // Cleanup
    await employeeContext.close();
    await managerContext.close();
  });

  test('employee cannot approve own entries', async ({ page }) => {
    const timeTrackingPage = new TimeTrackingPage(page);
    await timeTrackingPage.navigateToTimeTracking();

    await timeTrackingPage.createManualEntry({
      description: 'Entry that should not be auto-approved',
      hours: 4.0
    });

    // Verify approve button not visible for own entries
    const entry = page.locator('[data-testid="time-entry"]:has-text("Entry that should not be auto-approved")');
    await expect(entry.locator('[data-testid="approve-time-entry"]')).toBeHidden();
  });

  test('hr manager can approve any entry', async ({ page }) => {
    // Setup: Create entry as different user (would need API setup)
    // Then login as HR manager and verify approval capability
    const timeTrackingPage = new TimeTrackingPage(page);
    await timeTrackingPage.navigateToTimeTracking();

    // Should be able to approve entries from any employee
    const approveBtn = page.locator('[data-testid="approve-time-entry"]').first();
    await expect(approveBtn).toBeVisible();
  });
});
```

## Test Data Management

### Test Data Factories
```typescript
// utils/test-data.ts
export interface TimeEntryData {
  employeeId?: string;
  projectId?: string;
  date: string;
  startTime: string;
  endTime?: string;
  hours: number;
  description: string;
  category?: string;
  billable?: boolean;
}

export function createTestTimeEntry(overrides: Partial<TimeEntryData> = {}): TimeEntryData {
  return {
    date: '2024-01-15',
    startTime: '09:00',
    endTime: '17:00',
    hours: 8.0,
    description: 'Test time entry',
    category: 'Development',
    billable: true,
    ...overrides
  };
}

export async function createTestTimeEntries(count: number, employeeId?: string): Promise<TimeEntryData[]> {
  const entries = [];
  for (let i = 0; i < count; i++) {
    const entry = createTestTimeEntry({
      description: `Test entry ${i + 1}`,
      hours: Math.random() * 8 + 1, // 1-9 hours
      date: `2024-01-${String(15 + i).padStart(2, '0')}`,
      employeeId
    });
    entries.push(await apiCreateTimeEntry(entry));
  }
  return entries;
}

export function createTestTimerSession(overrides: Partial<TimerData> = {}): TimerData {
  return {
    description: 'Timer test session',
    projectId: undefined,
    startTime: new Date().toISOString(),
    elapsedMs: 3600000, // 1 hour
    ...overrides
  };
}
```

### Authentication Helpers
```typescript
// utils/auth-helpers.ts
export async function loginAsTimeTrackingRole(
  page: Page,
  role: 'employee' | 'manager' | 'hr-manager' | 'admin' = 'employee'
): Promise<void> {
  const credentials = getTimeTrackingTestCredentials(role);

  await page.goto('/login');
  await page.fill('[data-testid="email"]', credentials.email);
  await page.fill('[data-testid="password"]', credentials.password);
  await page.click('[data-testid="login-btn"]');

  await page.waitForURL('/app/timetracking');
}

export async function createAuthenticatedTimeTrackingPage(
  browser: Browser,
  role: 'employee' | 'manager' | 'hr-manager' | 'admin' = 'employee'
): Promise<Page> {
  const context = await browser.newContext({
    storageState: `./auth-storage/timetracking-${role}.json`
  });
  const page = await context.newPage();
  return page;
}
```

## Playwright Configuration

### playwright.config.ts
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',

  globalSetup: require.resolve('./tests/e2e/global-setup.ts'),

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/timetracking-employee.json',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        trace: 'retain-on-failure',
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/timetracking-employee.json',
      },
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/timetracking-employee.json',
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['iPhone 12'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/timetracking-employee.json',
      },
    },
    {
      name: 'manager',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/timetracking-manager.json',
      },
    },
    {
      name: 'hr-manager',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/timetracking-hr-manager.json',
      },
    },
    {
      name: 'admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BASE_URL || 'http://localhost:5173',
        storageState: './auth-storage/timetracking-admin.json',
      },
    }
  ],

  use: {
    actionTimeout: 10000,
    navigationTimeout: 30000,
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
  },

  reporter: [
    ['html'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/results.xml' }]
  ],
});
```

## Test Execution & CI/CD Integration

### Package.json Scripts
```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e:timetracking": "playwright test tests/e2e/timetracking/",
    "test:e2e:ui": "playwright test --headed",
    "test:e2e:debug": "playwright test --debug",
    "test:e2e:report": "playwright show-report",
    "test:accessibility": "playwright test --grep accessibility"
  }
}
```

### CI/CD Pipeline Integration
```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  timetracking-e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - run: npm run test:e2e:timetracking
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: timetracking-test-results
          path: test-results/
```

### Performance & Visual Regression
```typescript
// Performance test
test('should load time tracking page within performance budget', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('/app/timetracking');
  await page.waitForLoadState('networkidle');

  const loadTime = Date.now() - startTime;
  expect(loadTime).toBeLessThan(3000); // 3 second budget
});

// Visual regression test
test('should match time tracking interface visual baseline', async ({ page }) => {
  const timeTrackingPage = new TimeTrackingPage(page);
  await timeTrackingPage.navigateToTimeTracking();

  await expect(page).toHaveScreenshot('time-tracking-interface.png', {
    fullPage: true,
    threshold: 0.1
  });
});

// Accessibility test
test('should meet WCAG 2.1 AA accessibility standards', async ({ page }) => {
  const timeTrackingPage = new TimeTrackingPage(page);
  await timeTrackingPage.navigateToTimeTracking();

  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

  expect(accessibilityScanResults.violations.filter(
    v => v.impact === 'critical' || v.impact === 'serious'
  )).toHaveLength(0);
});
```

## Test Coverage & Quality Metrics

### Coverage Goals
- **Page Objects**: 100% method coverage for critical workflows
- **Critical Workflows**: All timer operations, entry creation, approval processes
- **Cross-browser**: Chrome, Firefox, Safari, Mobile Safari compatibility
- **Mobile**: iOS Safari and responsive design for time tracking on-the-go
- **Accessibility**: WCAG 2.1 AA compliance for all time management interactions

### Quality Gates
- **Timer Accuracy**: 100% precision in time tracking operations
- **Entry Creation**: 100% success rate for valid time entries
- **Approval Workflows**: 100% proper authorization and notification
- **Real-time Sync**: 100% synchronization across concurrent sessions
- **Data Integrity**: 100% consistency in time calculations and storage

### Maintenance Strategy
- **Page Object Updates**: Automated when time tracking UI changes detected
- **Test Data Refresh**: Regular cleanup of test time entries and approvals
- **Screenshot Updates**: Automated baseline updates for visual tests
- **Timer Testing**: Specialized utilities for timer state verification
- **Flaky Test Management**: Retry logic for real-time synchronization tests

This comprehensive Playwright framework ensures the TimeTracking page maintains high quality through automated testing of all critical time management functionality, with specialized support for real-time timer operations, complex approval workflows, and enterprise-scale time tracking scenarios.
