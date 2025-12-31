import React, { useState, useMemo, useCallback, useEffect, NodeJS } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { IntegrationCard } from './IntegrationCard';
import {
  Search,
  Filter,
  Plus,
  Zap,
  TrendingUp,
  DollarSign,
  Users,
  CreditCard,
  Building2,
  BarChart3,
  Settings,
  Globe,
  Shield,
  Webhook,
  Code
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface Integration {
  id: string;
  name: string;
  description: string;
  provider: string;
  category: string;
  status: 'active' | 'inactive' | 'error' | 'pending';
  lastSyncAt?: string;
  icon?: string;
  version?: string;
  createdAt: string;
  updatedAt: string;
}

export const IntegrationManager: React.FC = () => {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [availableIntegrations, setAvailableIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [connectionErrors, setConnectionErrors] = useState<Record<string, { message: string; timestamp: Date; retryCount: number }>>({});
  const [retryTimeouts, setRetryTimeouts] = useState<Record<string, NodeJS.Timeout>>({});
  const [syncProgress, setSyncProgress] = useState<Record<string, number>>({});

  // Enhanced error handling and retry logic
  const handleConnectionError = useCallback((integrationId: string, error: string) => {
    setConnectionErrors(prev => ({
      ...prev,
      [integrationId]: {
        message: error,
        timestamp: new Date(),
        retryCount: (prev[integrationId]?.retryCount || 0) + 1
      }
    }));

    toast({
      title: "Connection Failed",
      description: `${integrations.find(i => i.id === integrationId)?.name}: ${error}`,
      variant: "error", 
    });
  }, []);

  const retryConnection = useCallback(async (integrationId: string) => {
    const integration = integrations.find(i => i.id === integrationId);
    if (!integration) return;

    const currentError = connectionErrors[integrationId];
    const retryCount = currentError?.retryCount || 0;

    if (retryCount >= 3) {
      toast({
        title: "Max Retries Exceeded",
        description: `Failed to connect to ${integration.name} after 3 attempts. Please check your credentials.`,
        variant: "error" ,
      });
      return;
    }

    setSyncProgress(prev => ({ ...prev, [integrationId]: 0 }));

    try {
      // Simulate connection attempt with progress
      for (let progress = 0; progress <= 100; progress += 20) {
        setSyncProgress(prev => ({ ...prev, [integrationId]: progress }));
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // Simulate successful connection
      setConnectionErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[integrationId];
        return newErrors;
      });

      setSyncProgress(prev => {
        const newProgress = { ...prev };
        delete newProgress[integrationId];
        return newProgress;
      });

      toast({
        title: "Connection Successful",
        description: `Successfully connected to ${integration.name}`,
      });
    } catch (error) {
      handleConnectionError(integrationId, `Retry ${retryCount + 1} failed`);
    }
  }, [connectionErrors, handleConnectionError]);

  const scheduleRetry = useCallback((integrationId: string, delayMs: number = 5000) => {
    if (retryTimeouts[integrationId]) {
      clearTimeout(retryTimeouts[integrationId]);
    }

    const timeout = setTimeout(() => {
      retryConnection(integrationId);
    }, delayMs);

    setRetryTimeouts(prev => ({ ...prev, [integrationId]: timeout }));
  }, [retryTimeouts, retryConnection]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      Object.values(retryTimeouts).forEach(timeout => clearTimeout(timeout));
    };
  }, [retryTimeouts]);

  // API calls
  const fetchIntegrations = useCallback(async () => {
    try {
      const response = await fetch('/api/integrations');
      if (response.ok) {
        const data = await response.json();
        setIntegrations(data);
      }
    } catch (error) {
      console.error('Failed to fetch integrations:', error);
    }
  }, []);

  const fetchAvailableIntegrations = useCallback(async () => {
    try {
      // This would call the backend to get available integration configurations
      // For now, we'll use static data
      setAvailableIntegrations([
        {
          provider: 'github',
          name: 'GitHub',
          description: 'Connect with GitHub for repository and project management',
          category: 'development',
          icon: 'github'
        },
        {
          provider: 'slack',
          name: 'Slack',
          description: 'Connect with Slack for team communication',
          category: 'communication',
          icon: 'slack'
        },
        {
          provider: 'jira',
          name: 'Jira',
          description: 'Connect with Atlassian Jira for issue tracking',
          category: 'project_management',
          icon: 'jira'
        }
      ]);
    } catch (error) {
      console.error('Failed to fetch available integrations:', error);
    }
  }, []);

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchIntegrations(), fetchAvailableIntegrations()]);
      setLoading(false);
    };
    loadData();
  }, [fetchIntegrations, fetchAvailableIntegrations]);

  // Combine connected and available integrations for display
  const allIntegrations = useMemo(() => {
    const connectedMap = new Map(integrations.map(i => [i.provider, i]));
    return availableIntegrations.map(available => ({
      ...available,
      ...connectedMap.get(available.provider),
      isConnected: connectedMap.has(available.provider),
      status: connectedMap.get(available.provider)?.status || 'inactive',
      lastSyncAt: connectedMap.get(available.provider)?.lastSyncAt,
    }));
  }, [integrations, availableIntegrations]);

  // Legacy mock integrations data - remove when fully migrated
  const legacyIntegrations: Integration[] = [
    // Accounting Software
    {
      id: 'quickbooks',
      name: 'QuickBooks Online',
      description: 'Sync invoices, expenses, and financial data with QuickBooks',
      category: 'Accounting',
      status: 'disconnected',
      icon: <DollarSign className="h-6 w-6" />,
      features: ['Invoice Sync', 'Expense Import', 'Chart of Accounts', 'Financial Reports'],
      setupRequired: true,
      apiEndpoint: 'https://developer.intuit.com/app/developer/qbo/docs/api/accounting'
    },
    {
      id: 'xero',
      name: 'Xero',
      description: 'Bidirectional sync with Xero accounting platform',
      category: 'Accounting',
      status: 'connected',
      lastSync: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      icon: <BarChart3 className="h-6 w-6" />,
      features: ['Bank Reconciliation', 'Invoice Management', 'Multi-currency', 'Inventory Sync'],
      setupRequired: false
    },
    {
      id: 'freshbooks',
      name: 'FreshBooks',
      description: 'Time tracking and invoicing integration',
      category: 'Accounting',
      status: 'error',
      lastSync: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      icon: <CreditCard className="h-6 w-6" />,
      features: ['Time Tracking', 'Project Management', 'Invoice Templates', 'Client Portal'],
      setupRequired: true
    },

    // Banking Integrations
    {
      id: 'plaid',
      name: 'Plaid',
      description: 'Connect bank accounts for automatic transaction import',
      category: 'Banking',
      status: 'connected',
      lastSync: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
      icon: <Building2 className="h-6 w-6" />,
      features: ['Bank Account Sync', 'Transaction Import', 'Balance Updates', 'Multi-bank Support'],
      setupRequired: false,
      apiEndpoint: 'https://plaid.com/docs/'
    },
    {
      id: 'stripe',
      name: 'Stripe',
      description: 'Payment processing and reconciliation',
      category: 'Payment',
      status: 'connected',
      lastSync: new Date(Date.now() - 15 * 60 * 1000).toISOString(), // 15 minutes ago
      icon: <CreditCard className="h-6 w-6" />,
      features: ['Payment Processing', 'Refund Management', 'Subscription Billing', 'Payout Tracking'],
      setupRequired: false,
      apiEndpoint: 'https://stripe.com/docs/api'
    },

    // CRM & Analytics
    {
      id: 'hubspot',
      name: 'HubSpot CRM',
      description: 'Customer relationship management integration',
      category: 'CRM',
      status: 'disconnected',
      icon: <Users className="h-6 w-6" />,
      features: ['Contact Sync', 'Deal Tracking', 'Email Integration', 'Lead Scoring'],
      setupRequired: true,
      apiEndpoint: 'https://developers.hubspot.com/docs/api/overview'
    },
    {
      id: 'google-analytics',
      name: 'Google Analytics',
      description: 'Website analytics and conversion tracking',
      category: 'Analytics',
      status: 'connected',
      lastSync: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
      icon: <TrendingUp className="h-6 w-6" />,
      features: ['Traffic Analysis', 'Conversion Tracking', 'E-commerce Reports', 'Custom Events'],
      setupRequired: false,
      apiEndpoint: 'https://developers.google.com/analytics/devguides/reporting'
    },

    // Payroll
    {
      id: 'gusto',
      name: 'Gusto',
      description: 'HR and payroll management platform',
      category: 'Payroll',
      status: 'disconnected',
      icon: <Users className="h-6 w-6" />,
      features: ['Employee Management', 'Payroll Processing', 'Benefits Administration', 'Compliance Reporting'],
      setupRequired: true,
      apiEndpoint: 'https://docs.gusto.com/'
    },

    // Webhooks & API
    {
      id: 'webhooks',
      name: 'Custom Webhooks',
      description: 'Real-time data synchronization via webhooks',
      category: 'Analytics',
      status: 'connected',
      lastSync: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
      icon: <Webhook className="h-6 w-6" />,
      features: ['Real-time Updates', 'Custom Events', 'Data Transformation', 'Error Handling'],
      setupRequired: false
    },
    {
      id: 'api-gateway',
      name: 'API Gateway',
      description: 'RESTful API access to all platform data',
      category: 'Analytics',
      status: 'connected',
      icon: <Code className="h-6 w-6" />,
      features: ['REST API', 'GraphQL Support', 'Rate Limiting', 'API Documentation'],
      setupRequired: false,
      apiEndpoint: '/api/v1/docs'
    }
  ];

  // Filter integrations based on search and filters
  const filteredIntegrations = useMemo(() => {
    return allIntegrations.filter(integration => {
      const matchesSearch = integration.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           integration.description.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = categoryFilter === 'all' || integration.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || integration.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [allIntegrations, searchTerm, categoryFilter, statusFilter]);

  // Group integrations by category
  const integrationsByCategory = useMemo(() => {
    const grouped = filteredIntegrations.reduce((acc, integration) => {
      if (!acc[integration.category]) {
        acc[integration.category] = [];
      }
      acc[integration.category].push(integration);
      return acc;
    }, {} as Record<string, Integration[]>);

    return grouped;
  }, [filteredIntegrations]);

  const handleConnect = async (provider: string) => {
    try {
      // Trigger OAuth flow for the integration
      const response = await fetch(`/api/integrations/oauth/${provider}`, {
        method: 'POST',
      });

      if (response.ok) {
        const data = await response.json();
        if (data.authUrl) {
          // Redirect to OAuth provider
          window.location.href = data.authUrl;
        } else {
          toast({
            title: "Integration Connected",
            description: `Successfully connected to ${provider}`,
            variant: "success",
          });
          fetchIntegrations(); // Refresh integrations list
        }
      } else {
        throw new Error('Failed to initiate OAuth flow');
      }
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: `Failed to connect to ${provider}: ${error}`,
        variant: "error",
      });
    }
  };

  const handleDisconnect = async (integrationId: string) => {
    try {
      const response = await fetch(`/api/integrations/${integrationId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: "Integration Disconnected",
          description: "Successfully disconnected from the integration.",
          variant: "success",
        });
        fetchIntegrations(); // Refresh integrations list
      } else {
        throw new Error('Failed to disconnect integration');
      }
    } catch (error) {
      toast({
        title: "Disconnect Failed",
        description: `Failed to disconnect: ${error}`,
        variant: "error",
      });
    }
  };

  const handleConfigure = (integrationId: string) => {
    const integration = integrations.find(i => i.id === integrationId);
    toast({
      title: "Configuration",
      description: `Opening configuration for ${integration?.name}`,
    });
    // In real app, this would open a configuration modal or page
  };

  const handleSync = async (integrationId: string) => {
    try {
      const response = await fetch(`/api/integrations/${integrationId}/sync`, {
        method: 'POST',
      });

      if (response.ok) {
        toast({
          title: "Sync Started",
          description: "Data synchronization has been initiated.",
          variant: "success",
        });
        // Optionally refresh integrations to show updated sync status
        setTimeout(() => fetchIntegrations(), 2000);
      } else {
        throw new Error('Failed to start sync');
      }
    } catch (error) {
      toast({
        title: "Sync Failed",
        description: `Failed to start sync: ${error}`,
        variant: "error",
      });
    }
  };

  const stats = useMemo(() => {
    const total = integrations.length + availableIntegrations.length;
    const connected = integrations.filter(i => i.status === 'active').length;
    const errors = integrations.filter(i => i.status === 'error').length;

    return { total, connected, errors };
  }, [integrations, availableIntegrations]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">API Integrations</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Connect with third-party services and expand your financial ecosystem
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Integration
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <Globe className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Integrations</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <Zap className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Connected</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.connected}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Errors</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.errors}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search integrations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="development">Development</SelectItem>
                <SelectItem value="communication">Communication</SelectItem>
                <SelectItem value="project_management">Project Management</SelectItem>
                <SelectItem value="Accounting">Accounting</SelectItem>
                <SelectItem value="Banking">Banking</SelectItem>
                <SelectItem value="Payment">Payment</SelectItem>
                <SelectItem value="CRM">CRM</SelectItem>
                <SelectItem value="Payroll">Payroll</SelectItem>
                <SelectItem value="Analytics">Analytics</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="error">Error</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Integrations Grid */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Integrations</TabsTrigger>
          {Object.keys(integrationsByCategory).map(category => (
            <TabsTrigger key={category} value={category}>
              {category} ({integrationsByCategory[category].length})
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="all" className="space-y-6">
          {Object.entries(integrationsByCategory).map(([category, categoryIntegrations]) => (
            <div key={category}>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <Shield className="h-5 w-5" />
                {category} Integrations
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categoryIntegrations.map(integration => (
                  <IntegrationCard
                    key={integration.provider}
                    integration={integration}
                    onConnect={handleConnect}
                    onDisconnect={handleDisconnect}
                    onConfigure={handleConfigure}
                    onSync={handleSync}
                    connectionError={connectionErrors[integration.id || integration.provider]}
                    syncProgress={syncProgress[integration.id || integration.provider]}
                    onRetry={retryConnection}
                  />
                ))}
              </div>
            </div>
          ))}
        </TabsContent>

        {Object.entries(integrationsByCategory).map(([category, categoryIntegrations]) => (
          <TabsContent key={category} value={category}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categoryIntegrations.map(integration => (
                <IntegrationCard
                  key={integration.provider}
                  integration={integration}
                  onConnect={handleConnect}
                  onDisconnect={handleDisconnect}
                  onConfigure={handleConfigure}
                  onSync={handleSync}
                />
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* API Documentation Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="h-5 w-5" />
            Developer Resources
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">API Documentation</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Complete API reference for custom integrations
              </p>
              <Button variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-2" />
                View Docs
              </Button>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Webhook Events</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Real-time event notifications and webhooks
              </p>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Configure
              </Button>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">SDK & Libraries</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Official SDKs for popular programming languages
              </p>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
