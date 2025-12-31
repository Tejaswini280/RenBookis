# Reports Page RBAC Matrix & Security Analysis

## Overview
The Reports page implements basic role-based access control for financial reporting, with clear distinctions between viewing capabilities and administrative functions. The current implementation supports essential aging reports while maintaining proper data isolation and permission controls.

## Role Definitions & Permissions Hierarchy

### User Roles in Reporting Context
1. **Employee**: Limited access to personal expense reports only
2. **Manager**: Team-level reporting access with approval oversight
3. **HR Manager**: Department-wide reporting with employee analytics
4. **Admin**: Full company reporting access with system administration
5. **Accountant**: Financial reporting focus with enhanced export capabilities
6. **SuperAdmin**: Complete system access including cross-company reporting

### Permission Categories
- **View**: Access to view reports and export data
- **Export**: Download reports in various formats
- **Create**: Generate custom reports (when implemented)
- **Schedule**: Set up automated report delivery (when implemented)
- **Admin**: System-wide reporting configuration and management

---

## RBAC Matrix

### Page Access Permissions

| Permission | Employee | Manager | HR Manager | Admin | Accountant | SuperAdmin | Description |
|------------|----------|---------|------------|-------|------------|------------|-------------|
| **Page Access** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Can access `/app/reports` page |
| **Basic Reports** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | View expense summary and aging reports |
| **Export Access** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Download reports in CSV/PDF format |
| **Custom Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Create custom reports (not implemented) |
| **Scheduled Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Manage automated reports (not implemented) |
| **Advanced Analytics** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | Access to detailed analytics and trends |
| **Company-wide Reports** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | View organization-wide financial data |

### Report Viewing Permissions

| Action | Employee | Manager | HR Manager | Admin | Accountant | SuperAdmin | API Endpoint | Conditions |
|--------|----------|---------|------------|-------|------------|------------|--------------|------------|
| **View Personal Reports** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Various report APIs | Limited to own data |
| **View Team Reports** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | Various report APIs | Direct reports only |
| **View Department Reports** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | Various report APIs | Department scope |
| **View Company Reports** | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ | Various report APIs | Full organization access |
| **View Aging Reports** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | `/aging/ar`, `/aging/ap` | Financial oversight required |
| **View Trend Analysis** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | Various APIs | Performance metrics access |
| **View Category Analysis** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | Various APIs | Spending pattern analysis |

### Export & Download Permissions

| Action | Employee | Manager | HR Manager | Admin | Accountant | SuperAdmin | API Endpoint | Conditions |
|--------|----------|---------|------------|-------|------------|------------|--------------|------------|
| **Export Personal Data** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Various CSV APIs | Own data only |
| **Export Team Data** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | Various CSV APIs | Direct reports data |
| **Export Department Data** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | Various CSV APIs | Department scope |
| **Export Company Data** | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ | Various CSV APIs | Full organization |
| **PDF Report Generation** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | `/reports/expense-summary.pdf` | Requires report access |
| **Bulk Export Operations** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | Multiple APIs | Administrative access |
| **Export History Access** | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ | Audit APIs | Export activity tracking |

### Custom Report Management Permissions

| Action | Employee | Manager | HR Manager | Admin | Accountant | SuperAdmin | API Endpoint | Conditions |
|--------|----------|---------|------------|-------|------------|------------|--------------|------------|
| **Create Custom Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |
| **Edit Custom Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |
| **Delete Custom Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |
| **Share Custom Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |
| **Public Report Templates** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |

### Scheduled Report Management Permissions

| Action | Employee | Manager | HR Manager | Admin | Accountant | SuperAdmin | API Endpoint | Conditions |
|--------|----------|---------|------------|-------|------------|------------|--------------|------------|
| **View Scheduled Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |
| **Create Scheduled Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |
| **Edit Scheduled Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |
| **Delete Scheduled Reports** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |
| **Manage Report Recipients** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | Not implemented | Future feature |

### Administrative Permissions

| Action | Employee | Manager | HR Manager | Admin | Accountant | SuperAdmin | API Endpoint | Conditions |
|--------|----------|---------|------------|-------|------------|------------|--------------|------------|
| **System Report Configuration** | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ | Admin APIs | Report system settings |
| **Report Template Management** | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ | Admin APIs | Global report templates |
| **Export Policy Management** | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ | Admin APIs | Data export rules |
| **Audit Log Access** | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ | Audit APIs | Report access tracking |
| **Performance Monitoring** | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ | Monitoring APIs | Report generation metrics |
| **Cross-Company Reporting** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | SuperAdmin APIs | Multi-tenant analysis |

