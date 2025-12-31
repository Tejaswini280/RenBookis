import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorBoundary } from '../components/ErrorBoundary';
import {
  Users,
  Clock,
  Calendar,
  UserCheck,
  ArrowRight,
  UserPlus,
  Timer,
  Wifi,
  WifiOff,
  DollarSign,
  TrendingUp
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import EmployeeTimeline from '../components/EmployeeTimeline';
import { PeopleAnalytics } from '../components/people/PeopleAnalytics';
import { PeopleReports } from '../components/people/PeopleReports';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useEmployees } from '../hooks/useEmployees';
import { useRealtime } from '../hooks/useRealtime';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { useTimeTracking } from '../hooks/useTimeTracking';
import { logger } from '../utils/logger';

// Quick actions configuration (moved outside component to fix React Hook dependency warning)
const quickActions = [
  {
    title: 'Add Employee',
    description: 'Onboard a new team member',
    icon: UserPlus,
    action: (navigate: (path: string) => void) => () => navigate('/app/employees'),
    color: 'bg-green-500 hover:bg-green-600',
    shortcut: 'Ctrl+N'
  },
  {
    title: 'Log Time',
    description: 'Record work hours',
    icon: Timer,
    action: (navigate: (path: string) => void) => () => navigate('/app/time-tracking'),
    color: 'bg-blue-500 hover:bg-blue-600',
    shortcut: 'Ctrl+T'
  },
  {
    title: 'Approve Requests',
    description: 'Review leave and time approvals',
    icon: UserCheck,
    action: (navigate: (path: string) => void) => () => navigate('/app/leave'),
    color: 'bg-orange-500 hover:bg-orange-600',
    shortcut: 'Ctrl+A'
  }
];

