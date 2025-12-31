import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, FileText, Calendar, AlertCircle, CheckCircle, Clock, XCircle, Edit, Trash2, FileDown } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { BillForm } from '../components/bills/BillForm';
import { AgingReport } from '../components/bills/AgingReport';
import { api } from '../lib/api';
import { useAuth } from '../hooks/useAuth';
import { useRBAC } from '../hooks/useRBAC';
import type { Bill, Vendor } from '../types';
import { config } from '../lib/config';

export const Bills: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'bills' | 'aging'>('bills');
  const [bills, setBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [vendorFilter, setVendorFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isBillFormOpen, setIsBillFormOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | undefined>();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [stats, setStats] = useState({
    totalBills: 0,
    pendingBills: 0,
    paidBills: 0,
    overdueBills: 0,
    upcomingBills: 0,
    totalAmount: 0,
    pendingAmount: 0,
  });

  useEffect(() => {
    loadBills();
    loadVendors();
    loadCategories();
    loadStats();
  }, []);

  const loadBills = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/bills');
      setBills(response.bills || []);
    } catch (error) {
      // Error handled silently - user will see empty state
    } finally {
      setIsLoading(false);
    }
  };

  const loadVendors = async () => {
    try {
      const response = await api.get('/vendors');
      setVendors(response.vendors || []);
    } catch (error) {
      // Error handled silently
    }
  };

  const loadCategories = async () => {
    try {
      const response = await api.get('/bills/categories/list');
      setCategories(response.categories || []);
    } catch (error) {
      // Fallback categories
      setCategories([
        'Consulting',
        'Software',
        'Marketing',
        'Legal',
        'Office Supplies',
        'Utilities',
        'Insurance',
        'Maintenance',
        'Professional Services',
        'Other'
      ]);
    }
  };

  const loadStats = async () => {
    try {
      const response = await api.get('/bills/stats/summary');
      setStats(response);
    } catch (error) {
      // Error handled silently
    }
  };

  const handleCreateBill = () => {
    setSelectedBill(undefined);
    setIsBillFormOpen(true);
  };

  const handleEditBill = (bill: Bill) => {
    setSelectedBill(bill);
    setIsBillFormOpen(true);
  };

  const handleDeleteBill = async (bill: Bill) => {
    if (!confirm(`Are you sure you want to delete bill ${bill.billNumber}? This action cannot be undone.`)) {
      return;
    }

    try {
      await api.delete(`/bills/${bill.id}`);
      await loadBills();
      await loadStats();
    } catch (error: any) {
      console.error('Failed to delete bill:', error);
      alert(error.message || 'Failed to delete bill');
    }
  };

  const handleMarkAsPaid = async (bill: Bill) => {
    try {
      await api.patch(`/bills/${bill.id}`, {
        status: 'Paid',
        paymentDate: new Date().toISOString().split('T')[0],
      });
      await loadBills();
      await loadStats();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to mark bill as paid';
      alert(message);
    }
  };

  const handleDownloadPDF = async (bill: Bill) => {
    try {
      const response = await fetch(`${config.apiBaseUrl}/bills/${bill.id}/pdf`, {
        method: 'GET',
        headers: {
          // Token handled via httpOnly cookie
        },
      });

      if (!response.ok) {
        throw new Error('Failed to download PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bill-${bill.billNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to download PDF';
      alert(message);
    }
  };

  const filteredBills = bills.filter(bill => {
    const matchesSearch = bill.billNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         bill.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         bill.vendor?.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || bill.status.toLowerCase() === statusFilter;
    const matchesVendor = vendorFilter === 'all' || bill.vendorId === vendorFilter;
    const matchesCategory = categoryFilter === 'all' || bill.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesVendor && matchesCategory;
  });

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return 'success';
      case 'pending':
        return 'warning';
      case 'overdue':
        return 'danger';
      case 'cancelled':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return <CheckCircle className="h-4 w-4" />;
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'overdue':
        return <AlertCircle className="h-4 w-4" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date() && !dueDate.includes('Paid');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bills & Payables</h1>
          <p className="text-gray-600">Manage vendor bills and track payment status</p>
        </div>
        {activeTab === 'bills' && (
          <Button
            onClick={handleCreateBill}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Bill
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('bills')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'bills'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Bills Management
          </button>
          <button
            onClick={() => setActiveTab('aging')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'aging'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Aging Report
          </button>
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'bills' ? (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Bills</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalBills}</p>
            </div>
            <FileText className="h-8 w-8 text-primary-600" />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending Bills</p>
              <p className="text-2xl font-bold text-orange-600">{stats.pendingBills}</p>
              <p className="text-xs text-gray-500">{formatCurrency(stats.pendingAmount)}</p>
            </div>
            <Clock className="h-8 w-8 text-orange-600" />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Overdue Bills</p>
              <p className="text-2xl font-bold text-red-600">{stats.overdueBills}</p>
            </div>
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Upcoming (30 days)</p>
              <p className="text-2xl font-bold text-blue-600">{stats.upcomingBills}</p>
            </div>
            <Calendar className="h-8 w-8 text-blue-600" />
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search bills..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={vendorFilter}
            onChange={(e) => setVendorFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="all">All Vendors</option>
            {vendors.map(vendor => (
              <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="all">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
      </Card>

      {/* Bills List */}
      <div className="space-y-4">
        {filteredBills.map((bill) => (
          <motion.div
            key={bill.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card className={`hover:shadow-lg transition-shadow duration-200 ${isOverdue(bill.dueDate) && bill.status === 'Pending' ? 'border-red-200 bg-red-50' : ''}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(bill.status)}
                    <Badge variant={getStatusColor(bill.status)}>
                      {bill.status}
                    </Badge>
                    {isOverdue(bill.dueDate) && bill.status === 'Pending' && (
                      <Badge variant="danger">
                        Overdue
                      </Badge>
                    )}
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900">{bill.billNumber}</h3>
                    <p className="text-sm text-gray-600">{bill.vendor?.name}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">{formatCurrency(bill.amount)}</p>
                    <p className="text-xs text-gray-500">
                      Due: {new Date(bill.dueDate).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex space-x-2">
                    {bill.status === 'Pending' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleMarkAsPaid(bill)}
                        leftIcon={<CheckCircle className="h-3 w-3" />}
                      >
                        Mark Paid
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDownloadPDF(bill)}
                      leftIcon={<FileDown className="h-3 w-3" />}
                    >
                      PDF
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEditBill(bill)}
                      leftIcon={<Edit className="h-3 w-3" />}
                    >
                      Edit
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteBill(bill)}
                      leftIcon={<Trash2 className="h-3 w-3" />}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-500">Category:</span>
                    <span className="ml-2 text-gray-900">{bill.category}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">Payment Method:</span>
                    <span className="ml-2 text-gray-900">{bill.paymentMethod || 'Not specified'}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">Payment Date:</span>
                    <span className="ml-2 text-gray-900">
                      {bill.paymentDate ? new Date(bill.paymentDate).toLocaleDateString() : 'Not paid'}
                    </span>
                  </div>
                </div>

                {bill.description && (
                  <div className="mt-2">
                    <span className="font-medium text-gray-500">Description:</span>
                    <p className="mt-1 text-sm text-gray-700">{bill.description}</p>
                  </div>
                )}

                {bill.notes && (
                  <div className="mt-2">
                    <span className="font-medium text-gray-500">Notes:</span>
                    <p className="mt-1 text-sm text-gray-700">{bill.notes}</p>
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {filteredBills.length === 0 && (
        <Card>
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {bills.length === 0 ? 'No bills yet' : 'No bills found'}
            </h3>
            <p className="text-gray-600 mb-4">
              {bills.length === 0
                ? 'Get started by creating your first bill'
                : 'Try adjusting your search or filter criteria'
              }
            </p>
            {bills.length === 0 && (
              <Button onClick={handleCreateBill}>
                Create Your First Bill
              </Button>
            )}
          </div>
        </Card>
      )}

          {/* Bill Form Modal */}
          <BillForm
            isOpen={isBillFormOpen}
            onClose={() => setIsBillFormOpen(false)}
            bill={selectedBill}
            onSuccess={() => {
              loadBills();
              loadStats();
            }}
          />
        </div>
      ) : (
        <AgingReport />
      )}
    </div>
  );
};
