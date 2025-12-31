import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Save, FileText, DollarSign, Building2, CreditCard } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Card } from '../ui/Card';
import { api } from '../../lib/api';
import type { Bill, Vendor } from '../../types';

interface BillFormProps {
  isOpen: boolean;
  onClose: () => void;
  bill?: Bill;
  onSuccess: () => void;
}

const STATUS_OPTIONS = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Paid', label: 'Paid' },
  { value: 'Overdue', label: 'Overdue' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const PAYMENT_METHODS = [
  { value: '', label: 'Select payment method' },
  { value: 'Check', label: 'Check' },
  { value: 'Wire Transfer', label: 'Wire Transfer' },
  { value: 'ACH', label: 'ACH' },
  { value: 'Credit Card', label: 'Credit Card' },
  { value: 'Cash', label: 'Cash' },
  { value: 'Other', label: 'Other' },
];

export const BillForm: React.FC<BillFormProps> = ({
  isOpen,
  onClose,
  bill,
  onSuccess,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    billNumber: '',
    vendorId: '',
    amount: '',
    dueDate: '',
    description: '',
    category: '',
    status: 'Pending' as 'Pending' | 'Paid' | 'Overdue' | 'Cancelled' | 'Draft' | 'Sent' | 'Approved',
    paymentDate: '',
    paymentMethod: '',
    notes: '',
  });

  // Load vendors and categories when modal opens
  useEffect(() => {
    if (isOpen) {
      loadVendors();
      loadCategories();
    }
  }, [isOpen]);

  // Reset form when bill changes or modal opens/closes
  useEffect(() => {
    if (isOpen) {
      if (bill) {
        setFormData({
          billNumber: bill.billNumber || '',
          vendorId: bill.vendorId || '',
          amount: (bill.amount || bill.total)?.toString() || '',
          dueDate: bill.dueDate ? new Date(bill.dueDate).toISOString().split('T')[0] : '',
          description: bill.description || '',
          category: bill.category || '',
          status: bill.status as any,
          paymentDate: bill.paymentDate ? new Date(bill.paymentDate).toISOString().split('T')[0] : '',
          paymentMethod: bill.paymentMethod || '',
          notes: bill.notes || '',
        });
      } else {
        setFormData({
          billNumber: '',
          vendorId: '',
          amount: '',
          dueDate: '',
          description: '',
          category: '',
          status: 'Pending',
          paymentDate: '',
          paymentMethod: '',
          notes: '',
        });
      }
    }
  }, [isOpen, bill]);

  const loadVendors = async () => {
    try {
      const response = await api.get('/vendors');
      setVendors(response.vendors || []);
    } catch (error) {
      console.error('Failed to load vendors:', error);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await api.get('/bills/categories/list');
      setCategories(response.categories || []);
    } catch (error) {
      console.error('Failed to load categories:', error);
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

  const generateBillNumber = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `BILL-${year}${month}-${random}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const submitData = {
        ...formData,
        billNumber: formData.billNumber || generateBillNumber(),
        amount: parseFloat(formData.amount),
        dueDate: formData.dueDate,
        paymentDate: formData.paymentDate || undefined,
        paymentMethod: formData.paymentMethod || undefined,
        notes: formData.notes || undefined,
      };

      if (bill) {
        await api.patch(`/bills/${bill.id}`, submitData);
      } else {
        await api.post('/bills', submitData);
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to save bill:', error);
      alert(error.message || 'Failed to save bill. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedVendor = vendors.find(v => v.id === formData.vendorId);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-2xl"
      >
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary-100 rounded-lg">
              <FileText className="h-6 w-6 text-primary-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {bill ? 'Edit Bill' : 'Create New Bill'}
              </h2>
              <p className="text-gray-600">
                {bill ? 'Update bill information' : 'Add a new bill from your vendor'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-6 w-6 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          {/* Bill Information */}
          <Card>
            <div className="flex items-center space-x-2 mb-6">
              <FileText className="h-5 w-5 text-primary-600" />
              <h3 className="text-lg font-semibold text-gray-900">Bill Information</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Input
                  label="Bill Number *"
                  value={formData.billNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, billNumber: e.target.value }))}
                  required
                  placeholder="Auto-generated or enter manually"
                />
                {!formData.billNumber && (
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, billNumber: generateBillNumber() }))}
                    className="text-sm text-primary-600 hover:text-primary-800 mt-1"
                  >
                    Generate bill number
                  </button>
                )}
              </div>

              <Select
                label="Vendor *"
                value={formData.vendorId}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData(prev => ({ ...prev, vendorId: e.target.value }))}
                options={[
                  { value: '', label: 'Select a vendor' },
                  ...vendors.map(vendor => ({
                    value: vendor.id,
                    label: vendor.name,
                  })),
                ]}
                required
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <Input
                label="Due Date *"
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                required
              />

              <Select
                label="Category *"
                value={formData.category}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                options={[
                  { value: '', label: 'Select a category' },
                  ...categories.map(category => ({
                    value: category,
                    label: category,
                  })),
                ]}
                required
              />

              <Select
                label="Status"
                value={formData.status}
                onChange={(value) => setFormData(prev => ({ ...prev, status: value as any }))}
                options={STATUS_OPTIONS}
              />
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
                placeholder="Describe what this bill is for"
                required
              />
            </div>
          </Card>

          {/* Vendor Information */}
          {selectedVendor && (
            <Card>
              <div className="flex items-center space-x-2 mb-6">
                <Building2 className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-gray-900">Vendor Information</h3>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Vendor</span>
                    <p className="text-sm text-gray-900">{selectedVendor.name}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Email</span>
                    <p className="text-sm text-gray-900">{selectedVendor.email}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Payment Terms</span>
                    <p className="text-sm text-gray-900">{selectedVendor.paymentTerms} days</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Status</span>
                    <p className="text-sm text-gray-900">{selectedVendor.status}</p>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Payment Information */}
          <Card>
            <div className="flex items-center space-x-2 mb-6">
              <CreditCard className="h-5 w-5 text-primary-600" />
              <h3 className="text-lg font-semibold text-gray-900">Payment Information</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Payment Date"
                type="date"
                value={formData.paymentDate}
                onChange={(e) => setFormData(prev => ({ ...prev, paymentDate: e.target.value }))}
              />

              <Select
                label="Payment Method"
                value={formData.paymentMethod}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                options={PAYMENT_METHODS}
              />
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
                placeholder="Additional notes about this bill"
              />
            </div>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              leftIcon={<Save className="h-4 w-4" />}
            >
              {isLoading ? 'Saving...' : bill ? 'Update Bill' : 'Create Bill'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
