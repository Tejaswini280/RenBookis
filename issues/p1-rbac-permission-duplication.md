# 🟡 P1 HIGH: RBAC Permission Definitions Duplication

## Issue Summary
Permission definitions are hardcoded in both the Settings component (200+ lines) and RBAC routes, creating maintenance overhead and inconsistency risks.

## Priority & Impact
- **Priority**: P1 (High Maintainability Risk)
- **Severity**: Medium (Code Quality Issue)
- **Business Impact**: Permission changes require updates in multiple places
- **Developer Impact**: High maintenance burden, inconsistency risks

## Technical Details

### Current Duplication Problem
**Location 1**: `src/pages/Settings.tsx:32-200+`
```typescript
// 200+ lines of hardcoded permissions
const permissions = useMemo(() => [
  { id: 'dashboard:view', name: 'View Dashboard', ... },
  { id: 'expenses:view', name: 'View Expenses', ... },
  { id: 'employees:view', name: 'View Employees', ... },
  // ... 200+ more lines
], []);
```

**Location 2**: `server/src/routes/rbac.ts` (scattered permission checks)
```typescript
authorizeAction('rbac:view')
authorizeAction('rbac:manage')
authorizeAction('expense:approve')
// Scattered permission strings
```

### Root Cause Analysis
1. **Frontend duplication**: Settings page hardcodes all permissions for UI display
2. **Backend scattering**: Permission strings scattered across route handlers
3. **No single source of truth**: Changes require updates in multiple files
4. **Inconsistency risk**: Permission names may diverge between frontend/backend

### Impact Assessment
- **Maintenance**: 3x the work for permission changes
- **Consistency**: Risk of frontend/backend permission mismatches
- **Testing**: Difficult to validate permission consistency
- **Scalability**: Adding new permissions requires multiple file updates

## Remediation Steps

### Phase 1: Create Centralized Permission Configuration (1 week)
1. **Create permission constants file**
   ```typescript
   // server/src/config/permissions.ts
   export const PERMISSIONS = {
     // System permissions
     SYSTEM: {
       SUPERADMIN: 'superadmin:access',
       ADMIN: 'admin:access',
     },

     // Dashboard permissions
     DASHBOARD: {
       VIEW: 'dashboard:view',
       STATS: 'dashboard:stats',
       CHARTS: 'dashboard:charts',
       QUICK_ACTIONS: 'dashboard:quick-actions',
     },

     // Expense permissions
     EXPENSES: {
       VIEW: 'expenses:view',
       LIST: 'expenses:list',
       CREATE: 'expenses:create',
       EDIT: 'expenses:edit',
       DELETE: 'expenses:delete',
       APPROVE: 'expenses:approve',
       VIEW_RECEIPTS: 'expenses:view-receipts',
       UPLOAD_RECEIPTS: 'expenses:upload-receipts',
       EXPORT: 'expenses:export',
       IMPORT: 'expenses:import',
       BULK_ACTIONS: 'expenses:bulk-actions',
       CATEGORIES: 'expenses:categories',
       REPORTS: 'expenses:reports',
     },

     // Employee permissions
     EMPLOYEES: {
       VIEW: 'employees:view',
       LIST: 'employees:list',
       CREATE: 'employees:create',
       EDIT: 'employees:edit',
       DELETE: 'employees:delete',
       VIEW_PROFILE: 'employees:view-profile',
       VIEW_SALARY: 'employees:view-salary',
       EDIT_SALARY: 'employees:edit-salary',
       LEAVE_MANAGEMENT: 'employees:leave-management',
       LEAVE_APPROVE: 'employees:leave:approve',
       LEAVE_CREATE: 'employees:leave:create',
       PAYROLL: 'employees:payroll',
       PAYROLL_PROCESS: 'employees:payroll:process',
       ORG_CHART: 'employees:org-chart',
       DEPARTMENTS: 'employees:departments',
       TEAMS: 'employees:teams',
       EXPORT: 'employees:export',
     },

     // Project permissions
     PROJECTS: {
       VIEW: 'projects:view',
       LIST: 'projects:list',
       CREATE: 'projects:create',
       EDIT: 'projects:edit',
       DELETE: 'projects:delete',
       VIEW_DETAILS: 'projects:view-details',
       ASSIGNMENTS: 'projects:assignments',
       BUDGET: 'projects:budget',
       TIMELINE: 'projects:timeline',
       STATUS: 'projects:status',
       EXPORT: 'projects:export',
       GANTT: 'projects:gantt',
     },

     // Time tracking permissions
     TIME_TRACKING: {
       VIEW: 'time-tracking:view',
       LIST: 'time-tracking:list',
       CREATE: 'time-tracking:create',
       EDIT: 'time-tracking:edit',
       DELETE: 'time-tracking:delete',
       APPROVE: 'time-tracking:approve',
       VIEW_OTHERS: 'time-tracking:view-others',
       REPORTS: 'time-tracking:reports',
       EXPORT: 'time-tracking:export',
       BULK_APPROVE: 'time-tracking:bulk-approve',
     },

     // Billing permissions
     BILLING: {
       VIEW: 'billing:view',
       INVOICES: 'billing:invoices',
       CLIENTS: 'billing:clients',
       PAYMENTS: 'billing:payments',
     },

     // RBAC permissions
     RBAC: {
       VIEW: 'rbac:view',
       MANAGE: 'rbac:manage',
     },

     // Reporting permissions
     REPORTS: {
       VIEW: 'reports:view',
       FINANCIAL: 'reports:financial',
       EMPLOYEE: 'reports:employee',
       PROJECT: 'reports:project',
     },

     // Settings permissions
     SETTINGS: {
       VIEW: 'settings:view',
       UPDATE: 'settings:update',
       COMPANY: 'settings:company',
       NOTIFICATIONS: 'settings:notifications',
     },
   } as const;

   // Permission groups for UI organization
   export const PERMISSION_GROUPS = {
     DASHBOARD: 'dashboard',
     EXPENSES: 'expenses',
     EMPLOYEES: 'employees',
     PROJECTS: 'projects',
     TIME_TRACKING: 'time-tracking',
     BILLING: 'billing',
     REPORTS: 'reports',
     SETTINGS: 'settings',
     RBAC: 'rbac',
   } as const;

   // Helper to get all permissions as flat array
   export const ALL_PERMISSIONS = Object.values(PERMISSIONS).flatMap(group =>
     typeof group === 'string' ? [group] : Object.values(group)
   );
   ```