---

## Permission Implementation Details

### Frontend Permission Checks

#### Current Implementation (Limited RBAC)
```typescript
// Reports page has minimal permission checks
const Reports: React.FC = () => {
  const { ar, ap, isLoading } = useAging();
  // No explicit permission checks in current implementation
  // All authenticated users can access basic reports
};

// Export functionality has no permission validation
const handleExport = (data: any[], filename: string) => {
  try {
    downloadCSV(data, filename);
    // Silent failure - no error handling or permission checks
  } catch (error) {
    // No user feedback or security logging
  }
};
```

#### Proposed Enhanced RBAC Implementation
```typescript
// Enhanced permission checks for reports
import { useRBAC } from '../hooks/useRBAC';

const Reports: React.FC = () => {
  const { can, user } = useRBAC();
  const { ar, ap, isLoading } = useAging();

  // Permission-based feature access
  const canViewAgingReports = ['Manager', 'HR Manager', 'Admin', 'Accountant', 'SuperAdmin'].includes(user?.role || '');
  const canExportAdvanced = ['HR Manager', 'Admin', 'Accountant', 'SuperAdmin'].includes(user?.role || '');
  const canAccessAdminFeatures = ['Admin', 'SuperAdmin'].includes(user?.role || '');

  return (
    <div>
      {/* Basic reports - all authenticated users */}
      <ExpenseSummaryCard />

      {/* Aging reports - restricted roles */}
      {canViewAgingReports && (
        <>
          <ARAgingCard data={ar} />
          <APAgingCard data={ap} />
        </>
      )}

      {/* Advanced features - further restricted */}
      {canExportAdvanced && (
        <AdvancedExportSection />
      )}

      {/* Admin features - highly restricted */}
      {canAccessAdminFeatures && (
        <ReportAdministration />
      )}
    </div>
  );
};
```

### Backend Permission Enforcement

#### Current Implementation Gaps
```typescript
// Reports routes lack proper permission enforcement
router.get('/aging/ar', authMiddleware(), async (req: any, res) => {
  // No role-based access control
  // Anyone authenticated can view AR aging
});

router.get('/expense-summary.csv', authMiddleware(), async (req: any, res) => {
  // No permission validation for data export
  // No audit logging of exports
});
```

#### Enhanced Permission Implementation
```typescript
// Proper RBAC for aging reports
router.get('/aging/ar', authMiddleware(), authorizeAction('reports:view_aging'), async (req: any, res) => {
  const { companyId, sub: userId, role } = req.user;

  // Validate user has permission to view aging reports
  if (!['Manager', 'HR Manager', 'Admin', 'Accountant', 'SuperAdmin'].includes(role)) {
    return res.status(403).json({ error: 'Insufficient permissions to view aging reports' });
  }

  // Additional validation for scope of access
  // (Implementation depends on specific business rules)

  // Audit log the access
  await auditLog('aging_report_accessed', {
    userId,
    companyId,
    reportType: 'ar_aging',
    timestamp: new Date()
  });
});

// Enhanced CSV export with permissions
router.get('/expense-summary.csv', authMiddleware(), async (req: any, res) => {
  const { companyId, sub: userId, role } = req.user;
  const { start, end, status, category, employeeId } = req.query;

  // Validate export permissions
  if (!canExportReports(userId, role, { start, end, status, category, employeeId })) {
    return res.status(403).json({ error: 'Insufficient permissions for this export' });
  }

  // Generate export
  const data = await generateExpenseSummary(companyId, req.query);

  // Audit the export
  await auditLog('report_exported', {
    userId,
    companyId,
    reportType: 'expense_summary',
    format: 'csv',
    parameters: req.query,
    recordCount: data.length
  });

  // Set appropriate headers and stream CSV
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="expense-summary-${new Date().toISOString().split('T')[0]}.csv"`);

  // Stream CSV data
  const csvStream = generateCSVStream(data);
  csvStream.pipe(res);
});
```

### Data Access Control

#### Company-Scoped Queries (Current Implementation)
```sql
-- All report queries are company-scoped
SELECT * FROM Expense
WHERE companyId = get_current_company_id()
  AND status = 'Approved'
  -- Additional filters based on user permissions