export const People: React.FC = () => {
  const navigate = useNavigate();
  const { employees, leaveRequests, isLoading, error } = useEmployees();
  const { timeEntries } = useTimeTracking();
  const { isConnected, subscribe } = useRealtime();
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'connecting'>('connecting');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  // URL-synchronized tab state
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'dashboard',
    validTabs: ['dashboard', 'timeline', 'analytics', 'reports'],
    tabParam: 'tab'
  });

  // Real-time connection monitoring
  useEffect(() => {
    setConnectionStatus(isConnected ? 'connected' : 'disconnected');
  }, [isConnected]);

  // Enhanced real-time subscriptions for People page
  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 3;

    const connectRealtime = () => {
      try {
        // Subscribe to employee-related events
        const unsubscribeEmployeeCreated = subscribe('employee:created', (data) => {
          logger.info('Employee created via real-time', { data });
          // The useEmployees hook should handle this automatically
        });

        const unsubscribeEmployeeUpdated = subscribe('employee:updated', (data) => {
          logger.info('Employee updated via real-time', { data });
          // The useEmployees hook should handle this automatically
        });

        const unsubscribeLeaveCreated = subscribe('leave:created', (data) => {
          logger.info('Leave request created via real-time', { data });
          // The useEmployees hook should handle this automatically
        });

        const unsubscribeLeaveUpdated = subscribe('leave:updated', (data) => {
          logger.info('Leave request updated via real-time', { data });
          // The useEmployees hook should handle this automatically
        });

        setConnectionStatus('connected');
        retryCount = 0;

        return () => {
          unsubscribeEmployeeCreated();
          unsubscribeEmployeeUpdated();
          unsubscribeLeaveCreated();
          unsubscribeLeaveUpdated();
        };

      } catch (error) {
        logger.error('Real-time connection failed', {}, error as Error);

        if (retryCount < maxRetries) {
          retryCount++;
          logger.info(`Retrying real-time connection (${retryCount}/${maxRetries})...`);
          setTimeout(connectRealtime, 1000 * retryCount);
        } else {
          logger.warn('Real-time connection failed permanently');
          setConnectionStatus('disconnected');
        }
      }
    };

    const unsubscribe = connectRealtime();
    return unsubscribe;
  }, []); // Remove subscribe dependency to prevent constant re-connections

  // Create actions with navigate function bound
  const actionsWithNavigate = quickActions.map(action => ({
    ...action,
    action: action.action(navigate)
  }));

  // Keyboard navigation handler
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Handle quick action shortcuts
      if (event.ctrlKey || event.metaKey) {
        const actionIndex = quickActions.findIndex(action =>
          action.shortcut?.toLowerCase() === `ctrl+${event.key.toLowerCase()}`
        );
        if (actionIndex !== -1) {
          event.preventDefault();
          quickActions[actionIndex].action(navigate)();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  // Quick stats for people overview
  const today = new Date().toISOString().split('T')[0]; // Get today's date in YYYY-MM-DD format
  const todayTimeEntries = timeEntries.filter(entry =>
    entry.date === today
  ).reduce((total, entry) => total + entry.hours, 0);

  const peopleStats = {
    totalEmployees: employees.length,
    activeLeaveRequests: leaveRequests.filter(req => req.status === 'Pending').length,
    todayTimeEntries,
    pendingApprovals: leaveRequests.filter(req => req.status === 'Pending').length,
  };

  const peopleModules = [
    {
      name: 'Employee Management',
      description: 'Complete employee lifecycle management',
      icon: Users,
      href: '/app/employees',
      status: 'Active',
      stats: `${peopleStats.totalEmployees} employees`,
      color: 'text-blue-600'
    },
    {
      name: 'Time Tracking',
      description: 'Track hours and project time allocation',
      icon: Clock,
      href: '/app/time-tracking',
      status: 'Active',
      stats: 'Real-time tracking',
      color: 'text-green-600'
    },
    {
      name: 'Leave Management',
      description: 'Vacation, sick leave, and time-off requests',
      icon: Calendar,
      href: '/app/leave',
      status: 'Active',
      stats: `${peopleStats.activeLeaveRequests} pending`,
      color: 'text-orange-600'
    },
    {
      name: 'Payroll',
      description: 'Salary processing and payroll management',
      icon: DollarSign,
      href: '/app/payroll',
      status: 'Active',
      stats: 'Monthly processing',
      color: 'text-purple-600'
    },
    {
      name: 'Work Tracking',
      description: 'Monitor login/logout times and productivity',
      icon: Clock,
      href: '/app/work-tracking',
      status: 'Active',
      stats: 'Session analytics',
      color: 'text-indigo-600'
    }
  ];

  // Skip link for accessibility
  const skipToContent = () => {
    const mainContent = document.getElementById('main-content');
    mainContent?.focus();
  };

  return (
    <ErrorBoundary fallback={<div className="text-center py-8 text-red-600">Failed to load People page. Please refresh.</div>}>
    <div className="space-y-6">
      {/* Skip Link for Accessibility */}
      <button
        onClick={skipToContent}
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-blue-600 text-white px-4 py-2 rounded-md z-50"
        aria-label="Skip to main content"
      >
        Skip to main content
      </button>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                Failed to load people data
              </h3>
              <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                <p>{error || 'An unexpected error occurred while loading employee data.'}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={() => window.location.reload()}
                  className="bg-red-100 dark:bg-red-800 px-3 py-2 rounded-md text-sm font-medium text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div id="main-content" tabIndex={-1}>
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 truncate">People Hub</h1>
            {/* Real-time connection status */}
            <div className="flex items-center gap-1">
              {connectionStatus === 'connected' && <Wifi className="h-4 w-4 text-green-500" />}
              {connectionStatus === 'disconnected' && <WifiOff className="h-4 w-4 text-red-500" />}
              {connectionStatus === 'connecting' && <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>}
              <span className="text-xs text-gray-500 hidden sm:inline">
                {connectionStatus === 'connected' ? 'Live' : connectionStatus === 'disconnected' ? 'Offline' : 'Connecting...'}
              </span>
            </div>
          </div>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
            Complete workforce management and HR operations
          </p>
        </div>

        {/* Mobile-first responsive badges */}
        <div className="flex flex-wrap gap-1 sm:gap-2 w-full lg:w-auto" role="status" aria-label="People statistics">
          <Badge variant="secondary" aria-label={`${peopleStats.totalEmployees} total employees`}>
            <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1" aria-hidden="true" />
            <span className="hidden xs:inline">{peopleStats.totalEmployees} Employees</span>
            <span className="xs:hidden">{peopleStats.totalEmployees}</span>
          </Badge>
          <Badge variant="warning" aria-label={`${peopleStats.activeLeaveRequests} pending leave requests`}>
            <Calendar className="h-3 w-3 sm:h-4 sm:w-4 mr-1" aria-hidden="true" />
            <span className="hidden xs:inline">{peopleStats.activeLeaveRequests} Pending</span>
            <span className="xs:hidden">{peopleStats.activeLeaveRequests}</span>
          </Badge>
          <Badge variant="primary" aria-label={`${peopleStats.todayTimeEntries} hours logged today`}>
            <Clock className="h-3 w-3 sm:h-4 sm:w-4 mr-1" aria-hidden="true" />
            <span className="hidden xs:inline">{peopleStats.todayTimeEntries} Hours</span>
            <span className="xs:hidden">{peopleStats.todayTimeEntries}h</span>
          </Badge>
        </div>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6" aria-label="People management sections">
        <TabsList className="grid w-full grid-cols-4" aria-label="People management navigation">
          <TabsTrigger value="dashboard" aria-label="People dashboard overview">Dashboard</TabsTrigger>
          <TabsTrigger value="timeline" aria-label="Employee timeline view">Timeline</TabsTrigger>
          <TabsTrigger value="analytics" aria-label="People analytics and insights">Analytics</TabsTrigger>
          <TabsTrigger value="reports" aria-label="People reports and exports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-6">
          {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" role="group" aria-label="Quick actions">
        {actionsWithNavigate.map((action, index) => (
          <div
            key={index}
            className="cursor-pointer"
            onClick={() => action.action()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                action.action();
              }
            }}
            tabIndex={0}
            role="button"
            aria-label={`${action.title}: ${action.description}. Shortcut: ${action.shortcut}`}
          >
            <Card className="hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
              <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-lg ${action.color} text-white`} aria-hidden="true">
                    <action.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100">{action.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{action.description}</p>
                    <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 block">
                      Press {action.shortcut}
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-gray-400" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
          </div>
        ))}
      </div>

      {/* People Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card aria-label="Total Employees">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <Users className="h-4 w-4 mr-2" />
              Total Employees
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {peopleStats.totalEmployees}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Active team members
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card aria-label="Leave Requests">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              Leave Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-12 mb-2"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-28"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {peopleStats.activeLeaveRequests}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Pending approvals
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card aria-label="Hours This Week">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <Clock className="h-4 w-4 mr-2" />
              Hours This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-10 mb-2"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {peopleStats.todayTimeEntries}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Team time logged
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card aria-label="Pending Approvals">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
              <UserCheck className="h-4 w-4 mr-2" />
              Pending Approvals
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-12 mb-2"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {peopleStats.pendingApprovals}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Time & leave requests
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* People Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {peopleModules.map((module, index) => (
          <div
            key={index}
            className="cursor-pointer"
            onClick={() => navigate(module.href)}
            onKeyDown={(e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(module.href);
              }
            }}
            tabIndex={0}
            role="button"
            aria-label={`Navigate to ${module.name} - ${module.description}`}
          >
            <Card
              className="hover:shadow-md transition-all duration-200 hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-lg bg-gray-100 dark:bg-gray-800`}>
                  <module.icon className={`h-6 w-6 ${module.color}`} />
                </div>
                <Badge
                  variant={module.status === 'Active' ? 'success' : 'secondary'}
                  >
                
                  {module.status}
                </Badge>
              </div>
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {module.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                {module.description}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {module.stats}
                </span>
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
            </CardContent>
          </Card>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Leave Requests */}
        <Card aria-label="Recent Leave Requests">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Recent Leave Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {leaveRequests.slice(0, 3).map((request, index) => (
                <div key={request.id || index} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center">
                      <Calendar className="h-4 w-4 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {request.employeeName || 'Unknown Employee'}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {request.type} • {request.status}
                      </p>
                    </div>
                  </div>
                  <Badge variant={request.status === 'Pending' ? 'warning' : request.status === 'Approved' ? 'success' : 'danger'}>
                    {request.status}
                  </Badge>
                </div>
              )) || (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No recent leave requests</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Team Productivity */}
        <Card aria-label="Team Productivity">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Team Productivity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Average hours per day</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">7.8h</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">On-time arrivals</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">94%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Active projects</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">12</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Utilization rate</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">87%</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

        </TabsContent>

        <TabsContent value="timeline" className="space-y-6">
          {selectedEmployeeId ? (
            <EmployeeTimeline
              employeeId={selectedEmployeeId}
              employeeName={employees.find(e => e.id === selectedEmployeeId)?.name || ''}
              employeeAvatar={employees.find(e => e.id === selectedEmployeeId)?.avatar}
              canEdit={true}
            />
          ) : (
            <div className="space-y-6">
              {/* Employee Selection */}
              <Card aria-label="Employee Selection">
                <CardHeader>
                  <CardTitle>Select Employee for Timeline</CardTitle>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Choose an employee to view their complete timeline of events and activities
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {employees.slice(0, 12).map((employee: any) => (
                      <div
                        key={employee.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedEmployeeId(employee.id)}
                      >
                        <Card className="hover:shadow-md transition-shadow" aria-label="Employee Card">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                              {employee.avatar ? (
                                <img src={employee.avatar} alt={employee.name} className="w-8 h-8 rounded-full" />
                              ) : (
                                <span className="text-sm font-medium text-blue-600">
                                  {employee.name.split(' ').map((n: string) => n[0]).join('')}
                                </span>
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 dark:text-gray-100">{employee.name}</p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">{employee.position}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      </div>
                    ))}
                  </div>
                  {employees.length > 12 && (
                    <div className="mt-4 text-center">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Showing 12 of {employees.length} employees. Use filters to find specific employees.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <PeopleAnalytics />
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <PeopleReports />
        </TabsContent>
      </Tabs>

      </div>
    </div>
    </ErrorBoundary>
  );
};
