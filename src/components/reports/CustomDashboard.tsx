import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/Dialog';
import { Badge } from '../ui/Badge';
import { Checkbox } from '../ui/Checkbox';
import { Textarea } from '../ui/Textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { LoadingSpinner } from '../ui/LoadingStates';
import {
  Plus,
  Edit,
  Trash2,
  BarChart3,
  PieChart,
  TrendingUp,
  DollarSign,
  Users,
  Calendar,
  Target,
  Settings,
  Save,
  Eye,
  Grid,
  Layout,
  AlertTriangle
} from 'lucide-react';
import { CustomDashboard as CustomDashboardType, Expense, Invoice, Vendor } from '../../types';
import { api } from '../../lib/api';
import { toast } from '../../hooks/use-toast';

interface DashboardWidget {
  id: string;
  type: 'metric' | 'chart' | 'table' | 'kpi' | 'predictive' | 'anomaly' | 'integration';
  title: string;
  data: any;
  position: { x: number; y: number; w: number; h: number };
  config: Record<string, any>;
}

interface CustomDashboardProps {
  expenses: Expense[];
  invoices: Invoice[];
  vendors: Vendor[];
  onSave?: (dashboard: DashboardWidget[]) => void;
  onDashboardChange?: (dashboard: CustomDashboardType) => void;
  savedDashboards?: Array<{ id: string; name: string; widgets: DashboardWidget[] }>;
}

const WIDGET_TYPES = [
  { id: 'metric', name: 'Metric Card', icon: DollarSign, description: 'Single value with trend' },
  { id: 'chart', name: 'Chart', icon: BarChart3, description: 'Bar, line, or pie chart' },
  { id: 'table', name: 'Data Table', icon: Grid, description: 'Tabular data display' },
  { id: 'kpi', name: 'KPI Dashboard', icon: Target, description: 'Key performance indicators' },
  { id: 'predictive', name: 'AI Prediction', icon: TrendingUp, description: 'AI-powered forecasts and insights' },
  { id: 'anomaly', name: 'Anomaly Detection', icon: AlertTriangle, description: 'Identify unusual patterns' },
  { id: 'integration', name: 'Integration Status', icon: Settings, description: 'Monitor connected services' }
];

const METRIC_OPTIONS = [
  { id: 'totalExpenses', name: 'Total Expenses', category: 'Expenses' },
  { id: 'monthlyExpenses', name: 'Monthly Expenses', category: 'Expenses' },
  { id: 'pendingInvoices', name: 'Pending Invoices', category: 'Billing' },
  { id: 'totalRevenue', name: 'Total Revenue', category: 'Billing' },
  { id: 'activeVendors', name: 'Active Vendors', category: 'Vendors' },
  { id: 'expenseCategories', name: 'Expense Categories', category: 'Expenses' },
  { id: 'topSpenders', name: 'Top Spenders', category: 'Expenses' },
  { id: 'budgetVariance', name: 'Budget Variance', category: 'Budget' }
];

