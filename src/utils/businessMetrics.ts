import { api } from '../lib/api';

export interface BusinessMetrics {
  // Financial Metrics
  revenue: {
    total: number;
    monthly: number;
    growth: number;
    bySource: Record<string, number>;
  };

  expenses: {
    total: number;
    monthly: number;
    byCategory: Record<string, number>;
    trends: Array<{ month: string; amount: number }>;
  };

  profitability: {
    grossMargin: number;
    netMargin: number;
    ebitda: number;
    cashFlow: number;
  };

  // Operational Metrics
  customers: {
    total: number;
    active: number;
    newThisMonth: number;
    churnRate: number;
    lifetimeValue: number;
  };

  employees: {
    total: number;
    active: number;
    turnover: number;
    productivity: number;
    satisfaction: number;
  };

  // Product/Service Metrics
  products: {
    totalSold: number;
    averageOrderValue: number;
    conversionRate: number;
    topProducts: Array<{ name: string; revenue: number; units: number }>;
  };

  // Quality Metrics
  quality: {
    customerSatisfaction: number;
    defectRate: number;
    onTimeDelivery: number;
    responseTime: number;
  };

  // Growth Metrics
  growth: {
    monthlyRevenueGrowth: number;
    customerGrowth: number;
    marketShare: number;
    competitivePosition: number;
  };

  // Risk Metrics
  risk: {
    cashRunway: number;
    debtToEquity: number;
    liquidityRatio: number;
    creditScore: number;
  };
}

export interface MetricDefinition {
  id: string;
  name: string;
  description: string;
  category: 'financial' | 'operational' | 'quality' | 'growth' | 'risk';
  type: 'currency' | 'percentage' | 'number' | 'ratio';
  calculation: string;
  target?: number;
  warning?: number;
  critical?: number;
  frequency: 'real-time' | 'hourly' | 'daily' | 'weekly' | 'monthly';
  source: string;
}

export class BusinessMetricsTracker {
  private static instance: BusinessMetricsTracker;
  private metrics: Map<string, BusinessMetrics> = new Map();
  private definitions: Map<string, MetricDefinition> = new Map();
  private alerts: BusinessAlert[] = [];
  private updateInterval: NodeJS.Timeout | null = null;

  private constructor() {
    this.initializeDefinitions();
    this.startTracking();
  }

  static getInstance(): BusinessMetricsTracker {
    if (!BusinessMetricsTracker.instance) {
      BusinessMetricsTracker.instance = new BusinessMetricsTracker();
    }
    return BusinessMetricsTracker.instance;
  }

  private initializeDefinitions() {
    const definitions: MetricDefinition[] = [
      {
        id: 'monthly_revenue',
        name: 'Monthly Revenue',
        description: 'Total revenue for the current month',
        category: 'financial',
        type: 'currency',
        calculation: 'SUM(invoices.paid_amount WHERE date >= start_of_month)',
        target: 100000,
        warning: 75000,
        critical: 50000,
        frequency: 'daily',
        source: 'invoices'
      },
      {
        id: 'customer_satisfaction',
        name: 'Customer Satisfaction',
        description: 'Average customer satisfaction score',
        category: 'quality',
        type: 'percentage',
        calculation: 'AVG(feedbacks.rating)',
        target: 4.5,
        warning: 4.0,
        critical: 3.5,
        frequency: 'weekly',
        source: 'feedbacks'
      },
      {
        id: 'employee_turnover',
        name: 'Employee Turnover Rate',
        description: 'Percentage of employees who left in the last 12 months',
        category: 'operational',
        type: 'percentage',
        calculation: '(COUNT(employees.terminated) / COUNT(employees.total)) * 100',
        target: 10,
        warning: 15,
        critical: 25,
        frequency: 'monthly',
        source: 'employees'
      },
      {
        id: 'cash_runway',
        name: 'Cash Runway',
        description: 'Months of operating expenses covered by current cash',
        category: 'risk',
        type: 'number',
        calculation: 'cash_balance / monthly_burn_rate',
        target: 18,
        warning: 12,
        critical: 6,
        frequency: 'weekly',
        source: 'financials'
      },
      {
        id: 'conversion_rate',
        name: 'Conversion Rate',
        description: 'Percentage of leads that become customers',
        category: 'growth',
        type: 'percentage',
        calculation: '(COUNT(customers.new) / COUNT(leads.total)) * 100',
        target: 15,
        warning: 10,
        critical: 5,
        frequency: 'monthly',
        source: 'sales'
      }
    ];

    definitions.forEach(def => this.definitions.set(def.id, def));
  }

  private startTracking() {
    // Update metrics based on their frequency
    this.updateAllMetrics();

    // Set up periodic updates
    this.updateInterval = setInterval(() => {
      this.updateAllMetrics();
    }, 5 * 60 * 1000); // Every 5 minutes
  }

