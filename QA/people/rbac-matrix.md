# RBAC Matrix - People Page

## Overview
The People page serves as an HR dashboard displaying workforce statistics, quick actions, and navigation to HR modules. Access is controlled through the ProtectedRoute component with pageKey "people", though this specific page key is not explicitly defined in the default role permissions.

## Page-Level Access

### Route Protection
- **Route**: `/app/people`
- **Protection**: `ProtectedRoute` with `pageKey="people"`
- **Authentication**: Required (must be logged in)

### Role-Based Access Matrix

| Role | Access Level | Rationale | Page Access | Actions Allowed |
|------|-------------|-----------|-------------|-----------------|
| SuperAdmin | Full Access | Complete system administration | ✅ | All HR operations |
| Admin | Full Access | Administrative oversight | ✅ | All HR operations |
| HRManager | Full Access | Primary HR responsibility | ✅ | All HR operations |
| FinanceManager | Read-Only | May need employee data for financial planning | ✅ | View statistics only |
| ProjectManager | Limited | May manage team members | ✅ | View team statistics |
| Accountant | Read-Only | May need headcount data for budgeting | ✅ | View statistics only |
| Manager | Limited | May manage direct reports | ✅ | View team statistics |
| Employee | Restricted | Can view own data only | ✅ | View personal statistics |
| Viewer | Read-Only | Audit and compliance viewing | ✅ | View statistics only |
| Auditor | Read-Only | Compliance and audit access | ✅ | View statistics only |

## Data Access Permissions

### Employee Statistics
**Action**: `employees:read`
- **SuperAdmin**: ✅ Full employee list and details
- **Admin**: ✅ Full employee list and details
- **HRManager**: ✅ Full employee list and details
- **FinanceManager**: ✅ Aggregate counts only (no PII)
- **ProjectManager**: ⚠️ Team members only
- **Accountant**: ✅ Aggregate counts only
- **Manager**: ⚠️ Direct reports only
- **Employee**: ❌ No access (would show 0 or personal data only)
- **Viewer**: ✅ Aggregate counts only
- **Auditor**: ✅ Aggregate counts only

### Leave Request Data
**Action**: `leave:approve` or `employees:read`
- **SuperAdmin**: ✅ View all leave requests
- **Admin**: ✅ View all leave requests
- **HRManager**: ✅ View all leave requests
- **FinanceManager**: ❌ No access
- **ProjectManager**: ⚠️ Team leave requests
- **Accountant**: ❌ No access
- **Manager**: ⚠️ Direct reports' leave
- **Employee**: ⚠️ Own leave requests only
- **Viewer**: ✅ View all (read-only)
- **Auditor**: ✅ View all (read-only)

### Payroll Data
**Action**: `payroll:read`
- **SuperAdmin**: ✅ Full payroll data
- **Admin**: ✅ Full payroll data
- **HRManager**: ⚠️ Limited payroll access
- **FinanceManager**: ✅ Full payroll data
- **ProjectManager**: ❌ No access
- **Accountant**: ✅ Full payroll data
- **Manager**: ❌ No access
- **Employee**: ❌ No access
- **Viewer**: ❌ No access
- **Auditor**: ✅ Full payroll data (audit purposes)

## UI Element Visibility Matrix

### Header Section
| Element | SuperAdmin | Admin | HRManager | FinanceManager | ProjectManager | Accountant | Manager | Employee | Viewer | Auditor |
|---------|------------|-------|-----------|----------------|----------------|------------|---------|----------|--------|---------|
| Page Title | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Page Description | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Total Employees Badge | ✅ | ✅ | ✅ | ⚠️* | ⚠️* | ⚠️* | ⚠️* | ❌ | ✅ | ✅ |
| Pending Leave Badge | ✅ | ✅ | ✅ | ❌ | ⚠️* | ❌ | ⚠️* | ⚠️* | ✅ | ✅ |
| Hours Today Badge | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

*Filtered by role/permissions

### Quick Actions Section
| Action Button | SuperAdmin | Admin | HRManager | FinanceManager | ProjectManager | Accountant | Manager | Employee | Viewer | Auditor |
|----------------|------------|-------|-----------|----------------|----------------|------------|---------|----------|--------|---------|
| Add Employee | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Log Time | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Approve Requests | ✅ | ✅ | ✅ | ❌ | ⚠️* | ❌ | ⚠️* | ❌ | ❌ | ❌ |