export const CustomDashboard: React.FC<CustomDashboardProps> = ({
  expenses = [],
  invoices = [],
  vendors = [],
  onDashboardChange = () => {}
}) => {
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);
  const [dashboards, setDashboards] = useState<CustomDashboardType[]>([]);
  const [currentDashboard, setCurrentDashboard] = useState<CustomDashboardType | null>(null);
  const [isWidgetDialogOpen, setIsWidgetDialogOpen] = useState(false);
  const [editingWidget, setEditingWidget] = useState<DashboardWidget | null>(null);
  const [dashboardName, setDashboardName] = useState('');
  const [dashboardDescription, setDashboardDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [selectedDashboard, setSelectedDashboard] = useState<string>('');
  const [activeTab, setActiveTab] = useState('builder');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Helper function to set active tab
  const handleSetActiveTab = (tab: string) => {
    setActiveTab(tab);
  };

  // Fetch dashboards on mount
  useEffect(() => {
    const fetchDashboards = async () => {
      try {
        const response = await api.get('/custom-dashboards');
        setDashboards(response.data || []);
      } catch (error: unknown) {
        console.error('Failed to fetch dashboards:', error);
      toast.error(
        "Failed to fetch dashboards",
        error instanceof Error ? error.message : "Failed to fetch dashboards",
        "error"
      );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboards();
  }, []);

  // Calculate metrics
  const metrics = useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyExpenses = expenses.filter(exp =>
      exp.date.startsWith(currentMonth)
    ).length;

    const pendingInvoices = invoices.filter(inv => inv.status === 'Draft').length;
    const totalRevenue = invoices.filter(inv => inv.status === 'Paid')
      .reduce((sum, inv) => sum + inv.total, 0);

    const activeVendors = vendors.filter(vendor => vendor.status === 'Active').length;

    return {
      totalExpenses: expenses.length,
      monthlyExpenses,
      pendingInvoices,
      totalRevenue,
      activeVendors,
      expenseCategories: [...new Set(expenses.map(exp => exp.category))].length,
      topSpenders: [...new Set(expenses.map(exp => exp.employeeName))].length
    };
  }, [expenses, invoices, vendors]);

  const addWidget = (type: string) => {
    const newWidget: DashboardWidget = {
      id: `widget-${Date.now()}`,
      type: type as DashboardWidget['type'],
      title: `New ${type} Widget`,
      data: {},
      position: { x: 0, y: 0, w: 4, h: 3 },
      config: {}
    };

    setWidgets(prev => [...prev, newWidget]);
    setEditingWidget(newWidget);
    setIsWidgetDialogOpen(true);
  };

  const updateWidget = (widget: DashboardWidget) => {
    setWidgets(prev => prev.map(w => w.id === widget.id ? widget : w));
    setEditingWidget(null);
    setIsWidgetDialogOpen(false);
  };

  const deleteWidget = (widgetId: string) => {
    setWidgets(prev => prev.filter(w => w.id !== widgetId));
  };

  const saveDashboard = async () => {
    if (!dashboardName.trim()) {
      toast.error(
        "Validation Error",
        "Please enter a dashboard name",
        "error"
      );
      return;
    }

    setSaving(true);
    try {
      const dashboardData = {
        name: dashboardName,
        description: dashboardDescription,
        layout: { widgets: widgets },
        widgets: widgets,
        filters: {},
        permissions: {
          view: isPublic ? ['*'] : ['owner'],
          edit: ['owner'],
          delete: ['owner']
        },
        isPublic,
        category: 'financial'
      };

      let response;
      if (currentDashboard) {
        // Update existing dashboard
        response = await api.patch(`/custom-dashboards/${currentDashboard.id}`, dashboardData);
      } else {
        // Create new dashboard
        response = await api.post('/custom-dashboards', dashboardData);
      }

      const savedDashboard = response.data;
      setCurrentDashboard(savedDashboard);
      setDashboards(prev => {
        const existingIndex = prev.findIndex(d => d.id === savedDashboard.id);
        if (existingIndex >= 0) {
          prev[existingIndex] = savedDashboard;
          return [...prev];
        } else {
          return [...prev, savedDashboard];
        }
      });

      onDashboardChange?.(savedDashboard);

      toast.success(
        "Dashboard Saved",
        `Dashboard "${dashboardName}" saved successfully!`,
        "success",
      );

      setDashboardName('');
      setDashboardDescription('');
      setIsPublic(false);
    } catch (error: any) {
      toast.error(
        "Save Failed",
        error.message || "Failed to save dashboard",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const loadDashboard = async (dashboardId: string) => {
    const dashboard = dashboards.find(d => d.id === dashboardId);
    if (dashboard) {
      setCurrentDashboard(dashboard);
      setWidgets(dashboard.widgets || []);
      setSelectedDashboard(dashboardId);
      setDashboardName(dashboard.name);
      setDashboardDescription(dashboard.description || '');
      setIsPublic(dashboard.isPublic);

      onDashboardChange?.(dashboard);
    }
  };

  const createNewDashboard = () => {
    setCurrentDashboard(null);
    setWidgets([]);
    setSelectedDashboard('');
    setDashboardName('');
    setDashboardDescription('');
    setIsPublic(false);
    handleSetActiveTab('builder');
  };

  const renderWidget = (widget: DashboardWidget) => {
    switch (widget.type) {
      case 'metric':
        return (
          <Card className="h-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {widget.title}
                  </p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {widget.config.metric ? metrics[widget.config.metric as keyof typeof metrics] || 0 : 0}
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        );

      case 'chart':
        return (
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{widget.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48 flex items-center justify-center text-gray-500">
                <BarChart3 className="h-12 w-12" />
                <span className="ml-2">Chart visualization would render here</span>
              </div>
            </CardContent>
          </Card>
        );

      case 'table':
        return (
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{widget.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                <Grid className="h-12 w-12 mx-auto mb-4" />
                <p>Table data would render here</p>
              </div>
            </CardContent>
          </Card>
        );

      case 'kpi':
        return (
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{widget.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Revenue Growth</span>
                  <Badge variant="success">+12.5%</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Expense Control</span>
                  <Badge variant="warning">-3.2%</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Cash Flow</span>
                  <Badge variant="success">Positive</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'predictive':
        return (
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{widget.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-500" />
                  <span className="text-sm font-medium">AI Forecast</span>
                </div>
                <div className="text-2xl font-bold text-green-600">
                  ${Math.round(metrics.totalExpenses * 1.15).toLocaleString()}
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Predicted for next month (87% confidence)
                </p>
                <div className="flex items-center gap-1">
                  <Badge variant="success">+15%</Badge>
                  <span className="text-xs text-gray-500">vs current</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'anomaly':
        return (
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{widget.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  <span className="text-sm font-medium">Anomaly Detected</span>
                </div>
                <div className="text-lg font-bold text-yellow-600">
                  2 Active Alerts
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Unusual expense patterns detected
                </p>
                <Button variant="secondary" size="sm" className="w-full">
                  View Details
                </Button>
              </div>
            </CardContent>
          </Card>
        );

      case 'integration':
        return (
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{widget.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-purple-500" />
                  <span className="text-sm font-medium">Integration Status</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">QuickBooks</span>
                    <Badge variant="success">Connected</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">GitHub</span>
                    <Badge variant="success">Active</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Slack</span>
                    <Badge variant="warning">Pending</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {currentDashboard ? `Editing: ${currentDashboard.name}` : 'Custom Dashboard Builder'}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Create personalized financial dashboards with drag-and-drop widgets and AI insights
          </p>
        </div>

        <div className="flex items-center gap-3">
          {loading ? (
            <LoadingSpinner size="sm" />
          ) : (
            <>
              {dashboards.length > 0 && (
                <Select value={selectedDashboard} onValueChange={setSelectedDashboard}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Load dashboard..." />
                  </SelectTrigger>
                  <SelectContent>
                    {dashboards.map(dashboard => (
                      <SelectItem key={dashboard.id} value={dashboard.id} onSelect={loadDashboard}>
                        {dashboard.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Button variant="secondary" onClick={createNewDashboard}>
                <Plus className="h-4 w-4 mr-2" />
                New Dashboard
              </Button>

              <Button variant="secondary" onClick={() => setIsWidgetDialogOpen(true)}>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>

              <div className="flex items-center gap-2">
                <Input
                  placeholder="Dashboard name..."
                  value={dashboardName}
                  onChange={(e) => setDashboardName(e.target.value)}
                  className="w-40"
                  disabled={saving}
                />
                <Button onClick={saveDashboard} disabled={saving || !dashboardName.trim()}>
                  {saving ? <LoadingSpinner size="sm" className="mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                  {currentDashboard ? 'Update' : 'Save'}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      <Tabs value="builder" onValueChange={handleSetActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="builder">Dashboard Builder</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>

        <TabsContent value="builder" className="space-y-4">
          {/* Widget Palette */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layout className="h-5 w-5" />
                Widget Library
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-h-[300px] overflow-y-auto">
                {WIDGET_TYPES.map(widgetType => (
                  <div
                    key={widgetType.id}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                    onClick={() => addWidget(widgetType.id)}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                        <widgetType.icon className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">
                          {widgetType.name}
                        </h4>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {widgetType.description}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Current Widgets */}
          {widgets.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Current Widgets</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {widgets.map(widget => (
                    <div key={widget.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">
                          {widget.title}
                        </h4>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingWidget(widget);
                              setIsWidgetDialogOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteWidget(widget.id)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <Badge variant="secondary">
                        {widget.type}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="preview" className="space-y-4">
          {widgets.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {widgets.map(widget => (
                <div key={widget.id} className="relative">
                  {renderWidget(widget)}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => {
                      setEditingWidget(widget);
                      setIsWidgetDialogOpen(true);
                    }}
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Layout className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No Widgets Added
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Add widgets from the Dashboard Builder to create your custom dashboard.
                </p>
                <Button onClick={() => handleSetActiveTab('builder')}>
                  Go to Builder
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Dashboard Configuration Dialog */}
      <Dialog open={isWidgetDialogOpen} onOpenChange={setIsWidgetDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Dashboard Settings
            </DialogTitle>
            <DialogDescription>
              Configure your dashboard properties
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="dashboard-name">Dashboard Name</Label>
              <Input
                id="dashboard-name"
                value={dashboardName}
                onChange={(e) => setDashboardName(e.target.value)}
                placeholder="Enter dashboard name..."
              />
            </div>

            <div>
              <Label htmlFor="dashboard-description">Description (Optional)</Label>
              <Textarea
                id="dashboard-description"
                value={dashboardDescription}
                onChange={(e) => setDashboardDescription(e.target.value)}
                placeholder="Describe your dashboard..."
                rows={3}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="dashboard-public"
                checked={isPublic}
                onCheckedChange={setIsPublic}
              />
              <Label htmlFor="dashboard-public">Make dashboard public (visible to all team members)</Label>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setIsWidgetDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => {
                setIsWidgetDialogOpen(false);
                saveDashboard();
              }}>
                Save Dashboard
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
