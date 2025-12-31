import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingSpinner, LoadingOverlay } from '../components/ui/LoadingStates';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import {
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  Clock,
  Filter,
  Download,
  TrendingUp,
  TrendingDown,
  Eye,
  EyeOff
} from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import { api } from '../lib/api';

interface AnomalyDetection {
  id: string;
  type: 'spike' | 'drop' | 'unusual_pattern';
  description: string;
  severity: 'low' | 'medium' | 'high';
  affectedAmount: number;
  date: string;
  category?: string;
  confidence: number;
}

interface AnomalyAlert {
  id: string;
  companyId: string;
  expenseId: string | null;
  type: string;
  reason: string | null;
  score: number;
  status: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  expense?: {
    id: string;
    amount: number;
    description: string;
    category: string;
    date: string;
  };
}

interface AnomalyStats {
  total: number;
  open: number;
  reviewed: number;
  high: number;
  medium: number;
  low: number;
}

const Anomalies: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [anomalies, setAnomalies] = useState<AnomalyDetection[]>([]);
  const [alerts, setAlerts] = useState<AnomalyAlert[]>([]);
  const [stats, setStats] = useState<AnomalyStats>({
    total: 0,
    open: 0,
    reviewed: 0,
    high: 0,
    medium: 0,
    low: 0
  });
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<string>('detected');
  const { addToast } = useToast() as any;

  useEffect(() => {
    loadAnomalyData();
  }, [selectedPeriod]);

  const loadAnomalyData = async () => {
    setLoading(true);
    try {
      const [anomaliesRes, alertsRes] = await Promise.all([
        api.get(`/analytics/anomalies?days=${selectedPeriod}`),
        api.get('/analytics')
      ]);

      setAnomalies(anomaliesRes.data.anomalies);
      setAlerts(alertsRes.data.anomalies || []);

      // Calculate stats
      const anomalyStats = calculateStats(anomaliesRes.data.anomalies, alertsRes.data.anomalies || []);
      setStats(anomalyStats);

    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Failed to load anomalies',
        description: error.message || 'Unable to load anomaly data'
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (anomalies: AnomalyDetection[], alerts: AnomalyAlert[]): AnomalyStats => {
    const stats: AnomalyStats = {
      total: anomalies.length + alerts.length,
      open: alerts.filter(a => a.status === 'Open').length,
      reviewed: alerts.filter(a => a.status === 'Reviewed').length,
      high: 0,
      medium: 0,
      low: 0
    };

    // Count severities from detected anomalies
    anomalies.forEach(anomaly => {
      if (anomaly.severity === 'high') stats.high++;
      else if (anomaly.severity === 'medium') stats.medium++;
      else if (anomaly.severity === 'low') stats.low++;
    });

    // Count severities from alerts (map score to severity)
    alerts.forEach(alert => {
      if (alert.score >= 3.5) stats.high++;
      else if (alert.score >= 3) stats.medium++;
      else stats.low++;
    });

    return stats;
  };

  const handleRecomputeAnomalies = async () => {
    setLoading(true);
    try {
      await api.post('/analytics/anomalies/recompute');
      await loadAnomalyData();
      addToast({
        type: 'success',
        title: 'Anomalies recomputed',
        description: 'Anomaly detection has been refreshed'
      });
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Failed to recompute anomalies',
        description: error.message || 'Unable to refresh anomaly data'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReviewAnomaly = async (anomalyId: string) => {
    try {
      await api.post(`/analytics/anomalies/${anomalyId}/review`);
      await loadAnomalyData();
      addToast({
        type: 'success',
        title: 'Anomaly reviewed',
        description: 'Anomaly has been marked as reviewed'
      });
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Failed to review anomaly',
        description: error.message || 'Unable to update anomaly status'
      });
    }
  };


  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'high': return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'medium': return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'low': return <AlertTriangle className="h-5 w-5 text-blue-500" />;
      default: return <AlertTriangle className="h-5 w-5 text-gray-500" />;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const filteredAnomalies = anomalies.filter(anomaly => {
    if (filterSeverity !== 'all' && anomaly.severity !== filterSeverity) return false;
    return true;
  });

  const filteredAlerts = alerts.filter(alert => {
    if (filterStatus !== 'all' && alert.status.toLowerCase() !== filterStatus) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Anomaly Detection
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Monitor and manage spending anomalies and security alerts
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleRecomputeAnomalies}
            disabled={loading}
            variant="secondary"
          >
            {loading ? <LoadingSpinner size="sm" className="mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Refresh
          </Button>
          <Button variant="secondary">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Anomalies</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              Detected issues
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Alerts</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.open}</div>
            <p className="text-xs text-muted-foreground">
              Require attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviewed</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.reviewed}</div>
            <p className="text-xs text-muted-foreground">
              Resolved issues
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.high}</div>
            <p className="text-xs text-muted-foreground">
              Critical anomalies
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Medium Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.medium}</div>
            <p className="text-xs text-muted-foreground">
              Moderate anomalies
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.low}</div>
            <p className="text-xs text-muted-foreground">
              Minor anomalies
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="detected">Detected Anomalies</TabsTrigger>
          <TabsTrigger value="alerts">Alert History</TabsTrigger>
        </TabsList>

        <TabsContent value="detected" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">Period:</label>
                  <select
                    value={selectedPeriod}
                    onChange={(e) => setSelectedPeriod(Number(e.target.value))}
                    className="px-3 py-1 border rounded-md text-sm"
                  >
                    <option value={7}>Last 7 days</option>
                    <option value={30}>Last 30 days</option>
                    <option value={90}>Last 90 days</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">Severity:</label>
                  <select
                    value={filterSeverity}
                    onChange={(e) => setFilterSeverity(e.target.value)}
                    className="px-3 py-1 border rounded-md text-sm"
                  >
                    <option value="all">All Severities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Detected Anomalies List */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Anomalies</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredAnomalies.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No anomalies detected in the selected period.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredAnomalies.map((anomaly) => (
                    <div key={anomaly.id} className="flex items-start gap-4 p-4 border rounded-lg">
                      {getSeverityIcon(anomaly.severity)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">{anomaly.description}</h4>
                          <Badge variant={anomaly.severity === 'high' ? 'danger' : anomaly.severity === 'medium' ? 'warning' : 'secondary'}>
                            {anomaly.severity}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <span>{formatCurrency(anomaly.affectedAmount)}</span>
                          <span>{formatDate(anomaly.date)}</span>
                          {anomaly.category && <span>{anomaly.category}</span>}
                          <span>{(anomaly.confidence * 100).toFixed(0)}% confidence</span>
                        </div>
                        <div className="mt-2">
                          {anomaly.type === 'spike' && (
                            <Badge variant="danger">
                              <TrendingUp className="h-3 w-3 mr-1" />
                              Spending Spike
                            </Badge>
                          )}
                          {anomaly.type === 'drop' && (
                            <Badge variant="success">
                              <TrendingDown className="h-3 w-3 mr-1" />
                              Spending Drop
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-6">
          {/* Alert Filters */}
          <Card>
            <CardHeader>
              <CardTitle>Alert Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">Status:</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-3 py-1 border rounded-md text-sm"
                  >
                    <option value="all">All Status</option>
                    <option value="open">Open</option>
                    <option value="reviewed">Reviewed</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Alerts History */}
          <Card>
            <CardHeader>
              <CardTitle>Alert History</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredAlerts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No alerts found.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredAlerts.map((alert) => (
                    <div key={alert.id} className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0">
                        {alert.status === 'Open' ? (
                          <Clock className="h-5 w-5 text-yellow-500" />
                        ) : (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">{alert.type}</h4>
                          <Badge variant={alert.status === 'Open' ? 'warning' : 'success'}>
                            {alert.status}
                          </Badge>
                        </div>
                        {alert.reason && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            {alert.reason}
                          </p>
                        )}
                        {alert.expense && (
                          <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            <p>Expense: {alert.expense.description}</p>
                            <p>Amount: {formatCurrency(alert.expense.amount)} | Category: {alert.expense.category}</p>
                          </div>
                        )}
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span>Score: {alert.score.toFixed(2)}</span>
                          <span>Created: {formatDate(alert.createdAt)}</span>
                          {alert.reviewedAt && (
                            <span>Reviewed: {formatDate(alert.reviewedAt)}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        {alert.status === 'Open' && (
                          <Button
                            size="sm"
                            onClick={() => handleReviewAnomaly(alert.id)}
                            variant="secondary"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Review
                          </Button>
                        )}
                        {alert.status === 'Reviewed' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled
                          >
                            <EyeOff className="h-4 w-4 mr-1" />
                            Reviewed
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {loading && <LoadingOverlay isVisible={loading} message="Loading anomalies..."><div>Loading...</div></LoadingOverlay>}
    </div>
  );
};

export default Anomalies;
