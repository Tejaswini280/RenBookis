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
  Repeat,
  Plus,
  Calendar,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  Settings,
  BarChart3,
  PieChart,
  Target,
  Bell,
  Pause,
  Play,
  Edit,
  Trash2,
  Copy,
  Filter,
  Search,
  Download,
  Upload,
  Zap,
  Calculator,
  Users,
  Building,
  CreditCard,
  Receipt,
  FileText,
  Eye,
  EyeOff
} from 'lucide-react';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';

interface RecurringExpenseTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  subcategory?: string;
  amount: number;
  currency: string;
  frequency: 'daily' | 'weekly' | 'bi-weekly' | 'monthly' | 'quarterly' | 'semi-annually' | 'annually' | 'custom';
  customInterval?: number; // days
  startDate: string;
  endDate?: string;
  nextRunDate: string;
  lastRunDate?: string;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  autoApprove: boolean;
  approvalThreshold?: number;
  vendorId?: string;
  projectId?: string;
  departmentId?: string;
  tags: string[];
  notes?: string;
  budgetCategory?: string;
  budgetLimit?: number;
  notificationSettings: {
    email: boolean;
    inApp: boolean;
    daysBefore: number;
  };
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  totalInstances: number;
  totalAmount: number;
}

interface RecurringExpenseInstance {
  id: string;
  templateId: string;
  scheduledDate: string;
  actualDate?: string;
  amount: number;
  currency: string;
  status: 'scheduled' | 'pending' | 'approved' | 'paid' | 'overdue' | 'cancelled' | 'failed';
  expenseId?: string;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  remindersSent: number;
  lastReminderDate?: string;
}

interface RecurringExpenseAnalytics {
  totalTemplates: number;
  activeTemplates: number;
  totalMonthlySpend: number;
  upcomingThisMonth: number;
  overdueCount: number;
  savingsPotential: number;
  categoryBreakdown: Array<{
    category: string;
    amount: number;
    count: number;
  }>;
  vendorBreakdown: Array<{
    vendor: string;
    amount: number;
    count: number;
  }>;
}

