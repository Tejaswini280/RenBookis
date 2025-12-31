import { useState, useEffect } from 'react';
import type { Expense, ExpenseCategory, DashboardStats } from '../types';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { api } from '../lib/api';
import { useToast } from '../components/ui/NotificationSystem';
import { getSocket } from '../lib/realtime';
import { useAuth } from './useAuth';
// import { withFallback } from '../lib/apiFallback';

export const useExpenses = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdating, setIsUpdating] = useState<string | null>(null); // expense ID being updated
  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    // Only load data if user is authenticated
    if (!user) {
      console.log('🔍 No user authenticated, clearing data');
      setExpenses([]);
      setCategories([]);
      setIsLoading(false);
      return;
    }

    console.log('🔍 User authenticated, loading data for:', user.email);
    const load = async () => {
      try {
        console.log('📡 Fetching expenses...');
        const response = await api.get('/expenses');
        console.log('✅ Expenses fetched:', response.data?.length || 0, 'items');
        const items = response.data || [];
        const normalized = items.map((e: any) => ({
          ...e,
          amount: Number(e.amount),
          date: new Date(e.date).toISOString().split('T')[0],
        }));
        setExpenses(normalized);
        try {
          console.log('📡 Fetching categories...');
          const cats = await api.get('/expenses/categories');
          console.log('✅ Categories fetched:', cats.length, 'items');
          setCategories(cats.map((c: any) => ({
            id: c.id,
            name: c.name,
            type: (c.type || 'Other') as any,
            budgetLimit: c.budgetLimit ? Number(c.budgetLimit) : undefined,
            companyId: c.companyId,
          })));
        } catch (catError) {
          console.error('❌ Failed to fetch categories:', catError);
          setCategories([]);
        }
      } catch (e) {
        console.error('❌ Failed to fetch expenses:', e);
        try { toast.error('Failed to load expenses'); } catch {}
        setExpenses([]);
        setCategories([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
    // realtime
    const s = getSocket();
    const onCreated = (data: any) => setExpenses(prev => [{ ...data, amount: Number(data.amount), date: new Date(data.date).toISOString().split('T')[0] }, ...prev]);
    const onUpdated = (data: any) => setExpenses(prev => prev.map(e => {
      if (e.id !== data.id) return e;
      return {
        ...e,
        ...data,
        amount: data.amount != null ? Number(data.amount) : e.amount,
        date: data.date ? new Date(data.date).toISOString().split('T')[0] : e.date,
      };
    }));
    s.on('expense:created', onCreated);
    s.on('expense:updated', onUpdated);
    s.on('expense:deleted', ({ id }: any) => setExpenses(prev => prev.filter(e => e.id !== id)));
    return () => {
      s.off('expense:created', onCreated);
      s.off('expense:updated', onUpdated);
    };
  }, [user]);

  const addExpense = async (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    setIsSubmitting(true);
    try {
      const created = await api.post('/expenses', expense);
      setExpenses(prev => [{ ...created, amount: Number(created.amount) }, ...prev]);
      toast.success('Expense added successfully');
      return created;
    } catch (e: any) {
      console.error('Failed to add expense', e);
      toast.error(e.response?.data?.error || 'Failed to add expense');
      throw e;
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateExpense = async (id: string, updates: Partial<Expense>) => {
    setIsUpdating(id);
    // Optimistic update
    setExpenses(prev => prev.map(expense =>
      expense.id === id
        ? { ...expense, ...updates, updatedAt: new Date().toISOString() }
        : expense
    ));
    try {
      const server = await api.patch(`/expenses/${id}`, updates);
      setExpenses(prev => prev.map(e => e.id === id ? {
        ...e,
        ...server,
        amount: Number(server.amount),
        date: server.date ? new Date(server.date).toISOString().split('T')[0] : e.date,
      } : e));
      toast.success('Expense updated successfully');
    } catch (e: any) {
      // rollback on failure by reloading the specific expense from server list
      try {
        const response = await api.get('/expenses');
        const items = response.data || [];
        const normalized = items.map((x: any) => ({
          ...x,
          amount: Number(x.amount),
          date: new Date(x.date).toISOString().split('T')[0],
        }));
        setExpenses(normalized);
      } catch {}
      toast.error(e.response?.data?.error || 'Failed to update expense');
      throw e;
    } finally {
      setIsUpdating(null);
    }
  };

  const deleteExpense = async (id: string) => {
    const previous = expenses;
    setExpenses(prev => prev.filter(expense => expense.id !== id));
    try { await api.delete(`/expenses/${id}` as any); } catch {
      // rollback
      setExpenses(previous);
      try { toast.error('Failed to delete expense'); } catch {}
    }
  };

  // Category CRUD
  const addCategory = async (payload: { name: string; type?: string; budgetLimit?: number }) => {
    const optimistic: ExpenseCategory = { id: `tmp-${Date.now()}`, name: payload.name, type: (payload.type as any) || 'Other', budgetLimit: payload.budgetLimit, companyId: 'local' };
    setCategories(prev => [...prev, optimistic]);
    try {
      const created = await api.post('/expenses/categories', payload);
      setCategories(prev => prev.map(c => c.id === optimistic.id ? { ...created, budgetLimit: created.budgetLimit != null ? Number(created.budgetLimit) : undefined } : c));
    } catch (e) {
      setCategories(prev => prev.filter(c => c.id !== optimistic.id));
      try { toast.error('Failed to add category'); } catch {}
      throw e;
    }
  };

  const updateCategory = async (id: string, payload: Partial<{ name: string; type: string; budgetLimit?: number }>) => {
    const previous = categories;
    setCategories(prev => prev.map(c => c.id === id ? { ...c, ...payload } as any : c));
    try {
      const updated = await api.patch(`/expenses/categories/${id}`, payload);
      setCategories(prev => prev.map(c => c.id === id ? { ...updated, budgetLimit: updated.budgetLimit != null ? Number(updated.budgetLimit) : undefined } : c));
    } catch (e) {
      setCategories(previous);
      try { toast.error('Failed to update category'); } catch {}
      throw e;
    }
  };

  const deleteCategory = async (id: string) => {
    const previous = categories;
    setCategories(prev => prev.filter(c => c.id !== id));
    try { await api.delete(`/expenses/categories/${id}`); } catch (e) {
      setCategories(previous);
      try { toast.error('Failed to delete category'); } catch {}
      throw e;
    }
  };

  const getDashboardStats = (): DashboardStats => {
    const currentMonth = startOfMonth(new Date());
    const monthlyExpenses = expenses.filter(expense => 
      new Date(expense.date) >= currentMonth
    );

    const totalExpenses = expenses.reduce((sum, expense) => 
      expense.status === 'Approved' ? sum + Number(expense.amount || 0) : sum, 0
    );

    const monthlyTotal = monthlyExpenses.reduce((sum, expense) => 
      expense.status === 'Approved' ? sum + Number(expense.amount || 0) : sum, 0
    );

    const pendingExpenses = expenses.filter(expense => expense.status === 'Pending').length;
    const approvedExpenses = expenses.filter(expense => expense.status === 'Approved').length;

    const expensesByCategory = categories.map(category => {
      const categoryExpenses = expenses.filter(expense => 
        expense.category === category.name && expense.status === 'Approved'
      );
      return {
        category: category.name,
        amount: categoryExpenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0),
        count: categoryExpenses.length
      };
    }).filter(item => item.amount > 0);

    // Generate monthly trend data for last 6 months
    const monthlyTrend = Array.from({ length: 6 }, (_, i) => {
      const month = subMonths(new Date(), 5 - i);
      const monthStart = startOfMonth(month);
      const monthEnd = endOfMonth(month);
      
      const monthExpenses = expenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate >= monthStart && expenseDate <= monthEnd && expense.status === 'Approved';
      });

      return {
        month: format(month, 'MMM'),
        expenses: monthExpenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0),
        revenue: 0
      };
    });

    const recentExpenses = [...expenses]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    return {
      totalExpenses,
      monthlyExpenses: monthlyTotal,
      pendingExpenses,
      approvedExpenses,
      expensesByCategory,
      monthlyTrend,
      recentExpenses
    };
  };

  return {
    expenses,
    categories,
    isLoading,
    isSubmitting,
    isUpdating,
    addExpense,
    updateExpense,
    deleteExpense,
    addCategory,
    updateCategory,
    deleteCategory,
    getDashboardStats
  };
};