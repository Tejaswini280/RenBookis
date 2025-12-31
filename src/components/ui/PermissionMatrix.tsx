import React, { useState } from 'react';

export interface Role {
  id: string;
  name: string;
  description: string;
  color?: string;
}

export interface Permission {
  id: string;
  name: string;
  description: string;
  category: string;
  group: string;
}

interface PermissionMatrixProps {
  roles?: Role[];
  permissions?: Permission[];
  currentPermissions?: Record<string, string[]>;
  onPermissionsChange?: (permissions: Record<string, string[]>) => void;
}

export const PermissionMatrix: React.FC<PermissionMatrixProps> = ({
  roles = [],
  permissions = [],
  currentPermissions = {},
  onPermissionsChange
}) => {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(group)) {
        newSet.delete(group);
      } else {
        newSet.add(group);
      }
      return newSet;
    });
  };

  const togglePermission = (roleId: string, permissionId: string) => {
    const newPermissions = { ...currentPermissions };
    if (!newPermissions[roleId]) {
      newPermissions[roleId] = [];
    }

    if (newPermissions[roleId].includes(permissionId)) {
      newPermissions[roleId] = newPermissions[roleId].filter(p => p !== permissionId);
    } else {
      newPermissions[roleId].push(permissionId);
    }

    onPermissionsChange?.(newPermissions);
  };

  const groups = Array.from(new Set(permissions.map(p => p.group)));

  return (
    <div className="permission-matrix">
      {groups.map(group => {
        const groupPermissions = permissions.filter(p => p.group === group);
        const isExpanded = expandedGroups.has(group);

        return (
          <div key={group} className="mb-4">
            <button
              onClick={() => toggleGroup(group)}
              className="flex items-center w-full text-left p-2 bg-gray-100 hover:bg-gray-200 rounded"
              aria-expanded={isExpanded}
            >
              <span className="font-medium capitalize">{group}</span>
              <svg className={`ml-auto w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isExpanded && (
              <div className="mt-2 ml-4">
                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="border border-gray-300 p-2 text-left">Permission</th>
                      {roles.map(role => (
                        <th key={role.id} className="border border-gray-300 p-2 text-center">
                          <span className="truncate block" title={role.name}>
                            {role.name}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {groupPermissions.map(permission => (
                      <tr key={permission.id}>
                        <td className="border border-gray-300 p-2">
                          <div>
                            <div className="font-medium">{permission.name}</div>
                            <div className="text-sm text-gray-500">{permission.description}</div>
                          </div>
                        </td>
                        {roles.map(role => (
                          <td key={role.id} className="border border-gray-300 p-2 text-center">
                            <input
                              type="checkbox"
                              aria-label={`Toggle all in ${group} for ${role.name}`}
                              checked={currentPermissions[role.id]?.includes(permission.id) || false}
                              onChange={() => togglePermission(role.id, permission.id)}
                              className="w-4 h-4"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};


