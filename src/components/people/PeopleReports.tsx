import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Checkbox } from '../ui/Checkbox';
import {
  FileText, Download, Calendar, Users, TrendingUp, Filter,
  BarChart3, PieChart, Table, Settings, Eye, Send
} from 'lucide-react';
import { useEmployees } from '../../hooks/useEmployees';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  fields: string[];
  defaultFormat: 'pdf' | 'excel' | 'csv';
  scheduleOptions: string[];
}

const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    id: 'employee-roster',
    name: 'Employee Roster',
    description: 'Complete list of all employees with basic information',
    category: 'Employee Data',
    fields: ['name', 'email', 'department', 'position', 'hireDate', 'status'],
    defaultFormat: 'excel',
    scheduleOptions: ['weekly', 'monthly', 'quarterly']
  },
  {
    id: 'department-summary',
    name: 'Department Summary',
    description: 'Headcount, utilization, and performance by department',
    category: 'Analytics',
    fields: ['department', 'headcount', 'utilization', 'avgSalary', 'leaveRequests'],
    defaultFormat: 'pdf',
    scheduleOptions: ['monthly', 'quarterly']
  },
  {
    id: 'turnover-report',
    name: 'Turnover Report',
    description: 'Employee turnover statistics and trends',
    category: 'Analytics',
    fields: ['hires', 'terminations', 'turnoverRate', 'avgTenure', 'departments'],
    defaultFormat: 'pdf',
    scheduleOptions: ['monthly', 'quarterly', 'annually']
  },
  {
    id: 'compensation-analysis',
    name: 'Compensation Analysis',
    description: 'Salary ranges, equity, and compensation trends',
    category: 'Compensation',
    fields: ['employee', 'salary', 'department', 'tenure', 'performance'],
    defaultFormat: 'excel',
    scheduleOptions: ['quarterly', 'annually']
  },
  {
    id: 'leave-analytics',
    name: 'Leave Analytics',
    description: 'Leave patterns, balances, and utilization',
    category: 'Leave Management',
    fields: ['employee', 'leaveType', 'daysTaken', 'balance', 'department'],
    defaultFormat: 'excel',
    scheduleOptions: ['monthly', 'quarterly']
  },
  {
    id: 'diversity-report',
    name: 'Diversity & Inclusion',
    description: 'Workforce diversity metrics and inclusion indicators',
    category: 'Diversity',
    fields: ['gender', 'ethnicity', 'age', 'tenure', 'department'],
    defaultFormat: 'pdf',
    scheduleOptions: ['quarterly', 'annually']
  }
];

