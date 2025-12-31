import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, User, Shield, FileText, Filter } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { api } from '../../lib/api';

interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  resourceId: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
}

interface RBACAuditLogsProps {
  resourceFilter?: string;
  userFilter?: string;
}

export const RBACAuditLogs: React.FC<RBACAuditLogsProps> = ({
  resourceFilter = 'all',
  userFilter = 'all'
}) => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    resource: resourceFilter,
    user: userFilter,
    action: 'all',
    dateFrom: '',
    dateTo: ''
  });

  useEffect(() => {
    loadLogs();
  }, [page, filters]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value && value !== 'all')
        )
      });

      const response = await api.get(`/rbac/audit?${queryParams}`);
      setLogs(response.logs || []);
      setTotalPages(response.pagination?.pages || 1);
    } catch (error: any) {
      error(error.response?.data?.error || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action: string) => {
    if (action.includes('create')) return 'text-green-600';
    if (action.includes('update') || action.includes('assign')) return 'text-blue-600';
    if (action.includes('delete') || action.includes('remove')) return 'text-red-600';
    return 'text-gray-600';
  };

  const getActionIcon = (action: string) => {
    if (action.includes('create')) return '➕';
    if (action.includes('update') || action.includes('assign')) return '✏️';
    if (action.includes('delete') || action.includes('remove')) return '🗑️';
    return '📝';
  };

  const formatDetails = (details: Record<string, any>) => {
    if (!details) return null;

    const entries = Object.entries(details);
    if (entries.length === 0) return null;

    return (
      <div className="mt-2 p-3 bg-gray-50 rounded-lg">
        <div className="text-xs font-medium text-gray-600 mb-2">Details:</div>
        <div className="space-y-1">
          {entries.map(([key, value]) => (
            <div key={key} className="flex justify-between text-sm">
              <span className="font-medium text-gray-700">{key}:</span>
              <span className="text-gray-900">
                {typeof value === 'object' ? JSON.stringify(value) : String(value)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">RBAC Audit Logs</h2>
          <p className="text-sm text-gray-600">
            Track all role and permission changes
          </p>
        </div>
        <Button onClick={loadLogs} variant="ghost">
          <Filter className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Resource
            </label>
            <Select
              value={filters.resource}
              onValueChange={(value) => setFilters(prev => ({ ...prev, resource: value }))}
              options={[
                { value: 'all', label: 'All Resources' },
                { value: 'role', label: 'Roles' },
                { value: 'permission', label: 'Permissions' },
                { value: 'user', label: 'Users' }
              ]}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Resources</SelectItem>
                <SelectItem value="role">Roles</SelectItem>
                <SelectItem value="permission">Permissions</SelectItem>
                <SelectItem value="user">Users</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Action
            </label>
            <Select
              value={filters.action}
              onValueChange={(value) => setFilters(prev => ({ ...prev, action: value }))}
              options={[
                { value: 'all', label: 'All Actions' },
                { value: 'create', label: 'Create' },
                { value: 'update', label: 'Update' },
                { value: 'delete', label: 'Delete' },
                { value: 'assign', label: 'Assign' },
                { value: 'remove', label: 'Remove' }
              ]}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="create">Create</SelectItem>
                <SelectItem value="update">Update</SelectItem>
                <SelectItem value="delete">Delete</SelectItem>
                <SelectItem value="assign">Assign</SelectItem>
                <SelectItem value="remove">Remove</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              From Date
            </label>
            <Input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              To Date
            </label>
            <Input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))}
            />
          </div>

          <div className="flex items-end">
            <Button onClick={() => setFilters({
              resource: 'all',
              user: 'all',
              action: 'all',
              dateFrom: '',
              dateTo: ''
            })} variant="ghost">
              Clear Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Logs */}
      <Card>
        <div className="divide-y divide-gray-200">
          {logs.map((log) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-lg">{getActionIcon(log.action)}</span>
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`font-medium ${getActionColor(log.action)}`}>
                        {log.action.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                      <Badge variant="secondary">{log.resource}</Badge>
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {log.userName}
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(log.timestamp).toLocaleString()}
                      </div>
                      <div className="flex items-center">
                        <Shield className="h-4 w-4 mr-1" />
                        {log.resourceId}
                      </div>
                    </div>

                    {formatDetails(log.details)}
                  </div>
                </div>

                <div className="text-right text-xs text-gray-500">
                  <div>{log.ipAddress}</div>
                  <div className="mt-1 max-w-32 truncate" title={log.userAgent}>
                    {log.userAgent.split(' ')[0]}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {logs.length === 0 && (
            <div className="p-12 text-center">
              <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {loading ? 'Loading logs...' : 'No audit logs found'}
              </h3>
              <p className="text-gray-500">
                {loading ? 'Please wait' : 'Audit logs will appear here when RBAC changes are made'}
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Page {page} of {totalPages}
          </div>
          <div className="flex space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage(prev => Math.max(1, prev - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
