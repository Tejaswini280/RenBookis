import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { LoadingSpinner, LoadingOverlay } from '../components/ui/LoadingStates';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import {
  Banknote,
  Plus,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Calendar,
  DollarSign,
  Building,
  Link as LinkIcon
} from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import { api } from '../lib/api';

interface BankAccount {
  id: string;
  name: string;
  accountType: string;
  institutionName: string;
  accountNumber?: string;
  balance?: number;
  currency: string;
  lastSyncAt?: string;
  isActive: boolean;
  _count: {
    transactions: number;
  };
  transactions?: Array<{
    id: string;
    date: string;
    description: string;
    amount: number;
    status: string;
  }>;
}

interface BankTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  merchant?: string;
  category?: string;
  status: string;
  confidence?: number;
  bankAccount?: {
    name: string;
    institutionName: string;
    accountType: string;
  };
  matchedExpense?: {
    id: string;
    description: string;
    amount: number;
    status: string;
  };
}

interface ReconciliationSummary {
  totalTransactions: number;
  matchedTransactions: number;
  unmatchedTransactions: number;
  partiallyMatchedTransactions: number;
  totalAmount: number;
  matchedAmount: number;
  lastSyncDate?: string;
}

const BankIntegration: React.FC = () => {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [summary, setSummary] = useState<ReconciliationSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('accounts');
  const { toast } = useToast();

  // New account form state
  const [newAccount, setNewAccount] = useState({
    name: '',
    accountType: '',
    institutionName: '',
    accountNumber: ''
  });

  // Import form state
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importAccountId, setImportAccountId] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [accountsRes, summaryRes] = await Promise.all([
        api.get('/bank/accounts'),
        api.get('/bank/reconciliation-summary')
      ]);

      setAccounts(accountsRes);
      setSummary(summaryRes);

      // Load transactions if there are accounts
      if (accountsRes.length > 0) {
        const transactionsRes = await api.get('/bank/transactions');
        setTransactions(transactionsRes.transactions);
      }
    } catch (error: any) {
      toast(`Failed to load bank data: ${error.message || 'Unable to load bank integration data'}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectAccount = async () => {
    try {
      const response = await api.post('/bank/accounts', newAccount);
      setAccounts(prev => [...prev, response]);
      setShowConnectModal(false);
      setNewAccount({ name: '', accountType: '', institutionName: '', accountNumber: '' });
      toast('Bank account connected successfully', 'success');
    } catch (error: any) {
      toast(`Failed to connect bank account: ${error.message || ''}`, 'error');
    }
  };

  const handleImportTransactions = async () => {
    if (!importFile) return;

    const formData = new FormData();
    formData.append('file', importFile);
    if (importAccountId) {
      formData.append('bankAccountId', importAccountId);
    }

    try {
      const res = await fetch(`${location.origin.replace(/\/$/, '')}${(window as any).REACT_APP_API_BASE_URL || ''}/api/bank/import-enhanced`, {
        method: 'POST',
        body: formData,
        credentials: 'include' as any,
        headers: {
          'Authorization': '',
          'X-CSRF-Token': localStorage.getItem('renbooks_csrf') || ''
        } as any
      });
      const response = await res.json();
      if (!res.ok) {
        throw new Error(response?.error || 'Import failed');
      }

      toast(`Import successful: ${response.imported} transactions`, 'success');

      setShowImportModal(false);
      setImportFile(null);
      setImportAccountId('');
      loadData(); // Refresh data
    } catch (error: any) {
      toast(`Failed to import transactions: ${error.message || ''}`, 'error');
    }
  };

  const handleMatchTransaction = async (bankTransactionId: string, expenseId: string) => {
    try {
      await api.post('/bank/transactions/match', { bankTransactionId, expenseId });
      toast('Transaction matched to expense', 'success');
      loadData(); // Refresh data
    } catch (error: any) {
      toast(`Failed to match transaction: ${error.message || ''}`, 'error');
    }
  };

  const handleAutoMatch = async (dryRun: boolean = true) => {
    try {
      const response = await api.post('/bank/auto-match', { dryRun, minConfidence: 0.8 });
      const message = dryRun
        ? `Auto-match preview: ${response.matched} transactions can be matched`
        : `Auto-match completed: ${response.matched} transactions matched`;

      toast(message, 'success');

      if (!dryRun) {
        loadData(); // Refresh data
      }
    } catch (error: any) {
      toast(`Failed to perform auto-match: ${error.message || ''}`, 'error');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      Unreconciled: { variant: 'secondary' as const, label: 'Unreconciled' },
      Matched: { variant: 'success' as const, label: 'Matched' },
      PartiallyMatched: { variant: 'warning' as const, label: 'Partial Match' },
      Discrepancy: { variant: 'danger' as const, label: 'Discrepancy' },
      Cleared: { variant: 'success' as const, label: 'Cleared' },
      Voided: { variant: 'secondary' as const, label: 'Voided' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Unreconciled;

    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Bank Integration
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Connect your bank accounts and reconcile transactions automatically
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="secondary"
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <Button
            onClick={() => setShowConnectModal(true)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Connect Account
          </Button>
        </div>
      </div>

      {/* Reconciliation Summary */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
              <Banknote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalTransactions}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Matched</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {summary.matchedTransactions}
              </div>
              <p className="text-xs text-muted-foreground">
                {summary.totalAmount > 0 ? `${((summary.matchedAmount / summary.totalAmount) * 100).toFixed(1)}%` : '0%'} of total value
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Unreconciled</CardTitle>
              <AlertCircle className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {summary.unmatchedTransactions}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Last Sync</CardTitle>
              <RefreshCw className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm">
                {summary.lastSyncDate
                  ? new Date(summary.lastSyncDate).toLocaleDateString()
                  : 'Never'
                }
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs value="accounts" onValueChange={(value: string) => setActiveTab(value)} className="space-y-6">
        <TabsList>
          <TabsTrigger value="accounts">Bank Accounts</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="reconciliation">Reconciliation</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-6">
          {accounts.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Building className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No Bank Accounts Connected
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-center mb-6">
                  Connect your bank accounts to start reconciling transactions automatically
                </p>
                <Button onClick={() => setShowConnectModal(true)}>
                  Connect Your First Account
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {accounts.map((account) => (
                <Card key={account.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{account.name}</CardTitle>
                      <Badge variant="secondary">{account.accountType}</Badge>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {account.institutionName}
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          Transactions
                        </span>
                        <span className="font-medium">{account._count.transactions}</span>
                      </div>

                      {account.balance && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            Balance
                          </span>
                          <span className="font-medium">
                            ${account.balance.toLocaleString()}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          Last Sync
                        </span>
                        <span className="text-sm">
                          {account.lastSyncAt
                            ? new Date(account.lastSyncAt).toLocaleDateString()
                            : 'Never'
                          }
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="transactions" className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => handleAutoMatch(true)}
                className="flex items-center gap-2"
              >
                <TrendingUp className="h-4 w-4" />
                Preview Auto-Match
              </Button>
              <Button
                onClick={() => handleAutoMatch(false)}
                className="flex items-center gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                Run Auto-Match
              </Button>
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        {new Date(transaction.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{transaction.description}</div>
                          {transaction.merchant && (
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {transaction.merchant}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className={`font-medium ${
                          transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          ${Math.abs(transaction.amount).toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(transaction.status)}
                      </TableCell>
                      <TableCell>
                        {transaction.bankAccount?.name || 'N/A'}
                      </TableCell>
                      <TableCell>
                        {transaction.status === 'Unreconciled' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              // This would open a modal to find and match expenses
                              toast('Manual matching UI coming soon', 'info');
                            }}
                          >
                            Find Match
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reconciliation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Reconciliation Tools</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Auto-Matching</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Automatically match bank transactions to expenses based on amount, date, and merchant.
                  </p>
                  <div className="flex gap-3">
                    <Button
                      variant="secondary"
                      onClick={() => handleAutoMatch(true)}
                      className="flex items-center gap-2"
                    >
                      <TrendingUp className="h-4 w-4" />
                      Preview Matches
                    </Button>
                    <Button
                      onClick={() => handleAutoMatch(false)}
                      className="flex items-center gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Apply Matches
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium">Bulk Import</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Import transaction data from your bank statements via CSV.
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => setShowImportModal(true)}
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Import CSV
                  </Button>
                </div>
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
      >
        <div className="space-y-4">
          <Input
            label="Account Name"
            placeholder="e.g., Main Checking"
            value={newAccount.name}
            onChange={(e) => setNewAccount(prev => ({ ...prev, name: e.target.value }))}
          />

          <Select
            label="Account Type"
            options={[
              { value: 'checking', label: 'Checking' },
              { value: 'savings', label: 'Savings' },
              { value: 'credit_card', label: 'Credit Card' },
              { value: 'investment', label: 'Investment' }
            ]}
            value={newAccount.accountType}
            onValueChange={(value: string) => setNewAccount(prev => ({ ...prev, accountType: value }))}
          />

          <Input
            label="Institution Name"
            placeholder="e.g., Bank of America"
            value={newAccount.institutionName}
            onChange={(e) => setNewAccount(prev => ({ ...prev, institutionName: e.target.value }))}
          />

          <Input
            label="Account Number (Optional)"
            placeholder="Last 4 digits"
            value={newAccount.accountNumber}
            onChange={(e) => setNewAccount(prev => ({ ...prev, accountNumber: e.target.value }))}
          />

          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setShowConnectModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConnectAccount}
              className="flex-1"
              disabled={!newAccount.name || !newAccount.accountType || !newAccount.institutionName}
            >
              Connect Account
            </Button>
          </div>
        </div>
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Import Bank Transactions"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              CSV File
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-500 dark:text-gray-400
                file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0
                file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700
                dark:file:bg-blue-900 dark:file:text-blue-300
                hover:file:bg-blue-100 dark:hover:file:bg-blue-800"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              CSV should include columns: date, description, amount, currency (optional)
            </p>
          </div>

          <Select
            label="Link to Account (Optional)"
            options={[
              { value: '', label: 'No specific account' },
              ...accounts.map(account => ({
                value: account.id,
                label: account.name
              }))
            ]}
            value={importAccountId}
            onValueChange={(value: string) => setImportAccountId(value)}
          />

          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setShowImportModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleImportTransactions}
              className="flex-1"
              disabled={!importFile}
            >
              Import Transactions
            </Button>
          </div>
        </div>
      </Modal>

      {loading && <LoadingOverlay isVisible={loading}><div>Loading...</div></LoadingOverlay>}
    </div>
  );
};

export default BankIntegration;
