import { useState, useEffect } from 'react';
import { api } from '../lib/api';

interface DepartmentStats {
  department: string;
  employeeCount: number;
  averageSalary: number;
  averageTenure: number;
  leaveRequests: number;
  utilizationRate: number;
}

interface EmployeeProductivity {
  employeeId: string;
  employeeName: string;
  department: string;
  hoursLogged: number;
  projectsAssigned: number;
  tasksCompleted: number;
  efficiencyScore: number;
  utilizationRate: number;
}

interface WorkforceTrends {
  period: string;
  hires: number;
  terminations: number;
  promotions: number;
  leaveDays: number;
  overtimeHours: number;
}

interface PeopleKPI {
  name: string;
  value: number;
  target?: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  change: number;
  period: string;
}

interface DiversityStats {
  gender: { male: number; female: number; other: number; unknown: number };
  ageGroups: { under25: number; age25to35: number; age35to45: number; age45to55: number; over55: number };
  tenureGroups: { under1year: number; year1to3: number; year3to5: number; over5years: number };
}

interface AbsenceAnalytics {
  type: string;
  totalDays: number;
  averageDuration: number;
  frequency: number;
  cost: number;
  department: string;
}

export const usePeopleAnalytics = () => {
  const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([]);
  const [employeeProductivity, setEmployeeProductivity] = useState<EmployeeProductivity[]>([]);
  const [workforceTrends, setWorkforceTrends] = useState<WorkforceTrends[]>([]);
  const [peopleKPIs, setPeopleKPIs] = useState<PeopleKPI[]>([]);
  const [diversityStats, setDiversityStats] = useState<DiversityStats>({
    gender: { male: 0, female: 0, other: 0, unknown: 0 },
    ageGroups: { under25: 0, age25to35: 0, age35to45: 0, age45to55: 0, over55: 0 },
    tenureGroups: { under1year: 0, year1to3: 0, year3to5: 0, over5years: 0 }
  });
  const [absenceAnalytics, setAbsenceAnalytics] = useState<AbsenceAnalytics[]>([]);
  const [turnoverRate, setTurnoverRate] = useState<number>(0);
  const [averageTenure, setAverageTenure] = useState<number>(0);
  const [headcountTrend, setHeadcountTrend] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPeopleAnalytics = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Load department statistics
        const deptData = await api.get('/analytics/people/departments');
        setDepartmentStats(deptData.departments || []);

        // Load employee productivity data
        const productivityData = await api.get('/analytics/people/productivity');
        setEmployeeProductivity(productivityData.productivity || []);

        // Load workforce trends
        const trendsData = await api.get('/analytics/people/trends');
        setWorkforceTrends(trendsData.trends || []);

        // Load diversity statistics
        const diversityData = await api.get('/analytics/people/diversity');
        setDiversityStats(diversityData.diversity || diversityStats);

        // Load absence analytics
        const absenceData = await api.get('/analytics/people/absence');
        setAbsenceAnalytics(absenceData.absence || []);

        // Load key metrics
        const metricsData = await api.get('/analytics/people/metrics');
        setTurnoverRate(metricsData.turnoverRate || 0);
        setAverageTenure(metricsData.averageTenure || 0);
        setHeadcountTrend(metricsData.headcountTrend || []);

        // Calculate KPIs
        calculateKPIs(deptData.departments || [], metricsData);

      } catch (err) {
        console.error('Failed to load people analytics:', err);
        setError('Failed to load analytics data');
        // Set mock data for development
        setMockData();
      } finally {
        setIsLoading(false);
      }
    };

    loadPeopleAnalytics();
  }, []);

  const calculateKPIs = (departments: DepartmentStats[], metrics: any) => {
    const kpis: PeopleKPI[] = [
      {
        name: 'Total Headcount',
        value: departments.reduce((sum, dept) => sum + dept.employeeCount, 0),
        unit: '',
        trend: 'stable',
        change: 0,
        period: 'Current'
      },
      {
        name: 'Average Utilization',
        value: departments.reduce((sum, dept) => sum + dept.utilizationRate, 0) / departments.length || 0,
        target: 85,
        unit: '%',
        trend: 'up',
        change: 2.5,
        period: 'Monthly'
      },
      {
        name: 'Turnover Rate',
        value: turnoverRate,
        target: 10,
        unit: '%',
        trend: turnoverRate > 15 ? 'up' : 'down',
        change: -1.2,
        period: 'Annual'
      },
      {
        name: 'Average Tenure',
        value: averageTenure,
        target: 3.5,
        unit: 'years',
        trend: 'stable',
        change: 0.1,
        period: 'Current'
      }
    ];
    setPeopleKPIs(kpis);
  };

  const setMockData = () => {
    // Mock data for development when API is not available
    setDepartmentStats([
      { department: 'Engineering', employeeCount: 25, averageSalary: 95000, averageTenure: 2.8, leaveRequests: 12, utilizationRate: 87 },
      { department: 'Marketing', employeeCount: 12, averageSalary: 75000, averageTenure: 3.2, leaveRequests: 8, utilizationRate: 82 },
      { department: 'Sales', employeeCount: 18, averageSalary: 85000, averageTenure: 2.1, leaveRequests: 15, utilizationRate: 91 },
      { department: 'HR', employeeCount: 8, averageSalary: 70000, averageTenure: 4.5, leaveRequests: 5, utilizationRate: 78 }
    ]);

    setPeopleKPIs([
      { name: 'Total Headcount', value: 63, unit: '', trend: 'stable', change: 0, period: 'Current' },
      { name: 'Average Utilization', value: 84.5, target: 85, unit: '%', trend: 'up', change: 2.5, period: 'Monthly' },
      { name: 'Turnover Rate', value: 8.2, target: 10, unit: '%', trend: 'down', change: -1.2, period: 'Annual' },
      { name: 'Average Tenure', value: 3.1, target: 3.5, unit: 'years', trend: 'stable', change: 0.1, period: 'Current' }
    ]);

    setTurnoverRate(8.2);
    setAverageTenure(3.1);
  };

  const getTopPerformers = (limit: number = 10) => {
    return employeeProductivity
      .sort((a, b) => b.efficiencyScore - a.efficiencyScore)
      .slice(0, limit);
  };

  const getDepartmentComparison = () => {
    return departmentStats.map(dept => ({
      department: dept.department,
      headcount: dept.employeeCount,
      utilization: dept.utilizationRate,
      leaveRate: (dept.leaveRequests / dept.employeeCount) * 10, // Leave requests per 10 employees
      avgSalary: dept.averageSalary
    }));
  };

  const getWorkforceHealth = () => {
    const totalEmployees = departmentStats.reduce((sum, dept) => sum + dept.employeeCount, 0);
    const avgUtilization = departmentStats.reduce((sum, dept) => sum + dept.utilizationRate, 0) / departmentStats.length;
    const totalLeaveRequests = departmentStats.reduce((sum, dept) => sum + dept.leaveRequests, 0);

    return {
      totalEmployees,
      averageUtilization: avgUtilization,
      leaveRate: totalLeaveRequests / totalEmployees,
      turnoverRate,
      averageTenure,
      healthScore: Math.min(100, (avgUtilization + (100 - turnoverRate * 10) + (averageTenure * 10)) / 3)
    };
  };

  return {
    // Data
    departmentStats,
    employeeProductivity,
    workforceTrends,
    peopleKPIs,
    diversityStats,
    absenceAnalytics,
    turnoverRate,
    averageTenure,
    headcountTrend,

    // State
    isLoading,
    error,

    // Computed functions
    getTopPerformers,
    getDepartmentComparison,
    getWorkforceHealth
  };
};
