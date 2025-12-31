import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { api } from '../lib/api';
import { notificationService } from '../services/notificationService';

interface WorkSession {
  id: string;
  loginTime: string;
  logoutTime?: string;
  duration?: number;
  activeDuration?: number;
  ipAddress?: string;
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
}

export const useWorkSession = () => {
  const { user } = useAuth();
  const [currentSession, setCurrentSession] = useState<WorkSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastActivity, setLastActivity] = useState<Date>(new Date());
  const [activeTimeMs, setActiveTimeMs] = useState<number>(0);
  const [lastActiveTime, setLastActiveTime] = useState<Date | null>(null);
  const [wasIdle, setWasIdle] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [pendingActions, setPendingActions] = useState<Array<{
    action: 'start' | 'end';
    timestamp: Date;
    data?: any;
  }>>([]);
  const [hasSessionConflict, setHasSessionConflict] = useState(false);

  // Check for active session on mount and when user changes
  const checkActiveSession = useCallback(async () => {
    if (!user) {
      setCurrentSession(null);
      return;
    }

    try {
      // Check for active sessions and conflicts
      const response = await api.get('/sessions/me?page=1&limit=5'); // Get more sessions to check for conflicts
      const sessions = response.sessions || [];
      const activeSessions = sessions.filter((s: WorkSession) => s.isActive);

      if (activeSessions.length > 0) {
        // Use the most recent active session
        const activeSession = activeSessions[0];
        setHasSessionConflict(activeSessions.length > 1);

        setCurrentSession(activeSession);
        setLastActivity(new Date()); // Reset activity timer

        // Calculate how long the session has been running
        const sessionStart = new Date(activeSession.loginTime);
        const now = new Date();
        const sessionDurationMs = now.getTime() - sessionStart.getTime();

        // Initialize active time - assume user was active until now
        // In a real implementation, you might want to track active periods separately
        setActiveTimeMs(sessionDurationMs);
        setLastActiveTime(now); // Start tracking from now
        setWasIdle(false);
      } else {
        setCurrentSession(null);
        setActiveTimeMs(0);
        setLastActiveTime(null);
        setWasIdle(false);
        setHasSessionConflict(false);
      }
    } catch (error) {
      console.warn('Failed to check active session:', error);
      setCurrentSession(null);
    }
  }, [user]);

  useEffect(() => {
    checkActiveSession();

    // Set up periodic check for active session status (reduced frequency to prevent excessive API calls)
    const interval = setInterval(checkActiveSession, 300000); // Check every 5 minutes
    return () => clearInterval(interval);
  }, [checkActiveSession]);

  // Track user activity with tamper-proof mechanisms
  useEffect(() => {
    const events = [
      'mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click',
      'wheel', 'contextmenu', 'dblclick', 'drag', 'dragend', 'focus', 'blur'
    ];

    let activityCount = 0;

    const updateActivity = () => {
      const now = new Date();
      setLastActivity(now);

      // Handle transition from idle to active
      if (wasIdle || !lastActiveTime) {
        setLastActiveTime(now);
        setWasIdle(false);
      } else if (lastActiveTime) {
        // Accumulate active time since last activity update
        const activeDuration = now.getTime() - lastActiveTime.getTime();
        setActiveTimeMs(prev => prev + activeDuration);
        setLastActiveTime(now);
      }

      activityCount++;

      // Send heartbeat to server every 5 minutes to prove active session
      if (activityCount % 50 === 0) { // Roughly every 5 minutes with moderate activity
        sendHeartbeat();
      }
    };

    // Detect potential automation by monitoring event patterns
    let eventSequence: number[] = [];
    const checkForAutomation = () => {
      const now = Date.now();
      eventSequence.push(now);

      // Keep only events from last 10 seconds
      eventSequence = eventSequence.filter(time => now - time < 10000);

      // Flag potential automation if too many events in short time
      if (eventSequence.length > 20) {
        console.warn('Potential automation detected - too many events');
        // Could send alert to server here
      }
    };

    events.forEach(event => {
      document.addEventListener(event, updateActivity, true);
      document.addEventListener(event, checkForAutomation, true);
    });

    // Periodic heartbeat even without user activity (but less frequent)
    const heartbeatInterval = setInterval(() => {
      if (currentSession && !isIdle()) {
        sendHeartbeat();
      }
    }, 10 * 60 * 1000); // Every 10 minutes

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, updateActivity, true);
        document.removeEventListener(event, checkForAutomation, true);
      });
      clearInterval(heartbeatInterval);
    };
  }, [currentSession, lastActivity, wasIdle, lastActiveTime, activeTimeMs]);

  // Check for idle state every minute and update active time tracking
  useEffect(() => {
    if (!currentSession) return;

    const idleCheckInterval = setInterval(() => {
      const now = new Date();
      const timeSinceActivity = now.getTime() - lastActivity.getTime();
      const isCurrentlyIdle = timeSinceActivity > (30 * 60 * 1000); // 30 minutes

      // Show idle warnings at 15 and 25 minutes
      const minutesIdle = Math.floor(timeSinceActivity / (60 * 1000));
      if (minutesIdle === 15 || minutesIdle === 25) {
        notificationService.showIdleWarning(minutesIdle);
      }

      // Handle transition to idle state
      if (isCurrentlyIdle && !wasIdle && lastActiveTime) {
        // Add the final active period before becoming idle
        const finalActiveDuration = lastActivity.getTime() - lastActiveTime.getTime();
        setActiveTimeMs(prev => prev + finalActiveDuration);
        setLastActiveTime(null);
        setWasIdle(true);
      }
    }, 60 * 1000); // Check every minute

    return () => clearInterval(idleCheckInterval);
  }, [currentSession, lastActivity, wasIdle, lastActiveTime]);

  // Send heartbeat to server to prove active session
  const sendHeartbeat = async () => {
    if (!currentSession) return;

    try {
      await api.post('/sessions/heartbeat', {
        sessionId: currentSession.id,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.warn('Failed to send heartbeat:', error);
    }
  };

  // Check if user is considered idle (no activity for 30 minutes)
  const isIdle = () => {
    const now = new Date();
    const timeSinceActivity = now.getTime() - lastActivity.getTime();
    return timeSinceActivity > (30 * 60 * 1000); // 30 minutes
  };

  // Login function - starts a new work session
  const login = useCallback(async () => {
    if (!user) {
      (window as any).toast?.error?.('Please log in first') || console.log('Please log in first');
      return false;
    }

    if (currentSession) {
      (window as any).toast?.info?.('You are already clocked in') || console.log('You are already clocked in');
      return false;
    }

    setIsLoading(true);
    try {
      if (isOffline) {
        // Store action for when back online
        const pendingAction = {
          action: 'start' as const,
          timestamp: new Date(),
        };
        setPendingActions(prev => [...prev, pendingAction]);

        // Create local session for immediate UI feedback
        const localSession: WorkSession = {
          id: `local_${Date.now()}`,
          loginTime: new Date().toISOString(),
          isActive: true,
        };
        setCurrentSession(localSession);
        setLastActivity(new Date());
        setLastActiveTime(new Date());
        setWasIdle(false);
        setActiveTimeMs(0);

        (window as any).toast?.warning?.('Clocked in offline - will sync when online') || console.log('Clocked in offline - will sync when online');
        return true;
      } else {
        // Try to capture client-side context (geo + screen)
        let clientGeo: any = null;
        try {
          clientGeo = await new Promise((resolve) => {
            if (!('geolocation' in navigator)) return resolve(null);
            const timeoutId = setTimeout(() => resolve(null), 3000);
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                clearTimeout(timeoutId);
                resolve({
                  latitude: pos.coords.latitude,
                  longitude: pos.coords.longitude,
                  accuracy: pos.coords.accuracy,
                  timestamp: pos.timestamp,
                });
              },
              () => {
                clearTimeout(timeoutId);
                resolve(null);
              },
              { enableHighAccuracy: false, timeout: 2500, maximumAge: 60000 }
            );
          });
        } catch {}

        const response = await api.post('/sessions/start', {
          client: {
            geo: clientGeo,
            screen: {
              width: window.screen?.width || null,
              height: window.screen?.height || null,
              pixelRatio: (window as any).devicePixelRatio || 1,
            },
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            locale: navigator.language,
          }
        });
        const newSession = response.session;

        // Initialize session state
        setCurrentSession(newSession);
        setLastActivity(new Date());
        setLastActiveTime(new Date());
        setWasIdle(false);
        setActiveTimeMs(0);

        (window as any).toast?.success?.('Successfully clocked in') || console.log('Successfully clocked in');
        return true;
      }
    } catch (error: any) {
      console.error('Clock in error:', error);
      const errorMessage = error.response?.data?.error || 'Failed to clock in';
      (window as any).toast?.error?.(errorMessage) || console.log(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user, currentSession, isOffline]);

  // Logout function - ends the current work session
  const logout = useCallback(async () => {
    if (!currentSession) {
      (window as any).toast?.info?.('You are not currently clocked in') || console.log('You are not currently clocked in');
      return false;
    }

    setIsLoading(true);
    try {
      if (isOffline) {
        // Store action for when back online
        const pendingAction = {
          action: 'end' as const,
          timestamp: new Date(),
        };
        setPendingActions(prev => [...prev, pendingAction]);

        // Clear local session for immediate UI feedback
        setCurrentSession(null);
        setLastActivity(new Date());
        setLastActiveTime(null);
        setWasIdle(false);
        setActiveTimeMs(0);

        (window as any).toast?.warning?.('Clocked out offline - will sync when online') || console.log('Clocked out offline - will sync when online');
        return true;
      } else {
        await api.post('/sessions/end');

        // Clear the current session since it's now ended
        setCurrentSession(null);
        setLastActivity(new Date());
        setLastActiveTime(null);
        setWasIdle(false);
        setActiveTimeMs(0);

        (window as any).toast?.success?.('Successfully clocked out') || console.log('Successfully clocked out');
        return true;
      }
    } catch (error: any) {
      console.error('Clock out error:', error);
      const errorMessage = error.response?.data?.error || 'Failed to clock out';
      (window as any).toast?.error?.(errorMessage) || console.log(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [currentSession, activeTimeMs, isOffline]);

  // Get active working time in a readable format
  const getSessionDuration = () => {
    if (!currentSession) return null;

    const now = new Date();
    let totalActiveMs = activeTimeMs;

    // Add current active period if not idle
    if (lastActiveTime && !isIdle()) {
      totalActiveMs += now.getTime() - lastActiveTime.getTime();
    }

    const durationSeconds = Math.floor(totalActiveMs / 1000);
    const hours = Math.floor(durationSeconds / 3600);
    const minutes = Math.floor((durationSeconds % 3600) / 60);
    const seconds = durationSeconds % 60;

    return { hours, minutes, seconds, totalMinutes: Math.floor(totalActiveMs / (1000 * 60)), totalMs: totalActiveMs };
  };

  // Check if session should be auto-logged out due to inactivity
  const shouldAutoLogout = () => {
    return currentSession && isIdle();
  };

  // Auto logout if idle for too long  
  useEffect(() => {
    if (!currentSession || isLoading) return;
    
    let isActive = true;
    
    const checkIdleLogout = async () => {
      if (!isActive || !currentSession || isLoading) return;
      
      const now = new Date();
      const timeSinceActivity = now.getTime() - lastActivity.getTime();
      
      // Only auto-logout if idle for extended period (2 hours)
      const shouldForceLogout = timeSinceActivity > (2 * 60 * 60 * 1000); // 2 hours
      
      if (shouldForceLogout && isActive) {
        console.log('Auto-logout due to extended inactivity');
        // Show notification before logging out
        notificationService.showSessionAutoLogout();
        try {
          await logout();
        } catch (error) {
          console.error('Auto-logout failed:', error);
        }
      }
    };
    
    // Check every 5 minutes
    const interval = setInterval(checkIdleLogout, 5 * 60 * 1000);
    
    return () => {
      isActive = false;
      clearInterval(interval);
    };
  }, [currentSession, isLoading]);

  // Load pending actions from localStorage on mount
  useEffect(() => {
    if (user) {
      const stored = localStorage.getItem(`workSession_pending_${user.id}`);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setPendingActions(parsed);
        } catch (error) {
          console.warn('Failed to parse stored pending actions:', error);
        }
      }
    }
  }, [user]);

  // Save pending actions to localStorage
  useEffect(() => {
    if (user && pendingActions.length > 0) {
      localStorage.setItem(`workSession_pending_${user.id}`, JSON.stringify(pendingActions));
    } else if (user) {
      localStorage.removeItem(`workSession_pending_${user.id}`);
    }
  }, [pendingActions, user]);

  // Live timer updates for UI
  useEffect(() => {
    if (!currentSession) return;

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000); // Update every second

    return () => clearInterval(timer);
  }, [currentSession]);

  // Sync pending actions when back online
  const syncPendingActions = useCallback(async () => {
    if (pendingActions.length === 0 || isOffline) return;

    for (const pending of pendingActions) {
      try {
        if (pending.action === 'start') {
          await api.post('/sessions/start');
        } else if (pending.action === 'end') {
          await api.post('/sessions/end');
        }
      } catch (error) {
        console.warn(`Failed to sync pending action ${pending.action}:`, error);
        // Keep the action in pending if it fails
        return;
      }
    }

    // Clear pending actions after successful sync
    setPendingActions([]);
  }, [pendingActions, isOffline]);

  // Offline/online detection
  useEffect(() => {
    const handleOnline = async () => {
      setIsOffline(false);
      // Show notification when back online
      notificationService.showOnlineSync();
      // Sync pending actions when back online
      await syncPendingActions();
    };

    const handleOffline = () => {
      setIsOffline(true);
      // Show notification when going offline
      notificationService.showOfflineWarning();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncPendingActions]);

  return {
    currentSession,
    isLoggedIn: !!currentSession,
    isLoading,
    login,
    logout,
    getSessionDuration,
    isIdle: isIdle(),
    shouldAutoLogout: shouldAutoLogout(),
    lastActivity,
    checkActiveSession,
    currentTime,
    isOffline,
    pendingActionsCount: pendingActions.length,
    syncPendingActions,
    hasSessionConflict,
  };
};
