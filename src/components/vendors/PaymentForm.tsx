import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Save, CreditCard, DollarSign, Calendar, FileText } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select, SelectItem, SelectContent, SelectValue, SelectTrigger } from '../ui/Select';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { api } from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from '../../hooks/use-toast';
import type { Bill } from '../../types';

interface PaymentFormProps {
  isOpen: boolean;
  onClose: () => void;
  bill: Bill;
  onSuccess: () => void;
}

const PAYMENT_METHODS = [
  { value: 'Check', label: 'Check' },
  { value: 'Wire Transfer', label: 'Wire Transfer' },
  { value: 'ACH', label: 'ACH' },
  { value: 'Credit Card', label: 'Credit Card' },
  { value: 'Cash', label: 'Cash' },
  { value: 'Other', label: 'Other' },
];

export const PaymentForm: React.FC<PaymentFormProps> = ({
  isOpen,
  onClose,
  bill,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [existingPayments, setExistingPayments] = useState<any[]>([]);

  // Form data
  const [formData, setFormData] = useState({
    amount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'Check' as const,
    reference: '',
    notes: '',
  });

  // Calculate remaining balance
  const totalPaid = existingPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const remainingBalance = bill.total - totalPaid;
  const paymentAmount = parseFloat(formData.amount) || 0;

  useEffect(() => {
    if (isOpen && bill) {
      loadExistingPayments();
      // Reset form
      setFormData({
        amount: '',
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMethod: 'Check',
        reference: '',
        notes: '',
      });
    }
  }, [isOpen, bill]);

  const loadExistingPayments = async () => {
    try {
      const response = await api.get(`/vendors/bills/${bill.id}/payments`);
      setExistingPayments(response.payments || []);
    } catch (error) {
      console.error('Failed to load existing payments:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!bill) {
      console.error('PaymentForm: No bill selected');
      return;
    }

    if (!formData.amount || paymentAmount <= 0) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a valid payment amount',
        variant: 'destructive',
      } as any);
      return;
    }
  
    if (paymentAmount > remainingBalance) {
      toast({
        title: 'Validation Error',
        description: `Payment amount cannot exceed remaining balance of $${remainingBalance.toFixed(2)}`,
        variant: 'destructive',
      } as any);
      return;
    }

    setLoading(true);
    try {
      const paymentData = {
        billId: bill.id,
        amount: paymentAmount,
        paymentDate: formData.paymentDate,
        paymentMethod: formData.paymentMethod,
        reference: formData.reference.trim(),
        notes: formData.notes.trim(),
      };

      await api.post('/vendors/payments', paymentData);

      toast({
        title: 'Success',
        description: 'Payment processed successfully',
      } as any);

      onSuccess();
      onClose();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to process payment',
        variant: 'destructive',
      } as any);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !bill) return null;

  // Additional null check for bill properties
  if (!bill.total) {
    console.error('PaymentForm: Bill total is missing or invalid');
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-lg shadow-xl w-full max-w-md"
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Process Payment</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Bill Summary */}
          <Card className="p-4 bg-gray-50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Bill Total:</span>
              <span className="font-semibold">${(bill.total || 0).toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Total Paid:</span>
              <span className="font-semibold text-green-600">${totalPaid.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Remaining Balance:</span>
              <span className="font-semibold text-red-600">${remainingBalance.toFixed(2)}</span>
            </div>
          </Card>

          {/* Payment Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Amount *
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="number"
                min="0.01"
                max={remainingBalance}
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                placeholder="0.00"
                className="pl-10"
              />
            </div>
            {paymentAmount > remainingBalance && (
              <p className="text-sm text-red-600 mt-1">
                Amount exceeds remaining balance
              </p>
            )}
          </div>

          {/* Payment Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Date *
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="date"
                value={formData.paymentDate}
                onChange={(e) => setFormData(prev => ({ ...prev, paymentDate: e.target.value }))}
                className="pl-10"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Method *
            </label>
            <Select
              value={formData.paymentMethod}
              onValueChange={(value) => setFormData(prev => ({ ...prev, paymentMethod: value as any }))}
              options={PAYMENT_METHODS}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((method) => (
                  <SelectItem key={method.value} value={method.value}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reference */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reference/Check Number
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                value={formData.reference}
                onChange={(e) => setFormData(prev => ({ ...prev, reference: e.target.value }))}
                placeholder="Check #, Transaction ID, etc."
                className="pl-10"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <Input
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional payment notes"
            />
          </div>

          {/* Payment Preview */}
          {paymentAmount > 0 && (
            <Card className="p-4 bg-blue-50 border-blue-200">
              <h4 className="font-medium text-blue-900 mb-2">Payment Summary</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-blue-700">Payment Amount:</span>
                  <span className="font-medium">${paymentAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">Remaining After Payment:</span>
                  <span className="font-medium">${(remainingBalance - paymentAmount).toFixed(2)}</span>
                </div>
                {remainingBalance - paymentAmount <= 0 && (
                  <div className="flex justify-between text-green-700 font-medium">
                    <span>Bill Status:</span>
                    <span>Will be marked as PAID</span>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !formData.amount || paymentAmount <= 0 || paymentAmount > remainingBalance}
            >
              {loading ? 'Processing...' : 'Process Payment'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
