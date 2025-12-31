import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import {
  BarChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Cell, Tooltip
} from 'recharts';
import { Bar, Pie } from 'react-chartjs-2';
import {
  Users, TrendingUp, TrendingDown, Target, Award, Clock,
  DollarSign, Calendar, UserCheck
} from 'lucide-react';
import { usePeopleAnalytics } from '../../hooks/usePeopleAnalytics';
import {
  Chart as ChartJS,
  BarElement,
  ArcElement,
} from 'chart.js';

export const PeopleAnalytics: React.FC = () => {
  const {
    departmentStats,
    peopleKPIs,
    diversityStats,
    turnoverRate,
    getDepartmentComparison,
    getWorkforceHealth,
    isLoading,
    error
  } = usePeopleAnalytics();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-4">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                  <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-600 dark:text-red-400">
            <p>Failed to load analytics data: {error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const workforceHealth = getWorkforceHealth();
  const departmentComparison = getDepartmentComparison();

  // Prepare chart data
  const departmentChartData = departmentComparison.map(dept => ({
    department: dept.department,
    headcount: dept.headcount,
    utilization: dept.utilization,
    leaveRate: dept.leaveRate
  }));

  const genderData = [
    { name: 'Male', value: diversityStats.gender.male, color: '#0088FE' },
    { name: 'Female', value: diversityStats.gender.female, color: '#00C49F' },
    { name: 'Other', value: diversityStats.gender.other, color: '#FFBB28' },
    { name: 'Unknown', value: diversityStats.gender.unknown, color: '#FF8042' }
  ].filter(item => item.value > 0);

  const tenureData = [
    { name: '< 1 Year', value: diversityStats.tenureGroups.under1year },
    { name: '1-3 Years', value: diversityStats.tenureGroups.year1to3 },
    { name: '3-5 Years', value: diversityStats.tenureGroups.year3to5 },
    { name: '5+ Years', value: diversityStats.tenureGroups.over5years }
  ];

  return (
    <div className="space-y-6">
      {/* KPI Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {peopleKPIs.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
                {kpi.name === 'Total Headcount' && <Users className="h-4 w-4 mr-2" />}
                {kpi.name === 'Average Utilization' && <TrendingUp className="h-4 w-4 mr-2" />}
                {kpi.name === 'Turnover Rate' && <UserCheck className="h-4 w-4 mr-2" />}
                {kpi.name === 'Average Tenure' && <Clock className="h-4 w-4 mr-2" />}
                {kpi.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {kpi.value.toLocaleString()}{kpi.unit}
                  </div>
                  {kpi.target && (
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Target: {kpi.target.toLocaleString()}{kpi.unit}
                    </div>
                  )}
                </div>
                <div className="flex items-center">
                  {kpi.trend === 'up' && <TrendingUp className="h-4 w-4 text-green-500 mr-1" />}
                  {kpi.trend === 'down' && <TrendingDown className="h-4 w-4 text-red-500 mr-1" />}
                  <span className={`text-sm font-medium ${
                    kpi.change > 0 ? 'text-green-600' : kpi.change < 0 ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {kpi.change > 0 ? '+' : ''}{kpi.change}{kpi.unit === '%' ? '%' : ''}
                  </span>
                </div>
              </div>
              <div className="mt-3">
                <Progress
                  value={kpi.target ? Math.min(100, (kpi.value / kpi.target) * 100) : 100}
                  className="h-2"
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                {kpi.period}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Workforce Health Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Workforce Health Score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                {workforceHealth.healthScore.toFixed(1)}%
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Overall workforce health indicator
              </p>
            </div>
            <Badge variant={workforceHealth.healthScore >= 80 ? 'success' : workforceHealth.healthScore >= 60 ? 'warning' : 'danger'}>
              {workforceHealth.healthScore >= 80 ? 'Excellent' : workforceHealth.healthScore >= 60 ? 'Good' : 'Needs Attention'}
            </Badge>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {workforceHealth.totalEmployees}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Total Employees</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {workforceHealth.averageUtilization.toFixed(1)}%
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Avg Utilization</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {(workforceHealth.leaveRate * 10).toFixed(1)}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Leave/10 People</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {turnoverRate.toFixed(1)}%
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Turnover Rate</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Department Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Department Overview</CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Headcount and utilization by department
            </p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={departmentChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="department" />
                <YAxis />
                <Tooltip />
                <Bar data={departmentChartData as any} dataKey="headcount" fill="#0088FE" name="Headcount" /> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
                <Bar data={departmentChartData as any} dataKey="utilization" fill="#00C49F" name="Utilization %" /> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Department Performance</CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Key metrics comparison across departments
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {departmentStats.map((dept, index) => (
                <div key={index} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <div className="flex-1">
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                      {dept.department}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {dept.employeeCount} employees • Avg salary: ${dept.averageSalary.toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {dept.utilizationRate}%
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      utilization
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Diversity & Demographics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Gender Distribution</CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Workforce diversity by gender
            </p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={genderData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {genderData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip /> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tenure Distribution</CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Employee retention and experience levels
            </p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={tenureData} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={80} />
                <Tooltip /> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
                <Bar data={tenureData} dataKey="value" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Key Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Key Workforce Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-4 w-4 text-blue-500" />
                <span className="font-medium text-gray-900 dark:text-gray-100">Utilization</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {departmentStats.length > 0 ? (
                  <>
                    {departmentStats.find(d => d.utilizationRate === Math.max(...departmentStats.map(d => d.utilizationRate)))?.department} has the highest utilization at {
                      Math.max(...departmentStats.map(d => d.utilizationRate))
                    }%
                  </>
                ) : (
                  'No department data available'
                )}
              </p>
            </div>

            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-4 w-4 text-green-500" />
                <span className="font-medium text-gray-900 dark:text-gray-100">Compensation</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {departmentStats.length > 0 ? (
                  <>
                    Average salary across all departments: ${
                      (departmentStats.reduce((sum, dept) => sum + dept.averageSalary, 0) / departmentStats.length).toLocaleString()
                    }
                  </>
                ) : (
                  'No compensation data available'
                )}
              </p>
            </div>

            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="h-4 w-4 text-orange-500" />
                <span className="font-medium text-gray-900 dark:text-gray-100">Leave Patterns</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {departmentStats.length > 0 ? (
                  <>
                    {departmentStats.find(d => d.leaveRequests === Math.max(...departmentStats.map(d => d.leaveRequests)))?.department} has the most leave requests ({
                      Math.max(...departmentStats.map(d => d.leaveRequests))
                    } total)
                  </>
                ) : (
                  'No leave data available'
                )}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
