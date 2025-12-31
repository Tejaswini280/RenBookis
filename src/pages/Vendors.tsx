import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Building2, Edit, Trash2, Mail, Phone, Calendar, FileText, DollarSign, CreditCard, TrendingUp, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { VendorForm } from '../components/vendors/VendorForm';
import { BillForm } from '../components/vendors/BillForm';
import { PaymentForm } from '../components/vendors/PaymentForm';
import { BulkOperations, commonBulkActions } from '../components/ui/BulkOperations';
import { api } from '../lib/api';
import { useAuth } from '../hooks/useAuth';
import { useRBAC } from '../hooks/useRBAC';
import { useRealtime } from '../hooks/useRealtime';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { toast } from '../hooks/use-toast';
import type { Vendor, Bill } from '../types';

export const Vendors: React.FC = () => {
  const { user } = useAuth();
  const { canAction } = useRBAC();
  const { subscribe } = useRealtime();

  // Main data
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [dashboardData, setDashboardData] = useState<any>(null);

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  // URL-synchronized tab state
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'vendors',
    validTabs: ['vendors', 'bills', 'payments'],
    tabParam: 'tab'
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals
  const [isVendorFormOpen, setIsVendorFormOpen] = useState(false);
  const [isBillFormOpen, setIsBillFormOpen] = useState(false);
  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | undefined>();
  const [selectedBill, setSelectedBill] = useState<Bill | undefined>();

  // Bulk operations
  const [selectedBills, setSelectedBills] = useState<Set<string>>(new Set());

  // Stats
  const [stats, setStats] = useState({
    totalVendors: 0,
    activeVendors: 0,
    inactiveVendors: 0,
  });

  useEffect(() => {
    loadData();
  }, []);

  // Debounce search term for better performance
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300); // 300ms delay

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reload data when search term changes (with debouncing)
  useEffect(() => {
    if (debouncedSearchTerm !== searchTerm) {
      loadData();
    }
  }, [debouncedSearchTerm]);

  // Real-time subscriptions with enhanced reliability
  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 3;

    const connectWebSocket = () => {
      try {
        const unsubscribeBillUpdated = subscribe('bill:updated', (data) => {
          console.log('📡 Bill updated:', data);
          loadBills();
          // Confirm receipt for reliability
          // emit('bill:update:confirmed', { id: data.id });
        });

        const unsubscribeBillCreated = subscribe('bill:created', (data) => {
          console.log('📡 Bill created:', data);
          loadBills();
        });

        const unsubscribePaymentCreated = subscribe('payment:created', (data) => {
          console.log('📡 Payment created:', data);
          loadData(); // Reload all data since payments affect dashboard
        });

        retryCount = 0; // Reset on successful connection

        return () => {
          unsubscribeBillUpdated();
          unsubscribeBillCreated();
          unsubscribePaymentCreated();
        };
      } catch (error) {
        console.error('WebSocket connection failed:', error);

        if (retryCount < maxRetries) {
          retryCount++;
          console.log(`Retrying WebSocket connection (${retryCount}/${maxRetries})...`);
          setTimeout(connectWebSocket, 1000 * retryCount);
        } else {
          console.warn('WebSocket connection failed permanently, falling back to polling');
          // Fallback to polling every 30 seconds
          const pollInterval = setInterval(() => {
            loadData();
          }, 30000);

          return () => clearInterval(pollInterval);
        }
      }
    };

    const unsubscribe = connectWebSocket();
    return unsubscribe;
  }, []); // Remove subscribe dependency to prevent constant re-connections

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Load all data in parallel with search filtering
      const searchParams = debouncedSearchTerm ? `?search=${encodeURIComponent(debouncedSearchTerm)}` : '';
      const [vendorsRes, billsRes, paymentsRes, dashboardRes] = await Promise.allSettled([
        api.get(`/vendors${searchParams}`),
        api.get(`/vendors/bills${searchParams}`),
        api.get(`/vendors/payments${searchParams}`),
        api.get('/vendors/dashboard')
      ]);

      // Vendors
      if (vendorsRes.status === 'fulfilled') {
        setVendors(vendorsRes.value.vendors || []);
        setStats({
          totalVendors: vendorsRes.value.totalVendors || 0,
          activeVendors: vendorsRes.value.activeVendors || 0,
          inactiveVendors: (vendorsRes.value.totalVendors || 0) - (vendorsRes.value.activeVendors || 0),
        });
      }

      // Bills
      if (billsRes.status === 'fulfilled') {
        setBills(billsRes.value.bills || []);
      }

      // Payments
      if (paymentsRes.status === 'fulfilled') {
        setPayments(paymentsRes.value.payments || []);
      }

      // Dashboard
      if (dashboardRes.status === 'fulfilled') {
        setDashboardData(dashboardRes.value);
      }

    } catch (error) {
      console.error('Failed to load vendors data:', error);
      toast('Failed to load vendors data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const loadVendors = () => loadData();
  const loadBills = () => loadData();

  // Bulk operations handler with batched processing
  const handleBulkAction = async (action: string, selectedItems: Bill[], data?: any) => {
    const billIds = selectedItems.map(bill => bill.id);
    const batchSize = 10; // Process 10 bills at a time
    const results: any[] = [];
    const errors: any[] = [];

    // Show initial progress
    toast(`Starting bulk operation on ${billIds.length} bills...`, 'info');

    try {
      // Process in batches for better performance
      for (let i = 0; i < billIds.length; i += batchSize) {
        const batch = billIds.slice(i, i + batchSize);
        const batchNumber = Math.floor(i / batchSize) + 1;
        const totalBatches = Math.ceil(billIds.length / batchSize);

        console.log(`Processing batch ${batchNumber}/${totalBatches} (${batch.length} bills)`);

        try {
          const response = await api.post('/vendors/bills/bulk', {
            action,
            billIds: batch,
            data
          });

          results.push(...(response.results || []));
          if (response.errors && response.errors.length > 0) {
            errors.push(...response.errors);
          }

          // Show progress update
          const processedSoFar = i + batch.length;
          const progressPercent = Math.round((processedSoFar / billIds.length) * 100);

          if (batchNumber < totalBatches) {
            toast(`Processed batch ${batchNumber}/${totalBatches} (${progressPercent}% complete)`, 'info');
          }

        } catch (batchError: any) {
          console.error(`Batch ${batchNumber} failed:`, batchError);
          errors.push({
            batch: batchNumber,
            billIds: batch,
            error: batchError.response?.data?.error || 'Batch processing failed'
          });
        }

        // Small delay between batches to prevent overwhelming the server
        if (i + batchSize < billIds.length) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      // Final results
      const successCount = results.length;
      const errorCount = errors.length;

      if (errorCount === 0) {
        toast(`Successfully processed all ${successCount} bills`, 'success');
      } else if (successCount > 0) {
        toast(`Processed ${successCount} bills successfully, ${errorCount} failed. Check console for details.`, 'warning');
      } else {
        toast(`All ${errorCount} bills failed to process. Check console for details.`, 'error');
      }

      // Refresh data
      loadData();

      // Clear selection
      setSelectedBills(new Set());

    } catch (error: any) {
      console.error('Bulk action failed:', error);
      toast(error.response?.data?.error || 'Bulk operation failed', 'error');
    }
  };

  // Selection handlers
  const handleSelectBill = (billId: string, checked: boolean) => {
    setSelectedBills(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(billId);
      } else {
        newSet.delete(billId);
      }
      return newSet;
    });
  };

  const handleSelectAllBills = (checked: boolean) => {
    if (checked) {
      setSelectedBills(new Set(filteredBills.map(bill => bill.id)));
    } else {
      setSelectedBills(new Set());
    }
  };

  const clearBillSelection = () => {
    setSelectedBills(new Set());
  };

  // Get selected bill objects
  const selectedBillObjects = bills.filter(bill =>
    selectedBills.has(bill.id)
  );

  // Filtered data
  const filteredVendors = vendors.filter(vendor =>
    vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vendor.email.toLowerCase().includes(searchTerm.toLowerCase())
  ).filter(vendor =>
    statusFilter === 'all' || vendor.status === statusFilter
  );

  const filteredBills = bills.filter(bill =>
    bill.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    bill.vendor?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    bill.billNumber.toLowerCase().includes(searchTerm.toLowerCase())
  ).filter(bill =>
    statusFilter === 'all' || bill.status === statusFilter
  );

  const handleCreateVendor = () => {
    setSelectedVendor(undefined);
    setIsVendorFormOpen(true);
  };

  const handleEditVendor = (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setIsVendorFormOpen(true);
  };

  const handleDeleteVendor = async (vendor: Vendor) => {
    if (!confirm(`Are you sure you want to delete ${vendor.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      await api.delete(`/vendors/${vendor.id}`);
      await loadData();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete vendor';
      alert(message);
    }
  };


  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'success';
      case 'inactive':
        return 'secondary';
      default:
        return 'secondary';
    }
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
          <h1 className="text-2xl font-bold text-gray-900">Vendor Management</h1>
          <p className="text-gray-600">Manage vendors, bills, and payments</p>
        </div>
        <div className="flex gap-2">
          {activeTab === 'vendors' && canAction('vendor:create') && (
            <Button
              onClick={handleCreateVendor}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Vendor
            </Button>
          )}
          {activeTab === 'bills' && canAction('vendor:bills:create') && (
            <Button
              onClick={() => setIsBillFormOpen(true)}
              leftIcon={<FileText className="h-4 w-4" />}
            >
              New Bill
            </Button>
          )}
        </div>
      </div>

      {/* Dashboard Stats */}
      {dashboardData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Vendors</p>
                <p className="text-2xl font-bold text-gray-900">{dashboardData.vendors?.total || 0}</p>
              </div>
              <Building2 className="h-8 w-8 text-blue-600 [data-theme='RedAIssa']:text-[#E50914]" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Bills</p>
                <p className="text-2xl font-bold text-orange-600">{dashboardData.bills?.pending || 0}</p>
              </div>
              <FileText className="h-8 w-8 text-orange-600" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Overdue Bills</p>
                <p className="text-2xl font-bold text-red-600">{dashboardData.bills?.overdue || 0}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Monthly Spending</p>
                <p className="text-2xl font-bold text-green-600">${Number(dashboardData.payments?.monthlyAmount || 0).toFixed(2)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="vendors" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Vendors ({stats.totalVendors})
          </TabsTrigger>
          <TabsTrigger value="bills" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Bills ({bills.length})
          </TabsTrigger>
          <TabsTrigger value="payments" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Payments
          </TabsTrigger>
        </TabsList>

        {/* Vendors Tab */}
        <TabsContent value="vendors" className="space-y-4">
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search vendors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={statusFilter === 'all' ? 'secondary' : 'secondary'}
                onClick={() => setStatusFilter('all')}
              >
                All
              </Button>
              <Button
                variant={statusFilter === 'Active' ? 'secondary' : 'secondary'}
                onClick={() => setStatusFilter('Active')}
              >
                Active
              </Button>
              <Button
                variant={statusFilter === 'Inactive' ? 'secondary' : 'secondary'}
                onClick={() => setStatusFilter('Inactive')}
              >
                Inactive
              </Button>
            </div>
          </div>

          {/* Vendors List */}
          <Card>
            {filteredVendors.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {vendors.length === 0 ? 'No vendors yet' : 'No vendors found'}
                </h3>
                <p className="text-gray-600 mb-4">
                  {vendors.length === 0
                    ? 'Get started by adding your first vendor'
                    : 'Try adjusting your search or filter criteria'
                  }
                </p>
                {vendors.length === 0 && (
                  <Button onClick={handleCreateVendor}>
                    Add Your First Vendor
                  </Button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredVendors.map((vendor) => (
                  <motion.div
              key={vendor.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="hover:shadow-lg transition-shadow duration-200">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{vendor.name}</h3>
                      <Badge variant={getStatusColor(vendor.status)}>
                        {vendor.status}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEditVendor(vendor)}
                      className="p-1 text-gray-400 hover:text-primary-600 transition-colors"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteVendor(vendor)}
                      className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <Mail className="h-4 w-4 mr-2" />
                    {vendor.email}
                  </div>
                  {vendor.phone && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Phone className="h-4 w-4 mr-2" />
                      {vendor.phone}
                    </div>
                  )}
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="h-4 w-4 mr-2" />
                    {vendor.paymentTerms} days
                  </div>
                </div>

                {vendor.services && vendor.services.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">Services</p>
                    <div className="flex flex-wrap gap-1">
                      {vendor.services.slice(0, 3).map((service) => (
                        <span
                          key={service}
                          className="px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded-full"
                        >
                          {service}
                        </span>
                      ))}
                      {vendor.services.length > 3 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                          +{vendor.services.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <div className="text-sm text-gray-600">
                    {vendor._count?.bills || 0} bills
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleEditVendor(vendor)}
                  >
                    View Details
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* Bills Tab */}
        <TabsContent value="bills" className="space-y-4">
          {/* Bulk Operations */}
          {selectedBills.size > 0 && (
            <BulkOperations
              selectedItems={selectedBillObjects}
              onClearSelection={clearBillSelection}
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
                  icon: FileText,
                  variant: 'secondary' as const,
                },
                {
                  id: 'delete',
                  label: 'Delete',
                  icon: Trash2,
                  variant: 'destructive' as const,
                  confirmMessage: 'Are you sure you want to delete these bills? This action cannot be undone.'
                },
              ]}
              itemName="bill"
            />
          )}

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search bills..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={statusFilter === 'all' ? 'secondary' : 'secondary'}
                onClick={() => setStatusFilter('all')}
              >
                All Status
              </Button>
              <Button
                variant={statusFilter === 'Approved' ? 'secondary' : 'secondary'}
                onClick={() => setStatusFilter('Approved')}
              >
                Approved
              </Button>
              <Button
                variant={statusFilter === 'Paid' ? 'secondary' : 'secondary'}
                onClick={() => setStatusFilter('Paid')}
              >
                Paid
              </Button>
            </div>
          </div>

          {/* Bills List - Responsive Design */}
          <Card>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedBills.size > 0 && selectedBills.size === filteredBills.length}
                        onChange={(e) => handleSelectAllBills(e.target.checked)}
                        className="rounded border-gray-300"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bill #</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vendor</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredBills.map((bill) => (
                    <tr key={bill.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedBills.has(bill.id)}
                          onChange={(e) => handleSelectBill(bill.id, e.target.checked)}
                          className="rounded border-gray-300"
                        />
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {bill.billNumber}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {bill.vendor?.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        ${Number(bill.total || 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(bill.dueDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={
                          bill.status === 'Paid' ? 'success' :
                          bill.status === 'Approved' ? 'secondary' :
                          bill.status === 'Overdue' ? 'danger' : 'secondary'
                        }>
                          {bill.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedBill(bill);
                            setIsPaymentFormOpen(true);
                          }}
                          disabled={bill.status === 'Paid'}
                        >
                          <DollarSign className="h-3 w-3 mr-1" />
                          Pay
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedBill(bill);
                            setIsBillFormOpen(true);
                          }}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4 p-4">
              {filteredBills.length > 0 ? (
                filteredBills.map((bill) => (
                  <Card key={bill.id} className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={selectedBills.has(bill.id)}
                          onChange={(e) => handleSelectBill(bill.id, e.target.checked)}
                          className="rounded border-gray-300"
                        />
                        <div>
                          <h3 className="font-medium text-gray-900">{bill.billNumber}</h3>
                          <p className="text-sm text-gray-500">{bill.vendor?.name}</p>
                        </div>
                      </div>
                      <Badge variant={
                        bill.status === 'Paid' ? 'success' :
                        bill.status === 'Overdue' ? 'danger' :
                        bill.status === 'Sent' ? 'warning' : 'secondary'
                      }>
                        {bill.status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <p className="text-xs text-gray-500">Amount</p>
                        <p className="font-medium text-gray-900">${Number(bill.total || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Due Date</p>
                        <p className="font-medium text-gray-900">
                          {bill.dueDate ? new Date(bill.dueDate).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedBill(bill);
                          setIsPaymentFormOpen(true);
                        }}
                        disabled={bill.status === 'Paid'}
                        className="flex-1"
                      >
                        <DollarSign className="h-3 w-3 mr-1" />
                        Pay
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedBill(bill);
                          setIsBillFormOpen(true);
                        }}
                        className="flex-1"
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    </div>
                  </Card>
                ))
              ) : (
                <div className="p-12 text-center">
                  <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No bills found</h3>
                  <p className="text-gray-500 mb-4">
                    {searchTerm || statusFilter !== 'all'
                      ? 'Try adjusting your search or filters'
                      : 'Create your first bill to get started'
                    }
                  </p>
                  <Button onClick={() => setIsBillFormOpen(true)}>
                    Create First Bill
                  </Button>
                </div>
              )}
            </div>

            {/* Desktop Empty State */}
            <div className="hidden md:block">
              {filteredBills.length === 0 && (
                <div className="p-12 text-center">
                  <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No bills found</h3>
                  <p className="text-gray-500 mb-4">
                    {searchTerm || statusFilter !== 'all'
                      ? 'Try adjusting your search or filters'
                      : 'Create your first bill to get started'
                    }
                  </p>
                  <Button onClick={() => setIsBillFormOpen(true)}>
                    Create First Bill
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="space-y-4">
          {/* Payment Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center">
                  <DollarSign className="h-4 w-4 mr-2" />
                  Total Paid
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  ${dashboardData?.payments?.totalPaid?.toLocaleString() || '0'}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  This Month
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  ${dashboardData?.payments?.thisMonth?.toLocaleString() || '0'}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center">
                  <CreditCard className="h-4 w-4 mr-2" />
                  Total Payments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">
                  {dashboardData?.payments?.totalPayments || 0}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Pending Bills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">
                  {bills.filter(bill => bill.status === 'Sent' || bill.status === 'Overdue').length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment History */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-medium text-gray-900">Payment History</CardTitle>
                <CardDescription className="text-gray-500">View all payment transactions and their status</CardDescription>
              </div>
              <Button onClick={() => setIsPaymentFormOpen(true)} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Record Payment
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {payments.length === 0 ? (
                  <div className="text-center py-12">
                    <CreditCard className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No payments recorded yet</h3>
                    <p className="text-gray-500 mb-4">Payment history will appear here once you start processing bill payments</p>
                    <Button onClick={() => setIsPaymentFormOpen(true)}>
                      Record First Payment
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bill</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reference</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {payments.map((payment: any) => (
                          <tr key={payment.id} className="hover:bg-gray-50">
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              {new Date(payment.paymentDate).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              {payment.bill?.vendor?.name || 'Unknown Vendor'}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">
                              {payment.bill?.billNumber || 'N/A'}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-green-600">
                              ${Number(payment.amount).toFixed(2)}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">
                              <Badge variant="secondary" size="sm">
                                {payment.paymentMethod}
                              </Badge>
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">
                              {payment.reference || 'N/A'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <VendorForm
        isOpen={isVendorFormOpen}
        onClose={() => setIsVendorFormOpen(false)}
        vendor={selectedVendor}
        onSuccess={loadData}
      />

      <BillForm
        isOpen={isBillFormOpen}
        onClose={() => setIsBillFormOpen(false)}
        bill={selectedBill}
        onSuccess={loadData}
      />

      {selectedBill && (
        <PaymentForm
          isOpen={isPaymentFormOpen}
          onClose={() => setIsPaymentFormOpen(false)}
          bill={selectedBill}
          onSuccess={loadData}
        />
      )}
    </div>
  );
};
