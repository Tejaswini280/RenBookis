import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import {
  Building2,
  Users,
  DollarSign,
  TrendingUp,
  ShoppingCart,
  FileText,
  Target,
  AlertCircle,
  CheckCircle,
  BarChart3,
  Activity,
  Zap,
  Calendar
} from 'lucide-react';

interface BusinessMetric {
  id: string;
  category: 'finance' | 'operations' | 'hr' | 'sales' | 'compliance';
  title: string;
  value: string | number;
  change: number;
  trend: 'up' | 'down' | 'stable';
  status: 'healthy' | 'warning' | 'critical';
  description: string;
}

interface BusinessProcess {
  id: string;
  name: string;
  status: 'active' | 'pending' | 'blocked' | 'completed';
  progress: number;
  priority: 'high' | 'medium' | 'low';
  assignedTo: string;
  dueDate: Date;
  dependencies: string[];
}

interface IntegrationHealth {
  id: string;
  system: string;
  status: 'healthy' | 'degraded' | 'down';
  uptime: number;
  lastSync: Date;
  issues: string[];
}

export const UnifiedBusinessPlatform: React.FC = () => {
  const [selectedView, setSelectedView] = useState<'overview' | 'operations' | 'performance'>('overview');

  // Mock business metrics
  const businessMetrics: BusinessMetric[] = useMemo(() => [
    {
      id: '1',
      category: 'finance',
      title: 'Monthly Revenue',
      value: '$142.5K',
      change: 12.3,
      trend: 'up',
      status: 'healthy',
      description: 'Current month performance'
    },
    {
      id: '2',
      category: 'operations',
      title: 'Active Projects',
      value: 24,
      change: 8.5,
      trend: 'up',
      status: 'healthy',
      description: 'Projects in progress'
    },
    {
      id: '3',
      category: 'hr',
      title: 'Employee Satisfaction',
      value: '87%',
      change: -2.1,
      trend: 'down',
      status: 'warning',
      description: 'Based on recent surveys'
    },
    {
      id: '4',
      category: 'sales',
      title: 'Lead Conversion',
      value: '23.4%',
      change: 5.2,
      trend: 'up',
      status: 'healthy',
      description: 'MQL to SQL conversion rate'
    },
    {
      id: '5',
      category: 'compliance',
      title: 'Compliance Score',
      value: '94%',
      change: 1.8,
      trend: 'up',
      status: 'healthy',
      description: 'SOX and GDPR compliance'
    }
  ], []);

  // Mock business processes
  const businessProcesses: BusinessProcess[] = useMemo(() => [
    {
      id: '1',
      name: 'Q4 Financial Planning',
      status: 'active',
      progress: 75,
      priority: 'high',
      assignedTo: 'Sarah Johnson',
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      dependencies: ['budget-approval', 'forecast-review']
    },
    {
      id: '2',
      name: 'Employee Onboarding',
      status: 'pending',
      progress: 0,
      priority: 'medium',
      assignedTo: 'Mike Chen',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      dependencies: []
    },
    {
      id: '3',
      name: 'System Integration',
      status: 'blocked',
      progress: 45,
      priority: 'high',
      assignedTo: 'Alex Rivera',
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      dependencies: ['api-documentation', 'security-review']
    }
  ], []);

  // Mock integration health
  const integrationHealth: IntegrationHealth[] = useMemo(() => [
    {
      id: '1',
      system: 'CRM System',
      status: 'healthy',
      uptime: 99.9,
      lastSync: new Date(Date.now() - 30 * 60 * 1000),
      issues: []
    },
    {
      id: '2',
      system: 'ERP System',
      status: 'degraded',
      uptime: 97.2,
      lastSync: new Date(Date.now() - 2 * 60 * 60 * 1000),
      issues: ['API rate limiting', 'Data sync delays']
    },
    {
      id: '3',
      system: 'Payment Gateway',
      status: 'healthy',
      uptime: 99.8,
      lastSync: new Date(Date.now() - 15 * 60 * 1000),
      issues: []
    }
  ], []);

  const getStatusColor = (status: BusinessMetric['status'] | BusinessProcess['status'] | IntegrationHealth['status']) => {
    switch (status) {
      case 'healthy':
      case 'active':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'warning':
      case 'pending':
      case 'degraded':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'critical':
      case 'blocked':
      case 'down':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getCategoryIcon = (category: BusinessMetric['category']) => {
    switch (category) {
      case 'finance':
        return <DollarSign className="h-5 w-5" />;
      case 'operations':
        return <Activity className="h-5 w-5" />;
      case 'hr':
        return <Users className="h-5 w-5" />;
      case 'sales':
        return <ShoppingCart className="h-5 w-5" />;
      case 'compliance':
        return <FileText className="h-5 w-5" />;
      default:
        return <BarChart3 className="h-5 w-5" />;
    }
  };

  const overviewStats = useMemo(() => {
    const healthy = businessMetrics.filter(m => m.status === 'healthy').length;
    const totalProcesses = businessProcesses.length;
    const activeProcesses = businessProcesses.filter(p => p.status === 'active').length;
    const healthyIntegrations = integrationHealth.filter(i => i.status === 'healthy').length;

    return {
      healthyMetrics: healthy,
      totalMetrics: businessMetrics.length,
      activeProcesses,
      totalProcesses,
      healthyIntegrations,
      totalIntegrations: integrationHealth.length
    };
  }, [businessMetrics, businessProcesses, integrationHealth]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Building2 className="h-6 w-6 text-blue-500" />
            Unified Business Platform
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Complete business operations management and insights
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm">
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Review
          </Button>
          <Button variant="secondary" size="sm">
            <Target className="h-4 w-4 mr-2" />
            Set Goals
          </Button>
        </div>
      </div>

      {/* Platform Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Business Health</p>
                <p className="text-2xl font-bold text-green-600">{overviewStats.healthyMetrics}/{overviewStats.totalMetrics}</p>
                <div className="mt-2">
                  <Progress value={(overviewStats.healthyMetrics / overviewStats.totalMetrics) * 100} className="h-2" />
                </div>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Processes</p>
                <p className="text-2xl font-bold text-blue-600">{overviewStats.activeProcesses}/{overviewStats.totalProcesses}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Business workflows
                </p>
              </div>
              <Activity className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">System Health</p>
                <p className="text-2xl font-bold text-purple-600">{overviewStats.healthyIntegrations}/{overviewStats.totalIntegrations}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Integrated systems
                </p>
              </div>
              <Zap className="h-8 w-8 text-purple-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Efficiency Score</p>
                <p className="text-2xl font-bold text-orange-600">89%</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Operational efficiency
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-orange-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={selectedView} onValueChange={(value) => setSelectedView(value as any)}>
        <TabsList>
          <TabsTrigger value="overview">Business Overview</TabsTrigger>
          <TabsTrigger value="operations">Operations</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Key Business Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {businessMetrics.map((metric) => (
              <Card key={metric.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(metric.category)}
                      <CardTitle className="text-lg">{metric.title}</CardTitle>
                    </div>
                    <Badge variant={getStatusColor(metric.status)}>
                      {metric.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold">{metric.value}</span>
                      <div className={`flex items-center gap-1 text-sm ${
                        metric.trend === 'up' ? 'text-green-600' :
                        metric.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                      }`}>
                        {metric.trend === 'up' ? (
                          <TrendingUp className="h-4 w-4" />
                        ) : metric.trend === 'down' ? (
                          <TrendingUp className="h-4 w-4 rotate-180" />
                        ) : (
                          <BarChart3 className="h-4 w-4" />
                        )}
                        {Math.abs(metric.change)}%
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {metric.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Integration Health */}
          <Card>
            <CardHeader>
              <CardTitle>System Integration Health</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {integrationHealth.map((integration) => (
                  <div key={integration.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-full ${
                        integration.status === 'healthy' ? 'bg-green-100 text-green-600' :
                        integration.status === 'degraded' ? 'bg-yellow-100 text-yellow-600' :
                        'bg-red-100 text-red-600'
                      }`}>
                        {integration.status === 'healthy' ? (
                          <CheckCircle className="h-5 w-5" />
                        ) : integration.status === 'degraded' ? (
                          <AlertCircle className="h-5 w-5" />
                        ) : (
                          <AlertCircle className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-medium">{integration.system}</h4>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mt-1">
                          <span>Uptime: {integration.uptime}%</span>
                          <span>Last Sync: {integration.lastSync.toLocaleTimeString()}</span>
                        </div>
                        {integration.issues.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {integration.issues.map((issue, index) => (
                              <Badge key={index} variant="danger" >
                                {issue}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <Button variant="secondary" size="sm">
                      Details
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="operations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Business Process Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {businessProcesses.map((process) => (
                  <div key={process.id} className="border rounded-lg p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h4 className="font-medium text-lg mb-2">{process.name}</h4>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <span>Assigned to: {process.assignedTo}</span>
                          <span>Due: {process.dueDate.toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={getStatusColor(process.status)}>
                          {process.status}
                        </Badge>
                        <Badge variant={getStatusColor(process.status)}>
                          {process.priority} priority
                        </Badge>
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Progress</span>
                        <span className="text-sm text-gray-600 dark:text-gray-400">{process.progress}%</span>
                      </div>
                      <Progress value={process.progress} className="h-2" />
                    </div>

                    {process.dependencies.length > 0 && (
                      <div>
                        <span className="text-sm font-medium mb-2 block">Dependencies:</span>
                        <div className="flex flex-wrap gap-1">
                          {process.dependencies.map((dep, index) => (
                            <Badge key={index} variant="secondary" >
                              {dep.replace('-', ' ')}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Top Performing Areas</h4>
                    <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
                      <li>• Revenue growth: +12.3% this quarter</li>
                      <li>• Customer satisfaction: 94% score</li>
                      <li>• Process efficiency: 89% completion rate</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <h4 className="font-medium text-red-900 dark:text-red-100 mb-2">Areas for Improvement</h4>
                    <ul className="space-y-2 text-sm text-red-800 dark:text-red-200">
                      <li>• Employee satisfaction: -2.1% decline</li>
                      <li>• System integration uptime: 97.2%</li>
                      <li>• Process bottlenecks in Q4 planning</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Goals & Objectives</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h4 className="font-medium">Q4 Revenue Target</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">$180K target</p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-600">79%</div>
                      <div className="text-xs text-gray-500">on track</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h4 className="font-medium">Customer Satisfaction</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">95% target</p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-yellow-600">87%</div>
                      <div className="text-xs text-gray-500">needs attention</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h4 className="font-medium">Process Automation</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">80% automated</p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-blue-600">65%</div>
                      <div className="text-xs text-gray-500">in progress</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
