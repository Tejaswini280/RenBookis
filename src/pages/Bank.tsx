import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Checkbox } from '../components/ui/Checkbox';
import { Modal } from '../components/ui/Modal';
import { Alert, AlertDescription } from '../components/ui/Alert';
import { LoadingSpinner, LoadingOverlay } from '../components/ui/LoadingStates';
import { toast } from '../hooks/use-toast';
import {
  Banknote,
  Plus,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  Filter,
  Download,
  Upload,
  Search,
  Eye,
  Edit,
  Trash2,
  Link as LinkIcon,
  Unlink,
  Settings,
  BarChart3,
  PieChart,
  Target,
  Wallet,
  CreditCard,
  Building,
  Activity
} from 'lucide-react';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { api } from '../lib/api';
  

interface BankAccount {
  id: string;
  name: string;
  accountNumber: string;
  routingNumber?: string;
  bankName: string;
  accountType: 'checking' | 'savings' | 'credit_card' | 'loan';
  balance: number;
  availableBalance?: number;
  currency: string;
  status: 'active' | 'inactive' | 'error';
  lastSync?: string;
  integrationId?: string;
  reconciledBalance: number;
  unreconciledTransactions: number;
}

interface BankTransaction {
  id: string;
  accountId: string;
  date: string;
  amount: number;
  description: string;
  category?: string;
  merchant?: string;
  reference?: string;
  status: 'pending' | 'cleared' | 'reconciled' | 'voided';
  type: 'debit' | 'credit';
  balance?: number;
  matchedExpenseId?: string;
  matchedInvoiceId?: string;
  notes?: string;
}

interface Reconciliation {
  id: string;
  accountId: string;
  periodStart: string;
  periodEnd: string;
  openingBalance: number;
  closingBalance: number;
  reconciledBalance: number;
  status: 'in_progress' | 'completed' | 'discrepancy';
  reconciledBy?: string;
  reconciledAt?: string;
  notes?: string;
  transactions: BankTransaction[];
}

interface ReconciliationMatch {
  bankTransaction: BankTransaction;
  systemTransaction: {
    id: string;
    type: 'expense' | 'invoice' | 'payment';
    amount: number;
    description: string;
    date: string;
    category?: string;
  };
  confidence: number;
  autoMatched: boolean;
}

