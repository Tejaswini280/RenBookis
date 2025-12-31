import React, { useEffect, useState } from 'react';
import { useForm, useFieldArray, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, Calendar, User, Mail } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { useBilling } from '../../hooks/useBilling';
import type { Invoice } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { recordAuditEvent } from '../../utils/audit';
import { api } from '../../lib/api';
import { config } from '../../lib/config';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const invoiceItemSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
  rate: z.coerce.number().min(0, 'Rate must be positive'),
});

const invoiceSchema = z.object({
  clientId: z.coerce.string().min(1, 'Client is required'),
  clientName: z.coerce.string().min(1, 'Client name is required'),
  clientEmail: z.string().email('Valid email is required'),
  issueDate: z.coerce.string().min(1, 'Issue date is required'),
  dueDate: z.coerce.string().min(1, 'Due date is required'),
  items: z.array(invoiceItemSchema).min(1, 'At least one item is required'),
  taxRate: z.coerce.number().min(0).max(100, 'Tax rate must be between 0 and 100'),
  notes: z.coerce.string().optional(),
}).refine((data) => {
  if (data.issueDate && data.dueDate) {
    const issueDate = new Date(data.issueDate);
    const dueDate = new Date(data.dueDate);
    return dueDate > issueDate;
  }
  return true;
}, {
  message: 'Due date must be after issue date',
  path: ['dueDate']
});

type InvoiceFormData = z.infer<typeof invoiceSchema>;

interface InvoiceFormProps {
  isOpen: boolean;
  onClose: () => void;
  invoice?: Invoice;
}

