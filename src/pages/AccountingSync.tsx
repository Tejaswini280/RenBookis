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
import {
  Building,
  Plus,
  RefreshCw,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  Clock,
  Database,
  Activity,
  Search,
  Edit,
  Play,
  Pause,
  Eye,
  Link,
  WifiOff,
  Target,
  Calculator,
  PieChart,
  LineChart,
  AlertCircle,
  CheckCircle2,
  ArrowRightLeft,
  Upload,
  Download,
  Globe,
  DollarSign,
  Users,
  Receipt,
  CreditCard,
  Briefcase,
  Calendar,
  MapPin
} from 'lucide-react';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';

interface AccountingConnection {
  id: string;
  provider: 'quickbooks' | 'xero' | 'sage' | 'netsuite' | 'freshbooks' | 'wave' | 'pilot' | 'brex' | 'bench' | 'pilot';
  name: string;
  status: 'connected' | 'disconnected' | 'error' | 'syncing';
  lastSync?: string;
  nextSync?: string;
  syncFrequency: 'real-time' | 'hourly' | 'daily' | 'weekly' | 'manual';
  configuration: {
    clientId?: string;
    clientSecret?: string;
    accessToken?: string;
    refreshToken?: string;
    realmId?: string;
    tenantId?: string;
    baseUrl?: string;
    webhookUrl?: string;
  };
  mappings: {
    chartOfAccounts: Record<string, string>;
    customers: Record<string, string>;
    vendors: Record<string, string>;
    items: Record<string, string>;
    taxCodes: Record<string, string>;
  };
  settings: {
    autoSync: boolean;
    syncInvoices: boolean;
    syncBills: boolean;
    syncPayments: boolean;
    syncCustomers: boolean;
    syncVendors: boolean;
    syncItems: boolean;
    syncJournalEntries: boolean;
    conflictResolution: 'ours' | 'theirs' | 'manual';
    multiCurrency: boolean;
  };
  health: {
    status: 'healthy' | 'warning' | 'critical';
    lastSuccess: string;
    consecutiveFailures: number;
    averageSyncTime: number;
    errorRate: number;
  };
  statistics: {
    totalSyncs: number;
    successfulSyncs: number;
    failedSyncs: number;
    entitiesSynced: number;
    transactionsSynced: number;
    lastSyncDuration: number;
  };
}

interface SyncOperation {
  id: string;
  connectionId: string;
  type: 'push' | 'pull';
  entityType: 'invoices' | 'bills' | 'payments' | 'customers' | 'vendors' | 'items' | 'journal_entries' | 'chart_of_accounts';
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  recordsProcessed: number;
  recordsSynced: number;
  recordsFailed: number;
  errors: string[];
  startedAt: string;
  completedAt?: string;
  duration?: number;
  initiatedBy: string;
}

interface EntityMapping {
  id: string;
  connectionId: string;
  entityType: 'customer' | 'vendor' | 'item' | 'account' | 'tax_code';
  localId: string;
  externalId: string;
  externalName: string;
  lastSynced?: string;
  syncStatus: 'mapped' | 'pending' | 'error';
  conflictCount: number;
  lastConflict?: string;
}

interface SyncAnalytics {
  totalConnections: number;
  activeConnections: number;
  totalSyncsToday: number;
  successRate: number;
  averageSyncTime: number;
  entitiesSynced: number;
  transactionsSynced: number;
  errorRate: number;
  providerBreakdown: Array<{
    provider: string;
    connections: number;
    syncs: number;
    successRate: number;
  }>;
  entityTypeBreakdown: Array<{
    entityType: string;
    synced: number;
    failed: number;
    pending: number;
  }>;
}

