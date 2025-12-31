import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Calendar, MapPin, Monitor, Smartphone, Edit, AlertTriangle, Users, Activity, UserCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { useAuth } from '../hooks/useAuth';
import { useRBAC } from '../hooks/useRBAC';
import { api } from '../lib/api';
import { format, parseISO } from 'date-fns';
import { toast } from '../hooks/use-toast';

interface UserSession {
  id: string;
  loginTime: string;
  logoutTime?: string;
  duration?: number;
  activeDuration?: number;
  ipAddress?: string;
  userAgent?: string;
  geoLocation?: {
    country?: string;
    city?: string;
    region?: string;
    timezone?: string;
    latitude?: number;
    longitude?: number;
  };
  endGeoLocation?: {
    country?: string;
    city?: string;
    region?: string;
    timezone?: string;
    latitude?: number;
    longitude?: number;
  };
  distanceKm?: number;
  deviceInfo?: {
    browser?: string;
    os?: string;
    device?: string;
    screenResolution?: string;
    userAgent?: string;
  };
  isActive: boolean;
  correctedBy?: string;
  correctionReason?: string;
  user?: {
    name: string;
    email: string;
  };
}

interface SessionSummary {
  totalSessions: number;
  totalDurationMinutes: number;
  averageSessionMinutes: number;
}

interface ActiveSession {
  id: string;
  loginTime: string;
  ipAddress?: string;
  geoLocation?: {
    country?: string;
    city?: string;
    region?: string;
    timezone?: string;
  };
  deviceInfo?: {
    browser?: string;
    os?: string;
    device?: string;
    screenResolution?: string;
  };
  user: {
    name: string;
    email: string;
    avatar?: string;
  };
  company: {
    name: string;
  };
}

