import React, { useState, useEffect } from 'react';
import { Check, X, Edit, Save, X as CloseIcon } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { api } from '../../lib/api';
import { useToast } from '../ui/NotificationSystem';

export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  description: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

interface PermissionMatrixProps {
  onUpdate?: () => void;
}

export const PermissionMatrix: React.FC<PermissionMatrixProps> = ({ onUpdate }) => {
  const { toast } = useToast() as any;
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [permissionsRes, rolesRes] = await Promise.all([
        api.get('/rbac/permissions'),
        api.get('/rbac/roles?includePermissions=true')
      ]);

      setPermissions(permissionsRes.permissions || []);
      setRoles(rolesRes.roles || []);

      // Initialize role permissions - roles now include permissions array
      const rolePerms: Record<string, string[]> = {};
      rolesRes.roles?.forEach((role: any) => {
        // Extract permission names from the permissions array
        rolePerms[role.id] = role.permissions?.map((p: any) => p.name || p) || [];
      });
      setRolePermissions(rolePerms);
    } catch (error: any) {
      console.error('Failed to load permissions:', error);
      toast(error.response?.data?.error || 'Failed to load permissions', 'error') as any;
    } finally {
      setLoading(false);
    }
  };

  const togglePermission = (roleId: string, permissionName: string) => {
    setRolePermissions(prev => {
      const currentPermissions = prev[roleId] || [];
      const hasPermission = currentPermissions.includes(permissionName);

      if (hasPermission) {
        return {
          ...prev,
          [roleId]: currentPermissions.filter(name => name !== permissionName)
        };
      } else {
        return {
          ...prev,
          [roleId]: [...currentPermissions, permissionName]
        };
      }
    });
  };

  const saveRolePermissions = async (roleId: string) => {
    try {
      const permissions = rolePermissions[roleId] || [];
      await api.patch(`/rbac/roles/${roleId}/permissions`, { permissions });

      toast('Permissions updated successfully', 'success') as any;

      setEditingRole(null);
      onUpdate?.();
    } catch (error: any) {
      toast(error.response?.data?.error || 'Failed to update permissions', 'error') as any ;
    }
  };

  const groupPermissionsByResource = () => {
    const grouped: Record<string, Permission[]> = {};
    permissions.forEach(permission => {
      if (!grouped[permission.resource]) {
        grouped[permission.resource] = [];
      }
      grouped[permission.resource].push(permission);
    });
    return grouped;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const groupedPermissions = groupPermissionsByResource();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Permission Matrix</h2>
          <p className="text-sm text-gray-600">
            Manage role permissions across all resources
          </p>
        </div>
        <Button onClick={loadData}>
          Refresh
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Resource / Permission
                </th>
                {roles.map(role => (
                  <th key={role.id} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{role.name}</div>
                        <div className="text-xs text-gray-400">{role.description}</div>
                      </div>
                      {editingRole === role.id ? (
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => saveRolePermissions(role.id)}
                          >
                            <Save className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingRole(null)}
                          >
                            <CloseIcon className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingRole(role.id)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Object.entries(groupedPermissions).map(([resource, resourcePermissions]) => (
                <React.Fragment key={resource}>
                  {/* Resource Header */}
                  <tr className="bg-gray-50">
                    <td colSpan={roles.length + 1} className="px-6 py-3">
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                        <span className="font-medium text-gray-900 capitalize">
                          {resource.replace('_', ' ')}
                        </span>
                        <Badge variant="secondary">
                          {resourcePermissions.length} permissions
                        </Badge>
                      </div>
                    </td>
                  </tr>

                  {/* Permission Rows */}
                  {resourcePermissions.map(permission => (
                    <tr key={permission.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="font-medium text-gray-900">
                            {permission.action}
                          </div>
                          <div className="text-sm text-gray-500">
                            {permission.description}
                          </div>
                        </div>
                      </td>
                      {roles.map(role => {
                        const hasPermission = rolePermissions[role.id]?.includes(permission.id);
                        const isEditing = editingRole === role.id;

                        return (
                          <td key={role.id} className="px-6 py-4 whitespace-nowrap text-center">
                            {isEditing ? (
                              <button
                                onClick={() => togglePermission(role.id, permission.name)}
                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                                  hasPermission
                                    ? 'bg-green-100 text-green-600 hover:bg-green-200'
                                    : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                                }`}
                              >
                                {hasPermission ? (
                                  <Check className="h-4 w-4" />
                                ) : (
                                  <X className="h-4 w-4" />
                                )}
                              </button>
                            ) : (
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                hasPermission
                                  ? 'bg-green-100 text-green-600'
                                  : 'bg-gray-100 text-gray-400'
                              }`}>
                                {hasPermission ? (
                                  <Check className="h-4 w-4" />
                                ) : (
                                  <X className="h-4 w-4" />
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {roles.map(role => (
          <Card key={role.id} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900">{role.name}</h3>
                <p className="text-sm text-gray-600">{role.description}</p>
              </div>
              <Badge variant="secondary">
                {rolePermissions[role.id]?.length || 0} permissions
              </Badge>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
