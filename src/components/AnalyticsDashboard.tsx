import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO, startOfYear, endOfYear, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import {
  BarChart3,
  PieChart,
  TrendingUp,
  Users,
  Calendar,
  MapPin,
  Award,
  Clock,
  Target,
  Activity,
  Globe,
  DollarSign,
  Briefcase,
  Filter
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/Tabs';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  RadialLinearScale,
} from 'chart.js';
import { Bar, Line, Doughnut, Radar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend
);

interface TimelineAnalytics {
  totalEvents: number;
  eventsByCategory: Array<{ category: string; count: number; percentage: number }>;
  eventsByMonth: Array<{ month: string; count: number }>;
  topEventTypes: Array<{ type: string; count: number }>;
  employeeActivity: Array<{ employeeId: string; employeeName: string; eventCount: number; lastActivity: string }>;
  timelineGrowth: Array<{ date: string; cumulativeEvents: number }>;
}

interface WorkforceAnalytics {
  totalEmployees: number;
  departmentDistribution: Array<{ department: string; count: number; percentage: number }>;
  roleDistribution: Array<{ role: string; count: number; percentage: number }>;
  countryDistribution: Array<{ country: string; count: number; percentage: number }>;
  hireTrends: Array<{ month: string; hires: number; departures: number }>;
  tenureDistribution: Array<{ range: string; count: number; percentage: number }>;
  salaryRanges: Array<{ range: string; count: number; avgSalary: number }>;
}

interface GlobalAnalytics {
  countries: Array<{ code: string; name: string; employees: number; avgSalary: number; currency: string }>;
  currencyExchange: Array<{ from: string; to: string; rate: number; date: string }>;
  complianceStatus: Array<{ country: string; complianceScore: number; issues: string[] }>;
  taxBurden: Array<{ country: string; avgTaxRate: number; totalTaxPaid: number }>;
}

const AnalyticsDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [timeRange, setTimeRange] = useState('12months');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedCountry, setSelectedCountry] = useState('all');

  const [timelineAnalytics, setTimelineAnalytics] = useState<TimelineAnalytics | null>(null);
  const [workforceAnalytics, setWorkforceAnalytics] = useState<WorkforceAnalytics | null>(null);
  const [globalAnalytics, setGlobalAnalytics] = useState<GlobalAnalytics | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, [timeRange, selectedDepartment, selectedCountry]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const [timelineRes, workforceRes, globalRes] = await Promise.all([
        api.get(`/employees/analytics/timeline?range=${timeRange}&department=${selectedDepartment}`),
        api.get(`/employees/analytics/workforce?range=${timeRange}&country=${selectedCountry}`),
        api.get('/employees/analytics/global')
      ]);

      setTimelineAnalytics(timelineRes);
      setWorkforceAnalytics(workforceRes);
      setGlobalAnalytics(globalRes);
    } catch (error) {
      console.error('Failed to load analytics:', error);
      toast('Failed to load analytics', 'error');
      toast('Failed to load analytics', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Chart configurations
  const timelineCategoryChart = useMemo(() => {
    if (!timelineAnalytics) return null;

    return {
      labels: timelineAnalytics.eventsByCategory.map(item => item.category),
      datasets: [{
        label: 'Events by Category',
        data: timelineAnalytics.eventsByCategory.map(item => item.count),
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',  // blue
          'rgba(16, 185, 129, 0.8)',  // green
          'rgba(245, 158, 11, 0.8)',  // yellow
          'rgba(239, 68, 68, 0.8)',   // red
          'rgba(139, 92, 246, 0.8)',  // purple
          'rgba(236, 72, 153, 0.8)',  // pink
        ],
        borderWidth: 1
      }]
    };
  }, [timelineAnalytics]);

  const timelineTrendChart = useMemo(() => {
    if (!timelineAnalytics) return null;

    return {
      labels: timelineAnalytics.eventsByMonth.map(item => item.month),
      datasets: [{
        label: 'Timeline Events',
        data: timelineAnalytics.eventsByMonth.map(item => item.count),
        borderColor: 'rgba(59, 130, 246, 1)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true
      }]
    };
  }, [timelineAnalytics]);

  const workforceDepartmentChart = useMemo(() => {
    if (!workforceAnalytics) return null;

    return {
      labels: workforceAnalytics.departmentDistribution.map(item => item.department),
      datasets: [{
        label: 'Employees by Department',
        data: workforceAnalytics.departmentDistribution.map(item => item.count),
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderColor: 'rgba(16, 185, 129, 1)',
        borderWidth: 1
      }]
    };
  }, [workforceAnalytics]);

  const workforceHireTrendChart = useMemo(() => {
    if (!workforceAnalytics) return null;

    return {
      labels: workforceAnalytics.hireTrends.map(item => item.month),
      datasets: [
        {
          label: 'Hires',
          data: workforceAnalytics.hireTrends.map(item => item.hires),
          backgroundColor: 'rgba(16, 185, 129, 0.8)',
          borderColor: 'rgba(16, 185, 129, 1)',
          borderWidth: 1
        },
        {
          label: 'Departures',
          data: workforceAnalytics.hireTrends.map(item => item.departures),
          backgroundColor: 'rgba(239, 68, 68, 0.8)',
          borderColor: 'rgba(239, 68, 68, 1)',
          borderWidth: 1
        }
      ]
    };
  }, [workforceAnalytics]);

  const globalCountryChart = useMemo(() => {
    if (!globalAnalytics) return null;

    return {
      labels: globalAnalytics.countries.map(item => item.name),
      datasets: [{
        label: 'Employees by Country',
        data: globalAnalytics.countries.map(item => item.employees),
        backgroundColor: 'rgba(139, 92, 246, 0.8)',
        borderColor: 'rgba(139, 92, 246, 1)',
        borderWidth: 1
      }]
    };
  }, [globalAnalytics]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            return `${context.label}: ${context.parsed.y}`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0
        }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
            const percentage = ((context.parsed / total) * 100).toFixed(1);
            return `${context.label}: ${context.parsed} (${percentage}%)`;
          }
        }
      }
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Analytics Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-400">Loading analytics data...</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Analytics Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">Comprehensive workforce and timeline analytics</p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={timeRange} onValueChange={setTimeRange} options={[]}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3months">Last 3 Months</SelectItem>
              <SelectItem value="6months">Last 6 Months</SelectItem>
              <SelectItem value="12months">Last 12 Months</SelectItem>
              <SelectItem value="24months">Last 24 Months</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={loadAnalytics} variant="secondary" size="sm">
            <Activity className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{workforceAnalytics?.totalEmployees || 0}</div>
            <p className="text-xs text-muted-foreground">
              Active workforce
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Timeline Events</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{timelineAnalytics?.totalEvents || 0}</div>
            <p className="text-xs text-muted-foreground">
              Total activity records
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Countries</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{globalAnalytics?.countries?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Global presence
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Tenure</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {workforceAnalytics?.tenureDistribution?.find(t => t.range.includes('2-5'))?.percentage || 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              2-5 years range
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="workforce">Workforce</TabsTrigger>
          <TabsTrigger value="global">Global</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Timeline Events by Category */}
            <Card>
              <CardHeader>
                <CardTitle>Timeline Events by Category</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {timelineCategoryChart && (
                    <Doughnut data={timelineCategoryChart} options={doughnutOptions} />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Workforce by Department */}
            <Card>
              <CardHeader>
                <CardTitle>Workforce by Department</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {workforceDepartmentChart && (
                    <Bar data={workforceDepartmentChart} options={chartOptions} />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {timelineAnalytics?.topEventTypes?.slice(0, 3).map((event, index) => (
                  <div key={index} className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{event.count}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">{event.type}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Timeline Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Timeline Activity Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {timelineTrendChart && (
                    <Line data={timelineTrendChart} options={chartOptions} />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Top Event Types */}
            <Card>
              <CardHeader>
                <CardTitle>Top Event Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {timelineAnalytics?.topEventTypes?.map((event, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">#{index + 1}</span>
                        </div>
                        <div>
                          <div className="font-medium">{event.type}</div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {((event.count / (timelineAnalytics?.totalEvents || 1)) * 100).toFixed(1)}% of total
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary">{event.count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Employee Activity Leaderboard */}
          <Card>
            <CardHeader>
              <CardTitle>Most Active Employees</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {timelineAnalytics?.employeeActivity?.slice(0, 10).map((employee, index) => (
                  <div key={employee.employeeId} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-green-600">{index + 1}</span>
                      </div>
                      <div>
                        <div className="font-medium">{employee.employeeName}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          Last active: {format(parseISO(employee.lastActivity), 'MMM d, yyyy')}
                        </div>
                      </div>
                    </div>
                    <Badge variant="secondary">{employee.eventCount} events</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workforce" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Hire vs Departure Trends */}
            <Card>
              <CardHeader>
                <CardTitle>Hiring Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {workforceHireTrendChart && (
                    <Bar data={workforceHireTrendChart} options={chartOptions} />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Role Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Role Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {workforceAnalytics?.roleDistribution?.map((role, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/20 rounded-full flex items-center justify-center">
                          <Briefcase className="h-4 w-4 text-purple-600" />
                        </div>
                        <div>
                          <div className="font-medium">{role.role}</div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {role.percentage}% of workforce
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary">{role.count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Salary Ranges */}
          <Card>
            <CardHeader>
              <CardTitle>Salary Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {workforceAnalytics?.salaryRanges?.map((range, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="text-lg font-bold text-green-600">
                      ${range.avgSalary.toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {range.range} range
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {range.count} employees
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="global" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Global Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Global Workforce Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {globalCountryChart && (
                    <Bar data={globalCountryChart} options={chartOptions} />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Country Details */}
            <Card>
              <CardHeader>
                <CardTitle>Country Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-80 overflow-y-auto">
                  {globalAnalytics?.countries?.map((country, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded">
                      <div className="flex items-center gap-3">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="font-medium">{country.name}</div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {country.employees} employees
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-green-600">
                          {country.currency} {country.avgSalary.toLocaleString()}
                        </div>
                        <div className="text-xs text-gray-500">avg salary</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Compliance Status */}
          <Card>
            <CardHeader>
              <CardTitle>Compliance Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {globalAnalytics?.complianceStatus?.map((country, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{country.country}</span>
                      <Badge variant={country.complianceScore > 80 ? "success" : country.complianceScore > 60 ? "secondary" : "danger"}>
                        {country.complianceScore}%
                      </Badge>
                    </div>
                    {country.issues.length > 0 && (
                      <div className="text-xs text-red-600">
                        {country.issues.length} compliance issues
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AnalyticsDashboard;
