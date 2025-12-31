import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronRight, Users, Shield, Edit, Trash2, Plus } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { api } from '../../lib/api';

interface RBACRole {
  id: string;
  name: string;
  description: string;
  level: number;
  permissions: string[];
  userCount: number;
  parentId?: string;
  children?: RBACRole[];
}

export const RoleHierarchy: React.FC = () => {
  const [roles, setRoles] = useState<RBACRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRoles, setExpandedRoles] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    try {
      setLoading(true);
      const response = await api.get('/rbac/roles/hierarchy');
      setRoles(response.roles || []);
    } catch (error: any) {
      error(error.response?.data?.error || 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpanded = (roleId: string) => {
    setExpandedRoles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(roleId)) {
        newSet.delete(roleId);
      } else {
        newSet.add(roleId);
      }
      return newSet;
    });
  };

  const renderRoleNode = (role: RBACRole, depth = 0) => {
    const isExpanded = expandedRoles.has(role.id);
    const hasChildren = role.children && role.children.length > 0;

    return (
      <motion.div
        key={role.id}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: depth * 0.1 }}
        className={`ml-${depth * 6} mb-2`}
      >
        <Card className="border-l-4 border-l-blue-500">
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {hasChildren && (
                  <button
                    onClick={() => toggleExpanded(role.id)}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                )}

                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Shield className="h-5 w-5 text-blue-600" />
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900">{role.name}</h3>
                  <p className="text-sm text-gray-600">{role.description}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Badge variant="secondary">
                  Level {role.level}
                </Badge>
                <Badge variant="secondary">
                  <Users className="h-3 w-3 mr-1" />
                  {role.userCount} users
                </Badge>
                <Badge variant="secondary">
                  {role.permissions.length} permissions
                </Badge>

                <div className="flex space-x-2">
                  <Button variant="ghost" size="sm">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Permission Summary */}
            <div className="mt-3">
              <div className="flex flex-wrap gap-1">
                {role.permissions.slice(0, 5).map((permission) => (
                  <Badge key={permission} variant="secondary">
                    {permission}
                  </Badge>
                ))}
                {role.permissions.length > 5 && (
                  <Badge variant="secondary">
                    +{role.permissions.length - 5} more
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Render children */}
        {isExpanded && hasChildren && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-2"
          >
            {role.children!.map(child => renderRoleNode(child, depth + 1))}
          </motion.div>
        )}
      </motion.div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Role Hierarchy</h2>
          <p className="text-sm text-gray-600">
            Manage role relationships and inheritance
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Role
        </Button>
      </div>

      <div className="bg-gray-50 rounded-lg p-4">
        <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
          <Shield className="h-4 w-4" />
          <span>Roles are organized hierarchically. Higher-level roles inherit permissions from lower-level roles.</span>
        </div>

        {roles.length === 0 ? (
          <div className="text-center py-12">
            <Shield className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No roles found</h3>
            <p className="text-gray-500 mb-4">Create your first role to get started with RBAC management.</p>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create First Role
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {roles.map(role => renderRoleNode(role))}
          </div>
        )}
      </div>
    </div>
  );
};
