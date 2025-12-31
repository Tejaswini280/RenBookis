import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { PermissionMatrix, type Permission } from '../components/rbac/PermissionMatrix';
import { RBACAuditLogs } from '../components/rbac/RBACAuditLogs';
import { RoleHierarchy } from '../components/rbac/RoleHierarchy';
import { UserRoleAssignment } from '../components/rbac/UserRoleAssignment';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import {
  Shield,
  Settings,
  Plus,
  Edit,
  Trash2,
  Save,
  AlertTriangle,
  Users
} from 'lucide-react';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';
import { useRBAC } from '../hooks/useRBAC';

interface RBACRole {
  id: string;
  name: string;
  description: string;
  color: string;
  isActive: boolean;
  permissions: string[];
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

interface UserWithRole {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  isActive: boolean;
  lastLogin?: string;
}

export const RBACManagement: React.FC = () => {
  const { canAction } = useRBAC();

  // State
  const [activeTab, setActiveTab] = useState<'hierarchy' | 'permissions' | 'users' | 'roles' | 'audit'>('roles');
  const [roles, setRoles] = useState<RBACRole[]>([]);
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({
    roles: true,
    users: false,
    permissions: false,
    audit: false,
    hierarchy: false
  });
  const [saving, setSaving] = useState(false);

  // Modals
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RBACRole | null>(null);
  const [editingUser] = useState<UserWithRole | null>(null);

  // Filters
  const [searchTerm] = useState('');
  const [roleFilter] = useState('all');
  const [statusFilter] = useState('all');

  // Form data
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    color: 'var(--color-primary-500)'
  });

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    roleId: '',
    isActive: true
  });

  // Load data based on active tab
  useEffect(() => {
    loadTabData(activeTab);
  }, [activeTab]);

  const loadData = () => {
    loadTabData(activeTab);
  };

  const loadTabData = async (tab: string) => {
    if (loading[tab]) return; // Already loading

    setLoading(prev => ({ ...prev, [tab]: true }));

    try {
      switch (tab) {
        case 'roles':
          if (roles.length === 0) {
            const rolesRes = await api.get('/rbac/roles');
            setRoles(rolesRes.roles || []);
          }
          break;
        case 'users':
          if (users.length === 0) {
            const [usersRes, rolesRes] = await Promise.all([
              api.get('/rbac/users'),
              roles.length === 0 ? api.get('/rbac/roles') : Promise.resolve({ roles })
            ]);
            setUsers(usersRes.users || []);
            if (rolesRes.roles) setRoles(rolesRes.roles);
          }
          break;
        case 'permissions':
          if (permissions.length === 0 || roles.length === 0) {
            const [permissionsRes, rolesRes] = await Promise.all([
              api.get('/rbac/permissions'),
              roles.length === 0 ? api.get('/rbac/roles') : Promise.resolve({ roles })
            ]);
            setPermissions(permissionsRes.permissions || []);
            if (rolesRes.roles) setRoles(rolesRes.roles);

            // Build role permissions map
            const rolePerms: Record<string, string[]> = {};
            (rolesRes.roles || roles).forEach((role: RBACRole) => {
              rolePerms[role.id] = role.permissions || [];
            });
            setRolePermissions(rolePerms);
          }
          break;
        case 'hierarchy':
          if (roles.length === 0) {
            const rolesRes = await api.get('/rbac/roles');
            setRoles(rolesRes.roles || []);
          }
          break;
        case 'audit':
          // Audit logs are loaded in the component itself
          break;
      }
    } catch (error) {
      console.error(`Failed to load ${tab} data:`, error);
      toast(`Failed to load ${tab} data`, 'error');
    } finally {
      setLoading(prev => ({ ...prev, [tab]: false }));
    }
  };

  // Role management
  const handleCreateRole = () => {
    setEditingRole(null);
    setRoleForm({ name: '', description: '', color: 'var(--color-primary-500)' });
    setShowRoleModal(true);
  };

  const handleEditRole = (role: RBACRole) => {
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      description: role.description || '',
      color: role.color
    });
    setShowRoleModal(true);
  };

  const handleSaveRole = async () => {
    if (!roleForm.name.trim()) return;

    setSaving(true);
    try {
      const data = {
        ...roleForm,
        permissions: rolePermissions[editingRole?.id || 'new'] || []
      };

      if (editingRole) {
        await api.patch(`/rbac/roles/${editingRole.id}`, data);
        toast('Role updated successfully', 'success');
      } else {
        await api.post('/rbac/roles', data);
        toast('Role created successfully', 'success');
      }

      setShowRoleModal(false);
      loadTabData('roles');
    } catch (error: any) {
      toast(error.response?.data?.error || 'Failed to save role', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!confirm('Are you sure you want to delete this role? This action cannot be undone.')) return;

    try {
      await api.delete(`/rbac/roles/${roleId}`);
      toast('Role deleted successfully', 'success');
      loadTabData('roles');
    } catch (error: any) {
      toast(error.response?.data?.error || 'Failed to delete role', 'error');
    }
  };

  // User management

  const handleSaveUser = async () => {
    if (!userForm.name.trim() || !userForm.email.trim() || !userForm.roleId) return;

    setSaving(true);
    try {
      if (editingUser) {
        await api.patch(`/rbac/users/${editingUser.id}`, userForm);
        toast('User updated successfully', 'success');
      } else {
        await api.post('/rbac/users', userForm);
        toast('User created successfully', 'success');
      }

      setShowUserModal(false);
      loadTabData('users');
    } catch (error: any) {
      toast(error.response?.data?.error || 'Failed to save user', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Permission management

  const handleSavePermissions = async () => {
    setSaving(true);
    try {
      await api.patch('/rbac/permissions', { rolePermissions });
      toast('Permissions updated successfully', 'success');
      loadTabData('permissions');
    } catch (error: any) {
      toast(error.response?.data?.error || 'Failed to save permissions', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Filters

  // Role hierarchy levels
  const roleHierarchy = [
    'Super Administrator',
    'Administrator',
    'Finance Manager',
    'HR Manager',
    'Project Manager',
    'Accountant',
    'Manager',
    'Employee',
    'Viewer'
  ];

  const getRoleLevel = (roleName: string) => roleHierarchy.indexOf(roleName);

  if (loading[activeTab]) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="ml-3 text-gray-600">Loading {activeTab}...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            RBAC Management
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Manage roles, permissions, and user access controls
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canAction('rbac:manage') && (
            <Button onClick={handleSavePermissions} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="hierarchy" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Hierarchy
          </TabsTrigger>
          <TabsTrigger value="permissions" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Matrix
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Audit
          </TabsTrigger>
        </TabsList>

        {/* Hierarchy Tab */}
        <TabsContent value="hierarchy" className="space-y-4">
          <RoleHierarchy />
        </TabsContent>

        {/* Permissions Matrix Tab */}
        <TabsContent value="permissions" className="space-y-4">
          <PermissionMatrix onUpdate={loadData} />
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <UserRoleAssignment onUpdate={loadData} />
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Role Management</CardTitle>
                  <CardDescription>
                    Create and manage user roles with different permission levels
                  </CardDescription>
                </div>
                {canAction('rbac:manage') && (
                  <Button onClick={handleCreateRole}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Role
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {roles.map((role) => (
                  <Card key={role.id} className="relative">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: role.color }}
                          />
                          <CardTitle className="text-lg">{role.name}</CardTitle>
                        </div>
                        <Badge variant={role.isActive ? 'success' : 'secondary'}>
                          {role.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <CardDescription>{role.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Users:</span>
                          <Badge variant="secondary">{role.userCount}</Badge>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Permissions:</span>
                          <Badge variant="secondary">{role.permissions?.length || 0}</Badge>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Hierarchy Level:</span>
                          <Badge variant="secondary">{getRoleLevel(role.name)}</Badge>
                        </div>
                      </div>

                      {canAction('rbac:manage') && (
                        <div className="flex gap-2 mt-4">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleEditRole(role)}
                            className="flex-1"
                          >
                            <Edit className="h-3 w-3 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleDeleteRole(role.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>


        {/* Audit Logs Tab */}
        <TabsContent value="audit" className="space-y-4">
          <RBACAuditLogs />
        </TabsContent>
      </Tabs>

      {/* Role Modal */}
      <Modal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        title={editingRole ? 'Edit Role' : 'Create Role'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role Name *
            </label>
            <Input
              value={roleForm.name}
              onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
              placeholder="Enter role name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <Input
              value={roleForm.description}
              onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
              placeholder="Enter role description"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={roleForm.color}
                onChange={(e) => setRoleForm({ ...roleForm, color: e.target.value })}
                className="w-12 h-8 border border-gray-300 rounded"
              />
              <span className="text-sm text-gray-600">{roleForm.color}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="ghost"
              onClick={() => setShowRoleModal(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveRole}
              disabled={saving || !roleForm.name.trim()}
            >
              {saving ? 'Saving...' : (editingRole ? 'Update Role' : 'Create Role')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* User Modal */}
      <Modal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        title={editingUser ? 'Edit User' : 'Create User'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Name *
            </label>
            <Input
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              placeholder="Enter user name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email *
            </label>
            <Input
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              placeholder="Enter email address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role *
            </label>
            <Select
              value={userForm.roleId}
              onValueChange={(value) => setUserForm({ ...userForm, roleId: value })}
              options={roles.map((role) => ({ value: role.id, label: role.name }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={userForm.isActive}
              onChange={(e) => setUserForm({ ...userForm, isActive: e.target.checked })}
              className="rounded border-gray-300"
            />
            <label htmlFor="isActive" className="text-sm font-medium text-gray-700">
              Active User
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="ghost"
              onClick={() => setShowUserModal(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveUser}
              disabled={saving || !userForm.name.trim() || !userForm.email.trim() || !userForm.roleId}
            >
              {saving ? 'Saving...' : (editingUser ? 'Update User' : 'Create User')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
