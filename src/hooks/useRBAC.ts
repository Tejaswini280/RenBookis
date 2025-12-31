import { useCallback } from 'react';
import { useAuth } from './useAuth';
import { useSettings } from './useSettings';

export type RBACAction =
  | 'expense:create'
  | 'expense:edit'
  | 'expense:delete'
  | 'expense:approve'
  | 'invoice:updateStatus'
  | 'bill:markPaid'
  | 'leave:create'
  | 'leave:update'
  | 'leave:delete'
  | 'leave:approve'
  | 'settings:update'
  | 'rbac:manage'
  | 'vendor:create'
  | 'vendor:edit'
  | 'vendor:delete'
  | 'vendor:bills:create'
  | 'vendor:bills:edit'
  | 'vendor:bills:delete'
  | 'session:read'
  | 'session:admin'
  | 'payroll:read'
  | 'payroll:create'
  | 'payroll:approve'
  | 'employees:create'
  | 'employees:update'
  | 'employees:delete'
  | 'employees:view';

// Default role permissions - fallback if no RBAC is configured
const defaultRolePermissions: Record<string, { actions: RBACAction[]; pages: string[] }> = {
  SuperAdmin: {
    actions: ['expense:create', 'expense:edit', 'expense:delete', 'expense:approve', 'invoice:updateStatus', 'bill:markPaid', 'leave:create', 'leave:update', 'leave:delete', 'leave:approve', 'settings:update', 'rbac:manage', 'vendor:create', 'vendor:edit', 'vendor:delete', 'vendor:bills:create', 'vendor:bills:edit', 'vendor:bills:delete', 'session:read', 'session:admin', 'payroll:read', 'payroll:create', 'payroll:approve', 'employees:create', 'employees:update', 'employees:delete', 'employees:view'],
    pages: ['dashboard', 'expenses', 'employees', 'projects', 'time-tracking', 'reports', 'billing', 'analytics', 'recurring', 'documents', 'settings', 'integrations', 'bank-feeds', 'accounting-sync', 'rbac', 'notifications', 'multi-company', 'bank-integration', 'advanced-analytics', 'anomalies', 'vendors', 'bills', 'superadmin', 'work-tracking', 'payroll', 'benefits']
  },
  Admin: {
    actions: ['expense:create', 'expense:edit', 'expense:delete', 'expense:approve', 'invoice:updateStatus', 'bill:markPaid', 'leave:create', 'leave:update', 'leave:delete', 'leave:approve', 'settings:update', 'rbac:manage', 'vendor:create', 'vendor:edit', 'vendor:delete', 'vendor:bills:create', 'vendor:bills:edit', 'vendor:bills:delete', 'session:read', 'session:admin', 'payroll:read', 'payroll:create', 'payroll:approve', 'employees:create', 'employees:update', 'employees:delete', 'employees:view'],
    pages: ['dashboard', 'expenses', 'employees', 'projects', 'time-tracking', 'reports', 'billing', 'analytics', 'recurring', 'documents', 'settings', 'integrations', 'bank-feeds', 'accounting-sync', 'rbac', 'anomalies', 'work-tracking']
  },
  FinanceManager: {
    actions: ['expense:create', 'expense:edit', 'expense:delete', 'expense:approve', 'invoice:updateStatus', 'bill:markPaid', 'vendor:create', 'vendor:edit', 'vendor:delete', 'vendor:bills:create', 'vendor:bills:edit', 'vendor:bills:delete', 'payroll:read', 'payroll:create', 'payroll:approve', 'employees:view'],
    pages: ['dashboard', 'expenses', 'billing', 'analytics', 'reports', 'recurring', 'documents', 'settings', 'anomalies']
  },
  HRManager: {
    actions: ['expense:create', 'leave:create', 'leave:update', 'leave:delete', 'leave:approve', 'employees:create', 'employees:update', 'employees:delete', 'employees:view'],
    pages: ['dashboard', 'employees', 'time-tracking', 'projects', 'reports', 'documents', 'settings']
  },
  ProjectManager: {
    actions: ['expense:create', 'expense:edit'],
    pages: ['dashboard', 'projects', 'time-tracking', 'expenses', 'employees', 'reports', 'documents']
  },
  Accountant: {
    actions: ['expense:create', 'expense:edit', 'expense:delete', 'expense:approve', 'invoice:updateStatus', 'bill:markPaid', 'vendor:create', 'vendor:edit', 'vendor:delete', 'vendor:bills:create', 'vendor:bills:edit', 'vendor:bills:delete', 'payroll:read', 'employees:view'],
    pages: ['dashboard', 'expenses', 'billing', 'analytics', 'reports', 'recurring', 'documents', 'anomalies']
  },
  Manager: {
    actions: ['expense:create', 'expense:edit', 'expense:approve', 'leave:create', 'leave:update', 'leave:approve', 'employees:view'],
    pages: ['dashboard', 'expenses', 'employees', 'time-tracking', 'projects', 'reports', 'documents']
  },
  Employee: {
    actions: ['expense:create', 'expense:edit', 'leave:create', 'leave:update', 'session:read', 'payroll:read', 'employees:view'],
    pages: ['dashboard', 'expenses', 'time-tracking', 'projects', 'documents']
  },
  Viewer: {
    actions: [],
    pages: ['dashboard', 'expenses', 'employees', 'projects', 'time-tracking', 'reports', 'documents']
  },
  Auditor: {
    actions: [],
    pages: ['dashboard', 'expenses', 'employees', 'projects', 'time-tracking', 'reports', 'documents']
  }
};

