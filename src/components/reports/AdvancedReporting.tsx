import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { Checkbox } from '../ui/Checkbox';
import {
  FileText,
  BarChart3,
  PieChart,
  TrendingUp,
  Download,
  Share,
  Settings,
  Plus,
  Edit,
  Copy,
  Calendar,
  Filter,
  Eye,
  Save,
  Play,
  Pause,
  Users,
  Clock,
  Target
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: 'financial' | 'operational' | 'hr' | 'compliance';
  type: 'summary' | 'detailed' | 'comparative' | 'trend' | 'custom';
  fields: ReportField[];
  filters: ReportFilter[];
  groupings: string[];
  calculations: ReportCalculation[];
  visualizations: ReportVisualization[];
  isPublic: boolean;
  createdBy: string;
  usageCount: number;
  lastModified: Date;
}

interface ReportField {
  id: string;
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'currency';
  source: string; // e.g., 'expenses', 'invoices', 'employees'
  required: boolean;
  aggregatable: boolean;
}

interface ReportFilter {
  field: string;
  operator: 'equals' | 'contains' | 'gt' | 'lt' | 'between' | 'in';
  value: any;
  label: string;
}

interface ReportCalculation {
  id: string;
  name: string;
  type: 'sum' | 'avg' | 'count' | 'percentage' | 'ratio' | 'custom';
  field: string;
  formula?: string;
}

interface ReportVisualization {
  id: string;
  type: 'table' | 'bar' | 'line' | 'pie' | 'area';
  title: string;
  xAxis?: string;
  yAxis?: string;
  dataFields: string[];
  config: Record<string, any>;
}

interface ScheduledReport {
  id: string;
  templateId: string;
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  recipients: string[];
  format: 'pdf' | 'excel' | 'csv' | 'html';
  filters: ReportFilter[];
  isActive: boolean;
  nextRun: Date;
  lastRun?: Date;
  createdBy: string;
}