export const WorkTracking: React.FC = () => {
  const { user: _user } = useAuth();
  const { canAction } = useRBAC();

  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [users, setUsers] = useState<Array<{id: string, name: string, email: string}>>([]);
  const [editingSession, setEditingSession] = useState<UserSession | null>(null);
  const [editForm, setEditForm] = useState({
    logoutTime: '',
    duration: '',
    correctionReason: '',
  });

  // Active sessions state
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [isLoadingActive, setIsLoadingActive] = useState(false);
  const [activeTab, setActiveTab] = useState('history');

  // Pagination and filtering
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const isAdmin = canAction('session:admin');

  const loadActiveSessions = useCallback(async () => {
    if (!isAdmin) return;

    setIsLoadingActive(true);
    try {
      const response = await api.get('/sessions/active');
      setActiveSessions(response.activeSessions || []);
    } catch (error) {
      console.warn('Failed to load active sessions:', error);
      setActiveSessions([]);
    } finally {
      setIsLoadingActive(false);
    }
  }, [isAdmin]);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;

    try {
      const response = await api.get('/employees');
      const employees = response.employees || [];
      setUsers(employees.map((emp: { userId?: string; id: string; name: string; email?: string; user?: { email?: string } }) => ({
        id: emp.userId || emp.id,
        name: emp.name,
        email: emp.email || emp.user?.email || '',
      })));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('Failed to load users:', error);
    }
  }, [isAdmin]);

  const loadSessions = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      let endpoint = '/sessions/me';
      if (isAdmin && selectedUserId) {
        endpoint = `/sessions/admin/${selectedUserId}`;
      }

      const response = await api.get(`${endpoint}?${params}`);

      setSessions(response.sessions || []);
      setSummary(response.summary || null);
      setTotalPages(response.pagination?.pages || 1);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('Failed to load sessions:', error);
      toast('Failed to load session data', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, startDate, endDate, isAdmin, selectedUserId]);

  useEffect(() => {
    loadUsers();
    loadSessions();
    if (isAdmin) {
      loadActiveSessions();
      // Refresh active sessions every 30 seconds
      const interval = setInterval(loadActiveSessions, 30000);
      return () => clearInterval(interval);
    }
  }, [loadUsers, loadSessions, loadActiveSessions, isAdmin]);

  const handleEditSession = (session: UserSession) => {
    setEditingSession(session);
    setEditForm({
      logoutTime: session.logoutTime ? format(parseISO(session.logoutTime), "yyyy-MM-dd'T'HH:mm") : '',
      duration: session.duration?.toString() || '',
      correctionReason: '',
    });
  };

  const handleSaveEdit = async () => {
    if (!editingSession) return;

    try {
      const updateData: {
        correctionReason: string;
        logoutTime?: string;
        duration?: number;
      } = {
        correctionReason: editForm.correctionReason,
      };

      if (editForm.logoutTime) {
        updateData.logoutTime = editForm.logoutTime;
      }

      if (editForm.duration) {
        updateData.duration = parseInt(editForm.duration);
      }

      await api.patch(`/sessions/${editingSession.id}`, updateData);

      toast('Session updated successfully', 'success');

      setEditingSession(null);
      loadSessions();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to update session:', error);
      toast('Failed to update session', 'error');
    }
  };

  const formatDuration = (minutes?: number) => {
    if (!minutes) return '-';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatDeviceInfo = (deviceInfo?: UserSession['deviceInfo']) => {
    if (!deviceInfo) return 'Unknown';
    return `${deviceInfo.browser || 'Unknown'} on ${deviceInfo.os || 'Unknown'}`;
  };

  const formatLocation = (geoLocation?: UserSession['geoLocation']) => {
    if (!geoLocation) return 'Unknown';
    const parts = [geoLocation.city, geoLocation.region, geoLocation.country].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'Unknown';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Work Tracking</h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
            Monitor login/logout times and work session duration
          </p>
        </div>

        {/* Admin Controls */}
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <Select
              value={selectedUserId}
              onValueChange={setSelectedUserId}
              options={[
                { value: '', label: 'All Users' },
                ...users.map(user => ({ value: user.id, label: `${user.name} (${user.email})` }))
              ]}
              className="w-64"
              placeholder="Select User"
            />
          </div>
        )}
      </div>

      {/* Tabs for different views */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="history" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Session History
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="active" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Active Sessions ({activeSessions.length})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="history" className="space-y-6">

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{summary.totalSessions}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Time</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatDuration(summary.totalDurationMinutes)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Session</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatDuration(summary.averageSessionMinutes)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Date Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Date Range Filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-32">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex-1 min-w-32">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="ghost"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
              >
                Clear
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sessions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Session History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 [data-theme='RedAIssa']:border-[#E50914]"></div>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No sessions found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sessions.map((session) => (
                <div key={session.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-2">
                        <Badge variant={session.isActive ? 'success' : 'secondary'}>
                          {session.isActive ? 'Active' : 'Completed'}
                        </Badge>
                        {session.correctedBy && (
                          <Badge variant="warning" >
                            <AlertTriangle className="h-3 w-3" />
                            Corrected
                          </Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 text-sm">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Login Time</div>
                          <div className="text-gray-600 dark:text-gray-400">
                            {format(parseISO(session.loginTime), 'MMM d, yyyy HH:mm')}
                          </div>
                        </div>

                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Logout Time</div>
                          <div className="text-gray-600 dark:text-gray-400">
                            {session.logoutTime
                              ? format(parseISO(session.logoutTime), 'MMM d, yyyy HH:mm')
                              : 'Still active'
                            }
                          </div>
                        </div>

                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Total Duration</div>
                          <div className="text-gray-600 dark:text-gray-400">
                            {formatDuration(session.duration)}
                          </div>
                        </div>

                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Active Time</div>
                          <div className="text-gray-600 dark:text-gray-400">
                            {formatDuration(session.activeDuration)}
                          </div>
                        </div>

                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Location</div>
                          <div className="text-gray-600 dark:text-gray-400 flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {formatLocation(session.geoLocation)}
                            {session.distanceKm && session.distanceKm > 0 && (
                              <span className="text-xs ml-1">
                                ({session.distanceKm.toFixed(1)}km)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Device</div>
                          <div className="text-gray-600 dark:text-gray-400 flex items-center gap-1">
                            {session.deviceInfo?.device === 'Mobile' ? (
                              <Smartphone className="h-3 w-3" />
                            ) : (
                              <Monitor className="h-3 w-3" />
                            )}
                            {formatDeviceInfo(session.deviceInfo)}
                          </div>
                        </div>

                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">IP Address</div>
                          <div className="text-gray-600 dark:text-gray-400 font-mono text-xs">
                            {session.ipAddress || 'Unknown'}
                          </div>
                        </div>
                      </div>

                      {session.correctionReason && (
                        <div className="mt-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded">
                          <div className="font-medium text-yellow-800 dark:text-yellow-200 text-sm">
                            Correction Reason
                          </div>
                          <div className="text-yellow-700 dark:text-yellow-300 text-sm">
                            {session.correctionReason}
                          </div>
                        </div>
                      )}
                    </div>

                    {isAdmin && !session.isActive && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditSession(session)}
                        className="ml-4"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <Button
                    variant="ghost"
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="ghost"
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Session Modal */}
      <Modal
        isOpen={!!editingSession}
        onClose={() => setEditingSession(null)}
        title="Edit Session"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="logoutTime">Logout Time</Label>
            <Input
              id="logoutTime"
              type="datetime-local"
              value={editForm.logoutTime}
              onChange={(e) => setEditForm({ ...editForm, logoutTime: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              value={editForm.duration}
              onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })}
              placeholder="Auto-calculated if logout time is set"
            />
          </div>

          <div>
            <Label htmlFor="correctionReason">Correction Reason *</Label>
            <Input
              id="correctionReason"
              value={editForm.correctionReason}
              onChange={(e) => setEditForm({ ...editForm, correctionReason: e.target.value })}
              placeholder="Required reason for correction"
              required
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="secondary" onClick={() => setEditingSession(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={!editForm.correctionReason}>
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="active" className="space-y-6">
            {/* Active Sessions Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Active Users
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {activeSessions.length}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <UserCheck className="h-4 w-4" />
                    Remote Workers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">
                    {activeSessions.filter(s => s.deviceInfo?.device === 'Mobile').length}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Locations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 [data-theme='RedAIssa']:text-[#E50914] [data-theme='RedAIssa']:dark:text-[#E50914]">
                    {new Set(activeSessions.map(s => s.geoLocation?.city).filter(Boolean)).size}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Active Sessions List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Currently Active Sessions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingActive ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 [data-theme='RedAIssa']:border-[#E50914]"></div>
                  </div>
                ) : activeSessions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No active sessions at the moment</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activeSessions.map((session) => (
                      <div key={session.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-green-50 dark:bg-green-900/10">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3 flex-1">
                            <img
                              src={session.user?.avatar || `https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=100&h=100`}
                              alt={session.user?.name || 'Unknown User'}
                              className="h-10 w-10 rounded-full object-cover"
                              onError={(e) => {
                                e.currentTarget.src = `https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=100&h=100`;
                              }}
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-medium text-gray-900 dark:text-gray-100">
                                  {session.user?.name || 'Unknown User'}
                                </h3>
                                <Badge variant="success" >
                                  Active
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                                {session.user?.email || 'No email available'}
                              </p>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-3 w-3 text-gray-400" />
                                  <span>Started {format(parseISO(session.loginTime), 'HH:mm')}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3 text-gray-400" />
                                  <span>{formatLocation(session.geoLocation)}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  {session.deviceInfo?.device === 'Mobile' ? (
                                    <Smartphone className="h-3 w-3 text-gray-400" />
                                  ) : (
                                    <Monitor className="h-3 w-3 text-gray-400" />
                                  )}
                                  <span>{formatDeviceInfo(session.deviceInfo)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {session.company.name}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};
