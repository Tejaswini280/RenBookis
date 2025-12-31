import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, AlertTriangle, TrendingUp, Clock, FileText, CheckCircle } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { api } from '../../lib/api';
import type { Bill } from '../../types';

interface AgingBucket {
  range: string;
  count: number;
  amount: number;
  color: string;
  bills: Bill[];
}

export const AgingReport: React.FC = () => {
  const [bills, setBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [agingBuckets, setAgingBuckets] = useState<AgingBucket[]>([]);
  const [totalOutstanding, setTotalOutstanding] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);

      // Load all bills
      const billsResponse = await api.get('/bills');
      const allBills = billsResponse.bills || [];

      setBills(allBills);

      // Calculate aging buckets
      const buckets = calculateAgingBuckets(allBills);
      setAgingBuckets(buckets);

      // Calculate total outstanding
      const outstanding = allBills
        .filter((bill: Bill) => bill.status === 'Pending')
        .reduce((sum: number, bill: Bill) => sum + (bill.amount || bill.total), 0);
      setTotalOutstanding(outstanding);

    } catch (error) {
      console.error('Failed to load aging report data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateAgingBuckets = (bills: Bill[]): AgingBucket[] => {
    const now = new Date();
    const pendingBills = bills.filter(bill => bill.status === 'Pending');

    const buckets: AgingBucket[] = [
      {
        range: 'Current (0-30 days)',
        count: 0,
        amount: 0,
        color: 'success',
        bills: [],
      },
      {
        range: '1-30 days',
        count: 0,
        amount: 0,
        color: 'warning',
        bills: [],
      },
      {
        range: '31-60 days',
        count: 0,
        amount: 0,
        color: 'danger',
        bills: [],
      },
      {
        range: '61-90 days',
        count: 0,
        amount: 0,
        color: 'danger',
        bills: [],
      },
      {
        range: '90+ days',
        count: 0,
        amount: 0,
        color: 'critical',
        bills: [],
      },
    ];

    pendingBills.forEach(bill => {
      const dueDate = new Date(bill.dueDate);
      const daysDiff = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

      let bucketIndex = 0;

      if (daysDiff <= 0) {
        // Current (not yet due)
        bucketIndex = 0;
      } else if (daysDiff <= 30) {
        bucketIndex = 1;
      } else if (daysDiff <= 60) {
        bucketIndex = 2;
      } else if (daysDiff <= 90) {
        bucketIndex = 3;
      } else {
        bucketIndex = 4;
      }

      buckets[bucketIndex].count++;
      buckets[bucketIndex].amount += (bill.amount || bill.total);
      buckets[bucketIndex].bills.push(bill);
    });

    return buckets;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getBucketColor = (color: string) => {
    switch (color) {
      case 'success':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'danger':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'critical':
        return 'bg-red-200 text-red-900 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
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
          <h1 className="text-2xl font-bold text-gray-900">Payables Aging Report</h1>
          <p className="text-gray-600">Track outstanding bills by aging periods</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-right">
            <p className="text-sm text-gray-600">Total Outstanding</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalOutstanding)}</p>
          </div>
        </div>
      </div>

      {/* Aging Buckets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {agingBuckets.map((bucket, index) => (
          <motion.div
            key={bucket.range}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
          >
            <Card className={`border-2 ${getBucketColor(bucket.color)}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  {bucket.range.includes('Current') && <Clock className="h-5 w-5" />}
                  {bucket.range.includes('1-30') && <Calendar className="h-5 w-5" />}
                  {bucket.range.includes('31-60') && <AlertTriangle className="h-5 w-5" />}
                  {bucket.range.includes('61-90') && <TrendingUp className="h-5 w-5" />}
                  {bucket.range.includes('90+') && <AlertTriangle className="h-5 w-5" />}
                  <span className="text-sm font-medium">{bucket.count} bills</span>
                </div>
              </div>

              <div className="text-center">
                <p className="text-2xl font-bold mb-1">{formatCurrency(bucket.amount)}</p>
                <p className="text-xs text-gray-600">{bucket.range}</p>
              </div>

              {bucket.bills.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-200">
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {bucket.bills.slice(0, 3).map((bill) => (
                      <div key={bill.id} className="flex justify-between items-center text-xs">
                        <span className="truncate flex-1 mr-2">{bill.vendor?.name}</span>
                        <span className="font-medium">{formatCurrency(bill.amount || bill.total)}</span>
                      </div>
                    ))}
                    {bucket.bills.length > 3 && (
                      <p className="text-xs text-gray-500">
                        +{bucket.bills.length - 3} more bills
                      </p>
                    )}
                  </div>
                </div>
              )}
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Detailed Bills Table */}
      <Card>
        <div className="flex items-center space-x-2 mb-6">
          <FileText className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900">Outstanding Bills Details</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-700">Bill Number</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Vendor</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Due Date</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Days Overdue</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Category</th>
                <th className="text-right py-3 px-4 font-medium text-gray-700">Amount</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {bills
                .filter(bill => bill.status === 'Pending')
                .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
                .map((bill) => {
                  const dueDate = new Date(bill.dueDate);
                  const now = new Date();
                  const daysDiff = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
                  const isOverdue = daysDiff > 0;

                  return (
                    <tr key={bill.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-900">{bill.billNumber}</td>
                      <td className="py-3 px-4">{bill.vendor?.name}</td>
                      <td className="py-3 px-4">{dueDate.toLocaleDateString()}</td>
                      <td className="py-3 px-4">
                        {isOverdue ? (
                          <span className="text-red-600 font-medium">{daysDiff} days</span>
                        ) : (
                          <span className="text-green-600 font-medium">Due in {Math.abs(daysDiff)} days</span>
                        )}
                      </td>
                      <td className="py-3 px-4">{bill.category}</td>
                      <td className="py-3 px-4 text-right font-medium">{formatCurrency(bill.amount || bill.total)}</td>
                      <td className="py-3 px-4">
                        <Badge variant="warning" >
                          {bill.status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {bills.filter(bill => bill.status === 'Pending').length === 0 && (
          <div className="text-center py-12">
            <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">All bills are paid!</h3>
            <p className="text-gray-600">No outstanding bills to display.</p>
          </div>
        )}
      </Card>
    </div>
  );
};