export const AdvancedReporting: React.FC = () => {
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [showTemplateBuilder, setShowTemplateBuilder] = useState(false);
  const [showScheduler, setShowScheduler] = useState(false);
  const [activeTab, setActiveTab] = useState<'templates' | 'builder' | 'scheduled' | 'library'>('templates');

  // Mock report templates
  const reportTemplates: ReportTemplate[] = useMemo(() => [
    {
      id: 'profit-loss',
      name: 'Profit & Loss Statement',
      description: 'Comprehensive P&L report with monthly comparisons',
      category: 'financial',
      type: 'summary',
      fields: [
        { id: 'revenue', name: 'Revenue', type: 'currency', source: 'invoices', required: true, aggregatable: true },
        { id: 'expenses', name: 'Expenses', type: 'currency', source: 'expenses', required: true, aggregatable: true },
        { id: 'net_income', name: 'Net Income', type: 'currency', source: 'calculated', required: true, aggregatable: true }
      ],
      filters: [
        { field: 'date', operator: 'between', value: ['2024-01-01', '2024-12-31'], label: 'Date Range' },
        { field: 'category', operator: 'in', value: ['revenue', 'expenses'], label: 'Categories' }
      ],
      groupings: ['month', 'category'],
      calculations: [
        { id: 'total_revenue', name: 'Total Revenue', type: 'sum', field: 'revenue' },
        { id: 'total_expenses', name: 'Total Expenses', type: 'sum', field: 'expenses' },
        { id: 'net_profit', name: 'Net Profit', type: 'custom', field: 'net_income', formula: 'total_revenue - total_expenses' }
      ],
      visualizations: [
        {
          id: 'revenue-chart',
          type: 'line',
          title: 'Revenue Trend',
          xAxis: 'month',
          yAxis: 'revenue',
          dataFields: ['revenue'],
          config: { color: '#10B981' }
        }
      ],
      isPublic: true,
      createdBy: 'admin',
      usageCount: 145,
      lastModified: new Date('2024-01-15')
    },
    {
      id: 'expense-analysis',
      name: 'Expense Analysis Report',
      description: 'Detailed breakdown of expenses by category and department',
      category: 'financial',
      type: 'detailed',
      fields: [
        { id: 'amount', name: 'Amount', type: 'currency', source: 'expenses', required: true, aggregatable: true },
        { id: 'category', name: 'Category', type: 'string', source: 'expenses', required: true, aggregatable: false },
        { id: 'department', name: 'Department', type: 'string', source: 'expenses', required: false, aggregatable: false }
      ],
      filters: [
        { field: 'date', operator: 'between', value: ['2024-01-01', '2024-12-31'], label: 'Date Range' }
      ],
      groupings: ['category', 'department'],
      calculations: [
        { id: 'total_by_category', name: 'Total by Category', type: 'sum', field: 'amount' },
        { id: 'percentage_of_total', name: 'Percentage of Total', type: 'percentage', field: 'amount' }
      ],
      visualizations: [
        {
          id: 'expense-pie',
          type: 'pie',
          title: 'Expenses by Category',
          dataFields: ['category', 'amount'],
          config: { showLabels: true, legend: true }
        }
      ],
      isPublic: true,
      createdBy: 'finance-team',
      usageCount: 89,
      lastModified: new Date('2024-01-10')
    },
    {
      id: 'employee-productivity',
      name: 'Employee Productivity Report',
      description: 'Time tracking and productivity metrics by employee',
      category: 'hr',
      type: 'comparative',
      fields: [
        { id: 'hours_worked', name: 'Hours Worked', type: 'number', source: 'time_entries', required: true, aggregatable: true },
        { id: 'tasks_completed', name: 'Tasks Completed', type: 'number', source: 'tasks', required: true, aggregatable: true },
        { id: 'employee_name', name: 'Employee', type: 'string', source: 'employees', required: true, aggregatable: false }
      ],
      filters: [
        { field: 'date', operator: 'between', value: ['2024-01-01', '2024-12-31'], label: 'Date Range' }
      ],
      groupings: ['employee_name', 'month'],
      calculations: [
        { id: 'avg_hours_per_task', name: 'Avg Hours per Task', type: 'ratio', field: 'hours_worked/tasks_completed' },
        { id: 'total_productivity', name: 'Total Productivity', type: 'custom', field: 'tasks_completed', formula: 'tasks_completed * 1.5' }
      ],
      visualizations: [
        {
          id: 'productivity-bar',
          type: 'bar',
          title: 'Employee Productivity',
          xAxis: 'employee_name',
          yAxis: 'tasks_completed',
          dataFields: ['employee_name', 'tasks_completed'],
          config: { orientation: 'vertical', showValues: true }
        }
      ],
      isPublic: false,
      createdBy: 'hr-manager',
      usageCount: 23,
      lastModified: new Date('2024-01-08')
    }
  ], []);

  // Mock scheduled reports
  const scheduledReports: ScheduledReport[] = useMemo(() => [
    {
      id: '1',
      templateId: 'profit-loss',
      name: 'Monthly P&L Report',
      frequency: 'monthly',
      recipients: ['ceo@company.com', 'cfo@company.com', 'finance@company.com'],
      format: 'pdf',
      filters: [],
      isActive: true,
      nextRun: new Date('2024-02-01'),
      lastRun: new Date('2024-01-01'),
      createdBy: 'admin'
    },
    {
      id: '2',
      templateId: 'expense-analysis',
      name: 'Weekly Expense Summary',
      frequency: 'weekly',
      recipients: ['finance@company.com', 'managers@company.com'],
      format: 'excel',
      filters: [
        { field: 'date', operator: 'between', value: ['2024-01-01', '2024-01-07'], label: 'This Week' }
      ],
      isActive: true,
      nextRun: new Date('2024-01-15'),
      lastRun: new Date('2024-01-08'),
      createdBy: 'finance-manager'
    }
  ], []);

  const handleGenerateReport = (templateId: string) => {
    const template = reportTemplates.find(t => t.id === templateId);
    if (!template) return;

    toast(`Generating ${template.name} report...`, 'info');

    // Simulate report generation
    setTimeout(() => {
      toast('Report generated successfully', 'success');
    }, 2000);
  };

  const handleScheduleReport = (scheduleData: Partial<ScheduledReport>) => {
    toast('Report scheduled successfully', 'success');
    setShowScheduler(false);
  };

  const handleCreateTemplate = (templateData: Partial<ReportTemplate>) => {
    toast('Report template created successfully', 'success');
    setShowTemplateBuilder(false);
  };

  const getCategoryIcon = (category: ReportTemplate['category']) => {
    switch (category) {
      case 'financial':
        return <BarChart3 className="h-4 w-4 text-green-500" />;
      case 'operational':
        return <Target className="h-4 w-4 text-blue-500" />;
      case 'hr':
        return <Users className="h-4 w-4 text-purple-500" />;
      case 'compliance':
        return <FileText className="h-4 w-4 text-red-500" />;
      default:
        return <BarChart3 className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTypeColor = (type: ReportTemplate['type']) => {
    switch (type) {
      case 'summary':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'detailed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'comparative':
        return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'trend':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'custom':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-blue-500" />
            Advanced Reporting
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Custom reports, templates, and automated report generation
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => setShowTemplateBuilder(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
          <Button variant="ghost" onClick={() => setShowScheduler(true)}>
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Report
          </Button>
          <Button>
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Reporting Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Templates</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {reportTemplates.length}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Custom report templates
                </p>
              </div>
              <FileText className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Scheduled Reports</p>
                <p className="text-2xl font-bold text-green-600">
                  {scheduledReports.filter(r => r.isActive).length}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Automated reports
                </p>
              </div>
              <Clock className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Reports Generated</p>
                <p className="text-2xl font-bold text-purple-600">
                  {reportTemplates.reduce((sum, t) => sum + t.usageCount, 0)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  This month
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Data Sources</p>
                <p className="text-2xl font-bold text-orange-600">8</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Connected systems
                </p>
              </div>
              <Target className="h-8 w-8 text-orange-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
        <TabsList>
          <TabsTrigger value="templates">Report Templates</TabsTrigger>
          <TabsTrigger value="builder">Template Builder</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled Reports</TabsTrigger>
          <TabsTrigger value="library">Report Library</TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-6">
          {/* Template Categories */}
          <div className="flex items-center gap-4 mb-6">
            <span className="text-sm font-medium">Filter by category:</span>
            <div className="flex items-center gap-2">
              {(['financial', 'operational', 'hr', 'compliance'] as const).map((category) => (
                <Button
                  key={category}
                  variant="ghost"
                  size="sm"
                  className="capitalize"
                >
                  {category}
                </Button>
              ))}
            </div>
          </div>

          {/* Report Templates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reportTemplates.map((template) => (
              <Card key={template.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(template.category)}
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                    </div>
                    <Badge variant={getTypeColor(template.type) as any}>
                      {template.type}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                    {template.description}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Fields:</span>
                      <span className="font-medium">{template.fields.length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Used:</span>
                      <span className="font-medium">{template.usageCount} times</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Modified:</span>
                      <span className="font-medium">
                        {template.lastModified.toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleGenerateReport(template.id)}
                      >
                        <Play className="h-4 w-4 mr-1" />
                        Generate
                      </Button>
                      <Button variant="ghost" size="sm"> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm"> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="builder" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report Template Builder</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Build custom reports with drag-and-drop interface
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Template Settings */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Template Name</label>
                    <Input placeholder="e.g., Custom Sales Report" />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Category</label>
                    <Select options={['financial', 'operational', 'hr', 'compliance'].map((category) => ({ label: category, value: category }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="financial">Financial</SelectItem>
                        <SelectItem value="operational">Operational</SelectItem>
                        <SelectItem value="hr">HR</SelectItem>
                        <SelectItem value="compliance">Compliance</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Data Sources */}
                <div>
                  <h4 className="font-medium mb-3">Data Sources</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {['Expenses', 'Invoices', 'Employees', 'Projects', 'Time Entries', 'Payroll', 'Assets', 'Vendors'].map((source) => (
                      <div key={source} className="flex items-center space-x-2">
                        <Checkbox id={source} />
                        <label htmlFor={source} className="text-sm">{source}</label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Field Selection */}
                <div>
                  <h4 className="font-medium mb-3">Report Fields</h4>
                  <div className="border rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h5 className="text-sm font-medium mb-2">Available Fields</h5>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {['Amount', 'Date', 'Category', 'Description', 'Status', 'Employee', 'Department'].map((field) => (
                            <div key={field} className="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50">
                              <span className="text-sm">{field}</span>
                              <Plus className="h-4 w-4 ml-auto text-green-500" />
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h5 className="text-sm font-medium mb-2">Selected Fields</h5>
                        <div className="space-y-2 min-h-40 border-2 border-dashed border-gray-200 rounded p-4">
                          <p className="text-sm text-gray-500 text-center">Drag fields here</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Visualization Options */}
                <div>
                  <h4 className="font-medium mb-3">Visualizations</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { icon: BarChart3, name: 'Bar Chart' },
                      { icon: PieChart, name: 'Pie Chart' },
                      { icon: TrendingUp, name: 'Line Chart' },
                      { icon: FileText, name: 'Table' }
                    ].map((viz) => (
                      <div key={viz.name} className="flex items-center gap-2 p-3 border rounded hover:bg-gray-50 cursor-pointer">
                        <viz.icon className="h-5 w-5" />
                        <span className="text-sm">{viz.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="ghost">Preview</Button>
                  <Button onClick={() => handleCreateTemplate({})}>
                    <Save className="h-4 w-4 mr-2" />
                    Save Template
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scheduled" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Reports</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Automated report generation and distribution
              </p>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report Name</TableHead>
                    <TableHead>Template</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Recipients</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scheduledReports.map((report) => {
                    const template = reportTemplates.find(t => t.id === report.templateId);
                    return (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium">{report.name}</TableCell>
                        <TableCell>{template?.name}</TableCell>
                        <TableCell className="capitalize">{report.frequency}</TableCell>
                        <TableCell>{report.nextRun.toLocaleDateString()}</TableCell>
                        <TableCell>{report.recipients.length} recipients</TableCell>
                        <TableCell>
                          <Badge variant={report.isActive ? 'success' : 'secondary'}>
                            {report.isActive ? 'Active' : 'Paused'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              {report.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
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

        <TabsContent value="library" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report Library</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Generated reports and historical data
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { name: 'Q4 2024 Profit & Loss', type: 'PDF', size: '2.3 MB', generated: '2024-01-15', status: 'completed' },
                  { name: 'Monthly Expense Analysis', type: 'Excel', size: '1.8 MB', generated: '2024-01-14', status: 'completed' },
                  { name: 'Employee Productivity Report', type: 'PDF', size: '956 KB', generated: '2024-01-12', status: 'completed' },
                  { name: 'Compliance Audit Summary', type: 'HTML', size: '4.2 MB', generated: '2024-01-10', status: 'processing' }
                ].map((report, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <FileText className="h-8 w-8 text-blue-500" />
                      <div>
                        <p className="font-medium">{report.name}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {report.type} • {report.size} • Generated {report.generated}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={
                        report.status === 'completed' ? 'success' :
                        report.status === 'processing' ? 'warning' : 'secondary'
                      }>
                        {report.status}
                      </Badge>
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Share className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Template Builder Dialog */}
      <Dialog open={showTemplateBuilder} onOpenChange={setShowTemplateBuilder}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Report Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Template builder content would go here */}
            <p className="text-center text-gray-500 py-8">
              Advanced template builder interface would be implemented here
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowTemplateBuilder(false)}>
                Cancel
              </Button>
              <Button onClick={() => handleCreateTemplate({})}>
                Create Template
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Scheduler Dialog */}
      <Dialog open={showScheduler} onOpenChange={setShowScheduler}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Schedule Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Report Template</label>
              <Select options={reportTemplates.map((template) => ({ label: template.name, value: template.id }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select template" />
                </SelectTrigger>
                <SelectContent>
                  {reportTemplates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Frequency</label>
                <Select options={['daily', 'weekly', 'monthly', 'quarterly'].map((frequency) => ({ label: frequency, value: frequency }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Format</label>
                <Select options={['pdf', 'excel', 'csv', 'html'].map((format) => ({ label: format, value: format }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="excel">Excel</SelectItem>
                    <SelectItem value="csv">CSV</SelectItem>
                    <SelectItem value="html">HTML</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Recipients</label>
              <Input placeholder="Enter email addresses (comma separated)" />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="ghost" onClick={() => setShowScheduler(false)}>
                Cancel
              </Button>
              <Button onClick={() => handleScheduleReport({})}>
                Schedule Report
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