  private async updateAllMetrics() {
    try {
      const response = await api.get('/business/metrics');
      const newMetrics: BusinessMetrics = response.data;

      this.metrics.set('current', newMetrics);
      this.checkThresholds(newMetrics);
      this.detectAnomalies(newMetrics);

      // Store historical data
      await this.storeHistoricalMetrics(newMetrics);
    } catch (error) {
      console.error('Failed to update business metrics:', error);
    }
  }

  private checkThresholds(metrics: BusinessMetrics) {
    this.definitions.forEach(definition => {
      const value = this.getMetricValue(metrics, definition.id);

      if (value === null || value === undefined) return;

      let severity: 'info' | 'warning' | 'critical' = 'info';
      let message = '';

      if (definition.critical !== undefined && value <= definition.critical) {
        severity = 'critical';
        message = `${definition.name} is critically low: ${this.formatValue(value, definition.type)}`;
      } else if (definition.warning !== undefined && value <= definition.warning) {
        severity = 'warning';
        message = `${definition.name} needs attention: ${this.formatValue(value, definition.type)}`;
      } else if (definition.target !== undefined && value >= definition.target) {
        severity = 'info';
        message = `${definition.name} target achieved: ${this.formatValue(value, definition.type)}`;
      }

      if (message) {
        this.createAlert({
          type: 'threshold',
          severity,
          metric: definition.id,
          value,
          threshold: definition.critical || definition.warning || definition.target!,
          message
        });
      }
    });
  }

  private detectAnomalies(metrics: BusinessMetrics) {
    const historicalData = this.getHistoricalMetrics(30); // Last 30 days

    if (historicalData.length < 7) return; // Need at least a week of data

    this.definitions.forEach(definition => {
      const currentValue = this.getMetricValue(metrics, definition.id);
      const historicalValues = historicalData.map(h => this.getMetricValue(h, definition.id)).filter(v => v !== null);

      if (currentValue === null || historicalValues.length === 0) return;

      const average = historicalValues.reduce((a, b) => a + b, 0) / historicalValues.length;
      const standardDeviation = Math.sqrt(
        historicalValues.reduce((sum, value) => sum + Math.pow(value - average, 2), 0) / historicalValues.length
      );

      const zScore = Math.abs((currentValue - average) / standardDeviation);

      if (zScore > 3) { // 3 standard deviations from mean
        this.createAlert({
          type: 'anomaly',
          severity: 'warning',
          metric: definition.id,
          value: currentValue,
          threshold: average + (3 * standardDeviation),
          message: `${definition.name} shows unusual activity: ${this.formatValue(currentValue, definition.type)} (expected: ${this.formatValue(average, definition.type)})`
        });
      }
    });
  }

  private getMetricValue(metrics: BusinessMetrics, metricId: string): number | null {
    const path = metricId.split('.');
    let value: any = metrics;

    for (const segment of path) {
      value = value?.[segment];
      if (value === undefined) return null;
    }

    return typeof value === 'number' ? value : null;
  }

  private formatValue(value: number, type: MetricDefinition['type']): string {
    switch (type) {
      case 'currency':
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
      case 'percentage':
        return `${value.toFixed(1)}%`;
      case 'ratio':
        return value.toFixed(2);
      default:
        return value.toLocaleString();
    }
  }

  private createAlert(alert: BusinessAlert) {
    this.alerts.push({
      ...alert,
      id: `alert_${Date.now()}`,
      timestamp: Date.now()
    });

    // Keep only last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts.shift();
    }

    // Send alert to monitoring system
    this.reportAlert(alert);
  }

  private async reportAlert(alert: BusinessAlert) {
    try {
      await api.post('/business/alerts', alert);
    } catch (error) {
      console.warn('Failed to report business alert:', error);
    }
  }

  private async storeHistoricalMetrics(metrics: BusinessMetrics) {
    try {
      await api.post('/business/metrics/history', {
        ...metrics,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.warn('Failed to store historical metrics:', error);
    }
  }

  private getHistoricalMetrics(days: number): BusinessMetrics[] {
    // In a real implementation, this would fetch from the database
    // For now, return cached metrics
    return Array.from(this.metrics.values());
  }

  // Public API
  getCurrentMetrics(): BusinessMetrics | null {
    return this.metrics.get('current') || null;
  }

  getMetricDefinition(metricId: string): MetricDefinition | undefined {
    return this.definitions.get(metricId);
  }

  getAllDefinitions(): MetricDefinition[] {
    return Array.from(this.definitions.values());
  }

  getAlerts(limit = 50): BusinessAlert[] {
    return this.alerts.slice(-limit);
  }

  getHistoricalData(metricId: string, days = 30): Array<{ date: string; value: number }> {
    // In a real implementation, this would fetch historical data for specific metrics
    return [];
  }

  async updateCustomMetric(metricId: string, value: number) {
    try {
      await api.post('/business/metrics/custom', { metricId, value });
      await this.updateAllMetrics(); // Refresh all metrics
    } catch (error) {
      console.error('Failed to update custom metric:', error);
    }
  }

  createCustomDefinition(definition: Omit<MetricDefinition, 'id'>): string {
    const id = `custom_${Date.now()}`;
    this.definitions.set(id, { ...definition, id });
    return id;
  }

  exportMetrics(): any {
    return {
      current: this.getCurrentMetrics(),
      definitions: this.getAllDefinitions(),
      alerts: this.getAlerts(),
      historical: this.getHistoricalMetrics(30),
      timestamp: Date.now()
    };
  }

  destroy() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    this.metrics.clear();
    this.alerts = [];
  }
}