export const useRBAC = () => {
  const { user } = useAuth();
  useSettings(); // Keep hook call for consistency

  const getRolePerms = () => {
    if (!user) return { actions: [] as RBACAction[], pages: [] as string[] };

    // SuperAdmin always has access to everything
    if (user.isSuperAdmin) {
      return {
        actions: defaultRolePermissions.SuperAdmin.actions,
        pages: defaultRolePermissions.SuperAdmin.pages
      };
    }

    // Get permissions from user object (populated by backend)
    if (user.permissions && user.permissions.length > 0) {
      const allPerms = user.permissions;

      // Separate actions and pages based on naming conventions
      const actions = allPerms.filter((p: string) =>
        p.includes(':create') || p.includes(':edit') || p.includes(':delete') ||
        p.includes(':approve') || p.includes(':upload') || p.includes(':export') ||
        p.includes(':import') || p.includes(':bulk') || p.includes(':manage') ||
        p.includes(':update') || p.includes(':send') || p.includes(':mark') ||
        p.includes(':run') || p.includes(':schedule') || p.includes(':configure') ||
        p.includes(':connect') || p.includes(':disconnect') || p.includes(':sync') ||
        p.includes(':reconcile')
      );

      // Map permissions to pages based on resource
      const pages: string[] = [];
      allPerms.forEach((perm: string) => {
        const [resource] = perm.split(':');
        switch (resource) {
          case 'dashboard':
            if (!pages.includes('dashboard')) pages.push('dashboard');
            break;
          case 'expense':
            if (!pages.includes('expenses')) pages.push('expenses');
            break;
          case 'employee':
            if (!pages.includes('employees')) pages.push('employees');
            break;
          case 'project':
            if (!pages.includes('projects')) pages.push('projects');
            break;
          case 'time':
          case 'time-tracking':
            if (!pages.includes('time-tracking')) pages.push('time-tracking');
            break;
          case 'report':
          case 'reports':
            if (!pages.includes('reports')) pages.push('reports');
            break;
          case 'billing':
          case 'invoice':
            if (!pages.includes('billing')) pages.push('billing');
            break;
          case 'analytic':
          case 'analytics':
            if (!pages.includes('analytics')) pages.push('analytics');
            if (!pages.includes('anomalies')) pages.push('anomalies');
            break;
          case 'recurring':
            if (!pages.includes('recurring')) pages.push('recurring');
            break;
          case 'document':
          case 'documents':
            if (!pages.includes('documents')) pages.push('documents');
            break;
          case 'setting':
          case 'settings':
            if (!pages.includes('settings')) pages.push('settings');
            break;
          case 'integration':
          case 'integrations':
            if (!pages.includes('integrations')) pages.push('integrations');
            break;
          case 'bank-feeds':
            if (!pages.includes('bank-feeds')) pages.push('bank-feeds');
            break;
          case 'accounting-sync':
            if (!pages.includes('accounting-sync')) pages.push('accounting-sync');
            break;
          case 'rbac':
            if (!pages.includes('rbac')) pages.push('rbac');
            break;
          case 'notification':
          case 'notifications':
            if (!pages.includes('notifications')) pages.push('notifications');
            break;
          case 'vendor':
          case 'vendors':
            if (!pages.includes('vendors')) pages.push('vendors');
            break;
          case 'bill':
          case 'bills':
            if (!pages.includes('bills')) pages.push('bills');
            break;
        }
      });

      return {
        actions: actions as RBACAction[],
        pages
      };
    }

    // Fallback to default permissions
    const defaults = defaultRolePermissions[user.role] || { actions: [], pages: [] };
    return {
      actions: defaults.actions,
      pages: defaults.pages
    };
  };

  const canAction = useCallback((action: RBACAction): boolean => {
    // SuperAdmin always has access to all actions
    if (user?.isSuperAdmin) {
      return true;
    }

    const { actions } = getRolePerms();

    // Check for exact match first
    if (actions.includes(action)) {
      return true;
    }

    // Permission names are now consistent between frontend and backend

    return false;
  }, [user?.isSuperAdmin, user?.role]);

  const canPage = useCallback((pageKey: string): boolean => {
    // SuperAdmin always has access to all pages
    if (user?.isSuperAdmin) {
      return true;
    }

    // Check user's permissions directly (from backend)
    if (user?.permissions && user.permissions.length > 0) {
      // Check if user has any permission for this page
      const hasPagePermission = user.permissions.some((permission: string) =>
        permission.startsWith(`${pageKey}:`)
      );
      if (hasPagePermission) {
        return true;
      }
    }

    // Fallback to processed permissions
    const { pages } = getRolePerms();

    // Check for exact match first (for backward compatibility)
    if (pages.includes(pageKey)) {
      return true;
    }

    // Check for permissions that start with the page key (e.g., "dashboard:view" for "dashboard")
    const hasPagePermission = pages.some(permission => permission.startsWith(`${pageKey}:`));
    if (hasPagePermission) {
      return true;
    }

    // Check for view permissions specifically (e.g., "dashboard:view", "expenses:view")
    const hasViewPermission = pages.some(permission => permission === `${pageKey}:view`);
    if (hasViewPermission) {
      return true;
    }

    return false;
  }, [user?.isSuperAdmin, user?.role, user?.permissions]);

  // Check if user has any permission from a list
  const canAny = (permissions: string[]): boolean => {
    const { actions, pages } = getRolePerms();
    const allPermissions = [...actions, ...pages];
    return permissions.some(permission => allPermissions.includes(permission));
  };

  // Check if user has all permissions from a list
  const canAll = (permissions: string[]): boolean => {
    const { actions, pages } = getRolePerms();
    const allPermissions = [...actions, ...pages];
    return permissions.every(permission => allPermissions.includes(permission));
  };

  // Backward-compatible alias
  const can = canAction;
  
  return { 
    can, 
    canAction, 
    canPage, 
    canAny,
    canAll,
    role: user?.role,
    permissions: getRolePerms()
  };
};


