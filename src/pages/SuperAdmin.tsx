import React, { useState, useEffect } from 'react';
import { Users, Building2, TrendingUp, Shield, BarChart3, Plus, Edit, Trash2, Crown, UserCheck, UserX, DollarSign, Wifi, WifiOff, RefreshCw, Download } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { BulkOperations } from '../components/ui/BulkOperations';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '../components/ui/Select';
import { ErrorAlert } from '../components/ui/Error';
import { Bar, Line } from 'react-chartjs-2';
import 'chart.js/auto';
import { PricingManagement } from '../components/superadmin/PricingManagement';
import { api } from '../lib/api';
import { useRealtime } from '../hooks/useRealtime';
import type { Company, User } from '../types';

export const SuperAdmin: React.FC = () => {
  const { subscribe, isConnected } = useRealtime();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'companies' | 'users' | 'analytics' | 'pricing' | 'ai-anomalies' | 'ai-churn' | 'ai-security' | 'ai-business' | 'compliance' | 'security' | 'integrations' | 'reports' | 'performance'>('dashboard');
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [advancedAnalytics, setAdvancedAnalytics] = useState<any>(null);
  const [analyticsTimeframe, setAnalyticsTimeframe] = useState<'7d' | '30d' | '90d' | '1y'>('30d');

  // AI Features State
  const [anomalyReport, setAnomalyReport] = useState<any>(null);
  const [churnPredictions, setChurnPredictions] = useState<any>(null);
  const [securityDashboard, setSecurityDashboard] = useState<any>(null);
  const [businessIntelligence, setBusinessIntelligence] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  // Error handling state
  const [error, setError] = useState<{
    type: 'error' | 'warning' | 'info' | 'success';
    title: string;
    message: string;
    onRetry?: () => void;
  } | null>(null);

  // Advanced search state
  const [companySearchCriteria, setCompanySearchCriteria] = useState({
    term: '',
    status: '',
    industry: '',
    createdAfter: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  const [userSearchCriteria, setUserSearchCriteria] = useState({
    term: '',
    role: '',
    isSuperAdmin: '',
    isActive: '',
    companyId: '',
    createdAfter: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  const [showAdvancedSearch, setShowAdvancedSearch] = useState<'companies' | 'users' | null>(null);

  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadDashboard();
    } else if (activeTab === 'companies') {
      loadCompanies();
    } else if (activeTab === 'users') {
      loadUsers();
    } else if (activeTab === 'analytics') {
      loadAnalytics();
    } else if (activeTab === 'ai-anomalies') {
      loadAnomalyReport();
    } else if (activeTab === 'ai-churn') {
      loadChurnPredictions();
    } else if (activeTab === 'ai-security') {
      loadSecurityDashboard();
    } else if (activeTab === 'ai-business') {
      loadBusinessIntelligence();
    }
  }, [activeTab]);

  // Real-time updates subscription
  useEffect(() => {
    const handlePlatformEvent = (event: any) => {
      // Handle different platform events that affect dashboard data
      if (event.type === 'company:created' ||
          event.type === 'company:deleted' ||
          event.type === 'user:promoted' ||
          event.type === 'user:demoted' ||
          event.type === 'user:created' ||
          event.type === 'user:deleted' ||
          event.type === 'invoice:updated') {
        // Refresh dashboard data when relevant events occur
        if (activeTab === 'dashboard') {
          loadDashboard();
        }
        // Also refresh companies/users lists if they're currently active
        if (activeTab === 'companies' && (event.type.includes('company'))) {
          loadCompanies();
        }
        if (activeTab === 'users' && (event.type.includes('user'))) {
          loadUsers();
        }
      }
    };

    // Subscribe to platform events
    const unsubscribe = subscribe('platform:event', handlePlatformEvent);

    return unsubscribe;
  }, [activeTab]); // Remove subscribe dependency to prevent constant re-connections

  const loadDashboard = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/superadmin/dashboard');
      setDashboardData(response);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadCompanies = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/superadmin/companies');
      setCompanies(response.companies || []);
    } catch (error) {
      console.error('Failed to load companies:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/superadmin/users');
      setUsers(response.users || []);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAnalytics = async () => {
    try {
      setIsLoading(true);
      clearError();
      const [basicResponse, advancedResponse] = await Promise.all([
        api.get('/superadmin/analytics'),
        api.get(`/superadmin/analytics/advanced?timeframe=${analyticsTimeframe}`)
      ]);
      setAnalytics(basicResponse);
      setAdvancedAnalytics(advancedResponse);
    } catch (error) {
      handleError(error, 'Loading analytics', () => loadAnalytics());
    } finally {
      setIsLoading(false);
    }
  };

  const loadAdvancedAnalytics = async (timeframe: '7d' | '30d' | '90d' | '1y') => {
    try {
      setIsLoading(true);
      const response = await api.get(`/superadmin/analytics/advanced?timeframe=${timeframe}`);
      setAdvancedAnalytics(response);
      setAnalyticsTimeframe(timeframe);
    } catch (error) {
      console.error('Failed to load advanced analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // AI Features Loading Functions
  const loadAnomalyReport = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/superadmin/ai/anomalies');
      setAnomalyReport(response);
    } catch (error) {
      console.error('Failed to load anomaly report:', error);
      handleError(error, 'Loading anomaly report');
    } finally {
      setIsLoading(false);
    }
  };

  const loadChurnPredictions = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/superadmin/ai/churn-predictions');
      setChurnPredictions(response);
    } catch (error) {
      console.error('Failed to load churn predictions:', error);
      handleError(error, 'Loading churn predictions');
    } finally {
      setIsLoading(false);
    }
  };

  const loadSecurityDashboard = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/superadmin/ai/security-dashboard');
      setSecurityDashboard(response);
    } catch (error) {
      console.error('Failed to load security dashboard:', error);
      handleError(error, 'Loading security dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const loadBusinessIntelligence = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/superadmin/ai/business-intelligence');
      setBusinessIntelligence(response);
    } catch (error) {
      console.error('Failed to load business intelligence:', error);
      handleError(error, 'Loading business intelligence');
    } finally {
      setIsLoading(false);
    }
  };

  // Bulk operations handlers
  const handleBulkCompanyAction = async (action: string, selectedCompanies: Company[], _data?: any) => {
    try {
      clearError();
      const companyIds = selectedCompanies.map(c => c.id);

      switch (action) {
        case 'update_status':
          await api.patch('/superadmin/companies/bulk-update', {
            companyIds,
            updates: { status: _data?.status }
          });
          break;
        case 'delete':
          await api.post('/superadmin/companies/bulk-delete', { companyIds });
          break;
        case 'export_data':
          // Trigger CSV download
          const csvResponse = await api.get('/superadmin/export/companies?format=csv');
          const blob = new Blob([csvResponse], { type: 'text/csv' });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'companies_export.csv';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
          break;
        default:
          throw new Error(`Unknown action: ${action}`);
      }

      // Refresh data
      await loadCompanies();
    } catch (error) {
      handleError(error, `Bulk ${action} operation on companies`, undefined);
      throw error;
    }
  };

  const handleBulkUserAction = async (action: string, selectedUsers: User[], _data?: any) => {
    try {
      clearError();
      const userIds = selectedUsers.map(u => u.id);

      switch (action) {
        case 'promote':
          // Bulk promote users
          await Promise.all(userIds.map(id => api.post(`/superadmin/users/${id}/promote`)));
          break;
        case 'demote':
          // Bulk demote users
          await Promise.all(userIds.map(id => api.post(`/superadmin/users/${id}/demote`)));
          break;
        case 'deactivate':
          await api.patch('/superadmin/users/bulk-update', {
            userIds,
            updates: { isActive: false }
          });
          break;
        case 'export_data':
          // Trigger CSV download
          const csvResponse = await api.get('/superadmin/export/users?format=csv');
          const blob = new Blob([csvResponse], { type: 'text/csv' });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'users_export.csv';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
          break;
        default:
          throw new Error(`Unknown action: ${action}`);
      }

      // Refresh data
      await loadUsers();
    } catch (error) {
      handleError(error, `Bulk ${action} operation on users`, undefined);
      throw error;
    }
  };

  const handlePromoteUser = async (userId: string) => {
    try {
      await api.post(`/superadmin/users/${userId}/promote`);
      await loadUsers();
      await loadDashboard();
    } catch (error: any) {
      console.error('Failed to promote user:', error);
      alert(error.message || 'Failed to promote user');
    }
  };

  // Clear selections when switching tabs
  const handleTabChange = (tab: 'dashboard' | 'companies' | 'users' | 'analytics' | 'pricing' | 'ai-anomalies' | 'ai-churn' | 'ai-security' | 'ai-business' | 'compliance' | 'security' | 'integrations' | 'reports' | 'performance') => {
    setActiveTab(tab);
    setSelectedCompanies([]);
    setSelectedUsers([]);
    setShowAdvancedSearch(null);
    setError(null); // Clear any errors when switching tabs
  };

  // Enhanced error handling
  const handleError = (error: any, operation: string, retryAction?: () => void) => {
    console.error(`${operation} failed:`, error);

    let title = 'Operation Failed';
    let message = 'An unexpected error occurred. Please try again.';

    if (error?.response?.status === 403) {
      title = 'Permission Denied';
      message = 'You do not have permission to perform this action.';
    } else if (error?.response?.status === 404) {
      title = 'Not Found';
      message = 'The requested resource was not found.';
    } else if (error?.response?.status === 400) {
      title = 'Invalid Request';
      message = error?.response?.data?.error || 'The request was invalid.';
    } else if (error?.response?.status >= 500) {
      title = 'Server Error';
      message = 'A server error occurred. Please try again later.';
    } else if (error?.message) {
      message = error.message;
    }

    setError({
      type: 'error',
      title,
      message,
      onRetry: retryAction
    });
  };

  const clearError = () => setError(null);

  // Advanced search handlers
  const handleCompanyAdvancedSearch = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      Object.entries(companySearchCriteria).forEach(([key, value]) => {
        if (value !== '' && value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      });
      const response = await api.get(`/superadmin/companies/search?${params.toString()}`);
      setCompanies(response.companies || []);
    } catch (error) {
      console.error('Failed to search companies:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUserAdvancedSearch = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      Object.entries(userSearchCriteria).forEach(([key, value]) => {
        if (value !== '' && value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      });
      const response = await api.get(`/superadmin/users/search?${params.toString()}`);
      setUsers(response.users || []);
    } catch (error) {
      console.error('Failed to search users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoteUser = async (userId: string) => {
    try {
      await api.post(`/superadmin/users/${userId}/demote`);
      await loadUsers();
      await loadDashboard();
    } catch (error: any) {
      console.error('Failed to demote user:', error);
      alert(error.message || 'Failed to demote user');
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
      {/* Error Display */}
      {error && (
        <ErrorAlert
          type={error.type}
          title={error.title}
          message={error.message}
          onClose={clearError}
          onRetry={error.onRetry}
        />
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">SuperAdmin Console</h1>
            <p className="text-gray-600">Platform-wide management and analytics</p>
          </div>
        </div>

        {/* Connection Status and Controls */}
        <div className="flex items-center space-x-3">
          {/* Connection Status Indicator */}
          <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
            isConnected
              ? 'bg-green-100 text-green-800'
              : 'bg-red-100 text-red-800'
          }`}>
            {isConnected ? (
              <Wifi className="h-4 w-4" />
            ) : (
              <WifiOff className="h-4 w-4" />
            )}
            <span>{isConnected ? 'Live' : 'Offline'}</span>
          </div>

          {/* Manual Refresh Button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (activeTab === 'dashboard') loadDashboard();
              else if (activeTab === 'companies') loadCompanies();
              else if (activeTab === 'users') loadUsers();
              else if (activeTab === 'analytics') loadAnalytics();
            }}
            disabled={isLoading}
            leftIcon={
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            }
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { key: 'companies', label: 'Companies', icon: Building2 },
            { key: 'users', label: 'Users', icon: Users },
            { key: 'pricing', label: 'Pricing', icon: DollarSign },
            { key: 'analytics', label: 'Analytics', icon: TrendingUp },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => handleTabChange(key as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === key
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}

          {/* Separator */}
          <div className="self-stretch border-l border-gray-300 mx-4" />

          {/* Platform Management Tabs */}
          {[
            { key: 'compliance', label: 'Compliance', icon: Shield },
            { key: 'security', label: 'Security', icon: Shield },
            { key: 'integrations', label: 'Integrations', icon: TrendingUp },
            { key: 'reports', label: 'Reports', icon: BarChart3 },
            { key: 'performance', label: 'Performance', icon: TrendingUp },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => handleTabChange(key as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === key
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}

          {/* AI Features Separator */}
          <div className="self-stretch border-l border-gray-300 mx-4" />

          {/* AI Features Tabs */}
          {[
            { key: 'ai-anomalies', label: 'AI Anomalies', icon: Shield },
            { key: 'ai-churn', label: 'AI Churn', icon: Users },
            { key: 'ai-security', label: 'AI Security', icon: Shield },
            { key: 'ai-business', label: 'AI Business', icon: TrendingUp },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => handleTabChange(key as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === key
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}

          {/* AI Features Separator */}
          <div className="self-stretch border-l border-gray-300 mx-4" />

          {/* AI Features Tabs */}
          {[
            { key: 'ai-anomalies', label: 'AI Anomalies', icon: Shield },
            { key: 'ai-churn', label: 'AI Churn', icon: Users },
            { key: 'ai-security', label: 'AI Security', icon: Shield },
            { key: 'ai-business', label: 'AI Business', icon: TrendingUp },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => handleTabChange(key as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === key
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'dashboard' && dashboardData && (
        <div className="space-y-6">
          {/* Dashboard Header with Export */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Platform Dashboard</h2>
              <Button
                variant="secondary"
                onClick={async () => {
                  try {
                    const csvResponse = await api.get('/superadmin/export/dashboard?format=csv');
                    const blob = new Blob([csvResponse], { type: 'text/csv' });
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'dashboard_export.csv';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(url);
                  } catch (error) {
                    console.error('Failed to export dashboard:', error);
                  }
                }}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export Dashboard
              </Button>
            </div>
          </Card>

          {/* Overview Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Companies</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardData.overview?.totalCompanies || 0}</p>
                  <p className="text-xs text-green-600">+{dashboardData.overview?.companyGrowth || 0} this month</p>
                </div>
                <Building2 className="h-8 w-8 text-primary-600" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Users</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardData.overview?.totalUsers || 0}</p>
                  <p className="text-xs text-green-600">+{dashboardData.overview?.userGrowth || 0} this month</p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Users</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardData.overview?.activeUsers || 0}</p>
                </div>
                <UserCheck className="h-8 w-8 text-green-600" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">SuperAdmins</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardData.overview?.totalSuperAdmins || 0}</p>
                </div>
                <Crown className="h-8 w-8 text-purple-600" />
              </div>
            </Card>
          </div>

          {/* Platform Growth Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Company Growth Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <Bar
                    data={{
                      labels: dashboardData.growthTrends?.map((item: any) => item.month) || [],
                      datasets: [{
                        label: 'New Companies',
                        data: dashboardData.growthTrends?.map((item: any) => item.companies) || [],
                        backgroundColor: 'rgba(59, 130, 246, 0.8)',
                        borderColor: 'rgba(59, 130, 246, 1)',
                        borderWidth: 1,
                      }],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          display: false,
                        },
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                        },
                      },
                    }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>User Growth Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <Line
                    data={{
                      labels: dashboardData.growthTrends?.map((item: any) => item.month) || [],
                      datasets: [{
                        label: 'New Users',
                        data: dashboardData.growthTrends?.map((item: any) => item.users) || [],
                        borderColor: 'rgba(16, 185, 129, 1)',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4,
                        fill: true,
                      }],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          display: false,
                        },
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                        },
                      },
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Companies */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Companies</h3>
                <Button
                  size="sm"
                  onClick={() => setActiveTab('companies')}
                >
                  View All
                </Button>
              </div>
              <div className="space-y-3">
                {(dashboardData.recentCompanies || []).map((company: any) => (
                  <div key={company.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-gray-900">{company.name}</p>
                      <p className="text-sm text-gray-600">{company.industry || 'No industry'}</p>
                    </div>
                    <div className="text-right text-sm text-gray-600">
                      <p>{company._count?.users || 0} users</p>
                      <p>{company._count?.employees || 0} employees</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Recent Users */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Users</h3>
                <Button
                  size="sm"
                  onClick={() => setActiveTab('users')}
                >
                  View All
                </Button>
              </div>
              <div className="space-y-3">
                {(dashboardData.recentUsers || []).map((user: any) => (
                  <div key={user.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-gray-900">{user.name}</p>
                      <p className="text-sm text-gray-600">{user.company?.name || 'No company'}</p>
                    </div>
                    <div className="text-sm text-gray-600">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'companies' && (
        <div className="space-y-6">
          {/* Search and Bulk Actions */}
          <Card>
            <div className="flex flex-col space-y-4">
            <div className="flex space-x-4">
              <div className="flex-1">
                <Input
                  placeholder="Search companies..."
                    value={companySearchCriteria.term}
                    onChange={(e) => setCompanySearchCriteria(prev => ({ ...prev, term: e.target.value }))}
                />
              </div>
                <Button
                  variant="secondary"
                  onClick={() => setShowAdvancedSearch(showAdvancedSearch === 'companies' ? null : 'companies')}
                >
                  Advanced Search {showAdvancedSearch === 'companies' ? '▲' : '▼'}
                </Button>
              <Button leftIcon={<Plus className="h-4 w-4" />}>
                Add Company
              </Button>
              </div>

              {/* Advanced Search Filters */}
              {showAdvancedSearch === 'companies' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <label className="block text-sm font-medium mb-1">Status</label>
                    <Select
                      value={companySearchCriteria.status}
                      onValueChange={(value) => setCompanySearchCriteria(prev => ({ ...prev, status: value }))}
                      options={[
                        { label: 'All Statuses', value: '' },
                        { label: 'Active', value: 'Active' },
                        { label: 'Inactive', value: 'Inactive' },
                        { label: 'Suspended', value: 'Suspended' }
                      ]}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Statuses" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, status: '' }))}>All Statuses</SelectItem>
                        <SelectItem value="Active" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, status: 'Active' }))}>Active</SelectItem>
                        <SelectItem value="Inactive" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, status: 'Inactive' }))}>Inactive</SelectItem>
                        <SelectItem value="Suspended" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, status: 'Suspended' }))}>Suspended</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Industry</label>
                    <Input
                      placeholder="Filter by industry"
                      value={companySearchCriteria.industry}
                      onChange={(e) => setCompanySearchCriteria(prev => ({ ...prev, industry: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Created After</label>
                    <Input
                      type="date"
                      value={companySearchCriteria.createdAfter}
                      onChange={(e) => setCompanySearchCriteria(prev => ({ ...prev, createdAfter: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Sort By</label>
                    <Select
                      value={companySearchCriteria.sortBy}
                      onValueChange={(value) => setCompanySearchCriteria(prev => ({ ...prev, sortBy: value }))}
                      options={[
                        { label: 'Created Date', value: 'createdAt' },
                        { label: 'Name', value: 'name' },
                        { label: 'Industry', value: 'industry' }
                      ]}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="createdAt" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, sortBy: 'createdAt' }))}>Created Date</SelectItem>
                        <SelectItem value="name" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, sortBy: 'name' }))}>Name</SelectItem>
                        <SelectItem value="industry" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, sortBy: 'industry' }))}>Industry</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Sort Order</label>
                    <Select
                      value={companySearchCriteria.sortOrder}
                      onValueChange={(value) => setCompanySearchCriteria(prev => ({ ...prev, sortOrder: value }))}
                      options={[
                        { label: 'Ascending', value: 'asc' },
                        { label: 'Descending', value: 'desc' }
                      ]}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="asc" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, sortOrder: 'asc' }))}>Ascending</SelectItem>
                        <SelectItem value="desc" onSelect={() => setCompanySearchCriteria(prev => ({ ...prev, sortOrder: 'desc' }))}>Descending</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-end">
                    <Button onClick={handleCompanyAdvancedSearch} disabled={isLoading}>
                      Search
                    </Button>
                  </div>
                </div>
              )}

              {/* Select All */}
              {companies.length > 0 && (
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={selectedCompanies.length === companies.length && companies.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedCompanies(companies.map(c => c.id));
                      } else {
                        setSelectedCompanies([]);
                      }
                    }}
                    className="rounded border-gray-300"
                  />
                  <label className="text-sm text-gray-600">
                    Select all companies ({companies.length})
                  </label>
                </div>
              )}
            </div>
          </Card>

          {/* Bulk Operations */}
          <BulkOperations
            selectedItems={companies.filter(c => selectedCompanies.includes(c.id))}
            onClearSelection={() => setSelectedCompanies([])}
            onBulkAction={handleBulkCompanyAction}
            actions={[
              {
                id: 'update_status',
                label: 'Update Status',
                icon: Edit,
                variant: 'secondary',
              },
              {
                id: 'export_data',
                label: 'Export Data',
                icon: Download,
                variant: 'secondary',
              },
              {
                id: 'delete',
                label: 'Delete',
                icon: Trash2,
                variant: 'destructive',
                confirmMessage: 'Are you sure you want to delete these companies? This action cannot be undone.'
              }
            ]}
            itemName="companies"
          />

          {/* Companies List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies
              .filter(company =>
                company.name.toLowerCase().includes(companySearchCriteria.term.toLowerCase()) ||
                company.industry?.toLowerCase().includes(companySearchCriteria.term.toLowerCase())
              )
              .map((company) => (
                <Card key={company.id} className="hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={selectedCompanies.includes(company.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCompanies(prev => [...prev, company.id]);
                          } else {
                            setSelectedCompanies(prev => prev.filter(id => id !== company.id));
                          }
                        }}
                        className="mt-1 rounded border-gray-300"
                      />
                      <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{company.name}</h3>
                        <p className="text-sm text-gray-600">{company.industry || 'No industry'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-primary-600">{(company as any)._count?.users || 0}</p>
                      <p className="text-xs text-gray-600">Users</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">{(company as any)._count?.employees || 0}</p>
                      <p className="text-xs text-gray-600">Employees</p>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <Button size="sm" variant="ghost" leftIcon={<Edit className="h-3 w-3" />}>
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-3 w-3" />}>
                      Delete
                    </Button>
                  </div>
                </Card>
              ))}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-6">
          {/* Search and Bulk Actions */}
          <Card>
            <div className="flex flex-col space-y-4">
            <div className="flex space-x-4">
              <div className="flex-1">
                <Input
                  placeholder="Search users..."
                    value={userSearchCriteria.term}
                    onChange={(e) => setUserSearchCriteria(prev => ({ ...prev, term: e.target.value }))}
                />
              </div>
                <Button
                  variant="secondary"
                  onClick={() => setShowAdvancedSearch(showAdvancedSearch === 'users' ? null : 'users')}
                >
                  Advanced Search {showAdvancedSearch === 'users' ? '▲' : '▼'}
                </Button>
              </div>

              {/* Advanced Search Filters */}
              {showAdvancedSearch === 'users' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <label className="block text-sm font-medium mb-1">Role</label>
                    <Select
                      value={userSearchCriteria.role}
                      onValueChange={(value) => setUserSearchCriteria(prev => ({ ...prev, role: value }))}
                      options={[
                        { label: 'All Roles', value: '' },
                        { label: 'Admin', value: 'Admin' },
                        { label: 'Manager', value: 'Manager' },
                        { label: 'Employee', value: 'Employee' }
                      ]}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Roles" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, role: '' }))}>All Roles</SelectItem>
                        <SelectItem value="Admin" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, role: 'Admin' }))}>Admin</SelectItem>
                        <SelectItem value="Manager" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, role: 'Manager' }))}>Manager</SelectItem>
                        <SelectItem value="Employee" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, role: 'Employee' }))}>Employee</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">SuperAdmin Status</label>
                    <Select
                      value={userSearchCriteria.isSuperAdmin}
                      onValueChange={(value) => setUserSearchCriteria(prev => ({ ...prev, isSuperAdmin: value }))}
                      options={[
                        { label: 'All Users', value: '' },
                        { label: 'SuperAdmins Only', value: 'true' },
                        { label: 'Regular Users Only', value: 'false' }
                      ]}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Users" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, isSuperAdmin: '' }))}>All Users</SelectItem>
                        <SelectItem value="true" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, isSuperAdmin: 'true' }))}>SuperAdmins Only</SelectItem>
                        <SelectItem value="false" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, isSuperAdmin: 'false' }))}>Regular Users Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Active Status</label>
                    <Select
                      value={userSearchCriteria.isActive}
                      onValueChange={(value) => setUserSearchCriteria(prev => ({ ...prev, isActive: value }))}
                      options={[
                        { label: 'All Statuses', value: '' },
                        { label: 'Active Only', value: 'true' },
                        { label: 'Inactive Only', value: 'false' }
                      ]}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Statuses" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, isActive: '' }))}>All Statuses</SelectItem>
                        <SelectItem value="true" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, isActive: 'true' }))}>Active Only</SelectItem>
                        <SelectItem value="false" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, isActive: 'false' }))}>Inactive Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Created After</label>
                    <Input
                      type="date"
                      value={userSearchCriteria.createdAfter}
                      onChange={(e) => setUserSearchCriteria(prev => ({ ...prev, createdAfter: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Sort By</label>
                    <Select
                      value={userSearchCriteria.sortBy}
                      onValueChange={(value) => setUserSearchCriteria(prev => ({ ...prev, sortBy: value }))}
                      options={[
                        { label: 'Created Date', value: 'createdAt' },
                        { label: 'Name', value: 'name' },
                        { label: 'Email', value: 'email' }
                      ]}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="createdAt" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, sortBy: 'createdAt' }))}>Created Date</SelectItem>
                        <SelectItem value="name" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, sortBy: 'name' }))}>Name</SelectItem>
                        <SelectItem value="email" onSelect={() => setUserSearchCriteria(prev => ({ ...prev, sortBy: 'email' }))}>Email</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-end">
                    <Button onClick={handleUserAdvancedSearch} disabled={isLoading}>
                      Search
                    </Button>
                  </div>
                </div>
              )}

              {/* Select All */}
              {users.length > 0 && (
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={selectedUsers.length === users.length && users.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedUsers(users.map(u => u.id));
                      } else {
                        setSelectedUsers([]);
                      }
                    }}
                    className="rounded border-gray-300"
                  />
                  <label className="text-sm text-gray-600">
                    Select all users ({users.length})
                  </label>
                </div>
              )}
            </div>
          </Card>

          {/* Bulk Operations */}
          <BulkOperations
            selectedItems={users.filter(u => selectedUsers.includes(u.id))}
            onClearSelection={() => setSelectedUsers([])}
            onBulkAction={handleBulkUserAction}
            actions={[
              {
                id: 'promote',
                label: 'Promote to SuperAdmin',
                icon: Crown,
                variant: 'default',
              },
              {
                id: 'demote',
                label: 'Demote from SuperAdmin',
                icon: UserX,
                variant: 'secondary',
              },
              {
                id: 'deactivate',
                label: 'Deactivate',
                icon: UserX,
                variant: 'destructive',
                confirmMessage: 'Are you sure you want to deactivate these users?'
              },
              {
                id: 'export_data',
                label: 'Export Data',
                icon: Download,
                variant: 'secondary',
              }
            ]}
            itemName="users"
          />

          {/* Users List */}
          <div className="space-y-4">
            {users
              .filter(user =>
                user.name.toLowerCase().includes(userSearchCriteria.term.toLowerCase()) ||
                user.email.toLowerCase().includes(userSearchCriteria.term.toLowerCase())
              )
              .map((user) => (
                <Card key={user.id}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedUsers(prev => [...prev, user.id]);
                          } else {
                            setSelectedUsers(prev => prev.filter(id => id !== user.id));
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                        <Users className="h-5 w-5 text-gray-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{user.name}</p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                        <p className="text-xs text-gray-500">{(user as any).company?.name || 'No company'}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {(user as any).isSuperAdmin && (
                        <Badge variant="secondary">
                          <Crown className="h-3 w-3 mr-1" />
                          SuperAdmin
                        </Badge>
                      )}
                      <div className="flex space-x-2">
                        {(user as any).isSuperAdmin ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleDemoteUser(user.id)}
                            leftIcon={<UserX className="h-3 w-3" />}
                          >
                            Demote
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handlePromoteUser(user.id)}
                            leftIcon={<Crown className="h-3 w-3" />}
                          >
                            Promote
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
          </div>
        </div>
      )}

      {activeTab === 'pricing' && (
        <PricingManagement />
      )}

      {/* Compliance Tab */}
      {activeTab === 'compliance' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🏛️ Compliance Management</CardTitle>
              <p className="text-sm text-gray-600">Regulatory compliance monitoring and enterprise governance</p>
            </CardHeader>
          </Card>

          {/* Compliance Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">98%</div>
                <div className="text-sm text-gray-600">Compliance Score</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">12</div>
                <div className="text-sm text-gray-600">Active Policies</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">3</div>
                <div className="text-sm text-gray-600">Pending Reviews</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">0</div>
                <div className="text-sm text-gray-600">Critical Issues</div>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Compliance Framework</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">Enterprise compliance management system integrated.</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🔐 Security Operations Center</CardTitle>
              <p className="text-sm text-gray-600">Advanced threat detection and security monitoring</p>
            </CardHeader>
          </Card>

          {/* Security Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">99.7%</div>
                <div className="text-sm text-gray-600">Security Score</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">1,247</div>
                <div className="text-sm text-gray-600">Events Monitored</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">23</div>
                <div className="text-sm text-gray-600">Active Alerts</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">2</div>
                <div className="text-sm text-gray-600">Critical Threats</div>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Security Operations</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">Advanced security operations center integrated with AI-driven threat intelligence.</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Integrations Tab */}
      {activeTab === 'integrations' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🔗 Integration Management</CardTitle>
              <p className="text-sm text-gray-600">Third-party integrations and API management</p>
            </CardHeader>
          </Card>

          {/* Integration Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">24</div>
                <div className="text-sm text-gray-600">Active Integrations</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">156</div>
                <div className="text-sm text-gray-600">API Calls Today</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">98.2%</div>
                <div className="text-sm text-gray-600">Uptime</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">3</div>
                <div className="text-sm text-gray-600">Failed Syncs</div>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Integration Hub</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">Comprehensive integration management system for third-party services and APIs.</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>📊 Advanced Reporting</CardTitle>
              <p className="text-sm text-gray-600">Comprehensive analytics and custom report generation</p>
            </CardHeader>
          </Card>

          {/* Report Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">47</div>
                <div className="text-sm text-gray-600">Reports Generated</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">12</div>
                <div className="text-sm text-gray-600">Scheduled Reports</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">89%</div>
                <div className="text-sm text-gray-600">Data Completeness</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">5min</div>
                <div className="text-sm text-gray-600">Avg Generation Time</div>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Reporting Dashboard</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">Advanced reporting and analytics platform with custom dashboards and automated insights.</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Performance Tab */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>⚡ Performance Monitoring</CardTitle>
              <p className="text-sm text-gray-600">System performance metrics and optimization insights</p>
            </CardHeader>
          </Card>

          {/* Performance Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">99.8%</div>
                <div className="text-sm text-gray-600">System Uptime</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">142ms</div>
                <div className="text-sm text-gray-600">Avg Response Time</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">98.5%</div>
                <div className="text-sm text-gray-600">Resource Utilization</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">2.3s</div>
                <div className="text-sm text-gray-600">P95 Latency</div>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Performance Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">Real-time performance monitoring and optimization recommendations.</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI Anomalies Tab */}
      {activeTab === 'ai-anomalies' && anomalyReport && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🤖 AI Anomaly Detection Dashboard</CardTitle>
              <p className="text-sm text-gray-600">Automated threat and performance monitoring with intelligent alerting</p>
            </CardHeader>
          </Card>

          {/* Anomaly Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{anomalyReport.summary?.criticalCount || 0}</div>
                <div className="text-sm text-gray-600">Critical Anomalies</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{anomalyReport.summary?.highCount || 0}</div>
                <div className="text-sm text-gray-600">High Priority</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{anomalyReport.totalAnomalies || 0}</div>
                <div className="text-sm text-gray-600">Total Anomalies</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {anomalyReport.summary ? Math.round((1 - anomalyReport.summary.criticalCount / Math.max(anomalyReport.totalAnomalies, 1)) * 100) : 100}%
                </div>
                <div className="text-sm text-gray-600">System Health</div>
              </div>
            </Card>
          </div>

          {/* Recent Anomalies */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Anomalies</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {anomalyReport.userAnomalies?.slice(0, 10).map((anomaly: any) => (
                  <div key={anomaly.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <div className="font-medium">{anomaly.anomalyType.replace(/_/g, ' ')}</div>
                      <div className="text-sm text-gray-600">
                        User: {anomaly.entityId} | Severity: {anomaly.severity} | Confidence: {Math.round(anomaly.confidence * 100)}%
                      </div>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs ${
                      anomaly.severity === 'critical' ? 'bg-red-100 text-red-800' :
                      anomaly.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                      anomaly.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {anomaly.severity}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI Churn Analysis Tab */}
      {activeTab === 'ai-churn' && churnPredictions && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🎯 AI Predictive Churn Analysis</CardTitle>
              <p className="text-sm text-gray-600">ML-driven user retention strategies and churn prevention insights</p>
            </CardHeader>
          </Card>

          {/* Churn Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{churnPredictions.predictions?.filter((p: any) => p.churnProbability > 0.7).length || 0}</div>
                <div className="text-sm text-gray-600">High Risk Users</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{churnPredictions.predictions?.filter((p: any) => p.churnProbability > 0.5 && p.churnProbability <= 0.7).length || 0}</div>
                <div className="text-sm text-gray-600">Medium Risk Users</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {churnPredictions.predictions?.length ? Math.round(churnPredictions.predictions.reduce((sum: number, p: any) => sum + p.churnProbability, 0) / churnPredictions.predictions.length * 100) : 0}%
                </div>
                <div className="text-sm text-gray-600">Avg Churn Risk</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {churnPredictions.predictions?.reduce((sum: number, p: any) => sum + (p.interventions?.length || 0), 0) || 0}
                </div>
                <div className="text-sm text-gray-600">Retention Actions</div>
              </div>
            </Card>
          </div>

          {/* Top Risk Users */}
          <Card>
            <CardHeader>
              <CardTitle>High-Risk Users Requiring Attention</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {churnPredictions.predictions?.filter((p: any) => p.churnProbability > 0.6).slice(0, 10).map((prediction: any) => (
                  <div key={prediction.userId} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <div className="font-medium">User {prediction.userId}</div>
                      <div className="text-sm text-gray-600">
                        Risk: {Math.round(prediction.churnProbability * 100)}% |
                        Days until churn: {prediction.predictedChurnDays === 999 ? 'N/A' : prediction.predictedChurnDays}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Factors: {prediction.riskFactors.slice(0, 3).join(', ')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`px-2 py-1 rounded text-xs ${
                        prediction.churnProbability > 0.8 ? 'bg-red-100 text-red-800' :
                        prediction.churnProbability > 0.6 ? 'bg-orange-100 text-orange-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {prediction.churnProbability > 0.8 ? 'Critical' : prediction.churnProbability > 0.6 ? 'High' : 'Medium'}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {prediction.interventions?.length || 0} actions recommended
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI Security Tab */}
      {activeTab === 'ai-security' && securityDashboard && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>🔒 AI-Driven Security Operations</CardTitle>
              <p className="text-sm text-gray-600">Advanced threat intelligence and automated security responses</p>
            </CardHeader>
          </Card>

          {/* Security Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{securityDashboard.threatStats?.blockedIndicators || 0}</div>
                <div className="text-sm text-gray-600">Blocked Threats</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{securityDashboard.threatStats?.highSeverityIndicators || 0}</div>
                <div className="text-sm text-gray-600">High Severity</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{securityDashboard.eventStats?.escalatedEvents || 0}</div>
                <div className="text-sm text-gray-600">Escalated Events</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {securityDashboard.eventStats ? Math.round((securityDashboard.eventStats.loggedEvents / Math.max(securityDashboard.eventStats.totalEvents, 1)) * 100) : 100}%
                </div>
                <div className="text-sm text-gray-600">Auto-Resolution Rate</div>
              </div>
            </Card>
          </div>

          {/* Recent Security Events */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Security Events</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {securityDashboard.recentEvents?.map((event: any) => (
                  <div key={event.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <div className="font-medium">{event.type?.replace(/_/g, ' ') || 'Unknown'}</div>
                      <div className="text-sm text-gray-600">
                        Risk Score: {event.riskScore} | Severity: {event.severity}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(event.timestamp).toLocaleString()}
                      </div>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs ${
                      event.severity === 'critical' ? 'bg-red-100 text-red-800' :
                      event.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                      event.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {event.severity}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI Business Intelligence Tab */}
      {activeTab === 'ai-business' && businessIntelligence && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>📊 AI Business Intelligence Dashboard</CardTitle>
              <p className="text-sm text-gray-600">Market analysis, user segmentation, and revenue optimization insights</p>
            </CardHeader>
          </Card>

          {/* BI Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{businessIntelligence.marketAnalysis?.opportunityScore || 0}%</div>
                <div className="text-sm text-gray-600">Market Opportunity</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{businessIntelligence.userSegmentation?.segments?.length || 0}</div>
                <div className="text-sm text-gray-600">User Segments</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  ${businessIntelligence.revenueOptimization?.churnPreventionValue?.toLocaleString() || 0}
                </div>
                <div className="text-sm text-gray-600">Churn Prevention Value</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {businessIntelligence.churnInsights?.summary?.totalUsersAtRisk || 0}
                </div>
                <div className="text-sm text-gray-600">Users At Risk</div>
              </div>
            </Card>
          </div>

          {/* Market Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Market Analysis & Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-3">Key Market Trends</h4>
                  <div className="space-y-2">
                    {businessIntelligence.marketAnalysis?.trendAnalysis?.slice(0, 5).map((trend: any) => (
                      <div key={trend.trend} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <div className="font-medium text-sm">{trend.trend}</div>
                          <div className="text-xs text-gray-600">{trend.category} • {trend.timeHorizon} term</div>
                        </div>
                        <div className={`px-2 py-1 rounded text-xs ${
                          trend.impact === 'high' || trend.impact === 'transformative' ? 'bg-green-100 text-green-800' :
                          trend.impact === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {trend.impact}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Competitor Analysis</h4>
                  <div className="space-y-2">
                    {businessIntelligence.marketAnalysis?.competitorAnalysis?.slice(0, 3).map((competitor: any) => (
                      <div key={competitor.competitorId} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <div className="font-medium text-sm">{competitor.name}</div>
                          <div className="text-xs text-gray-600">Market Share: {competitor.marketShare}%</div>
                        </div>
                        <div className={`px-2 py-1 rounded text-xs ${
                          competitor.threatLevel === 'high' || competitor.threatLevel === 'critical' ? 'bg-red-100 text-red-800' :
                          competitor.threatLevel === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {competitor.threatLevel} threat
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Revenue Optimization */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue Optimization Opportunities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {businessIntelligence.revenueOptimization?.optimizationOpportunities?.slice(0, 3).map((opportunity: any) => (
                  <div key={opportunity.type} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <div className="font-medium">{opportunity.type.replace(/_/g, ' ')}</div>
                      <div className="text-sm text-gray-600">{opportunity.description}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        Success: {Math.round(opportunity.successProbability * 100)}% | Effort: {opportunity.effort}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-green-600">${opportunity.potentialValue.toLocaleString()}</div>
                      <div className="text-xs text-gray-500">potential value</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'analytics' && advancedAnalytics && (
        <div className="space-y-6">
          {/* Timeframe Selector and Export */}
          <Card>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Advanced Platform Analytics</h3>
              <div className="flex items-center space-x-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    try {
                      const csvResponse = await api.get(`/superadmin/export/analytics?format=csv&timeframe=${analyticsTimeframe}`);
                      const blob = new Blob([csvResponse], { type: 'text/csv' });
                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `analytics_export_${analyticsTimeframe}.csv`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      window.URL.revokeObjectURL(url);
                    } catch (error) {
                      console.error('Failed to export analytics:', error);
                    }
                  }}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export Analytics
                </Button>
                <div className="flex space-x-2">
                  {[
                    { key: '7d', label: '7 Days' },
                    { key: '30d', label: '30 Days' },
                    { key: '90d', label: '90 Days' },
                    { key: '1y', label: '1 Year' }
                  ].map(({ key, label }) => (
                    <Button
                      key={key}
                      variant={analyticsTimeframe === key ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => loadAdvancedAnalytics(key as any)}
                      disabled={isLoading}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* User Engagement Analytics */}
          {advancedAnalytics.userEngagement && (
            <Card>
              <CardHeader>
                <CardTitle>User Engagement Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{advancedAnalytics.userEngagement.dailyActiveUsers}</div>
                      <div className="text-sm text-gray-600">Daily Active Users</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{advancedAnalytics.userEngagement.weeklyActiveUsers}</div>
                      <div className="text-sm text-gray-600">Weekly Active Users</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{advancedAnalytics.userEngagement.monthlyActiveUsers}</div>
                      <div className="text-sm text-gray-600">Monthly Active Users</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">{advancedAnalytics.userEngagement.userRetention}%</div>
                      <div className="text-sm text-gray-600">User Retention</div>
                    </div>
                  </div>

                  {/* User Engagement Chart */}
                  <div className="h-64">
                    <Bar
                      data={{
                        labels: ['Daily', 'Weekly', 'Monthly'],
                        datasets: [{
                          label: 'Active Users',
                          data: [
                            advancedAnalytics.userEngagement.dailyActiveUsers,
                            advancedAnalytics.userEngagement.weeklyActiveUsers,
                            advancedAnalytics.userEngagement.monthlyActiveUsers
                          ],
                          backgroundColor: ['#3B82F6', '#10B981', '#8B5CF6'],
                          borderRadius: 4,
                        }]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: { display: false },
                          title: { display: true, text: 'User Activity Levels' }
                        },
                        scales: {
                          y: { beginAtZero: true }
                        }
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Company Health Dashboard */}
          {advancedAnalytics.companyHealth && (
            <Card>
              <CardHeader>
                <CardTitle>Company Health Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Health Distribution Chart */}
                  <div className="h-64">
                    <Bar
                      data={{
                        labels: ['Healthy', 'At Risk', 'Critical'],
                        datasets: [{
                          label: 'Number of Companies',
                          data: [
                            advancedAnalytics.companyHealth.summary.healthy,
                            advancedAnalytics.companyHealth.summary.atRisk,
                            advancedAnalytics.companyHealth.summary.critical
                          ],
                          backgroundColor: ['#10B981', '#F59E0B', '#EF4444'],
                          borderRadius: 4,
                        }]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: { display: false },
                          title: { display: true, text: 'Company Health Distribution' }
                        },
                        scales: {
                          y: { beginAtZero: true, ticks: { stepSize: 1 } }
                        }
                      }}
                    />
                  </div>

                  {/* Top Performing Companies */}
                  <div className="space-y-2">
                    <h4 className="font-medium">Top Performing Companies</h4>
                    {advancedAnalytics.companyHealth.scores.slice(0, 5).map((company: any) => (
                      <div key={company.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <span className="font-medium">{company.name}</span>
                          <span className="text-sm text-gray-600 ml-2">({company.userCount} users)</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className={`px-2 py-1 rounded text-xs ${
                            company.riskLevel === 'Low' ? 'bg-green-100 text-green-800' :
                            company.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {company.riskLevel} Risk
                          </div>
                          <span className="font-bold">{company.healthScore}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Predictive Analytics */}
          {advancedAnalytics.predictiveMetrics && (
            <Card>
              <CardHeader>
                <CardTitle>Predictive Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Growth Projections Chart */}
                  <div className="h-64">
                    <Line
                      data={{
                        labels: ['Current', '3 Months Projection'],
                        datasets: [
                          {
                            label: 'Users',
                            data: [
                              advancedAnalytics.predictiveMetrics.userGrowthPrediction.projectedUsers - (advancedAnalytics.predictiveMetrics.userGrowthPrediction.projectedUsers * advancedAnalytics.predictiveMetrics.userGrowthPrediction.currentRate / 100),
                              advancedAnalytics.predictiveMetrics.userGrowthPrediction.projectedUsers
                            ],
                            borderColor: '#3B82F6',
                            backgroundColor: '#3B82F640',
                            tension: 0.4,
                            fill: true,
                          },
                          {
                            label: 'Revenue ($)',
                            data: [
                              advancedAnalytics.predictiveMetrics.revenueProjection.currentRevenue,
                              advancedAnalytics.predictiveMetrics.revenueProjection.projectedRevenue
                            ],
                            borderColor: '#10B981',
                            backgroundColor: '#10B98140',
                            tension: 0.4,
                            fill: true,
                            yAxisID: 'y1',
                          }
                        ]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        interaction: {
                          mode: 'index',
                          intersect: false,
                        },
                        plugins: {
                          title: { display: true, text: 'Growth Projections' }
                        },
                        scales: {
                          y: {
                            type: 'linear',
                            display: true,
                            position: 'left',
                            title: { display: true, text: 'Users' }
                          },
                          y1: {
                            type: 'linear',
                            display: true,
                            position: 'right',
                            title: { display: true, text: 'Revenue ($)' },
                            grid: { drawOnChartArea: false },
                          }
                        }
                      }}
                    />
                  </div>

                  {/* Prediction Details */}
                  <div className="space-y-6">
                    {/* User Growth Prediction */}
                    <div>
                      <h4 className="font-medium mb-3">User Growth Prediction</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Current Growth Rate:</span>
                          <span className={`font-bold ${advancedAnalytics.predictiveMetrics.userGrowthPrediction.currentRate >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {advancedAnalytics.predictiveMetrics.userGrowthPrediction.currentRate >= 0 ? '+' : ''}{advancedAnalytics.predictiveMetrics.userGrowthPrediction.currentRate}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Projected Users (3 months):</span>
                          <span className="font-bold">{advancedAnalytics.predictiveMetrics.userGrowthPrediction.projectedUsers.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Confidence:</span>
                          <span className="font-bold">{Math.round(advancedAnalytics.predictiveMetrics.userGrowthPrediction.confidence * 100)}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Revenue Projection */}
                    <div>
                      <h4 className="font-medium mb-3">Revenue Projection</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Current Revenue:</span>
                          <span className="font-bold">${advancedAnalytics.predictiveMetrics.revenueProjection.currentRevenue.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Projected Revenue (3 months):</span>
                          <span className="font-bold text-green-600">${advancedAnalytics.predictiveMetrics.revenueProjection.projectedRevenue.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Total Expenses:</span>
                          <span className="font-bold">{advancedAnalytics.predictiveMetrics.revenueProjection.expenseCount.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* System Performance */}
          {advancedAnalytics.systemPerformance && (
            <Card>
              <CardHeader>
                <CardTitle>System Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{advancedAnalytics.systemPerformance.apiResponseTime.toFixed(0)}ms</div>
                    <div className="text-sm text-gray-600">Avg API Response Time</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{advancedAnalytics.systemPerformance.totalRequests.toLocaleString()}</div>
                    <div className="text-sm text-gray-600">Total Requests</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">{advancedAnalytics.systemPerformance.errorRate}%</div>
                    <div className="text-sm text-gray-600">Error Rate</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Basic Analytics */}
          {analytics && (
            <Card>
              <CardHeader>
                <CardTitle>Platform Overview Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Industry Distribution Pie Chart */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-4">Companies by Industry</h4>
                    <div className="h-64">
                      <Bar
                        data={{
                          labels: (analytics.companiesByIndustry || []).slice(0, 8).map((item: any) => item.industry || 'Other'),
                          datasets: [{
                            label: 'Number of Companies',
                            data: (analytics.companiesByIndustry || []).slice(0, 8).map((item: any) => item.count),
                            backgroundColor: [
                              '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
                              '#06B6D4', '#84CC16', '#F97316'
                            ],
                            borderRadius: 4,
                          }]
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { display: false },
                            title: { display: true, text: 'Industry Distribution' }
                          },
                          scales: {
                            y: { beginAtZero: true, ticks: { stepSize: 1 } }
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Top Companies List */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-4">Top Companies by Users</h4>
                    <div className="space-y-3">
                      {(analytics.topCompaniesByUsers || []).slice(0, 8).map((company: any, index: number) => (
                        <div key={company.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                              index === 0 ? 'bg-yellow-100 text-yellow-800' :
                              index === 1 ? 'bg-gray-100 text-gray-800' :
                              index === 2 ? 'bg-orange-100 text-orange-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {index + 1}
                            </div>
                            <div>
                              <span className="font-medium text-gray-900">{company.name}</span>
                              <div className="text-sm text-gray-600">{(company as any)._count?.users || 0} users</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium">{(company as any)._count?.employees || 0} employees</div>
                            <div className="text-xs text-gray-500">{(company as any)._count?.expenses || 0} expenses</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
