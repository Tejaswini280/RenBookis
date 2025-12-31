import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Save, Building2, Tag, CreditCard } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Card } from '../ui/Card';
import { api } from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';
import type { Vendor } from '../../types';

interface VendorFormProps {
  isOpen: boolean;
  onClose: () => void;
  vendor?: Vendor;
  onSuccess: () => void;
}

const PAYMENT_TERMS_OPTIONS = [
  { value: 7, label: '7 days (Net 7)' },
  { value: 15, label: '15 days (Net 15)' },
  { value: 30, label: '30 days (Net 30)' },
  { value: 45, label: '45 days (Net 45)' },
  { value: 60, label: '60 days (Net 60)' },
  { value: 90, label: '90 days (Net 90)' },
];

const STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
];

const COMMON_SERVICES = [
  'Consulting',
  'Software Development',
  'Marketing',
  'Legal Services',
  'Accounting',
  'IT Support',
  'Office Supplies',
  'Utilities',
  'Insurance',
  'Maintenance',
];

export const VendorForm: React.FC<VendorFormProps> = ({
  isOpen,
  onClose,
  vendor,
  onSuccess,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [customService, setCustomService] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    taxId: '',
    paymentTerms: 30,
    status: 'Active',
    services: [] as string[],
    payoutTerms: '',
    bankDetails: '',
  });

  // Reset form when vendor changes or modal opens/closes
  useEffect(() => {
    if (isOpen) {
      if (vendor) {
        setFormData({
          name: vendor.name || '',
          email: vendor.email || '',
          phone: vendor.phone || '',
          address: vendor.address || '',
          taxId: vendor.taxId || '',
          paymentTerms: vendor.paymentTerms || 30,
          status: vendor.status || 'Active',
          services: vendor.services || [],
          payoutTerms: vendor.payoutTerms || '',
          bankDetails: vendor.bankDetails || '',
        });
        setSelectedServices(vendor.services || []);
      } else {
        setFormData({
          name: '',
          email: '',
          phone: '',
          address: '',
          taxId: '',
          paymentTerms: 30,
          status: 'Active',
          services: [],
          payoutTerms: '',
          bankDetails: '',
        });
        setSelectedServices([]);
      }
      setCustomService('');
    }
  }, [isOpen, vendor]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const submitData = {
        ...formData,
        services: selectedServices,
      };

      if (vendor) {
        await api.patch(`/vendors/${vendor.id}`, submitData);
      } else {
        await api.post('/vendors', submitData);
      }

      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save vendor. Please try again.';
      alert(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleServiceToggle = (service: string) => {
    setSelectedServices(prev =>
      prev.includes(service)
        ? prev.filter(s => s !== service)
        : [...prev, service]
    );
  };

  const handleAddCustomService = () => {
    if (customService.trim() && !selectedServices.includes(customService.trim())) {
      setSelectedServices(prev => [...prev, customService.trim()]);
      setCustomService('');
    }
  };

  const handleRemoveService = (service: string) => {
    setSelectedServices(prev => prev.filter(s => s !== service));
  };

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
              <Building2 className="h-6 w-6 text-primary-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {vendor ? 'Edit Vendor' : 'Add New Vendor'}
              </h2>
              <p className="text-gray-600">
                {vendor ? 'Update vendor information' : 'Create a new vendor record'}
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
          {/* Basic Information */}
          <Card>
            <div className="flex items-center space-x-2 mb-6">
              <Building2 className="h-5 w-5 text-primary-600" />
              <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Vendor Name *"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
                placeholder="Enter vendor name"
              />

              <Input
                label="Email Address *"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                required
                placeholder="vendor@company.com"
              />

              <Input
                label="Phone Number"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+1 (555) 123-4567"
              />

              <Select
                label="Payment Terms"
                value={formData.paymentTerms.toString()}
                onValueChange={(value) => setFormData(prev => ({ ...prev, paymentTerms: parseInt(value) }))}
                options={PAYMENT_TERMS_OPTIONS.map(option => ({
                  value: option.value.toString(),
                  label: option.label,
                }))}
              />

              <Input
                label="Tax ID"
                value={formData.taxId}
                onChange={(e) => setFormData(prev => ({ ...prev, taxId: e.target.value }))}
                placeholder="Vendor tax identification number"
              />

              <Select
                label="Status"
                value={formData.status}
                onValueChange={(value) => setFormData(prev => ({ ...prev, status: value as 'Active' | 'Inactive' }))}
                options={STATUS_OPTIONS}
              />
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Address
              </label>
              <textarea
                value={formData.address}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
                placeholder="Enter vendor address"
              />
            </div>
          </Card>

          {/* Services */}
          <Card>
            <div className="flex items-center space-x-2 mb-6">
              <Tag className="h-5 w-5 text-primary-600" />
              <h3 className="text-lg font-semibold text-gray-900">Services Provided</h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Select Services
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {COMMON_SERVICES.map((service) => (
                    <label key={service} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={selectedServices.includes(service)}
                        onChange={() => handleServiceToggle(service)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="text-sm text-gray-700">{service}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Custom Service
                </label>
                <div className="flex space-x-2">
                  <Input
                    value={customService}
                    onChange={(e) => setCustomService(e.target.value)}
                    placeholder="Add custom service"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomService())}
                  />
                  <Button
                    type="button"
                    onClick={handleAddCustomService}
                    variant="secondary"
                    size="sm"
                  >
                    Add
                  </Button>
                </div>
              </div>

              {selectedServices.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Selected Services
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {selectedServices.map((service) => (
                      <span
                        key={service}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800"
                      >
                        {service}
                        <button
                          type="button"
                          onClick={() => handleRemoveService(service)}
                          className="ml-2 text-primary-600 hover:text-primary-800"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Payment Information */}
          <Card>
            <div className="flex items-center space-x-2 mb-6">
              <CreditCard className="h-5 w-5 text-primary-600" />
              <h3 className="text-lg font-semibold text-gray-900">Payment Information</h3>
            </div>

            <div className="space-y-6">
              <Input
                label="Payout Terms"
                value={formData.payoutTerms}
                onChange={(e) => setFormData(prev => ({ ...prev, payoutTerms: e.target.value }))}
                placeholder="e.g., Wire transfer, Check, ACH"
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Banking Details
                </label>
                <textarea
                  value={formData.bankDetails}
                  onChange={(e) => setFormData(prev => ({ ...prev, bankDetails: e.target.value }))}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
                  placeholder="Bank name, Account number, Routing number, etc. (This information will be encrypted)"
                />
              </div>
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
              {isLoading ? 'Saving...' : vendor ? 'Update Vendor' : 'Create Vendor'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
