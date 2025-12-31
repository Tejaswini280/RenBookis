import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { LoadingSpinner, LoadingOverlay } from '../components/ui/LoadingStates';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { Checkbox } from '../components/ui/Checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Alert, AlertDescription } from '../components/ui/Alert';
import {
  Plus,
  Link as LinkIcon,
  Unlink,
  RefreshCw,
  CheckCircle,
  Activity,
  Zap,
  Settings,
  Webhook,
  Database,
  Shield,
  Banknote,
  Users,
  Building,
  CreditCard,
  Globe,
  Lock,
  Key,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  PieChart,
  Target,
  Filter,
  Download,
  Upload,
  Calendar,
  Clock,
  Eye,
  EyeOff,
  Search
} from 'lucide-react';
import { useNotifications } from '../components/ui/NotificationSystem';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { api } from '../lib/api';
import { useSearchParams } from 'react-router-dom';
import { IntegrationManager } from '../components/integrations/IntegrationManager';

interface IntegrationForm {
  name: string;
  provider: string;
  status: 'Disconnected' | 'Connecting' | 'Connected' | 'Error' | 'Syncing';
  lastSyncAt?: string;
  syncFrequency: number;
  syncLogs: Array<{
    id: string;
    operation: string;
    status: string;
    recordsProcessed: number;
    recordsFailed: number;
    startedAt: string;
    completedAt?: string;
  }>;
  health?: {
    status: string;
    lastSync?: string;
    errorCount: number;
    successRate: number;
  };
}

interface Integration {
  id: string;
  name: string;
  provider: string;
  status: 'Disconnected' | 'Connecting' | 'Connected' | 'Error' | 'Syncing';
  lastSyncAt?: string;
  syncFrequency: number;
  syncLogs: Array<{
    id: string;
    operation: string;
    status: string;
    recordsProcessed: number;
    recordsFailed: number;
    startedAt: string;
    completedAt?: string;
  }>;
  health?: {
    status: string;
    lastSync?: string;
    errorCount: number;
    successRate: number;
  };
}

interface Provider {
  id: string;
  name: string;
  description: string;
  features: string[];
  category: string;
  oauth: boolean;
  icon: React.ReactNode;
  color: string;
  popularity?: 'high' | 'medium' | 'low';
  setupDifficulty?: 'easy' | 'medium' | 'hard';
  pricing?: 'free' | 'freemium' | 'paid';
  dataTypes?: string[];
  webhookSupport?: boolean;
  apiLimits?: {
    requests: number;
    period: string;
  };
}

interface Webhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  secret: string;
  active: boolean;
  createdAt: string;
  lastTriggered?: string;
  failureCount: number;
}

interface DataMapping {
  id: string;
  name: string;
  sourceField: string;
  targetField: string;
  transform?: string;
  active: boolean;
  createdAt: string;
}

interface SyncSchedule {
  id: string;
  name: string;
  frequency: 'manual' | 'hourly' | 'daily' | 'weekly' | 'monthly';
  nextRun: string;
  lastRun?: string;
  status: 'active' | 'paused' | 'error';
  config: {
    dataTypes: string[];
    filters: Record<string, any>;
    transformRules: DataMapping[];
  };
}

interface IntegrationHealth {
  status: 'healthy' | 'warning' | 'error';
  uptime: number;
  lastSync: string;
  errorRate: number;
  throughput: number;
  latency: number;
  issues: Array<{
    id: string;
    type: 'sync_failure' | 'auth_error' | 'rate_limit' | 'data_error';
    severity: 'low' | 'medium' | 'high';
    message: string;
    timestamp: string;
    resolved: boolean;
  }>;
}

