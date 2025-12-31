import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { useEmployees } from '../../hooks/useEmployees';
import { useAuth } from '../../hooks/useAuth';
import type { LeaveRequest } from '../../types';
import { recordAuditEvent } from '../../utils/audit';
import { useSettings } from '../../hooks/useSettings';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const leaveRequestSchema = z.object({
  type: z.enum(['Vacation', 'Sick', 'Personal', 'Maternity', 'Paternity']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  reason: z.string().min(1, 'Reason is required'),
});

type LeaveRequestFormData = z.infer<typeof leaveRequestSchema>;

interface LeaveRequestFormProps {
  isOpen: boolean;
  onClose: () => void;
  request?: LeaveRequest;
}

export const LeaveRequestForm: React.FC<LeaveRequestFormProps> = ({
  isOpen,
  onClose,
  request
}) => {
  const { addLeaveRequest, updateLeaveRequest } = useEmployees();
  const { user } = useAuth();
  const { settings } = useSettings();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    watch,
    reset,
    getValues
  } = useForm<LeaveRequestFormData>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: request ? {
      type: request.type,
      startDate: request.startDate,
      endDate: request.endDate,
      reason: request.reason,
    } : {
      type: 'Vacation',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    }
  });

  // Reinitialize when switching records
  useEffect(() => {
    if (request) {
      reset({
        type: request.type,
        startDate: request.startDate,
        endDate: request.endDate,
        reason: request.reason,
      });
    }
  }, [request, reset]);

  const startDate = watch('startDate');
  const endDate = watch('endDate');
  const type = watch('type');

  const dateError = useMemo(() => {
    if (!startDate || !endDate) return '';
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Validate start date is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      return 'Start date cannot be in the past';
    }
    
    // Validate end date is after start date
    if (end < start) {
      return 'End date must be after start date';
    }
    
    // Validate date range is reasonable (not more than 1 year)
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays > 365) {
      return 'Leave request cannot exceed 1 year';
    }
    
    return '';
  }, [startDate, endDate]);

  const calculateDays = () => {
    if (startDate && endDate && !dateError) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      return diffDays;
    }
    return 0;
  };

  // Enhanced quota validation with leave balance tracking
  const leaveQuotaInfo = useMemo(() => {
    const days = calculateDays();
    const limits = settings.security?.leaveLimits || { 
      vacation: 20, 
      sick: 10, 
      personal: 5, 
      maternity: 90, 
      paternity: 30 
    };
    
    // Get current leave balance from employee data
    const employeeLeaveBalance = (user as any)?.leaveBalance || {};
    const currentBalance = employeeLeaveBalance[type.toLowerCase()] || 0;
    
    const limit = limits[type.toLowerCase() as keyof typeof limits] || 0;
    const remainingQuota = Math.max(0, limit - currentBalance);
    const wouldExceed = days > remainingQuota;
    
    return {
      days,
      limit,
      currentBalance,
      remainingQuota,
      wouldExceed,
      limitExceeded: wouldExceed && remainingQuota > 0
    };
  }, [settings.security, type, startDate, endDate, user]);

  const {limitExceeded} = leaveQuotaInfo;

  const draftKey = user ? `renbooks:draft:leave:${user.id}` : 'renbooks:draft:leave';

  useEffect(() => {
    if (!request) {
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const draft = JSON.parse(raw);
          reset({ ...draft });
        }
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, draftKey]);

  const onSubmit = (data: LeaveRequestFormData) => {
    if (!user) return;

    const days = calculateDays();
    const requestData = {
      ...data,
      employeeId: user.id,
      employeeName: user.name,
      days,
      status: 'Pending' as const,
    };

    if (request) {
      updateLeaveRequest(request.id, requestData);
      recordAuditEvent({
        actorId: user.id,
        actorName: user.name,
        action: 'leave:updated',
        entityType: 'leaveRequest',
        entityId: request.id,
      });
    } else {
      addLeaveRequest(requestData as Omit<LeaveRequest, 'id' | 'createdAt' | 'updatedAt'>);
      recordAuditEvent({
        actorId: user.id,
        actorName: user.name,
        action: 'leave:requested',
        entityType: 'leaveRequest',
        details: { type: data.type, days }
      });
    }

    reset();
    try { localStorage.removeItem(draftKey); } catch {}
    onClose();
  };

  const handleAttemptClose = () => {
    if (isDirty) {
      setShowConfirmDialog(true);
      return;
    }
    onClose();
  };

  const handleConfirmDiscard = () => {
    setShowConfirmDialog(false);
    onClose();
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleSaveLocalDraft = () => {
    const values = getValues();
    try { localStorage.setItem(draftKey, JSON.stringify({ ...values, lastEditedAt: new Date().toISOString() })); } catch {}
    alert('Draft saved locally.');
  };

  const leaveTypeOptions = [
    { value: 'Vacation', label: 'Vacation' },
    { value: 'Sick', label: 'Sick Leave' },
    { value: 'Personal', label: 'Personal Leave' },
    { value: 'Maternity', label: 'Maternity Leave' },
    { value: 'Paternity', label: 'Paternity Leave' },
  ];

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleAttemptClose} 
      title={request ? 'Edit Leave Request' : 'Request Time Off'}
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
        <Select
          label="Leave Type"
          options={leaveTypeOptions}
          required
          {...register('type')}
          error={errors.type?.message}
          data-testid="leave-type"
        >
          {limitExceeded && (
            <p className="text-sm text-red-700 dark:text-red-400 mt-2">
              <strong>Warning:</strong> You have exceeded your {type} leave limit.
            </p>
          )}
        </Select>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="Start Date"
            type="date"
            icon={<Calendar />}
            required
            {...register('startDate')}
            error={errors.startDate?.message}
            data-testid="leave-start-date"
          />

          <Input
            label="End Date"
            type="date"
            icon={<Calendar />}
            required
            {...register('endDate')}
            error={errors.endDate?.message || dateError}
            data-testid="leave-end-date"
          />
        </div>

        {dateError && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p className="text-sm text-red-700 dark:text-red-400">{dateError}</p>
          </div>
        )}

        {startDate && endDate && !dateError && (
          <div className={`rounded-lg p-4 border ${limitExceeded ? 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800' : 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800'}`}>
            <p className={`text-sm ${limitExceeded ? 'text-red-700 dark:text-red-400' : 'text-blue-700 dark:text-blue-400'}`}>
              <strong>Duration:</strong> {leaveQuotaInfo.days} day{leaveQuotaInfo.days !== 1 ? 's' : ''}
              <br />
              <strong>Leave Balance:</strong> {leaveQuotaInfo.currentBalance} / {leaveQuotaInfo.limit} days used
              <br />
              <strong>Remaining:</strong> {leaveQuotaInfo.remainingQuota} days
              {limitExceeded && (
                <>
                  <br />
                  <span className="font-semibold text-red-600 dark:text-red-400">
                    ⚠️ This request exceeds your remaining quota by {leaveQuotaInfo.days - leaveQuotaInfo.remainingQuota} days
                  </span>
                </>
              )}
            </p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
            Reason <span aria-hidden="true" className="text-red-600 dark:text-red-400 ml-0.5">*</span>
          </label>
          <textarea
            rows={4}
            className="block w-full rounded-lg border border-gray-300 dark:border-slate-700 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
            placeholder="Please provide a brief reason for your leave request..."
            {...register('reason')}
            data-testid="leave-reason"
          />
          {errors.reason && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.reason.message}</p>
          )}
        </div>

        <div className="flex justify-end space-x-4 pt-4">
          <Button type="button" variant="secondary" onClick={handleAttemptClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting} disabled={!!dateError || limitExceeded} data-testid="submit-leave-request">
            {request ? 'Update Request' : 'Submit Request'}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={showConfirmDialog}
        title="Discard Changes"
        description="You have unsaved changes. Are you sure you want to discard them?"
        confirmText="Discard"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowConfirmDialog(false)}
      />
    </Modal>
  );
};