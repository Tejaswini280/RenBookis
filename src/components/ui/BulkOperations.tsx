import React, { useState } from 'react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Select } from './Select';
import {
  CheckCircle,
  XCircle,
  Trash2,
  Edit,
  Archive,
  Send,
  Download,
  Upload,
  MoreHorizontal,
  Loader2
} from 'lucide-react';

interface BulkAction {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  variant?: 'default' | 'destructive' | 'secondary';
  confirmMessage?: string;
}

interface BulkOperationsProps<T> {
  selectedItems: T[];
  onClearSelection: () => void;
  onBulkAction: (action: string, items: T[], data?: any) => Promise<void>;
  actions: BulkAction[];
  itemName?: string;
  className?: string;
}

export function BulkOperations<T extends { id: string }>({
  selectedItems,
  onClearSelection,
  onBulkAction,
  actions,
  itemName = 'items',
  className = ''
}: BulkOperationsProps<T>) {
  const [loading, setLoading] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState<string | null>(null);
  const [bulkData, setBulkData] = useState<Record<string, any>>({});

  const handleAction = async (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    if (!action) return;

    if (action.confirmMessage) {
      setShowConfirm(actionId);
      return;
    }

    await executeAction(actionId);
  };

  const executeAction = async (actionId: string) => {
    setLoading(actionId);
    try {
      await onBulkAction(actionId, selectedItems, bulkData);
      onClearSelection();
      setBulkData({});
      setShowConfirm(null);
    } catch (error) {
      console.error('Bulk action failed:', error);
    } finally {
      setLoading(null);
    }
  };

  const handleConfirmAction = async () => {
    if (showConfirm) {
      await executeAction(showConfirm);
    }
  };

  if (selectedItems.length === 0) return null;

  return (
    <>
      <div className={`bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 ${className}`}>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              {selectedItems.length} {itemName} selected
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearSelection}
              className="text-blue-600 hover:text-blue-800"
            >
              Clear selection
            </Button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {actions.map((action) => {
              const Icon = action.icon;
              const isLoading = loading === action.id;

              return (
                <Button
                  key={action.id}
                  variant={action.variant || 'secondary'}
                  size="sm"
                  onClick={() => handleAction(action.id)}
                  disabled={isLoading}
                  className="flex items-center gap-2"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                  {action.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Additional data inputs for certain actions */}
        {selectedItems.length > 0 && (
          <div className="mt-3 pt-3 border-t border-blue-200">
            <div className="flex flex-wrap gap-4">
              {actions.some(a => a.id === 'update_category') && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">New category:</span>
                  <Select
                    value={bulkData.category || ''}
                    onValueChange={(value) => setBulkData(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="office_supplies">Office Supplies</SelectItem>
                      <SelectItem value="travel">Travel</SelectItem>
                      <SelectItem value="meals">Meals</SelectItem>
                      <SelectItem value="software">Software</SelectItem>
                      <SelectItem value="hardware">Hardware</SelectItem>
                      <SelectItem value="training">Training</SelectItem>
                      <SelectItem value="marketing">Marketing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {actions.some(a => a.id === 'update_status') && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">New status:</span>
                  <Select
                    value={bulkData.status || ''}
                    onValueChange={(value) => setBulkData(prev => ({ ...prev, status: value }))}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Confirm Bulk Action</h3>
            <p className="text-gray-600 mb-4">
              {actions.find(a => a.id === showConfirm)?.confirmMessage}
            </p>
            <p className="text-sm text-gray-500 mb-6">
              This action will affect {selectedItems.length} {itemName}.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowConfirm(null)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirmAction}
                disabled={loading === showConfirm}
              >
                {loading === showConfirm ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Predefined bulk actions for common use cases
export const commonBulkActions = {
  expenses: [
    {
      id: 'approve',
      label: 'Approve',
      icon: CheckCircle,
      variant: 'default' as const,
    },
    {
      id: 'reject',
      label: 'Reject',
      icon: XCircle,
      variant: 'destructive' as const,
      confirmMessage: 'Are you sure you want to reject these expenses?'
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      variant: 'destructive' as const,
      confirmMessage: 'Are you sure you want to delete these expenses? This action cannot be undone.'
    },
    {
      id: 'update_category',
      label: 'Update Category',
      icon: Edit,
      variant: 'secondary' as const,
    },
    {
      id: 'update_status',
      label: 'Update Status',
      icon: Edit,
      variant: 'secondary' as const,
    },
  ],
  invoices: [
    {
      id: 'mark_paid',
      label: 'Mark as Paid',
      icon: CheckCircle,
      variant: 'default' as const,
    },
    {
      id: 'send_reminder',
      label: 'Send Reminder',
      icon: Send,
      variant: 'secondary' as const,
    },
    {
      id: 'export_pdf',
      label: 'Export PDF',
      icon: Download,
      variant: 'secondary' as const,
    },
    {
      id: 'update_status',
      label: 'Update Status',
      icon: Edit,
      variant: 'secondary' as const,
    },
  ],
  employees: [
    {
      id: 'activate',
      label: 'Activate',
      icon: CheckCircle,
      variant: 'default' as const,
    },
    {
      id: 'deactivate',
      label: 'Deactivate',
      icon: XCircle,
      variant: 'destructive' as const,
      confirmMessage: 'Are you sure you want to deactivate these employees?'
    },
    {
      id: 'export_data',
      label: 'Export Data',
      icon: Download,
      variant: 'secondary' as const,
    },
  ],
};