export const Bank: React.FC = () => {
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'accounts',
    validTabs: ['accounts', 'transactions', 'reconciliation', 'imports', 'reports'],
    tabParam: 'tab'
  });

  // State management
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [reconciliations, setReconciliations] = useState<Reconciliation[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showReconcileModal, setShowReconcileModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [currentReconciliation, setCurrentReconciliation] = useState<Reconciliation | null>(null);
  const [selectedImportFormat, setSelectedImportFormat] = useState<string>('');
  const [selectedDateFormat, setSelectedDateFormat] = useState<string>('');
  const [selectedDelimiter, setSelectedDelimiter] = useState<string>('');

  // Filters and search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [selectedAccountType, setSelectedAccountType] = useState<string>('');

  useEffect(() => {
    loadBankData();
  }, []);

  const loadBankData = async () => {
    setLoading(true);
    try {
      const [
        accountsRes,
        transactionsRes,
        reconciliationsRes
      ] = await Promise.all([
        api.get('/bank/accounts'),
        api.get('/bank/transactions'),
        api.get('/bank/reconciliations')
      ]);

      // Handle different possible response structures
      setAccounts(accountsRes.data?.accounts || accountsRes.data || []);
      setTransactions(transactionsRes.data?.transactions || transactionsRes.data || []);
      setReconciliations(reconciliationsRes.data?.reconciliations || reconciliationsRes.data || []);
    } catch (error: any) {
      toast(error.message || 'Failed to load bank data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectAccount = async (accountData: any) => {
    try {
      await api.post('/bank/accounts/connect', accountData);
      await loadBankData();
      setShowConnectModal(false);
      toast('Bank account connected successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to connect bank account', 'error');
    }
  };

  const handleSyncAccount = async (accountId: string) => {
    try {
      await api.post(`/bank/accounts/${accountId}/sync`);
      await loadBankData();
      toast('Account synchronized successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to sync account', 'error');
    }
  };

  const handleImportTransactions = async (importData: any) => {
    try {
      await api.post('/bank/transactions/import', importData);
      await loadBankData();
      setShowImportModal(false);
      toast('Transactions imported successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to import transactions', 'error');
    }
  };

  const handleStartReconciliation = async (accountId: string) => {
    try {
      const response = await api.post('/bank/reconciliations/start', { accountId });
      setCurrentReconciliation(response.data.reconciliation);
      setShowReconcileModal(true);
    } catch (error: any) {
      toast(error.message || 'Failed to start reconciliation', 'error');
    }
  };

  const handleMatchTransaction = async (bankTransactionId: string, systemTransactionId: string, type: 'expense' | 'invoice') => {
    try {
      await api.post('/bank/transactions/match', {
        bankTransactionId,
        systemTransactionId,
        type
      });
      await loadBankData();
      toast('Transaction matched successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to match transaction', 'error');
    }
  };

  const handleCompleteReconciliation = async (reconciliationId: string, notes?: string) => {
    try {
      await api.post(`/bank/reconciliations/${reconciliationId}/complete`, { notes });
      await loadBankData();
      setShowReconcileModal(false);
      setCurrentReconciliation(null);
      toast('Reconciliation completed successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to complete reconciliation', 'error');
    }
  };

  const filteredTransactions = transactions.filter(transaction => {
    if (selectedAccount && transaction.accountId !== selectedAccount) return false;
    if (statusFilter !== 'all' && transaction.status !== statusFilter) return false;
    if (searchQuery && !transaction.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const getAccountBalance = (accountId: string) => {
    const account = accounts.find(a => a.id === accountId);
    return account?.balance || 0;
  };

  const getUnreconciledCount = (accountId: string) => {
    return transactions.filter(t =>
      t.accountId === accountId &&
      t.status !== 'reconciled'
    ).length;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { variant: 'success' as const, label: 'Active' },
      inactive: { variant: 'secondary' as const, label: 'Inactive' },
      error: { variant: 'danger' as const, label: 'Error' },
      pending: { variant: 'warning' as const, label: 'Pending' },
      cleared: { variant: 'secondary' as const, label: 'Cleared' },
      reconciled: { variant: 'success' as const, label: 'Reconciled' },
      voided: { variant: 'danger' as const, label: 'Voided' },
      in_progress: { variant: 'warning' as const, label: 'In Progress' },
      completed: { variant: 'success' as const, label: 'Completed' },
      discrepancy: { variant: 'danger' as const, label: 'Discrepancy' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || { variant: 'secondary' as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Bank Reconciliation</h1>
          <p className="text-gray-600 dark:text-gray-300">Connect bank accounts and reconcile transactions automatically</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowConnectModal(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Connect Account
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowImportModal(true)}
            leftIcon={<Upload className="h-4 w-4" />}
          >
            Import Transactions
          </Button>
          <Button
            onClick={loadBankData}
            disabled={loading}
            leftIcon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Connected Accounts</CardTitle>
            <Banknote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{accounts.filter(a => a.status === 'active').length}</div>
            <p className="text-xs text-muted-foreground">
              {accounts.length} total accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0))}
            </div>
            <p className="text-xs text-muted-foreground">
              Across all accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unreconciled</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {transactions.filter(t => t.status !== 'reconciled').length}
            </div>
            <p className="text-xs text-muted-foreground">
              Transactions to review
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Reconciliations</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {reconciliations.filter(r => r.status === 'completed').length}
            </div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full">
          <TabsTrigger value="accounts" className="flex-1">Accounts</TabsTrigger>
          <TabsTrigger value="transactions" className="flex-1">Transactions</TabsTrigger>
          <TabsTrigger value="reconciliation" className="flex-1">Reconciliation</TabsTrigger>
          <TabsTrigger value="imports" className="flex-1">Imports</TabsTrigger>
          <TabsTrigger value="reports" className="flex-1">Reports</TabsTrigger>
        </TabsList>

        {/* Accounts Tab */}
        <TabsContent value="accounts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bank Accounts</CardTitle>
              <CardDescription>Manage your connected bank accounts and integrations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {accounts.map((account) => (
                  <Card key={account.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                            <Wallet className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{account.name}</CardTitle>
                            <CardDescription>
                              {account.bankName} • {account.accountType}
                            </CardDescription>
                          </div>
                        </div>
                        {getStatusBadge(account.status)}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Balance</span>
                            <div className="font-semibold">{formatCurrency(account.balance)}</div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Unreconciled</span>
                            <div className="font-semibold">{getUnreconciledCount(account.id)}</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Last Sync</span>
                          <span>{account.lastSync ? new Date(account.lastSync).toLocaleDateString() : 'Never'}</span>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleSyncAccount(account.id)}
                            className="flex-1"
                          >
                            <RefreshCw className="h-3 w-3 mr-1" />
                            Sync
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleStartReconciliation(account.id)}
                            className="flex-1"
                          >
                            <Target className="h-3 w-3 mr-1" />
                            Reconcile
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {accounts.length === 0 && (
                <div className="text-center py-12">
                  <Wallet className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-lg font-medium mb-2">No Bank Accounts Connected</h3>
                  <p className="text-muted-foreground mb-4">
                    Connect your bank accounts to start reconciling transactions
                  </p>
                  <Button onClick={() => setShowConnectModal(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Connect First Account
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="account-filter">Account</Label>
                  <Select value={selectedAccount} onValueChange={setSelectedAccount} options={accounts.map(account => ({ value: account.id, label: account.name }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="All accounts" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="" onSelect={() => setSelectedAccount('')}>All Accounts</SelectItem>
                      {accounts.map(account => (
                        <SelectItem key={account.id} value={account.id} onSelect={() => setSelectedAccount(account.id)}>
                          {account.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="status-filter">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter} options={['all', 'pending', 'cleared', 'reconciled'].map(status => ({ value: status, label: status }))} >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" onSelect={() => setStatusFilter('all')}>All Statuses</SelectItem>
                      <SelectItem value="pending" onSelect={() => setStatusFilter('pending')}>Pending</SelectItem>
                      <SelectItem value="cleared" onSelect={() => setStatusFilter('cleared')}>Cleared</SelectItem>
                      <SelectItem value="reconciled" onSelect={() => setStatusFilter('reconciled')}>Reconciled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="search">Search</Label>
                  <div className="relative">
                    <Input
                      id="search"
                      placeholder="Search transactions..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                    <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                  </div>
                </div>
                <div className="flex items-end">
                  <Button variant="secondary" onClick={() => {
                    setSelectedAccount('');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}>
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transactions Table */}
          <Card>
            <CardHeader>
              <CardTitle>Bank Transactions ({filteredTransactions.length})</CardTitle>
              <CardDescription>All bank transactions across connected accounts</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>{new Date(transaction.date).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{transaction.description}</div>
                          {transaction.merchant && (
                            <div className="text-sm text-muted-foreground">{transaction.merchant}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'}>
                          {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(Math.abs(transaction.amount))}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{transaction.type}</Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(transaction.status)}</TableCell>
                      <TableCell>
                        {accounts.find(a => a.id === transaction.accountId)?.name || 'Unknown'}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          {transaction.status !== 'reconciled' && (
                            <Button variant="ghost" size="sm">
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reconciliation Tab */}
        <TabsContent value="reconciliation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Reconciliation Center</CardTitle>
              <CardDescription>Match bank transactions with system records</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {accounts.filter(account => account.status === 'active').map((account) => (
                  <div key={account.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <Wallet className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-medium">{account.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {formatCurrency(account.balance)} • {getUnreconciledCount(account.id)} unreconciled
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={getUnreconciledCount(account.id) > 0 ? 'warning' : 'success'}>
                        {getUnreconciledCount(account.id) > 0 ? 'Needs Attention' : 'Up to Date'}
                      </Badge>
                      <Button
                        onClick={() => handleStartReconciliation(account.id)}
                        disabled={getUnreconciledCount(account.id) === 0}
                      >
                        Start Reconciliation
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Reconciliations */}
          <Card>
            <CardHeader>
              <CardTitle>Reconciliation History</CardTitle>
              <CardDescription>View completed reconciliation periods</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Difference</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reconciliations.map((reconciliation) => (
                    <TableRow key={reconciliation.id}>
                      <TableCell>
                        {accounts.find(a => a.id === reconciliation.accountId)?.name || 'Unknown'}
                      </TableCell>
                      <TableCell>
                        {new Date(reconciliation.periodStart).toLocaleDateString()} - {new Date(reconciliation.periodEnd).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{getStatusBadge(reconciliation.status)}</TableCell>
                      <TableCell>
                        {formatCurrency(reconciliation.closingBalance - reconciliation.reconciledBalance)}
                      </TableCell>
                      <TableCell>
                        {reconciliation.reconciledAt ? new Date(reconciliation.reconciledAt).toLocaleDateString() : 'In Progress'}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Imports Tab */}
        <TabsContent value="imports" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Transaction Imports</CardTitle>
              <CardDescription>Import bank statements and transaction files</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <Upload className="h-4 w-4" />
                  <AlertDescription>
                    Upload CSV, OFX, or QFX files from your bank to import transactions.
                    Supported formats: CSV (with headers), OFX, QFX.
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-medium mb-2">Upload Bank Statement</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Drag and drop or click to select a file
                    </p>
                    <Button variant="secondary">
                      Select File
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="import-account">Select Account</Label>
                      <Select options={accounts.map(account => ({ value: account.id, label: account.name }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose account for import" />
                        </SelectTrigger>
                        <SelectContent>
                          {accounts.map(account => (
                            <SelectItem key={account.id} value={account.id} onSelect={() => setSelectedAccount(account.id)}>
                              {account.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="import-format">File Format</Label>
                      <Select options={['csv', 'ofx', 'qfx'].map(format => ({ value: format, label: format }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select file format" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="csv" onSelect={() => setSelectedImportFormat('csv')}>CSV</SelectItem>
                          <SelectItem value="ofx" onSelect={() => setSelectedImportFormat('ofx')}>OFX</SelectItem>
                          <SelectItem value="qfx" onSelect={() => setSelectedImportFormat('qfx')}>QFX</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button className="w-full">
                      Start Import
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bank Reconciliation Reports</CardTitle>
              <CardDescription>Generate detailed reports on account activity and reconciliation</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button variant="secondary" className="h-24 flex flex-col items-center justify-center gap-2">
                  <BarChart3 className="h-6 w-6" />
                  <span>Account Summary Report</span>
                </Button>

                <Button variant="secondary" className="h-24 flex flex-col items-center justify-center gap-2">
                  <TrendingUp className="h-6 w-6" />
                  <span>Reconciliation History</span>
                </Button>

                <Button variant="secondary" className="h-24 flex flex-col items-center justify-center gap-2">
                  <Activity className="h-6 w-6" />
                  <span>Unreconciled Items</span>
                </Button>

                <Button variant="secondary" className="h-24 flex flex-col items-center justify-center gap-2">
                  <PieChart className="h-6 w-6" />
                  <span>Transaction Analysis</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Connect Account Modal */}
      <Modal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
        title="Connect Bank Account"
        size="lg"
      >
        <div className="space-y-6">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Choose from our supported integrations or manually connect your account.
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Plaid Integration */}
            <div className="border rounded-lg p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
              <div className="flex items-center gap-3 mb-3">
                <CreditCard className="h-6 w-6 text-blue-600" />
                <div>
                  <h4 className="font-medium">Plaid Integration</h4>
                  <p className="text-sm text-muted-foreground">Secure bank connection</p>
                </div>
              </div>
              <Badge variant="secondary">Recommended</Badge>
              <p className="text-sm text-muted-foreground">
                Connect 12,000+ financial institutions securely with Plaid.
              </p>
            </div>

            {/* Manual Entry */}
            <div className="border rounded-lg p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
              <div className="flex items-center gap-3 mb-3">
                <Building className="h-6 w-6 text-gray-600" />
                <div>
                  <h4 className="font-medium">Manual Entry</h4>
                  <p className="text-sm text-muted-foreground">Enter account details</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Manually input account information for reconciliation.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="account-name">Account Name</Label>
              <Input id="account-name" placeholder="e.g., Main Checking" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="account-type">Account Type</Label>
                <Select options={['checking', 'savings', 'credit_card'].map(type => ({ value: type, label: type }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="checking" onSelect={() => setSelectedAccountType('checking')}>Checking</SelectItem>
                    <SelectItem value="savings" onSelect={() => setSelectedAccountType('savings')}>Savings</SelectItem>
                    <SelectItem value="credit_card" onSelect={() => setSelectedAccountType('credit_card')}>Credit Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="bank-name">Bank Name</Label>
                <Input id="bank-name" placeholder="e.g., Bank of America" />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox id="enable-auto-sync" defaultChecked />
              <Label htmlFor="enable-auto-sync">Enable automatic synchronization</Label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowConnectModal(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleConnectAccount({ name: 'Sample Account' })}>
              Connect Account
            </Button>
          </div>
        </div>
      </Modal>

      {/* Import Transactions Modal */}
      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Import Bank Transactions"
        size="lg"
      >
        <div className="space-y-4">
          <Alert>
            <Upload className="h-4 w-4" />
            <AlertDescription>
              Upload a CSV, OFX, or QFX file from your bank. Make sure the file includes date, amount, and description columns.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div>
              <Label htmlFor="import-account">Target Account</Label>
              <Select options={accounts.map(account => ({ value: account.id, label: account.name }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map(account => (
                    <SelectItem key={account.id} value={account.id} onSelect={() => setSelectedAccount(account.id)}>
                      {account.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="import-file">File Upload</Label>
              <Input id="import-file" type="file" accept=".csv,.ofx,.qfx" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date-format">Date Format</Label>
                <Select options={['MM/dd/yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd'].map(format => ({ value: format, label: format }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MM/dd/yyyy" onSelect={() => setSelectedDateFormat('MM/dd/yyyy')}>MM/dd/yyyy</SelectItem>
                    <SelectItem value="dd/MM/yyyy" onSelect={() => setSelectedDateFormat('dd/MM/yyyy')}>dd/MM/yyyy</SelectItem>
                    <SelectItem value="yyyy-MM-dd" onSelect={() => setSelectedDateFormat('yyyy-MM-dd')}>yyyy-MM-dd</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="delimiter">CSV Delimiter</Label>
                <Select options={['comma', 'semicolon', 'tab'].map(delimiter => ({ value: delimiter, label: delimiter }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select delimiter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="," onSelect={() => setSelectedDelimiter(',')}>Comma (,)</SelectItem>
                    <SelectItem value=";" onSelect={() => setSelectedDelimiter(';')}>Semicolon (;)</SelectItem>
                    <SelectItem value="\t" onSelect={() => setSelectedDelimiter('\t')}>Tab</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowImportModal(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleImportTransactions({})}>
              Start Import
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reconciliation Modal */}
      <Modal
        isOpen={showReconcileModal}
        onClose={() => setShowReconcileModal(false)}
        title="Bank Reconciliation"
        size="xl"
      >
        <div className="space-y-6">
          {currentReconciliation && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{formatCurrency(currentReconciliation.openingBalance)}</div>
                    <p className="text-xs text-muted-foreground">Opening Balance</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{formatCurrency(currentReconciliation.closingBalance)}</div>
                    <p className="text-xs text-muted-foreground">Bank Balance</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{formatCurrency(currentReconciliation.closingBalance - currentReconciliation.reconciledBalance)}</div>
                    <p className="text-xs text-muted-foreground">Difference</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Unreconciled Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentReconciliation.transactions
                        .filter(t => t.status !== 'reconciled')
                        .map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell>{new Date(transaction.date).toLocaleDateString()}</TableCell>
                          <TableCell>{transaction.description}</TableCell>
                          <TableCell>{formatCurrency(transaction.amount)}</TableCell>
                          <TableCell>{transaction.type}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm">
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setShowReconcileModal(false)}>
                  Save Progress
                </Button>
                <Button onClick={() => handleCompleteReconciliation(currentReconciliation.id)}>
                  Complete Reconciliation
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>

      {loading && <LoadingOverlay isVisible={loading}><div>Loading...</div></LoadingOverlay>}
    </div>
  );
};
