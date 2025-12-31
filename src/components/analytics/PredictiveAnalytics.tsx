import React, { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { LoadingSpinner } from '../ui/LoadingStates';
import {
  TrendingUp,
  AlertTriangle,
  Brain,
  DollarSign,
  BarChart3,
  Zap,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Settings,
  RefreshCw,
  Download
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import { api } from '../../lib/api';
import { toast } from '../../hooks/use-toast';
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
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface PredictiveAnalyticsProps {
  expenses?: any[];
  invoices?: any[];
  historicalData?: any[];
}

interface PredictiveModel {
  id: string;
  name: string;
  type: string;
  accuracy?: number;
  features: string[];
  target: string;
  isActive: boolean;
  trainedAt?: string;
  lastUsedAt?: string;
}

interface Prediction {
  id: string;
  modelId: string;
  input: any;
  output: any;
  confidence: number;
  entityType: string;
  entityId: string;
  predictionType: string;
  createdAt: string;
  expiresAt?: string;
}

interface ForecastData {
  month: string;
  predicted: number;
  actual?: number;
  confidence: number;
  trend: 'up' | 'down' | 'stable';
}

interface AnomalyData {
  id: string;
  type: 'expense' | 'revenue' | 'cashflow';
  description: string;
  impact: number;
  confidence: number;
  timestamp: Date;
  severity: 'low' | 'medium' | 'high';
}

export const PredictiveAnalytics: React.FC<PredictiveAnalyticsProps> = ({
  expenses: _expenses = [],
  invoices: _invoices = [],
  historicalData: _historicalData = []
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<'3months' | '6months' | '12months'>('6months');
  const [showAnomalies, setShowAnomalies] = useState(true);
  const [loading, setLoading] = useState(true);
  const [models, setModels] = useState<PredictiveModel[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'forecast' | 'insights' | 'models' | 'anomalies' | 'scenarios'>('forecast');
  // Fetch predictive analytics data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [modelsRes, predictionsRes] = await Promise.all([
          api.get('/predictive-analytics/models'),
          api.get('/predictive-analytics/predictions')
        ]);

        setModels(modelsRes.data || []);
        setPredictions(predictionsRes.data || []);

        if (modelsRes.data?.length > 0) {
          setSelectedModel(modelsRes.data[0].id);
        }
      } catch (error) {
        console.error('Failed to fetch predictive analytics data:', error);
        toast.error("Failed to load analytics data", {
          title: "Failed to load analytics data",
          description: "Unable to fetch predictive models and predictions",
          variant: "error",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Generate forecast data from predictions
  const forecastData: ForecastData[] = useMemo(() => {
    if (predictions.length === 0) {
      // Fallback to mock data if no predictions available
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const currentMonth = new Date().getMonth();

      return months.slice(currentMonth, currentMonth + 6).map((month, index) => {
        const baseValue = 45000 + Math.random() * 15000;
        const trend = index > 2 ? 'up' : Math.random() > 0.5 ? 'up' : 'down';
        const confidence = 75 + Math.random() * 20;

        return {
          month,
          predicted: Math.round(baseValue + (trend === 'up' ? index * 2000 : -index * 1000)),
          confidence: Math.round(confidence),
          trend
        };
      });
    }

    // Use real prediction data
    const revenuePredictions = predictions.filter(p =>
      p.predictionType === 'revenue_forecast' && p.entityType === 'company'
    );

    if (revenuePredictions.length === 0) {
      return [];
    }

    // Group by month and calculate averages
    const monthlyPredictions = revenuePredictions.reduce((acc, pred) => {
      const month = new Date(pred.createdAt).toLocaleDateString('en-US', { month: 'short' });
      if (!acc[month]) {
        acc[month] = [];
      }
      acc[month].push(pred);
      return acc;
    }, {} as Record<string, Prediction[]>);

    return Object.entries(monthlyPredictions).slice(0, 6).map(([month, preds]) => {
      const avgPrediction = preds.reduce((sum, p) => sum + (p.output.predicted || 0), 0) / preds.length;
      const avgConfidence = preds.reduce((sum, p) => sum + p.confidence, 0) / preds.length;

      // Determine trend based on prediction values
      const trend = avgPrediction > 50000 ? 'up' : avgPrediction < 30000 ? 'down' : 'stable';

      return {
        month,
        predicted: Math.round(avgPrediction),
        confidence: Math.round(avgConfidence),
        trend
      };
    });
  }, [predictions]);

  // Mock anomalies detection
  const anomalies: AnomalyData[] = useMemo(() => [
    {
      id: '1',
      type: 'expense',
      description: 'Unusual spike in office supplies expense (45% above normal)',
      impact: -1250,
      confidence: 89,
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      severity: 'medium'
    },
    {
      id: '2',
      type: 'revenue',
      description: 'Revenue growth rate 15% below seasonal average',
      impact: -8500,
      confidence: 92,
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      severity: 'high'
    },
    {
      id: '3',
      type: 'cashflow',
      description: 'Cash flow pattern suggests potential liquidity issue in 30 days',
      impact: -22000,
      confidence: 78,
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      severity: 'high'
    }
  ], []);

  // AI Insights from predictions
  const aiInsights = useMemo(() => {
    if (predictions.length === 0) {
      return [
        {
          title: 'Cash Flow Optimization',
          description: 'Based on current patterns, accelerating invoice collection by 5 days could improve cash flow by $12,500 monthly.',
          impact: 'positive' as const,
          confidence: 91,
          category: 'cashflow'
        },
        {
          title: 'Expense Reduction Opportunity',
          description: 'AI detected potential 18% savings in subscription services. Review of unused licenses recommended.',
          impact: 'positive' as const,
          confidence: 87,
          category: 'expense'
        },
        {
          title: 'Revenue Growth Prediction',
          description: 'Seasonal analysis suggests 22% revenue increase likely in Q4. Consider increasing inventory levels.',
          impact: 'positive' as const,
          confidence: 83,
          category: 'revenue'
        }
      ];
    }

    // Generate insights from real prediction data
    const insights = [];

    // Revenue insights
    const revenuePreds = predictions.filter(p => p.predictionType.includes('revenue'));
    if (revenuePreds.length > 0) {
      const avgGrowth = revenuePreds.reduce((sum, p) => sum + (p.output.growthRate || 0), 0) / revenuePreds.length;
      insights.push({
        title: 'Revenue Growth Prediction',
        description: `AI predicts ${avgGrowth > 0 ? 'positive' : 'negative'} revenue growth of ${Math.abs(avgGrowth).toFixed(1)}% based on current trends.`,
        impact: avgGrowth > 0 ? 'positive' as const : 'negative' as const,
        confidence: Math.round(revenuePreds.reduce((sum, p) => sum + p.confidence, 0) / revenuePreds.length),
        category: 'revenue'
      });
    }

    // Expense insights
    const expensePreds = predictions.filter(p => p.predictionType.includes('expense'));
    if (expensePreds.length > 0) {
      const savings = expensePreds.reduce((sum, p) => sum + (p.output.potentialSavings || 0), 0);
      if (savings > 0) {
        insights.push({
          title: 'Expense Reduction Opportunity',
          description: `AI identified $${savings.toLocaleString()} in potential savings through optimized spending patterns.`,
          impact: 'positive' as const,
          confidence: Math.round(expensePreds.reduce((sum, p) => sum + p.confidence, 0) / expensePreds.length),
          category: 'expense'
        });
      }
    }

    // Risk insights
    const riskPreds = predictions.filter(p => p.predictionType.includes('risk'));
    if (riskPreds.length > 0) {
      const highRiskPreds = riskPreds.filter(p => p.output.riskLevel === 'high');
      if (highRiskPreds.length > 0) {
        insights.push({
          title: 'Risk Mitigation Required',
          description: `${highRiskPreds.length} high-risk areas identified. Immediate attention recommended to prevent potential issues.`,
          impact: 'negative' as const,
          confidence: Math.round(highRiskPreds.reduce((sum, p) => sum + p.confidence, 0) / highRiskPreds.length),
          category: 'risk'
        });
      }
    }

    return insights.length > 0 ? insights : [
      {
        title: 'No AI Insights Available',
        description: 'AI models are still learning from your data. Insights will be available once sufficient data is collected.',
        impact: 'neutral' as const,
        confidence: 0,
        category: 'general'
      }
    ];
  }, [predictions]);

  const chartData = {
    labels: forecastData.map(d => d.month),
    datasets: [
      {
        label: 'Predicted Revenue',
        data: forecastData.map(d => d.predicted),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Confidence Interval',
        data: forecastData.map(d => d.predicted * (0.9 + Math.random() * 0.1)),
        borderColor: 'rgba(59, 130, 246, 0.3)',
        backgroundColor: 'rgba(59, 130, 246, 0.05)',
        borderDash: [5, 5],
        tension: 0.4,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Revenue Forecast (6 Months)',
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Brain className="h-6 w-6 text-blue-500" />
            AI Predictive Analytics
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            AI-powered financial forecasting and insights
          </p>
        </div>
        <div className="flex items-center gap-2">
          {models.length > 0 && (
            <Select value={selectedModel} onValueChange={setSelectedModel} options={models.map(model => ({ value: model.id, label: model.name }))} >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select Model" />
              </SelectTrigger>
              <SelectContent>
                {models.map(model => (
                  <SelectItem key={model.id} value={model.id}>
                    {model.name} ({model.accuracy ? `${model.accuracy}%` : 'Training'})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button variant="secondary" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setShowAnomalies(!showAnomalies)}>
            <Eye className="h-4 w-4 mr-2" />
            {showAnomalies ? 'Hide' : 'Show'} Anomalies
          </Button>
          <Button variant="secondary" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Revenue Forecast</p>
                  <p className="text-2xl font-bold text-green-600">
                    ${forecastData.length > 0 ? (forecastData[0].predicted / 1000).toFixed(1) : '0'}K
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    <span className="text-sm text-green-600">
                      {forecastData.length > 0 ? `${forecastData[0].confidence}%` : 'N/A'} confidence
                    </span>
                  </div>
                </div>
                <DollarSign className="h-8 w-8 text-green-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Models</p>
                  <p className="text-2xl font-bold text-blue-600">{models.filter(m => m.isActive).length}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Brain className="h-4 w-4 text-blue-500" />
                    <span className="text-sm text-blue-600">
                      {models.length > 0
                        ? `${Math.round(models.reduce((sum, m) => sum + (m.accuracy || 0), 0) / models.length)}% avg accuracy`
                        : 'No models'
                      }
                    </span>
                  </div>
                </div>
                <Zap className="h-8 w-8 text-blue-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Predictions Made</p>
                  <p className="text-2xl font-bold text-purple-600">{predictions.length}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Target className="h-4 w-4 text-purple-500" />
                    <span className="text-sm text-purple-600">
                      {predictions.length > 0
                        ? `${Math.round(predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length)}% avg confidence`
                        : 'No predictions'
                      }
                    </span>
                  </div>
                </div>
                <BarChart3 className="h-8 w-8 text-purple-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Risk Alerts</p>
                  <p className="text-2xl font-bold text-red-600">
                    {predictions.filter(p => p.predictionType.includes('risk') && p.output.riskLevel === 'high').length}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    <span className="text-sm text-red-600">High priority</span>
                  </div>
                </div>
                <Target className="h-8 w-8 text-red-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs className="space-y-6" value="forecast" onValueChange={(value: string) => setActiveTab(value as typeof activeTab)} defaultCheckedValue="forecast">
        <TabsList>
          <TabsTrigger value="forecast">Revenue Forecast</TabsTrigger>
          <TabsTrigger value="insights">AI Insights</TabsTrigger>
          <TabsTrigger value="models">AI Models</TabsTrigger>
          <TabsTrigger value="anomalies">Anomaly Detection</TabsTrigger>
          <TabsTrigger value="scenarios">What-If Scenarios</TabsTrigger>
        </TabsList>

        <TabsContent value="forecast" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Revenue Forecasting</CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant={selectedPeriod === '3months' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setSelectedPeriod('3months')}
                  >
                    3 Months
                  </Button>
                  <Button
                    variant={selectedPeriod === '6months' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setSelectedPeriod('6months')}
                  >
                    6 Months
                  </Button>
                  <Button
                    variant={selectedPeriod === '12months' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setSelectedPeriod('12months')}
                  >
                    12 Months
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <Line data={chartData} options={chartOptions} />
              </div>

              {/* Forecast Details */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {forecastData.slice(0, 3).map((data, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{data.month}</span>
                      <Badge variant={data.trend === 'up' ? 'success' : 'danger'}>
                        {data.trend === 'up' ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3" />
                        )}
                      </Badge>
                    </div>
                    <p className="text-2xl font-bold">${(data.predicted / 1000).toFixed(0)}K</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Confidence: {data.confidence}%
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {aiInsights.map((insight, index) => (
              <Card key={index} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{insight.title}</CardTitle>
                    <Badge variant={insight.impact === 'positive' ? 'success' : 'danger'}>
                      {insight.impact === 'positive' ? 'Opportunity' : 'Risk'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {insight.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Brain className="h-4 w-4 text-blue-500" />
                      <span className="text-sm font-medium">{insight.confidence}% confidence</span>
                    </div>
                    <Button variant="ghost" size="sm">
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="models" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>AI Predictive Models</CardTitle>
              <CardContent>
                Manage and monitor your AI models for accurate predictions
              </CardContent>
            </CardHeader>
            <CardContent>
              {models.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Brain className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No AI Models Yet</h3>
                  <p>AI models will be trained automatically as you use the system.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {models.map((model) => (
                    <div key={model.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <Brain className="h-6 w-6 text-blue-500" />
                          <div>
                            <h4 className="font-medium">{model.name}</h4>
                            <p className="text-sm text-muted-foreground capitalize">
                              {model.type.replace(/_/g, ' ')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={model.isActive ? 'success' : 'secondary'}>
                            {model.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          {model.accuracy && (
                            <Badge variant="secondary">
                              {model.accuracy}% accuracy
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                        <div>
                          <p className="text-sm font-medium">Target</p>
                          <p className="text-sm text-muted-foreground capitalize">
                            {model.target.replace(/_/g, ' ')}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium">Features</p>
                          <p className="text-sm text-muted-foreground">
                            {model.features.length} variables
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium">Last Trained</p>
                          <p className="text-sm text-muted-foreground">
                            {model.trainedAt ? new Date(model.trainedAt).toLocaleDateString() : 'Never'}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium">Last Used</p>
                          <p className="text-sm text-muted-foreground">
                            {model.lastUsedAt ? new Date(model.lastUsedAt).toLocaleDateString() : 'Never'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-1">
                          {model.features.slice(0, 5).map((feature, index) => (
                            <Badge key={index} variant="secondary" >
                              {feature}
                            </Badge>
                          ))}
                          {model.features.length > 5 && (
                            <Badge variant="secondary">
                              +{model.features.length - 5} more
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm">
                            Retrain
                          </Button>
                          <Button
                            variant={model.isActive ? "ghost" : "secondary"}
                            size="sm"
                          >
                            {model.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="anomalies" className="space-y-6">
          {showAnomalies && (
            <div className="space-y-4">
              {anomalies.map((anomaly) => (
                <Card key={anomaly.id} className={`border-l-4 ${
                  anomaly.severity === 'high' ? 'border-l-red-500' :
                  anomaly.severity === 'medium' ? 'border-l-yellow-500' : 'border-l-blue-500'
                }`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className={`h-5 w-5 mt-0.5 ${
                          anomaly.severity === 'high' ? 'text-red-500' :
                          anomaly.severity === 'medium' ? 'text-yellow-500' : 'text-blue-500'
                        }`} />
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={
                              anomaly.severity === 'high' ? 'danger' :
                              anomaly.severity === 'medium' ? 'warning' : 'secondary'
                            }>
                              {anomaly.severity.toUpperCase()}
                            </Badge>
                            <Badge variant="secondary">{anomaly.type}</Badge>
                          </div>
                          <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                            {anomaly.description}
                          </h4>
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <span>Impact: <span className="font-medium text-red-600">${Math.abs(anomaly.impact).toLocaleString()}</span></span>
                            <span>Confidence: {anomaly.confidence}%</span>
                            <span>{anomaly.timestamp.toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm">
                          Investigate
                        </Button>
                        <Button variant="ghost" size="sm">
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="scenarios" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>What-If Scenarios</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2">Scenario: 20% Price Increase</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    What would happen if we increased all prices by 20%?
                  </p>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm font-medium">Revenue Impact</p>
                      <p className="text-lg font-bold text-green-600">+$45.2K</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Customer Retention</p>
                      <p className="text-lg font-bold text-yellow-600">-8%</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Net Profit</p>
                      <p className="text-lg font-bold text-green-600">+$32.1K</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2">Scenario: New Market Expansion</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    What if we expanded to 2 new markets?
                  </p>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm font-medium">Revenue Impact</p>
                      <p className="text-lg font-bold text-green-600">+$78.5K</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Cost Increase</p>
                      <p className="text-lg font-bold text-red-600">+$25.3K</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">ROI</p>
                      <p className="text-lg font-bold text-green-600">310%</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
