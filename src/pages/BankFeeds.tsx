import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Textarea } from '../components/ui/Textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Checkbox } from '../components/ui/Checkbox';
import { Modal } from '../components/ui/Modal';
import { Alert, AlertDescription } from '../components/ui/Alert';
import { LoadingSpinner, LoadingOverlay } from '../components/ui/LoadingStates';
import {
  Upload,
  Download,
  RefreshCw,
  Settings,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  Clock,
  Zap,
  Database,
  FileText,
  Shield,
  Activity,
  TrendingUp,
  TrendingDown,
  Filter,
  Search,
  Plus,
  Edit,
  Trash2,
  Play,
  Pause,
  Eye,
  EyeOff,
  Link,
  Unlink,
  Wifi,
  WifiOff,
  Target,
  Calculator,
  PieChart,
  AlertCircle,
  CheckCircle2,
  CreditCardIcon
} from 'lucide-react';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';

interface BankFeed {
  id: string;
  name: string;
  accountId: string;
  accountName: string;
  provider: 'plaid' | 'stripe' | 'manual' | 'api' | 'csv' | 'ofx' | 'qfx';
  status: 'active' | 'inactive' | 'error' | 'syncing';
  lastSync?: string;
  nextSync?: string;
  syncFrequency: 'real-time' | 'hourly' | 'daily' | 'weekly' | 'manual';
  errorCount: number;
  transactionCount: number;
  processedTransactions: number;
  balance?: number;
  availableBalance?: number;
  configuration: {
    apiKey?: string;
    apiSecret?: string;
    accessToken?: string;
    webhookUrl?: string;
    filePath?: string;
    delimiter?: string;
    dateFormat?: string;
  };
  rules: BankFeedRule[];
  health: {
    status: 'healthy' | 'warning' | 'critical';
    lastSuccess: string;
    consecutiveFailures: number;
    averageSyncTime: number;
  };
}

interface BankFeedRule {
  id: string;
  feedId: string;
  name: string;
  priority: number;
  conditions: {
    field: 'description' | 'amount' | 'merchant' | 'category';
    operator: 'contains' | 'equals' | 'starts_with' | 'ends_with' | 'regex' | 'greater_than' | 'less_than';
    value: string;
  }[];
  actions: {
    type: 'categorize' | 'tag' | 'flag' | 'auto_match' | 'skip';
    value: string;
    confidence?: number;
  }[];
  isActive: boolean;
  matchCount: number;
  createdAt: string;
  lastMatched?: string;
}

interface BankTransaction {
  id: string;
  feedId: string;
  accountId: string;
  externalId: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  type: 'debit' | 'credit';
  balance?: number;
  merchant?: string;
  category?: string;
  tags: string[];
  status: 'imported' | 'processed' | 'matched' | 'flagged' | 'error';
  processingNotes?: string;
  matchedExpenseId?: string;
  autoMatched: boolean;
  confidence: number;
  createdAt: string;
  processedAt?: string;
}

interface BankFeedAnalytics {
  totalFeeds: number;
  activeFeeds: number;
  totalTransactions: number;
  processedTransactions: number;
  errorRate: number;
  averageProcessingTime: number;
  syncSuccessRate: number;
  categoryAccuracy: number;
  topCategories: Array<{
    category: string;
    count: number;
    amount: number;
  }>;
  feedPerformance: Array<{
    feedId: string;
    name: string;
    syncTime: number;
    successRate: number;
    transactionCount: number;
  }>;
}

