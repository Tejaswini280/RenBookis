import { useState, useEffect } from 'react';
import type { Vendor, Bill, BillPayment } from '../types';
import { api } from '../lib/api';
// import { subscribeVendors } from '../lib/realtime'; // TODO: Implement when real-time is available
import { useAuth } from './useAuth';

export const useVendors = () => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [billPayments, setBillPayments] = useState<BillPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    // Only load vendor data if user is authenticated
    if (!user) {
      setVendors([]);
      setBills([]);
      setBillPayments([]);
      setIsLoading(false);
      return;
    }

    const load = async () => {
      try {
        setError(null);

        // Load vendors data
        const vendorsData = await api.get('/vendors');
        setVendors(vendorsData.vendors || []);

        // Load bills data
        const billsData = await api.get('/bills');
        setBills(billsData.bills || []);

        // Load bill payments data - handle separately as this endpoint may not exist
        try {
          const paymentsData = await api.get('/bills/payments');
          setBillPayments(paymentsData.payments || []);
        } catch (paymentsError) {
          console.debug('Bill payments endpoint not available or empty:', paymentsError);
          setBillPayments([]);
        }

      } catch (e: any) {
        setError(e.message || 'Failed to load vendor data');
        setVendors([]);
        setBills([]);
        setBillPayments([]);
      } finally {
        setIsLoading(false);
      }
    };

    load();

    // TODO: Add real-time subscriptions when available
    // const unsub = subscribeVendors(
    //   (vendor) => setVendors(prev => prev.map(v => v.id === vendor.id ? vendor : v)),
    //   (bill) => setBills(prev => [bill, ...prev]),
    //   (payment) => setBillPayments(prev => [payment, ...prev])
    // );
    // return unsub;
  }, [user]);

  const addVendor = async (vendor: Omit<Vendor, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const created = await api.post('/vendors', vendor);
      setVendors(prev => [created, ...prev]);
      return created;
    } catch (e: any) {
      console.error('Failed to add vendor', e);
      throw new Error('Failed to add vendor. Please try again.');
    }
  };

  const updateVendor = async (id: string, updates: Partial<Vendor>) => {
    setVendors(prev => prev.map(vendor =>
      vendor.id === id ? { ...vendor, ...updates } : vendor
    ));
    try {
      await api.patch(`/vendors/${id}`, updates);
    } catch (e) {
      // Revert optimistic update on error
      setVendors(prev => prev.map(vendor =>
        vendor.id === id ? { ...vendor, ...updates } : vendor
      ));
      throw e;
    }
  };

  const deleteVendor = async (id: string) => {
    try {
      await api.delete(`/vendors/${id}`);
      setVendors(prev => prev.filter(vendor => vendor.id !== id));
    } catch (e: any) {
      console.error('Failed to delete vendor', e);
      throw new Error('Failed to delete vendor. Please try again.');
    }
  };

  const addBill = async (bill: Omit<Bill, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const created = await api.post('/bills', bill);
      setBills(prev => [created, ...prev]);
      return created;
    } catch (e: any) {
      console.error('Failed to add bill', e);
      throw new Error('Failed to add bill. Please try again.');
    }
  };

  const updateBill = async (id: string, updates: Partial<Bill>) => {
    setBills(prev => prev.map(bill =>
      bill.id === id ? { ...bill, ...updates } : bill
    ));
    try {
      await api.patch(`/bills/${id}`, updates);
    } catch (e) {
      // Revert optimistic update on error
      setBills(prev => prev.map(bill =>
        bill.id === id ? { ...bill, ...updates } : bill
      ));
      throw e;
    }
  };

  const deleteBill = async (id: string) => {
    try {
      await api.delete(`/bills/${id}`);
      setBills(prev => prev.filter(bill => bill.id !== id));
    } catch (e: any) {
      console.error('Failed to delete bill', e);
      throw new Error('Failed to delete bill. Please try again.');
    }
  };

  const getVendorStats = () => {
    const totalVendors = vendors.length;
    const activeVendors = vendors.filter(vendor => vendor.status === 'Active').length;
    const totalBills = bills.length;
    const pendingBills = bills.filter(bill => bill.status === 'Sent' || bill.status === 'Approved').length;
    const paidBills = bills.filter(bill => bill.status === 'Paid').length;
    const overdueBills = bills.filter(bill => bill.status === 'Overdue').length;

    // Calculate total amounts
    const totalBilled = bills.reduce((sum, bill) => sum + (bill.total || bill.amount || 0), 0);
    const totalPaid = bills
      .filter(bill => bill.status === 'Paid')
      .reduce((sum, bill) => sum + (bill.total || bill.amount || 0), 0);

    return {
      totalVendors,
      activeVendors,
      totalBills,
      pendingBills,
      paidBills,
      overdueBills,
      totalBilled,
      totalPaid,
      outstandingAmount: totalBilled - totalPaid
    };
  };

  return {
    vendors,
    bills,
    billPayments,
    isLoading,
    error,
    addVendor,
    updateVendor,
    deleteVendor,
    addBill,
    updateBill,
    deleteBill,
    getVendorStats
  };
};
