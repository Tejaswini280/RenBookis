import React, { useState, useEffect } from 'react';
import { Plus, DollarSign, Clock, AlertTriangle, Users } from 'lucide-react';
import { format, formatDate } from 'date-fns';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { InvoiceForm } from '../components/billing/InvoiceForm';
import { ClientForm } from '../components/billing/ClientForm';
import { InvoicePreview } from '../components/billing/InvoicePreview';
import { BulkOperations, commonBulkActions } from '../components/ui/BulkOperations';
import { PaymentIntegrations } from '../components/payments/PaymentIntegrations';
import { useBilling } from '../hooks/useBilling';
import { useAuth } from '../hooks/useAuth';
import { useRBAC } from '../hooks/useRBAC';
import { useRealtime } from '../hooks/useRealtime';
import { recordAuditEvent } from '../utils/audit';
import type { Invoice, Client } from '../types';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';

export const Billing: React.FC = () => {
  const [isInvoiceFormOpen, setIsInvoiceFormOpen] = useState(false);
  const [isClientFormOpen, setIsClientFormOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | undefined>();
  const [selectedClient, setSelectedClient] = useState<Client | undefined>();
  const [activeTab, setActiveTab] = useState<'invoices' | 'clients' | 'bills' | 'payments'>('invoices');
  const [selectedInvoices, setSelectedInvoices] = useState<Set<string>>(new Set());
  const [previewInvoiceId, setPreviewInvoiceId] = useState<string | null>(null);
  
  const { invoices, clients, billPayments, getBillingStats, updateInvoice, updateBillPayment, isLoading } = useBilling();
  const { user } = useAuth();
  const { can } = useRBAC();
  const { subscribe } = useRealtime();

  // Real-time subscriptions
  useEffect(() => {
    const unsubscribeInvoiceCreated = subscribe('invoice:created', (invoice) => {
      console.log('📡 Invoice created:', invoice);
    });

    const unsubscribeInvoiceUpdated = subscribe('invoice:updated', (invoice) => {
      console.log('📡 Invoice updated:', invoice);
    });

    const unsubscribeBillUpdated = subscribe('bill:updated', (bill) => {
      console.log('📡 Bill updated:', bill);
    });

    return () => {
      unsubscribeInvoiceCreated();
      unsubscribeInvoiceUpdated();
      unsubscribeBillUpdated();
    };
  }, []); // Remove subscribe dependency to prevent constant re-connections

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 [data-theme='RedAIssa']:border-[#E50914]"></div>
      </div>
    );
  }

  const stats = getBillingStats();

  const handleEditInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsInvoiceFormOpen(true);
  };

  const handleEditClient = (client: Client) => {
    setSelectedClient(client);
    setIsClientFormOpen(true);
  };

  const handleInvoiceStatusChange = (invoiceId: string, status: Invoice['status']) => {
    if (!can('invoice:updateStatus')) return;
    updateInvoice(invoiceId, { 
      status,
      ...(status === 'Paid' && { paidDate: new Date().toISOString().split('T')[0] })
    });
    if (user) {
      recordAuditEvent({
        actorId: user.id,
        actorName: user.name,
        action: `invoice:${status.toLowerCase()}`,
        entityType: 'invoice',
        entityId: invoiceId,
      });
    }
  };

  const requestPayment = async (invoiceId: string, amount: number) => {
    try {
      const out = await api.post('/billing/stripe/payment_intents', { amount: Math.round(amount * 100), currency: 'usd', invoiceId });
      alert(`Payment intent created (stub): ${out.client_secret}`);
    } catch (e) {
      alert('Failed to create payment intent');
    }
  };

  const triggerWebhook = async (invoiceId: string) => {
    try {
      const payload = {
        type: 'payment_intent.succeeded',
        data: { object: { id: `pi_${Date.now()}`, amount: 0, currency: 'usd', metadata: { invoiceId } } }
      };
      // Token is handled via httpOnly cookie
      await fetch(`${location.origin.replace(/\/$/, '')}${(window as any).REACT_APP_API_BASE_URL || ''}/api/billing/stripe/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': localStorage.getItem('renbooks_csrf') || '' } as any,
        body: JSON.stringify(payload),
        credentials: 'include' as any,
      });
      alert('Webhook simulated. Invoice should update to Paid if found.');
    } catch (e) {
      alert('Failed to trigger webhook');
    }
  };

  // Bulk operations handler
  const handleBulkAction = async (action: string, selectedItems: Invoice[], data?: any) => {
    try {
      const invoiceIds = selectedItems.map(invoice => invoice.id);

      const response = await api.post('/billing/invoices/bulk', {
        action,
        invoiceIds,
        data
      });

      toast(`Successfully processed ${response.processed} of ${invoiceIds.length} invoices`);

      // Clear selection
      setSelectedInvoices(new Set());

    } catch (error: any) {
      console.error('Bulk action failed:', error);
      toast('Bulk operation failed');
    }
  };

  // Selection handlers
  const handleSelectInvoice = (invoiceId: string, checked: boolean) => {
    setSelectedInvoices(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(invoiceId);
      } else {
        newSet.delete(invoiceId);
      }
      return newSet;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedInvoices(new Set(invoices.map(invoice => invoice.id)));
    } else {
      setSelectedInvoices(new Set());
    }
  };

  const clearSelection = () => {
    setSelectedInvoices(new Set());
  };

  // Get selected invoice objects
  const selectedInvoiceObjects = invoices.filter(invoice =>
    selectedInvoices.has(invoice.id)
  );

  const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    const variants = {
      Draft: 'secondary',
      Sent: 'warning',
      Paid: 'success',
      Overdue: 'danger',
      Cancelled: 'secondary',
      Pending: 'warning',
    } as const;

    return <Badge variant={variants[status as keyof typeof variants] || 'secondary'}>{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Billing & Invoices</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage invoices, clients, and bill payments</p>
        </div>
        <div className="flex space-x-3">
          <Button 
            variant="secondary" 
            onClick={() => { setSelectedClient(undefined); setIsClientFormOpen(true); }}
            leftIcon={<Users className="h-4 w-4" />}
          >
            Add Client
          </Button>
          <Button 
            onClick={() => { setSelectedInvoice(undefined); setIsInvoiceFormOpen(true); }}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Invoice
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <div className="text-center p-4 bg-blue-50 dark:bg-slate-800 rounded-lg">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Invoiced</p>
          <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100">
            ${Number(stats.totalInvoiced || 0).toLocaleString()}
          </p>
        </div>
        <div className="text-center p-4 bg-green-50 dark:bg-slate-800 rounded-lg">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Paid</p>
          <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100">
            ${Number(stats.totalPaid || 0).toLocaleString()}
          </p>
        </div>
        <div className="text-center p-4 bg-yellow-50 dark:bg-slate-800 rounded-lg">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Outstanding</p>
          <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100">
            ${Number(stats.totalOutstanding || 0).toLocaleString()}
          </p>
        </div>
        <div className="text-center p-4 bg-red-50 dark:bg-slate-800 rounded-lg">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Overdue</p>
          <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100">
            ${Number(stats.overdueInvoices || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-slate-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'invoices'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-slate-600'
            }`}
          >
            Invoices ({invoices.length})
          </button>
          <button
            onClick={() => setActiveTab('clients')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'clients'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-slate-600'
            }`}
          >
            Clients ({clients.length})
          </button>
          <button
            onClick={() => setActiveTab('bills')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'bills'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-slate-600'
            }`}
          >
            Bills to Pay ({billPayments.length})
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'payments'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-slate-600'
            }`}
          >
            Payment Integrations
          </button>
          {previewInvoiceId && (
            <button
              onClick={() => setPreviewInvoiceId(null)}
              className="py-2 px-1 border-b-2 font-medium text-sm border-blue-500 text-blue-600"
            >
              Preview
            </button>
          )}
        </nav>
      </div>

      {/* Bulk Operations */}
      {activeTab === 'invoices' && selectedInvoices.size > 0 && (
        <BulkOperations
          selectedItems={selectedInvoiceObjects}
          onClearSelection={clearSelection}
          onBulkAction={handleBulkAction}
          actions={[
            {
              id: 'mark_paid',
              label: 'Mark as Paid',
              icon: DollarSign,
              variant: 'default' as const,
            },
            {
              id: 'mark_sent',
              label: 'Mark as Sent',
              icon: Users,
              variant: 'secondary' as const,
            },
            {
              id: 'delete',
              label: 'Delete',
              icon: AlertTriangle,
              variant: 'destructive' as const,
              confirmMessage: 'Are you sure you want to delete these invoices? This action cannot be undone.'
            },
          ]}
          itemName="invoice"
        />
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
              <thead className="bg-gray-50 dark:bg-slate-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={selectedInvoices.size > 0 && selectedInvoices.size === invoices.length}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Invoice
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Due Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50 dark:hover:bg-slate-800">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedInvoices.has(invoice.id)}
                        onChange={(e) => handleSelectInvoice(invoice.id, e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {invoice.invoiceNumber}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          { formatDate(invoice.issueDate, 'MMM d, yyyy')}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {invoice.clientName}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {invoice.clientEmail}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                      ${Number(invoice.total).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(invoice.dueDate, 'MMM d, yyyy')}
                    </td> 
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={invoice.status} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => setPreviewInvoiceId(invoice.id)}
                        className="text-purple-600 hover:text-purple-900 dark:text-purple-400 dark:hover:text-purple-300"
                      >
                        Preview
                      </button>
                      <button
                        onClick={() => handleEditInvoice(invoice)}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => requestPayment(invoice.id, Number(invoice.total))}
                        className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                      >
                        Request Payment
                      </button>
                      <button
                        onClick={() => triggerWebhook(invoice.id)}
                        className="text-yellow-600 hover:text-yellow-900 dark:text-yellow-400 dark:hover:text-yellow-300"
                      >
                        Test Webhook
                      </button>
                      {invoice.status === 'Draft' && can('invoice:updateStatus') && (
                        <button
                          onClick={() => handleInvoiceStatusChange(invoice.id, 'Sent')}
                          className="text-green-600 hover:text-green-900"
                        >
                          Send
                        </button>
                      )}
                      {invoice.status === 'Sent' && can('invoice:updateStatus') && (
                        <button
                          onClick={() => handleInvoiceStatusChange(invoice.id, 'Paid')}
                          className="text-green-600 hover:text-green-900"
                        >
                          Mark Paid
                        </button>
                      )}
                      <button
                        onClick={() => updateInvoice(invoice.id, { status: 'Cancelled' })}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Preview Tab */}
      {previewInvoiceId && (
        <InvoicePreview
          invoiceId={previewInvoiceId}
          onClose={() => setPreviewInvoiceId(null)}
        />
      )}

      {/* Clients Tab */}
      {activeTab === 'clients' && (
        <Card padding="none">
          <div className="divide-y divide-gray-200">
            {clients.map((client) => (
              <div key={client.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">{client.name}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{client.email}</p>
                    {client.phone && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">{client.phone}</p>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-6">
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">${Number(client.totalBilled).toLocaleString()}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Total Billed</p>
                    </div>
                    
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Net {client.paymentTerms}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Payment Terms</p>
                    </div>
                    
                    <Badge variant={client.status === 'Active' ? 'success' : 'secondary'}>
                      {client.status}
                    </Badge>
                    
                    <div className="flex space-x-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleEditClient(client)}
                      >
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm">
                        View Invoices
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Bills Tab */}
      {activeTab === 'bills' && (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
              <thead className="bg-gray-50 dark:bg-slate-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Vendor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Due Date
                  </th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
                {billPayments.map((bill) => (
                  <tr key={bill.id} className="hover:bg-gray-50 dark:hover:bg-slate-800">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{bill.vendor?.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{bill.bill?.description}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">${Number(bill.bill?.total).toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{bill.bill?.status}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{formatDate(bill.bill?.dueDate || '', 'MMM d, yyyy')}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        <Button size="sm" variant="ghost">View</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Payment Integrations Tab */}
      {activeTab === 'payments' && (
        <PaymentIntegrations />
      )}

      {/* Forms */}
      <InvoiceForm
        isOpen={isInvoiceFormOpen}
        onClose={() => {
          setIsInvoiceFormOpen(false);
          setSelectedInvoice(undefined);
        }}
        invoice={selectedInvoice}
      />

      <ClientForm
        isOpen={isClientFormOpen}
        onClose={() => {
          setIsClientFormOpen(false);
          setSelectedClient(undefined);
        }}
        client={selectedClient}
      />
    </div>
  );
};