export const BankFeeds: React.FC = () => {
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'feeds',
    validTabs: ['feeds', 'transactions', 'rules', 'analytics', 'settings'],
    tabParam: 'tab'
  });

  // State management
  const [feeds, setFeeds] = useState<BankFeed[]>([]);
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [rules, setRules] = useState<BankFeedRule[]>([]);
  const [analytics, setAnalytics] = useState<BankFeedAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  // Modal states
  const [showCreateFeed, setShowCreateFeed] = useState(false);
  const [showCreateRule, setShowCreateRule] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedFeed, setSelectedFeed] = useState<BankFeed | null>(null);
  const [selectedRule, setSelectedRule] = useState<BankFeedRule | null>(null);

  // Filters and search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<string>('all');
  const [selectedFeedId, setSelectedFeedId] = useState<string>('');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [total, setTotal] = useState(0);

  // Form states
  const [feedForm, setFeedForm] = useState<Partial<BankFeed>>({
    name: '',
    provider: 'manual',
    syncFrequency: 'daily',
    configuration: {}
  });

  const [ruleForm, setRuleForm] = useState<Partial<BankFeedRule>>({
    name: '',
    priority: 1,
    conditions: [{
      field: 'description',
      operator: 'contains',
      value: ''
    }],
    actions: [{
      type: 'categorize',
      value: ''
    }],
    isActive: true
  });

  useEffect(() => {
    loadBankFeeds();
  }, []);

  const loadBankFeeds = async () => {
    setLoading(true);
    try {
      const [
        feedsRes,
        transactionsRes,
        rulesRes,
        analyticsRes
      ] = await Promise.all([
        api.get('/bank-feeds/feeds'),
        api.get(`/bank-feeds/transactions?page=${page}&limit=${pageSize}`),
        api.get('/bank-feeds/rules'),
        api.get('/bank-feeds/analytics')
      ]);

      setFeeds(feedsRes.data.feeds || []);
      setTransactions(transactionsRes.data.transactions || []);
      setTotal(transactionsRes.data.total || 0);
      setRules(rulesRes.data.rules || []);
      setAnalytics(analyticsRes.data.analytics);
    } catch (error: any) {
      toast(error.message || 'Failed to load bank feeds', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFeed = async () => {
    try {
      await api.post('/bank-feeds/feeds', feedForm);
      await loadBankFeeds();
      setShowCreateFeed(false);
      resetFeedForm();
      toast('Bank feed created successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to create bank feed', 'error');
    }
  };

  const handleUpdateFeed = async () => {
    if (!selectedFeed) return;
    try {
      await api.patch(`/bank-feeds/feeds/${selectedFeed.id}`, feedForm);
      await loadBankFeeds();
      setShowCreateFeed(false);
      setSelectedFeed(null);
      resetFeedForm();
      toast('Feed updated successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to update feed', 'error');
    }
  };

  const handleCreateRule = async () => {
    try {
      await api.post('/bank-feeds/rules', ruleForm);
      await loadBankFeeds();
      setShowCreateRule(false);
      resetRuleForm();
      toast('Rule created successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to create rule', 'error');
    }
  };

  const handleSyncFeed = async (feedId: string) => {
    try {
      await api.post(`/bank-feeds/feeds/${feedId}/sync`);
      await loadBankFeeds();
      toast('Feed synchronized successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to sync feed', 'error');
    }
  };

  const handleToggleFeedStatus = async (feedId: string, newStatus: 'active' | 'inactive') => {
    try {
      await api.patch(`/bank-feeds/feeds/${feedId}/status`, { status: newStatus });
      await loadBankFeeds();
      toast(`Feed ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`, 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to update feed status', 'error');
    }
  };

  const handleImportFile = async (file: File, feedId?: string) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (feedId) formData.append('feedId', feedId);

      await api.upload('/bank-feeds/import', file);
      await loadBankFeeds();
      setShowImportModal(false);
      toast('File imported successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to import file', 'error');
    }
  };

  const resetFeedForm = () => {
    setFeedForm({
      name: '',
      provider: 'manual',
      syncFrequency: 'daily',
      configuration: {}
    });
  };

  const resetRuleForm = () => {
    setRuleForm({
      name: '',
      priority: 1,
      conditions: [{
        field: 'description',
        operator: 'contains',
        value: ''
      }],
      actions: [{
        type: 'categorize',
        value: ''
      }],
      isActive: true
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { variant: 'success' as const, label: 'Active', icon: CheckCircle },
      inactive: { variant: 'secondary' as const, label: 'Inactive', icon: Pause },
      error: { variant: 'danger' as const, label: 'Error', icon: AlertTriangle },
      syncing: { variant: 'warning' as const, label: 'Syncing', icon: RefreshCw },
      imported: { variant: 'secondary' as const, label: 'Imported', icon: Upload },
      processed: { variant: 'success' as const, label: 'Processed', icon: CheckCircle },
      matched: { variant: 'success' as const, label: 'Matched', icon: Link },
      flagged: { variant: 'warning' as const, label: 'Flagged', icon: AlertCircle },
      healthy: { variant: 'success' as const, label: 'Healthy', icon: CheckCircle2 },
      warning: { variant: 'warning' as const, label: 'Warning', icon: AlertTriangle },
      critical: { variant: 'danger' as const, label: 'Critical', icon: AlertTriangle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || { variant: 'secondary' as const, label: status };
    const Icon = config.icon || CheckCircle;

    return (
      <Badge variant={config.variant} >
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const formatCurrency = (amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency
    }).format(amount);
  };

  const getProviderIcon = (provider: string) => {
    const icons = {
      plaid: Database,
      stripe: CreditCardIcon,
      manual: FileText,
      api: Zap,
      csv: FileText,
      ofx: FileText,
      qfx: FileText
    };
    const Icon = icons[provider as keyof typeof icons] || FileText;
    return <Icon className="h-4 w-4" />;
  };

  const filteredFeeds = feeds.filter(feed => {
    if (searchQuery && !feed.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (statusFilter !== 'all' && feed.status !== statusFilter) return false;
    if (providerFilter !== 'all' && feed.provider !== providerFilter) return false;
    return true;
  });

  const filteredTransactions = transactions.filter(transaction => {
    if (selectedFeedId && transaction.feedId !== selectedFeedId) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Bank Feeds</h1>
          <p className="text-gray-600 dark:text-gray-300">Automated bank transaction import, processing, and reconciliation</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowImportModal(true)}
            leftIcon={<Upload className="h-4 w-4" />}
          >
            Import Data
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowCreateRule(true)}
            leftIcon={<Settings className="h-4 w-4" />}
          >
            Create Rule
          </Button>
          <Button
            onClick={() => setShowCreateFeed(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New Feed
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Feeds</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{feeds.filter(f => f.status === 'active').length}</div>
            <p className="text-xs text-muted-foreground">
              of {feeds.length} total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transactions Today</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalTransactions || 0}</div>
            <p className="text-xs text-muted-foreground">
              processed automatically
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Auto-Match Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics ? Math.round((analytics.processedTransactions / analytics.totalTransactions) * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              transactions matched
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sync Success Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics ? Math.round(analytics.syncSuccessRate * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              feeds syncing successfully
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Processing Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics ? Math.round(analytics.averageProcessingTime) : 0}s
            </div>
            <p className="text-xs text-muted-foreground">
              per transaction
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {analytics ? Math.round(analytics.errorRate * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              transactions with errors
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="feeds">Feeds ({feeds.length})</TabsTrigger>
          <TabsTrigger value="transactions">Transactions ({total})</TabsTrigger>
          <TabsTrigger value="rules">Rules ({rules.length})</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Feeds Tab */}
        <TabsContent value="feeds" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="search">Search Feeds</Label>
                  <div className="relative">
                    <Input
                      id="search"
                      placeholder="Search by name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                    <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="status-filter">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter} options={[
                    { label: 'All Statuses', value: 'all' },
                    { label: 'Active', value: 'active' },
                    { label: 'Inactive', value: 'inactive' },
                    { label: 'Error', value: 'error' },
                    { label: 'Syncing', value: 'syncing' }
                  ]}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                      <SelectItem value="syncing">Syncing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="provider-filter">Provider</Label>
                  <Select value={providerFilter} onValueChange={setProviderFilter} options={[
                    { label: 'All Providers', value: 'all' },
                    { label: 'Plaid', value: 'plaid' },
                    { label: 'Stripe', value: 'stripe' },
                    { label: 'Manual', value: 'manual' },
                    { label: 'API', value: 'api' },
                    { label: 'CSV', value: 'csv' },
                    { label: 'OFX', value: 'ofx' },
                    { label: 'QFX', value: 'qfx' }
                  ]}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Providers</SelectItem>
                      <SelectItem value="plaid">Plaid</SelectItem>
                      <SelectItem value="stripe">Stripe</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="api">API</SelectItem>
                      <SelectItem value="csv">CSV</SelectItem>
                      <SelectItem value="ofx">OFX</SelectItem>
                      <SelectItem value="qfx">QFX</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                      setProviderFilter('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Feeds Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFeeds.map((feed) => (
              <Card key={feed.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getProviderIcon(feed.provider)}
                      <div>
                        <CardTitle className="text-lg">{feed.name}</CardTitle>
                        <CardDescription>{feed.accountName}</CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(feed.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Transactions</span>
                        <div className="font-semibold">{feed.transactionCount.toLocaleString()}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Processed</span>
                        <div className="font-semibold">{feed.processedTransactions.toLocaleString()}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Last Sync</span>
                      <span>{feed.lastSync ? new Date(feed.lastSync).toLocaleDateString() : 'Never'}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Next Sync</span>
                      <span>{feed.nextSync ? new Date(feed.nextSync).toLocaleDateString() : 'Manual'}</span>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleSyncFeed(feed.id)}
                        disabled={feed.status === 'syncing'}
                        className="flex-1"
                      >
                        <RefreshCw className={`h-3 w-3 mr-1 ${feed.status === 'syncing' ? 'animate-spin' : ''}`} />
                        Sync
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleToggleFeedStatus(
                          feed.id,
                          feed.status === 'active' ? 'inactive' : 'active'
                        )}
                        className="flex-1"
                      >
                        {feed.status === 'active' ? 'Pause' : 'Activate'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="feed-filter">Feed</Label>
                  <Select value={selectedFeedId} onValueChange={setSelectedFeedId} options={[
                    { label: 'All Feeds', value: '' },
                    ...feeds.map(feed => ({ label: feed.name, value: feed.id }))
                  ]}>
                    <SelectTrigger>
                      <SelectValue placeholder="All feeds" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Feeds</SelectItem>
                      {feeds.map(feed => (
                        <SelectItem key={feed.id} value={feed.id}>
                          {feed.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="status-filter">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter} options={[
                    { label: 'All Statuses', value: 'all' },
                    { label: 'Imported', value: 'imported' },
                    { label: 'Processed', value: 'processed' },
                    { label: 'Matched', value: 'matched' },
                    { label: 'Flagged', value: 'flagged' }
                  ]}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="imported">Imported</SelectItem>
                      <SelectItem value="processed">Processed</SelectItem>
                      <SelectItem value="matched">Matched</SelectItem>
                      <SelectItem value="flagged">Flagged</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button variant="secondary" onClick={loadBankFeeds}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transactions Table */}
          <Card>
            <CardHeader>
              <CardTitle>Bank Transactions</CardTitle>
              <CardDescription>Imported and processed bank transactions</CardDescription>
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
                    <TableHead>Feed</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.map((transaction) => {
                    const feed = feeds.find(f => f.id === transaction.feedId);
                    return (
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
                            {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(Math.abs(transaction.amount), transaction.currency)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{transaction.type}</Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(transaction.status)}</TableCell>
                        <TableCell>{feed?.name || 'Unknown'}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            {transaction.status !== 'matched' && (
                              <Button variant="ghost" size="sm">
                                <Link className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex items-center justify-between px-6 py-4">
                <div className="text-sm text-muted-foreground">
                  Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} transactions
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage(p => p + 1)}
                    disabled={page * pageSize >= total}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rules Tab */}
        <TabsContent value="rules" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Processing Rules</span>
                <Button variant="secondary" onClick={() => setShowCreateRule(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Rule
                </Button>
              </CardTitle>
              <CardDescription>Automated rules for transaction processing and categorization</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rule Name</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Conditions</TableHead>
                    <TableHead>Actions</TableHead>
                    <TableHead>Matches</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell className="font-medium">{rule.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{rule.priority}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {rule.conditions.length} condition{rule.conditions.length !== 1 ? 's' : ''}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {rule.actions.length} action{rule.actions.length !== 1 ? 's' : ''}
                        </div>
                      </TableCell>
                      <TableCell>{rule.matchCount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={rule.isActive ? 'success' : 'secondary'}>
                          {rule.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="secondary" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="secondary" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Transaction Categories
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics?.topCategories.slice(0, 8).map((item) => (
                    <div key={item.category} className="flex items-center justify-between">
                      <span className="text-sm">{item.category}</span>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(item.amount)}</div>
                        <div className="text-xs text-muted-foreground">{item.count} transactions</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Feed Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Feed Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics?.feedPerformance.slice(0, 5).map((feed) => (
                    <div key={feed.feedId} className="flex items-center justify-between">
                      <span className="text-sm">{feed.name}</span>
                      <div className="text-right">
                        <div className="font-medium">{Math.round(feed.successRate * 100)}% success</div>
                        <div className="text-xs text-muted-foreground">{feed.transactionCount} transactions</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Processing Metrics */}
          <Card>
            <CardHeader>
              <CardTitle>Processing Metrics</CardTitle>
              <CardDescription>Bank feed processing performance and reliability</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {analytics ? Math.round(analytics.categoryAccuracy * 100) : 0}%
                  </div>
                  <div className="text-sm text-muted-foreground">Categorization Accuracy</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {analytics ? Math.round(analytics.averageProcessingTime) : 0}s
                  </div>
                  <div className="text-sm text-muted-foreground">Avg Processing Time</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {analytics ? Math.round(analytics.syncSuccessRate * 100) : 0}%
                  </div>
                  <div className="text-sm text-muted-foreground">Sync Success Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {analytics ? Math.round(analytics.errorRate * 100) : 0}%
                  </div>
                  <div className="text-sm text-muted-foreground">Error Rate</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bank Feeds Settings</CardTitle>
              <CardDescription>Configure global bank feed processing settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="default-sync-frequency">Default Sync Frequency</Label>
                  <Select defaultValue="daily" options={[
                    { label: 'Real-time', value: 'real-time' },
                    { label: 'Hourly', value: 'hourly' },
                    { label: 'Daily', value: 'daily' },
                    { label: 'Weekly', value: 'weekly' },
                    { label: 'Manual', value: 'manual' }
                  ]}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="real-time">Real-time</SelectItem>
                      <SelectItem value="hourly">Hourly</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="max-retries">Max Retry Attempts</Label>
                  <Input id="max-retries" type="number" defaultValue="3" />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox defaultChecked />
                <Label>Enable automatic categorization</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox defaultChecked />
                <Label>Enable duplicate detection</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox />
                <Label>Enable anomaly detection</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox defaultChecked />
                <Label>Send processing notifications</Label>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Feed Modal */}
      <Modal
        isOpen={showCreateFeed}
        onClose={() => setShowCreateFeed(false)}
        title="Create Bank Feed"
        size="lg"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="feed-name">Feed Name *</Label>
              <Input
                id="feed-name"
                value={feedForm.name}
                onChange={(e) => setFeedForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Main Checking Account"
              />
            </div>
            <div>
              <Label htmlFor="provider">Provider *</Label>
              <Select
                value={feedForm.provider}
                onValueChange={(value) => setFeedForm(prev => ({ ...prev, provider: value as string}))}
                options={[
                  { label: 'Plaid (Bank Integration)', value: 'plaid' },
                  { label: 'Stripe (Payment Processing)', value: 'stripe' },
                  { label: 'API Integration', value: 'api' },
                  { label: 'CSV Upload', value: 'csv' },
                  { label: 'OFX File', value: 'ofx' },
                  { label: 'QFX File', value: 'qfx' },
                  { label: 'Manual Entry', value: 'manual' }
                ]}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="plaid">Plaid (Bank Integration)</SelectItem>
                  <SelectItem value="stripe">Stripe (Payment Processing)</SelectItem>
                  <SelectItem value="api">API Integration</SelectItem>
                  <SelectItem value="csv">CSV Upload</SelectItem>
                  <SelectItem value="ofx">OFX File</SelectItem>
                  <SelectItem value="qfx">QFX File</SelectItem>
                  <SelectItem value="manual">Manual Entry</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="sync-frequency">Sync Frequency</Label>
            <Select
              value={feedForm.syncFrequency}
              onValueChange={(value) => setFeedForm(prev => ({ ...prev, syncFrequency: value}))}
              options={[
                { label: 'Real-time', value: 'real-time' },
                { label: 'Hourly', value: 'hourly' },
                { label: 'Daily', value: 'daily' },
                { label: 'Weekly', value: 'weekly' },
                { label: 'Manual', value: 'manual' }
              ]}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="real-time">Real-time</SelectItem>
                <SelectItem value="hourly">Hourly</SelectItem>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowCreateFeed(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateFeed}>
              Create Feed
            </Button>
          </div>
        </div>
      </Modal>

      {/* Create Rule Modal */}
      <Modal
        isOpen={showCreateRule}
        onClose={() => setShowCreateRule(false)}
        title="Create Processing Rule"
        size="lg"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rule-name">Rule Name *</Label>
              <Input
                id="rule-name"
                value={ruleForm.name}
                onChange={(e) => setRuleForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Amazon Transactions"
              />
            </div>
            <div>
              <Label htmlFor="priority">Priority</Label>
              <Input
                id="priority"
                type="number"
                min="1"
                max="100"
                value={ruleForm.priority}
                onChange={(e) => setRuleForm(prev => ({ ...prev, priority: Number(e.target.value) }))}
              />
            </div>
          </div>

          <div>
            <Label>Conditions</Label>
            <div className="space-y-2 mt-2">
              {ruleForm.conditions?.map((condition, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <Select
                    value={condition.field}
                    onValueChange={(value) => {
                      const newConditions = [...(ruleForm.conditions || [])];
                      newConditions[index].field = value as string;
                      setRuleForm(prev => ({ ...prev, conditions: newConditions }));
                    }}
                    options={[
                      { label: 'Description', value: 'description' },
                      { label: 'Amount', value: 'amount' },
                      { label: 'Merchant', value: 'merchant' },
                      { label: 'Category', value: 'category' }
                    ]}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="description">Description</SelectItem>
                      <SelectItem value="amount">Amount</SelectItem>
                      <SelectItem value="merchant">Merchant</SelectItem>
                      <SelectItem value="category">Category</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={condition.operator}
                    onValueChange={(value) => {
                      const newConditions = [...(ruleForm.conditions || [])];
                      newConditions[index].operator = value;
                      setRuleForm(prev => ({ ...prev, conditions: newConditions }));
                    }}
                    options={[
                      { label: 'Contains', value: 'contains' },
                      { label: 'Equals', value: 'equals' },
                      { label: 'Starts With', value: 'starts_with' },
                      { label: 'Ends With', value: 'ends_with' },
                      { label: 'Greater Than', value: 'greater_than' },
                      { label: 'Less Than', value: 'less_than' }
                    ]}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contains">Contains</SelectItem>
                      <SelectItem value="equals">Equals</SelectItem>
                      <SelectItem value="starts_with">Starts With</SelectItem>
                      <SelectItem value="ends_with">Ends With</SelectItem>
                      <SelectItem value="greater_than">Greater Than</SelectItem>
                      <SelectItem value="less_than">Less Than</SelectItem>
                    </SelectContent>
                  </Select>

                  <Input
                    value={condition.value}
                    onChange={(e) => {
                      const newConditions = [...(ruleForm.conditions || [])];
                      newConditions[index].value = e.target.value;
                      setRuleForm(prev => ({ ...prev, conditions: newConditions }));
                    }}
                    placeholder="Value"
                    className="flex-1"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label>Actions</Label>
            <div className="space-y-2 mt-2">
              {ruleForm.actions?.map((action, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <Select
                    value={action.type}
                    onValueChange={(value) => {
                      const newActions = [...(ruleForm.actions || [])];
                      newActions[index].type = value as string;
                      setRuleForm(prev => ({ ...prev, actions: newActions }));
                    }}
                    options={[
                      { label: 'Categorize', value: 'categorize' },
                      { label: 'Add Tag', value: 'tag' },
                      { label: 'Flag for Review', value: 'flag' },
                      { label: 'Auto Match', value: 'auto_match' },
                      { label: 'Skip Processing', value: 'skip' }
                    ]}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="categorize">Categorize</SelectItem>
                      <SelectItem value="tag">Add Tag</SelectItem>
                      <SelectItem value="flag">Flag for Review</SelectItem>
                      <SelectItem value="auto_match">Auto Match</SelectItem>
                      <SelectItem value="skip">Skip Processing</SelectItem>
                    </SelectContent>
                  </Select>

                  <Input
                    value={action.value}
                    onChange={(e) => {
                      const newActions = [...(ruleForm.actions || [])];
                      newActions[index].value = e.target.value;
                      setRuleForm(prev => ({ ...prev, actions: newActions }));
                    }}
                    placeholder="Value/Category/Tag"
                    className="flex-1"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="rule-active"
              checked={ruleForm.isActive}
              onCheckedChange={(checked) =>
                setRuleForm(prev => ({ ...prev, isActive: checked as boolean }))
              }
            />
            <Label htmlFor="rule-active">Enable rule immediately</Label>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowCreateRule(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateRule}>
              Create Rule
            </Button>
          </div>
        </div>
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Import Bank Data"
      >
        <div className="space-y-6">
          <Alert>
            <Upload className="h-4 w-4" />
            <AlertDescription>
              Upload CSV, OFX, or QFX files from your bank. The system will automatically process and categorize transactions.
            </AlertDescription>
          </Alert>

          <div>
            <Label htmlFor="import-feed">Target Feed (Optional)</Label>
            <Select options={feeds.map(feed => ({ label: feed.name, value: feed.id }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select feed or leave blank for auto-detection" />
              </SelectTrigger>
              <SelectContent>
                {feeds.map(feed => (
                  <SelectItem key={feed.id} value={feed.id}>
                    {feed.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
            <Upload className="h-8 w-8 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium mb-2">Upload Bank Statement</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Drag and drop or click to select CSV, OFX, or QFX files
            </p>
            <Input
              id="file-upload"
              type="file"
              accept=".csv,.ofx,.qfx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportFile(file);
              }}
            />
            <Button
              variant="secondary"
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              Select File
            </Button>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowImportModal(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {loading && <LoadingOverlay isVisible={loading} message={loadingText} />}
    </div>
  );
};


