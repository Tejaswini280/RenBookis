import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { Checkbox } from '../ui/Checkbox';
import {
  CreditCard,
  DollarSign,
  Shield,
  Settings,
  Plus,
  CheckCircle,
  AlertTriangle,
  Eye,
  Download,
  RefreshCw,
  Zap,
  Lock,
  Globe,
  Smartphone,
  Banknote,
  Wallet
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface PaymentGateway {
  id: string;
  name: string;
  provider: 'stripe' | 'paypal' | 'square' | 'adyen' | 'braintree';
  status: 'active' | 'inactive' | 'pending' | 'error';
  isConfigured: boolean;
  apiKey?: string;
  webhookSecret?: string;
  supportedCurrencies: string[];
  supportedMethods: string[];
  fees: {
    percentage: number;
    fixed: number;
    currency: string;
  };
  lastSync: Date;
  transactionCount: number;
  totalVolume: number;
}

interface PaymentMethod {
  id: string;
  type: 'card' | 'bank' | 'digital_wallet' | 'crypto';
  provider: string;
  name: string;
  isEnabled: boolean;
  isDefault: boolean;
  config: Record<string, any>;
  limits: {
    minAmount: number;
    maxAmount: number;
    currency: string;
  };
  fees: {
    percentage: number;
    fixed: number;
  };
}

interface PaymentTransaction {
  id: string;
  gatewayId: string;
  methodId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  reference: string;
  customerEmail?: string;
  description?: string;
  createdAt: Date;
  processedAt?: Date;
  fees: number;
  netAmount: number;
}

interface PaymentSettings {
  autoCapture: boolean;
  requireCVV: boolean;
  allowPartialPayments: boolean;
  enableRecurring: boolean;
  enableRefunds: boolean;
  enableSurcharges: boolean;
  compliance: {
    pciCompliant: boolean;
    gdprCompliant: boolean;
    lastAudit: Date;
  };
}

export const PaymentIntegrations: React.FC = () => {
  const [selectedGateway, setSelectedGateway] = useState<string | null>(null);
  const [showGatewaySetup, setShowGatewaySetup] = useState(false);
  const [showPaymentMethods, setShowPaymentMethods] = useState(false);
  const [showTransactionDetails, setShowTransactionDetails] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<PaymentTransaction | null>(null);
  const [selectedTab, setSelectedTab] = useState<'gateways' | 'transactions' | 'methods' | 'settings'>('gateways');
  // Mock payment gateways
  const paymentGateways: PaymentGateway[] = useMemo(() => [
    {
      id: 'stripe',
      name: 'Stripe',
      provider: 'stripe',
      status: 'active',
      isConfigured: true,
      apiKey: 'sk_test_...',
      webhookSecret: 'whsec_...',
      supportedCurrencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'],
      supportedMethods: ['card', 'bank', 'digital_wallet'],
      fees: { percentage: 2.9, fixed: 0.30, currency: 'USD' },
      lastSync: new Date(Date.now() - 30 * 60 * 1000),
      transactionCount: 1250,
      totalVolume: 285000
    },
    {
      id: 'paypal',
      name: 'PayPal',
      provider: 'paypal',
      status: 'active',
      isConfigured: true,
      apiKey: 'PAYPAL_CLIENT_ID',
      supportedCurrencies: ['USD', 'EUR', 'GBP', 'CAD'],
      supportedMethods: ['paypal', 'card'],
      fees: { percentage: 2.9, fixed: 0.49, currency: 'USD' },
      lastSync: new Date(Date.now() - 45 * 60 * 1000),
      transactionCount: 890,
      totalVolume: 156000
    },
    {
      id: 'square',
      name: 'Square',
      provider: 'square',
      status: 'inactive',
      isConfigured: false,
      supportedCurrencies: ['USD', 'CAD'],
      supportedMethods: ['card', 'digital_wallet'],
      fees: { percentage: 2.6, fixed: 0.10, currency: 'USD' },
      lastSync: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      transactionCount: 0,
      totalVolume: 0
    }
  ], []);

  // Mock payment methods
  const paymentMethods: PaymentMethod[] = useMemo(() => [
    {
      id: 'visa_mastercard',
      type: 'card',
      provider: 'stripe',
      name: 'Visa & Mastercard',
      isEnabled: true,
      isDefault: true,
      config: { requireCVV: true, allowInternational: true },
      limits: { minAmount: 0.50, maxAmount: 50000, currency: 'USD' },
      fees: { percentage: 2.9, fixed: 0.30 }
    },
    {
      id: 'amex',
      type: 'card',
      provider: 'stripe',
      name: 'American Express',
      isEnabled: true,
      isDefault: false,
      config: { requireCVV: true, allowInternational: true },
      limits: { minAmount: 1.00, maxAmount: 25000, currency: 'USD' },
      fees: { percentage: 3.4, fixed: 0.49 }
    },
    {
      id: 'ach',
      type: 'bank',
      provider: 'stripe',
      name: 'ACH Bank Transfer',
      isEnabled: true,
      isDefault: false,
      config: { instantSettlement: false, verificationRequired: true },
      limits: { minAmount: 1.00, maxAmount: 100000, currency: 'USD' },
      fees: { percentage: 0.8, fixed: 0.00 }
    },
    {
      id: 'paypal_checkout',
      type: 'digital_wallet',
      provider: 'paypal',
      name: 'PayPal Checkout',
      isEnabled: true,
      isDefault: false,
      config: { allowGuestCheckout: true },
      limits: { minAmount: 1.00, maxAmount: 10000, currency: 'USD' },
      fees: { percentage: 2.9, fixed: 0.49 }
    }
  ], []);

  // Mock payment transactions
  const paymentTransactions: PaymentTransaction[] = useMemo(() => [
    {
      id: 'txn_001',
      gatewayId: 'stripe',
      methodId: 'visa_mastercard',
      amount: 2500.00,
      currency: 'USD',
      status: 'completed',
      reference: 'INV-2024-001',
      customerEmail: 'client@example.com',
      description: 'Consulting services payment',
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      processedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      fees: 77.50,
      netAmount: 2422.50
    },
    {
      id: 'txn_002',
      gatewayId: 'paypal',
      methodId: 'paypal_checkout',
      amount: 1500.00,
      currency: 'USD',
      status: 'completed',
      reference: 'INV-2024-002',
      customerEmail: 'customer@business.com',
      description: 'Software license renewal',
      createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
      processedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      fees: 49.50,
      netAmount: 1450.50
    },
    {
      id: 'txn_003',
      gatewayId: 'stripe',
      methodId: 'ach',
      amount: 5000.00,
      currency: 'USD',
      status: 'processing',
      reference: 'INV-2024-003',
      customerEmail: 'enterprise@corp.com',
      description: 'Monthly retainer payment',
      createdAt: new Date(Date.now() - 30 * 60 * 1000),
      fees: 40.00,
      netAmount: 4960.00
    }
  ], []);

  const settings: PaymentSettings = {
    autoCapture: true,
    requireCVV: true,
    allowPartialPayments: false,
    enableRecurring: true,
    enableRefunds: true,
    enableSurcharges: false,
    compliance: {
      pciCompliant: true,
      gdprCompliant: true,
      lastAudit: new Date('2024-01-15')
    }
  };

  const getStatusColor = (status: PaymentGateway['status'] | PaymentTransaction['status']) => {
    switch (status) {
      case 'active':
      case 'completed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'inactive':
      case 'failed':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'pending':
      case 'processing':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getMethodIcon = (type: PaymentMethod['type']) => {
    switch (type) {
      case 'card':
        return <CreditCard className="h-5 w-5 text-blue-500" />;
      case 'bank':
        return <Banknote className="h-5 w-5 text-green-500" />;
      case 'digital_wallet':
        return <Wallet className="h-5 w-5 text-purple-500" />;
      case 'crypto':
        return <Zap className="h-5 w-5 text-orange-500" />;
      default:
        return <DollarSign className="h-5 w-5 text-gray-500" />;
    }
  };

  const handleGatewaySetup = (gatewayId: string) => {
    const gateway = paymentGateways.find(g => g.id === gatewayId);
    if (!gateway) return;

    toast('Gateway configuration saved', 'success');
    setShowGatewaySetup(false);
  };

  const handleProcessPayment = (transactionId: string) => {
    toast('Payment processing initiated', 'info');
    setTimeout(() => {
      toast('Payment processed successfully', 'success');
    }, 2000);
  };

  const handleRefundPayment = (transactionId: string) => {
    toast('Refund request submitted', 'info');
  };

  const totalVolume = paymentGateways.reduce((sum, g) => sum + g.totalVolume, 0);
  const totalTransactions = paymentGateways.reduce((sum, g) => sum + g.transactionCount, 0);
  const successRate = 97.8; // Mock success rate

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-blue-500" />
            Payment Integrations
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Payment gateway management and transaction processing
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setShowPaymentMethods(true)}>
            <Settings className="h-4 w-4 mr-2" />
            Payment Methods
          </Button>
          <Button variant="secondary" onClick={() => setShowGatewaySetup(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Gateway
          </Button>
          <Button>
            <Shield className="h-4 w-4 mr-2" />
            Security Settings
          </Button>
        </div>
      </div>

      {/* Payment Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Volume</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ${totalVolume.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  This month
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Transactions</p>
                <p className="text-2xl font-bold text-blue-600">
                  {totalTransactions}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Successful payments
                </p>
              </div>
              <CreditCard className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Success Rate</p>
                <p className="text-2xl font-bold text-green-600">
                  {successRate}%
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Payment success rate
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Gateways</p>
                <p className="text-2xl font-bold text-purple-600">
                  {paymentGateways.filter(g => g.status === 'active').length}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Configured providers
                </p>
              </div>
              <Globe className="h-8 w-8 text-purple-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value="gateways" onValueChange={(value) => setSelectedTab(value as 'gateways' | 'transactions' | 'methods' | 'settings')} className="space-y-6">
        <TabsList>
          <TabsTrigger value="gateways">Payment Gateways</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="methods">Payment Methods</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="gateways" className="space-y-6">
          {/* Gateway Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paymentGateways.map((gateway) => (
              <Card key={gateway.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                        <CreditCard className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{gateway.name}</CardTitle>
                        <p className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                          {gateway.provider}
                        </p>
                      </div>
                    </div>
                    <Badge variant={getStatusColor(gateway.status) as any}>
                      {gateway.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Volume</p>
                        <p className="font-medium">${gateway.totalVolume.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">Transactions</p>
                        <p className="font-medium">{gateway.transactionCount}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Supported Currencies</p>
                      <div className="flex flex-wrap gap-1">
                        {gateway.supportedCurrencies.slice(0, 4).map((currency) => (
                            <Badge key={currency} variant="secondary" >
                            {currency}
                          </Badge>
                        ))}
                        {gateway.supportedCurrencies.length > 4 && (
                          <Badge variant="secondary" >
                            +{gateway.supportedCurrencies.length - 4}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        Fee: {gateway.fees.percentage}% + ${gateway.fees.fixed}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm">
                          <Settings className="h-4 w-4" />
                        </Button>
                        <Button variant="secondary" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Add New Gateway Card */}
          <Card className="border-dashed border-2 hover:border-blue-500 transition-colors cursor-pointer">
            <CardContent className="p-8 text-center">
              <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Add Payment Gateway</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Connect additional payment providers to expand your payment options
              </p>
              <Button onClick={() => setShowGatewaySetup(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Gateway
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-6">
          {/* Transaction Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Status:</span>
                  <Select options={[{ label: 'All', value: 'all' }, { label: 'Completed', value: 'completed' }, { label: 'Processing', value: 'processing' }, { label: 'Failed', value: 'failed' }]}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="processing">Processing</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Gateway:</span>
                  <Select options={[{ label: 'All', value: 'all' }, ...paymentGateways.map((gateway) => ({ label: gateway.name, value: gateway.id }))]}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      {paymentGateways.map((gateway) => (
                        <SelectItem key={gateway.id} value={gateway.id}>
                          {gateway.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button variant="secondary" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Transactions Table */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentTransactions.map((transaction) => {
                    const gateway = paymentGateways.find(g => g.id === transaction.gatewayId);
                    const method = paymentMethods.find(m => m.id === transaction.methodId);

                    return (
                      <TableRow key={transaction.id}>
                        <TableCell className="font-medium">{transaction.id}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">
                              ${transaction.amount.toLocaleString()} {transaction.currency}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Fee: ${transaction.fees.toFixed(2)}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {method && getMethodIcon(method.type)}
                            <span className="text-sm">{method?.name || transaction.methodId}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusColor(transaction.status) as any}>
                            {transaction.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {transaction.createdAt.toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedTransaction(transaction);
                                setShowTransactionDetails(true);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {transaction.status === 'completed' && (
                              <Button variant="ghost" size="sm" onClick={() => handleRefundPayment(transaction.id)}>
                                Refund
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="methods" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Methods</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Configure available payment options for your customers
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {paymentMethods.map((method) => (
                  <div key={method.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      {getMethodIcon(method.type)}
                      <div>
                        <h4 className="font-medium">{method.name}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {method.provider} • Fee: {method.fees.percentage}% + ${method.fees.fixed}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Limits: ${method.limits.minAmount} - ${method.limits.maxAmount.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {method.isDefault && (
                        <Badge variant="success">Default</Badge>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-sm">Enabled</span>
                        <Checkbox checked={method.isEnabled} />
                      </div>
                      <Button variant="secondary" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Payment Processing Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-medium">Auto-capture payments</label>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Automatically capture authorized payments
                      </p>
                    </div>
                    <Checkbox checked={settings.autoCapture} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-medium">Require CVV</label>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Require CVV for card payments
                      </p>
                    </div>
                    <Checkbox checked={settings.requireCVV} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-medium">Allow partial payments</label>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Accept partial payment amounts
                      </p>
                    </div>
                    <Checkbox checked={settings.allowPartialPayments} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-medium">Enable recurring payments</label>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Allow subscription and recurring billing
                      </p>
                    </div>
                    <Checkbox checked={settings.enableRecurring} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Security & Compliance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium text-green-900 dark:text-green-100">
                        PCI DSS Compliant
                      </span>
                    </div>
                    <p className="text-xs text-green-700 dark:text-green-300">
                      Last audit: {settings.compliance.lastAudit.toLocaleDateString()}
                    </p>
                  </div>

                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium text-green-900 dark:text-green-100">
                        GDPR Compliant
                      </span>
                    </div>
                    <p className="text-xs text-green-700 dark:text-green-300">
                      Payment data handling compliant
                    </p>
                  </div>

                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                    <div className="flex items-center gap-2 mb-1">
                      <Shield className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                        Encryption Enabled
                      </span>
                    </div>
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      256-bit SSL encryption for all transactions
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Gateway Setup Dialog */}
      <Dialog open={showGatewaySetup} onOpenChange={setShowGatewaySetup}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Configure Payment Gateway</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Gateway Provider</label>
              <Select options={[{ label: 'Stripe', value: 'stripe' }, { label: 'PayPal', value: 'paypal' }, { label: 'Square', value: 'square' }, { label: 'Adyen', value: 'adyen' }]}>
                <SelectTrigger>
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="stripe">Stripe</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                  <SelectItem value="square">Square</SelectItem>
                  <SelectItem value="adyen">Adyen</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">API Key</label>
                <Input type="password" placeholder="Enter API key" />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Webhook Secret</label>
                <Input type="password" placeholder="Enter webhook secret" />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Supported Currencies</label>
              <div className="grid grid-cols-4 gap-2">
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'].map((currency) => (
                  <div key={currency} className="flex items-center gap-2">
                    <Checkbox />
                    <span className="text-sm">{currency}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="secondary" onClick={() => setShowGatewaySetup(false)}>
                Cancel
              </Button>
              <Button onClick={() => handleGatewaySetup('new')}>
                Configure Gateway
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transaction Details Dialog */}
      <Dialog open={showTransactionDetails} onOpenChange={setShowTransactionDetails}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
          </DialogHeader>
          {selectedTransaction && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Transaction ID</label>
                  <p className="text-sm">{selectedTransaction.id}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Status</label>
                  <Badge variant={getStatusColor(selectedTransaction.status) as any}>
                    {selectedTransaction.status}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Amount</label>
                  <p className="text-lg font-bold">
                    ${selectedTransaction.amount.toLocaleString()} {selectedTransaction.currency}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Fees</label>
                  <p className="text-sm">${selectedTransaction.fees.toFixed(2)}</p>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Reference</label>
                <p className="text-sm">{selectedTransaction.reference}</p>
              </div>

              {selectedTransaction.description && (
                <div>
                  <label className="text-sm font-medium">Description</label>
                  <p className="text-sm">{selectedTransaction.description}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="secondary" onClick={() => setShowTransactionDetails(false)}>
                  Close
                </Button>
                {selectedTransaction.status === 'completed' && (
                  <Button variant="secondary" onClick={() => handleRefundPayment(selectedTransaction.id)}>
                    Process Refund
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
