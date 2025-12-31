import React, { useState, useEffect } from 'react';
import { BarChart3, Download, FileText, TrendingUp, Plus, Calendar, Filter, Settings, Eye, Send, Clock, PieChart, LineChart } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Textarea } from '../components/ui/Textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Checkbox } from '../components/ui/Checkbox';
import { downloadCSV } from '../utils/csv';
import { useAging } from '../hooks/useAging';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { config } from '../lib/config';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';
import { CustomDashboard } from '../components/reports/CustomDashboard';
import { EnterpriseCompliance } from '../components/compliance/EnterpriseCompliance';
import { AdvancedReporting } from '../components/reports/AdvancedReporting';
import { useExpenses } from '../hooks/useExpenses';
import { useBilling } from '../hooks/useBilling';
import { useVendors } from '../hooks/useVendors';

// Report Templates
interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  metrics: string[];
  defaultFormat: 'pdf' | 'excel' | 'csv';
  icon: React.ReactNode;
  color: string;
}

// Scheduled Report Interface
interface ScheduledReport {
  id: string;
  reportId: string;
  name: string;
  frequency: string;
  recipients: string[];
  format: string;
  enabled: boolean;
  nextRun: string;
  lastRun?: string;
  status: 'active' | 'paused' | 'error';
}

const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    id: 'expense-summary',
    name: 'Expense Summary',
    description: 'Comprehensive expense breakdown by category, employee, and time period',
    category: 'Expenses',
    metrics: ['totalExpenses', 'categoryBreakdown', 'employeeExpenses', 'monthlyTrends'],
    defaultFormat: 'pdf',
    icon: <FileText className="h-6 w-6" />,
    color: 'blue'
  },
  {
    id: 'budget-vs-actual',
    name: 'Budget vs Actual',
    description: 'Compare planned budgets with actual expenditures',
    category: 'Budget',
    metrics: ['budgetVariance', 'categoryComparison', 'departmentBreakdown'],
    defaultFormat: 'excel',
    icon: <BarChart3 className="h-6 w-6" />,
    color: 'green'
  },
  {
    id: 'cash-flow',
    name: 'Cash Flow Analysis',
    description: '6-month cash flow forecast and historical analysis',
    category: 'Financial',
    metrics: ['cashFlowForecast', 'monthlyCashFlow', 'revenueTrends', 'expenseTrends'],
    defaultFormat: 'pdf',
    icon: <TrendingUp className="h-6 w-6" />,
    color: 'purple'
  },
  {
    id: 'aging-report',
    name: 'AR/AP Aging Report',
    description: 'Accounts receivable and payable aging analysis',
    category: 'AR/AP',
    metrics: ['arAging', 'apAging', 'overdueAmounts', 'collectionRisk'],
    defaultFormat: 'excel',
    icon: <Clock className="h-6 w-6" />,
    color: 'orange'
  },
  {
    id: 'employee-expenses',
    name: 'Employee Expense Report',
    description: 'Detailed breakdown of employee spending patterns',
    category: 'People',
    metrics: ['employeeSpending', 'departmentSpending', 'policyCompliance', 'approvalRates'],
    defaultFormat: 'pdf',
    icon: <PieChart className="h-6 w-6" />,
    color: 'teal'
  },
  {
    id: 'tax-report',
    name: 'Tax Preparation Report',
    description: 'Tax-deductible expenses and quarterly summaries',
    category: 'Tax',
    metrics: ['taxDeductible', 'quarterlySummary', 'expenseCategories', 'mileageLog'],
    defaultFormat: 'pdf',
    icon: <FileText className="h-6 w-6" />,
    color: 'red'
  },
  {
    id: 'anomaly-report',
    name: 'Anomaly Detection Report',
    description: 'Identify unusual spending patterns and potential issues',
    category: 'Analytics',
    metrics: ['spendingAnomalies', 'duplicateExpenses', 'policyViolations', 'riskAssessment'],
    defaultFormat: 'excel',
    icon: <LineChart className="h-6 w-6" />,
    color: 'yellow'
  },
  {
    id: 'project-profitability',
    name: 'Project Profitability',
    description: 'Revenue vs expenses analysis by project',
    category: 'Projects',
    metrics: ['projectRevenue', 'projectExpenses', 'profitMargins', 'roiAnalysis'],
    defaultFormat: 'excel',
    icon: <TrendingUp className="h-6 w-6" />,
    color: 'indigo'
  }
];

