import React, { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Clock, Calendar, User, CheckCircle, XCircle, Play, Pause, Square, Timer, MapPin, Smartphone, Monitor } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useTimeTracking } from '../hooks/useTimeTracking';
import { useProjects } from '../hooks/useProjects';
import { useEmployees } from '../hooks/useEmployees';
import { useRBAC } from '../hooks/useRBAC';
import { useAuth } from '../hooks/useAuth';
import { recordAuditEvent } from '../utils/audit';
import type { TimeEntry } from '../types';
import { api } from '../lib/api';

interface TimeEntryFormData {
  employeeId: string;
  projectId: string;
  date: string;
  startTime: string;
  endTime: string;
  hours: string;
  description: string;
  category: string;
  billable: boolean;
  // Location and device tracking
  location: string;
  deviceType: string;
}

const TimeEntryForm: React.FC<{
  entry?: TimeEntry;
  onSubmit: (data: TimeEntryFormData) => void;
  onCancel: () => void;
}> = ({ entry, onSubmit, onCancel }) => {
  const { employees } = useEmployees();
  const { projects } = useProjects();
  const { user } = useAuth();
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string>('');

  const isAdmin = user?.role === 'Admin' || user?.isSuperAdmin;

  // Both device type and location are always auto-detected and never user-editable

  // Auto-detect device type based on user agent and screen size
  const detectDeviceType = (): string => {
    const userAgent = navigator.userAgent;
    const screenWidth = window.screen.width;
    const screenHeight = window.screen.height;

    // Check for mobile devices first
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)) {
      // iPad is typically treated as tablet, but some older detection might miss it
      if (/iPad/i.test(userAgent) || (screenWidth >= 768 && screenHeight >= 1024)) {
        return 'Tablet';
      }
      return 'Mobile';
    }

    // Check for tablets (some Android tablets might not be caught above)
    if (screenWidth >= 768 && screenHeight >= 1024) {
      return 'Tablet';
    }

    // Everything else is desktop/laptop
    return 'Desktop';
  };

  const [formData, setFormData] = useState<TimeEntryFormData>({
    employeeId: entry?.employeeId || (user?.role === 'Employee' ? user.id : ''),
    projectId: entry?.projectId || '',
    date: entry?.date ? new Date(entry.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    startTime: entry?.startTime ? new Date(entry.startTime).toISOString().slice(11, 16) : '',
    endTime: entry?.endTime ? new Date(entry.endTime).toISOString().slice(11, 16) : '',
    hours: entry?.hours?.toString() || '',
    description: entry?.description || '',
    category: entry?.category || 'Development',
    billable: entry?.billable ?? true,
    location: entry?.geoLocation ? `${entry.geoLocation.city || ''}, ${entry.geoLocation.country || ''}`.trim().replace(/^,|,$/, '') || 'Unknown' : '',
    deviceType: entry?.deviceInfo?.device || detectDeviceType()
  });

  // Auto-detect location for new entries
  useEffect(() => {
    if (!entry && !isAdmin) {
      // Only auto-detect for new entries and non-admin users
      detectLocation();
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const calculateHours = () => {
    if (formData.startTime && formData.endTime) {
      const start = new Date(`2000-01-01T${formData.startTime}`);
      const end = new Date(`2000-01-01T${formData.endTime}`);
      const diff = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      setFormData({ ...formData, hours: diff.toString() });
    }
  };

  // Detect current location
  const detectLocation = async () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser');
      return;
    }

    setIsDetectingLocation(true);
    setLocationError('');

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        });
      });

      // Try to reverse geocode the coordinates
      try {
        const response = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${position.coords.latitude}&longitude=${position.coords.longitude}&localityLanguage=en`
        );
        const data = await response.json();

        const location = [
          data.city || data.locality || '',
          data.principalSubdivision || data.countryCode || ''
        ].filter(Boolean).join(', ');

        setFormData({ ...formData, location: location || `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}` });
      } catch (geocodeError) {
        // Fallback to coordinates if geocoding fails
        setFormData({
          ...formData,
          location: `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`
        });
      }
    } catch (error: any) {
      console.error('Location detection failed:', error);
      setLocationError(error.message || 'Failed to detect location');
    } finally {
      setIsDetectingLocation(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {user?.role !== 'Employee' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Employee</label>
            <select
              value={formData.employeeId}
              onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
              required
            >
              <option value="">Select Employee</option>
              {employees.map((emp, index) => (
                <option key={`employee-${emp.id}-${index}`} value={emp.id}>{emp.name}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Project</label>
          <select
            value={formData.projectId}
            onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          >
            <option value="">No Project</option>
            {projects.map((project: any, index: any) => (
              <option key={`project-${project.id}-${index}`} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Category</label>
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          >
            <option value="Development">Development</option>
            <option value="Design">Design</option>
            <option value="Meeting">Meeting</option>
            <option value="Research">Research</option>
            <option value="Testing">Testing</option>
            <option value="Documentation">Documentation</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Start Time</label>
          <input
            type="time"
            value={formData.startTime}
            onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">End Time</label>
          <div className="flex space-x-2">
            <input
              type="time"
              value={formData.endTime}
              onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
            />
            <Button type="button" variant="ghost" onClick={calculateHours}>
              Calculate
            </Button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Hours</label>
          <input
            type="number"
            step="0.25"
            value={formData.hours}
            onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
            required
          />
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="billable"
            checked={formData.billable}
            onChange={(e) => setFormData({ ...formData, billable: e.target.checked })}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-slate-600 rounded"
          />
          <label htmlFor="billable" className="ml-2 block text-sm text-gray-900 dark:text-gray-100">
            Billable
          </label>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
            Location <span className="text-xs text-gray-500">(Auto-detected)</span>
          </label>
          <div className="flex space-x-2">
            <div className="flex items-center space-x-2 flex-1">
              <MapPin className="w-4 h-4 text-gray-500" />
              <span className="px-3 py-2 bg-gray-50 dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-md text-gray-900 dark:text-gray-100 cursor-not-allowed w-full">
                {formData.location || 'Detecting location...'}
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={detectLocation}
              disabled={isDetectingLocation}
              className="flex items-center space-x-1"
              title="Refresh current location"
            >
              {isDetectingLocation ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <MapPin className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
          {locationError && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{locationError}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
            Device Type <span className="text-xs text-gray-500">(Auto-detected)</span>
          </label>
          <div className="flex items-center space-x-2">
            {formData.deviceType === 'Mobile' ? (
              <Smartphone className="w-4 h-4 text-gray-500" />
            ) : formData.deviceType === 'Tablet' ? (
              <Monitor className="w-4 h-4 text-gray-500" />
            ) : (
              <Monitor className="w-4 h-4 text-gray-500" />
            )}
            <span className="px-3 py-2 bg-gray-50 dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-md text-gray-900 dark:text-gray-100 cursor-not-allowed w-full">
              {formData.deviceType}
            </span>
          </div>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Description</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          placeholder="What did you work on?"
        />
      </div>
      <div className="flex justify-end space-x-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {entry ? 'Update Entry' : 'Add Entry'}
        </Button>
      </div>
    </form>
  );
};

const TimeEntryCard: React.FC<{ 
  entry: TimeEntry; 
  onEdit: (entry: TimeEntry) => void; 
  onDelete: (id: string) => void;
  onApprove: (id: string, approved: boolean) => void;
}> = ({ entry, onEdit, onDelete, onApprove }) => {
  const { user } = useAuth();
  const { can } = useRBAC();
  
  const canEdit = user?.role === 'Employee' ? user.id === entry.employeeId : can('expense:approve');

  return (
    <Card className="p-4">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-medium text-gray-900 dark:text-gray-100">{entry.employee.name}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300">{entry.description}</p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={entry.billable ? 'success' : 'secondary'}>
            {entry.billable ? 'Billable' : 'Non-billable'}
          </Badge>
          {entry.approved ? (
            <CheckCircle className="w-5 h-5 text-green-500" />
          ) : (
            <XCircle className="w-5 h-5 text-yellow-500" />
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
        <div className="flex items-center text-gray-600 dark:text-gray-300">
          <Calendar className="w-4 h-4 mr-2" />
          <span>{new Date(entry.date).toLocaleDateString()}</span>
        </div>
        <div className="flex items-center text-gray-600 dark:text-gray-300">
          <Clock className="w-4 h-4 mr-2" />
          <span>{entry.hours}h</span>
        </div>
        {entry.project && (
          <div className="flex items-center text-gray-600 dark:text-gray-300">
            <User className="w-4 h-4 mr-2" />
            <span>{entry.project.name}</span>
          </div>
        )}
        <div className="flex items-center text-gray-600 dark:text-gray-300">
          <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 px-2 py-1 rounded">
            {entry.category}
          </span>
        </div>
        {entry.geoLocation && (
          <div className="flex items-center text-gray-600 dark:text-gray-300">
            <MapPin className="w-4 h-4 mr-2" />
            <span>{entry.geoLocation.city || 'Unknown'}</span>
          </div>
        )}
        {entry.deviceInfo?.device && (
          <div className="flex items-center text-gray-600 dark:text-gray-300">
            {entry.deviceInfo.device === 'Mobile' ? (
              <Smartphone className="w-4 h-4 mr-2" />
            ) : entry.deviceInfo.device === 'Tablet' ? (
              <Monitor className="w-4 h-4 mr-2" />
            ) : (
              <Monitor className="w-4 h-4 mr-2" />
            )}
            <span>{entry.deviceInfo.device}</span>
          </div>
        )}
      </div>
      
      <div className="flex justify-between items-center">
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {entry.startTime && entry.endTime && (
            <span>{new Date(entry.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(entry.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          )}
        </div>
        <div className="flex space-x-2">
          {canEdit && (
            <Button size="sm" variant="ghost" onClick={() => onEdit(entry)}>
              <Edit className="w-4 h-4" />
            </Button>
          )}
          {canEdit && (
            <Button size="sm" variant="ghost" onClick={() => onDelete(entry.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
          {can('expense:approve') && !entry.approved && (
            <Button size="sm" onClick={() => onApprove(entry.id, true)}>
              <CheckCircle className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

export const TimeTracking: React.FC = () => {
  const { timeEntries, isLoading, addTimeEntry, updateTimeEntry, deleteTimeEntry, approveTimeEntry } = useTimeTracking();
  const { projects } = useProjects();
  const { can } = useRBAC();
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [suggestions, setSuggestions] = useState<Array<{ id: string; date: string; hours: number; description: string; source: string; status: string }>>([]);
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Timer state
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerStartTime, setTimerStartTime] = useState<Date | null>(null);
  const [timerElapsed, setTimerElapsed] = useState(0);
  const [timerProject, setTimerProject] = useState('');
  const [timerDescription, setTimerDescription] = useState('');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const handleSubmit = async (data: TimeEntryFormData) => {
    try {
      const entryData = {
        ...data,
        hours: parseFloat(data.hours),
        startTime: `${data.date}T${data.startTime}`,
        endTime: data.endTime ? `${data.date}T${data.endTime}` : undefined
      };

      if (editingEntry) {
        await updateTimeEntry(editingEntry.id, entryData);
      } else {
        await addTimeEntry({
          ...entryData,
          companyId: '' // This will be set by the backend
        });
      }
      setShowForm(false);
      setEditingEntry(null);
    } catch (error) {
      console.error('Failed to save time entry:', error);
    }
  };

  const handleEdit = (entry: TimeEntry) => {
    setEditingEntry(entry);
    setShowForm(true);
  };

  const handleDeleteEntry = (id: string) => {
    setDeleteEntryId(id);
    setShowDeleteDialog(true);
  };

  const confirmDeleteEntry = async () => {
    if (!deleteEntryId) return;

    try {
      await deleteTimeEntry(deleteEntryId);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'timeEntry:deleted',
          entityType: 'timeEntry',
          entityId: deleteEntryId,
        });
      }
      setShowDeleteDialog(false);
      setDeleteEntryId(null);
    } catch (error) {
      console.error('Failed to delete time entry:', error);
      alert('Failed to delete time entry. Please try again.');
    }
  };

  const handleApprove = async (id: string, approved: boolean) => {
    try {
      await approveTimeEntry(id, approved);
    } catch (error) {
      console.error('Failed to approve time entry:', error);
    }
  };

  // Timer functionality
  useEffect(() => {
    if (isTimerRunning && timerStartTime) {
      intervalRef.current = setInterval(() => {
        setTimerElapsed(Date.now() - timerStartTime.getTime());
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isTimerRunning, timerStartTime]);

  const startTimer = () => {
    if (!timerDescription.trim()) {
      alert('Please enter a description before starting the timer');
      return;
    }
    setIsTimerRunning(true);
    setTimerStartTime(new Date());
    setTimerElapsed(0);
  };

  const pauseTimer = () => {
    setIsTimerRunning(false);
  };

  const stopTimer = async () => {
    if (!timerStartTime || timerElapsed === 0) return;

    try {
      const hours = timerElapsed / (1000 * 60 * 60); // Convert ms to hours
      const startTime = timerStartTime.toISOString().slice(11, 16); // HH:MM format
      const endTime = new Date().toISOString().slice(11, 16); // HH:MM format

      await addTimeEntry({
        employeeId: user?.id || '',
        projectId: timerProject,
        date: new Date().toISOString().split('T')[0],
        startTime,
        endTime,
        hours,
        description: timerDescription,
        category: 'Development',
        billable: true,
        companyId: ''
      });

      // Reset timer
      setIsTimerRunning(false);
      setTimerStartTime(null);
      setTimerElapsed(0);
      setTimerProject('');
      setTimerDescription('');

      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'timer:stopped',
          entityType: 'timeEntry',
          entityId: 'timer-session',
          details: { hours: hours.toFixed(2), description: timerDescription }
        });
      }
    } catch (error) {
      console.error('Failed to save timer session:', error);
      alert('Failed to save timer session. Please try again.');
    }
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  React.useEffect(() => {
    (async () => {
      try { const list = await api.get('/time/suggestions'); setSuggestions((list || []).map((s: any) => ({ id: s.id, date: s.date, hours: Number(s.hours || 0), description: s.description, source: s.source, status: s.status }))); } catch {}
    })();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Time Tracking</h1>
          <p className="text-gray-600 dark:text-gray-300">Track time spent on projects and tasks</p>
        </div>
        <Button 
          onClick={() => setShowForm(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Time Entry
        </Button>
      </div>

      {/* Live Timer Section */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold dark:text-gray-100 flex items-center gap-2">
            <Timer className="w-5 h-5" />
            Live Timer
          </h2>
        </div>

        <div className="space-y-4">
          {/* Timer Display */}
          <div className="text-center">
            <div
              className="text-4xl font-mono font-bold mb-2 dark:text-gray-100"
              data-testid="timer-display"
            >
              {formatTime(timerElapsed)}
            </div>
            <div className={`text-sm ${isTimerRunning ? 'text-green-600 dark:text-green-400' : 'text-gray-500'}`}>
              {isTimerRunning ? 'Running' : timerElapsed > 0 ? 'Paused' : 'Stopped'}
            </div>
          </div>

          {/* Timer Controls */}
          <div className="flex gap-2 justify-center">
            {!isTimerRunning && timerElapsed === 0 ? (
              <Button
                onClick={startTimer}
                leftIcon={<Play className="w-4 h-4" />}
                data-testid="start-timer"
                className="bg-green-600 hover:bg-green-700"
              >
                Start Timer
              </Button>
            ) : isTimerRunning ? (
              <>
                <Button
                  onClick={pauseTimer}
                  leftIcon={<Pause className="w-4 h-4" />}
                  variant="secondary"
                  data-testid="pause-timer"
                >
                  Pause
                </Button>
                <Button
                  onClick={stopTimer}
                  leftIcon={<Square className="w-4 h-4" />}
                  data-testid="stop-timer"
                  className="bg-red-600 hover:bg-red-700"
                >
                  Stop & Save
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={startTimer}
                  leftIcon={<Play className="w-4 h-4" />}
                  data-testid="resume-timer"
                  className="bg-green-600 hover:bg-green-700"
                >
                  Resume
                </Button>
                <Button
                  onClick={stopTimer}
                  leftIcon={<Square className="w-4 h-4" />}
                  data-testid="stop-timer"
                  className="bg-red-600 hover:bg-red-700"
                >
                  Stop & Save
                </Button>
              </>
            )}
          </div>

          {/* Timer Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Description *
              </label>
              <input
                type="text"
                value={timerDescription}
                onChange={(e) => setTimerDescription(e.target.value)}
                placeholder="What are you working on?"
                className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                data-testid="timer-description"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                Project (Optional)
              </label>
              <select
                value={timerProject}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setTimerProject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                data-testid="timer-project"
              >
                <option value="">No Project</option>
                {projects.map((project: any, index: number) => (
                  <option key={`timer-project-${project.id}-${index}`} value={project.id as string}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Card>

      {showForm && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4 dark:text-gray-100">
            {editingEntry ? 'Edit Time Entry' : 'Add Time Entry'}
          </h2>
          <TimeEntryForm
            entry={editingEntry || undefined}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingEntry(null);
            }}
          />
        </Card>
      )}

      {/* Time Entries Table */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Time Entries</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700" data-testid="time-entries-table">
            <thead className="bg-gray-50 dark:bg-slate-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Project</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Hours</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
              {timeEntries.length === 0 ? (
                <tr>
                  <td className="px-6 py-10 text-center text-gray-500 dark:text-gray-400" colSpan={7}>
                    No time entries found
                  </td>
                </tr>
              ) : (
                timeEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-slate-800" data-testid="time-entry-row">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {new Date(entry.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                      {entry.project?.name || 'No Project'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100 max-w-xs truncate">
                      {entry.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                      {entry.startTime && entry.endTime ? `${entry.startTime} - ${entry.endTime}` : 'Manual Entry'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 font-medium">
                      {entry.hours?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant={entry.approved ? 'success' : entry.approved === false ? 'danger' : 'warning'}>
                        {entry.approved ? 'Approved' : entry.approved === false ? 'Rejected' : 'Pending'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                      {can('expense:approve') && (
                        <button
                          onClick={() => handleEdit(entry)}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                          data-testid="edit-time-entry"
                        >
                          Edit
                        </button>
                      )}
                      {can('expense:approve') && (
                        <button
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                          data-testid="delete-time-entry"
                        >
                          Delete
                        </button>
                      )}
                      {entry.approved === false && can('expense:approve') && (
                        <>
                          <button
                            onClick={() => handleApprove(entry.id, true)}
                            className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                            data-testid="approve-time-entry"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleApprove(entry.id, false)}
                            className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                            data-testid="reject-time-entry"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {timeEntries.map((entry, index) => (
          <TimeEntryCard
            key={`time-entry-${entry.id}-${index}`}
            entry={entry}
            onEdit={handleEdit}
            onDelete={handleDeleteEntry}
            onApprove={handleApprove}
          />
        ))}
      </div>

      {timeEntries.length === 0 && !showForm && (
        <Card className="p-12 text-center">
          <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No time entries yet</h3>
          <p className="text-gray-600 dark:text-gray-300 mb-4">Start tracking your time by adding your first entry</p>
          <Button 
            onClick={() => setShowForm(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Time Entry
          </Button>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Time Suggestions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
            <thead className="bg-gray-50 dark:bg-slate-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Hours</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Source</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
              {suggestions.length === 0 ? (
                <tr><td className="px-6 py-10 text-center text-gray-500 dark:text-gray-400" colSpan={6}>No suggestions</td></tr>
              ) : suggestions.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-slate-800">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{new Date(s.date).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{s.description}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">{s.hours.toFixed(2)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{s.source}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{s.status}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                    {s.status === 'Pending' && (
                      <>
                        <Button size="sm" onClick={async () => { try { await api.post(`/time/suggestions/${s.id}/accept`); setSuggestions(prev => prev.map(p => p.id === s.id ? { ...p, status: 'Accepted' } : p)); } catch {} }}>Accept</Button>
                        <Button size="sm" variant="secondary" onClick={async () => { try { await api.post(`/time/suggestions/${s.id}/reject`); setSuggestions(prev => prev.map(p => p.id === s.id ? { ...p, status: 'Rejected' } : p)); } catch {} }}>Reject</Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={showDeleteDialog}
        title="Delete Time Entry"
        description="Are you sure you want to delete this time entry? This action cannot be undone and will permanently remove the time entry and all associated data."
        variant="danger"
        onConfirm={confirmDeleteEntry}
        onCancel={() => {
          setShowDeleteDialog(false);
          setDeleteEntryId(null);
        }}
      />
    </div>
  );
};