// Comprehensive provider catalog
const PROVIDERS: Provider[] = [
  // Accounting & Finance
  {
    id: 'quickbooks',
    name: 'QuickBooks',
    description: 'Professional accounting software for small businesses',
    category: 'Accounting',
    features: ['Chart of Accounts', 'Invoices', 'Bills', 'Payments', 'Tax Reports', 'Multi-Company'],
    oauth: true,
    icon: <Building className="h-6 w-6" />,
    color: 'blue',
    popularity: 'high',
    setupDifficulty: 'medium',
    pricing: 'paid',
    dataTypes: ['customers', 'vendors', 'invoices', 'bills', 'payments', 'accounts'],
    webhookSupport: true,
    apiLimits: { requests: 10000, period: 'day' }
  },
  {
    id: 'xero',
    name: 'Xero',
    description: 'Cloud-based accounting software with powerful features',
    category: 'Accounting',
    features: ['Bank Reconciliation', 'Inventory', 'Projects', 'Multi-Currency', 'GST/VAT'],
    oauth: true,
    icon: <Banknote className="h-6 w-6" />,
    color: 'green',
    popularity: 'high',
    setupDifficulty: 'easy',
    pricing: 'freemium',
    dataTypes: ['contacts', 'invoices', 'bills', 'bank_transactions', 'items'],
    webhookSupport: true,
    apiLimits: { requests: 5000, period: 'minute' }
  },
  {
    id: 'sage',
    name: 'Sage Intacct',
    description: 'Enterprise accounting and financial management',
    category: 'Accounting',
    features: ['Multi-Entity', 'Advanced Reporting', 'Budgeting', 'Revenue Recognition'],
    oauth: true,
    icon: <TrendingUp className="h-6 w-6" />,
    color: 'purple',
    popularity: 'medium',
    setupDifficulty: 'hard',
    pricing: 'paid',
    dataTypes: ['entities', 'customers', 'vendors', 'transactions', 'budgets'],
    webhookSupport: true,
    apiLimits: { requests: 20000, period: 'day' }
  },

  // Banking & Payments
  {
    id: 'plaid',
    name: 'Plaid',
    description: 'Connect bank accounts and payment methods securely',
    category: 'Banking',
    features: ['Bank Accounts', 'Credit Cards', 'Loans', 'Investments', 'Identity Verification'],
    oauth: true,
    icon: <CreditCard className="h-6 w-6" />,
    color: 'blue',
    popularity: 'high',
    setupDifficulty: 'easy',
    pricing: 'paid',
    dataTypes: ['accounts', 'transactions', 'balances', 'identity'],
    webhookSupport: true,
    apiLimits: { requests: 100, period: 'minute' }
  },
  {
    id: 'stripe',
    name: 'Stripe',
    description: 'Payment processing and financial infrastructure',
    category: 'Payments',
    features: ['Payments', 'Subscriptions', 'Invoices', 'Connect', 'Radar (Fraud)'],
    oauth: true,
    icon: <CreditCard className="h-6 w-6" />,
    color: 'purple',
    popularity: 'high',
    setupDifficulty: 'easy',
    pricing: 'paid',
    dataTypes: ['charges', 'customers', 'subscriptions', 'invoices', 'disputes'],
    webhookSupport: true,
    apiLimits: { requests: 100, period: 'second' }
  },
  {
    id: 'brex',
    name: 'Brex',
    description: 'Corporate card and spend management platform',
    category: 'Payments',
    features: ['Corporate Cards', 'Spend Controls', 'Receipt Matching', 'Expense Reports'],
    oauth: true,
    icon: <CreditCard className="h-6 w-6" />,
    color: 'orange',
    popularity: 'medium',
    setupDifficulty: 'medium',
    pricing: 'paid',
    dataTypes: ['cards', 'transactions', 'limits', 'users'],
    webhookSupport: true,
    apiLimits: { requests: 1000, period: 'hour' }
  },

  // HR & People
  {
    id: 'bamboohr',
    name: 'BambooHR',
    description: 'Human resources management and employee experience',
    category: 'HR',
    features: ['Employee Records', 'Time Tracking', 'Benefits', 'Performance', 'Onboarding'],
    oauth: true,
    icon: <Users className="h-6 w-6" />,
    color: 'green',
    popularity: 'high',
    setupDifficulty: 'medium',
    pricing: 'paid',
    dataTypes: ['employees', 'time_entries', 'benefits', 'performance_reviews'],
    webhookSupport: true,
    apiLimits: { requests: 10000, period: 'day' }
  },
  {
    id: 'workday',
    name: 'Workday',
    description: 'Enterprise human capital management platform',
    category: 'HR',
    features: ['HCM', 'Payroll', 'Talent Management', 'Analytics', 'Integration'],
    oauth: true,
    icon: <Users className="h-6 w-6" />,
    color: 'blue',
    popularity: 'medium',
    setupDifficulty: 'hard',
    pricing: 'paid',
    dataTypes: ['workers', 'payroll', 'absences', 'talent_reviews'],
    webhookSupport: true,
    apiLimits: { requests: 50000, period: 'day' }
  },
  {
    id: 'gusto',
    name: 'Gusto',
    description: 'HR, payroll, and benefits platform for small businesses',
    category: 'HR',
    features: ['Payroll', 'Benefits', 'Time Tracking', 'Compliance', 'Reporting'],
    oauth: true,
    icon: <Users className="h-6 w-6" />,
    color: 'purple',
    popularity: 'high',
    setupDifficulty: 'easy',
    pricing: 'paid',
    dataTypes: ['employees', 'payrolls', 'benefits', 'time_entries'],
    webhookSupport: true,
    apiLimits: { requests: 2000, period: 'hour' }
  },

  // CRM & Sales
  {
    id: 'salesforce',
    name: 'Salesforce',
    description: 'Customer relationship management and sales platform',
    category: 'CRM',
    features: ['Contacts', 'Opportunities', 'Accounts', 'Campaigns', 'Reports'],
    oauth: true,
    icon: <Target className="h-6 w-6" />,
    color: 'blue',
    popularity: 'high',
    setupDifficulty: 'hard',
    pricing: 'paid',
    dataTypes: ['accounts', 'contacts', 'opportunities', 'campaigns', 'activities'],
    webhookSupport: true,
    apiLimits: { requests: 15000, period: 'day' }
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    description: 'CRM, marketing, sales, and service platform',
    category: 'CRM',
    features: ['Contacts', 'Companies', 'Deals', 'Marketing', 'Service Desk'],
    oauth: true,
    icon: <Target className="h-6 w-6" />,
    color: 'orange',
    popularity: 'high',
    setupDifficulty: 'medium',
    pricing: 'freemium',
    dataTypes: ['contacts', 'companies', 'deals', 'tickets', 'marketing_campaigns'],
    webhookSupport: true,
    apiLimits: { requests: 100000, period: 'day' }
  },

  // Project Management
  {
    id: 'asana',
    name: 'Asana',
    description: 'Work management platform for teams',
    category: 'Project Management',
    features: ['Tasks', 'Projects', 'Teams', 'Time Tracking', 'Reporting'],
    oauth: true,
    icon: <Target className="h-6 w-6" />,
    color: 'purple',
    popularity: 'high',
    setupDifficulty: 'easy',
    pricing: 'freemium',
    dataTypes: ['tasks', 'projects', 'teams', 'time_entries', 'users'],
    webhookSupport: true,
    apiLimits: { requests: 150, period: 'minute' }
  },
  {
    id: 'monday',
    name: 'monday.com',
    description: 'Work operating system for teams',
    category: 'Project Management',
    features: ['Boards', 'Automation', 'Dashboards', 'Time Tracking', 'Integrations'],
    oauth: true,
    icon: <BarChart3 className="h-6 w-6" />,
    color: 'blue',
    popularity: 'high',
    setupDifficulty: 'medium',
    pricing: 'paid',
    dataTypes: ['boards', 'items', 'groups', 'users', 'updates'],
    webhookSupport: true,
    apiLimits: { requests: 1000, period: 'hour' }
  },

  // Communication
  {
    id: 'slack',
    name: 'Slack',
    description: 'Business communication platform',
    category: 'Communication',
    features: ['Channels', 'Messages', 'Users', 'Files', 'Integrations'],
    oauth: true,
    icon: <Globe className="h-6 w-6" />,
    color: 'purple',
    popularity: 'high',
    setupDifficulty: 'easy',
    pricing: 'freemium',
    dataTypes: ['channels', 'messages', 'users', 'files', 'teams'],
    webhookSupport: true,
    apiLimits: { requests: 1000, period: 'minute' }
  },

  // Custom/API
  {
    id: 'webhook',
    name: 'Custom Webhook',
    description: 'Send data to any HTTP endpoint',
    category: 'Custom',
    features: ['HTTP POST', 'Custom Headers', 'JSON Payload', 'Retry Logic'],
    oauth: false,
    icon: <Webhook className="h-6 w-6" />,
    color: 'gray',
    popularity: 'medium',
    setupDifficulty: 'medium',
    pricing: 'free',
    dataTypes: ['custom'],
    webhookSupport: true
  },
  {
    id: 'rest-api',
    name: 'REST API',
    description: 'Connect to any REST API endpoint',
    category: 'Custom',
    features: ['GET/POST/PUT/DELETE', 'Authentication', 'Pagination', 'Rate Limiting'],
    oauth: false,
    icon: <Database className="h-6 w-6" />,
    color: 'gray',
    popularity: 'low',
    setupDifficulty: 'hard',
    pricing: 'free',
    dataTypes: ['custom'],
    webhookSupport: false
  }
];

