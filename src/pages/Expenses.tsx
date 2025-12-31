import React, { useMemo, useState } from 'react';
import { Plus, Search, Filter, Download, X, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Select } from '../components/ui/Select';
import { ExpenseForm } from '../components/expenses/ExpenseForm';
import { BulkOperations, commonBulkActions } from '../components/ui/BulkOperations';
import { DocumentOCR } from '../components/documents/DocumentOCR';
import { useExpenses } from '../hooks/useExpenses';
import { useAuth } from '../hooks/useAuth';
import { useRBAC } from '../hooks/useRBAC';
import { recordAuditEvent } from '../utils/audit';
import { downloadCSV, parseCSV } from '../utils/csv';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';
import type { Expense } from '../types';

export const Expenses: React.FC = () => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [selectedExpenses, setSelectedExpenses] = useState<Set<string>>(new Set());
  const [showOCRModal, setShowOCRModal] = useState(false);

  const { expenses, categories, isLoading, isUpdating, updateExpense, addExpense, deleteExpense, getDashboardStats } = useExpenses();
  const { user } = useAuth();
  const { canAction } = useRBAC();

  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      const matchesSearch = expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           expense.merchant?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           expense.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'All' || expense.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || expense.category === categoryFilter;
      const matchesEmployee = !employeeFilter || (expense.employeeName || '').toLowerCase().includes(employeeFilter.toLowerCase());
      const matchesDate = (() => {
        if (!dateStart && !dateEnd) return true;
        const d = new Date(expense.date);
        if (dateStart && d < new Date(dateStart)) return false;
        if (dateEnd) {
          const end = new Date(dateEnd);
          end.setHours(23,59,59,999);
          if (d > end) return false;
        }
        return true;
      })();
      return matchesSearch && matchesStatus && matchesCategory && matchesEmployee && matchesDate;
    });
  }, [expenses, searchTerm, statusFilter, categoryFilter, employeeFilter, dateStart, dateEnd]);

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setDateStart('');
    setDateEnd('');
    setCategoryFilter('all');
    setEmployeeFilter('');
  };

  const hasActiveFilters = searchTerm || statusFilter !== 'All' || dateStart || dateEnd || categoryFilter !== 'all' || employeeFilter;

  const handleEdit = (expense: Expense) => {
    setSelectedExpense(expense);
    setIsFormOpen(true);
  };

  const handleStatusChange = (expenseId: string, newStatus: Expense['status']) => {
    if (!canAction('expense:approve')) return;
    updateExpense(expenseId, { status: newStatus });
    if (user) {
      recordAuditEvent({
        actorId: user.id,
        actorName: user.name,
        action: `expense:${newStatus.toLowerCase()}`,
        entityType: 'expense',
        entityId: expenseId,
      });
    }
  };

  const handleExport = () => {
    const rows = filteredExpenses.map(e => ({
      id: e.id,
      description: e.description,
      category: e.category,
      amount: e.amount,
      date: e.date,
      employee: e.employeeName,
      status: e.status,
      merchant: e.merchant || '',
      paymentMethod: e.paymentMethod || '',
    }));
    downloadCSV(rows, 'expenses');
    if (user) {
      recordAuditEvent({
        actorId: user.id,
        actorName: user.name,
        action: 'expenses:exported',
        entityType: 'expense',
        details: { count: rows.length }
      });
    }
  };

  const handleImport = async (file: File | null) => {
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) {
      alert('Please upload a CSV file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('CSV file is too large (max 5MB).');
      return;
    }
    const text = await file.text();
    const rows = parseCSV(text);
    const requiredHeaders = ['description','category','amount','date'];
    const missingRequired = rows.length > 0 && requiredHeaders.some(h => !(h in rows[0]));
    if (missingRequired) {
      alert('CSV missing required headers: description, category, amount, date');
      return;
    }
    let imported = 0;
    const errors: Array<{ row: number; error: string }> = [];
    rows.forEach((row, idx) => {
      const amount = parseFloat(row.amount || '');
      if (!row.description) { errors.push({ row: idx + 2, error: 'Missing description' }); return; }
      if (!row.category) { errors.push({ row: idx + 2, error: 'Missing category' }); return; }
      if (!row.date || isNaN(Date.parse(row.date))) { errors.push({ row: idx + 2, error: 'Invalid date' }); return; }
      if (isNaN(amount) || amount <= 0) { errors.push({ row: idx + 2, error: 'Invalid amount' }); return; }
      addExpense({
        amount,
        category: row.category,
        description: row.description,
        date: row.date,
        merchant: row.merchant,
        employeeId: user?.id || 'unknown',
        employeeName: user?.name || 'Unknown',
        paymentMethod: row.paymentMethod || 'Personal - Reimbursement',
        notes: row.notes,
        status: 'Draft' as const,
      });
      imported++;
    });
    if (user) {
      recordAuditEvent({
        actorId: user.id,
        actorName: user.name,
        action: 'expenses:imported',
        entityType: 'expense',
        details: { imported, errors }
      });
    }
    if (errors.length > 0) {
      // eslint-disable-next-line no-console
      console.warn('Import errors:', errors);
      alert(`Imported ${imported} rows. ${errors.length} row(s) had errors.`);
    } else {
      alert(`Successfully imported ${imported} row(s).`);
    }
  };

  const StatusBadge: React.FC<{ status: Expense['status'] }> = ({ status }) => {
    const variants = {
      Draft: 'secondary',
      Pending: 'warning',
      Approved: 'success',
      Rejected: 'danger',
    } as const;

    return <Badge variant={variants[status]}>{status}</Badge>;
  };

  const safeFormatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    const dt = new Date(dateStr);
    if (isNaN(dt.getTime())) return '-';
    return format(dt, 'MMM d, yyyy');
  };

  // Bulk operations handler
  const handleBulkAction = async (action: string, selectedItems: Expense[], data?: Record<string, unknown>) => {
    try {
      const expenseIds = selectedItems.map(expense => expense.id);

      const response = await api.post('/expenses/bulk', {
        action,
        expenseIds,
        data
      });

      toast(response.message as string, 'success');

      // Refresh the expenses list
      await getDashboardStats();

      // Clear selection
      setSelectedExpenses(new Set());

    } catch (error: unknown) {
      // eslint-disable-next-line no-console
      console.error('Bulk action failed:', error);
      toast((error as any).response?.data?.error || 'Bulk operation failed', 'error');
    }
  };

  // Selection handlers
  const handleSelectExpense = (expenseId: string, checked: boolean) => {
    setSelectedExpenses(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(expenseId);
      } else {
        newSet.delete(expenseId);
      }
      return newSet;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedExpenses(new Set(filteredExpenses.map(expense => expense.id)));
    } else {
      setSelectedExpenses(new Set());
    }
  };

  const clearSelection = () => {
    setSelectedExpenses(new Set());
  };

  // Get selected expense objects
  const selectedExpenseObjects = filteredExpenses.filter(expense =>
    selectedExpenses.has(expense.id)
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Expenses</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage and track all company expenses</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowOCRModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Scan Receipt
          </Button>
          <Button
            onClick={() => { setSelectedExpense(undefined); setIsFormOpen(true); }}
            leftIcon={<Plus className="h-4 w-4" />}
            data-testid="add-expense-btn"
          >
            Add Expense
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="space-y-4">
          {/* Main Search Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex-1 min-w-0 lg:max-w-md">
              <Input
                placeholder="Search expenses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <Button 
                variant="secondary" 
                onClick={() => setShowMoreFilters(!showMoreFilters)}
                leftIcon={<Filter className="h-4 w-4" />}
                rightIcon={showMoreFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              >
                <span className="hidden sm:inline">More Filters</span>
                <span className="sm:hidden">Filters</span>
              </Button>
              {hasActiveFilters && (
                <Button 
                  variant="secondary" 
                  onClick={clearFilters}
                  leftIcon={<X className="h-4 w-4" />}
                >
                  <span className="hidden sm:inline">Clear Filters</span>
                  <span className="sm:hidden">Clear</span>
                </Button>
              )}
              <Button 
                variant="secondary" 
                onClick={handleExport}
                leftIcon={<Download className="h-4 w-4" />}
              >
                <span className="hidden sm:inline">Export CSV</span>
                <span className="sm:hidden">Export</span>
              </Button>
              <Button 
                variant="secondary" 
                onClick={() => document.getElementById('import-csv')?.click()}
              >
                <span className="hidden sm:inline">Import CSV</span>
                <span className="sm:hidden">Import</span>
                <input 
                  id="import-csv"
                  type="file" 
                  accept=".csv" 
                  className="hidden" 
                  onChange={(e) => handleImport(e.target.files?.[0] || null)} 
                />
              </Button>
            </div>
          </div>

          {/* Advanced Filters */}
          {showMoreFilters && (
            <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Select
                  label="Status"
                  value={statusFilter}
                  onValueChange={(value) => setStatusFilter(value)}
                  options={[
                    { value: 'All', label: 'All Status' },
                    { value: 'Draft', label: 'Draft' },
                    { value: 'Pending', label: 'Pending' },
                    { value: 'Approved', label: 'Approved' },
                    { value: 'Rejected', label: 'Rejected' },
                  ]}
                />
                <Select
                  label="Category"
                  value={categoryFilter}
                  onValueChange={(value) => setCategoryFilter(value)}
                  data-testid="category-filter"
                  options={[
                    { value: 'all', label: 'All Categories' },
                    ...categories.map(cat => ({ value: cat.name, label: cat.name }))
                  ]}
                />
                <Input
                  label="Date From"
                  type="date"
                  value={dateStart}
                  onChange={(e) => setDateStart(e.target.value)}
                />
                <Input
                  label="Date To"
                  type="date"
                  value={dateEnd}
                  onChange={(e) => setDateEnd(e.target.value)}
                />
              </div>
              <div className="mt-4">
                <Input
                  label="Filter by Employee"
                  placeholder="Search by employee name..."
                  value={employeeFilter}
                  onChange={(e) => setEmployeeFilter(e.target.value)}
                  icon={<Search className="h-4 w-4" />}
                />
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Bulk Operations */}
      <BulkOperations
        selectedItems={selectedExpenseObjects}
        onClearSelection={clearSelection}
        onBulkAction={handleBulkAction}
        actions={commonBulkActions.expenses.filter(action => {
          // Filter actions based on user permissions
          switch (action.id) {
            case 'approve':
            case 'reject':
              return canAction('expense:edit');
            case 'delete':
              return canAction('expense:delete');
            case 'update_category':
            case 'update_status':
              return canAction('expense:edit');
            default:
              return true;
          }
        })}
        itemName="expense"
      />

      {/* Expenses List */}
      <Card padding="none">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
            <thead className="bg-gray-50 dark:bg-slate-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  <input
                    type="checkbox"
                    checked={selectedExpenses.size > 0 && selectedExpenses.size === filteredExpenses.length}
                    onChange={(e) => handleSelectAll(e.target.checked as boolean)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Employee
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
              {filteredExpenses.map((expense) => (
                <tr key={expense.id} className="hover:bg-gray-50 dark:hover:bg-slate-800">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedExpenses.has(expense.id)}
                      onChange={(e) => handleSelectExpense(expense.id, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {expense.description}
                      </div>
                      {expense.merchant && (
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {expense.merchant}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                      {expense.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                    ${Number(expense.amount).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {safeFormatDate(expense.date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {expense.employeeName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={expense.status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleEdit(expense)}
                      data-testid="edit-expense"
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Edit
                    </button>
                    {expense.status === 'Pending' && canAction('expense:approve') && (
                      <>
                        <button
                          onClick={() => handleStatusChange(expense.id, 'Approved')}
                          disabled={isUpdating === expense.id}
                          className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 disabled:opacity-50 flex items-center gap-1"
                        >
                          {isUpdating === expense.id && <Loader2 size={12} className="animate-spin" />}
                          Approve
                        </button>
                        <button
                          onClick={() => handleStatusChange(expense.id, 'Rejected')}
                          disabled={isUpdating === expense.id}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50 flex items-center gap-1"
                        >
                          {isUpdating === expense.id && <Loader2 size={12} className="animate-spin" />}
                          Reject
                        </button>
                      </>
                    )}
                    {canAction('expense:approve') && (
                      <button
                        onClick={() => handleStatusChange(expense.id, 'Pending')}
                        disabled={isUpdating === expense.id}
                        className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 disabled:opacity-50 flex items-center gap-1"
                      >
                        {isUpdating === expense.id && <Loader2 size={12} className="animate-spin" />}
                        Reset
                      </button>
                    )}
                    {canAction('expense:approve') && (
                      <button onClick={() => deleteExpense(expense.id)} data-testid="delete-expense" className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-gray-200 dark:divide-slate-700">
          {filteredExpenses.map((expense) => (
            <div key={expense.id} className="p-4 hover:bg-gray-50 dark:hover:bg-slate-800">
              <div className="flex items-start mb-3">
                <input
                  type="checkbox"
                  checked={selectedExpenses.has(expense.id)}
                  onChange={(e) => handleSelectExpense(expense.id, e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-3 mt-1"
                />
                <div className="flex items-start justify-between flex-1">
                  <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
                    {expense.description}
                  </h3>
                  {expense.merchant && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {expense.merchant}
                    </p>
                  )}
                  </div>
                  <div className="flex items-center space-x-2 ml-3">
                    <StatusBadge status={expense.status} />
                    <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      ${Number(expense.amount).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 dark:text-gray-400 mb-3">
                <div>
                  <span className="font-medium">Category:</span> {expense.category}
                </div>
                <div>
                  <span className="font-medium">Date:</span> {safeFormatDate(expense.date)}
                </div>
                <div className="col-span-2">
                  <span className="font-medium">Employee:</span> {expense.employeeName}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleEdit(expense)}
                  className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50"
                >
                  Edit
                </button>
                {expense.status === 'Pending' && canAction('expense:approve') && (
                  <>
                    <button
                      onClick={() => handleStatusChange(expense.id, 'Approved')}
                      disabled={isUpdating === expense.id}
                      className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50 disabled:opacity-50 flex items-center gap-1"
                    >
                      {isUpdating === expense.id && <Loader2 size={10} className="animate-spin" />}
                      Approve
                    </button>
                    <button
                      onClick={() => handleStatusChange(expense.id, 'Rejected')}
                      disabled={isUpdating === expense.id}
                      className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50 disabled:opacity-50 flex items-center gap-1"
                    >
                      {isUpdating === expense.id && <Loader2 size={10} className="animate-spin" />}
                      Reject
                    </button>
                  </>
                )}
                {canAction('expense:approve') && (
                  <button
                    onClick={() => handleStatusChange(expense.id, 'Pending')}
                    disabled={isUpdating === expense.id}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium hover:bg-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:hover:bg-slate-600 disabled:opacity-50 flex items-center gap-1"
                  >
                    {isUpdating === expense.id && <Loader2 size={10} className="animate-spin" />}
                    Reset
                  </button>
                )}
                {canAction('expense:approve') && (
                  <button
                    onClick={() => deleteExpense(expense.id)}
                    className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Expense Form Modal */}
      <ExpenseForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedExpense(undefined);
        }}
        expense={selectedExpense}
      />

      {/* OCR Modal */}
      {showOCRModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-7xl w-full mx-4 max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-xl font-semibold">AI Document OCR</h2>
              <Button variant="ghost" onClick={() => setShowOCRModal(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
              <DocumentOCR />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};