import React from 'react';
import { TrendingUp, Target, BarChart3, Activity, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export const ProjectAnalytics: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Project Analytics</h1>
          <p className="text-gray-600 dark:text-gray-300">Insights and performance metrics for your projects</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary">Export Report</Button>
          <Button variant="secondary">Schedule Report</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Project Completion
            </CardTitle>
            <CardDescription>On-time delivery rate</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">87%</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">+5% from last quarter</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Target className="w-5 h-5 mr-2" />
              Budget Variance
            </CardTitle>
            <CardDescription>Average across projects</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">+3.2%</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Within acceptable range</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Resource Utilization
            </CardTitle>
            <CardDescription>Team capacity usage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">78%</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Optimal range: 70-85%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Active Projects
            </CardTitle>
            <CardDescription>Currently in progress</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">12</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">3 at risk</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Project Performance Trends</CardTitle>
            <CardDescription>Key metrics over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50 text-gray-500 dark:text-gray-400" />
              <p>Performance charts will be implemented here</p>
              <p className="text-sm mt-2">This feature is under development</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Risk Analysis</CardTitle>
            <CardDescription>Projects requiring attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 [data-theme='RedAIssa']:bg-[rgba(229,9,20,0.05)] [data-theme='RedAIssa']:dark:bg-[rgba(229,9,20,0.1)] rounded-lg">
                <div>
                  <h4 className="font-medium text-red-800 dark:text-red-200 [data-theme='RedAIssa']:text-black [data-theme='RedAIssa']:dark:text-white">Website Redesign</h4>
                  <p className="text-sm text-red-600 dark:text-red-300 [data-theme='RedAIssa']:text-black/80 [data-theme='RedAIssa']:dark:text-white/80">Budget overrun: 15%</p>
                </div>
                <Badge variant="danger">High Risk</Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 [data-theme='RedAIssa']:bg-[rgba(229,9,20,0.05)] [data-theme='RedAIssa']:dark:bg-[rgba(229,9,20,0.1)] rounded-lg">
                <div>
                  <h4 className="font-medium text-yellow-800 dark:text-yellow-200 [data-theme='RedAIssa']:text-black [data-theme='RedAIssa']:dark:text-white">Mobile App</h4>
                  <p className="text-sm text-yellow-600 dark:text-yellow-300 [data-theme='RedAIssa']:text-black/80 [data-theme='RedAIssa']:dark:text-white/80">Timeline slippage: 5 days</p>
                </div>
                <Badge variant="warning">Medium Risk</Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 [data-theme='RedAIssa']:bg-[rgba(229,9,20,0.05)] [data-theme='RedAIssa']:dark:bg-[rgba(229,9,20,0.1)] rounded-lg">
                <div>
                  <h4 className="font-medium text-green-800 dark:text-green-200 [data-theme='RedAIssa']:text-black [data-theme='RedAIssa']:dark:text-white">API Integration</h4>
                  <p className="text-sm text-green-600 dark:text-green-300 [data-theme='RedAIssa']:text-black/80 [data-theme='RedAIssa']:dark:text-white/80">On track</p>
                </div>
                <Badge variant="success">On Track</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