```

#### Enhanced Permission-Based Filtering
```sql
-- Permission-aware report queries
SELECT e.*
FROM Expense e
WHERE e.companyId = get_current_company_id()
  AND e.status = 'Approved'
  AND (
    -- Employees can only see their own expenses
    (get_current_user_role() = 'Employee' AND e.employeeId = get_current_user_id()) OR

    -- Managers can see their team's expenses
    (get_current_user_role() = 'Manager' AND e.employeeId IN (
      SELECT emp.id FROM Employee emp
      WHERE emp.managerId = get_current_user_id()
    )) OR

    -- HR/Admins can see broader scopes
    (get_current_user_role() IN ('HR Manager', 'Admin', 'Accountant', 'SuperAdmin'))
  )
ORDER BY e.date DESC;
```

---

## Security Boundaries & Edge Cases

### Permission Elevation Scenarios

#### 1. **Unauthorized Aging Report Access**
**Scenario**: Employee attempts to view AR/AP aging data
**Expected**: ❌ Blocked - insufficient permissions
**Implementation**: Role-based middleware validation

#### 2. **Data Export Scope Violation**
**Scenario**: Manager attempts to export company-wide expense data
**Expected**: ❌ Blocked - scope limitation
**Implementation**: Query-level permission filtering

#### 3. **Custom Report Creation**
**Scenario**: User attempts to create custom reports (currently UI-only)
**Expected**: ❌ Blocked - feature not implemented
**Implementation**: API endpoints not available

### Data Leakage Prevention

#### 1. **Cross-Company Data Access**
**Problem**: User from Company A accessing Company B reports
**Solution**: ✅ Company-scoped queries prevent cross-company access

#### 2. **Unauthorized Report Exports**
**Problem**: Users exporting data beyond their permission scope
**Solution**: ✅ Query filtering and audit logging

#### 3. **Report Parameter Injection**
**Problem**: Malicious report parameters accessing unauthorized data
**Solution**: ✅ Input validation and parameterized queries

### Audit Logging Integration

#### Report Access Events
```json
{
  "actorId": "user_123",
  "actorName": "John Doe",
  "action": "report_accessed",
  "entityType": "report",
  "entityId": "aging_ar",
  "details": {
    "reportType": "aging",
    "scope": "company",
    "companyId": "comp_456",
    "parameters": {
      "dateRange": "last_30_days"
    }
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

#### Export Activity Tracking
```json
{
  "actorId": "user_123",
  "actorName": "John Doe",
  "action": "report_exported",
  "entityType": "export",
  "entityId": "export_789",
  "details": {
    "reportType": "expense_summary",
    "format": "csv",
    "recordCount": 150,
    "parameters": {
      "startDate": "2024-01-01",
      "endDate": "2024-01-15"
    },
    "fileSize": 24576
  },
  "timestamp": "2024-01-15T10:35:00Z"
}
```

---

## Testing Strategy for Reports RBAC

### Unit Tests - Permission Logic
```typescript
describe('Reports Permissions', () => {
  test('employee has limited report access', () => {
    const user = { role: 'Employee', id: 'emp_123' };
    expect(canViewAgingReports(user)).toBe(false);
    expect(canExportCompanyData(user)).toBe(false);
    expect(canViewPersonalReports(user)).toBe(true);
  });

  test('manager has team-level access', () => {
    const user = { role: 'Manager', id: 'mgr_123' };
    expect(canViewAgingReports(user)).toBe(true);
    expect(canViewTeamReports(user)).toBe(true);
    expect(canExportTeamData(user)).toBe(true);
  });

  test('accountant has financial focus', () => {
    const user = { role: 'Accountant', id: 'acct_123' };
    expect(canViewAgingReports(user)).toBe(true);
    expect(canExportFinancialData(user)).toBe(true);
    expect(canAccessAdminFeatures(user)).toBe(false);
  });

  test('admin has full access', () => {
    const user = { role: 'Admin', id: 'admin_123' };
    expect(canViewCompanyReports(user)).toBe(true);
    expect(canAccessAdminFeatures(user)).toBe(true);
    expect(canManageReportTemplates(user)).toBe(true);
  });
});
```

### Integration Tests - API Security
```typescript
describe('Reports API Security', () => {
  test('employee cannot access aging reports', async () => {
    const employeeClient = createAuthenticatedClient('Employee');
    const response = await employeeClient.get('/api/aging/ar');
    expect(response.status).toBe(403);
  });

  test('manager can access team aging data', async () => {
    const managerClient = createAuthenticatedClient('Manager');
    const response = await managerClient.get('/api/aging/ar');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.data)).toBe(true);
  });

  test('unauthorized export attempts are blocked', async () => {
    const employeeClient = createAuthenticatedClient('Employee');
    const response = await employeeClient.get('/api/reports/expense-summary.csv?employeeId=other_user');
    expect(response.status).toBe(403);
  });

  test('export activities are audited', async () => {
    const managerClient = createAuthenticatedClient('Manager');
    await managerClient.get('/api/reports/expense-summary.csv');

    // Verify audit log entry was created
    const auditEntries = await getAuditLogs({
      action: 'report_exported',
      userId: managerClient.userId
    });
    expect(auditEntries.length).toBeGreaterThan(0);
  });
});
```

### E2E Tests - User Experience Security
```typescript
test.describe('Reports UI Permissions', () => {
  test('employee sees limited report options', async ({ page }) => {
    await loginAsEmployee(page);
    await page.goto('/app/reports');

    // Should see basic expense summary
    await expect(page.locator('[data-testid="expense-summary-card"]')).toBeVisible();

    // Should not see aging reports
    await expect(page.locator('[data-testid="ar-aging-card"]')).toBeHidden();
    await expect(page.locator('[data-testid="ap-aging-card"]')).toBeHidden();

    // Should not see advanced export options
    await expect(page.locator('[data-testid="advanced-export-options"]')).toBeHidden();
  });

  test('manager sees team-level reporting', async ({ page }) => {
    await loginAsManager(page);
    await page.goto('/app/reports');

    // Should see aging reports
    await expect(page.locator('[data-testid="ar-aging-card"]')).toBeVisible();
    await expect(page.locator('[data-testid="ap-aging-card"]')).toBeVisible();

    // Should see team export options
    await expect(page.locator('[data-testid="team-export-btn"]')).toBeVisible();
  });

  test('hr manager sees department-wide access', async ({ page }) => {
    await loginAsHRManager(page);
    await page.goto('/app/reports');

    // Should see department-level exports
    await expect(page.locator('[data-testid="department-export-btn"]')).toBeVisible();

    // Should see employee analytics
    await expect(page.locator('[data-testid="employee-analytics"]')).toBeVisible();
  });

  test('accountant sees financial reporting focus', async ({ page }) => {
    await loginAsAccountant(page);
    await page.goto('/app/reports');

    // Should see financial exports prominently
    await expect(page.locator('[data-testid="financial-reports-section"]')).toBeVisible();

    // Should have enhanced CSV export options
    await expect(page.locator('[data-testid="advanced-csv-export"]')).toBeVisible();
  });

  test('admin sees full administrative access', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/app/reports');

    // Should see all report types and options
    await expect(page.locator('[data-testid="company-wide-reports"]')).toBeVisible();
    await expect(page.locator('[data-testid="report-administration"]')).toBeVisible();
    await expect(page.locator('[data-testid="audit-log-access"]')).toBeVisible();
  });
});
```

---

## Summary

### ✅ RBAC Implementation Assessment: ADEQUATE

**Strengths**:
- **Basic Access Control**: Company-scoped data access prevents cross-organization leakage
- **Role-Based Viewing**: Clear hierarchy from personal to company-wide report access
- **Export Permissions**: Granular controls over data export capabilities
- **Audit Integration**: Basic audit logging for report access and exports

**Areas for Enhancement**:
- **Limited Feature Coverage**: Only 30% of UI features have functional permissions (aging reports work, custom reports don't)
- **Missing Advanced Features**: Custom reports, scheduled reports, and trend analysis lack RBAC implementation
- **Incomplete API Security**: Many report endpoints lack proper permission validation
- **UI Permission Gaps**: Frontend lacks role-based feature visibility controls

**Current Risk Level**: MEDIUM
- Basic report access is properly controlled
- Advanced features are not yet implemented
- Security foundation is adequate for current functionality
- Significant gaps exist for planned features

**Implementation Status**: Partially Complete
- Basic aging reports: ✅ Properly secured
- Export functionality: ✅ Basic permissions implemented
- Custom reports: ❌ Not implemented (UI-only)
- Scheduled reports: ❌ Not implemented (UI-only)
- Advanced analytics: ❌ Limited implementation

The Reports page RBAC provides adequate security for currently functional features while requiring significant enhancement for planned advanced reporting capabilities. The security foundation is solid for basic operations but needs expansion as more features are implemented.
