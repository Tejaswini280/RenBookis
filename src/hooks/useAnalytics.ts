import { useState, useEffect } from 'react';
import type { CashFlowForecast, BudgetItem, FinancialKPI, Integration } from '../types';
import { api } from '../lib/api';

export const useAnalytics = () => {
  const [cashFlowForecast, setCashFlowForecast] = useState<CashFlowForecast[]>([]);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [financialKPIs, setFinancialKPIs] = useState<FinancialKPI[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [projectStats, setProjectStats] = useState<any[]>([]);
  const [timeStats, setTimeStats] = useState<any>({});
  const [departments, setDepartments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [anomalies, setAnomalies] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.get('/analytics');
        // Normalize server payload to FE types
        const cf: CashFlowForecast[] = (data.cashFlowForecast || []).map((m: any) => ({
          month: m.month || m.label,
          projectedIncome: Number(m.income ?? m.projectedIncome ?? 0),
          projectedExpenses: Number(m.expenses ?? m.projectedExpenses ?? 0),
          netCashFlow: Number(m.net ?? m.netCashFlow ?? 0),
          cumulativeCash: Number(m.cumulative ?? m.cumulativeCash ?? 0),
        }));
        setCashFlowForecast(cf);
        setAnomalies(data.anomalies || []);

        const bi: BudgetItem[] = (data.budgetVsActual || data.budgetItems || []).map((b: any, idx: number) => ({
          id: String(b.id || idx),
          category: b.category,
          budgetedAmount: Number(b.budget ?? b.budgetedAmount ?? 0),
          actualAmount: Number(b.actual ?? b.actualAmount ?? 0),
          variance: Number(b.variance ?? (Number(b.actual ?? 0) - Number(b.budget ?? 0))),
          variancePercent: Number(
            b.variancePercent ?? (
              (Number(b.budget ?? 0) ? ((Number(b.actual ?? 0) - Number(b.budget ?? 0)) / Number(b.budget ?? 1)) * 100 : 0)
            )
          ),
          period: b.period || 'YTD',
        }));
        setBudgetItems(bi);

        // Basic KPIs from summary where available
        const summary = data.summary || {};
        const kpis: FinancialKPI[] = [
          { name: 'Total Revenue', value: Number(summary.totalInvoices || 0), target: Number(summary.totalInvoices || 0) * 1.1, unit: '$', trend: 'up', change: 5 },
          { name: 'Total Expenses', value: Number(summary.totalExpenses || 0), target: Number(summary.totalExpenses || 0) * 0.95, unit: '$', trend: 'down', change: 3 },
          { name: 'Active Projects', value: Number(summary.activeProjects || 0), target: Number(summary.totalProjects || 0), unit: '', trend: 'stable', change: 0 },
        ];
        setFinancialKPIs(kpis);
        setIntegrations((data.integrations || []).map((i: any, idx: number) => ({ id: String(idx), ...i })));
        setProjectStats(data.projectStats || []);
        setTimeStats(data.timeStats || {});
        setDepartments(data.departments || []);
      } catch (e) {
        // Keep placeholders for v2 stubs
        setCashFlowForecast([]);
        setBudgetItems([]);
        setFinancialKPIs([]);
        setIntegrations([]);
        setProjectStats([]);
        setTimeStats({});
        setDepartments([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  // v2 stubs: AI insights hook-in (no-op for now)
  const getAIInsights = async () => {
    // Placeholder for v2 agent outputs (receipt extraction, anomaly detection, forecasting commentary)
    return [] as Array<{ type: string; message: string; confidence?: number }>;
  };

  const updateBudgetItem = (id: string, updates: Partial<BudgetItem>) => {
    setBudgetItems(prev => prev.map(item => 
      item.id === id ? { ...item, ...updates } : item
    ));
  };

  const updateIntegration = (id: string, updates: Partial<Integration>) => {
    setIntegrations(prev => prev.map(integration => 
      integration.id === id ? { ...integration, ...updates } : integration
    ));
  };

  const connectIntegration = async (id: string) => {
    try {
      await api.post(`/integrations/${id}/connect`);
      updateIntegration(id, { status: 'Connected', lastSync: new Date().toISOString() });
    } catch {
      // no-op toastable area; keep local state unchanged on failure
    }
  };

  const disconnectIntegration = async (id: string) => {
    try {
      await api.post(`/integrations/${id}/disconnect`);
      updateIntegration(id, { status: 'Disconnected', lastSync: undefined });
    } catch {
      // no-op
    }
  };

  const getAnalyticsStats = () => {
    const totalBudgeted = budgetItems.reduce((sum, item) => sum + Number(item.budgetedAmount || 0), 0);
    const totalActual = budgetItems.reduce((sum, item) => sum + Number(item.actualAmount || 0), 0);
    const budgetVariance = totalActual - totalBudgeted;
    const connectedIntegrations = integrations.filter(int => int.status === 'Connected').length;
    const totalIntegrations = integrations.length;
    const nextMonthCashFlow = cashFlowForecast[0]?.netCashFlow || 0;
    const avgMonthlyRevenue = cashFlowForecast.length > 0 ? cashFlowForecast.reduce((sum, item) => sum + Number(item.projectedIncome || 0), 0) / cashFlowForecast.length : 0;

    return {
      totalBudgeted,
      totalActual,
      budgetVariance,
      budgetVariancePercent: totalBudgeted ? (budgetVariance / totalBudgeted) * 100 : 0,
      connectedIntegrations,
      totalIntegrations,
      nextMonthCashFlow,
      avgMonthlyRevenue
    };
  };

  return {
    cashFlowForecast,
    budgetItems,
    financialKPIs,
    integrations,
    projectStats,
    timeStats,
    departments,
    isLoading,
    anomalies,
    updateBudgetItem,
    updateIntegration,
    connectIntegration,
    disconnectIntegration,
    getAnalyticsStats,
    getAIInsights
  };
};