*Only for their team/direct reports

### Statistics Cards
| Card | SuperAdmin | Admin | HRManager | FinanceManager | ProjectManager | Accountant | Manager | Employee | Viewer | Auditor |
|------|------------|-------|-----------|----------------|----------------|------------|---------|----------|--------|---------|
| Total Employees | ✅ | ✅ | ✅ | ⚠️* | ⚠️* | ⚠️* | ⚠️* | ❌ | ✅ | ✅ |
| Leave Requests | ✅ | ✅ | ✅ | ❌ | ⚠️* | ❌ | ⚠️* | ⚠️* | ✅ | ✅ |
| Hours This Week | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Pending Approvals | ✅ | ✅ | ✅ | ❌ | ⚠️* | ❌ | ⚠️* | ❌ | ✅ | ✅ |

### Module Navigation
| Module | SuperAdmin | Admin | HRManager | FinanceManager | ProjectManager | Accountant | Manager | Employee | Viewer | Auditor |
|--------|------------|-------|-----------|----------------|----------------|------------|---------|----------|--------|---------|
| Employee Management | ✅ | ✅ | ✅ | ❌ | ⚠️* | ❌ | ⚠️* | ⚠️* | ✅ | ✅ |
| Time Tracking | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Leave Management | ✅ | ✅ | ✅ | ❌ | ⚠️* | ❌ | ⚠️* | ⚠️* | ✅ | ✅ |
| Payroll | ✅ | ✅ | ⚠️* | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ |
| Work Tracking | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ | ❌ | ✅ | ✅ |

### Recent Activity Section
| Section | SuperAdmin | Admin | HRManager | FinanceManager | ProjectManager | Accountant | Manager | Employee | Viewer | Auditor |
|---------|------------|-------|-----------|----------------|----------------|------------|---------|----------|--------|---------|
| Recent Leave Requests | ✅ | ✅ | ✅ | ❌ | ⚠️* | ❌ | ⚠️* | ⚠️* | ✅ | ✅ |
| Team Productivity | ✅ | ✅ | ✅ | ✅ | ⚠️* | ✅ | ⚠️* | ⚠️* | ✅ | ✅ |

## Data Filtering Rules

### Employee Data Filtering
```typescript
// Pseudocode for data filtering logic
if (user.role === 'Employee') {
  // Show only current user's data or hide sensitive stats
  showPersonalStats = true;
  showTeamStats = false;
} else if (user.role === 'Manager' || user.role === 'ProjectManager') {
  // Show direct reports data
  showTeamStats = true;
  filterByManager = user.id;
} else if (hasPermission('employees:read')) {
  // Show all data
  showAllStats = true;
} else {
  // Show aggregate counts only
  showAggregatesOnly = true;
}
```

### Leave Request Filtering
```typescript
// Filter leave requests based on role
if (user.role === 'Employee') {
  leaveRequests = leaveRequests.filter(req => req.employeeId === user.id);
} else if (user.role === 'Manager') {
  leaveRequests = leaveRequests.filter(req =>
    user.directReports?.includes(req.employeeId)
  );
} else if (!hasPermission('leave:approve')) {
  // Hide pending requests that user can't approve
  leaveRequests = leaveRequests.filter(req => req.status !== 'Pending');
}
```

## Security Considerations

### Data Exposure Risks
1. **Salary Information**: Only accessible to authorized roles (HR, Finance, SuperAdmin)
2. **Personal Data**: PII filtered based on role and relationship
3. **Leave Details**: Sensitive leave reasons may be restricted

### Audit Trail
- Page access logged via ProtectedRoute
- Data access may be logged at API level
- Actions (approvals, etc.) should be audited

### Permission Inheritance
- SuperAdmin bypasses all restrictions
- Admin inherits most permissions
- Role-specific permissions override defaults
- Individual user permissions can override role defaults

## Implementation Notes

### Current Implementation Status
- Route protection exists but page permissions may need refinement
- Data filtering not fully implemented in frontend (relies on backend)
- UI shows all elements regardless of permissions (needs conditional rendering)

### Recommended Improvements
1. Add explicit "people" page permission to role definitions
2. Implement client-side data filtering for additional security
3. Add conditional UI rendering based on permissions
4. Implement proper audit logging for sensitive data access