import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Building2, Users, CreditCard, ChevronDown, ChevronRight, Bell, Shield, ChevronUp } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { PermissionMatrix } from '../components/rbac/PermissionMatrix';
import { PermissionAuditLogs } from '../components/ui/PermissionAuditLogs';
import { useSettings } from '../hooks/useSettings';
import { api } from '../lib/api';

import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { NotificationPreferences } from '../components/settings/NotificationPreferences';
import { UserFeedbackSystem } from '../components/feedback/UserFeedbackSystem';
import { AdvancedApprovalWorkflows } from '../components/approvals/AdvancedApprovalWorkflows';

export const Settings: React.FC = () => {
  const { settings, save, saveRemote, isSaving } = useSettings();
  const [rbacDraftActions, setRbacDraftActions] = useState<Record<string, string[]>>({});
  const [rbacDraftPages, setRbacDraftPages] = useState<Record<string, string[]>>({});
  const [rateCards, setRateCards] = useState<Array<{ id: string; role: string; hourlyRate: number; effectiveFrom?: string; effectiveTo?: string }>>([]);
  const [newRateCard, setNewRateCard] = useState<{ role: string; hourlyRate: string }>({ role: '', hourlyRate: '' });
  const [editingRateCardId, setEditingRateCardId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState<{ role: string; hourlyRate: string; effectiveFrom?: string; effectiveTo?: string }>({ role: '', hourlyRate: '' });
  
  // Local state for form inputs to prevent focus loss
  const [localSettings, setLocalSettings] = useState(settings);
  const [departments, setDepartments] = useState<string[]>([]);
  const [teams, setTeams] = useState<string[]>([]);

  // Load permissions from database instead of hardcoded definitions
  const [dbPermissions, setDbPermissions] = useState<any[]>([]);
  const [loadingPermissions, setLoadingPermissions] = useState(true);

  // Load permissions from database
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const response = await api.get('/rbac/permissions');
        setDbPermissions(response.permissions || []);
      } catch (error) {
        console.error('Failed to load permissions:', error);
        // Fallback to empty array if API fails
        setDbPermissions([]);
      } finally {
        setLoadingPermissions(false);
      }
    };
    loadPermissions();
  }, []);

  // Enhanced permission definitions with comprehensive granularity
  const permissions = useMemo(() => {
    // If we have database permissions, use them
    if (dbPermissions.length > 0) {
      return dbPermissions.map(perm => ({
        id: perm.name,
        name: perm.action.charAt(0).toUpperCase() + perm.action.slice(1).replace('_', ' '),
        resource: perm.resource,
        action: perm.action,
        description: perm.description,
        category: perm.action.includes('view') || perm.action.includes('list') ? 'page' :
                 perm.action.includes('create') || perm.action.includes('edit') || perm.action.includes('delete') ? 'action' : 'feature',
        group: perm.resource
      }));
    }

    // Fallback to hardcoded permissions if database is empty
    return [
    // Dashboard permissions
    { id: 'dashboard:view', name: 'View Dashboard', description: 'Access to main dashboard overview', category: 'page', group: 'dashboard' },
    { id: 'dashboard:stats', name: 'View Statistics', description: 'View dashboard statistics and metrics', category: 'feature', group: 'dashboard' },
    { id: 'dashboard:recent', name: 'View Recent Items', description: 'View recent expenses and activities', category: 'feature', group: 'dashboard' },
    { id: 'dashboard:charts', name: 'View Charts', description: 'View expense charts and graphs', category: 'feature', group: 'dashboard' },
    { id: 'dashboard:quick-actions', name: 'Quick Actions', description: 'Access to quick action buttons', category: 'feature', group: 'dashboard' },
    
    // Expenses page permissions
    { id: 'expenses:view', name: 'View Expenses', description: 'Access to expenses page', category: 'page', group: 'expenses' },
    { id: 'expenses:list', name: 'List Expenses', description: 'View list of all expenses', category: 'feature', group: 'expenses' },
    { id: 'expenses:search', name: 'Search Expenses', description: 'Search and filter expenses', category: 'feature', group: 'expenses' },
    { id: 'expenses:create', name: 'Create Expense', description: 'Create new expense entries', category: 'action', group: 'expenses' },
    { id: 'expenses:edit', name: 'Edit Expenses', description: 'Edit existing expense details', category: 'action', group: 'expenses' },
    { id: 'expenses:delete', name: 'Delete Expenses', description: 'Delete expense records', category: 'action', group: 'expenses' },
    { id: 'expenses:approve', name: 'Approve Expenses', description: 'Approve or reject expense requests', category: 'action', group: 'expenses' },
    { id: 'expenses:view-receipts', name: 'View Receipts', description: 'View expense receipt images', category: 'feature', group: 'expenses' },
    { id: 'expenses:upload-receipts', name: 'Upload Receipts', description: 'Upload receipt images for expenses', category: 'action', group: 'expenses' },
    { id: 'expenses:export', name: 'Export Expenses', description: 'Export expenses to CSV/Excel', category: 'function', group: 'expenses' },
    { id: 'expenses:import', name: 'Import Expenses', description: 'Import expenses from CSV/Excel', category: 'function', group: 'expenses' },
    { id: 'expenses:bulk-actions', name: 'Bulk Actions', description: 'Perform bulk operations on expenses', category: 'action', group: 'expenses' },
    { id: 'expenses:categories', name: 'Manage Categories', description: 'Create/edit/delete expense categories', category: 'action', group: 'expenses' },
    { id: 'expenses:reports', name: 'Expense Reports', description: 'Generate expense reports', category: 'feature', group: 'expenses' },
    
    // Employees page permissions
    { id: 'employees:view', name: 'View Employees', description: 'Access to employees page', category: 'page', group: 'employees' },
    { id: 'employees:list', name: 'List Employees', description: 'View list of all employees', category: 'feature', group: 'employees' },
    { id: 'employees:create', name: 'Create Employee', description: 'Add new employees to the system', category: 'action', group: 'employees' },
    { id: 'employees:edit', name: 'Edit Employee', description: 'Edit employee information', category: 'action', group: 'employees' },
    { id: 'employees:delete', name: 'Delete Employee', description: 'Remove employees from system', category: 'action', group: 'employees' },
    { id: 'employees:view-profile', name: 'View Profiles', description: 'View detailed employee profiles', category: 'feature', group: 'employees' },
    { id: 'employees:view-salary', name: 'View Salary Info', description: 'View employee salary information', category: 'feature', group: 'employees' },
    { id: 'employees:edit-salary', name: 'Edit Salary Info', description: 'Modify employee salary details', category: 'action', group: 'employees' },
    { id: 'employees:leave-management', name: 'Leave Management', description: 'Access to leave request system', category: 'feature', group: 'employees' },
    { id: 'employees:leave-approve', name: 'Approve Leave', description: 'Approve or reject leave requests', category: 'action', group: 'employees' },
    { id: 'employees:leave-create', name: 'Create Leave Request', description: 'Submit leave requests', category: 'action', group: 'employees' },
    { id: 'employees:payroll', name: 'Payroll Management', description: 'Access to payroll system', category: 'feature', group: 'employees' },
    { id: 'employees:payroll-process', name: 'Process Payroll', description: 'Process employee payroll', category: 'action', group: 'employees' },
    { id: 'employees:org-chart', name: 'Organization Chart', description: 'View company organization structure', category: 'feature', group: 'employees' },
    { id: 'employees:departments', name: 'Manage Departments', description: 'Create/edit/delete departments', category: 'action', group: 'employees' },
    { id: 'employees:teams', name: 'Manage Teams', description: 'Create/edit/delete teams', category: 'action', group: 'employees' },
    { id: 'employees:export', name: 'Export Employee Data', description: 'Export employee information', category: 'function', group: 'employees' },
    
    // Projects page permissions
    { id: 'projects:view', name: 'View Projects', description: 'Access to projects page', category: 'page', group: 'projects' },
    { id: 'projects:list', name: 'List Projects', description: 'View list of all projects', category: 'feature', group: 'projects' },
    { id: 'projects:create', name: 'Create Project', description: 'Create new projects', category: 'action', group: 'projects' },
    { id: 'projects:edit', name: 'Edit Project', description: 'Edit project details', category: 'action', group: 'projects' },
    { id: 'projects:delete', name: 'Delete Project', description: 'Delete project records', category: 'action', group: 'projects' },
    { id: 'projects:view-details', name: 'View Project Details', description: 'View comprehensive project information', category: 'feature', group: 'projects' },
    { id: 'projects:assignments', name: 'Manage Assignments', description: 'Assign employees to projects', category: 'action', group: 'projects' },
    { id: 'projects:budget', name: 'Manage Budget', description: 'Set and modify project budgets', category: 'action', group: 'projects' },
    { id: 'projects:timeline', name: 'Manage Timeline', description: 'Set project timelines and milestones', category: 'action', group: 'projects' },
    { id: 'projects:status', name: 'Update Status', description: 'Change project status', category: 'action', group: 'projects' },
    { id: 'projects:export', name: 'Export Projects', description: 'Export project data', category: 'function', group: 'projects' },
    { id: 'projects:gantt', name: 'Gantt Charts', description: 'View project Gantt charts', category: 'feature', group: 'projects' },
    
    // Time Tracking page permissions
    { id: 'time-tracking:view', name: 'View Time Tracking', description: 'Access to time tracking page', category: 'page', group: 'time-tracking' },
    { id: 'time-tracking:list', name: 'List Time Entries', description: 'View time tracking entries', category: 'feature', group: 'time-tracking' },
    { id: 'time-tracking:create', name: 'Create Time Entry', description: 'Log time for projects/tasks', category: 'action', group: 'time-tracking' },
    { id: 'time-tracking:edit', name: 'Edit Time Entry', description: 'Modify time entries', category: 'action', group: 'time-tracking' },
    { id: 'time-tracking:delete', name: 'Delete Time Entry', description: 'Remove time entries', category: 'action', group: 'time-tracking' },
    { id: 'time-tracking:approve', name: 'Approve Time', description: 'Approve or reject time entries', category: 'action', group: 'time-tracking' },
    { id: 'time-tracking:view-others', name: 'View Others Time', description: 'View time entries of other employees', category: 'feature', group: 'time-tracking' },
    { id: 'time-tracking:reports', name: 'Time Reports', description: 'Generate time tracking reports', category: 'feature', group: 'time-tracking' },
    { id: 'time-tracking:export', name: 'Export Time Data', description: 'Export time tracking data', category: 'function', group: 'time-tracking' },
    { id: 'time-tracking:bulk-approve', name: 'Bulk Approve', description: 'Approve multiple time entries', category: 'action', group: 'time-tracking' },
    
    // Reports page permissions
    { id: 'reports:view', name: 'View Reports', description: 'Access to reports page', category: 'page', group: 'reports' },
    { id: 'reports:expense', name: 'Expense Reports', description: 'Generate expense reports', category: 'feature', group: 'reports' },
    { id: 'reports:financial', name: 'Financial Reports', description: 'Generate financial statements', category: 'feature', group: 'reports' },
    { id: 'reports:employee', name: 'Employee Reports', description: 'Generate employee reports', category: 'feature', group: 'reports' },
    { id: 'reports:project', name: 'Project Reports', description: 'Generate project reports', category: 'feature', group: 'reports' },
    { id: 'reports:aging', name: 'Aging Reports', description: 'Generate AR/AP aging reports', category: 'feature', group: 'reports' },
    { id: 'reports:export-pdf', name: 'Export PDF', description: 'Export reports to PDF format', category: 'function', group: 'reports' },
    { id: 'reports:export-excel', name: 'Export Excel', description: 'Export reports to Excel format', category: 'function', group: 'reports' },
    { id: 'reports:schedule', name: 'Schedule Reports', description: 'Schedule automated reports', category: 'feature', group: 'reports' },
    { id: 'reports:custom', name: 'Custom Reports', description: 'Create custom report templates', category: 'action', group: 'reports' },
    
    // Billing page permissions
    { id: 'billing:view', name: 'View Billing', description: 'Access to billing page', category: 'page', group: 'billing' },
    { id: 'billing:invoices', name: 'Manage Invoices', description: 'Access to invoice management', category: 'feature', group: 'billing' },
    { id: 'billing:create-invoice', name: 'Create Invoice', description: 'Create new invoices', category: 'action', group: 'billing' },
    { id: 'billing:edit-invoice', name: 'Edit Invoice', description: 'Modify existing invoices', category: 'action', group: 'billing' },
    { id: 'billing:delete-invoice', name: 'Delete Invoice', description: 'Remove invoices', category: 'action', group: 'billing' },
    { id: 'billing:send-invoice', name: 'Send Invoice', description: 'Send invoices to clients', category: 'action', group: 'billing' },
    { id: 'billing:update-status', name: 'Update Invoice Status', description: 'Change invoice status', category: 'action', group: 'billing' },
    { id: 'billing:clients', name: 'Manage Clients', description: 'Access to client management', category: 'feature', group: 'billing' },
    { id: 'billing:create-client', name: 'Create Client', description: 'Add new clients', category: 'action', group: 'billing' },
    { id: 'billing:edit-client', name: 'Edit Client', description: 'Modify client information', category: 'action', group: 'billing' },
    { id: 'billing:delete-client', name: 'Delete Client', description: 'Remove clients', category: 'action', group: 'billing' },
    { id: 'billing:payments', name: 'Manage Payments', description: 'Access to payment tracking', category: 'feature', group: 'billing' },
    { id: 'billing:mark-paid', name: 'Mark Bills Paid', description: 'Mark bills as paid', category: 'action', group: 'billing' },
    { id: 'billing:export', name: 'Export Billing Data', description: 'Export billing information', category: 'function', group: 'billing' },
    
    // Analytics page permissions
    { id: 'analytics:view', name: 'View Analytics', description: 'Access to analytics page', category: 'page', group: 'analytics' },
    { id: 'analytics:dashboard', name: 'Analytics Dashboard', description: 'View analytics dashboard', category: 'feature', group: 'analytics' },
    { id: 'analytics:charts', name: 'View Charts', description: 'View analytics charts and graphs', category: 'feature', group: 'analytics' },
    { id: 'analytics:financial', name: 'Financial Analytics', description: 'Access to financial analytics', category: 'feature', group: 'analytics' },
    { id: 'analytics:operational', name: 'Operational Analytics', description: 'Access to operational metrics', category: 'feature', group: 'analytics' },
    { id: 'analytics:forecasting', name: 'Forecasting', description: 'Access to predictive analytics', category: 'feature', group: 'analytics' },
    { id: 'analytics:export', name: 'Export Analytics', description: 'Export analytics data', category: 'function', group: 'analytics' },
    { id: 'analytics:custom-queries', name: 'Custom Queries', description: 'Create custom analytics queries', category: 'action', group: 'analytics' },
    { id: 'analytics:real-time', name: 'Real-time Data', description: 'Access to real-time analytics', category: 'feature', group: 'analytics' },
    
    // Recurring Expenses page permissions
    { id: 'recurring:view', name: 'View Recurring', description: 'Access to recurring expenses page', category: 'page', group: 'recurring' },
    { id: 'recurring:list', name: 'List Templates', description: 'View recurring expense templates', category: 'feature', group: 'recurring' },
    { id: 'recurring:create', name: 'Create Template', description: 'Create new recurring templates', category: 'action', group: 'recurring' },
    { id: 'recurring:edit', name: 'Edit Template', description: 'Modify recurring templates', category: 'action', group: 'recurring' },
    { id: 'recurring:delete', name: 'Delete Template', description: 'Remove recurring templates', category: 'action', group: 'recurring' },
    { id: 'recurring:run-now', name: 'Run Template', description: 'Manually trigger recurring expenses', category: 'action', group: 'recurring' },
    { id: 'recurring:schedule', name: 'Manage Schedule', description: 'Set recurring schedules', category: 'action', group: 'recurring' },
    { id: 'recurring:export', name: 'Export Templates', description: 'Export recurring templates', category: 'function', group: 'recurring' },
    
    // Documents page permissions
    { id: 'documents:view', name: 'View Documents', description: 'Access to documents page', category: 'page', group: 'documents' },
    { id: 'documents:list', name: 'List Documents', description: 'View document library', category: 'feature', group: 'documents' },
    { id: 'documents:upload', name: 'Upload Documents', description: 'Upload new documents', category: 'action', group: 'documents' },
    { id: 'documents:download', name: 'Download Documents', description: 'Download documents', category: 'action', group: 'documents' },
    { id: 'documents:preview', name: 'Preview Documents', description: 'Preview document contents', category: 'feature', group: 'documents' },
    { id: 'documents:edit', name: 'Edit Documents', description: 'Edit document metadata', category: 'action', group: 'documents' },
    { id: 'documents:delete', name: 'Delete Documents', description: 'Remove documents', category: 'action', group: 'documents' },
    { id: 'documents:share', name: 'Share Documents', description: 'Share documents with others', category: 'action', group: 'documents' },
    { id: 'documents:organize', name: 'Organize Documents', description: 'Create folders and organize', category: 'action', group: 'documents' },
    { id: 'documents:search', name: 'Search Documents', description: 'Search document library', category: 'feature', group: 'documents' },
    { id: 'documents:export', name: 'Export Document List', description: 'Export document inventory', category: 'function', group: 'documents' },
    
    // Settings page permissions
    { id: 'settings:view', name: 'View Settings', description: 'Access to settings page', category: 'page', group: 'settings' },
    { id: 'settings:company', name: 'Company Settings', description: 'Access to company information', category: 'feature', group: 'settings' },
    { id: 'settings:financial', name: 'Financial Settings', description: 'Access to financial configuration', category: 'feature', group: 'settings' },
    { id: 'settings:preferences', name: 'Preferences', description: 'Access to system preferences', category: 'feature', group: 'settings' },
    { id: 'settings:notifications', name: 'Notification Settings', description: 'Access to notification configuration', category: 'feature', group: 'settings' },
    { id: 'settings:security', name: 'Security Settings', description: 'Access to security configuration', category: 'feature', group: 'settings' },
    { id: 'settings:permissions', name: 'Permission Settings', description: 'Access to role and permission management', category: 'feature', group: 'settings' },
    { id: 'settings:organization', name: 'Organization Settings', description: 'Access to org structure management', category: 'feature', group: 'settings' },
    { id: 'settings:update', name: 'Update Settings', description: 'Modify system settings', category: 'action', group: 'settings' },
    { id: 'settings:export-config', name: 'Export Configuration', description: 'Export system configuration', category: 'function', group: 'settings' },
    { id: 'settings:import-config', name: 'Import Configuration', description: 'Import system configuration', category: 'function', group: 'settings' },
    
    // Integrations page permissions
    { id: 'integrations:view', name: 'View Integrations', description: 'Access to integrations page', category: 'page', group: 'integrations' },
    { id: 'integrations:list', name: 'List Integrations', description: 'View available integrations', category: 'feature', group: 'integrations' },
    { id: 'integrations:connect', name: 'Connect Integrations', description: 'Connect to external services', category: 'action', group: 'integrations' },
    { id: 'integrations:disconnect', name: 'Disconnect Integrations', description: 'Disconnect from external services', category: 'action', group: 'integrations' },
    { id: 'integrations:configure', name: 'Configure Integrations', description: 'Configure integration settings', category: 'action', group: 'integrations' },
    { id: 'integrations:webhooks', name: 'Manage Webhooks', description: 'Configure webhook endpoints', category: 'action', group: 'integrations' },
    
    // Bank Feeds page permissions
    { id: 'bank-feeds:view', name: 'View Bank Feeds', description: 'Access to bank feeds page', category: 'page', group: 'bank-feeds' },
    { id: 'bank-feeds:list', name: 'List Bank Accounts', description: 'View connected bank accounts', category: 'feature', group: 'bank-feeds' },
    { id: 'bank-feeds:connect', name: 'Connect Bank', description: 'Connect new bank accounts', category: 'action', group: 'bank-feeds' },
    { id: 'bank-feeds:disconnect', name: 'Disconnect Bank', description: 'Disconnect bank accounts', category: 'action', group: 'bank-feeds' },
    { id: 'bank-feeds:sync', name: 'Sync Transactions', description: 'Sync bank transactions', category: 'action', group: 'bank-feeds' },
    { id: 'bank-feeds:reconcile', name: 'Reconcile Transactions', description: 'Reconcile bank transactions', category: 'action', group: 'bank-feeds' },
    
    // Accounting Sync page permissions
    { id: 'accounting-sync:view', name: 'View Accounting Sync', description: 'Access to accounting sync page', category: 'page', group: 'accounting-sync' },
    { id: 'accounting-sync:configure', name: 'Configure Sync', description: 'Configure accounting sync settings', category: 'action', group: 'accounting-sync' },
    { id: 'accounting-sync:sync-now', name: 'Sync Now', description: 'Manually trigger sync', category: 'action', group: 'accounting-sync' },
    { id: 'accounting-sync:view-logs', name: 'View Sync Logs', description: 'View synchronization logs', category: 'feature', group: 'accounting-sync' },
    
    // Global function permissions
    { id: 'export:data', name: 'Export Data', description: 'Export data to CSV/Excel', category: 'function', group: 'global' },
    { id: 'import:data', name: 'Import Data', description: 'Import data from files', category: 'function', group: 'global' },
    { id: 'delete:records', name: 'Delete Records', description: 'Permanently delete records', category: 'function', group: 'global' },
    { id: 'audit:logs', name: 'View Audit Logs', description: 'Access audit and activity logs', category: 'function', group: 'global' },
    { id: 'bulk:operations', name: 'Bulk Operations', description: 'Perform bulk operations on data', category: 'function', group: 'global' },
    { id: 'advanced:search', name: 'Advanced Search', description: 'Use advanced search features', category: 'function', group: 'global' },
    { id: 'data:backup', name: 'Data Backup', description: 'Create data backups', category: 'function', group: 'global' },
    { id: 'data:restore', name: 'Data Restore', description: 'Restore data from backups', category: 'function', group: 'global' },
    { id: 'system:maintenance', name: 'System Maintenance', description: 'Access system maintenance tools', category: 'function', group: 'global' },
    { id: 'user:management', name: 'User Management', description: 'Manage system users', category: 'function', group: 'global' },
    ];
  }, [dbPermissions]);

  const roles = useMemo(() => [
    { id: 'SuperAdmin', name: 'Super Admin', description: 'Full system access with no restrictions', color: 'var(--color-error-600)' },
    { id: 'Admin', name: 'Administrator', description: 'Full administrative access with some restrictions', color: 'var(--color-primary-600)' },
    { id: 'FinanceManager', name: 'Finance Manager', description: 'Financial operations and reporting access', color: 'var(--color-success-600)' },
    { id: 'HRManager', name: 'HR Manager', description: 'Human resources and employee management access', color: 'var(--color-primary-700)' },
    { id: 'ProjectManager', name: 'Project Manager', description: 'Project and time tracking management access', color: 'var(--color-warning-600)' },
    { id: 'Accountant', name: 'Accountant', description: 'Financial data and reporting access', color: 'var(--color-primary-500)' },
    { id: 'Manager', name: 'Manager', description: 'Team management and approval access', color: 'var(--color-success-500)' },
    { id: 'Employee', name: 'Employee', description: 'Basic user access with limited permissions', color: 'var(--color-neutral-500)' },
    { id: 'Viewer', name: 'Viewer', description: 'Read-only access to assigned areas', color: 'var(--color-neutral-400)' },
    { id: 'Auditor', name: 'Auditor', description: 'Audit and compliance review access', color: 'var(--color-primary-600)' },
  ], []);

  // Get role permission sets from database
  const [rolePermissionSets, setRolePermissionSets] = useState<Record<string, string[]>>({});

  // Load role permissions when permissions are loaded
  useEffect(() => {
    const loadRolePermissions = async () => {
      if (loadingPermissions || dbPermissions.length === 0) return;

      try {
        const rolesResponse = await api.get('/rbac/roles?includePermissions=true');
        const sets: Record<string, string[]> = {};

        rolesResponse.roles?.forEach((role: any) => {
          sets[role.name] = role.permissions?.map((p: any) => p.name) || [];
        });

        // If no roles found, use fallback
        if (Object.keys(sets).length === 0) {
          sets.SuperAdmin = permissions.map(p => p.id);
          sets.Admin = permissions.filter(p =>
            !p.id.includes('system:maintenance') &&
            !p.id.includes('data:backup') &&
            !p.id.includes('data:restore')
          ).map(p => p.id);
          sets.FinanceManager = permissions.filter(p =>
            p.group === 'expenses' || p.group === 'billing' || p.group === 'analytics' ||
            p.group === 'reports' || p.group === 'recurring' || p.group === 'documents'
          ).map(p => p.id);
          sets.HRManager = permissions.filter(p =>
            p.group === 'employees' || p.group === 'time-tracking' || p.group === 'projects'
          ).map(p => p.id);
          sets.ProjectManager = permissions.filter(p =>
            p.group === 'projects' || p.group === 'time-tracking'
          ).map(p => p.id);
          sets.Accountant = permissions.filter(p =>
            p.group === 'expenses' || p.group === 'billing' || p.group === 'analytics' ||
            p.group === 'reports' || p.group === 'recurring'
          ).map(p => p.id);
          sets.Manager = permissions.filter(p =>
            p.group === 'expenses' || p.group === 'employees' || p.group === 'time-tracking' ||
            p.group === 'projects' || p.group === 'reports'
          ).map(p => p.id);
          sets.Employee = permissions.filter(p =>
            p.group === 'expenses' || p.group === 'time-tracking' || p.group === 'projects' ||
            p.group === 'documents'
          ).map(p => p.id);
          sets.Viewer = permissions.filter(p =>
            p.category === 'page' || p.category === 'feature'
          ).map(p => p.id);
          sets.Auditor = permissions.filter(p =>
            p.category === 'page' || p.category === 'feature' || p.id === 'audit:logs'
          ).map(p => p.id);
        }

        setRolePermissionSets(sets);
      } catch (error) {
        console.error('Failed to load role permissions:', error);
        // Use fallback permissions
        const sets: Record<string, string[]> = {};
        sets.SuperAdmin = permissions.map(p => p.id);
        sets.Admin = permissions.filter(p =>
          !p.id.includes('system:maintenance') &&
          !p.id.includes('data:backup') &&
          !p.id.includes('data:restore')
        ).map(p => p.id);
        sets.FinanceManager = permissions.filter(p =>
          p.group === 'expenses' || p.group === 'billing' || p.group === 'analytics' ||
          p.group === 'reports' || p.group === 'recurring' || p.group === 'documents'
        ).map(p => p.id);
        sets.HRManager = permissions.filter(p =>
          p.group === 'employees' || p.group === 'time-tracking' || p.group === 'projects'
        ).map(p => p.id);
        sets.ProjectManager = permissions.filter(p =>
          p.group === 'projects' || p.group === 'time-tracking'
        ).map(p => p.id);
        sets.Accountant = permissions.filter(p =>
          p.group === 'expenses' || p.group === 'billing' || p.group === 'analytics' ||
          p.group === 'reports' || p.group === 'recurring'
        ).map(p => p.id);
        sets.Manager = permissions.filter(p =>
          p.group === 'expenses' || p.group === 'employees' || p.group === 'time-tracking' ||
          p.group === 'projects' || p.group === 'reports'
        ).map(p => p.id);
        sets.Employee = permissions.filter(p =>
          p.group === 'expenses' || p.group === 'time-tracking' || p.group === 'projects' ||
          p.group === 'documents'
        ).map(p => p.id);
        sets.Viewer = permissions.filter(p =>
          p.category === 'page' || p.category === 'feature'
        ).map(p => p.id);
        sets.Auditor = permissions.filter(p =>
          p.category === 'page' || p.category === 'feature' || p.id === 'audit:logs'
        ).map(p => p.id);

        setRolePermissionSets(sets);
      }
    };

    loadRolePermissions();
  }, [loadingPermissions, dbPermissions, permissions]);

  // Utility functions for permission management
  const applyRoleTemplate = (roleId: string) => {
    const template = rolePermissionSets[roleId];
    if (template) {
      const newPermissions = { ...currentPermissions };
      newPermissions[roleId] = template;
      handlePermissionsChange(newPermissions);
    }
  };

  const resetRolePermissions = (roleId: string) => {
    const newPermissions = { ...currentPermissions };
    newPermissions[roleId] = [];
    handlePermissionsChange(newPermissions);
  };

  const resetAllPermissions = () => {
    const newPermissions: Record<string, string[]> = {};
    roles.forEach(role => {
      newPermissions[role.id] = [];
    });
    handlePermissionsChange(newPermissions);
  };

  const applyAllTemplates = () => {
    const newPermissions: Record<string, string[]> = {};
    roles.forEach(role => {
      newPermissions[role.id] = rolePermissionSets[role.id] || [];
    });
    handlePermissionsChange(newPermissions);
  };

  const [open, setOpen] = useState<Record<string, boolean>>({ company: false, financial: false, preferences: false, notifications: false, security: false, permissions: false, org: false, userPerms: false });
  const [editing, setEditing] = useState<Record<string, boolean>>({});
  const [confirm, setConfirm] = useState<{ open: boolean; title?: string; desc?: string; onYes?: () => void; variant?: 'danger' | 'primary' }>({ open: false });
  const [userListOpen, setUserListOpen] = useState<{ open: boolean; context?: string }>({ open: false });
  const [showRoleSummary, setShowRoleSummary] = useState<boolean>(false);
  const [showPermissionMatrix, setShowPermissionMatrix] = useState<boolean>(false);

  // Debounced save function to prevent focus loss
  const debouncedSave = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return (updates: Partial<typeof localSettings>) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          save(updates);
        }, 300);
      };
    })(),
    [save]
  );

  // Update local settings when server settings change
  useEffect(() => {
    setLocalSettings(settings);
    setDepartments(settings.rbac?.departments || []);
    setTeams(settings.rbac?.teams || []);
  }, [settings]);

  useEffect(() => {
    const load = async () => {
      try {
        const me = await api.get('/companies/me');
        const actions = me.rbac?.actions || {};
        const pages = me.rbac?.pages || {};
        
        // Set the draft permissions
        setRbacDraftActions(actions);
        setRbacDraftPages(pages);
        
        try {
          const list = await api.get('/ratecards');
          setRateCards((list || []).map((r: { id: string; role: string; hourlyRate: number | string; effectiveFrom?: string; effectiveTo?: string }) => ({ 
            id: r.id, 
            role: r.role, 
            hourlyRate: Number(r.hourlyRate || 0), 
            effectiveFrom: r.effectiveFrom, 
            effectiveTo: r.effectiveTo 
          })));
        } catch (_error) {
          // Rate cards not available, continue without them
        }
      } catch (_error) {
        // Company data not available, continue with defaults
      }
    };
    load();
  }, []);
  
  // Convert current permissions to new format using metadata (group/category)
  const currentPermissions = useMemo(() => {
    const result: Record<string, string[]> = {};
    
    // Combine pages and actions
    roles.forEach(role => {
      const pages = rbacDraftPages[role.id] || [];
      const actions = rbacDraftActions[role.id] || [];
      result[role.id] = [...pages, ...actions];
    });
    
    return result;
  }, [rbacDraftPages, rbacDraftActions, roles]);

  // Handle permission changes: detect by metadata instead of brittle prefixes
  const handlePermissionsChange = (newPermissions: Record<string, string[]>) => {
    const allById = new Map<string, any>(permissions.map(p => [p.id, p]));
    const newPages: Record<string, string[]> = {};
    const newActions: Record<string, string[]> = {};

    Object.entries(newPermissions).forEach(([role, list]) => {
      const pages: string[] = [];
      const actions: string[] = [];
      list.forEach(id => {
        const meta = allById.get(id);
        if (!meta) return;
        if (meta.category === 'page' || meta.category === 'feature' || meta.category === 'function') {
          pages.push(id);
        } else {
          actions.push(id);
        }
      });
      newPages[role] = pages;
      newActions[role] = actions;
    });

    setRbacDraftPages(newPages);
    setRbacDraftActions(newActions);

    // Debounced autosave of RBAC state for real-time sync
    debouncedSave({ rbac: { actions: newActions, pages: newPages } } as any);
  };

  // Handle local setting changes
  const handleLocalSettingChange = (updates: Partial<typeof localSettings>) => {
    setLocalSettings(prev => ({ ...prev, ...updates }));
    debouncedSave(updates);
  };



  // Removed scroll restoration hacks that caused jumping

  // Handle department creation
  const handleAddDepartment = async (name: string) => {
    if (!name.trim()) return;
    const newDepartments = [...departments, name.trim()];
    setDepartments(newDepartments);
    const updates = { rbac: { ...localSettings.rbac, departments: newDepartments } };
    setLocalSettings(prev => ({ ...prev, ...updates }));
    try {
      await saveRemote(updates);
    } catch (error) {
      console.error('Failed to save department:', error);
      // Revert on failure
      setDepartments(departments);
    }
  };

  // Handle team creation
  const handleAddTeam = async (name: string) => {
    if (!name.trim()) return;
    const newTeams = [...teams, name.trim()];
    setTeams(newTeams);
    const updates = { rbac: { ...localSettings.rbac, teams: newTeams } };
    setLocalSettings(prev => ({ ...prev, ...updates }));
    try {
      await saveRemote(updates);
    } catch (error) {
      console.error('Failed to save team:', error);
      // Revert on failure
      setTeams(teams);
    }
  };

  const currencyOptions = [
    { value: 'USD', label: 'USD' },
    { value: 'EUR', label: 'EUR' },
    { value: 'GBP', label: 'GBP' },
    { value: 'INR', label: 'INR' },
    { value: 'AUD', label: 'AUD' },
    { value: 'CAD', label: 'CAD' },
    { value: 'JPY', label: 'JPY' },
  ];

  const Section: React.FC<{ id: string; title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ id, title, icon, children }) => (
    <Card key={id}>
      <button 
        type="button"
        className="w-full flex items-center mb-6" 
        onClick={() => setOpen(prev => ({ ...prev, [id]: !prev[id] }))}
        aria-expanded={open[id]}
        aria-controls={`section-${id}`}
      >
        <div className="flex items-center flex-1">
          {open[id] ? <ChevronDown className="h-5 w-5 text-gray-400 mr-2" /> : <ChevronRight className="h-5 w-5 text-gray-400 mr-2" />}
          <div className="flex items-center">
            {icon}
            <h2 id={`section-${id}-title`} className="text-xl font-semibold text-gray-900 dark:text-gray-100 ml-2">{title}</h2>
          </div>
        </div>
      </button>
      {open[id] && (
        <div id={`section-${id}`} role="region" aria-labelledby={`section-${id}-title`}>
          {children}
        </div>
      )}
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Settings</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage company, financials, preferences, security and permissions</p>
        </div>
      </div>

      <Section id="company" title="Company Information" icon={<Building2 className="h-6 w-6 text-gray-400" />}>
        <div className="space-y-6">
          <div className="flex justify-end gap-2">
            {!editing.company ? (
              <Button variant="secondary" size="sm" onClick={() => setEditing(prev => ({ ...prev, company: true }))}>Edit</Button>
            ) : (
              <>
                <Button size="sm" onClick={async () => { await saveRemote(); setEditing(prev => ({ ...prev, company: false })); }}>Save</Button>
                <Button size="sm" variant="secondary" onClick={() => { setLocalSettings(settings); setEditing(prev => ({ ...prev, company: false })); }}>Cancel</Button>
              </>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input key="company-name" label="Company Name" value={localSettings.companyName} onChange={(e) => handleLocalSettingChange({ companyName: e.target.value })} disabled={!editing.company} />
            <Input key="tax-id" label="Tax ID / EIN" value={localSettings.taxId} onChange={(e) => handleLocalSettingChange({ taxId: e.target.value })} disabled={!editing.company} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select key="industry" label="Industry" options={[{ value: 'technology', label: 'Technology' },{ value: 'finance', label: 'Finance' },{ value: 'healthcare', label: 'Healthcare' },{ value: 'retail', label: 'Retail' },{ value: 'other', label: 'Other' }]} value={localSettings.industry} onValueChange={(value) => handleLocalSettingChange({ industry: value })} disabled={!editing.company} />
            <Input key="founded-year" label="Founded Year" value={String(localSettings.foundedYear || '')} type="number" onChange={(e) => handleLocalSettingChange({ foundedYear: Number(e.target.value) || null })} disabled={!editing.company} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">Address</label>
            <textarea rows={3} className="block w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 dark:disabled:bg-slate-900" value={localSettings.address} onChange={(e) => handleLocalSettingChange({ address: e.target.value })} disabled={!editing.company} />
          </div>
        </div>
      </Section>

      <Section id="financial" title="Financial Settings" icon={<CreditCard className="h-6 w-6 text-gray-400" />}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Select key="currency" label="Base Currency" options={currencyOptions} value={localSettings.currency} onValueChange={(value) => handleLocalSettingChange({ currency: value })} disabled={!editing.financial} />
          <Select key="fiscal-year" label="Fiscal Year Start" options={[{ value: 'January', label: 'January' },{ value: 'April', label: 'April' },{ value: 'July', label: 'July' },{ value: 'October', label: 'October' }]} value={localSettings.fiscalYearStart} onValueChange={(value) => handleLocalSettingChange({ fiscalYearStart: value })} disabled={!editing.financial} />
          <Select key="timezone" label="Timezone" options={[{ value: 'America/Los_Angeles', label: 'America/Los_Angeles' },{ value: 'Asia/Kolkata', label: 'Asia/Kolkata' },{ value: 'Europe/London', label: 'Europe/London' },{ value: 'Australia/Sydney', label: 'Australia/Sydney' }]} value={localSettings.timezone} onValueChange={(value) => handleLocalSettingChange({ timezone: value })} disabled={!editing.financial} />
        </div>
        <div className="flex justify-end gap-2 mt-4">
          {!editing.financial ? (
            <Button variant="secondary" size="sm" onClick={() => setEditing(prev => ({ ...prev, financial: true }))}>Edit</Button>
          ) : (
            <>
              <Button size="sm" onClick={async () => { await saveRemote(); setEditing(prev => ({ ...prev, financial: false })); }}>Save</Button>
              <Button size="sm" variant="secondary" onClick={() => { setLocalSettings(settings); setEditing(prev => ({ ...prev, financial: false })); }}>Cancel</Button>
            </>
          )}
        </div>
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Rate Cards</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <Input key="new-role" label="Role" value={newRateCard.role} onChange={(e) => setNewRateCard({ ...newRateCard, role: e.target.value })} />
            <Input key="new-rate" label="Hourly Rate" type="number" value={newRateCard.hourlyRate} onChange={(e) => setNewRateCard({ ...newRateCard, hourlyRate: e.target.value })} />
            <div></div>
            <Button onClick={async () => {
              if (!newRateCard.role || !newRateCard.hourlyRate) return;
              const created = await api.post('/ratecards', { role: newRateCard.role, hourlyRate: Number(newRateCard.hourlyRate) });
              setRateCards(prev => [...prev, { 
                id: created.id, 
                role: created.role, 
                hourlyRate: Number(created.hourlyRate || 0), 
                effectiveFrom: created.effectiveFrom, 
                effectiveTo: created.effectiveTo 
              }]);
              setNewRateCard({ role: '', hourlyRate: '' });
            }}>Add Rate</Button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
              <thead className="bg-gray-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Role</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Hourly Rate</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
                {rateCards.map((rc) => (
                  <tr key={rc.id}>
                    <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100">
                      {editingRateCardId === rc.id ? (
                        <Input key={`edit-role-${rc.id}`} value={editingDraft.role} onChange={(e) => setEditingDraft({ ...editingDraft, role: e.target.value })} />
                      ) : rc.role}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100">
                      {editingRateCardId === rc.id ? (
                        <Input key={`edit-rate-${rc.id}`} type="number" value={editingDraft.hourlyRate} onChange={(e) => setEditingDraft({ ...editingDraft, hourlyRate: e.target.value })} />
                      ) : `$${rc.hourlyRate.toFixed(2)}`}
                    </td>
                    <td className="px-4 py-2 text-right space-x-2">
                      {editingRateCardId === rc.id ? (
                        <>
                          <Button size="sm" onClick={async () => {
                            const updated = await api.patch(`/ratecards/${rc.id}`, { role: editingDraft.role, hourlyRate: Number(editingDraft.hourlyRate) });
                            setRateCards(prev => prev.map(p => p.id === rc.id ? { 
                              id: updated.id, 
                              role: updated.role, 
                              hourlyRate: Number(updated.hourlyRate || 0), 
                              effectiveFrom: updated.effectiveFrom, 
                              effectiveTo: updated.effectiveTo 
                            } : p));
                            setEditingRateCardId(null);
                          }}>Save</Button>
                          <Button size="sm" variant="secondary" onClick={() => setEditingRateCardId(null)}>Cancel</Button>
                        </>
                      ) : (
                        <>
                          <Button size="sm" variant="secondary" onClick={() => { setEditingRateCardId(rc.id); setEditingDraft({ role: rc.role, hourlyRate: String(rc.hourlyRate) }); }}>Edit</Button>
                          <Button size="sm" variant="danger" onClick={() => setConfirm({ open: true, title: 'Delete rate card?', desc: 'This action cannot be undone.', variant: 'danger', onYes: async () => { await api.delete(`/ratecards/${rc.id}` as any); setRateCards(prev => prev.filter(p => p.id !== rc.id)); setConfirm({ open: false }); } })}>Delete</Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {rateCards.length === 0 && (
                  <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-500">No rate cards configured</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section id="preferences" title="Preferences" icon={<Building2 className="h-6 w-6 text-gray-400" />}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <label className="inline-flex items-center space-x-2">
            <input type="checkbox" checked={!!localSettings.requireApproval} onChange={(e) => handleLocalSettingChange({ requireApproval: e.target.checked })} disabled={!editing.preferences} />
            <span>Require manager approval for expenses</span>
          </label>
          <label className="inline-flex items-center space-x-2">
            <input type="checkbox" checked={!!localSettings.autoApproveUnder} onChange={(e) => handleLocalSettingChange({ autoApproveUnder: e.target.checked })} disabled={!editing.preferences} />
            <span>Auto-approve small expenses</span>
          </label>
          <div>
            <Input
              label="Auto-approve threshold (amount)"
              type="number"
              value={String(localSettings.autoApproveThreshold ?? '')}
              onChange={(e) => handleLocalSettingChange({ autoApproveThreshold: e.target.value === '' ? null : Number(e.target.value) })}
              disabled={!editing.preferences}
            />
          </div>
          <label className="inline-flex items-center space-x-2">
            <input type="checkbox" checked={!!localSettings.requireReceipts} onChange={(e) => handleLocalSettingChange({ requireReceipts: e.target.checked })} disabled={!editing.preferences} />
            <span>Receipts required</span>
          </label>
          <label className="inline-flex items-center space-x-2">
            <input type="checkbox" defaultChecked={localStorage.getItem('renbooks_search_enabled') !== 'false'} onChange={(e) => localStorage.setItem('renbooks_search_enabled', e.target.checked ? 'true' : 'false')} />
            <span>Enable global search</span>
          </label>
          <label className="inline-flex items-center space-x-2">
            <input type="checkbox" defaultChecked={localStorage.getItem('renbooks_docs_search_enabled') !== 'false'} onChange={(e) => localStorage.setItem('renbooks_docs_search_enabled', e.target.checked ? 'true' : 'false')} />
            <span>Enable documents search</span>
          </label>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          {!editing.preferences ? (
            <Button variant="secondary" size="sm" onClick={() => setEditing(prev => ({ ...prev, preferences: true }))}>Edit</Button>
          ) : (
            <>
              <Button size="sm" onClick={async () => { await saveRemote(); setEditing(prev => ({ ...prev, preferences: false })); }}>Save</Button>
              <Button size="sm" variant="secondary" onClick={() => { setLocalSettings(settings); setEditing(prev => ({ ...prev, preferences: false })); }}>Cancel</Button>
            </>
          )}
        </div>
      </Section>

      <Section id="notifications" title="Notifications" icon={<Bell className="h-6 w-6 text-gray-400" />}>
        <NotificationPreferences />
      </Section>

      <Section id="security" title="Security" icon={<Shield className="h-6 w-6 text-gray-400" />}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <label className="inline-flex items-center space-x-2">
            <input type="checkbox" checked={!!localSettings.security?.mfaRequired} onChange={(e) => handleLocalSettingChange({ security: { ...(localSettings.security || {}), mfaRequired: e.target.checked } })} disabled={!editing.security} />
            <span>Require MFA</span>
          </label>
          <div>
            <Input label="Session Timeout (minutes)" type="number" value={String(localSettings.security?.sessionTimeoutMinutes ?? 60)} onChange={(e) => handleLocalSettingChange({ security: { ...(localSettings.security || {}), sessionTimeoutMinutes: Number(e.target.value) || 0 } })} disabled={!editing.security} />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          {!editing.security ? (
            <Button variant="secondary" size="sm" onClick={() => setEditing(prev => ({ ...prev, security: true }))}>Edit</Button>
          ) : (
            <>
              <Button size="sm" onClick={async () => { await saveRemote(); setEditing(prev => ({ ...prev, security: false })); }}>Save</Button>
              <Button size="sm" variant="secondary" onClick={() => { setLocalSettings(settings); setEditing(prev => ({ ...prev, security: false })); }}>Cancel</Button>
            </>
          )}
        </div>
      </Section>

      <Section id="permissions" title="User, Roles & Permissions" icon={<Users className="h-6 w-6 text-gray-400" />}>
        {/* Common buttons for both sections */}
        <div className="flex items-center justify-end mb-4 space-x-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirm({ open: true, title: 'Reset all permissions?', desc: 'This will remove all permissions for all roles.', variant: 'danger', onYes: () => { resetAllPermissions(); setConfirm({ open: false }); } })}
            className="bg-red-50 text-red-700 hover:bg-red-100 border-red-200"
          >
            Reset All
          </Button>
          <Button
            onClick={() => setConfirm({ open: true, title: 'Save permissions?', desc: 'Persist the current permission changes to the server.', onYes: async () => { await saveRemote({ rbac: { actions: rbacDraftActions, pages: rbacDraftPages } }); setConfirm({ open: false }); } })}
            isLoading={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Save Permissions
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setEditing(prev => ({ ...prev, permissions: !prev.permissions }))}>{editing.permissions ? 'Done' : 'Edit'}</Button>
        </div>
        {/* Roles Overview with collapsible icon */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center cursor-pointer" onClick={(e) => {
            e.preventDefault();
            setShowRoleSummary(v => !v);
          }}>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Roles Overview</h3>
            <span className="ml-2">
              {showRoleSummary ? (
                <ChevronUp className="h-5 w-5 text-gray-500" />
              ) : (
                <ChevronDown className="h-5 w-5 text-gray-500" />
              )}
            </span>
          </div>
        </div>
        {showRoleSummary && (
        <div className="mb-6 space-y-4">
          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={applyAllTemplates}
              className="bg-green-50 text-green-700 hover:bg-green-100 border-green-200"
            >
              Apply All Role Templates
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const newPermissions = { ...currentPermissions };
                Object.keys(newPermissions).forEach(roleId => {
                  newPermissions[roleId] = permissions.filter(p => p.category === 'page').map(p => p.id);
                });
                handlePermissionsChange(newPermissions);
              }}
              className="bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200"
            >
              Grant All Page Access
            </Button>
          </div>

          {/* Role Permission Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map(role => {
              const rolePermissions = currentPermissions[role.id] || [];
              const total = permissions.length;
              const granted = rolePermissions.length;
              const percentage = Math.round((granted / total) * 100);
              const pagePermissions = rolePermissions.filter(p => permissions.find(perm => perm.id === p)?.category === 'page').length;
              const actionPermissions = rolePermissions.filter(p => permissions.find(perm => perm.id === p)?.category === 'action').length;
              const functionPermissions = rolePermissions.filter(p => permissions.find(perm => perm.id === p)?.category === 'function').length;
              
              return (
                <Card key={role.id} className="p-4">
                  <div className="flex items-center space-x-3 mb-3">
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: role.color }}
                    />
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">{role.name}</h4>
                      <p className="text-sm text-gray-500">{role.description}</p>
                    </div>
                    <Badge variant={percentage > 80 ? "success" : percentage > 50 ? "warning" : "secondary"}>
                      {percentage}%
                    </Badge>
                  </div>
                  
                  {/* Permission Breakdown */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Pages:</span>
                      <span className="font-medium">{pagePermissions}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Actions:</span>
                      <span className="font-medium">{actionPermissions}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Functions:</span>
                      <span className="font-medium">{functionPermissions}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2">
                      <span className="text-gray-600">Total:</span>
                      <span className="font-medium">{granted} / {total}</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="h-2 rounded-full transition-all duration-300"
                        style={{ 
                          width: `${percentage}%`,
                          backgroundColor: role.color 
                        }}
                      />
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  {/* The 'readOnly' variable is not defined in this scope, so this block is commented out. */}
                  {/* If 'readOnly' was intended to be a state variable, it would need to be added. */}
                  {/* For now, the buttons are always visible. */}
                  <div className="flex items-center space-x-2 mt-3">
                    {rolePermissionSets[role.id] && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => applyRoleTemplate(role.id)}
                        className="text-xs px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100"
                      >
                        Apply Template
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => resetRolePermissions(role.id)}
                      className="text-xs px-2 py-1 bg-red-50 text-red-700 hover:bg-red-100"
                    >
                      Reset
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setUserListOpen({ open: true, context: role.id })}
                      className="text-xs px-2 py-1 bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200"
                    >Users</Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
        )}

        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center cursor-pointer" onClick={(e) => {
            e.preventDefault();
            setShowPermissionMatrix(v => !v);
          }}>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Permission Matrix</h3>
            <span className="ml-2">
              {showPermissionMatrix ? (
                <ChevronUp className="h-5 w-5 text-gray-500" />
              ) : (
                <ChevronDown className="h-5 w-5 text-gray-500" />
              )}
            </span>
          </div>
        </div>
        {showPermissionMatrix && (
          <div className="border rounded-lg">
            <div className="overflow-x-auto" style={{ maxWidth: '100%' }}>
              <PermissionMatrix />
            </div>
          </div>
        )}

        {/* User Permissions Section */}
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center cursor-pointer" onClick={(e) => {
            e.preventDefault();
            setOpen(prev => ({ ...prev, userPerms: !prev.userPerms }));
          }}>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">User Permissions</h3>
            <span className="ml-2">
              {open.userPerms ? (
                <ChevronUp className="h-5 w-5 text-gray-500" />
              ) : (
                <ChevronDown className="h-5 w-5 text-gray-500" />
              )}
            </span>
          </div>
        </div>
        {open.userPerms && (
          <div className="space-y-4">
            {/* Mock users data - replace with API call */}
            {[
              { id: '1', name: 'John Doe', email: 'john@example.com', role: 'Admin', permissions: 45, pages: 12, actions: 28, functions: 5 },
              { id: '2', name: 'Jane Smith', email: 'jane@example.com', role: 'Manager', permissions: 32, pages: 8, actions: 20, functions: 4 },
              { id: '3', name: 'Bob Wilson', email: 'bob@example.com', role: 'Employee', permissions: 18, pages: 5, actions: 10, functions: 3 },
              { id: '4', name: 'Alice Brown', email: 'alice@example.com', role: 'Viewer', permissions: 12, pages: 3, actions: 7, functions: 2 }
            ].map(user => (
              <Card key={user.id} className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-300 dark:bg-slate-600 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {user.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">{user.name}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Badge variant="secondary">{user.role}</Badge>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {user.permissions} permissions
                    </span>
                  </div>
                </div>
                
                {/* Permission Metrics */}
                <div className="grid grid-cols-3 gap-4 mb-3 text-sm">
                  <div className="text-center">
                    <div className="text-gray-600 dark:text-gray-400">Pages</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{user.pages}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-600 dark:text-gray-400">Actions</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{user.actions}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-600 dark:text-gray-400">Functions</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{user.functions}</div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setUserListOpen({ open: true, context: `user-${user.id}` })}
                    className="text-xs px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100"
                  >
                    Edit Permissions
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setUserListOpen({ open: true, context: `role-${user.role}` })}
                    className="text-xs px-2 py-1 bg-gray-50 text-gray-700 hover:bg-gray-100"
                  >
                    Change Role
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Section>

      {/* Permission Audit Logs */}
      <Section id="audit" title="Permission Audit Logs" icon={<Shield className="h-6 w-6 text-gray-400" />}>
        <PermissionAuditLogs />
      </Section>

      {/* Organization Management (Admin) */}
      <Section id="org" title="Organization Management" icon={<Building2 className="h-6 w-6 text-gray-400" />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Departments</h3>
            <div className="flex items-center space-x-2">
              <Input 
                key="new-department" 
                placeholder="New department name" 
                onKeyDown={async (e) => {
                  if (e.key === 'Enter') {
                    const name = (e.target as HTMLInputElement).value.trim();
                    if (!name) return;
                    await handleAddDepartment(name);
                    (e.target as HTMLInputElement).value = '';
                  }
                }} 
              />
              <Button onClick={async () => {
                const input = document.querySelector('input[placeholder="New department name"]') as HTMLInputElement;
                if (input) {
                  const name = input.value.trim();
                  if (!name) return;
                  await handleAddDepartment(name);
                  input.value = '';
                }
              }}>Add</Button>
            </div>
            {departments.length > 0 && (
              <div className="mt-4 space-y-2">
                {departments.map((dept, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-slate-700 rounded">
                    <span className="text-sm text-gray-700 dark:text-gray-300">{dept}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const newDepts = departments.filter((_, i) => i !== index);
                        setDepartments(newDepts);
                        handleLocalSettingChange({ rbac: { ...localSettings.rbac, departments: newDepts } });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">Tip: Use Employees page to assign teams and managers.</div>
          </Card>
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Teams</h3>
            <div className="flex items-center space-x-2">
              <Input 
                key="new-team" 
                placeholder="New team name" 
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const name = (e.target as HTMLInputElement).value.trim();
                    if (!name) return;
                    handleAddTeam(name);
                    (e.target as HTMLInputElement).value = '';
                  }
                }} 
              />
              <Button onClick={async () => {
                const input = document.querySelector('input[placeholder="New team name"]') as HTMLInputElement;
                if (input) {
                  const name = input.value.trim();
                  if (!name) return;
                  await handleAddTeam(name);
                  input.value = '';
                }
              }}>Add</Button>
            </div>
            {teams.length > 0 && (
              <div className="mt-4 space-y-2">
                {teams.map((team, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-slate-700 rounded">
                    <span className="text-sm text-gray-700 dark:text-gray-300">{team}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const newTeams = teams.filter((_, i) => i !== index);
                        setTeams(newTeams);
                        handleLocalSettingChange({ rbac: { ...localSettings.rbac, teams: newTeams } });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">Teams can be mapped to departments in a future update.</div>
          </Card>
        </div>
      </Section>

      {/* User Feedback & Customization */}
      <Section id="feedback" title="Feedback & Customization" icon={<Bell className="h-6 w-6 text-gray-400" />}>
        <UserFeedbackSystem />
      </Section>

      {/* Advanced Approval Workflows */}
      <Section id="approvals" title="Approval Workflows" icon={<Shield className="h-6 w-6 text-gray-400" />}>
        <AdvancedApprovalWorkflows />
      </Section>

      {/* Confirm Dialog */}
      <ConfirmDialog open={confirm.open} title={confirm.title} description={confirm.desc} variant={confirm.variant} onConfirm={() => { confirm.onYes?.(); }} onCancel={() => setConfirm({ open: false })} />

      {/* Users Modal (placeholder for managing users tied to role/template) */}
      <Modal isOpen={userListOpen.open} onClose={() => setUserListOpen({ open: false })} title="Users">
        <p className="text-sm text-gray-600 dark:text-gray-300">Users associated with: {userListOpen.context}</p>
        {/* Integrate real users list when API available */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between p-2 rounded bg-gray-50 dark:bg-slate-700"><span className="text-sm">Jane Doe</span><Button size="sm" variant="secondary">Remove</Button></div>
          <div className="flex items-center justify-between p-2 rounded bg-gray-50 dark:bg-slate-700"><span className="text-sm">John Smith</span><Button size="sm" variant="secondary">Remove</Button></div>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Input placeholder="Add user by email" />
          <Button size="sm">Add</Button>
        </div>
      </Modal>
    </div>
  );
};