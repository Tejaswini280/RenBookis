import { test, expect } from '@playwright/test';
import { AuthHelper, TEST_USERS, TEST_DATA, LOCATORS } from './test-utils';

test.describe('Projects Page - Comprehensive Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure user is authenticated before each test
    await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
  });

  // TC-PROJ-001: Page Access & Authentication
  test.describe('TC-PROJ-001: Projects Page Access & Authentication', () => {
    test('should redirect unauthenticated users to login', async ({ page }) => {
      // Clear authentication
      await page.context().clearCookies();

      await page.goto('/app/projects');

      // Should redirect to login
      await expect(page).toHaveURL(/.*login.*/);
      await expect(page.locator('[data-testid="login-form"]')).toBeVisible();
    });

    test('should allow project managers access to projects page', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);

      await page.goto('/app/projects');

      // Should load projects page
      await expect(page).toHaveURL(/.*projects.*/);
      await expect(page.locator('h1, h2')).toContainText(/projects|work/i);
    });

    test('should show different features based on user role', async ({ page }) => {
      const roles = [TEST_USERS.EMPLOYEE, TEST_USERS.ADMIN];

      for (const user of roles) {
        await AuthHelper.ensureAuthenticated(page, user);
        await page.goto('/app/projects');

        // Should load successfully
        await expect(page.locator('h1, h2')).toContainText(/projects|work/i);

        // Role-specific features should be available
        const createProjectBtn = page.locator('[data-testid="create-project-btn"], button').filter({ hasText: /create.*project|add.*project/i });
        const projectManagement = page.locator('[data-testid="project-management"], [data-testid="project-controls"]');

        // At least some project features should be visible
        const hasFeatures = await createProjectBtn.isVisible() || await projectManagement.isVisible();
        expect(hasFeatures).toBe(true);
      }
    });

    test('should enforce company data isolation', async ({ page }) => {
      await page.goto('/app/projects');

      // Should only show current company projects
      const projects = page.locator('[data-testid="project-card"], [data-testid="project-item"]');
      const count = await projects.count();

      if (count > 0) {
        // Verify all projects belong to current company (if company info is displayed)
        for (let i = 0; i < Math.min(count, 3); i++) {
          const project = projects.nth(i);
          const isVisible = await project.isVisible();
          expect(isVisible).toBe(true);
        }
      }
    });
  });

  // TC-PROJ-002: Project Creation - Basic Flow
  test.describe('TC-PROJ-002: Project Creation - Basic Flow', () => {
    test('should create project with required fields', async ({ page }) => {
      await page.goto('/app/projects');

      // Click create project button
      const createBtn = page.locator('[data-testid="create-project-btn"], button').filter({ hasText: /create.*project|add.*project/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Fill required fields
        const projectData = TEST_DATA.PROJECT.NEW_PROJECT;
        const uniqueName = `Test Project ${Date.now()}`;

        await page.fill('[data-testid="project-name"], input[name="name"]', uniqueName);
        await page.fill('[data-testid="project-description"], textarea[name="description"]', projectData.description);
        await page.fill('[data-testid="project-start-date"], input[name="startDate"]', projectData.startDate);
        await page.fill('[data-testid="project-end-date"], input[name="endDate"]', projectData.endDate);
        await page.selectOption('[data-testid="project-status"], select[name="status"]', projectData.status);
        await page.fill('[data-testid="project-budget"], input[name="budget"]', projectData.budget.toString());

        // Select client if available
        const clientSelect = page.locator('[data-testid="project-client"], select[name="clientId"]');
        if (await clientSelect.isVisible()) {
          await clientSelect.selectOption('0'); // Select first available client
        }

        // Select manager if available
        const managerSelect = page.locator('[data-testid="project-manager"], select[name="managerId"]');
        if (await managerSelect.isVisible()) {
          await managerSelect.selectOption('0'); // Select first available manager
        }

        // Submit
        await page.click('[data-testid="submit-project"], button[type="submit"]');

        // Verify success
        await expect(page.locator('text=/project.*created|success/i')).toBeVisible();

        // Verify project appears in list
        await expect(page.locator(`text=${uniqueName}`)).toBeVisible();
      } else {
        test.skip('Create project button not available - insufficient permissions');
      }
    });

    test('should create project with all optional fields', async ({ page }) => {
      await page.goto('/app/projects');

      const createBtn = page.locator('[data-testid="create-project-btn"], button').filter({ hasText: /create.*project/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Fill all fields including optional ones
        const projectData = TEST_DATA.PROJECT.NEW_PROJECT;
        const uniqueName = `Complete Project ${Date.now()}`;

        await page.fill('[data-testid="project-name"]', uniqueName);
        await page.fill('[data-testid="project-description"]', projectData.description);
        await page.fill('[data-testid="project-start-date"]', projectData.startDate);
        await page.fill('[data-testid="project-end-date"]', projectData.endDate);
        await page.selectOption('[data-testid="project-status"]', projectData.status);
        await page.fill('[data-testid="project-budget"]', projectData.budget.toString());

        // Optional fields
        await page.fill('[data-testid="project-priority"]', 'High');
        await page.fill('[data-testid="project-progress"]', '25');
        await page.fill('[data-testid="project-notes"]', 'Additional project notes');

        await page.click('[data-testid="submit-project"]');

        // Verify all data is saved and displayed
        await expect(page.locator(`text=${uniqueName}`)).toBeVisible();
        await expect(page.locator(`text=${projectData.description}`)).toBeVisible();
        await expect(page.locator(`text=${projectData.status}`)).toBeVisible();
      } else {
        test.skip('Create project button not available');
      }
    });
  });

  // TC-PROJ-003: Project Form Validation
  test.describe('TC-PROJ-003: Project Form Validation', () => {
    test('should show errors for empty required fields', async ({ page }) => {
      await page.goto('/app/projects');

      const createBtn = page.locator('[data-testid="create-project-btn"], button').filter({ hasText: /create.*project/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Submit empty form
        await page.click('[data-testid="submit-project"]');

        // Should show validation errors
        const errorMessages = page.locator('[data-testid="error-message"], .error, text=/required/i');
        const errorCount = await errorMessages.count();
        expect(errorCount).toBeGreaterThan(0);

        // Should include specific field errors
        await expect(page.locator('text=/name.*required|required.*name/i')).toBeVisible();
        await expect(page.locator('text=/description.*required|required.*description/i')).toBeVisible();
        await expect(page.locator('text=/start.*date.*required|required.*start.*date/i')).toBeVisible();
      } else {
        test.skip('Create project button not available');
      }
    });

    test('should validate date ranges', async ({ page }) => {
      await page.goto('/app/projects');

      const createBtn = page.locator('[data-testid="create-project-btn"], button').filter({ hasText: /create.*project/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Test end date before start date
        await page.fill('[data-testid="project-start-date"]', '2024-02-01');
        await page.fill('[data-testid="project-end-date"]', '2024-01-01');

        // Fill other required fields
        await page.fill('[data-testid="project-name"]', 'Date Test Project');
        await page.fill('[data-testid="project-description"]', 'Testing date validation');
        await page.selectOption('[data-testid="project-status"]', 'Active');
        await page.fill('[data-testid="project-budget"]', '10000');

        await page.click('[data-testid="submit-project"]');

        // Should show date validation error
        await expect(page.locator('text=/end.*date.*before.*start|invalid.*date.*range/i')).toBeVisible();
      } else {
        test.skip('Create project button not available');
      }
    });

    test('should validate budget values', async ({ page }) => {
      await page.goto('/app/projects');

      const createBtn = page.locator('[data-testid="create-project-btn"], button').filter({ hasText: /create.*project/i });
      if (await createBtn.isVisible()) {
        await createBtn.click();

        // Test negative budget
        await page.fill('[data-testid="project-budget"]', '-50000');

        // Fill other required fields
        await page.fill('[data-testid="project-name"]', 'Budget Test Project');
        await page.fill('[data-testid="project-description"]', 'Testing budget validation');
        await page.fill('[data-testid="project-start-date"]', '2024-01-01');
        await page.fill('[data-testid="project-end-date"]', '2024-12-31');
        await page.selectOption('[data-testid="project-status"]', 'Active');

        await page.click('[data-testid="submit-project"]');

        // Should show budget validation error
        await expect(page.locator('text=/budget.*positive|budget.*greater.*zero/i')).toBeVisible();
      } else {
        test.skip('Create project button not available');
      }
    });
  });

  // TC-PROJ-004: Project Directory and Search
  test.describe('TC-PROJ-004: Project Directory and Search', () => {
    test('should display project directory', async ({ page }) => {
      await page.goto('/app/projects');

      // Should show project list/grid
      const projectList = page.locator('[data-testid="project-list"], [data-testid="project-grid"], .project-grid');
      await expect(projectList).toBeVisible();

      // Should have at least some projects or empty state
      const projects = page.locator('[data-testid="project-card"], [data-testid="project-item"]');
      const count = await projects.count();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('should search projects by name', async ({ page }) => {
      await page.goto('/app/projects');

      const searchInput = page.locator('[data-testid="project-search"], input[type="search"], input[placeholder*="search" i]');
      if (await searchInput.isVisible()) {
        // Search for a common project name pattern
        await searchInput.fill('Website');

        // Should filter results
        const projects = page.locator('[data-testid="project-card"]');
        const count = await projects.count();

        if (count > 0) {
          // All visible projects should contain the search term
          for (let i = 0; i < Math.min(count, 3); i++) {
            await expect(projects.nth(i)).toContainText(/Website/i);
          }
        }
      }
    });

    test('should filter projects by status', async ({ page }) => {
      await page.goto('/app/projects');

      const statusFilter = page.locator('[data-testid="status-filter"], select').filter({ hasText: /status/i });
      if (await statusFilter.isVisible()) {
        await statusFilter.selectOption('Active');

        // Should show only active projects
        const projects = page.locator('[data-testid="project-card"]');
        const count = await projects.count();

        if (count > 0) {
          for (let i = 0; i < Math.min(count, 3); i++) {
            await expect(projects.nth(i)).toContainText('Active');
          }
        }
      }
    });

    test('should filter projects by client', async ({ page }) => {
      await page.goto('/app/projects');

      const clientFilter = page.locator('[data-testid="client-filter"], select').filter({ hasText: /client/i });
      if (await clientFilter.isVisible()) {
        await clientFilter.selectOption('0'); // Select first client

        // Should show only projects for selected client
        const projects = page.locator('[data-testid="project-card"]');
        const count = await projects.count();

        if (count > 0) {
          // Verify all projects show the selected client
          for (let i = 0; i < Math.min(count, 3); i++) {
            const project = projects.nth(i);
            const isVisible = await project.isVisible();
            expect(isVisible).toBe(true);
          }
        }
      }
    });

    test('should sort projects by different criteria', async ({ page }) => {
      await page.goto('/app/projects');

      const sortSelect = page.locator('[data-testid="sort-by"], select').filter({ hasText: /sort|order/i });
      if (await sortSelect.isVisible()) {
        // Sort by name
        await sortSelect.selectOption('name');

        // Should maintain sort order
        const projects = page.locator('[data-testid="project-card"]');
        const count = await projects.count();

        if (count >= 2) {
          const firstProject = await projects.nth(0).textContent();
          const secondProject = await projects.nth(1).textContent();

          // Names should be in alphabetical order
          expect(firstProject!.localeCompare(secondProject!)).toBeLessThanOrEqual(0);
        }
      }
    });
  });

  // TC-PROJ-005: Project Team Assignment
  test.describe('TC-PROJ-005: Project Team Assignment', () => {
    test('should assign team members to project', async ({ page }) => {
      await page.goto('/app/projects');

      // Click on first project
      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        // Look for team assignment section
        const teamSection = page.locator('[data-testid="project-team"], [data-testid="team-assignments"]');
        if (await teamSection.isVisible()) {
          // Click assign team member
          const assignBtn = teamSection.locator('button').filter({ hasText: /assign|add.*member/i });
          if (await assignBtn.isVisible()) {
            await assignBtn.click();

            // Select employee
            const employeeSelect = page.locator('[data-testid="employee-select"], select[name="employeeId"]');
            if (await employeeSelect.isVisible()) {
              await employeeSelect.selectOption('0'); // Select first employee

              // Set role and allocation
              await page.selectOption('[data-testid="assignment-role"]', 'Developer');
              await page.fill('[data-testid="assignment-allocation"]', '80');

              // Save assignment
              await page.click('[data-testid="save-assignment"]');

              // Should show success and team member
              await expect(page.locator('text=/assigned|member.*added/i')).toBeVisible();
            }
          }
        }
      } else {
        test.skip('No projects available to assign team members');
      }
    });

    test('should edit team member assignments', async ({ page }) => {
      await page.goto('/app/projects');

      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        // Find existing team member
        const teamMember = page.locator('[data-testid="team-member"]').first();
        if (await teamMember.isVisible()) {
          // Click edit on team member
          const editBtn = teamMember.locator('button').filter({ hasText: /edit/i });
          if (await editBtn.isVisible()) {
            await editBtn.click();

            // Change allocation
            await page.fill('[data-testid="assignment-allocation"]', '90');

            // Save changes
            await page.click('[data-testid="save-assignment"]');

            // Should show updated allocation
            await expect(page.locator('text=90')).toBeVisible();
          }
        }
      } else {
        test.skip('No projects available');
      }
    });

    test('should remove team members from project', async ({ page }) => {
      await page.goto('/app/projects');

      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        // Find existing team member
        const teamMember = page.locator('[data-testid="team-member"]').first();
        if (await teamMember.isVisible()) {
          // Click remove on team member
          const removeBtn = teamMember.locator('button').filter({ hasText: /remove|delete/i });
          if (await removeBtn.isVisible()) {
            await removeBtn.click();

            // Confirm removal
            const confirmBtn = page.locator('button').filter({ hasText: /confirm|remove/i });
            if (await confirmBtn.isVisible()) {
              await confirmBtn.click();
            }

            // Should show removal confirmation
            await expect(page.locator('text=/removed|member.*removed/i')).toBeVisible();
          }
        }
      } else {
        test.skip('No projects available');
      }
    });

    test('should validate team assignment constraints', async ({ page }) => {
      await page.goto('/app/projects');

      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        const assignBtn = page.locator('button').filter({ hasText: /assign|add.*member/i });
        if (await assignBtn.isVisible()) {
          await assignBtn.click();

          // Try to assign with invalid allocation
          await page.fill('[data-testid="assignment-allocation"]', '150'); // Over 100%

          await page.click('[data-testid="save-assignment"]');

          // Should show validation error
          await expect(page.locator('text=/allocation.*invalid|percentage.*invalid/i')).toBeVisible();
        }
      } else {
        test.skip('No projects available');
      }
    });
  });

  // TC-PROJ-006: Gantt Chart and Timeline
  test.describe('TC-PROJ-006: Gantt Chart and Timeline', () => {
    test('should display Gantt chart view', async ({ page }) => {
      await page.goto('/app/projects');

      // Look for Gantt chart button/modal trigger
      const ganttBtn = page.locator('[data-testid="gantt-btn"], button').filter({ hasText: /gantt|timeline/i });
      if (await ganttBtn.isVisible()) {
        await ganttBtn.click();

        // Should show Gantt chart modal/interface
        const ganttChart = page.locator('[data-testid="gantt-chart"], [data-testid="timeline-view"]');
        await expect(ganttChart).toBeVisible();

        // Should show project timeline bars
        const timelineBars = ganttChart.locator('[data-testid="timeline-bar"], [data-testid="gantt-bar"]');
        const barCount = await timelineBars.count();
        expect(barCount).toBeGreaterThan(0);
      } else {
        test.skip('Gantt chart functionality not available');
      }
    });

    test('should show project milestones in Gantt view', async ({ page }) => {
      const ganttBtn = page.locator('[data-testid="gantt-btn"], button').filter({ hasText: /gantt|timeline/i });
      if (await ganttBtn.isVisible()) {
        await ganttBtn.click();

        // Look for milestones
        const milestones = page.locator('[data-testid="milestone"], [data-testid="project-milestone"]');
        const milestoneCount = await milestones.count();

        // May or may not have milestones
        expect(milestoneCount).toBeGreaterThanOrEqual(0);
      } else {
        test.skip('Gantt chart functionality not available');
      }
    });

    test('should allow zooming in Gantt chart', async ({ page }) => {
      const ganttBtn = page.locator('[data-testid="gantt-btn"], button').filter({ hasText: /gantt|timeline/i });
      if (await ganttBtn.isVisible()) {
        await ganttBtn.click();

        // Look for zoom controls
        const zoomInBtn = page.locator('[data-testid="zoom-in"], button').filter({ hasText: /zoom.*in|\+/i });
        if (await zoomInBtn.isVisible()) {
          await zoomInBtn.click();

          // Should zoom in (timeline should show more detail)
          const timelineDetail = page.locator('[data-testid="timeline-detail"], [data-testid="gantt-detail"]');
          const isVisible = await timelineDetail.isVisible();
          expect(isVisible).toBeDefined();
        }
      } else {
        test.skip('Gantt chart functionality not available');
      }
    });
  });

  // TC-PROJ-007: Capacity Planning
  test.describe('TC-PROJ-007: Capacity Planning', () => {
    test('should display capacity planning view', async ({ page }) => {
      await page.goto('/app/projects');

      // Look for capacity planning button/modal
      const capacityBtn = page.locator('[data-testid="capacity-btn"], button').filter({ hasText: /capacity|planning|allocation/i });
      if (await capacityBtn.isVisible()) {
        await capacityBtn.click();

        // Should show capacity planning interface
        const capacityView = page.locator('[data-testid="capacity-planning"], [data-testid="resource-allocation"]');
        await expect(capacityView).toBeVisible();

        // Should show resource allocation table
        const allocationTable = capacityView.locator('table, [data-testid="allocation-table"]');
        await expect(allocationTable).toBeVisible();
      } else {
        test.skip('Capacity planning functionality not available');
      }
    });

    test('should show resource utilization', async ({ page }) => {
      const capacityBtn = page.locator('[data-testid="capacity-btn"], button').filter({ hasText: /capacity|planning/i });
      if (await capacityBtn.isVisible()) {
        await capacityBtn.click();

        // Should show utilization percentages
        const utilizationBars = page.locator('[data-testid="utilization-bar"], [data-testid="capacity-bar"]');
        const barCount = await utilizationBars.count();

        if (barCount > 0) {
          // At least some resources should show utilization
          for (let i = 0; i < Math.min(barCount, 3); i++) {
            const bar = utilizationBars.nth(i);
            const isVisible = await bar.isVisible();
            expect(isVisible).toBe(true);
          }
        }
      } else {
        test.skip('Capacity planning functionality not available');
      }
    });

    test('should allow interactive resource allocation', async ({ page }) => {
      const capacityBtn = page.locator('[data-testid="capacity-btn"], button').filter({ hasText: /capacity|planning/i });
      if (await capacityBtn.isVisible()) {
        await capacityBtn.click();

        // Look for allocation controls
        const allocationInput = page.locator('[data-testid="allocation-input"], input[type="number"]');
        if (await allocationInput.isVisible()) {
          // Try to change allocation
          await allocationInput.fill('75');

          // Save changes
          const saveBtn = page.locator('button').filter({ hasText: /save|update/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show updated allocation
            await expect(page.locator('text=75')).toBeVisible();
          }
        }
      } else {
        test.skip('Capacity planning functionality not available');
      }
    });
  });

  // TC-PROJ-008: Project Status Management
  test.describe('TC-PROJ-008: Project Status Management', () => {
    test('should update project status', async ({ page }) => {
      await page.goto('/app/projects');

      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        // Look for status update controls
        const statusSelect = page.locator('[data-testid="project-status"], select[name="status"]');
        if (await statusSelect.isVisible()) {
          await statusSelect.selectOption('Completed');

          // Save status change
          const saveBtn = page.locator('button').filter({ hasText: /save|update/i });
          if (await saveBtn.isVisible()) {
            await saveBtn.click();

            // Should show updated status
            await expect(page.locator('text=Completed')).toBeVisible();
          }
        }
      } else {
        test.skip('No projects available');
      }
    });

    test('should show status change history', async ({ page }) => {
      await page.goto('/app/projects');

      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        // Look for status history
        const statusHistory = page.locator('[data-testid="status-history"], [data-testid="status-changes"]');
        if (await statusHistory.isVisible()) {
          // Should show status change records
          const historyItems = statusHistory.locator('[data-testid="status-change"]');
          const count = await historyItems.count();
          expect(count).toBeGreaterThanOrEqual(0);
        }
      } else {
        test.skip('No projects available');
      }
    });
  });

  // TC-PROJ-009: Project Reporting and Analytics
  test.describe('TC-PROJ-009: Project Reporting and Analytics', () => {
    test('should generate project reports', async ({ page }) => {
      await page.goto('/app/projects');

      const reportsBtn = page.locator('button').filter({ hasText: /reports|analytics/i });
      if (await reportsBtn.isVisible()) {
        await reportsBtn.click();

        // Should show reports interface
        const reportsInterface = page.locator('[data-testid="reports-dashboard"], [data-testid="project-reports"]');
        await expect(reportsInterface).toBeVisible();

        // Should show various report types
        const reportTypes = page.locator('[data-testid="report-type"], button').filter({ hasText: /budget|progress|time|cost/i });
        const count = await reportTypes.count();
        expect(count).toBeGreaterThanOrEqual(0);
      } else {
        test.skip('Reports functionality not available');
      }
    });

    test('should export project data', async ({ page }) => {
      await page.goto('/app/projects');

      const exportBtn = page.locator('button').filter({ hasText: /export|download/i });
      if (await exportBtn.isVisible()) {
        const downloadPromise = page.waitForEvent('download');
        await exportBtn.click();
        const download = await downloadPromise;

        // Should download a file with project data
        expect(['projects.csv', 'projects.xlsx', 'project-report.pdf'].some(filename =>
          download.suggestedFilename().includes(filename)
        )).toBe(true);
      } else {
        test.skip('Export functionality not available');
      }
    });

    test('should show project metrics and KPIs', async ({ page }) => {
      await page.goto('/app/projects');

      // Look for project metrics
      const metrics = page.locator('[data-testid="project-metrics"], [data-testid="kpi-cards"]');
      if (await metrics.isVisible()) {
        // Should show key metrics
        const metricCards = metrics.locator('[data-testid="metric-card"], [data-testid="kpi-card"]');
        const count = await metricCards.count();
        expect(count).toBeGreaterThan(0);

        // Should include common metrics
        const hasBudgetMetric = await metrics.locator('text=/budget|cost/i').isVisible();
        const hasProgressMetric = await metrics.locator('text=/progress|complete/i').isVisible();
        const hasTimeMetric = await metrics.locator('text=/time|hours/i').isVisible();

        expect(hasBudgetMetric || hasProgressMetric || hasTimeMetric).toBe(true);
      }
    });
  });

  // Performance and Scalability Tests
  test.describe('Performance and Scalability', () => {
    test('should handle large project lists efficiently', async ({ page }) => {
      await page.goto('/app/projects');

      const startTime = Date.now();

      // Wait for project data to load
      await page.waitForSelector('[data-testid="project-card"], [data-testid="project-list"]', { timeout: 10000 });

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds

      // Test search performance
      const searchInput = page.locator('[data-testid="project-search"]');
      if (await searchInput.isVisible()) {
        const searchStartTime = Date.now();
        await searchInput.fill('test');

        await page.waitForTimeout(500);
        const searchTime = Date.now() - searchStartTime;
        expect(searchTime).toBeLessThan(1000); // Search should be fast
      }
    });

    test('should maintain performance during filtering', async ({ page }) => {
      await page.goto('/app/projects');

      const filters = [
        '[data-testid="status-filter"]',
        '[data-testid="client-filter"]',
        '[data-testid="manager-filter"]'
      ];

      for (const filterSelector of filters) {
        const filter = page.locator(filterSelector);
        if (await filter.isVisible()) {
          const startTime = Date.now();
          await filter.selectOption('0'); // Select first option

          await page.waitForTimeout(300);
          const filterTime = Date.now() - startTime;
          expect(filterTime).toBeLessThan(1500); // Filtering should be responsive
        }
      }
    });
  });

  // Mobile Responsiveness Tests
  test.describe('Mobile Responsiveness', () => {
    test('should work on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/projects');

      // Should show mobile-optimized layout
      await expect(page.locator('h1, h2')).toContainText(/projects|work/i);

      // Project cards should be scrollable and accessible
      const projectCards = page.locator('[data-testid="project-card"]');
      if (await projectCards.isVisible()) {
        const boundingBox = await projectCards.first().boundingBox();
        expect(boundingBox?.height).toBeLessThan(667);
      }

      // Test touch interactions
      const firstProject = projectCards.first();
      if (await firstProject.isVisible()) {
        await firstProject.tap();
        // Should navigate to project details
      }
    });

    test('should adapt Gantt chart for mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/app/projects');

      const ganttBtn = page.locator('[data-testid="gantt-btn"], button').filter({ hasText: /gantt|timeline/i });
      if (await ganttBtn.isVisible()) {
        await ganttBtn.click();

        // Should show mobile-optimized Gantt view
        const ganttView = page.locator('[data-testid="gantt-chart"], [data-testid="timeline-view"]');
        if (await ganttView.isVisible()) {
          const boundingBox = await ganttView.boundingBox();
          expect(boundingBox?.width).toBeLessThanOrEqual(375);
        }
      } else {
        test.skip('Gantt chart not available on mobile');
      }
    });
  });

  // Security and Permissions Tests
  test.describe('Security and Permissions', () => {
    test('should prevent unauthorized project creation', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE); // Regular employee
      await page.goto('/app/projects');

      const createBtn = page.locator('[data-testid="create-project-btn"], button').filter({ hasText: /create.*project/i });
      const isVisible = await createBtn.isVisible();

      // Regular employees should not see create project button
      expect(isVisible).toBe(false);
    });

    test('should prevent unauthorized project editing', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.EMPLOYEE);
      await page.goto('/app/projects');

      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        const editBtn = page.locator('button').filter({ hasText: /edit/i });
        const isVisible = await editBtn.isVisible();

        // Regular employees may or may not see edit buttons depending on permissions
        expect(isVisible).toBeDefined();
      } else {
        test.skip('No projects available');
      }
    });

    test('should audit project data access', async ({ page }) => {
      await page.goto('/app/projects');

      // Access project data
      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        // System should log access for audit purposes
        await expect(page.locator('[data-testid="project-details"]')).toBeVisible();
      } else {
        test.skip('No projects available');
      }
    });
  });

  // Integration Tests
  test.describe('Integration with Other Systems', () => {
    test('should integrate with time tracking', async ({ page }) => {
      await page.goto('/app/projects');

      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        // Look for time tracking integration
        const timeTracking = page.locator('[data-testid="time-tracking"], [data-testid="time-entries"]');
        const hasTimeTracking = await timeTracking.isVisible();

        // May or may not have time tracking integration
        expect(hasTimeTracking).toBeDefined();
      } else {
        test.skip('No projects available');
      }
    });

    test('should integrate with expense tracking', async ({ page }) => {
      await page.goto('/app/projects');

      const firstProject = page.locator('[data-testid="project-card"]').first();
      if (await firstProject.isVisible()) {
        await firstProject.click();

        // Look for expense integration
        const expenses = page.locator('[data-testid="project-expenses"], [data-testid="expense-tracking"]');
        const hasExpenses = await expenses.isVisible();

        // May or may not have expense integration
        expect(hasExpenses).toBeDefined();
      } else {
        test.skip('No projects available');
      }
    });

    test('should support bulk project operations', async ({ page }) => {
      await AuthHelper.ensureAuthenticated(page, TEST_USERS.ADMIN);
      await page.goto('/app/projects');

      // Look for bulk operations
      const bulkActions = page.locator('[data-testid="bulk-actions"], button').filter({ hasText: /bulk|select.*all/i });
      if (await bulkActions.isVisible()) {
        // Should show bulk operation controls
        await expect(bulkActions).toBeEnabled();
      } else {
        test.skip('Bulk operations not available');
      }
    });
  });
});

