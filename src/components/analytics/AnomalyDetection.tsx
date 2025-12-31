import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Checkbox } from '../ui/Checkbox';
import { Alert, AlertDescription } from '../ui/Alert';
import {
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Settings,
  Bell,
  BellOff,
  Eye,
  EyeOff,
  Filter,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  Zap,
  Shield,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from '../../hooks/use-toast';
import { useTabUrlSync } from '../../hooks/useTabUrlSync';

interface Anomaly {
  id: string;
  type: 'amount_outlier' | 'duplicate_transaction' | 'unusual_frequency' | 'policy_violation' | 'spending_spike' | 'vendor_anomaly';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  amount?: number;
  confidence: number;
  detectedAt: string;
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  category?: string;
  employeeId?: string;
  employeeName?: string;
  expenseId?: string;
  suggestedAction?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

interface AnomalyRule {
  id: string;
  name: string;
  description: string;
  type: string;
  threshold: number;
  enabled: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category?: string;
}

interface AnomalyStats {
  totalAnomalies: number;
  openAnomalies: number;
  resolvedToday: number;
  bySeverity: Record<string, number>;
  byType: Record<string, number>;
  detectionRate: number;
  falsePositiveRate: number;
}

export const AnomalyDetection: React.FC = () => {
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'dashboard',
    validTabs: ['dashboard', 'alerts', 'rules', 'analytics', 'settings'],
    tabParam: 'tab'
  });

  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [rules, setRules] = useState<AnomalyRule[]>([]);
  const [stats, setStats] = useState<AnomalyStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [recomputing, setRecomputing] = useState(false);
  const [selectedAnomaly, setSelectedAnomaly] = useState<Anomaly | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    loadAnomalies();
    loadRules();
    loadStats();
  }, []);

  const loadAnomalies = async () => {
    try {
      setLoading(true);
      const response = await api.get('/analytics/anomalies');
      setAnomalies(response.data.anomalies || []);
    } catch (error) {
      console.error('Failed to load anomalies:', error);
      toast('Failed to load anomalies', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadRules = async () => {
    try {
      const response = await api.get('/analytics/anomaly-rules');
      setRules(response.data.rules || []);
    } catch (error) {
      console.error('Failed to load rules:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await api.get('/analytics/anomaly-stats');
      setStats(response.data.stats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleRecomputeAnomalies = async () => {
    try {
      setRecomputing(true);
      await api.post('/analytics/anomalies/recompute');
      await loadAnomalies();
      await loadStats();
      toast('Anomalies recomputed successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to recompute anomalies', 'error');
    } finally {
      setRecomputing(false);
    }
  };

  const handleUpdateAnomalyStatus = async (anomalyId: string, status: Anomaly['status'], notes?: string) => {
    try {
      await api.post(`/analytics/anomalies/${anomalyId}/status`, { status, notes });
      await loadAnomalies();
      await loadStats();
      toast('Anomaly status updated', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to update anomaly status', 'error');
    }
  };

  const handleUpdateRule = async (ruleId: string, updates: Partial<AnomalyRule>) => {
    try {
      await api.patch(`/analytics/anomaly-rules/${ruleId}`, updates);
      await loadRules();
      toast('Rule updated successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to update rule', 'error');
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-700 bg-red-100 dark:bg-red-900/30';
      case 'high': return 'text-orange-700 bg-orange-100 dark:bg-orange-900/30';
      case 'medium': return 'text-yellow-700 bg-yellow-100 dark:bg-yellow-900/30';
      case 'low': return 'text-blue-700 bg-blue-100 dark:bg-blue-900/30';
      default: return 'text-gray-700 bg-gray-100 dark:bg-gray-900/30';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <XCircle className="h-4 w-4" />;
      case 'high': return <AlertTriangle className="h-4 w-4" />;
      case 'medium': return <AlertCircle className="h-4 w-4" />;
      case 'low': return <Clock className="h-4 w-4" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'text-red-700 bg-red-100 dark:bg-red-900/30';
      case 'investigating': return 'text-yellow-700 bg-yellow-100 dark:bg-yellow-900/30';
      case 'resolved': return 'text-green-700 bg-green-100 dark:bg-green-900/30';
      case 'dismissed': return 'text-gray-700 bg-gray-100 dark:bg-gray-900/30';
      default: return 'text-gray-700 bg-gray-100 dark:bg-gray-900/30';
    }
  };

  const filteredAnomalies = anomalies.filter(anomaly => {
    if (filterStatus !== 'all' && anomaly.status !== filterStatus) return false;
    if (filterSeverity !== 'all' && anomaly.severity !== filterSeverity) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Anomaly Detection</h1>
          <p className="text-gray-600 dark:text-gray-300">AI-powered fraud detection and spending anomaly alerts</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setNotificationsEnabled(!notificationsEnabled)}
            leftIcon={notificationsEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          >
            {notificationsEnabled ? 'Notifications On' : 'Notifications Off'}
          </Button>
          <Button
            onClick={handleRecomputeAnomalies}
            disabled={recomputing}
            leftIcon={<RefreshCw className={`h-4 w-4 ${recomputing ? 'animate-spin' : ''}`} />}
          >
            {recomputing ? 'Recomputing...' : 'Recompute Anomalies'}
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Anomalies</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalAnomalies}</div>
              <p className="text-xs text-muted-foreground">
                {stats.openAnomalies} open
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Detection Rate</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{(stats.detectionRate * 100).toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground">
                False positive: {(stats.falsePositiveRate * 100).toFixed(1)}%
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.bySeverity.critical || 0}</div>
              <p className="text-xs text-muted-foreground">
                Require immediate attention
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved Today</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.resolvedToday}</div>
              <p className="text-xs text-muted-foreground">
                Actions taken
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
          <TabsTrigger value="rules">Rules</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Recent Anomalies */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Anomalies</CardTitle>
              <CardDescription>Latest detected anomalies requiring attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredAnomalies.slice(0, 5).map((anomaly) => (
                  <div key={anomaly.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <div className="flex items-center space-x-3">
                      {getSeverityIcon(anomaly.severity)}
                      <div>
                        <h4 className="font-medium">{anomaly.title}</h4>
                        <p className="text-sm text-muted-foreground">{anomaly.description}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={getSeverityColor(anomaly.severity) as any}>
                            {anomaly.severity}
                          </Badge>
                          <Badge variant={getStatusColor(anomaly.status) as any}>
                            {anomaly.status}
                          </Badge>
                          {anomaly.amount && (
                            <span className="text-sm font-medium">
                              ${anomaly.amount.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedAnomaly(anomaly)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {anomaly.status === 'open' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleUpdateAnomalyStatus(anomaly.id, 'investigating')}
                        >
                          Investigate
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {filteredAnomalies.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                    <h3 className="text-lg font-medium mb-2">No Anomalies Detected</h3>
                    <p>All spending patterns appear normal.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="status-filter">Status</Label>
                  <Select value={filterStatus} onValueChange={setFilterStatus} options={[
                    { label: 'All Statuses', value: 'all' },
                    { label: 'Open', value: 'open' },
                    { label: 'Investigating', value: 'investigating' },
                    { label: 'Resolved', value: 'resolved' },
                    { label: 'Dismissed', value: 'dismissed' }
                  ]}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="investigating">Investigating</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="dismissed">Dismissed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="severity-filter">Severity</Label>
                  <Select value={filterSeverity} onValueChange={setFilterSeverity} options={[
                    { label: 'All Severities', value: 'all' },
                    { label: 'Critical', value: 'critical' },
                    { label: 'High', value: 'high' },
                    { label: 'Medium', value: 'medium' },
                    { label: 'Low', value: 'low' }
                  ]}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Severities</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setFilterStatus('all');
                      setFilterSeverity('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Anomalies Table */}
          <Card>
            <CardHeader>
              <CardTitle>Anomaly Alerts ({filteredAnomalies.length})</CardTitle>
              <CardDescription>Comprehensive list of all detected anomalies</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Detected</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAnomalies.map((anomaly) => (
                    <TableRow key={anomaly.id}>
                      <TableCell className="font-medium">{anomaly.type.replace('_', ' ')}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{anomaly.title}</div>
                          <div className="text-sm text-muted-foreground">{anomaly.description}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getSeverityColor(anomaly.severity) as any}>
                          {anomaly.severity}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {anomaly.amount ? `$${anomaly.amount.toLocaleString()}` : '-'}
                      </TableCell>
                      <TableCell>{(anomaly.confidence * 100).toFixed(0)}%</TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(anomaly.status) as any}>
                          {anomaly.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(anomaly.detectedAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedAnomaly(anomaly)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {anomaly.status === 'open' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleUpdateAnomalyStatus(anomaly.id, 'investigating')}
                              >
                                Investigate
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleUpdateAnomalyStatus(anomaly.id, 'resolved')}
                              >
                                Resolve
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rules Tab */}
        <TabsContent value="rules" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Detection Rules</CardTitle>
              <CardDescription>Configure anomaly detection rules and thresholds</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {rules.map((rule) => (
                  <div key={rule.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-medium">{rule.name}</h4>
                        <Badge variant={getSeverityColor(rule.severity) as any}>
                          {rule.severity}
                        </Badge>
                        <Badge variant={rule.enabled ? 'success' : 'secondary' as any}>
                          {rule.enabled ? 'Enabled' : 'Disabled'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{rule.description}</p>
                      <div className="flex items-center gap-4 text-sm">
                        <span>Type: {rule.type}</span>
                        <span>Threshold: {rule.threshold}</span>
                        {rule.category && <span>Category: {rule.category}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleUpdateRule(rule.id, { enabled: !rule.enabled })}
                      >
                        {rule.enabled ? 'Disable' : 'Enable'}
                      </Button>
                      <Button variant="secondary" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Anomalies by Type</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats?.byType && Object.entries(stats.byType).map(([type, count]) => (
                    <div key={type} className="flex justify-between items-center">
                      <span className="capitalize">{type.replace('_', ' ')}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{ width: `${(count / stats.totalAnomalies) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium w-8">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Anomalies by Severity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats?.bySeverity && Object.entries(stats.bySeverity).map(([severity, count]) => (
                    <div key={severity} className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        {getSeverityIcon(severity)}
                        <span className="capitalize">{severity}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              severity === 'critical' ? 'bg-red-600' :
                              severity === 'high' ? 'bg-orange-600' :
                              severity === 'medium' ? 'bg-yellow-600' : 'bg-blue-600'
                            }`}
                            style={{ width: `${(count / stats.totalAnomalies) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium w-8">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>Configure how you receive anomaly alerts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Email Notifications</h4>
                  <p className="text-sm text-muted-foreground">Receive anomaly alerts via email</p>
                </div>
                <Checkbox
                  checked={notificationsEnabled}
                  onCheckedChange={setNotificationsEnabled}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Critical Alerts Only</h4>
                  <p className="text-sm text-muted-foreground">Only notify for critical and high-severity anomalies</p>
                </div>
                <Checkbox defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Daily Summary</h4>
                  <p className="text-sm text-muted-foreground">Receive daily summary of all anomalies</p>
                </div>
                <Checkbox defaultChecked />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