2. **Create permission metadata for UI**
   ```typescript
   // server/src/config/permission-metadata.ts
   import { PERMISSIONS } from './permissions.ts';

   export interface PermissionMetadata {
     id: string;
     name: string;
     description: string;
     category: 'page' | 'feature' | 'action' | 'function';
     group: string;
   }

   export const PERMISSION_METADATA: PermissionMetadata[] = [
     // Dashboard permissions
     {
       id: PERMISSIONS.DASHBOARD.VIEW,
       name: 'View Dashboard',
       description: 'Access to main dashboard overview',
       category: 'page',
       group: 'dashboard'
     },
     {
       id: PERMISSIONS.DASHBOARD.STATS,
       name: 'View Statistics',
       description: 'View dashboard statistics and metrics',
       category: 'feature',
       group: 'dashboard'
     },
     // ... continue for all permissions
   ];
   ```

### Phase 2: Update Settings Component (1 week)
1. **Replace hardcoded permissions**
   ```typescript
   // src/pages/Settings.tsx
   import { PERMISSIONS, PERMISSION_METADATA } from '../../config/permissions';

   // Replace 200+ lines with:
   const permissions = useMemo(() => PERMISSION_METADATA, []);
   ```

2. **Update permission checking logic**
   ```typescript
   // Use constants instead of strings
   const canViewExpenses = canAction(PERMISSIONS.EXPENSES.VIEW);
   const canApproveExpenses = canAction(PERMISSIONS.EXPENSES.APPROVE);
   ```

### Phase 3: Update Backend Routes (1 week)
1. **Replace scattered permission strings**
   ```typescript
   // server/src/routes/rbac.ts
   import { PERMISSIONS } from '../config/permissions.js';

   router.get('/roles', authMiddleware(), authorizeAction(PERMISSIONS.RBAC.VIEW), ...)
   router.post('/roles', authMiddleware(), authorizeAction(PERMISSIONS.RBAC.MANAGE), ...)
   ```

2. **Update all route handlers**
   ```typescript
   // server/src/routes/expenses.ts
   router.get('/', authMiddleware(), authorizeAction(PERMISSIONS.EXPENSES.VIEW), ...)
   router.post('/', authMiddleware(), authorizeAction(PERMISSIONS.EXPENSES.CREATE), ...)
   ```

### Phase 4: Add Validation & Testing (1 week)
1. **Create permission validation script**
   ```typescript
   // scripts/validate-permissions.js
   // Ensure all permissions used in code are defined in constants
   // Check for orphaned permission definitions
   ```

2. **Add tests for permission consistency**
   ```typescript
   // tests/unit/permissions.test.ts
   describe('Permission Constants', () => {
     it('should have all permissions used in routes', () => {
       const usedPermissions = extractPermissionsFromRoutes();
       const definedPermissions = Object.values(PERMISSIONS).flat();

       usedPermissions.forEach(perm => {
         expect(definedPermissions).toContain(perm);
       });
     });
   });
   ```

## Files to Modify
- `server/src/config/permissions.ts` (new file)
- `server/src/config/permission-metadata.ts` (new file)
- `src/pages/Settings.tsx` (major refactor)
- `server/src/routes/*.ts` (update all route files)
- `src/hooks/useRBAC.ts` (update permission checking)

## Acceptance Criteria
- [ ] Single source of truth for all permissions
- [ ] No hardcoded permission strings in components
- [ ] No hardcoded permission strings in routes
- [ ] Permission validation script passes
- [ ] Settings component uses centralized permissions
- [ ] All permission checks use constants
- [ ] Tests validate permission consistency

## Rollback Plan
- Keep old permission strings as fallbacks
- Gradual migration with feature flags
- Comprehensive testing before full switch

## Timeline
- **Week 1**: Create centralized permission configuration
- **Week 2**: Update Settings component
- **Week 3**: Update all backend routes
- **Week 4**: Validation, testing, and deployment

## Related Issues
- RBAC-001: Centralize permission definitions
- MAINT-002: Improve code maintainability
- TEST-005: Add permission validation tests
