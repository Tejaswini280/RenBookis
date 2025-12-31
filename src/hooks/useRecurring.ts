import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export interface RecurringExpense {
  id: string;
  amount: number;
  currency: string;
  fxRate: number;
  category: string;
  description: string;
  cadence: string; // MONTHLY, WEEKLY, etc.
  nextRunDate: string;
  createdAt?: string;
}

export const useRecurring = () => {
  const [items, setItems] = useState<RecurringExpense[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.get('/recurring-expenses');
        const normalized = (data || []).map((r: any) => ({
          ...r,
          amount: Number(r.amount),
          fxRate: Number(r.fxRate),
          nextRunDate: new Date(r.nextRunDate).toISOString().split('T')[0],
        }));
        setItems(normalized);
      } catch {
        setItems([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const add = async (payload: Omit<RecurringExpense, 'id' | 'createdAt'>) => {
    try {
      const created = await api.post('/recurring-expenses', payload);
      const normalized = { ...created, amount: Number(created.amount), fxRate: Number(created.fxRate), nextRunDate: new Date(created.nextRunDate).toISOString().split('T')[0] };
      setItems(prev => [normalized as any, ...prev]);
    } catch {
      const created: RecurringExpense = { ...payload, id: Date.now().toString() } as any;
      setItems(prev => [created, ...prev]);
    }
  };

  return { items, add, isLoading };
};


