import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, User, Shield, Edit, Check, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Select } from '../ui/Select';
import { api } from '../../lib/api';
import { useToast } from '../../hooks/use-toast';

interface User {
  id: string;
  email: string;
  name: string;
  currentRole?: {
    id: string;
    name: string;
    description: string;
  };
}

interface Role {
  id: string;
  name: string;
  description: string;
  level: number;
}

interface UserRoleAssignmentProps {
  onUpdate?: () => void;
}

export const UserRoleAssignment: React.FC<UserRoleAssignmentProps> = ({ onUpdate }) => {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersRes, rolesRes] = await Promise.all([
        api.get('/rbac/users'),
        api.get('/rbac/roles')
      ]);

      setUsers(usersRes.users || []);
      setRoles(rolesRes.roles || []);
    } catch (error: any) {
      toast(error.response?.data?.error || 'Failed to load data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const assignRole = async (userId: string, roleId: string) => {
    try {
      await api.post(`/rbac/users/${userId}/assign-role`, { roleId });

      toast('Role assigned successfully', 'success');

      setEditingUser(null);
      setSelectedRole('');
      loadData();
      onUpdate?.();
    } catch (error: any) {
      toast(error.response?.data?.error || 'Failed to assign role', 'error');
    }
  };

  const removeRole = async (userId: string) => {
    try {
      await api.delete(`/rbac/users/${userId}/role`);

      toast('Role removed successfully', 'success');

      loadData();
      onUpdate?.();
    } catch (error: any) {
      toast(error.response?.data?.error || 'Failed to remove role', 'error');
    }
  };

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">User Role Assignment</h2>
          <p className="text-sm text-gray-600">
            Assign and manage user roles across your organization
          </p>
        </div>
        <Button onClick={loadData} variant="ghost">
          Refresh
        </Button>
      </div>

      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search users by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            icon={<Search className="h-4 w-4" />}
          />
        </div>
      </div>

      {/* Users List */}
      <Card>
        <div className="divide-y divide-gray-200">
          {filteredUsers.map((user) => (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">{user.name}</h3>
                    <p className="text-sm text-gray-600">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  {user.currentRole ? (
                    <Badge variant="secondary">
                      <Shield className="h-3 w-3" />
                      {user.currentRole.name}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">No Role Assigned</Badge>
                  )}

                  <div className="flex space-x-2">
                    {editingUser === user.id ? (
                      <div className="flex items-center space-x-2">
                        <Select
                          value={selectedRole}
                          onValueChange={setSelectedRole}
                          options={roles.map(role => ({
                            value: role.id,
                            label: `${role.name} - ${role.description}`
                          }))}
                        />

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => assignRole(user.id, selectedRole)}
                          disabled={!selectedRole}
                        >
                          <Check className="h-4 w-4" />
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingUser(null);
                            setSelectedRole('');
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingUser(user.id)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>

                        {user.currentRole && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeRole(user.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            Remove Role
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {filteredUsers.length === 0 && (
            <div className="p-12 text-center">
              <User className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {users.length === 0 ? 'No users found' : 'No users match your search'}
              </h3>
              <p className="text-gray-500">
                {users.length === 0
                  ? 'Users will appear here once they register'
                  : 'Try adjusting your search criteria'
                }
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
            <User className="h-8 w-8 text-blue-600" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Users with Roles</p>
              <p className="text-2xl font-bold text-green-600">
                {users.filter(u => u.currentRole).length}
              </p>
            </div>
            <Shield className="h-8 w-8 text-green-600" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Users without Roles</p>
              <p className="text-2xl font-bold text-orange-600">
                {users.filter(u => !u.currentRole).length}
              </p>
            </div>
            <User className="h-8 w-8 text-orange-600" />
          </div>
        </Card>
      </div>
    </div>
  );
};