export const PeopleReports: React.FC = () => {
  const { employees } = useEmployees();
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [reportFilters, setReportFilters] = useState({
    dateRange: 'last-month',
    departments: [] as string[],
    employeeStatus: 'all',
    includeInactive: false
  });
  const [exportFormat, setExportFormat] = useState<'pdf' | 'excel' | 'csv'>('pdf');
  const [isGenerating, setIsGenerating] = useState(false);
  const [scheduledReports, setScheduledReports] = useState<any[]>([]);

  const categories = [...new Set(REPORT_TEMPLATES.map(t => t.category))];

  const handleGenerateReport = async () => {
    if (!selectedTemplate) return;

    setIsGenerating(true);
    try {
      // Simulate report generation
      await new Promise(resolve => setTimeout(resolve, 2000));

      // In real implementation, this would call an API
      console.log('Generating report:', {
        template: selectedTemplate.id,
        filters: reportFilters,
        format: exportFormat
      });

      // Trigger download
      const filename = `${selectedTemplate.name.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.${exportFormat}`;
      // Simulate file download
      alert(`Report "${selectedTemplate.name}" generated successfully!\nFile: ${filename}`);

    } catch (error) {
      console.error('Failed to generate report:', error);
      alert('Failed to generate report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleScheduleReport = () => {
    if (!selectedTemplate) return;

    // Add to scheduled reports (in real app, this would be saved to backend)
    const scheduledReport = {
      id: Date.now().toString(),
      template: selectedTemplate,
      filters: reportFilters,
      format: exportFormat,
      schedule: 'monthly',
      nextRun: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      recipients: ['hr@company.com']
    };

    setScheduledReports(prev => [...prev, scheduledReport]);
  };

  const departments = [...new Set(employees.map(emp => emp.department).filter(Boolean))];

  return (
    <div className="space-y-6">
      {/* Report Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map(category => (
          <Card key={category} className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                {category === 'Employee Data' && <Users className="h-5 w-5" />}
                {category === 'Analytics' && <BarChart3 className="h-5 w-5" />}
                {category === 'Compensation' && <TrendingUp className="h-5 w-5" />}
                {category === 'Leave Management' && <Calendar className="h-5 w-5" />}
                {category === 'Diversity' && <PieChart className="h-5 w-5" />}
                {category}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {REPORT_TEMPLATES.filter(t => t.category === category).map(template => (
                  <div
                    key={template.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedTemplate?.id === template.id
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                    onClick={() => setSelectedTemplate(template)}
                  >
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                      {template.name}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {template.description}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary" >
                        {template.defaultFormat.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        {template.fields.length} fields
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Report Configuration */}
      {selectedTemplate && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Configure Report: {selectedTemplate.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Filters */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="dateRange">Date Range</Label>
                  <Select
                    value={reportFilters.dateRange}
                    onValueChange={(value) => setReportFilters(prev => ({ ...prev, dateRange: value }))}
                    options={[
                      { value: 'last-week', label: 'Last Week' },
                      { value: 'last-month', label: 'Last Month' },
                      { value: 'last-quarter', label: 'Last Quarter' },
                      { value: 'last-year', label: 'Last Year' },
                      { value: 'custom', label: 'Custom Range' }
                    ]}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="last-week">Last Week</SelectItem>
                      <SelectItem value="last-month">Last Month</SelectItem>
                      <SelectItem value="last-quarter">Last Quarter</SelectItem>
                      <SelectItem value="last-year">Last Year</SelectItem>
                      <SelectItem value="custom">Custom Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Departments</Label>
                  <div className="space-y-2 mt-2">
                    {departments.map(dept => (
                      <div key={dept} className="flex items-center space-x-2">
                        <Checkbox
                          id={`dept-${dept}`}
                          checked={reportFilters.departments.includes(dept)}
                          onCheckedChange={(checked) => {
                            setReportFilters(prev => ({
                              ...prev,
                              departments: checked
                                ? [...prev.departments, dept]
                                : prev.departments.filter(d => d !== dept)
                            }));
                          }}
                        />
                        <Label htmlFor={`dept-${dept}`} className="text-sm">
                          {dept}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="employeeStatus">Employee Status</Label>
                  <Select
                    value={reportFilters.employeeStatus}
                    onValueChange={(value) => setReportFilters(prev => ({ ...prev, employeeStatus: value }))}
                    options={[
                      { value: 'all', label: 'All Employees' },
                      { value: 'active', label: 'Active Only' },
                      { value: 'inactive', label: 'Inactive Only' }
                    ]}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Employees</SelectItem>
                      <SelectItem value="active">Active Only</SelectItem>
                      <SelectItem value="inactive">Inactive Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="includeInactive"
                    checked={reportFilters.includeInactive}
                    onCheckedChange={(checked) => setReportFilters(prev => ({ ...prev, includeInactive: checked }))}
                  />
                  <Label htmlFor="includeInactive" className="text-sm">
                    Include inactive employees
                  </Label>
                </div>
              </div>

              {/* Export Options */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="exportFormat">Export Format</Label>
                  <Select
                    value={exportFormat}
                    onValueChange={(value: string) => setExportFormat(value as 'pdf' | 'excel' | 'csv')}
                    options={[
                      { value: 'pdf', label: 'PDF Document' },
                      { value: 'excel', label: 'Excel Spreadsheet' },
                      { value: 'csv', label: 'CSV File' }
                    ]}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF Document</SelectItem>
                      <SelectItem value="excel">Excel Spreadsheet</SelectItem>
                      <SelectItem value="csv">CSV File</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Report Preview */}
                <Card className="border-dashed">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      Report Preview
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Template:</span>
                        <span className="font-medium">{selectedTemplate.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Fields:</span>
                        <span className="font-medium">{selectedTemplate.fields.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Filters:</span>
                        <span className="font-medium">
                          {reportFilters.departments.length > 0 ? `${reportFilters.departments.length} depts` : 'All'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Format:</span>
                        <Badge variant="secondary" >
                          {exportFormat.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Action Buttons */}
                <div className="space-y-2">
                  <Button
                    onClick={handleGenerateReport}
                    disabled={isGenerating}
                    className="w-full"
                  >
                    {isGenerating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                        Generating...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Generate Report
                      </>
                    )}
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={handleScheduleReport}
                    className="w-full"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Schedule Report
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Scheduled Reports */}
      {scheduledReports.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Scheduled Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {scheduledReports.map(report => (
                <div key={report.id} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                      {report.template.name}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Next run: {report.nextRun} • {report.schedule} • {report.recipients.length} recipients
                    </div>
                  </div>
                  <Badge variant="success">
                    Scheduled
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Report History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Recent Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No recent reports generated</p>
            <p className="text-sm">Reports you generate will appear here for quick access</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