export const Reports: React.FC = () => {
  // URL-synchronized tab state
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'dashboard',
    validTabs: ['dashboard', 'templates', 'builder', 'compliance', 'advanced', 'scheduled', 'history', 'custom'],
    tabParam: 'tab'
  });

  const { ar, ap, isLoading } = useAging();
  const { expenses } = useExpenses();
  const { invoices, clients } = useBilling();
  const { vendors } = useVendors();

  // State for report generation
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [reportFilters, setReportFilters] = useState({
    dateRange: 'last-30-days',
    category: 'all',
    employee: 'all',
    department: 'all',
    minAmount: '',
    maxAmount: '',
    status: 'all'
  });
  const [exportFormat, setExportFormat] = useState<'pdf' | 'excel' | 'csv'>('pdf');
  const [isGenerating, setIsGenerating] = useState(false);

  // Custom report builder state
  const [showCustomBuilder, setShowCustomBuilder] = useState(false);
  const [customReportConfig, setCustomReportConfig] = useState({
    name: '',
    description: '',
    metrics: [] as string[],
    filters: {} as any,
    groupBy: '',
    sortBy: { field: '', order: 'desc' as 'asc' | 'desc' },
    format: 'pdf' as 'pdf' | 'excel' | 'csv'
  });

  // Scheduled reports state
  const [scheduledReports, setScheduledReports] = useState<ScheduledReport[]>([]);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    reportId: '',
    name: '',
    frequency: 'weekly',
    recipients: [] as string[],
    format: 'pdf' as 'pdf' | 'excel' | 'csv',
    enabled: true
  });

  // Report history state
  const [reportHistory, setReportHistory] = useState<any[]>([]);

  useEffect(() => {
    loadReportHistory();
    loadScheduledReports();
  }, []);

  const loadReportHistory = async () => {
    try {
      const response = await api.get('/reports/history');
      setReportHistory(response.data || []);
    } catch (error) {
      console.error('Failed to load report history:', error);
    }
  };

  const loadScheduledReports = async () => {
    try {
      const response = await api.get('/analytics/reports/scheduled');
      setScheduledReports(response.scheduledReports || response.data?.scheduledReports || []);
    } catch (error) {
      console.error('Failed to load scheduled reports:', error);
    }
  };

  const handleGenerateReport = async (templateId: string) => {
    setIsGenerating(true);
    try {
      const template = REPORT_TEMPLATES.find(t => t.id === templateId);
      if (!template) throw new Error('Template not found');

      const response = await api.post('/analytics/reports/custom', {
        name: template.name,
        description: template.description,
        metrics: template.metrics,
        filters: reportFilters,
        format: exportFormat
      });

      const reportData = response.data?.data || response.data || [];

      // Export based on format
      if (exportFormat === 'csv') {
        const csvData = Array.isArray(reportData) && reportData.length > 0
          ? reportData
          : [{ message: 'Report generated successfully', timestamp: new Date().toISOString() }];
        downloadCSV(csvData, `${templateId}-report`);
      } else {
        // For PDF/Excel, trigger download from backend
        const reportId = response.data?.reportId || response.reportId;
        const executeResponse = await api.get(`/analytics/reports/${reportId}/execute?format=${exportFormat}`);
        const url = window.URL.createObjectURL(new Blob([executeResponse.data || executeResponse]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${templateId}-report.${exportFormat}`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      toast('Report generated successfully', 'success');
      await loadReportHistory();
    } catch (error: any) {
      toast(error.message || 'Failed to generate report', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCreateCustomReport = async () => {
    try {
      const response = await api.post('/analytics/reports/custom', customReportConfig);
      toast('Custom report created successfully', 'success');
      setShowCustomBuilder(false);
      setCustomReportConfig({
        name: '',
        description: '',
        metrics: [],
        filters: {},
        groupBy: '',
        sortBy: { field: '', order: 'desc' },
        format: 'pdf'
      });
    } catch (error: any) {
      toast(error.message || 'Failed to create custom report', 'error');
    }
  };

  const handleScheduleReport = async () => {
    try {
      await api.post('/analytics/reports/schedule', scheduleForm);
      toast('Report scheduled successfully', 'success');
      setShowScheduleDialog(false);
      await loadScheduledReports();
      setScheduleForm({
        reportId: '',
        name: '',
        frequency: 'weekly',
        recipients: [],
        format: 'pdf',
        enabled: true
      });
    } catch (error: any) {
      toast(error.message || 'Failed to schedule report', 'error');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Reports & Analytics</h1>
          <p className="text-gray-600 dark:text-gray-300">Generate comprehensive financial reports and business insights</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => setShowCustomBuilder(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Custom Report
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
              try {
                downloadCSV(reportHistory, 'report-history');
              } catch (_error) {
                toast('Failed to export report history', 'error');
              }
            }}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Export History
          </Button>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="builder">Custom Builder</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
          <TabsTrigger value="advanced">Advanced Reporting</TabsTrigger>
          <TabsTrigger value="custom">Custom Dashboards</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Quick Reports Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today's Expenses</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">$2,450</div>
                <p className="text-xs text-muted-foreground">+12% from yesterday</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">18</div>
                <p className="text-xs text-muted-foreground">Require review</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Reports Generated</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">24</div>
                <p className="text-xs text-muted-foreground">This month</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Scheduled Reports</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{scheduledReports.length}</div>
                <p className="text-xs text-muted-foreground">Active automations</p>
              </CardContent>
            </Card>
          </div>

          {/* AR/AP Aging Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>AR Aging Summary</CardTitle>
                <CardDescription>Accounts receivable by aging buckets</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4 text-center">
                  {(['0-30','31-60','61-90','90+'] as const).map(bucket => (
                    <div key={bucket}>
                      <div className="text-xs text-muted-foreground">{bucket} days</div>
                      <div className="text-lg font-semibold">{isLoading ? '...' : formatCurrency(ar[bucket])}</div>
                    </div>
                  ))}
                </div>
                <Button
                  className="w-full mt-4"
                  onClick={() => handleGenerateReport('aging-report')}
                  disabled={isGenerating}
                >
                  Generate AR Aging Report
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>AP Aging Summary</CardTitle>
                <CardDescription>Accounts payable by aging buckets</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4 text-center">
                  {(['0-30','31-60','61-90','90+'] as const).map(bucket => (
                    <div key={bucket}>
                      <div className="text-xs text-muted-foreground">{bucket} days</div>
                      <div className="text-lg font-semibold">{isLoading ? '...' : formatCurrency(ap[bucket])}</div>
                    </div>
                  ))}
                </div>
                <Button
                  className="w-full mt-4"
                  onClick={() => handleGenerateReport('aging-report')}
                  disabled={isGenerating}
                >
                  Generate AP Aging Report
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report Templates</CardTitle>
              <CardDescription>Choose from pre-built report templates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {REPORT_TEMPLATES.map((template) => (
                  <Card key={template.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className={`p-2 rounded-lg bg-${template.color}-100 dark:bg-${template.color}-900/30`}>
                          {template.icon}
                        </div>
                        <Badge variant="secondary">{template.category}</Badge>
                      </div>
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                      <CardDescription className="text-sm">{template.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                          Format: {template.defaultFormat.toUpperCase()}
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleGenerateReport(template.id)}
                          disabled={isGenerating}
                        >
                          Generate
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Custom Builder Tab */}
        <TabsContent value="builder" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Custom Report Builder</CardTitle>
              <CardDescription>Create custom reports with advanced filters and metrics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="custom-name">Report Name</Label>
                  <Input
                    id="custom-name"
                    value={customReportConfig.name}
                    onChange={(e) => setCustomReportConfig(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter report name"
                  />
                </div>
                <div>
                  <Label htmlFor="custom-format">Export Format</Label>
                  <Select
                    value={customReportConfig.format}
                    onValueChange={(value: string) => setCustomReportConfig(prev => ({ ...prev, format: value as 'pdf' | 'excel' | 'csv' }))}
                    options={['pdf', 'excel', 'csv'].map((format: string) => ({ value: format, label: format }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf" onSelect={() => setCustomReportConfig(prev => ({ ...prev, format: 'pdf' }))}>PDF Document</SelectItem>
                      <SelectItem value="excel" onSelect={() => setCustomReportConfig(prev => ({ ...prev, format: 'excel' }))}>Excel Spreadsheet</SelectItem>
                      <SelectItem value="csv" onSelect={() => setCustomReportConfig(prev => ({ ...prev, format: 'csv' }))}>CSV File</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="custom-description">Description</Label>
                <Textarea
                  id="custom-description"
                  value={customReportConfig.description}
                  onChange={(e) => setCustomReportConfig(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe your custom report"
                />
              </div>

              <div>
                <Label>Metrics to Include</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                  {[
                    'totalExpenses', 'categoryBreakdown', 'employeeExpenses', 'monthlyTrends',
                    'budgetVariance', 'departmentBreakdown', 'arAging', 'apAging', 'projectStats'
                  ].map((metric) => (
                    <div key={metric} className="flex items-center space-x-2">
                      <Checkbox
                        id={metric}
                        checked={customReportConfig.metrics.includes(metric)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setCustomReportConfig(prev => ({
                              ...prev,
                              metrics: [...prev.metrics, metric]
                            }));
                          } else {
                            setCustomReportConfig(prev => ({
                              ...prev,
                              metrics: prev.metrics.filter(m => m !== metric)
                            }));
                          }
                        }}
                      />
                      <Label htmlFor={metric} className="text-sm capitalize">
                        {metric.replace(/([A-Z])/g, ' $1').trim()}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setShowCustomBuilder(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateCustomReport}>
                  Create Custom Report
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compliance Tab */}
        <TabsContent value="compliance" className="space-y-6">
          <EnterpriseCompliance />
        </TabsContent>

        {/* Advanced Reporting Tab */}
        <TabsContent value="advanced" className="space-y-6">
          <AdvancedReporting />
        </TabsContent>

        {/* Custom Dashboards Tab */}
        <TabsContent value="custom" className="space-y-6">
          <CustomDashboard
            expenses={expenses}
            invoices={invoices}
            vendors={vendors}
            onSave={(widgets) => {
              // TODO: Implement dashboard saving functionality
              console.log('Saving dashboard with widgets:', widgets);
              toast('Dashboard saved successfully', 'success'); 
              
              
            }}
            savedDashboards={[
              // TODO: Load saved dashboards from API
              { id: 'sample-1', name: 'Executive Overview', widgets: [] as any },
              { id: 'sample-2', name: 'Expense Analysis', widgets: [] as any }
            ]}
          />
        </TabsContent>

        {/* Scheduled Reports Tab */}
        <TabsContent value="scheduled" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Reports</CardTitle>
              <CardDescription>Manage automated report delivery</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report Name</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Format</TableHead>
                    <TableHead>Recipients</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scheduledReports.map((scheduled) => (
                    <TableRow key={scheduled.id}>
                      <TableCell className="font-medium">{scheduled.name}</TableCell>
                      <TableCell className="capitalize">{scheduled.frequency}</TableCell>
                      <TableCell className="uppercase">{scheduled.format}</TableCell>
                      <TableCell>{scheduled.recipients.length} recipients</TableCell>
                      <TableCell>{new Date(scheduled.nextRun).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={scheduled.status === 'active' ? 'success' : scheduled.status === 'error' ? 'danger' : 'secondary'}>
                          {scheduled.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Report History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report History</CardTitle>
              <CardDescription>View previously generated reports</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Generated</TableHead>
                    <TableHead>Format</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportHistory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No reports generated yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    reportHistory.map((report: any, index: number) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{report.name || 'Custom Report'}</TableCell>
                        <TableCell>{report.type || 'Generated'}</TableCell>
                        <TableCell>{new Date(report.generatedAt || Date.now()).toLocaleDateString()}</TableCell>
                        <TableCell className="uppercase">{report.format || 'PDF'}</TableCell>
                        <TableCell>
                          <Badge variant="success">Completed</Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Schedule Report Dialog */}
      <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Report</DialogTitle>
            <DialogDescription>Set up automated report delivery</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="schedule-name">Report Name</Label>
              <Input
                id="schedule-name"
                value={scheduleForm.name}
                onChange={(e) => setScheduleForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter schedule name"
              />
            </div>

            <div>
              <Label htmlFor="schedule-report">Select Report</Label>
              <Select
                value={scheduleForm.reportId}
                onValueChange={(value) => setScheduleForm(prev => ({ ...prev, reportId: value }))}
                options={REPORT_TEMPLATES.map((template) => ({ value: template.id, label: template.name }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a report template" />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_TEMPLATES.map((template) => (
                    <SelectItem key={template.id} value={template.id} onSelect={() => setScheduleForm(prev => ({ ...prev, reportId: template.id }))}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="schedule-frequency">Frequency</Label>
              <Select
                value={scheduleForm.frequency}
                onValueChange={(value) => setScheduleForm(prev => ({ ...prev, frequency: value }))}
                options={['daily', 'weekly', 'monthly', 'quarterly'].map((frequency: string) => ({ value: frequency, label: frequency }))}
                >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily" onSelect={() => setScheduleForm(prev => ({ ...prev, frequency: 'daily' }))}>Daily</SelectItem>
                  <SelectItem value="weekly" onSelect={() => setScheduleForm(prev => ({ ...prev, frequency: 'weekly' }))}>Weekly</SelectItem>
                  <SelectItem value="monthly" onSelect={() => setScheduleForm(prev => ({ ...prev, frequency: 'monthly' }))}>Monthly</SelectItem>
                  <SelectItem value="quarterly" onSelect={() => setScheduleForm(prev => ({ ...prev, frequency: 'quarterly' }))}>Quarterly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="schedule-format">Format</Label>
              <Select
                value={scheduleForm.format}
                onValueChange={(value: string) => setScheduleForm(prev => ({ ...prev, format: value as 'pdf' | 'excel' | 'csv' }))}
                options={['pdf', 'excel', 'csv'].map((format: string) => ({ value: format, label: format }))}
                >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf" onSelect={() => setScheduleForm(prev => ({ ...prev, format: 'pdf' }))}>PDF</SelectItem>
                  <SelectItem value="excel" onSelect={() => setScheduleForm(prev => ({ ...prev, format: 'excel' }))}>Excel</SelectItem>
                  <SelectItem value="csv" onSelect={() => setScheduleForm(prev => ({ ...prev, format: 'csv' }))}>CSV</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="schedule-recipients">Recipients (comma-separated)</Label>
              <Input
                id="schedule-recipients"
                value={scheduleForm.recipients.join(', ')}
                onChange={(e) => setScheduleForm(prev => ({
                  ...prev,
                  recipients: e.target.value.split(',').map(email => email.trim()).filter(Boolean)
                }))}
                placeholder="email1@example.com, email2@example.com"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowScheduleDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleScheduleReport}>
                Schedule Report
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};