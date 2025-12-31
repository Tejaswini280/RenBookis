import { useState, useEffect } from 'react';
import type { Invoice, Client, BillPayment } from '../types';
import { api } from '../lib/api';
import { subscribeBilling } from '../lib/realtime';
import { useAuth } from './useAuth';
// import { withFallback } from '../lib/apiFallback'

export const useBilling = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [billPayments, setBillPayments] = useState<BillPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    // Only load billing data if user is authenticated
    if (!user) {
      setIsLoading(false);
      return;
    }

    const load = async () => {
      try {
        const data = await api.get('/billing');
        const parseDate = (dateStr: string | null | undefined): string | undefined => {
          if (!dateStr) return undefined;
          try {
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) return undefined;
            return date.toISOString().split('T')[0];
          } catch {
            return undefined;
          }
        };

        const normalizedInvoices = (data.invoices || []).map((inv: any) => ({
          ...inv,
          subtotal: Number(inv.subtotal) || 0,
          taxRate: Number(inv.taxRate) || 0,
          taxAmount: Number(inv.taxAmount) || 0,
          total: Number(inv.total) || 0,
          issueDate: parseDate(inv.issueDate),
          dueDate: parseDate(inv.dueDate),
          items: (inv.items || []).map((it: any) => ({
            ...it,
            quantity: Number(it.quantity) || 0,
            rate: Number(it.rate) || 0,
            amount: Number(it.amount) || 0,
          })),
        }));
        const normalizedClients = (data.clients || []).map((c: any) => ({
          ...c,
          totalBilled: Number(c.totalBilled || 0),
          totalPaid: Number(c.totalPaid || 0),
          paymentTerms: Number(c.paymentTerms || 0),
          createdAt: c.createdAt,
        }));
        const normalizedBills = (data.bills || []).map((b: any) => ({
          ...b,
          amount: Number(b.amount) || 0,
          paymentDate: parseDate(b.paymentDate),
        }));
        setInvoices(normalizedInvoices);
        setClients(normalizedClients);
        setBillPayments(normalizedBills);

      } catch (e) {
        console.error('❌ useBilling: API call failed:', e);
        setInvoices([]);
        setClients([]);
        setBillPayments([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
    const unsub = subscribeBilling(
      (payload) => setInvoices(prev => [payload, ...prev]),
      (payload) => setInvoices(prev => prev.map(i => i.id === payload.id ? payload : i)),
      (payload) => setBillPayments(prev => prev.map(b => b.id === payload.id ? payload : b))
    );
    return () => unsub();
  }, [user]);

  const addInvoice = async (invoice: Omit<Invoice, 'id' | 'invoiceNumber' | 'createdAt' | 'updatedAt'>) => {
    try {
      const created = await api.post('/billing/invoices', invoice);
      const normalized = {
        ...created,
        subtotal: Number(created.subtotal),
        taxRate: Number(created.taxRate),
        taxAmount: Number(created.taxAmount),
        total: Number(created.total),
        issueDate: new Date(created.issueDate).toISOString().split('T')[0],
        dueDate: new Date(created.dueDate).toISOString().split('T')[0],
        items: (created.items || []).map((it: any) => ({ ...it, quantity: Number(it.quantity), rate: Number(it.rate), amount: Number(it.amount) })),
      };
      setInvoices(prev => [normalized as any, ...prev]);
    } catch (e: any) {
      console.error('Failed to add invoice', e);
      alert('Failed to add invoice. Please try again.');
    }
  };

  const updateInvoice = async (id: string, updates: Partial<Invoice>) => {
    setInvoices(prev => prev.map(invoice => 
      invoice.id === id 
        ? { ...invoice, ...updates, updatedAt: new Date().toISOString() }
        : invoice
    ));
    try { await api.patch(`/billing/invoices/${id}`, updates); } catch {}
  };

  const addClient = async (client: Omit<Client, 'id' | 'totalBilled' | 'totalPaid' | 'createdAt'>) => {
    try {
      const created = await api.post('/billing/clients', client);
      const normalized = { ...created, totalBilled: Number(created.totalBilled || 0), totalPaid: Number(created.totalPaid || 0), paymentTerms: Number(created.paymentTerms || 0) };
      setClients(prev => [normalized, ...prev]);
    } catch (e: any) {
      console.error('Failed to add client', e);
      alert('Failed to add client. Please try again.');
    }
  };

  const updateClient = async (id: string, updates: Partial<Client>) => {
    setClients(prev => prev.map(client => 
      client.id === id ? { ...client, ...updates } : client
    ));
    try { await api.patch(`/billing/clients/${id}`, updates); } catch {}
  };

  const addBillPayment = async (payment: Omit<BillPayment, 'id' | 'createdAt'>) => {
    try {
      const created = await api.post('/billing/bills', payment);
      const normalized = { ...created, amount: Number(created.amount), dueDate: new Date(created.dueDate).toISOString().split('T')[0], paymentDate: created.paymentDate ? new Date(created.paymentDate).toISOString().split('T')[0] : undefined };
      setBillPayments(prev => [normalized as any, ...prev]);
    } catch (e: any) {
      console.error('Failed to add bill', e);
      alert('Failed to add bill. Please try again.');
    }
  };

  const updateBillPayment = async (id: string, updates: Partial<BillPayment>) => {
    setBillPayments(prev => prev.map(payment => 
      payment.id === id ? { ...payment, ...updates } : payment
    ));
    try { await api.patch(`/billing/bills/${id}`, updates); } catch {}
  };

  const getBillingStats = () => {
    const totalInvoiced = invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0);
    const totalPaid = invoices.filter(inv => inv.status === 'Paid').reduce((sum, inv) => sum + Number(inv.total || 0), 0);
    const totalOutstanding = invoices.filter(inv => inv.status !== 'Paid').reduce((sum, inv) => sum + Number(inv.total || 0), 0);
    const overdueInvoices = invoices.filter(inv => inv.status === 'Overdue').length;
    const pendingBills = 0; // Bill status not available in current API structure
    const overdueBills = 0; // Bill status not available in current API structure

    return {
      totalInvoiced,
      totalPaid,
      totalOutstanding,
      overdueInvoices,
      pendingBills,
      overdueBills,
      activeClients: clients.filter(c => c.status === 'Active').length
    };
  };

  return {
    invoices,
    clients,
    billPayments,
    isLoading,
    addInvoice,
    updateInvoice,
    addClient,
    updateClient,
    addBillPayment,
    updateBillPayment,
    getBillingStats
  };
};