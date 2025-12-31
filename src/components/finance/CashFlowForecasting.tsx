import React, { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  Calendar,
  Target,
  BarChart3,
  LineChart,
  Plus,
  Minus,
  Eye,
  Settings,
  Download,
  Zap
} from 'lucide-react';
import { Line, Bar } from 'react-chartjs-2';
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

interface CashFlowData {
  date: string;
  inflows: number;
  outflows: number;
  netCashFlow: number;
  balance: number;
}

interface ForecastScenario {
  id: string;
  name: string;
  description: string;
  assumptions: Record<string, any>;
  forecastData: CashFlowData[];
  confidence: number;
}

interface LiquidityMetric {
  metric: string;
  value: number;
  status: 'healthy' | 'warning' | 'critical';
  trend: 'up' | 'down' | 'stable';
  description: string;
}

export const CashFlowForecasting: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<'3months' | '6months' | '12months'>('6months');
  const [selectedScenario, setSelectedScenario] = useState<string>('baseline');
  const [showScenarios, setShowScenarios] = useState(false);

  // Mock historical cash flow data
  const historicalData: CashFlowData[] = useMemo(() => {
    const data: CashFlowData[] = [];
    let balance = 50000;

    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      const inflows = Math.random() * 15000 + 5000; // $5K-$20K
      const outflows = Math.random() * 12000 + 3000; // $3K-$15K
      const netCashFlow = inflows - outflows;
      balance += netCashFlow;

      data.push({
        date: date.toISOString().split('T')[0],
        inflows,
        outflows,
        netCashFlow,
        balance
      });
    }
    return data;
  }, []);

  // Mock forecast scenarios
  const forecastScenarios: ForecastScenario[] = useMemo(() => [
    {
      id: 'baseline',
      name: 'Baseline Forecast',
      description: 'Conservative forecast based on current trends',
      assumptions: {
        revenueGrowth: 8,
        expenseGrowth: 5,
        paymentTerms: 30,
        collectionRate: 95
      },
      forecastData: generateForecastData('baseline'),
      confidence: 85
    },
    {
      id: 'optimistic',
      name: 'Optimistic Scenario',
      description: 'Aggressive growth with improved collection',
      assumptions: {
        revenueGrowth: 15,
        expenseGrowth: 3,
        paymentTerms: 15,
        collectionRate: 98
      },
      forecastData: generateForecastData('optimistic'),
      confidence: 65
    },
    {
      id: 'conservative',
      name: 'Conservative Scenario',
      description: 'Slow growth with higher expenses',
      assumptions: {
        revenueGrowth: 3,
        expenseGrowth: 8,
        paymentTerms: 45,
        collectionRate: 88
      },
      forecastData: generateForecastData('conservative'),
      confidence: 75
    }
  ], []);

  function generateForecastData(scenario: string): CashFlowData[] {
    const data: CashFlowData[] = [];
    const lastHistorical = historicalData[historicalData.length - 1];
    let balance = lastHistorical.balance;

    const assumptions = {
      baseline: { revenueGrowth: 0.08, expenseGrowth: 0.05, paymentTerms: 30, collectionRate: 0.95 },
      optimistic: { revenueGrowth: 0.15, expenseGrowth: 0.03, paymentTerms: 15, collectionRate: 0.98 },
      conservative: { revenueGrowth: 0.03, expenseGrowth: 0.08, paymentTerms: 45, collectionRate: 0.88 }
    };

    const params = assumptions[scenario as keyof typeof assumptions] || assumptions.baseline;

    for (let i = 1; i <= 180; i++) { // 6 months forecast
      const date = new Date();
      date.setDate(date.getDate() + i);

      // Calculate seasonal and trend factors
      const monthProgress = date.getMonth() / 11;
      const seasonalFactor = 1 + 0.2 * Math.sin(2 * Math.PI * monthProgress);
      const trendFactor = 1 + (params.revenueGrowth * i / 365);

      const baseRevenue = lastHistorical.inflows * 0.8; // Slightly less than recent average
      const inflows = baseRevenue * seasonalFactor * trendFactor * (0.9 + Math.random() * 0.2);

      const baseExpenses = lastHistorical.outflows * 0.9;
      const expenseTrend = 1 + (params.expenseGrowth * i / 365);
      const outflows = baseExpenses * expenseTrend * (0.8 + Math.random() * 0.4);

      const netCashFlow = inflows - outflows;
      balance += netCashFlow;

      data.push({
        date: date.toISOString().split('T')[0],
        inflows,
        outflows,
        netCashFlow,
        balance
      });
    }
    return data;
  }

  // Liquidity metrics
  const liquidityMetrics: LiquidityMetric[] = useMemo(() => {
    const currentData = historicalData[historicalData.length - 1];
    const forecastData = forecastScenarios.find(s => s.id === selectedScenario)?.forecastData || [];

    // Calculate runways and liquidity ratios
    const monthlyBurn = historicalData.slice(-30).reduce((sum, d) => sum + Math.abs(d.netCashFlow < 0 ? d.netCashFlow : 0), 0) / 30;
    const runwayMonths = monthlyBurn > 0 ? currentData.balance / Math.abs(monthlyBurn) : 999;

    const avgMonthlyInflow = historicalData.slice(-90).reduce((sum, d) => sum + d.inflows, 0) / 90;
    const avgMonthlyOutflow = historicalData.slice(-90).reduce((sum, d) => sum + d.outflows, 0) / 90;
    const liquidityRatio = avgMonthlyInflow / avgMonthlyOutflow;

    return [
      {
        metric: 'Cash Runway',
        value: runwayMonths,
        status: runwayMonths > 12 ? 'healthy' : runwayMonths > 6 ? 'warning' : 'critical',
        trend: runwayMonths > 12 ? 'up' : 'down',
        description: `${runwayMonths.toFixed(1)} months of operating expenses`
      },
      {
        metric: 'Liquidity Ratio',
        value: liquidityRatio,
        status: liquidityRatio > 1.2 ? 'healthy' : liquidityRatio > 1.0 ? 'warning' : 'critical',
        trend: liquidityRatio > 1.0 ? 'up' : 'down',
        description: `Revenue coverage of expenses (${liquidityRatio.toFixed(2)}x)`
      },
      {
        metric: 'Cash Position',
        value: currentData.balance,
        status: currentData.balance > 100000 ? 'healthy' : currentData.balance > 25000 ? 'warning' : 'critical',
        trend: currentData.balance > historicalData[historicalData.length - 31]?.balance ? 'up' : 'down',
        description: `Current cash balance available`
      },
      {
        metric: 'Forecast Confidence',
        value: forecastScenarios.find(s => s.id === selectedScenario)?.confidence || 0,
        status: 'healthy',
        trend: 'stable',
        description: `AI confidence in current forecast`
      }
    ];
  }, [historicalData, selectedScenario, forecastScenarios]);

  const chartData = useMemo(() => {
    const forecastData = forecastScenarios.find(s => s.id === selectedScenario)?.forecastData || [];
    const combinedData = [...historicalData, ...forecastData.slice(0, selectedPeriod === '3months' ? 90 : selectedPeriod === '6months' ? 180 : 365)];

    return {
      labels: combinedData.map(d => new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
      datasets: [
        {
          label: 'Cash Balance',
          data: combinedData.map(d => d.balance),
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 4,
        },
        {
          label: 'Net Cash Flow',
          data: combinedData.map(d => d.netCashFlow),
          borderColor: combinedData.map(d => d.netCashFlow >= 0 ? 'rgb(34, 197, 94)' : 'rgb(239, 68, 68)'),
          backgroundColor: combinedData.map(d => d.netCashFlow >= 0 ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)'),
          type: 'bar' as const,
          yAxisID: 'y1',
        }
      ]
    };
  }, [historicalData, forecastScenarios, selectedScenario, selectedPeriod]);

  const chartOptions = {
    responsive: true,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: `Cash Flow Forecast - ${selectedPeriod.replace('months', ' Months')}`,
      },
    },
    scales: {
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        title: {
          display: true,
          text: 'Cash Balance ($)',
        },
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        title: {
          display: true,
          text: 'Net Cash Flow ($)',
        },
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  };

  const getStatusColor = (status: LiquidityMetric['status']) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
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
            <DollarSign className="h-6 w-6 text-blue-500" />
            Cash Flow Forecasting
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            AI-powered liquidity management and cash flow predictions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedPeriod} onValueChange={(value) => setSelectedPeriod(value as any)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3months">3 Months</SelectItem>
              <SelectItem value="6months">6 Months</SelectItem>
              <SelectItem value="12months">12 Months</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => setShowScenarios(!showScenarios)}>
            <Target className="h-4 w-4 mr-2" />
            Scenarios
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Liquidity Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {liquidityMetrics.map((metric, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{metric.metric}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {metric.metric.includes('$') || metric.metric.includes('Cash Position')
                      ? `$${metric.value.toLocaleString()}`
                      : metric.metric.includes('months')
                      ? `${metric.value.toFixed(1)}m`
                      : metric.metric.includes('Ratio')
                      ? `${metric.value.toFixed(2)}x`
                      : `${metric.value}%`
                    }
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {metric.description}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge className={getStatusColor(metric.status)}>
                    {metric.status}
                  </Badge>
                  {metric.trend === 'up' ? (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  ) : metric.trend === 'down' ? (
                    <TrendingDown className="h-4 w-4 text-red-500" />
                  ) : (
                    <BarChart3 className="h-4 w-4 text-gray-400" />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={showScenarios ? 'scenarios' : 'forecast'} onValueChange={(value) => setShowScenarios(value === 'scenarios')}>
        <TabsList>
          <TabsTrigger value="forecast">Cash Flow Forecast</TabsTrigger>
          <TabsTrigger value="scenarios">Scenario Planning</TabsTrigger>
        </TabsList>

        <TabsContent value="forecast" className="space-y-6">
          {/* Forecast Chart */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Cash Flow Projection</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Cash Balance</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Positive Flow</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Negative Flow</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-96">
                <Line data={chartData} options={chartOptions} />
              </div>
            </CardContent>
          </Card>

          {/* Key Insights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Cash Flow Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm">Strong positive cash flow in Q2</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <span className="text-sm">Potential cash dip in August</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-sm">Seasonal patterns detected</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Build Cash Reserve</p>
                    <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                      Maintain 3-6 months of expenses in reserve
                    </p>
                  </div>
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <p className="text-sm font-medium text-green-900 dark:text-green-100">Optimize Receivables</p>
                    <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                      Reduce payment terms to improve cash flow
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Risk Alerts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium">Upcoming Expense Spike</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Q4 expenses projected to increase by 15%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium">Cash Flow Gap</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Potential shortfall in 45 days
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="scenarios" className="space-y-6">
          {/* Scenario Selector */}
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium">Active Scenario:</span>
            <Select value={selectedScenario} onValueChange={setSelectedScenario}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {forecastScenarios.map((scenario) => (
                  <SelectItem key={scenario.id} value={scenario.id}>
                    <div className="flex items-center gap-2">
                      <span>{scenario.name}</span>
                      <Badge variant="secondary" className="text-xs">
                        {scenario.confidence}% confidence
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Scenario Details */}
          {forecastScenarios.find(s => s.id === selectedScenario) && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {forecastScenarios.find(s => s.id === selectedScenario)?.name}
                    </CardTitle>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {forecastScenarios.find(s => s.id === selectedScenario)?.description}
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="h-80">
                      <Line data={chartData} options={chartOptions} />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Key Assumptions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(forecastScenarios.find(s => s.id === selectedScenario)?.assumptions || {}).map(([key, value]) => (
                        <div key={key} className="flex justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                            {key.replace(/([A-Z])/g, ' $1').toLowerCase()}:
                          </span>
                          <span className="text-sm font-medium">
                            {typeof value === 'number' && key.includes('Growth') ? `${value}%` :
                             typeof value === 'number' && key.includes('Rate') ? `${value}%` :
                             typeof value === 'number' && key.includes('Terms') ? `${value} days` :
                             value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Scenario Comparison</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {forecastScenarios.map((scenario) => (
                        <div key={scenario.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium text-sm">{scenario.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {scenario.confidence}% confidence
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold">
                              ${(scenario.forecastData[scenario.forecastData.length - 1]?.balance || 0).toLocaleString()}
                            </p>
                            <p className="text-xs text-gray-500">Projected balance</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