export const AccountingSync: React.FC = () => {
  const { currentTab: activeTab, setTab: setTab } = useTabUrlSync({
    defaultTab: 'connections',
    validTabs: ['connections', 'sync', 'mappings', 'analytics', 'settings'],
    tabParam: 'tab'
  });

  // State management
  const [connections, setConnections] = useState<AccountingConnection[]>([]);
  const [syncOperations, setSyncOperations] = useState<SyncOperation[]>([]);
  const [entityMappings, setEntityMappings] = useState<EntityMapping[]>([]);
  const [analytics, setAnalytics] = useState<SyncAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  // Modal states
  const [showCreateConnection, setShowCreateConnection] = useState(false);
  const [showConfigureConnection, setShowConfigureConnection] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showMappingModal, setShowMappingModal] = useState(false);
  const [selectedConnection, setSelectedConnection] = useState<AccountingConnection | null>(null);

  // Filters and search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<string>('all');

  // Form states
  const [connectionForm, setConnectionForm] = useState<Partial<AccountingConnection>>({
    provider: 'quickbooks',
    syncFrequency: 'daily',
    settings: {
      autoSync: true,
      syncInvoices: true,
      syncBills: true,
      syncPayments: true,
      syncCustomers: true,
      syncVendors: true,
      syncItems: true,
      syncJournalEntries: false,
      conflictResolution: 'manual',
      multiCurrency: false
    }
  });

  const [syncForm, setSyncForm] = useState({
    connectionId: '',
    direction: 'push' as 'push' | 'pull',
    entityTypes: ['invoices', 'payments'] as string[],
    forceSync: false
  });

  const providers = [
    { value: 'quickbooks', label: 'QuickBooks Online', icon: Building, description: 'Intuit QuickBooks Online' },
    { value: 'xero', label: 'Xero', icon: Globe, description: 'Xero accounting software' },
    { value: 'sage', label: 'Sage 100/Intacct', icon: Database, description: 'Sage accounting solutions' },
    { value: 'netsuite', label: 'NetSuite', icon: Briefcase, description: 'Oracle NetSuite ERP' },
    { value: 'freshbooks', label: 'FreshBooks', icon: Receipt, description: 'FreshBooks invoicing' },
    { value: 'wave', label: 'Wave', icon: Activity, description: 'Wave accounting' },
    { value: 'pilot', label: 'Pilot', icon: Users, description: 'Pilot accounting services' },
    { value: 'brex', label: 'Brex', icon: CreditCard, description: 'Brex spend management' },
    { value: 'bench', label: 'Bench', icon: Calculator, description: 'Bench bookkeeping' }
  ];

  useEffect(() => {
    loadAccountingSync();
  }, []);

  const loadAccountingSync = async () => {
    setLoading(true);
    try {
      const [
        connectionsRes,
        operationsRes,
        mappingsRes,
        analyticsRes
      ] = await Promise.all([
        api.get('/accounting-sync/connections'),
        api.get('/accounting-sync/operations'),
        api.get('/accounting-sync/mappings'),
        api.get('/accounting-sync/analytics')
      ]);

      setConnections(connectionsRes.data.connections || []);
      setSyncOperations(operationsRes.data.operations || []);
      setEntityMappings(mappingsRes.data.mappings || []);
      setAnalytics(analyticsRes.data.analytics);
    } catch (error: any) {
      toast(error.message || 'Failed to load accounting sync data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateConnection = async () => {
    try {
      await api.post('/accounting-sync/connections', connectionForm);
      await loadAccountingSync();
      setShowCreateConnection(false);
      resetConnectionForm();
      toast('Accounting connection created successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to create connection', 'error');
    }
  };

  const handleSyncConnection = async (connectionId: string, direction: 'push' | 'pull', entityTypes: string[]) => {
    try {
      const response = await api.post(`/accounting-sync/connections/${connectionId}/sync`, {
        direction,
        entityTypes,
        forceSync: false
      });

      await loadAccountingSync();
      toast(`Sync ${direction} initiated successfully`, 'success');
      return response.data.operation;
    } catch (error: any) {
      toast(error.message || 'Failed to initiate sync', 'error');
    }
  };

  const handleTestConnection = async (connectionId: string) => {
    try {
      await api.post(`/accounting-sync/connections/${connectionId}/test`);
      toast('Connection test successful', 'success');
    } catch (error: any) {
      toast(error.message || 'Connection test failed', 'error');
    }
  };

  const handleToggleConnectionStatus = async (connectionId: string, newStatus: 'active' | 'inactive') => {
    try {
      await api.patch(`/accounting-sync/connections/${connectionId}/status`, { status: newStatus });
      await loadAccountingSync();
      toast(`Connection ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`, 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to update connection status', 'error');
    }
  };

  const handleDeleteConnection = async (connectionId: string) => {
    if (!confirm('Are you sure you want to delete this accounting connection? This will stop all sync operations.')) return;
    try {
      await api.delete(`/accounting-sync/connections/${connectionId}`);
      await loadAccountingSync();
      toast('Connection deleted successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to delete connection', 'error');
    }
  };

  const resetConnectionForm = () => {
    setConnectionForm({
      provider: 'quickbooks',
      syncFrequency: 'daily',
      settings: {
        autoSync: true,
        syncInvoices: true,
        syncBills: true,
        syncPayments: true,
        syncCustomers: true,
        syncVendors: true,
        syncItems: true,
        syncJournalEntries: false,
        conflictResolution: 'manual',
        multiCurrency: false
      }
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      connected: { variant: 'success' as const, label: 'Connected', icon: CheckCircle },
      disconnected: { variant: 'secondary' as const, label: 'Disconnected', icon: Pause },
      error: { variant: 'danger' as const, label: 'Error', icon: AlertTriangle },
      syncing: { variant: 'warning' as const, label: 'Syncing', icon: RefreshCw },
      completed: { variant: 'success' as const, label: 'Completed', icon: CheckCircle },
      failed: { variant: 'danger' as const, label: 'Failed', icon: AlertTriangle },
      running: { variant: 'warning' as const, label: 'Running', icon: Play },
      pending: { variant: 'secondary' as const, label: 'Pending', icon: Clock },
      mapped: { variant: 'success' as const, label: 'Mapped', icon: Link },
      healthy: { variant: 'success' as const, label: 'Healthy', icon: CheckCircle2 },
      warning: { variant: 'warning' as const, label: 'Warning', icon: AlertTriangle },
      critical: { variant: 'danger' as const, label: 'Critical', icon: AlertTriangle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || { variant: 'secondary' as const, label: status };
    const Icon = config.icon || CheckCircle;

    return (
      <Badge variant={config.variant}>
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
    const providerData = providers.find(p => p.value === provider);
    const Icon = providerData?.icon || Building;
    return <Icon className="h-4 w-4" />;
  };

  const filteredConnections = connections.filter(connection => {
    if (searchQuery && !connection.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (statusFilter !== 'all' && connection.status !== statusFilter) return false;
    if (providerFilter !== 'all' && connection.provider !== providerFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Accounting Sync</h1>
          <p className="text-gray-600 dark:text-gray-300">Bidirectional synchronization with major accounting platforms</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowSyncModal(true)}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Manual Sync
          </Button>
          <Button
            onClick={() => setShowCreateConnection(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New Connection
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Connections</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{connections.filter(c => c.status === 'connected').length}</div>
            <p className="text-xs text-muted-foreground">
              of {connections.length} total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Syncs Today</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalSyncsToday || 0}</div>
            <p className="text-xs text-muted-foreground">
              automated sync operations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics ? Math.round(analytics.successRate * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              sync operations successful
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Entities Synced</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.entitiesSynced || 0}</div>
            <p className="text-xs text-muted-foreground">
              customers, vendors, items
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transactions Synced</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.transactionsSynced || 0}</div>
            <p className="text-xs text-muted-foreground">
              invoices, bills, payments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Sync Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics ? Math.round(analytics.averageSyncTime) : 0}s
            </div>
            <p className="text-xs text-muted-foreground">
              per sync operation
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="connections">Connections ({connections.length})</TabsTrigger>
          <TabsTrigger value="sync">Sync Operations ({syncOperations.length})</TabsTrigger>
          <TabsTrigger value="mappings">Entity Mappings ({entityMappings.length})</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Connections Tab */}
        <TabsContent value="connections" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="search">Search Connections</Label>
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
                  <Select value={statusFilter} onValueChange={setStatusFilter} options={[{ value: 'all', label: 'All Statuses' }, { value: 'connected', label: 'Connected' }, { value: 'disconnected', label: 'Disconnected' }, { value: 'error', label: 'Error' }, { value: 'syncing', label: 'Syncing' }]}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="connected">Connected</SelectItem>
                      <SelectItem value="disconnected">Disconnected</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                      <SelectItem value="syncing">Syncing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="provider-filter">Provider</Label>
                  <Select value={providerFilter} onValueChange={setProviderFilter} options={providers.map(provider => ({ value: provider.value, label: provider.label }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Providers</SelectItem>
                      {providers.map(provider => (
                        <SelectItem key={provider.value} value={provider.value}>
                          {provider.label}
                        </SelectItem>
                      ))}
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

          {/* Connections Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredConnections.map((connection) => {
              const providerData = providers.find(p => p.value === connection.provider);
              return (
                <Card key={connection.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getProviderIcon(connection.provider)}
                        <div>
                          <CardTitle className="text-lg">{connection.name}</CardTitle>
                          <CardDescription>{providerData?.description}</CardDescription>
                        </div>
                      </div>
                      {getStatusBadge(connection.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Last Sync</span>
                          <div className="font-semibold">
                            {connection.lastSync ? new Date(connection.lastSync).toLocaleDateString() : 'Never'}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Success Rate</span>
                          <div className="font-semibold">
                            {connection.statistics ? Math.round((connection.statistics.successfulSyncs / connection.statistics.totalSyncs) * 100) : 0}%
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Health</span>
                        {getStatusBadge(connection.health?.status || 'unknown')}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleTestConnection(connection.id)}
                          className="flex-1"
                        >
                          Test
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSyncConnection(connection.id, 'push', ['invoices', 'payments'])}
                          disabled={connection.status !== 'connected'}
                          className="flex-1"
                        >
                          <RefreshCw className="h-3 w-3 mr-1" />
                          Sync
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Sync Operations Tab */}
        <TabsContent value="sync" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sync Operations History</CardTitle>
              <CardDescription>Track all synchronization operations and their results</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Connection</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Records</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Started</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {syncOperations.slice(0, 100).map((operation) => {
                    const connection = connections.find(c => c.id === operation.connectionId);
                    return (
                      <TableRow key={operation.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{connection?.name || 'Unknown'}</div>
                            <div className="text-sm text-muted-foreground">{connection?.provider}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" >
                            {operation.type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" >
                            {operation.entityType.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{operation.recordsSynced} synced</div>
                            <div className="text-muted-foreground">{operation.recordsFailed} failed</div>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(operation.status)}</TableCell>
                        <TableCell>
                          {new Date(operation.startedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {operation.duration ? `${operation.duration}s` : '—'}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Entity Mappings Tab */}
        <TabsContent value="mappings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Entity Mappings</CardTitle>
              <CardDescription>Manage mappings between local and external accounting entities</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Connection</TableHead>
                    <TableHead>Entity Type</TableHead>
                    <TableHead>Local Entity</TableHead>
                    <TableHead>External Entity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Synced</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entityMappings.map((mapping) => {
                    const connection = connections.find(c => c.id === mapping.connectionId);
                    return (
                      <TableRow key={mapping.id}>
                        <TableCell>{connection?.name || 'Unknown'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" >
                            {mapping.entityType}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{mapping.localId}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{mapping.externalName}</div>
                            <div className="text-sm text-muted-foreground">{mapping.externalId}</div>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(mapping.syncStatus)}</TableCell>
                        <TableCell>
                          {mapping.lastSynced ? new Date(mapping.lastSynced).toLocaleDateString() : 'Never'}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Provider Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Provider Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics?.providerBreakdown.slice(0, 5).map((provider) => (
                    <div key={provider.provider} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{provider.provider}</span>
                      <div className="text-right">
                        <div className="font-medium">{Math.round(provider.successRate * 100)}% success</div>
                        <div className="text-xs text-muted-foreground">{provider.connections} connections</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Entity Type Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Entity Sync Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics?.entityTypeBreakdown.slice(0, 5).map((entity) => (
                    <div key={entity.entityType} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{entity.entityType.replace('_', ' ')}</span>
                      <div className="text-right">
                        <div className="font-medium">{entity.synced} synced</div>
                        <div className="text-xs text-muted-foreground">{entity.failed} failed</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sync Performance Metrics */}
          <Card>
            <CardHeader>
              <CardTitle>Sync Performance Metrics</CardTitle>
              <CardDescription>Overall synchronization performance and reliability</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {analytics ? Math.round(analytics.successRate * 100) : 0}%
                  </div>
                  <div className="text-sm text-muted-foreground">Overall Success Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {analytics ? Math.round(analytics.averageSyncTime) : 0}s
                  </div>
                  <div className="text-sm text-muted-foreground">Average Sync Time</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {analytics?.entitiesSynced || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Entities Synced</div>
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
              <CardTitle>Accounting Sync Settings</CardTitle>
              <CardDescription>Configure global accounting synchronization settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="default-frequency">Default Sync Frequency</Label>
                  <Select defaultValue="daily" options={[{ value: 'real-time', label: 'Real-time' }, { value: 'hourly', label: 'Hourly' }, { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'manual', label: 'Manual' }]}>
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
                  <Label htmlFor="conflict-resolution">Default Conflict Resolution</Label>
                  <Select defaultValue="manual" options={[{ value: 'ours', label: 'Prefer Local Data' }, { value: 'theirs', label: 'Prefer External Data' }, { value: 'manual', label: 'Manual Resolution' }]}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ours">Prefer Local Data</SelectItem>
                      <SelectItem value="theirs">Prefer External Data</SelectItem>
                      <SelectItem value="manual">Manual Resolution</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox defaultChecked />
                <Label>Enable automatic entity mapping</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox defaultChecked />
                <Label>Send sync notifications</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox />
                <Label>Enable multi-currency synchronization</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox defaultChecked />
                <Label>Log all sync operations for audit</Label>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Connection Modal */}
      <Modal
        isOpen={showCreateConnection}
        onClose={() => setShowCreateConnection(false)}
        title="Create Accounting Connection"
        size="lg"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="connection-name">Connection Name *</Label>
              <Input
                id="connection-name"
                value={connectionForm.name}
                onChange={(e) => setConnectionForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Main QuickBooks Company"
              />
            </div>
            <div>
              <Label htmlFor="provider">Accounting Provider *</Label>
              <Select
                value={connectionForm.provider}
                onValueChange={(value) => setConnectionForm(prev => ({ ...prev, provider: value as 'quickbooks' | 'xero' | 'sage' | 'netsuite' | 'freshbooks' | 'wave' | 'pilot' | 'brex' | 'bench' }))}
                options={providers.map(provider => ({ value: provider.value, label: provider.label }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {providers.map(provider => (
                    <SelectItem key={provider.value} value={provider.value}>
                      <div className="flex items-center gap-2">
                        <provider.icon className="h-4 w-4" />
                        {provider.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="sync-frequency">Sync Frequency</Label>
            <Select
              value={connectionForm.syncFrequency}
              onValueChange={(value) => setConnectionForm(prev => ({ ...prev, syncFrequency: value as 'real-time' | 'hourly' | 'daily' | 'weekly' | 'manual' }))}
              options={[{ value: 'real-time', label: 'Real-time' }, { value: 'hourly', label: 'Hourly' }, { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'manual', label: 'Manual' }]}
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

          <div className="space-y-4">
            <h4 className="font-medium">Entities to Sync</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sync-invoices"
                  checked={connectionForm.settings?.syncInvoices || false}
                  onCheckedChange={(checked) =>
                    setConnectionForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, syncInvoices: checked as boolean, autoSync: checked as boolean, syncBills: checked as boolean, syncPayments: checked as boolean, syncCustomers: checked as boolean, syncVendors: checked as boolean, syncItems: checked as boolean }
                    }))
                  }
                />
                <Label htmlFor="sync-invoices">Invoices</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sync-bills"
                  checked={connectionForm.settings?.syncBills || false}
                  onCheckedChange={(checked) =>
                    setConnectionForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, syncBills: checked as boolean, autoSync: checked as boolean, syncInvoices: checked as boolean, syncPayments: checked as boolean, syncCustomers: checked as boolean, syncVendors: checked as boolean, syncItems: checked as boolean   }
                    }))
                  }
                />
                <Label htmlFor="sync-bills">Bills</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sync-payments"
                  checked={connectionForm.settings?.syncPayments || false}
                  onCheckedChange={(checked) =>
                    setConnectionForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, syncPayments: checked as boolean, autoSync: checked as boolean, syncInvoices: checked as boolean, syncBills: checked as boolean, syncCustomers: checked as boolean, syncVendors: checked as boolean, syncItems: checked as boolean   }
                    }))
                  }
                />
                <Label htmlFor="sync-payments">Payments</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sync-customers"
                  checked={connectionForm.settings?.syncCustomers || false}
                  onCheckedChange={(checked) =>
                    setConnectionForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, syncCustomers: checked as boolean, autoSync: checked as boolean }
                    }))
                  }
                />
                <Label htmlFor="sync-customers">Customers</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sync-vendors"
                  checked={connectionForm.settings?.syncVendors || false}
                  onCheckedChange={(checked) =>
                    setConnectionForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, syncVendors: checked as boolean, autoSync: checked as boolean }
                    }))
                  }
                />
                <Label htmlFor="sync-vendors">Vendors</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sync-items"
                  checked={connectionForm.settings?.syncItems || false}
                  onCheckedChange={(checked) =>
                    setConnectionForm(prev => ({
                      ...prev,
                      settings: { ...prev.settings, syncItems: checked as boolean, autoSync: checked as boolean }
                    }))
                  }
                />
                <Label htmlFor="sync-items">Items</Label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowCreateConnection(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateConnection}>
              Create Connection
            </Button>
          </div>
        </div>
      </Modal>

      {/* Manual Sync Modal */}
      <Modal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
        title="Manual Sync Operation"
      >
        <div className="space-y-6">
          <Alert>
            <RefreshCw className="h-4 w-4" />
            <AlertDescription>
              Manually trigger synchronization between your system and accounting provider.
            </AlertDescription>
          </Alert>

          <div>
            <Label htmlFor="sync-connection">Connection</Label>
            <Select
              value={syncForm.connectionId}
              onValueChange={(value) => setSyncForm(prev => ({ ...prev, connectionId: value }))}
              options={connections.filter(c => c.status === 'connected').map(connection => ({ value: connection.id, label: connection.name }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select connection" />
              </SelectTrigger>
              <SelectContent>
                {connections.filter(c => c.status === 'connected').map(connection => (
                  <SelectItem key={connection.id} value={connection.id}>
                    {connection.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="sync-direction">Direction</Label>
              <Select
                value={syncForm.direction}
                onValueChange={(value) => setSyncForm(prev => ({ ...prev, direction: value as 'push' | 'pull' }))}
                options={[{ value: 'push', label: 'Push to Accounting' }, { value: 'pull', label: 'Pull from Accounting' }]}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="push">Push to Accounting</SelectItem>
                  <SelectItem value="pull">Pull from Accounting</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="force-sync"
                  checked={syncForm.forceSync || false}
                  onCheckedChange={(checked) =>
                    setSyncForm(prev => ({ ...prev, forceSync: checked as boolean }))
                  }
                />
                <Label htmlFor="force-sync">Force sync (ignore conflicts)</Label>
              </div>
            </div>
          </div>

          <div>
            <Label>Entity Types</Label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {['invoices', 'bills', 'payments', 'customers', 'vendors', 'items'].map(entityType => (
                <div key={entityType} className="flex items-center space-x-2">
                  <Checkbox
                    id={`entity-${entityType}`}
                    checked={syncForm.entityTypes.includes(entityType as 'invoices' | 'bills' | 'payments' | 'customers' | 'vendors' | 'items')}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSyncForm(prev => ({
                          ...prev,
                          entityTypes: [...prev.entityTypes, entityType as 'invoices' | 'bills' | 'payments' | 'customers' | 'vendors' | 'items']
                        }));
                      } else {
                        setSyncForm(prev => ({
                          ...prev,
                          entityTypes: prev.entityTypes.filter(t => t !== entityType)
                        }));
                      }
                    }}
                  />
                  <Label htmlFor={`entity-${entityType}`} className="capitalize">
                    {entityType}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowSyncModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (syncForm.connectionId) {
                  handleSyncConnection(syncForm.connectionId, syncForm.direction, syncForm.entityTypes);
                  setShowSyncModal(false);
                }
              }}
              disabled={!syncForm.connectionId || syncForm.entityTypes.length === 0}
            >
              Start Sync
            </Button>
          </div>
        </div>
      </Modal>

      {loading && <LoadingOverlay isVisible={loading} children={<div>Loading...</div>} />}
    </div>
  );
};