export const RecurringExpenses: React.FC = () => {
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'templates',
    validTabs: ['templates', 'instances', 'analytics', 'automation', 'settings'],
    tabParam: 'tab'
  });

  // State management
  const [templates, setTemplates] = useState<RecurringExpenseTemplate[]>([]);
  const [instances, setInstances] = useState<RecurringExpenseInstance[]>([]);
  const [analytics, setAnalytics] = useState<RecurringExpenseAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  // Modal states
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [showEditTemplate, setShowEditTemplate] = useState(false);
  const [showAutomationSettings, setShowAutomationSettings] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<RecurringExpenseTemplate | null>(null);

  // Filters and search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [frequencyFilter, setFrequencyFilter] = useState<string>('all');

  // Form states
  const [defaultCurrency, setDefaultCurrency] = useState('USD');
  const [fiscalYearStart, setFiscalYearStart] = useState('1');
  const [enableNotifications, setEnableNotifications] = useState(true);
  const [includeInBudget, setIncludeInBudget] = useState(true);
  const [requireApproval, setRequireApproval] = useState(false);
  const [templateForm, setTemplateForm] = useState<Partial<RecurringExpenseTemplate>>({
    name: '',
    description: '',
    category: '',
    amount: 0,
    currency: 'USD',
    frequency: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
    status: 'active',
    autoApprove: false,
    tags: [],
    notificationSettings: {
      email: true,
      inApp: true,
      daysBefore: 3
    }
  });

  const [automationSettings, setAutomationSettings] = useState({
    autoCreateExpenses: true,
    autoSendReminders: true,
    defaultApprovalThreshold: 500,
    budgetAlerts: true,
    duplicateDetection: true,
    vendorValidation: true,
    categoryEnforcement: false
  });

  useEffect(() => {
    loadRecurringExpenses();
  }, []);

  const loadRecurringExpenses = async () => {
    setLoading(true);
    try {
      const [
        templatesRes,
        instancesRes,
        analyticsRes
      ] = await Promise.all([
        api.get('/recurring/templates'),
        api.get('/recurring/instances'),
        api.get('/recurring/analytics')
      ]);

      setTemplates(templatesRes.data.templates || []);
      setInstances(instancesRes.data.instances || []);
      setAnalytics(analyticsRes.data.analytics);
    } catch (error: any) {
      toast(error.message || 'Failed to load recurring expenses', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = async () => {
    try {
      await api.post('/recurring/templates', templateForm);
      await loadRecurringExpenses();
      setShowCreateTemplate(false);
      resetTemplateForm();
      toast('Recurring expense template created successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to create template', 'error');
    }
  };

  const handleUpdateTemplate = async () => {
    if (!selectedTemplate) return;
    try {
      await api.patch(`/recurring/templates/${selectedTemplate.id}`, templateForm);
      await loadRecurringExpenses();
      setShowEditTemplate(false);
      setSelectedTemplate(null);
      resetTemplateForm();
      toast('Template updated successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to update template', 'error');
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!confirm('Are you sure you want to delete this template? This will not delete existing expense instances.')) return;
    try {
      await api.delete(`/recurring/templates/${templateId}`);
      await loadRecurringExpenses();
      toast('Template deleted successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to delete template', 'error');
    }
  };

  const handleToggleTemplateStatus = async (templateId: string, newStatus: 'active' | 'paused') => {
    try {
      await api.patch(`/recurring/templates/${templateId}/status`, { status: newStatus });
      await loadRecurringExpenses();
      toast(`Template ${newStatus === 'active' ? 'activated' : 'paused'} successfully`, 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to update template status', 'error');
    }
  };

  const handleUpdateAutomationSettings = async () => {
    try {
      await api.patch('/recurring/automation-settings', automationSettings);
      toast('Automation settings updated successfully', 'success');
      setShowAutomationSettings(false);
    } catch (error: any) {
      toast(error.message || 'Failed to update automation settings', 'error');
    }
  };

  const resetTemplateForm = () => {
    setTemplateForm({
      name: '',
      description: '',
      category: '',
      amount: 0,
      currency: 'USD',
      frequency: 'monthly',
      startDate: new Date().toISOString().split('T')[0],
      status: 'active',
      autoApprove: false,
      tags: [],
      notificationSettings: {
        email: true,
        inApp: true,
        daysBefore: 3
      }
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { variant: 'success' as const, label: 'Active', icon: Play },
      paused: { variant: 'warning' as const, label: 'Paused', icon: Pause },
      completed: { variant: 'secondary' as const, label: 'Completed', icon: CheckCircle },
      cancelled: { variant: 'danger' as const, label: 'Cancelled', icon: Trash2 },
      scheduled: { variant: 'secondary' as const, label: 'Scheduled', icon: Clock },
      pending: { variant: 'warning' as const, label: 'Pending', icon: Clock },
      approved: { variant: 'success' as const, label: 'Approved', icon: CheckCircle },
      paid: { variant: 'success' as const, label: 'Paid', icon: CheckCircle },
      overdue: { variant: 'danger' as const, label: 'Overdue', icon: AlertTriangle },
      failed: { variant: 'danger' as const, label: 'Failed', icon: AlertTriangle }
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

  const getFrequencyLabel = (frequency: string, customInterval?: number) => {
    const labels = {
      daily: 'Daily',
      weekly: 'Weekly',
      'bi-weekly': 'Bi-Weekly',
      monthly: 'Monthly',
      quarterly: 'Quarterly',
      'semi-annually': 'Semi-Annually',
      annually: 'Annually',
      custom: `Every ${customInterval} days`
    };
    return labels[frequency as keyof typeof labels] || frequency;
  };

  const filteredTemplates = templates.filter(template => {
    if (searchQuery && !template.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !template.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (statusFilter !== 'all' && template.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && template.category !== categoryFilter) return false;
    if (frequencyFilter !== 'all' && template.frequency !== frequencyFilter) return false;
    return true;
  });

  const upcomingInstances = instances.filter(instance =>
    instance.status === 'scheduled' &&
    new Date(instance.scheduledDate) > new Date() &&
    new Date(instance.scheduledDate) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // Next 30 days
  );

  const overdueInstances = instances.filter(instance =>
    instance.status === 'scheduled' &&
    new Date(instance.scheduledDate) < new Date() &&
    instance.status !== 'scheduled'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Recurring Expenses</h1>
          <p className="text-gray-600 dark:text-gray-300">Automate recurring bills, subscriptions, and regular expenses</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowAutomationSettings(true)}
            leftIcon={<Settings className="h-4 w-4" />}
          >
            Automation
          </Button>
          <Button
            onClick={() => setShowCreateTemplate(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New Template
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Templates</CardTitle>
            <Repeat className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{templates.filter(t => t.status === 'active').length}</div>
            <p className="text-xs text-muted-foreground">
              of {templates.length} total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Spend</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(analytics?.totalMonthlySpend || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              recurring expenses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming (30 days)</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingInstances.length}</div>
            <p className="text-xs text-muted-foreground">
              scheduled instances
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{overdueInstances.length}</div>
            <p className="text-xs text-muted-foreground">
              need attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Savings Potential</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(analytics?.savingsPotential || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              optimization opportunities
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="templates">Templates ({templates.length})</TabsTrigger>
          <TabsTrigger value="instances">Instances ({instances.length})</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="automation">Automation</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="search">Search Templates</Label>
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
                  <Label htmlFor="status-filter">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" onSelect={() => setStatusFilter('all')}>All Statuses</SelectItem>
                      <SelectItem value="active" onSelect={() => setStatusFilter('active')}>Active</SelectItem>
                      <SelectItem value="paused" onSelect={() => setStatusFilter('paused')}>Paused</SelectItem>
                      <SelectItem value="completed" onSelect={() => setStatusFilter('completed')}>Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="category-filter">Category</Label>
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" onSelect={() => setCategoryFilter('all')}>All Categories</SelectItem>
                      <SelectItem value="Software" onSelect={() => setCategoryFilter('Software')}>Software</SelectItem>
                      <SelectItem value="Utilities" onSelect={() => setCategoryFilter('Utilities')}>Utilities</SelectItem>
                      <SelectItem value="Rent" onSelect={() => setCategoryFilter('Rent')}>Rent</SelectItem>
                      <SelectItem value="Insurance" onSelect={() => setCategoryFilter('Insurance')}>Insurance</SelectItem>
                      <SelectItem value="Marketing" onSelect={() => setCategoryFilter('Marketing')}>Marketing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="frequency-filter">Frequency</Label>
                  <Select value={frequencyFilter} onValueChange={setFrequencyFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" onSelect={() => setFrequencyFilter('all')}>All Frequencies</SelectItem>
                      <SelectItem value="daily" onSelect={() => setFrequencyFilter('daily')}>Daily</SelectItem>
                      <SelectItem value="weekly" onSelect={() => setFrequencyFilter('weekly')}>Weekly</SelectItem>
                      <SelectItem value="monthly" onSelect={() => setFrequencyFilter('monthly')}>Monthly</SelectItem>
                      <SelectItem value="quarterly" onSelect={() => setFrequencyFilter('quarterly')}>Quarterly</SelectItem>
                      <SelectItem value="annually" onSelect={() => setFrequencyFilter('annually')}>Annually</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Templates Table */}
          <Card>
            <CardHeader>
              <CardTitle>Recurring Expense Templates</CardTitle>
              <CardDescription>Manage automated expense templates and schedules</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Template</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Auto-Approve</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTemplates.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{template.name}</div>
                          <div className="text-sm text-muted-foreground">{template.category}</div>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(template.amount, template.currency)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {getFrequencyLabel(template.frequency, template.customInterval)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(template.nextRunDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{getStatusBadge(template.status)}</TableCell>
                      <TableCell>
                        {template.autoApprove ? (
                          <Badge variant="success" >
                            <CheckCircle className="h-3 w-3" />
                            Yes
                          </Badge>
                        ) : (
                          <Badge variant="secondary" >Manual</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedTemplate(template);
                              setTemplateForm(template);
                              setShowEditTemplate(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleTemplateStatus(
                              template.id,
                              template.status === 'active' ? 'paused' : 'active'
                            )}
                          >
                            {template.status === 'active' ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteTemplate(template.id)}
                          >
                            <Trash2 className="h-4 w-4" />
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

        {/* Instances Tab */}
        <TabsContent value="instances" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recurring Expense Instances</CardTitle>
              <CardDescription>Track individual expense instances and their status</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Template</TableHead>
                    <TableHead>Scheduled Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Approval</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {instances.slice(0, 100).map((instance) => {
                    const template = templates.find(t => t.id === instance.templateId);
                    return (
                      <TableRow key={instance.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{template?.name || 'Unknown'}</div>
                            <div className="text-sm text-muted-foreground">{template?.category}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {new Date(instance.scheduledDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(instance.amount, instance.currency)}
                        </TableCell>
                        <TableCell>{getStatusBadge(instance.status)}</TableCell>
                        <TableCell>
                          {instance.approvalStatus && getStatusBadge(instance.approvalStatus)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            {instance.status === 'scheduled' && (
                              <Button variant="ghost" size="sm">
                                <CheckCircle className="h-4 w-4" />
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

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Spending by Category
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics?.categoryBreakdown.slice(0, 5).map((item) => (
                    <div key={item.category} className="flex items-center justify-between">
                      <span className="text-sm">{item.category}</span>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(item.amount)}</div>
                        <div className="text-xs text-muted-foreground">{item.count} instances</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Vendor Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Top Vendors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics?.vendorBreakdown.slice(0, 5).map((item) => (
                    <div key={item.vendor} className="flex items-center justify-between">
                      <span className="text-sm">{item.vendor}</span>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(item.amount)}</div>
                        <div className="text-xs text-muted-foreground">{item.count} payments</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Optimization Suggestions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Optimization Opportunities
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Alert>
                  <Zap className="h-4 w-4" />
                  <AlertDescription>
                    Enable auto-approval for recurring expenses under $100 to save {formatCurrency(240)} annually in approval time.
                  </AlertDescription>
                </Alert>
                <Alert>
                  <Calculator className="h-4 w-4" />
                  <AlertDescription>
                    Consolidate 3 similar software subscriptions to save {formatCurrency(150)} monthly.
                  </AlertDescription>
                </Alert>
                <Alert>
                  <TrendingUp className="h-4 w-4" />
                  <AlertDescription>
                    Negotiate better rates with top vendor saving {formatCurrency(500)} quarterly.
                  </AlertDescription>
                </Alert>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Automation Tab */}
        <TabsContent value="automation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Automation Rules</CardTitle>
              <CardDescription>Configure automated expense creation and approval workflows</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Expense Creation</h4>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Auto-create expenses</Label>
                      <p className="text-sm text-muted-foreground">Automatically create expense records from templates</p>
                    </div>
                    <Checkbox
                      checked={automationSettings.autoCreateExpenses}
                      onCheckedChange={(checked) =>
                        setAutomationSettings(prev => ({ ...prev, autoCreateExpenses: checked as boolean }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Send reminders</Label>
                      <p className="text-sm text-muted-foreground">Email and in-app notifications before due dates</p>
                    </div>
                    <Checkbox
                      checked={automationSettings.autoSendReminders}
                      onCheckedChange={(checked) =>
                        setAutomationSettings(prev => ({ ...prev, autoSendReminders: checked as boolean }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Budget alerts</Label>
                      <p className="text-sm text-muted-foreground">Notify when approaching budget limits</p>
                    </div>
                    <Checkbox
                      checked={automationSettings.budgetAlerts}
                      onCheckedChange={(checked) =>
                        setAutomationSettings(prev => ({ ...prev, budgetAlerts: checked as boolean }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium">Validation & Compliance</h4>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Duplicate detection</Label>
                      <p className="text-sm text-muted-foreground">Prevent duplicate expense creation</p>
                    </div>
                    <Checkbox
                      checked={automationSettings.duplicateDetection}
                      onCheckedChange={(checked) =>
                        setAutomationSettings(prev => ({ ...prev, duplicateDetection: checked as boolean }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Vendor validation</Label>
                      <p className="text-sm text-muted-foreground">Validate vendor information automatically</p>
                    </div>
                    <Checkbox
                      checked={automationSettings.vendorValidation}
                      onCheckedChange={(checked) =>
                        setAutomationSettings(prev => ({ ...prev, vendorValidation: checked as boolean }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Category enforcement</Label>
                      <p className="text-sm text-muted-foreground">Require proper expense categorization</p>
                    </div>
                    <Checkbox
                      checked={automationSettings.categoryEnforcement}
                      onCheckedChange={(checked) =>
                        setAutomationSettings(prev => ({ ...prev, categoryEnforcement: checked as boolean }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="approval-threshold">Default Approval Threshold</Label>
                <Input
                  id="approval-threshold"
                  type="number"
                  value={automationSettings.defaultApprovalThreshold}
                  onChange={(e) =>
                    setAutomationSettings(prev => ({
                      ...prev,
                      defaultApprovalThreshold: Number(e.target.value)
                    }))
                  }
                  className="max-w-xs"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Expenses below this amount will auto-approve
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recurring Expenses Settings</CardTitle>
              <CardDescription>Configure global settings for recurring expenses</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="default-currency">Default Currency</Label>
                  <Select defaultValue="USD">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD" onSelect={() => setDefaultCurrency('USD')}>USD - US Dollar</SelectItem>
                      <SelectItem value="EUR" onSelect={() => setDefaultCurrency('EUR')}>EUR - Euro</SelectItem>
                      <SelectItem value="GBP" onSelect={() => setDefaultCurrency('GBP')}>GBP - British Pound</SelectItem>
                      <SelectItem value="CAD" onSelect={() => setDefaultCurrency('CAD')}>CAD - Canadian Dollar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="fiscal-year-start">Fiscal Year Start</Label>
                  <Select defaultValue="1">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1" onSelect={() => setFiscalYearStart('1')}>January</SelectItem>
                      <SelectItem value="4" onSelect={() => setFiscalYearStart('4')}>April</SelectItem>
                      <SelectItem value="7" onSelect={() => setFiscalYearStart('7')}>July</SelectItem>
                      <SelectItem value="10" onSelect={() => setFiscalYearStart('10')}>October</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox defaultChecked onCheckedChange={(checked) => setEnableNotifications(checked as boolean)} />
                <Label>Enable recurring expense notifications</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox defaultChecked onCheckedChange={(checked) => setIncludeInBudget(checked as boolean)} />
                <Label>Include recurring expenses in budget calculations</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox onCheckedChange={(checked) => setRequireApproval(checked as boolean)} />
                <Label>Require approval for recurring expense changes</Label>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Template Modal */}
      <Modal
        isOpen={showCreateTemplate}
        onClose={() => setShowCreateTemplate(false)}
        title="Create Recurring Expense Template"
        size="lg"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="template-name">Template Name *</Label>
              <Input
                id="template-name"
                value={templateForm.name}
                onChange={(e) => setTemplateForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., AWS Hosting Monthly"
              />
            </div>
            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                value={templateForm.category}
                onValueChange={(value) => setTemplateForm(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Software" onSelect={() => setTemplateForm(prev => ({ ...prev, category: 'Software' }))}>Software</SelectItem>
                  <SelectItem value="Utilities" onSelect={() => setTemplateForm(prev => ({ ...prev, category: 'Utilities' }))}>Utilities</SelectItem>
                  <SelectItem value="Rent" onSelect={() => setTemplateForm(prev => ({ ...prev, category: 'Rent' }))}>Rent</SelectItem>
                  <SelectItem value="Insurance" onSelect={() => setTemplateForm(prev => ({ ...prev, category: 'Insurance' }))}>Insurance</SelectItem>
                  <SelectItem value="Marketing" onSelect={() => setTemplateForm(prev => ({ ...prev, category: 'Marketing' }))}>Marketing</SelectItem>
                  <SelectItem value="Professional Services" onSelect={() => setTemplateForm(prev => ({ ...prev, category: 'Professional Services' }))}>Professional Services</SelectItem>
                  <SelectItem value="Office Supplies" onSelect={() => setTemplateForm(prev => ({ ...prev, category: 'Office Supplies' }))}>Office Supplies</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={templateForm.description}
              onChange={(e) => setTemplateForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Detailed description of the recurring expense"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="amount">Amount *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                value={templateForm.amount}
                onChange={(e) => setTemplateForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                placeholder="0.00"
              />
            </div>
            <div>
              <Label htmlFor="currency">Currency</Label>
              <Select
                value={templateForm.currency}
                onValueChange={(value) => setTemplateForm(prev => ({ ...prev, currency: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD" onSelect={() => setTemplateForm(prev => ({ ...prev, currency: 'USD' }))}>USD</SelectItem>
                  <SelectItem value="EUR" onSelect={() => setTemplateForm(prev => ({ ...prev, currency: 'EUR' }))}>EUR</SelectItem>
                  <SelectItem value="GBP" onSelect={() => setTemplateForm(prev => ({ ...prev, currency: 'GBP' }))}>GBP</SelectItem>
                  <SelectItem value="CAD" onSelect={() => setTemplateForm(prev => ({ ...prev, currency: 'CAD' }))}>CAD</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="frequency">Frequency</Label>
              <Select
                value={templateForm.frequency}
                onValueChange={(value) => setTemplateForm(prev => ({ ...prev, frequency: value as 'daily' | 'weekly' | 'bi-weekly' | 'monthly' | 'quarterly' | 'semi-annually' | 'annually' }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily" onSelect={() => setTemplateForm(prev => ({ ...prev, frequency: 'daily' }))}>Daily</SelectItem>
                  <SelectItem value="weekly" onSelect={() => setTemplateForm(prev => ({ ...prev, frequency: 'weekly' }))}>Weekly</SelectItem>
                  <SelectItem value="bi-weekly" onSelect={() => setTemplateForm(prev => ({ ...prev, frequency: 'bi-weekly' }))}>Bi-Weekly</SelectItem>
                  <SelectItem value="monthly" onSelect={() => setTemplateForm(prev => ({ ...prev, frequency: 'monthly' }))}>Monthly</SelectItem>
                  <SelectItem value="quarterly" onSelect={() => setTemplateForm(prev => ({ ...prev, frequency: 'quarterly' }))}>Quarterly</SelectItem>
                  <SelectItem value="semi-annually" onSelect={() => setTemplateForm(prev => ({ ...prev, frequency: 'semi-annually' }))}>Semi-Annually</SelectItem>
                  <SelectItem value="annually" onSelect={() => setTemplateForm(prev => ({ ...prev, frequency: 'annually' }))}>Annually</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="start-date">Start Date *</Label>
              <Input
                id="start-date"
                type="date"
                value={templateForm.startDate}
                onChange={(e) => setTemplateForm(prev => ({ ...prev, startDate: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="end-date">End Date (Optional)</Label>
              <Input
                id="end-date"
                type="date"
                value={templateForm.endDate || ''}
                onChange={(e) => setTemplateForm(prev => ({ ...prev, endDate: e.target.value || undefined }))}
              />
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium">Automation Settings</h4>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="auto-approve"
                checked={templateForm.autoApprove}
                onCheckedChange={(checked) =>
                  setTemplateForm(prev => ({ ...prev, autoApprove: checked as boolean }))
                }
              />
              <Label htmlFor="auto-approve">Auto-approve expenses below threshold</Label>
            </div>

            {templateForm.autoApprove && (
              <div>
                <Label htmlFor="approval-threshold">Approval Threshold</Label>
                <Input
                  id="approval-threshold"
                  type="number"
                  value={templateForm.approvalThreshold || ''}
                  onChange={(e) => setTemplateForm(prev => ({
                    ...prev,
                    approvalThreshold: Number(e.target.value) || undefined
                  }))}
                  placeholder="Amount below which to auto-approve"
                />
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h4 className="font-medium">Notification Settings</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="email-notifications"
                  checked={templateForm.notificationSettings?.email}
                  onCheckedChange={(checked) =>
                    setTemplateForm(prev => ({
                      ...prev,
                      notificationSettings: {
                        ...(prev.notificationSettings || {}),
                        email: checked as boolean,
                        inApp: (prev.notificationSettings?.inApp || false) as boolean  as boolean
                      } as {
                        email: boolean;
                        inApp: boolean;
                        daysBefore: number;
                      }
                    }))
                  }
                />
                <Label htmlFor="email-notifications">Email</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="in-app-notifications"
                  checked={templateForm.notificationSettings?.inApp}
                  onCheckedChange={(checked) =>
                    setTemplateForm(prev => ({
                      ...prev,
                      notificationSettings: {
                        ...(prev.notificationSettings || {}),
                        inApp: checked as boolean,
                        email: (prev.notificationSettings?.email || false) as boolean as boolean
                      } as {
                        email: boolean;
                        inApp: boolean;
                        daysBefore: number;
                      }
                    }))
                  }
                />
                <Label htmlFor="in-app-notifications">In-App</Label>
              </div>
              <div>
                <Label htmlFor="days-before">Days Before Due</Label>
                <Input
                  id="days-before"
                  type="number"
                  min="1"
                  max="30"
                  value={templateForm.notificationSettings?.daysBefore || 3}
                  onChange={(e) =>
                    setTemplateForm(prev => ({
                      ...prev,
                      notificationSettings: {
                        ...(prev.notificationSettings || {}),
                        daysBefore: Number(e.target.value)
                      } as {
                        email: boolean;
                        inApp: boolean;
                        daysBefore: number;
                      }
                    }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowCreateTemplate(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateTemplate}>
              Create Template
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Template Modal */}
      <Modal
        isOpen={showEditTemplate}
        onClose={() => setShowEditTemplate(false)}
        title="Edit Recurring Expense Template"
        size="lg"
      >
        <div className="space-y-6">
          {/* Same form fields as create modal */}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowEditTemplate(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateTemplate}>
              Update Template
            </Button>
          </div>
        </div>
      </Modal>

      {/* Automation Settings Modal */}
      <Modal
        isOpen={showAutomationSettings}
        onClose={() => setShowAutomationSettings(false)}
        title="Automation Settings"
      >
        <div className="space-y-6">
          <Alert>
            <Settings className="h-4 w-4" />
            <AlertDescription>
              Configure global automation rules for recurring expenses. These settings apply to all templates unless overridden.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-create expenses</Label>
                <p className="text-sm text-muted-foreground">Automatically create expense records when due</p>
              </div>
              <Checkbox
                checked={automationSettings.autoCreateExpenses}
                onCheckedChange={(checked) =>
                  setAutomationSettings(prev => ({ ...prev, autoCreateExpenses: checked as boolean }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-send reminders</Label>
                <p className="text-sm text-muted-foreground">Send notifications before due dates</p>
              </div>
              <Checkbox
                checked={automationSettings.autoSendReminders}
                onCheckedChange={(checked) =>
                  setAutomationSettings(prev => ({ ...prev, autoSendReminders: checked as boolean }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Budget alerts</Label>
                <p className="text-sm text-muted-foreground">Notify when approaching budget limits</p>
              </div>
              <Checkbox
                checked={automationSettings.budgetAlerts}
                onCheckedChange={(checked) =>
                  setAutomationSettings(prev => ({ ...prev, budgetAlerts: checked as boolean }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Duplicate detection</Label>
                <p className="text-sm text-muted-foreground">Prevent duplicate expense creation</p>
              </div>
              <Checkbox
                checked={automationSettings.duplicateDetection}
                onCheckedChange={(checked) =>
                  setAutomationSettings(prev => ({ ...prev, duplicateDetection: checked as boolean }))
                }
              />
            </div>

            <div>
              <Label htmlFor="global-threshold">Global Approval Threshold</Label>
              <Input
                id="global-threshold"
                type="number"
                value={automationSettings.defaultApprovalThreshold}
                onChange={(e) =>
                  setAutomationSettings(prev => ({
                    ...prev,
                    defaultApprovalThreshold: Number(e.target.value)
                  }))
                }
              />
              <p className="text-sm text-muted-foreground mt-1">
                Expenses below this amount will auto-approve globally
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowAutomationSettings(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateAutomationSettings}>
              Save Settings
            </Button>
          </div>
        </div>
      </Modal>

      {loading && <LoadingOverlay isVisible={loading} message="Loading recurring expenses..." children={<div>Loading...</div>} />}
    </div>
  );
};


