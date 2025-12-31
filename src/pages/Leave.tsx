import React, { useState, useMemo } from 'react';
import { Calendar, Plus, CheckCircle, XCircle, Clock, Users, TrendingUp, AlertCircle, Filter, Search } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LeaveRequestForm } from '../components/employees/LeaveRequestForm';
import { useEmployees } from '../hooks/useEmployees';
import { useRBAC } from '../hooks/useRBAC';
import { useAuth } from '../hooks/useAuth';
import { recordAuditEvent } from '../utils/audit';
import { format, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';

interface LeaveFilters {
  status: string;
  type: string;
  employee: string;
  dateRange: {
    start: string;
    end: string;
  };
}

export const Leave: React.FC = () => {
  const [isLeaveFormOpen, setIsLeaveFormOpen] = useState(false);
  const [deleteLeaveId, setDeleteLeaveId] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [filters, setFilters] = useState<LeaveFilters>({
    status: '',
    type: '',
    employee: '',
    dateRange: {
      start: '',
      end: ''
    }
  });
  const [searchTerm, setSearchTerm] = useState('');

  const { leaveRequests, employees, updateLeaveRequest, deleteLeaveRequest } = useEmployees();
  const { can } = useRBAC();
  const { user } = useAuth();

  // Calculate leave statistics
  const leaveStats = useMemo(() => {
    const stats = {
      total: leaveRequests.length,
      pending: leaveRequests.filter(req => req.status === 'Pending').length,
      approved: leaveRequests.filter(req => req.status === 'Approved').length,
      rejected: leaveRequests.filter(req => req.status === 'Rejected').length,
      thisMonth: leaveRequests.filter(req => {
        const reqDate = new Date(req.startDate);
        const now = new Date();
        return reqDate.getMonth() === now.getMonth() && reqDate.getFullYear() === now.getFullYear();
      }).length,
      approvalRate: 0
    };

    if (stats.total > 0) {
      stats.approvalRate = Math.round((stats.approved / stats.total) * 100);
    }

    return stats;
  }, [leaveRequests]);

  // Filter leave requests
  const filteredLeaveRequests = useMemo(() => {
    return leaveRequests.filter(request => {
      // Search filter
      const matchesSearch = searchTerm === '' ||
        request.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.reason.toLowerCase().includes(searchTerm.toLowerCase());

      // Status filter
      const matchesStatus = filters.status === '' || request.status === filters.status;

      // Type filter
      const matchesType = filters.type === '' || request.type === filters.type;

      // Employee filter
      const matchesEmployee = filters.employee === '' || request.employeeId === filters.employee;

      // Date range filter
      let matchesDateRange = true;
      if (filters.dateRange.start && filters.dateRange.end) {
        const startDate = startOfDay(new Date(filters.dateRange.start));
        const endDate = endOfDay(new Date(filters.dateRange.end));
        const requestStart = new Date(request.startDate);
        const requestEnd = new Date(request.endDate);
        matchesDateRange = (isAfter(requestStart, startDate) || requestStart.getTime() === startDate.getTime()) &&
                          (isBefore(requestEnd, endDate) || requestEnd.getTime() === endDate.getTime());
      }

      return matchesSearch && matchesStatus && matchesType && matchesEmployee && matchesDateRange;
    });
  }, [leaveRequests, filters, searchTerm]);

  const handleApproveLeave = async (requestId: string) => {
    try {
      await updateLeaveRequest(requestId, { status: 'Approved' });
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'leave:approved',
          entityType: 'leaveRequest',
          entityId: requestId,
        });
      }
    } catch (error) {
      console.error('Failed to approve leave request:', error);
    }
  };

  const handleRejectLeave = async (requestId: string) => {
    try {
      await updateLeaveRequest(requestId, { status: 'Rejected' });
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'leave:rejected',
          entityType: 'leaveRequest',
          entityId: requestId,
        });
      }
    } catch (error) {
      console.error('Failed to reject leave request:', error);
    }
  };

  const handleDeleteLeave = async (requestId: string) => {
    setDeleteLeaveId(requestId);
    setShowDeleteDialog(true);
  };

  const confirmDeleteLeave = async () => {
    if (!deleteLeaveId) return;

    try {
      await deleteLeaveRequest(deleteLeaveId);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'leave:deleted',
          entityType: 'leaveRequest',
          entityId: deleteLeaveId,
        });
      }
      setShowDeleteDialog(false);
      setDeleteLeaveId(null);
    } catch (error) {
      console.error('Failed to delete leave request:', error);
      alert('Failed to delete leave request. Please try again.');
    }
  };

  const resetFilters = () => {
    setFilters({
      status: '',
      type: '',
      employee: '',
      dateRange: {
        start: '',
        end: ''
      }
    });
    setSearchTerm('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Leave Management</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage employee leave requests and approvals</p>
        </div>
        <div className="flex space-x-3">
          <Button
            variant="secondary"
            onClick={() => setIsLeaveFormOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Request Leave
          </Button>
          {can('leave:approve') && (
            <Button
              onClick={() => setIsLeaveFormOpen(true)}
              leftIcon={<Calendar className="w-4 h-4" />}
            >
              New Request
            </Button>
          )}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              Total Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {leaveStats.total}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              All time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <Clock className="h-4 w-4 mr-2" />
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {leaveStats.pending}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Awaiting approval
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <CheckCircle className="h-4 w-4 mr-2" />
              Approved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {leaveStats.approved}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              This period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <XCircle className="h-4 w-4 mr-2" />
              Rejected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {leaveStats.rejected}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              This period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <TrendingUp className="h-4 w-4 mr-2" />
              Approval Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {leaveStats.approvalRate}%
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Success rate
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Search
              </label>
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search requests..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Status
              </label>
              <Select
                value={filters.status}
                onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}
                options={[
                  { value: '', label: 'All Status' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Approved', label: 'Approved' },
                  { value: 'Rejected', label: 'Rejected' }
                ]}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Type
              </label>
              <Select
                value={filters.type}
                onValueChange={(value) => setFilters(prev => ({ ...prev, type: value }))}
                options={[
                  { value: '', label: 'All Types' },
                  { value: 'Vacation', label: 'Vacation' },
                  { value: 'Sick', label: 'Sick Leave' },
                  { value: 'Personal', label: 'Personal' },
                  { value: 'Maternity', label: 'Maternity' },
                  { value: 'Paternity', label: 'Paternity' }
                ]}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Employee
              </label>
              <Select
                value={filters.employee}
                onValueChange={(value) => setFilters(prev => ({ ...prev, employee: value }))}
                options={[
                  { value: '', label: 'All Employees' },
                  ...employees.map(emp => ({ value: emp.id, label: emp.name }))
                ]}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Start Date
              </label>
              <Input
                type="date"
                value={filters.dateRange.start}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  dateRange: { ...prev.dateRange, start: e.target.value }
                }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                End Date
              </label>
              <Input
                type="date"
                value={filters.dateRange.end}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  dateRange: { ...prev.dateRange, end: e.target.value }
                }))}
              />
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <Button variant="ghost" onClick={resetFilters}>
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Leave Requests Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Leave Requests ({filteredLeaveRequests.length})</span>
            <Badge variant="secondary">
              {filteredLeaveRequests.filter(req => req.status === 'Pending').length} pending
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredLeaveRequests.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                {searchTerm || filters.status || filters.type || filters.employee ? 'No matching requests' : 'No leave requests yet'}
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                {searchTerm || filters.status || filters.type || filters.employee
                  ? 'Try adjusting your filters or search terms.'
                  : 'Leave requests will appear here when employees submit them.'
                }
              </p>
              {(!searchTerm && !filters.status && !filters.type && !filters.employee) && (
                <Button onClick={() => setIsLeaveFormOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
                  Create First Request
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredLeaveRequests.map((request) => (
                <div key={request.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                      <Users className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">
                        {request.employeeName}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {request.type} • {format(new Date(request.startDate), 'MMM d')} - {format(new Date(request.endDate), 'MMM d, yyyy')}
                        ({request.days} days)
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {request.reason}
                      </p>
                      {request.createdAt && (
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          Requested {format(new Date(request.createdAt), 'MMM d, yyyy')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <Badge
                      variant={
                        request.status === 'Approved' ? 'success' :
                        request.status === 'Rejected' ? 'danger' : 'warning'
                      }
                    >
                      {request.status}
                    </Badge>

                    {request.status === 'Pending' && can('leave:approve') && (
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          onClick={() => handleApproveLeave(request.id)}
                          className="bg-green-600 hover:bg-green-700"
                          leftIcon={<CheckCircle className="w-4 h-4" />}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRejectLeave(request.id)}
                          className="text-red-600 hover:text-red-800"
                          leftIcon={<XCircle className="w-4 h-4" />}
                        >
                          Reject
                        </Button>
                      </div>
                    )}

                    {can('leave:delete') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteLeave(request.id)}
                        className="text-gray-600 hover:text-gray-800"
                        leftIcon={<AlertCircle className="w-4 h-4" />}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Leave Request Form Modal */}
      <LeaveRequestForm
        isOpen={isLeaveFormOpen}
        onClose={() => setIsLeaveFormOpen(false)}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={showDeleteDialog}
        title="Delete Leave Request"
        description="Are you sure you want to delete this leave request? This action cannot be undone."
        variant="danger"
        onConfirm={confirmDeleteLeave}
        onCancel={() => {
          setShowDeleteDialog(false);
          setDeleteLeaveId(null);
        }}
      />
    </div>
  );
};
