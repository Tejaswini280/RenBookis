import React, { useEffect, useState } from 'react';
import { useForm, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Phone, MapPin, Hash } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { useBilling } from '../../hooks/useBilling';
import type { Client } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { recordAuditEvent } from '../../utils/audit';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const clientSchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional(),
  address: z.string().optional(),
  taxId: z.string().optional(),
  paymentTerms: z.coerce.number().min(1, 'Payment terms must be at least 1 day'),
});

type ClientFormData = z.infer<typeof clientSchema>;

interface ClientFormProps {
  isOpen: boolean;
  onClose: () => void;
  client?: Client;
}

export const ClientForm: React.FC<ClientFormProps> = ({
  isOpen,
  onClose,
  client
}) => {
  const { addClient, updateClient } = useBilling();
  const { user } = useAuth();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    reset,
    getValues
  } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema) as unknown as Resolver<ClientFormData>,
    mode: 'onChange',
    defaultValues: client ? {
      name: client.name,
      email: client.email,
      phone: client.phone || '',
      address: client.address || '',
      taxId: client.taxId || '',
      paymentTerms: client.paymentTerms,
    } : {
      name: '',
      email: '',
      phone: '',
      address: '',
      taxId: '',
      paymentTerms: 30,
    }
  });

  // Reinitialize when switching records
  useEffect(() => {
    if (client) {
      reset({
        name: client.name,
        email: client.email,
        phone: client.phone || '',
        address: client.address || '',
        taxId: client.taxId || '',
        paymentTerms: client.paymentTerms,
      });
    }
  }, [client, reset]);

  const draftKey = user ? `renbooks:draft:client:${user.id}` : 'renbooks:draft:client';

  useEffect(() => {
    if (!client) {
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const draft = JSON.parse(raw);
          reset({ ...draft });
        }
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, draftKey]);

  const onSubmit: SubmitHandler<ClientFormData> = (data) => {
    const clientData = {
      ...data,
      status: 'Active' as const,
    };

    if (client) {
      updateClient(client.id, clientData);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'client:updated',
          entityType: 'client',
          entityId: client.id,
        });
      }
    } else {
      addClient(clientData);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'client:created',
          entityType: 'client',
          details: { name: data.name }
        });
      }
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

  const paymentTermsOptions = [
    { value: '15', label: 'Net 15' },
    { value: '30', label: 'Net 30' },
    { value: '45', label: 'Net 45' },
    { value: '60', label: 'Net 60' },
  ];

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleAttemptClose} 
      title={client ? 'Edit Client' : 'Add New Client'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="Company Name"
            icon={<User />}
            required
            {...register('name')}
            error={errors.name?.message}
          />

          <Input
            label="Email Address"
            type="email"
            icon={<Mail />}
            required
            {...register('email')}
            error={errors.email?.message}
          />

          <Input
            label="Phone Number (Optional)"
            type="tel"
            icon={<Phone />}
            placeholder="+1 (555) 123-4567"
            {...register('phone')}
            error={errors.phone?.message}
          />

          <Input
            label="Tax ID (Optional)"
            icon={<Hash />}
            placeholder="12-3456789"
            {...register('taxId')}
            error={errors.taxId?.message}
          />
        </div>

        <Input
          label="Address (Optional)"
          icon={<MapPin />}
          placeholder="123 Business Ave, City, State 12345"
          {...register('address')}
          error={errors.address?.message}
        />

        <Select
          label="Payment Terms"
          options={paymentTermsOptions}
          required
          {...register('paymentTerms')}
          error={errors.paymentTerms?.message}
        />

        <div className="flex justify-end space-x-4 pt-4">
          <Button type="button" variant="secondary" onClick={handleAttemptClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {client ? 'Update Client' : 'Add Client'}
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