interface BusinessAlert {
  id: string;
  type: 'threshold' | 'anomaly' | 'trend';
  severity: 'info' | 'warning' | 'critical';
  metric: string;
  value: number;
  threshold: number;
  message: string;
  timestamp: number;
}

// React hooks for business metrics
export const useBusinessMetrics = () => {
  const tracker = BusinessMetricsTracker.getInstance();

  return {
    getCurrentMetrics: () => tracker.getCurrentMetrics(),
    getMetricDefinition: (id: string) => tracker.getMetricDefinition(id),
    getAllDefinitions: () => tracker.getAllDefinitions(),
    getAlerts: (limit?: number) => tracker.getAlerts(limit),
    getHistoricalData: (metricId: string, days?: number) => tracker.getHistoricalData(metricId, days),
    updateCustomMetric: (metricId: string, value: number) => tracker.updateCustomMetric(metricId, value),
    createCustomDefinition: (definition: Omit<MetricDefinition, 'id'>) => tracker.createCustomDefinition(definition),
    exportMetrics: () => tracker.exportMetrics()
  };
};

// Dashboard component for business metrics
export const BusinessMetricsDashboard = () => {
  const { getCurrentMetrics, getAlerts, getAllDefinitions } = useBusinessMetrics();
  const metrics = getCurrentMetrics();
  const alerts = getAlerts(10);
  const definitions = getAllDefinitions();

  if (!metrics) {
    return <div>Loading business metrics...</div>;
  }

  const getAlertBadge = (severity: string) => {
    const colors = {
      info: 'bg-blue-100 text-blue-800',
      warning: 'bg-yellow-100 text-yellow-800',
      critical: 'bg-red-100 text-red-800'
    };
    return colors[severity as keyof typeof colors] || colors.info;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Key Metrics Cards */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Monthly Revenue</h3>
          <div className="text-2xl font-bold text-green-600">
            ${metrics.revenue.monthly.toLocaleString()}
          </div>
          <div className="text-sm text-gray-500">
            {metrics.revenue.growth > 0 ? '+' : ''}{metrics.revenue.growth.toFixed(1)}% from last month
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Customer Satisfaction</h3>
          <div className="text-2xl font-bold text-blue-600">
            {metrics.quality.customerSatisfaction.toFixed(1)}/5
          </div>
          <div className="text-sm text-gray-500">
            Industry average: 4.2
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Employee Turnover</h3>
          <div className="text-2xl font-bold text-orange-600">
            {metrics.employees.turnover.toFixed(1)}%
          </div>
          <div className="text-sm text-gray-500">
            Target: <{definitions.find(d => d.id === 'employee_turnover')?.target}%
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Cash Runway</h3>
          <div className="text-2xl font-bold text-purple-600">
            {metrics.risk.cashRunway} months
          </div>
          <div className="text-sm text-gray-500">
            Recommended: 12+ months
          </div>
        </div>
      </div>

      {/* Recent Alerts */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium mb-4">Recent Alerts</h3>
        <div className="space-y-2">
          {alerts.length === 0 ? (
            <p className="text-gray-500">No recent alerts</p>
          ) : (
            alerts.slice(0, 5).map((alert) => (
              <div key={alert.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <div>
                  <div className="font-medium">{alert.message}</div>
                  <div className="text-sm text-gray-500">
                    {new Date(alert.timestamp).toLocaleString()}
                  </div>
                </div>
                <span className={`px-2 py-1 text-xs rounded ${getAlertBadge(alert.severity)}`}>
                  {alert.severity}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium mb-4">Financial Health</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span>Gross Margin</span>
              <span className="font-medium">{metrics.profitability.grossMargin.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span>Net Margin</span>
              <span className="font-medium">{metrics.profitability.netMargin.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span>Cash Flow</span>
              <span className="font-medium">${metrics.profitability.cashFlow.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium mb-4">Customer Metrics</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span>Total Customers</span>
              <span className="font-medium">{metrics.customers.total.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Active Customers</span>
              <span className="font-medium">{metrics.customers.active.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Lifetime Value</span>
              <span className="font-medium">${metrics.customers.lifetimeValue.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-medium mb-4">Growth Metrics</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span>Revenue Growth</span>
              <span className="font-medium">{metrics.growth.monthlyRevenueGrowth.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span>Customer Growth</span>
              <span className="font-medium">{metrics.growth.customerGrowth.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span>Conversion Rate</span>
              <span className="font-medium">{metrics.products.conversionRate.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
