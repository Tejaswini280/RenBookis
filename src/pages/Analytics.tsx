import React, { useState, useEffect } from 'react';
import { TrendingUp, Target, DollarSign, BarChart3, Activity, Zap, Plus, Download, Calendar, Clock, FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { downloadCSV } from '../utils/csv';
import { useAnalytics } from '../hooks/useAnalytics';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// Enterprise Analytics Types

interface ReportConfiguration {
  id: string;
  name: string;
  description?: string;
  config: any;
  createdAt: string;
  updatedAt: string;
}

interface ScheduledReport {
  id: string;
  reportId: string;
  frequency: string;
  recipients: string[];
  format: string;
  enabled: boolean;
  nextRun: string;
  report: ReportConfiguration;
}

export const Analytics: React.FC = () => {
  // URL-synchronized tab state
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'dashboard',
    validTabs: ['dashboard', 'forecast', 'budget', 'kpis', 'reports', 'predictions', 'scheduled', 'integrations', 'alerts'],
    tabParam: 'tab'
  });
  const {
    cashFlowForecast,
    budgetItems,
    financialKPIs,
    integrations,
    projectStats,
    departments,
    getAnalyticsStats,
    connectIntegration,
    disconnectIntegration,
    isLoading,
    anomalies
  }:any = useAnalytics();

  // Enterprise Features State
  const [enterpriseLoading, setEnterpriseLoading] = useState(false);
  const [realTimeData, setRealTimeData] = useState<any>(null);
  const [reports, setReports] = useState<ReportConfiguration[]>([]);
  const [scheduledReports, setScheduledReports] = useState<ScheduledReport[]>([]);
  const [predictions, setPredictions] = useState<any>(null);

  // Custom Report Builder State
  const [showCustomReportDialog, setShowCustomReportDialog] = useState(false);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState<string>('');
  const [customReportForm, setCustomReportForm] = useState({
    name: '',
    description: '',
    dateRange: { start: '', end: '' },
    metrics: [] as string[],
    filters: {},
    groupBy: '',
    sortBy: { field: '', order: 'desc' },
    format: 'json'
  });

  const [scheduleForm, setScheduleForm] = useState({
    frequency: 'weekly',
    recipients: [] as string[],
    format: 'pdf',
    enabled: true
  });

  // Load enterprise data
  useEffect(() => {
    loadEnterpriseData();
  }, []);

  const loadEnterpriseData = async () => {
    try {
      setEnterpriseLoading(true);
      const [
        realTimeRes,
        reportsRes,
        scheduledRes,
        predictionsRes
      ] = await Promise.all([
        api.get('/analytics/dashboard/realtime'),
        api.get('/analytics/reports'),
        api.get('/analytics/reports/scheduled'),
        api.get('/analytics/predictions')
      ]);

      setRealTimeData(realTimeRes.data);
      setReports(reportsRes.data.reports);
      setScheduledReports(scheduledRes.data.scheduledReports);
      setPredictions(predictionsRes.data);
    } catch (error) {
      console.error('Failed to load enterprise analytics data:', error);
      toast('Failed to load enterprise analytics data', 'error');
    } finally {
      setEnterpriseLoading(false);
    }
  };

  // Enterprise Feature Functions
  const handleCreateCustomReport = async () => {
    try {
      const response = await api.post('/analytics/reports/custom', customReportForm);
      setReports(prev => [response.data, ...prev]);
      setShowCustomReportDialog(false);
      setCustomReportForm({
        name: '',
        description: '',
        dateRange: { start: '', end: '' },
        metrics: [],
        filters: {},
        groupBy: '',
        sortBy: { field: '', order: 'desc' },
        format: 'json'
      });
      toast('Custom report created successfully', 'success');
    } catch (error) {
      console.error('Failed to create custom report:', error);
      toast('Failed to create custom report', 'error');
    }
  };

  const handleScheduleReport = async () => {
    try {
      await api.post('/analytics/reports/schedule', {
        reportId: selectedReport,
        ...scheduleForm
      });
      await loadEnterpriseData();
      setShowScheduleDialog(false);
      setSelectedReport('');
      setScheduleForm({
        frequency: 'weekly',
        recipients: [],
        format: 'pdf',
        enabled: true
      });
      toast('Report scheduled successfully', 'success');
    } catch (error) {
      console.error('Failed to schedule report:', error);
      toast('Failed to schedule report', 'error');
    }
  };

  const handleExportReport = async (reportId: string, format: string) => {
    try {
      const response = await api.get(`/analytics/reports/${reportId}/execute?format=${format}`);

      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast('Report exported successfully', 'success');
    } catch (error) {
      console.error('Failed to export report:', error);
      toast('Failed to export report', 'error');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };


  if (isLoading || enterpriseLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const stats = getAnalyticsStats();

  // Cash Flow Forecast Chart - using data from useAnalytics hook
  const cashFlowData = {
    labels: (cashFlowForecast || []).map((item: any) => item.month),
    datasets: [
      {
        label: 'Income',
        data: (cashFlowForecast || []).map((item: any) => item.income),
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Expenses',
        data: (cashFlowForecast || []).map((item: any) => item.expenses),
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Net Cash Flow',
        data: (cashFlowForecast || []).map((item: any) => item.net),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
      }
    ],
  };

  // Budget vs Actual Chart - using data from useAnalytics hook
  const budgetData = {
    labels: (budgetItems || []).map((item: any) => item.category),
    datasets: [
      {
        label: 'Budgeted',
        data: (budgetItems || []).map((item: any) => item.budgetedAmount),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
      },
      {
        label: 'Actual',
        data: (budgetItems || []).map((item: any) => item.actualAmount),
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
      }
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
  };

  // Project analytics chart (budget utilization)
  const projectBudgetData = {
    labels: (projectStats || []).map((p: any) => p.name),
    datasets: [
      {
        label: 'Utilization %',
        data: (projectStats || []).map((p: any) => Math.round((p.utilization || 0))),
        backgroundColor: 'rgba(99, 102, 241, 0.8)'
      }
    ]
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Enterprise Analytics</h1>
          <p className="text-muted-foreground">Advanced insights, custom reports, and predictive analytics</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={() => setShowCustomReportDialog(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Report
          </Button>
          <Button
            variant="ghost"
            onClick={() => setShowScheduleDialog(true)}
            leftIcon={<Calendar className="h-4 w-4" />}
          >
            Schedule Report
          </Button>
          <Button
            onClick={() => {
              const rows = financialKPIs.map((k: any) => ({ name: k.name, value: k.value, target: k.target, unit: k.unit, trend: k.trend, change: k.change }));
              downloadCSV(rows, 'analytics-kpis');
            }}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Export KPIs
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <Card>
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-blue-600 flex-shrink-0" />
            <div className="ml-3 min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Next Month Cash Flow</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100 break-words">
                ${Number(stats.nextMonthCashFlow || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <Target className="h-8 w-8 text-green-600 flex-shrink-0" />
            <div className="ml-3 min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Budget Variance</p>
              <p className={`text-lg sm:text-xl lg:text-2xl font-semibold break-words ${stats.budgetVariance >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                {stats.budgetVariance >= 0 ? '+' : ''}${Number(stats.budgetVariance || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <Activity className="h-8 w-8 text-purple-600 flex-shrink-0" />
            <div className="ml-3 min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Avg Monthly Revenue</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100 break-words">
                ${Number(stats.avgMonthlyRevenue || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <Zap className="h-8 w-8 text-yellow-600 flex-shrink-0" />
            <div className="ml-3 min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Integrations</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100">
                {Number(stats.connectedIntegrations || 0)}/{Number(stats.totalIntegrations || 0)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Enterprise Tabs */}
      <Tabs value={activeTab} onValueChange={(value: string) => setActiveTab(value as any)}>
        <TabsList className="grid w-full grid-cols-9">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="forecast">Forecast</TabsTrigger>
          <TabsTrigger value="budget">Budget</TabsTrigger>
          <TabsTrigger value="kpis">KPIs</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="predictions">Predictions</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Real-time Enterprise Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today's Expenses</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{realTimeData?.todayStats?.expenses || 0}</div>
                <p className="text-xs text-muted-foreground">Expenses submitted today</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today's Invoices</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{realTimeData?.todayStats?.invoices || 0}</div>
                <p className="text-xs text-muted-foreground">Invoices created today</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{realTimeData?.pendingApprovals || 0}</div>
                <p className="text-xs text-muted-foreground">Expenses awaiting approval</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{realTimeData?.activeProjects || 0}</div>
                <p className="text-xs text-muted-foreground">Currently active projects</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates from the last 24 hours</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {realTimeData?.recentActivity?.map((activity: any) => (
                  <div key={activity.id} className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <DollarSign className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">
                        {activity.description}
                      </p>
                      <p className="text-sm text-gray-500">
                        by {activity.employee} • {formatCurrency(activity.amount)}
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                        <Badge variant={activity.status === 'Approved' ? 'secondary' : 'secondary'}>
                        {activity.status}
                      </Badge>
                    </div>
                  </div>
                )) || (
                  <p className="text-sm text-muted-foreground">No recent activity</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cash Flow Forecast Tab */}
        <TabsContent value="forecast" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>6-Month Cash Flow Forecast</CardTitle>
              <CardDescription>Projected cash flow based on historical data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <Line data={cashFlowData} options={chartOptions} />
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Forecast Summary</h3>
              <div className="space-y-4">
                {(cashFlowForecast || []).slice(0, 3).map((item: any, index: number) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{item.month}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Net: ${item.net.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">${item.cumulative.toLocaleString()}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Cumulative</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Cash Flow Scenarios</h3>
              <div className="space-y-4">
                {(cashFlowForecast || []).length >= 3 && (
                  <>
                    <div className="p-4 border border-green-200 bg-green-50 rounded-lg">
                      <h4 className="font-medium text-green-900">Best Case Scenario</h4>
                      <p className="text-sm text-green-700 mt-1">Based on current trajectory</p>
                      <p className="text-lg font-bold text-green-900 mt-2">
                        ${Math.max(...cashFlowForecast.map((item: any) => item.net)).toLocaleString()} monthly
                      </p>
                    </div>
                    <div className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                      <h4 className="font-medium text-yellow-900">Current Average</h4>
                      <p className="text-sm text-yellow-700 mt-1">6-month average cash flow</p>
                      <p className="text-lg font-bold text-yellow-900 mt-2">
                        ${(cashFlowForecast.reduce((sum: number, item: any) => sum + item.net, 0) / cashFlowForecast.length).toLocaleString()} monthly
                      </p>
                    </div>
                    <div className="p-4 border border-red-200 bg-red-50 rounded-lg">
                      <h4 className="font-medium text-red-900">Conservative Scenario</h4>
                      <p className="text-sm text-red-700 mt-1">Worst month performance</p>
                      <p className="text-lg font-bold text-red-900 mt-2">
                        ${Math.min(...cashFlowForecast.map((item: any) => item.net)).toLocaleString()} monthly
                      </p>
                    </div>
                  </>
                )}
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Project Budget Utilization</h3>
              <div className="h-80">
                <Bar data={projectBudgetData} options={chartOptions} />
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Department Performance</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(departments || []).slice(0, 4).map((d: any) => (
                  <div key={d.name} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-gray-900 dark:text-gray-100">{d.name}</div>
                      <Badge variant="secondary">{d.totalEmployees} employees</Badge>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Avg Salary: ${Math.round(d.averageSalary).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Budget Analysis Tab */}
        <TabsContent value="budget" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Budget vs Actual Spending</CardTitle>
              <CardDescription>Compare planned budgets with actual expenditures</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <Bar data={budgetData} options={chartOptions} />
              </div>
            </CardContent>
          </Card>

          <Card padding="none">
            <div className="p-6 border-b border-gray-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Budget Breakdown</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
                <thead className="bg-gray-50 dark:bg-slate-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Budgeted
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actual
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Variance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      % Variance
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
                  {(budgetItems || []).map((item: any) => (
                    <tr key={item.category} className="hover:bg-gray-50 dark:hover:bg-slate-800">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                        {item.category}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        ${item.budgetedAmount?.toLocaleString() || '0'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        ${item.actualAmount?.toLocaleString() || '0'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        <span className={item.variance >= 0 ? 'text-red-600' : 'text-green-600'}>
                          {item.variance >= 0 ? '+' : ''}${item.variance?.toLocaleString() || '0'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        <Badge variant={Math.abs(item.variancePercent) > 10 ? 'danger' : 'success'}>
                          {item.variancePercent >= 0 ? '+' : ''}{item.variancePercent?.toFixed(1) || '0'}%
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Financial KPIs Tab */}
        <TabsContent value="kpis" className="space-y-6">
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {financialKPIs.map((kpi: any, index: number) => (
              <Card key={index}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">{kpi.name}</h3>
                  <div className={`flex items-center text-sm ${
                    kpi.trend === 'up' ? 'text-green-600' : 
                    kpi.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    <TrendingUp className={`h-4 w-4 mr-1 ${
                      kpi.trend === 'down' ? 'transform rotate-180' : ''
                    }`} />
                    {Math.abs(kpi.change)}%
                  </div>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {kpi.unit === '$' && '$'}{kpi.value.toLocaleString()}{kpi.unit !== '$' && kpi.unit}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Target: {kpi.unit === '$' && '$'}{kpi.target.toLocaleString()}{kpi.unit !== '$' && kpi.unit}
                    </p>
                  </div>
                  <div className="w-16 h-2 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${
                        kpi.value >= kpi.target ? 'bg-green-500' : 'bg-yellow-500'
                      }`}
                      style={{ width: `${Math.min((kpi.value / kpi.target) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">KPI Insights & Recommendations</h3>
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg">
                <h4 className="font-medium text-blue-900 dark:text-blue-100">💡 Cash Flow Optimization</h4>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                  Your cash runway is below target. Consider accelerating collections or reducing discretionary spending.
                </p>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg">
                <h4 className="font-medium text-green-900 dark:text-green-100">✅ Profit Margin Improvement</h4>
                <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                  Gross profit margin is trending upward. Great job on cost optimization!
                </p>
              </div>
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <h4 className="font-medium text-yellow-900 dark:text-yellow-100">⚠️ Customer Acquisition</h4>
                <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                  CAC is decreasing, which is positive. Monitor to ensure quality of acquired customers remains high.
                </p>
              </div>
            </div>
          </Card>
          </div>
        </TabsContent>

        {/* Reports Tab - Enterprise Feature */}
        <TabsContent value="reports" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Saved Reports</CardTitle>
              <CardDescription>Manage your custom report configurations</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report: any) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.name}</TableCell>
                      <TableCell>{report.description}</TableCell>
                      <TableCell>{new Date(report.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleExportReport(report.id, 'pdf')}
                            leftIcon={<Download className="h-3 w-3" />}
                          >
                            PDF
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleExportReport(report.id, 'csv')}
                            leftIcon={<Download className="h-3 w-3" />}
                          >
                            CSV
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

        {/* Predictions Tab - Enterprise Feature */}
        <TabsContent value="predictions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Predictive Analytics</CardTitle>
              <CardDescription>AI-powered forecasts based on historical data</CardDescription>
            </CardHeader>
            <CardContent>
              {predictions && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Expense Forecast</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {predictions.predictions.expenses.slice(0, 3).map((pred: any, index: number) => (
                          <div key={index} className="flex justify-between">
                            <span className="text-sm">{pred.month}</span>
                            <span className="text-sm font-medium">
                              {formatCurrency(pred.predicted_value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Revenue Forecast</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {predictions.predictions.invoices.slice(0, 3).map((pred: any, index: number) => (
                          <div key={index} className="flex justify-between">
                            <span className="text-sm">{pred.month}</span>
                            <span className="text-sm font-medium">
                              {formatCurrency(pred.predicted_value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Team Growth</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {predictions.predictions.employees.slice(0, 3).map((pred: any, index: number) => (
                          <div key={index} className="flex justify-between">
                            <span className="text-sm">{pred.month}</span>
                            <span className="text-sm font-medium">
                              {pred.predicted_count} employees
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scheduled Reports Tab - Enterprise Feature */}
        <TabsContent value="scheduled" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Reports</CardTitle>
              <CardDescription>Automated report delivery settings</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report Name</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Format</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scheduledReports.map((scheduled) => (
                    <TableRow key={scheduled.id}>
                      <TableCell className="font-medium">{scheduled.report.name}</TableCell>
                      <TableCell className="capitalize">{scheduled.frequency}</TableCell>
                      <TableCell className="uppercase">{scheduled.format}</TableCell>
                      <TableCell>{new Date(scheduled.nextRun).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={scheduled.enabled ? 'secondary' : 'secondary'}>
                          {scheduled.enabled ? 'Active' : 'Disabled'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Integrations Tab */}
        <TabsContent value="integrations" className="space-y-6">
        <div className="space-y-6">
          <Card>
            <div className="border-b border-gray-200 dark:border-slate-700 pb-4 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Connected Integrations</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Manage your financial data connections</p>
            </div>

            <div className="space-y-4">
              {integrations.map((integration: any) => (
                <div key={integration.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center">
                    <div className={`w-3 h-3 rounded-full mr-3 ${
                      integration.status === 'Connected' ? 'bg-green-500' :
                      integration.status === 'Error' ? 'bg-red-500' : 'bg-gray-400'
                    }`} />
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">{integration.name}</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{integration.type}</p>
                      {integration.lastSync && (
                        <p className="text-xs text-gray-500">
                          Last sync: {new Date(integration.lastSync).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Badge 
                      variant={
                        integration.status === 'Connected' ? 'success' :
                        integration.status === 'Error' ? 'danger' : 'secondary'
                      }
                    >
                      {integration.status}
                    </Badge>
                    
                    {integration.status === 'Connected' ? (
                      <Button 
                        variant="secondary" 
                        size="sm"
                        onClick={() => disconnectIntegration(integration.id)}
                      >
                        Disconnect
                      </Button>
                    ) : (
                      <Button 
                        size="sm"
                        onClick={() => connectIntegration(integration.id)}
                      >
                        Connect
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Available Integrations</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 border border-gray-200 dark:border-slate-700 rounded-lg text-center">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg mx-auto mb-3 flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <h4 className="font-medium text-gray-900 dark:text-gray-100">Xero</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Accounting software</p>
                <Button variant="secondary" size="sm" className="mt-3">
                  Coming Soon
                </Button>
              </div>
              
              <div className="p-4 border border-gray-200 dark:border-slate-700 rounded-lg text-center">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg mx-auto mb-3 flex items-center justify-center">
                  <BarChart3 className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <h4 className="font-medium text-gray-900 dark:text-gray-100">Plaid</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Bank connections</p>
                <Button variant="secondary" size="sm" className="mt-3">
                  Coming Soon
                </Button>
              </div>
              
              <div className="p-4 border border-gray-200 dark:border-slate-700 rounded-lg text-center">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg mx-auto mb-3 flex items-center justify-center">
                  <Activity className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
                <h4 className="font-medium text-gray-900 dark:text-gray-100">HubSpot</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">CRM integration</p>
                <Button variant="secondary" size="sm" className="mt-3">
                  Coming Soon
                </Button>
              </div>
            </div>
          </Card>
          </div>
        </TabsContent>

        {/* Anomalies Tab */}
        <TabsContent value="alerts" className="space-y-6">
        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Anomaly Alerts</h3>
              <Button
                variant="secondary"
                onClick={async () => {
                  try { await fetch(`${(window as any).REACT_APP_API_BASE_URL || ''}/api/analytics/anomalies/recompute`, { method: 'POST', headers: { 'X-CSRF-Token': localStorage.getItem('renbooks_csrf') || '' } as any, credentials: 'include' as any }); location.reload(); } catch {}
                }}
              >
                Recompute
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
                <thead className="bg-gray-50 dark:bg-slate-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Expense</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Reason</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
                  {anomalies.length === 0 ? (
                    <tr><td colSpan={6} className="px-6 py-10 text-center text-gray-500">No anomalies</td></tr>
                  ) : anomalies.map((a: any) => (
                    <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-slate-800">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{a.type}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{a.expenseId || '—'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{a.reason}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{(a.score ?? 0).toFixed(2)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{a.status}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        {a.status !== 'Reviewed' && (
                          <Button size="sm" variant="secondary" onClick={async () => {
                            try { await fetch(`${(window as any).REACT_APP_API_BASE_URL || ''}/api/analytics/anomalies/${a.id}/review`, { method: 'POST', headers: { 'X-CSRF-Token': localStorage.getItem('renbooks_csrf') || '' } as any, credentials: 'include' as any }); location.reload(); } catch {}
                          }}>Mark Reviewed</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        
        </TabsContent>

      {/* Custom Report Builder Dialog */}
      <Dialog open={showCustomReportDialog} onOpenChange={setShowCustomReportDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Custom Report</DialogTitle>
            <DialogDescription>
              Build a custom report with your preferred metrics and filters
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="report-name">Report Name</Label>
                <Input
                  id="report-name"
                  value={customReportForm.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomReportForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter report name"
                />
              </div>
              <div>
                <Label htmlFor="report-format">Format</Label>
                <Select
                  value={customReportForm.format}
                  onValueChange={(value: string) => setCustomReportForm(prev => ({ ...prev, format: value }))}
                  options={['json', 'csv', 'pdf'].map((format: string) => ({ value: format, label: format }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['json', 'csv', 'pdf'].map((format: string) => (
                      <SelectItem key={format} value={format}>{format}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="report-description">Description</Label>
              <Textarea
                id="report-description"
                value={customReportForm.description}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCustomReportForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe your report"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start-date">Start Date</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={customReportForm.dateRange.start}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomReportForm(prev => ({
                    ...prev,
                    dateRange: { ...prev.dateRange, start: e.target.value }
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="end-date">End Date</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={customReportForm.dateRange.end}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomReportForm(prev => ({
                    ...prev,
                    dateRange: { ...prev.dateRange, end: e.target.value }
                  }))}
                />
              </div>
            </div>

            <div>
              <Label>Metrics</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {['expenses', 'invoices', 'employees', 'projects'].map((metric) => (
                  <div key={metric} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={metric}
                      checked={customReportForm.metrics.includes(metric)}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        if (e.target.checked) {
                          setCustomReportForm(prev => ({
                            ...prev,
                            metrics: [...prev.metrics, metric]
                          }));
                        } else {
                          setCustomReportForm(prev => ({
                            ...prev,
                            metrics: prev.metrics.filter(m => m !== metric)
                          }));
                        }
                      }}
                    />
                    <Label htmlFor={metric} className="capitalize">{metric}</Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setShowCustomReportDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateCustomReport}>
                Create Report
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Schedule Report Dialog */}
      <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Report</DialogTitle>
            <DialogDescription>
              Set up automated report delivery
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="select-report">Select Report</Label>
              <Select
                value={selectedReport}
                onValueChange={setSelectedReport}
                options={reports.map(report => ({ value: report.id, label: report.name }))}
              >
              <SelectTrigger>
                  <SelectValue placeholder="Choose a report" />
                </SelectTrigger>
                <SelectContent>
                  {reports.map((report) => (
                    <SelectItem key={report.id} value={report.id}>
                      {report.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="frequency">Frequency</Label>
              <Select
                value={scheduleForm.frequency}
                onValueChange={(value: string) => setScheduleForm(prev => ({ ...prev, frequency: value }))}
                options={['daily', 'weekly', 'monthly', 'quarterly'].map((frequency: string) => ({ value: frequency, label: frequency }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['daily', 'weekly', 'monthly', 'quarterly'].map((frequency: string) => (
                  <SelectItem key={frequency} value={frequency}>{frequency}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="format">Format</Label>
              <Select
                value={scheduleForm.format}
                onValueChange={(value: string) => setScheduleForm(prev => ({ ...prev, format: value }))}
                options={['pdf', 'csv', 'json'].map((format: string) => ({ value: format, label: format }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['pdf', 'csv', 'json'].map((format: string) => (
                    <SelectItem key={format} value={format}>{format}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="recipients">Recipients (comma-separated)</Label>
              <Input
                id="recipients"
                value={scheduleForm.recipients.join(', ')}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setScheduleForm(prev => ({
                  ...prev,
                  recipients: e.target.value.split(',').map(email => email.trim()).filter(Boolean)
                }))}
                placeholder="email1@example.com, email2@example.com"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setShowScheduleDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleScheduleReport}>
                Schedule Report
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </Tabs>
    </div>
  );
};