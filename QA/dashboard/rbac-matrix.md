# Dashboard RBAC Matrix

## Overview
The Dashboard page is accessible to **ALL AUTHENTICATED USERS** regardless of role. There are no specific action permissions required to view the dashboard. However, the content and functionality available on the dashboard varies based on user roles and permissions.

## Role-Based Access Summary

| Role | Dashboard Access | Notes |
|------|------------------|-------|
| SuperAdmin | ✅ Full Access | Access to all features including dev tools |
| Admin | ✅ Full Access | Access to all dashboard features |
| FinanceManager | ✅ Full Access | Access to all financial data and analytics |
| HRManager | ✅ Full Access | Access to all employee and project data |
| ProjectManager | ✅ Full Access | Access to all project and time tracking data |
| Accountant | ✅ Full Access | Access to all financial data and analytics |
| Manager | ✅ Full Access | Access to all operational data |
| Employee | ✅ Full Access | Access to dashboard with personal data |
| Viewer | ✅ Full Access | Read-only access to dashboard |
| Auditor | ✅ Full Access | Read-only access to dashboard |

## Dashboard Feature Permissions Matrix

### Core Dashboard Features (Always Available)

| Feature | Description | Permission Required | Notes |
|---------|-------------|-------------------|-------|
| Page Access | Basic dashboard view | None | All authenticated users |
| Time Range Filter | Date range selection | None | UI-only filter |
| Chart Palette | Color theme switching | None | Dev environment only |
| Database Seeding | Seed button | None | Dev environment only |

### Data Visibility Permissions

#### Financial Data Access

| Data Type | Required Permission | Fallback Behavior |
|-----------|-------------------|-------------------|
| Total Expenses | None | Shows user's company data |
| Monthly Expenses | None | Shows aggregated data |
| Budget Variance | None | Shows calculated variance |
| Cash Flow Forecast | None | Shows projected data |
| Revenue Trends | None | Shows company revenue data |
| Budget vs Actual | None | Shows category budgets |

#### Employee Data Access

| Data Type | Required Permission | Fallback Behavior |
|-----------|-------------------|-------------------|
| Department Distribution | `employees:read` | Shows limited/no data |
| Employee Count | `employees:read` | Shows limited metrics |

#### Project Data Access

| Data Type | Required Permission | Fallback Behavior |
|-----------|-------------------|-------------------|
| Project Status Distribution | None | Shows project status charts |
| Active Projects | None | Shows project counts |

#### Invoice Data Access

| Data Type | Required Permission | Fallback Behavior |
|-----------|-------------------|-------------------|
| Invoice Trends | None | Shows invoice payment trends |
| Revenue by Time | None | Shows invoice totals over time |

### Action Permissions

#### Dashboard Actions

| Action | Button/Element | Required Permission | Alternative Behavior |
|--------|----------------|-------------------|---------------------|
| Add Expense | "Add Expense" button | `expense:create` | Button hidden/disabled |
| View Approvals | "View Approvals" link | `expense:approve` | Link hidden |
| Navigate to Expenses | All expense links | `expense:create` or `expense:edit` | Links functional but may show limited data |

### Content Filtering Based on Permissions

#### API-Level Filtering
- **Expense Data**: All users see their company's expenses
- **Employee Data**: Filtered based on `employees:read` permission
- **Project Data**: All users see projects they have access to
- **Invoice Data**: Financial roles see all invoices, others see limited data

#### UI-Level Filtering
- **Charts**: Some charts may show "No data available" based on permissions
- **Links**: Navigation links may be hidden based on page permissions
- **Actions**: Action buttons may be disabled/hidden based on action permissions

## Permission Enforcement Points

### Frontend Permission Checks

#### Page Access
```typescript
// App.tsx - Route protection
<Route path="dashboard" element={
  <ProtectedRoute element={<Dashboard />} pageKey="dashboard" />
} />
```

#### Component-Level Permissions
```typescript
// Dashboard.tsx - Action permissions
const canCreateExpense = useRBAC().canAction('expense:create');
const canApproveExpenses = useRBAC().canAction('expense:approve');

// Conditionally render buttons
{canCreateExpense && (
  <Button onClick={() => setIsExpenseFormOpen(true)}>
    Add Expense
  </Button>
)}
```

#### Data Loading Permissions
```typescript
// useEmployees hook - Data access permissions
if (!canReadEmployees) {
  return { employees: [], isLoading: false };
}
```

### Backend Permission Enforcement

#### API Route Protection
```typescript
// analytics.ts - Route-level permissions
router.get('/', authMiddleware(), cache({ ttl: CACHE_TTL.SHORT }), async (req: any, res) => {
  // All authenticated users can access analytics
  // Data is filtered by companyId automatically
});
```

#### Data Filtering
```typescript
// All dashboard APIs filter by companyId
const expenses = await prisma.expense.findMany({
  where: { companyId: req.user.companyId }
});
```

## Role-Specific Dashboard Behavior

### SuperAdmin Dashboard
- **Access**: All features available
- **Dev Tools**: Seed database button visible
- **Data**: Cross-company data access (if implemented)
- **Navigation**: All links functional

### Admin Dashboard
- **Access**: All features except superadmin-specific tools
- **Dev Tools**: Not available
- **Data**: Full company data access
- **Navigation**: All administrative links functional

### FinanceManager Dashboard
- **Access**: Full financial data and analytics
- **Charts**: All financial charts available
- **Actions**: Expense approval capabilities
- **Navigation**: Financial management links

### Employee Dashboard
- **Access**: Limited to personal and team data
- **Charts**: May show limited employee distribution data
- **Actions**: Can create expenses, limited approvals
- **Navigation**: Basic operational links

### Viewer/Auditor Dashboard
- **Access**: Read-only dashboard
- **Actions**: No action buttons (add expense, approvals hidden)
- **Charts**: All charts visible but read-only
- **Navigation**: Limited to view-only pages

## Security Considerations

### Data Isolation
- **Company Scope**: All data filtered by `companyId`
- **User Scope**: Personal data protected by user permissions
- **Audit Trail**: All dashboard access logged

### Permission Validation
- **Server-Side**: All permissions validated on backend
- **Client-Side**: UI reflects server permissions (not trusted)
- **Real-time**: Permission changes reflected immediately

### Edge Cases
- **Role Changes**: Dashboard updates on role/permission changes
- **Company Switching**: Data refreshes for new company context
- **Session Expiry**: Proper logout and re-authentication

## Testing Scenarios

### Permission Test Cases
1. **SuperAdmin Access**: Verify all features available
2. **Employee Access**: Verify limited actions, full read access
3. **Viewer Access**: Verify read-only mode, no action buttons
4. **Permission Changes**: Verify UI updates on permission changes
5. **Company Isolation**: Verify data isolation between companies

### Security Test Cases
1. **Unauthorized Access**: Attempt direct API access without permissions
2. **Data Leakage**: Verify no cross-company data access
3. **Permission Bypass**: Attempt to perform restricted actions
4. **Session Handling**: Verify proper logout on permission revocation

## Summary

**Dashboard Access**: ✅ **OPEN TO ALL AUTHENTICATED USERS**
**Content Filtering**: ✅ **ROLE-BASED DATA VISIBILITY**
**Action Permissions**: ✅ **GRADUATED ACCESS CONTROL**
**Security**: ✅ **PROPER ISOLATION AND ENFORCEMENT**

The dashboard implements a progressive disclosure pattern where all users can see the dashboard, but content and functionality are filtered based on their specific roles and permissions.
