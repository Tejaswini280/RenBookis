import React from 'react';
import { Shield, Lock, Key, Eye, AlertTriangle, Activity } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export const Security: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Security Center</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage security settings and monitor system access</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Shield className="w-5 h-5 mr-2" />
              Security Score
            </CardTitle>
            <CardDescription>Overall system security</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">95%</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Excellent security</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Active Sessions
            </CardTitle>
            <CardDescription>Current user sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">24</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Users online</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              Failed Logins
            </CardTitle>
            <CardDescription>Last 24 hours</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">3</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Suspicious attempts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Key className="w-5 h-5 mr-2" />
              API Keys
            </CardTitle>
            <CardDescription>Active integrations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">12</div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Keys configured</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Security Alerts</CardTitle>
            <CardDescription>Recent security events and notifications</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <div className="flex items-center">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 mr-3" />
                  <div>
                    <h4 className="font-medium text-yellow-800 dark:text-yellow-200">Multiple Failed Login Attempts</h4>
                    <p className="text-sm text-yellow-600 dark:text-yellow-300">IP: 192.168.1.100 - 5 attempts</p>
                  </div>
                </div>
                <Badge variant="warning">Medium</Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="flex items-center">
                  <Shield className="w-5 h-5 text-green-600 mr-3" />
                  <div>
                    <h4 className="font-medium text-green-800 dark:text-green-200">Security Audit Completed</h4>
                    <p className="text-sm text-green-600 dark:text-green-300">All systems secure</p>
                  </div>
                </div>
                <Badge variant="success">Low</Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div className="flex items-center">
                  <Lock className="w-5 h-5 text-blue-600 mr-3" />
                  <div>
                    <h4 className="font-medium text-blue-800 dark:text-blue-200">Password Policy Updated</h4>
                    <p className="text-sm text-blue-600 dark:text-blue-300">New requirements enforced</p>
                  </div>
                </div>
                <Badge variant="secondary">Info</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Access Control</CardTitle>
            <CardDescription>Manage permissions and user access</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Eye className="w-5 h-5 text-gray-600 mr-3" />
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">Two-Factor Authentication</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Required for all users</p>
                  </div>
                </div>
                <Badge variant="success">Enabled</Badge>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Key className="w-5 h-5 text-gray-600 mr-3" />
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">API Key Rotation</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">90 days automatic rotation</p>
                  </div>
                </div>
                <Badge variant="success">Active</Badge>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Lock className="w-5 h-5 text-gray-600 mr-3" />
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">Session Timeout</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">30 minutes of inactivity</p>
                  </div>
                </div>
                <Badge variant="success">Configured</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Security Dashboard</CardTitle>
          <CardDescription>Comprehensive security monitoring and management</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Advanced security dashboard will be implemented here</p>
            <p className="text-sm mt-2">This feature is under development</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