export const InvoiceForm: React.FC<InvoiceFormProps> = ({
  isOpen,
  onClose,
  invoice
}) => {
  const { addInvoice, updateInvoice, clients } = useBilling();
  const { user } = useAuth();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    control,
    watch,
    setValue,
    reset,
    getValues
  } = useForm<InvoiceFormData>({
    resolver: zodResolver(invoiceSchema) as unknown as Resolver<InvoiceFormData>,
    mode: 'onChange',
    defaultValues: invoice ? {
      clientId: invoice.clientId,
      clientName: invoice.clientName,
      clientEmail: invoice.clientEmail,
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      items: invoice.items.map(it => ({ description: it.description, quantity: it.quantity, rate: it.rate })),
      taxRate: invoice.taxRate,
      notes: invoice.notes || '',
    } : {
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      items: [{ description: '', quantity: 1, rate: 0 }],
      taxRate: 8.5,
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items'
  });

  // Reinitialize when switching records
  useEffect(() => {
    if (invoice) {
      reset({
        clientId: invoice.clientId,
        clientName: invoice.clientName,
        clientEmail: invoice.clientEmail,
        issueDate: invoice.issueDate,
        dueDate: invoice.dueDate,
        items: invoice.items.map(it => ({ description: it.description, quantity: it.quantity, rate: it.rate })),
        taxRate: invoice.taxRate,
        notes: invoice.notes || '',
      });
    }
  }, [invoice, reset]);

  const watchedItems = watch('items');
  const taxRate = watch('taxRate');

  const calculateTotals = () => {
    const subtotal = watchedItems.reduce((sum: number, item: { quantity: number; rate: number }) => {
      return sum + (item.quantity * item.rate);
    }, 0);
    const taxAmount = (subtotal * taxRate) / 100;
    const total = subtotal + taxAmount;

    return { subtotal, taxAmount, total };
  };

  const { subtotal, taxAmount, total } = calculateTotals();

  const draftKey = user ? `renbooks:draft:invoice:${user.id}` : 'renbooks:draft:invoice';

  useEffect(() => {
    if (!invoice) {
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const draft = JSON.parse(raw);
          reset({ ...draft });
        }
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoice, draftKey]);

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

  const onSubmit: SubmitHandler<InvoiceFormData> = (data) => {
    const invoiceData = {
      ...data,
      items: data.items.map((item, index) => ({
        ...item,
        id: (index + 1).toString(),
        amount: item.quantity * item.rate
      })),
      subtotal,
      taxAmount,
      total,
      status: 'Draft' as const,
    };

    if (invoice) {
      updateInvoice(invoice.id, invoiceData);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'invoice:updated',
          entityType: 'invoice',
          entityId: invoice.id,
          details: { total }
        });
      }
    } else {
      addInvoice(invoiceData as any);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'invoice:created',
          entityType: 'invoice',
          details: { clientId: data.clientId, total }
        });
      }
    }

    reset();
    try { localStorage.removeItem(draftKey); } catch {}
    onClose();
  };

  const handleClientChange = (clientId: string) => {
    const selectedClient = clients.find(c => c.id === clientId);
    if (selectedClient) {
      setValue('clientName', selectedClient.name);
      setValue('clientEmail', selectedClient.email);
      
      // Calculate due date based on payment terms
      const issueDate = new Date();
      const dueDate = new Date(issueDate.getTime() + selectedClient.paymentTerms * 24 * 60 * 60 * 1000);
      setValue('dueDate', dueDate.toISOString().split('T')[0]);
    }
  };

  const clientOptions = [
    { value: '', label: 'Select a client' },
    ...clients.map(client => ({
      value: client.id,
      label: client.name
    }))
  ];

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleAttemptClose} 
      title={invoice ? 'Edit Invoice' : 'Create New Invoice'}
      size="xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
        {/* Client Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Select
            label="Client"
            options={clientOptions}
            required
            {...register('clientId')}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
              register('clientId').onChange(e);
              handleClientChange(e.target.value);
            }}
            error={errors.clientId?.message}
          />

          <Input
            label="Client Name"
            icon={<User />}
            required
            {...register('clientName')}
            error={errors.clientName?.message}
          />

          <Input
            label="Client Email"
            type="email"
            icon={<Mail />}
            required
            {...register('clientEmail')}
            error={errors.clientEmail?.message}
          />
        </div>

        {/* Invoice Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="Issue Date"
            type="date"
            icon={<Calendar />}
            required
            {...register('issueDate')}
            error={errors.issueDate?.message}
          />

          <Input
            label="Due Date"
            type="date"
            icon={<Calendar />}
            required
            {...register('dueDate')}
            error={errors.dueDate?.message}
          />
        </div>

        {/* Invoice Items */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Invoice Items</h3>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => append({ description: '', quantity: 1, rate: 0 })}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Item
            </Button>
          </div>

          <div className="space-y-4">
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-12 gap-4 items-end">
                <div className="col-span-6">
                  <Input
                    label={index === 0 ? "Description" : ""}
                    placeholder="Service or product description"
                    required={index === 0}
                    {...register(`items.${index}.description`)}
                    error={errors.items?.[index]?.description?.message}
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    label={index === 0 ? "Qty" : ""}
                    type="number"
                    min="1"
                    required={index === 0}
                    {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                    error={errors.items?.[index]?.quantity?.message}
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    label={index === 0 ? "Rate" : ""}
                    type="number"
                    step="0.01"
                    min="0"
                    required={index === 0}
                    {...register(`items.${index}.rate`, { valueAsNumber: true })}
                    error={errors.items?.[index]?.rate?.message}
                  />
                </div>
                <div className="col-span-1">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    ${((watchedItems[index]?.quantity || 0) * (watchedItems[index]?.rate || 0)).toFixed(2)}
                  </div>
                </div>
                <div className="col-span-1">
                  {fields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
          <div className="flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-300">Subtotal:</span>
                <span className="text-sm font-medium dark:text-gray-100">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-300">Tax:</span>
                <div className="flex items-center space-x-2">
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    className="w-16 text-xs"
                    {...register('taxRate', { valueAsNumber: true })}
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">%</span>
                  <span className="text-sm font-medium dark:text-gray-100">${taxAmount.toFixed(2)}</span>
                </div>
              </div>
              <div className="flex justify-between border-t border-gray-200 dark:border-slate-700 pt-2">
                <span className="font-medium dark:text-gray-100">Total:</span>
                <span className="font-bold text-lg dark:text-gray-100">${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
            Notes (Optional)
          </label>
          <textarea
            rows={3}
            className="block w-full rounded-lg border border-gray-300 dark:border-slate-700 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
            placeholder="Payment terms, additional information..."
            {...register('notes')}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-between items-center pt-4">
          {invoice && (
            <div className="flex items-center space-x-3">
              <Button
                type="button"
                variant="secondary"
                onClick={async () => {
                  try {
                    const link = `${config.apiBaseUrl}/billing/invoices/${invoice.id}/pdf`;
                    window.open(link, '_blank');
                  } catch (e) {
                    alert('Failed to open PDF');
                  }
                }}
              >
                Download PDF
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={async () => {
                  try {
                    await api.post(`/billing/invoices/${invoice.id}/email`, { to: invoice.clientEmail, subject: `Invoice ${invoice.invoiceNumber}`, body: 'Please find your invoice attached.' });
                    alert('Email queued (stub)');
                  } catch (e) {
                    alert('Failed to send email');
                  }
                }}
              >
                Send Email
              </Button>
            </div>
          )}
          <div className="flex space-x-4">
          <Button type="button" variant="secondary" onClick={handleAttemptClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {invoice ? 'Update Invoice' : 'Create Invoice'}
          </Button>
          </div>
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