const Integrations: React.FC = () => {
  // URL-synchronized tab state
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'dashboard',
    validTabs: ['dashboard', 'connected', 'available', 'ecosystem', 'webhooks', 'schedules', 'health', 'logs'],
    tabParam: 'tab'
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [schedules, setSchedules] = useState<SyncSchedule[]>([]);
  const [healthData, setHealthData] = useState<Record<string, IntegrationHealth>>({});
  const [integrationForm, setIntegrationForm] = useState<IntegrationForm>({
    name: '',
    provider: '',
    status: 'Disconnected',
    syncFrequency: 3600000,
    syncLogs: []
  });
  const [dataMapping, setDataMapping] = useState<DataMapping[]>([]);
  const [syncSchedule, setSyncSchedule] = useState<SyncSchedule>({
    id: '',
    name: '',
    frequency: 'manual',
    nextRun: '',
    status: 'active',
    config: { dataTypes: [], filters: {}, transformRules: [] }
  });
  const [selectedFrequency, setSelectedFrequency] = useState<string>('manual');
  const [selectedFormat, setSelectedFormat] = useState<string>('json');

  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const [selectedIntegration, setSelectedIntegration] = useState<string>('');
  const [selectedWebhook, setSelectedWebhook] = useState<string>('');
  const { addNotification } = useNotifications();

  useEffect(() => {
    loadData();
  }, []);

  // Handle OAuth callback
  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');

    if (code && state) {
      handleOAuthCallback(code, state);
    }
  }, [searchParams]);

  const handleOAuthCallback = async (code: string, state: string) => {
    try {
      // Decode state to get provider
      const stateData = JSON.parse(atob(state));
      const { provider } = stateData;

      const response = await api.post(`/integrations/${provider}/oauth/callback`, {
        code,
        state
      });

      addNotification({
        type: 'success',
        title: 'Integration Connected',
        message: `${provider.charAt(0).toUpperCase() + provider.slice(1)} integration has been successfully connected.`
      });

      // Clear URL parameters
      setSearchParams({});

      // Reload data
      loadData();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'OAuth callback failed';
      addNotification({
        type: 'error',
        title: 'Connection Failed',
        message: errorMessage
      });
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        integrationsRes,
        webhooksRes,
        schedulesRes,
        healthRes
      ] = await Promise.all([
        api.get('/integrations'),
        api.get('/integrations/webhooks').catch(() => ({ data: [] })),
        api.get('/integrations/schedules').catch(() => ({ data: [] })),
        api.get('/integrations/health').catch(() => ({ data: {} }))
      ]);

      setIntegrations(integrationsRes.data);
      setWebhooks(webhooksRes.data || []);
      setSchedules(schedulesRes.data || []);
      setHealthData(healthRes.data || {});
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unable to load integration data';
      addNotification({
        type: 'error',
        title: 'Failed to load integrations',
        message: errorMessage
      });
    } finally {
      setLoading(false);
    }
  }, [addNotification]);

  const handleConnect = async (provider: Provider) => {
    try {
      if (provider.oauth) {
        // OAuth flow
        const response = await api.get(`/integrations/${provider.id}/oauth/initiate`);
        window.location.href = response.data.authUrl;
      } else {
        // API Key flow (placeholder)
        setSelectedProvider(provider);
        setShowConnectModal(true);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to initiate connection';
      addNotification({
        type: 'error',
        title: 'Connection Failed',
        message: errorMessage
      });
    }
  };

  const handleSync = async (integrationId: string) => {
    try {
      const response = await api.post(`/integrations/${integrationId}/sync`);

      addNotification({
        type: 'success',
        title: 'Sync Started',
        message: response.data.message
      });

      // Refresh data after a short delay
      setTimeout(() => loadData(), 2000);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to sync integration';
      addNotification({
        type: 'error',
        title: 'Sync Failed',
        message: errorMessage
      });
    }
  };

  const handleDisconnect = async (integrationId: string) => {
    if (!confirm('Are you sure you want to disconnect this integration? This will stop all data synchronization.')) {
      return;
    }

    try {
      await api.delete(`/integrations/${integrationId}`);

      addNotification({
        type: 'success',
        title: 'Integration Disconnected',
        message: 'The integration has been successfully disconnected'
      });

      loadData();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to disconnect integration';
      addNotification({
        type: 'error',
        title: 'Disconnect Failed',
        message: errorMessage
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      Disconnected: { variant: 'secondary' as const, label: 'Disconnected' },
      Connecting: { variant: 'warning' as const, label: 'Connecting...' },
      Connected: { variant: 'success' as const, label: 'Connected' },
      Error: { variant: 'danger' as const, label: 'Error' },
      Syncing: { variant: 'warning' as const, label: 'Syncing' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Disconnected;

    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getProvider = (providerId: string): Provider | undefined => {
    return PROVIDERS.find(p => p.id === providerId);
  };

  const getProviderIcon = (providerId: string) => {
    const provider = getProvider(providerId);
    return provider?.icon || <Zap className="h-6 w-6" />;
  };

  // Webhook management functions
  const handleCreateWebhook = async (webhookData: Omit<Webhook, 'id' | 'createdAt' | 'lastTriggered' | 'failureCount'>) => {
    try {
      await api.post('/integrations/webhooks', webhookData);
      await loadData();
      setShowWebhookModal(false);
      addNotification({
        type: 'success',
        title: 'Webhook Created',
        message: 'Webhook has been successfully created'
      });
    } catch (error: any) {
      addNotification({
        type: 'error',
        title: 'Webhook Creation Failed',
        message: error.message || 'Failed to create webhook'
      });
    }
  };

  // Schedule management functions
  const handleCreateSchedule = async (scheduleData: Omit<SyncSchedule, 'id' | 'nextRun' | 'lastRun'>) => {
    try {
      await api.post('/integrations/schedules', scheduleData);
      await loadData();
      setShowScheduleModal(false);
      addNotification({
        type: 'success',
        title: 'Schedule Created',
        message: 'Sync schedule has been successfully created'
      });
    } catch (error: any) {
      addNotification({
        type: 'error',
        title: 'Schedule Creation Failed',
        message: error.message || 'Failed to create schedule'
      });
    }
  };

  const formatLastSync = (dateString?: string) => {
    if (!dateString) return 'Never';

    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Recently';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;

    return date.toLocaleDateString();
  };

  // Group providers by category
  const providersByCategory = PROVIDERS.reduce((acc, provider) => {
    if (!acc[provider.category]) {
      acc[provider.category] = [];
    }
    acc[provider.category].push(provider);
    return acc;
  }, {} as Record<string, Provider[]>);

  // Filter providers based on search/filter criteria
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredProviders = PROVIDERS.filter(provider => {
    const matchesSearch = provider.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         provider.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || provider.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Third-Party Integrations
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Connect with accounting software, payment processors, and other business tools
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setShowConnectModal(true)}>
            <Plus className="h-4 w-4" />
            Connect Integration
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowConnectModal(true)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Integration
          </Button>
          <Button onClick={loadData} disabled={loading}>
            {loading ? <LoadingSpinner size="sm" className="mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Refresh
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="connected">Connected ({integrations.filter(i => i.status === 'Connected').length})</TabsTrigger>
          <TabsTrigger value="available">Available ({PROVIDERS.length})</TabsTrigger>
          <TabsTrigger value="ecosystem">API Ecosystem</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks ({webhooks.length})</TabsTrigger>
          <TabsTrigger value="schedules">Schedules ({schedules.length})</TabsTrigger>
          <TabsTrigger value="health">Health</TabsTrigger>
          <TabsTrigger value="logs">Activity Logs</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Integration Overview Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Connected Integrations</CardTitle>
                <LinkIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{integrations.filter(i => i.status === 'Connected').length}</div>
                <p className="text-xs text-muted-foreground">
                  of {PROVIDERS.length} available
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Webhooks</CardTitle>
                <Webhook className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{webhooks.filter(w => w.active).length}</div>
                <p className="text-xs text-muted-foreground">
                  {webhooks.length} total configured
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Scheduled Syncs</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{schedules.filter(s => s.status === 'active').length}</div>
                <p className="text-xs text-muted-foreground">
                  automated processes
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">System Health</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">98.5%</div>
                <p className="text-xs text-muted-foreground">
                  uptime this month
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Integration Activity</CardTitle>
              <CardDescription>Latest syncs and webhook triggers</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {integrations.slice(0, 3).map((integration) => (
                  <div key={integration.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getProviderIcon(integration.provider)}
                      <div>
                        <p className="font-medium">{integration.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Last sync: {formatLastSync(integration.lastSyncAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(integration.status)}
                      <Button variant="ghost" size="sm" onClick={() => handleSync(integration.id)}>
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {integrations.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <LinkIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-lg font-medium mb-2">No Integrations Yet</h3>
                    <p>Connect your first integration to get started</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Connected Integrations Tab */}
        <TabsContent value="connected" className="space-y-6">
          {integrations.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <LinkIcon className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No Integrations Connected
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-center mb-6">
                  Connect your favorite business tools to automate data synchronization
                </p>
                <Button onClick={() => setShowConnectModal(true)}>
                  Connect Your First Integration
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {integrations.map((integration) => (
                <Card key={integration.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getProviderIcon(integration.provider)}
                        <div>
                          <CardTitle className="text-lg">{integration.name}</CardTitle>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {integration.provider}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(integration.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Last Sync</span>
                        <span>{formatLastSync(integration.lastSyncAt)}</span>
                      </div>

                      {integration.health && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600 dark:text-gray-400">Success Rate</span>
                          <span className={
                            integration.health.successRate >= 90 ? 'text-green-600' :
                            integration.health.successRate >= 70 ? 'text-yellow-600' : 'text-red-600'
                          }>
                            {integration.health.successRate.toFixed(1)}%
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Sync Frequency</span>
                        <span>{Math.floor(integration.syncFrequency / (1000 * 60 * 60))}h</span>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSync(integration.id)}
                          disabled={integration.status === 'Syncing'}
                          className="flex-1"
                        >
                          {integration.status === 'Syncing' ? (
                            <LoadingSpinner size="sm" className="mr-1" />
                          ) : (
                            <RefreshCw className="h-3 w-3 mr-1" />
                          )}
                          Sync
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleDisconnect(integration.id)}
                          className="flex-1"
                        >
                          <Unlink className="h-3 w-3 mr-1" />
                          Disconnect
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Available Integrations Tab */}
        <TabsContent value="available" className="space-y-6">
          {/* Search and Filter Controls */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="search">Search Integrations</Label>
                  <div className="relative">
                    <Input
                      id="search"
                      placeholder="Search by name or description..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                    <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory} options={Object.keys(providersByCategory).map(category => ({ value: category, label: category }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" onSelect={() => setSelectedCategory('all')}>All Categories</SelectItem>
                      {Object.keys(providersByCategory).map(category => (
                        <SelectItem key={category} value={category} onSelect={() => setSelectedCategory(category)}>{category}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Provider Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProviders.map((provider) => {
              const isConnected = integrations.some(i =>
                i.provider === provider.id && i.status === 'Connected'
              );

              return (
                <Card key={provider.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg bg-${provider.color}-100 dark:bg-${provider.color}-900/30`}>
                          {provider.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg flex items-center gap-2">
                            {provider.name}
                            {provider.popularity === 'high' && <Badge variant="secondary">Popular</Badge>}
                          </CardTitle>
                          <CardDescription className="text-sm">
                            {provider.description}
                          </CardDescription>
                        </div>
                      </div>
                      {isConnected && (
                        <Badge variant="success">Connected</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1">
                        {provider.features.slice(0, 3).map((feature, index) => (
                          <Badge key={index} variant="secondary">
                            {feature}
                          </Badge>
                        ))}
                        {provider.features.length > 3 && (
                          <Badge variant="secondary">
                            +{provider.features.length - 3}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          {provider.oauth ? <Shield className="h-3 w-3" /> : <Key className="h-3 w-3" />}
                          {provider.oauth ? 'OAuth' : 'API Key'}
                        </span>
                        <span className="capitalize">{provider.pricing}</span>
                      </div>

                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>Setup: {provider.setupDifficulty}</span>
                        {provider.apiLimits && (
                          <span>{provider.apiLimits.requests}/{provider.apiLimits.period}</span>
                        )}
                      </div>

                      <Button
                        onClick={() => handleConnect(provider)}
                        disabled={isConnected}
                        className="w-full"
                        variant={isConnected ? "secondary" : "secondary"}
                      >
                        {isConnected ? (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Connected
                          </>
                        ) : (
                          <>
                            <LinkIcon className="h-4 w-4 mr-2" />
                            Connect {provider.name}
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredProviders.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Search className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No integrations found
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-center">
                  Try adjusting your search criteria or filters
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* API Ecosystem Tab */}
        <TabsContent value="ecosystem" className="space-y-6">
          <IntegrationManager />
        </TabsContent>

        {/* Webhooks Tab */}
        <TabsContent value="webhooks" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Webhook className="h-5 w-5" />
                  Webhooks
                </span>
                <Button onClick={() => setShowWebhookModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Webhook
                </Button>
              </CardTitle>
              <CardDescription>
                Configure webhooks to receive real-time notifications from integrations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Events</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Trigger</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {webhooks.map((webhook) => (
                    <TableRow key={webhook.id}>
                      <TableCell className="font-medium">{webhook.name}</TableCell>
                      <TableCell className="max-w-xs truncate">{webhook.url}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {webhook.events.slice(0, 2).map((event, index) => (
                            <Badge key={index} variant="secondary">
                              {event}
                            </Badge>
                          ))}
                          {webhook.events.length > 2 && (
                            <Badge variant="secondary">
                              +{webhook.events.length - 2}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                      <Badge variant={webhook.active ? 'success' : 'secondary'}>
                          {webhook.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {webhook.lastTriggered
                          ? new Date(webhook.lastTriggered).toLocaleDateString()
                          : 'Never'
                        }
                      </TableCell>
                      <TableCell>
                        <Button variant="secondary" size="sm">
                          <Settings className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {webhooks.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No webhooks configured yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Schedules Tab */}
        <TabsContent value="schedules" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Sync Schedules
                </span>
                <Button onClick={() => setShowScheduleModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Schedule
                </Button>
              </CardTitle>
              <CardDescription>
                Automate data synchronization with scheduled syncs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Data Types</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedules.map((schedule) => (
                    <TableRow key={schedule.id}>
                      <TableCell className="font-medium">{schedule.name}</TableCell>
                      <TableCell className="capitalize">{schedule.frequency}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {schedule.config.dataTypes.slice(0, 2).map((type, index) => (
                            <Badge key={index} variant="secondary">
                              {type}
                            </Badge>
                          ))}
                          {schedule.config.dataTypes.length > 2 && (
                            <Badge variant="secondary">
                              +{schedule.config.dataTypes.length - 2}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{new Date(schedule.nextRun).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={
                          schedule.status === 'active' ? 'success' :
                          schedule.status === 'error' ? 'danger' : 'secondary'
                        }>
                          {schedule.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="secondary" size="sm">
                          <Settings className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {schedules.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No sync schedules configured yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Health Tab */}
        <TabsContent value="health" className="space-y-6">
          {Object.entries(healthData).map(([integrationId, health]) => {
            const integration = integrations.find(i => i.id === integrationId);
            return (
              <Card key={integrationId}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      {integration && getProviderIcon(integration.provider)}
                      {integration?.name || 'Unknown Integration'}
                    </span>
                    <Badge variant={
                      health.status === 'healthy' ? 'success' :
                      health.status === 'warning' ? 'warning' : 'danger'
                    }>
                      {health.status}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold">{(health.uptime * 100).toFixed(1)}%</div>
                      <div className="text-sm text-muted-foreground">Uptime</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{health.errorRate.toFixed(2)}%</div>
                      <div className="text-sm text-muted-foreground">Error Rate</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{health.throughput}</div>
                      <div className="text-sm text-muted-foreground">Records/Hour</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{health.latency}ms</div>
                      <div className="text-sm text-muted-foreground">Avg Latency</div>
                    </div>
                  </div>

                  {health.issues.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-medium">Recent Issues</h4>
                      {health.issues.slice(0, 3).map((issue, index) => (
                        <Alert key={index} variant={issue.severity === 'high' ? 'destructive' : 'default'}>
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-medium">{issue.message}</div>
                                <div className="text-sm text-muted-foreground">
                                  {new Date(issue.timestamp).toLocaleString()}
                                </div>
                              </div>
                              <Badge variant={issue.resolved ? 'success' : 'secondary'}>
                                {issue.resolved ? 'Resolved' : 'Open'}
                              </Badge>
                            </div>
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {Object.keys(healthData).length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Shield className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium mb-2">No Health Data Available</h3>
                <p className="text-muted-foreground text-center">
                  Health monitoring data will appear here once integrations are connected and active.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Activity Logs Tab */}
        <TabsContent value="logs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Sync Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {integrations.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No integrations to show sync logs for.
                </div>
              ) : (
                <div className="space-y-4">
                  {integrations.map((integration) => (
                    <div key={integration.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium">{integration.name}</h4>
                        {getStatusBadge(integration.status)}
                      </div>

                      {integration.syncLogs.length === 0 ? (
                        <p className="text-sm text-gray-500">No sync activity yet</p>
                      ) : (
                        <div className="space-y-2">
                          {integration.syncLogs.map((log) => (
                            <div key={log.id} className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <span className={
                                  log.status === 'Completed' ? 'text-green-600' :
                                  log.status === 'Failed' ? 'text-red-600' :
                                  'text-yellow-600'
                                }>
                                  {log.status}
                                </span>
                                <span className="text-gray-600 dark:text-gray-400">
                                  {log.operation}
                                </span>
                              </div>
                              <div className="text-right">
                                <div>{new Date(log.startedAt).toLocaleDateString()}</div>
                                <div className="text-xs text-gray-500">
                                  {log.recordsProcessed} processed, {log.recordsFailed} failed
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Connect Integration Modal */}
      <Modal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
        title="Add Integration"
        size="lg"
      >
        <div className="space-y-6">
          {Object.entries(providersByCategory).map(([category, categoryProviders]) => (
            <div key={category}>
              <h4 className="font-medium text-gray-900 dark:text-white mb-3">{category}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoryProviders.map((provider) => {
                  const isConnected = integrations.some(i =>
                    i.provider === provider.id && i.status === 'Connected'
                  );

                  return (
                    <div
                      key={provider.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                        isConnected
                          ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20'
                          : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600'
                      }`}
                      onClick={() => !isConnected && handleConnect(provider)}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        {getProviderIcon(provider.id)}
                        <div>
                          <h5 className="font-medium">{provider.name}</h5>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {provider.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1 mb-3">
                        {provider.features.slice(0, 3).map((feature, index) => (
                          <Badge key={index} variant="secondary">
                            {feature}
                          </Badge>
                        ))}
                        {provider.features.length > 3 && (
                          <Badge variant="secondary">
                            +{provider.features.length - 3} more
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {provider.oauth ? 'OAuth Connection' : 'API Key Required'}
                        </span>
                        {isConnected ? (
                          <Badge variant="success">Connected</Badge>
                        ) : (
                          <Button size="sm" variant="secondary">
                            Connect
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Webhook Configuration Modal */}
      <Modal
        isOpen={showWebhookModal}
        onClose={() => setShowWebhookModal(false)}
        title="Configure Webhook"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="webhook-name">Webhook Name</Label>
            <Input
              id="webhook-name"
              placeholder="e.g., Expense Updates Webhook"
            />
          </div>

          <div>
            <Label htmlFor="webhook-url">Endpoint URL</Label>
            <Input
              id="webhook-url"
              placeholder="https://your-app.com/webhooks/expenses"
            />
          </div>

          <div>
            <Label htmlFor="webhook-secret">Secret Key</Label>
            <Input
              id="webhook-secret"
              placeholder="Webhook secret for verification"
            />
          </div>

          <div>
            <Label>Events to Monitor</Label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {[
                'expense.created',
                'expense.updated',
                'expense.approved',
                'invoice.created',
                'payment.received',
                'sync.completed'
              ].map((event) => (
                <div key={event} className="flex items-center space-x-2">
                  <Checkbox id={event} />
                  <Label htmlFor={event} className="text-sm">{event}</Label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox id="webhook-active" defaultChecked />
            <Label htmlFor="webhook-active">Active</Label>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowWebhookModal(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleCreateWebhook({
              name: 'Sample Webhook',
              url: 'https://example.com/webhook',
              events: ['expense.created'],
              secret: 'sample-secret',
              active: true
            })}>
              Create Webhook
            </Button>
          </div>
        </div>
      </Modal>

      {/* Schedule Configuration Modal */}
      <Modal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        title="Configure Sync Schedule"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="schedule-name">Schedule Name</Label>
            <Input
              id="schedule-name"
              placeholder="e.g., Daily Expense Sync"
            />
          </div>

          <div>
            <Label htmlFor="schedule-frequency">Frequency</Label>
            <Select options={['manual', 'hourly', 'daily', 'weekly', 'monthly'].map(frequency => ({ value: frequency, label: frequency }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select frequency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="manual" onSelect={() => setSelectedFrequency('manual')}>Manual Only</SelectItem>
                <SelectItem value="hourly" onSelect={() => setSelectedFrequency('hourly')}>Every Hour</SelectItem>
                <SelectItem value="daily" onSelect={() => setSelectedFrequency('daily')}>Daily</SelectItem>
                <SelectItem value="weekly" onSelect={() => setSelectedFrequency('weekly')}>Weekly</SelectItem>
                <SelectItem value="monthly" onSelect={() => setSelectedFrequency('monthly')}>Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Data Types to Sync</Label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {[
                'expenses',
                'invoices',
                'customers',
                'vendors',
                'payments',
                'projects'
              ].map((dataType) => (
                <div key={dataType} className="flex items-center space-x-2">
                  <Checkbox id={dataType} defaultChecked={dataType === 'expenses'} />
                  <Label htmlFor={dataType} className="text-sm capitalize">{dataType}</Label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="schedule-format">Export Format</Label>
            <Select options={['json', 'csv', 'excel'].map(format => ({ value: format, label: format }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="json" onSelect={() => setSelectedFormat('json')}>JSON</SelectItem>
                <SelectItem value="csv" onSelect={() => setSelectedFormat('csv')}>CSV</SelectItem>
                <SelectItem value="excel" onSelect={() => setSelectedFormat('excel')}>Excel</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox id="schedule-active" defaultChecked />
            <Label htmlFor="schedule-active">Enable Schedule</Label>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowScheduleModal(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleCreateSchedule({
              name: 'Sample Schedule',
              frequency: 'daily',
              config: {
                dataTypes: ['expenses'],
                filters: {},
                transformRules: []
              },
              status: 'active'
            })}>
              Create Schedule
            </Button>
          </div>
        </div>
      </Modal>

      {loading && <LoadingOverlay isVisible={loading}><div>Loading...</div></LoadingOverlay>}
    </div>
  );
};

export default Integrations;