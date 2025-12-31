import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, Clock, MapPin, Monitor, Smartphone, CheckCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../lib/api';
import { format } from 'date-fns';
import { toast } from '../../hooks/use-toast';

interface ConflictingSession {
  id: string;
  loginTime: string;
  deviceInfo?: {
    browser?: string;
    os?: string;
    device?: string;
  };
  geoLocation?: {
    city?: string;
    country?: string;
  };
}

interface SessionConflictResolverProps {
  isOpen: boolean;
  onClose: () => void;
  onResolved?: () => void;
}

export const SessionConflictResolver: React.FC<SessionConflictResolverProps> = ({
  isOpen,
  onClose,
  onResolved,
}) => {
  const { user } = useAuth();
  const [conflictingSessions, setConflictingSessions] = useState<ConflictingSession[]>([]);
  const [isLoading, setIsLoading] = useState(false); // list fetch state
  const [isResolving, setIsResolving] = useState(false); // action state for footer buttons
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [enableAction, setEnableAction] = useState(false);

  const loadConflictingSessionsCallback = useCallback(async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      // Get active sessions for the user
      const response = await api.get('/sessions/me?page=1&limit=10');
      const sessions = response.sessions || [];
      const activeSessions = sessions.filter((s: any) => s.isActive);

      if (activeSessions.length > 1) {
        setConflictingSessions(activeSessions);
      } else {
        // No conflicts, close the modal
        onClose();
        if (onResolved) onResolved();
      }
    } catch (error) {
      console.warn('Failed to load conflicting sessions:', error);
      toast('Failed to load session information', 'error');
      // Close on error to prevent infinite retries
      onClose();
    } finally {
      setIsLoading(false);
    }
  }, [user, onClose, onResolved]);

  useEffect(() => {
    if (isOpen) {
      loadConflictingSessionsCallback();
    }
  }, [isOpen, loadConflictingSessionsCallback]);

  // Debounce enabling the footer action to avoid rapid enable/disable flicker
  useEffect(() => {
    if (!selectedSessionId) {
      setEnableAction(false);
      return;
    }
    const t = setTimeout(() => setEnableAction(true), 150);
    return () => {
      clearTimeout(t);
      setEnableAction(false);
    };
  }, [selectedSessionId]);

  const handleKeepSession = async (sessionId: string) => {
    if (!user) return;

    try {
      setIsResolving(true);

      // End all other active sessions
      for (const session of conflictingSessions) {
        if (session.id !== sessionId) {
          try {
            await api.post('/sessions/end', { sessionId: session.id });
          } catch (error) {
            console.warn(`Failed to end session ${session.id}:`, error);
          }
        }
      }

      toast('Session conflicts resolved', 'success');
      onClose();
      if (onResolved) onResolved();
    } catch (error) {
      console.error('Failed to resolve session conflicts:', error);
      toast('Failed to resolve session conflicts', 'error');
    } finally {
      setIsResolving(false);
    }
  };

  const handleEndAllSessions = async () => {
    if (!user) return;

    try {
      setIsResolving(true);

      // End all active sessions
      for (const session of conflictingSessions) {
        try {
          await api.post('/sessions/end', { sessionId: session.id });
        } catch (error) {
          console.warn(`Failed to end session ${session.id}:`, error);
        }
      }

      toast('All sessions ended', 'success');
      onClose();
      if (onResolved) onResolved();
    } catch (error) {
      console.error('Failed to end all sessions:', error);
      toast('Failed to end sessions', 'error');
    } finally {
      setIsResolving(false);
    }
  };

  const formatDeviceInfo = (deviceInfo?: ConflictingSession['deviceInfo']) => {
    if (!deviceInfo) return 'Unknown Device';
    return `${deviceInfo.browser || 'Unknown'} on ${deviceInfo.os || 'Unknown'}`;
  };

  const formatLocation = (geoLocation?: ConflictingSession['geoLocation']) => {
    if (!geoLocation) return 'Unknown Location';
    const parts = [geoLocation.city, geoLocation.country].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'Unknown Location';
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Session Conflict Detected">
      <div className="space-y-6">
        <div className="flex items-start space-x-3">
          <AlertTriangle className="h-6 w-6 text-yellow-500 mt-0.5" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Multiple Active Sessions
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              You have {conflictingSessions.length} active work sessions. Please choose which session to keep or end all sessions.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {conflictingSessions.map((session) => (
            <Card key={session.id} className={`border-2 ${
              selectedSessionId === session.id
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : 'border-gray-200 dark:border-gray-700'
            }`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <Badge variant="success">Active</Badge>
                      {selectedSessionId === session.id && (
                        <Badge variant="primary">Selected</Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span>Started {format(new Date(session.loginTime), 'MMM d, HH:mm')}</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span>{formatLocation(session.geoLocation)}</span>
                      </div>

                      <div className="flex items-center space-x-2 col-span-1 md:col-span-2">
                        {session.deviceInfo?.device === 'Mobile' ? (
                          <Smartphone className="h-4 w-4 text-gray-400" />
                        ) : (
                          <Monitor className="h-4 w-4 text-gray-400" />
                        )}
                        <span>{formatDeviceInfo(session.deviceInfo)}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant={selectedSessionId === session.id ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => { if (selectedSessionId !== session.id) setSelectedSessionId(session.id); }}
                    disabled={isLoading || isResolving}
                  >
                    {selectedSessionId === session.id ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Keep This
                      </>
                    ) : (
                      'Select'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
          <Button
            variant="secondary"
            onClick={handleEndAllSessions}
            disabled={isResolving}
          >
            End All Sessions
          </Button>

          <div className="flex space-x-3">
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={isResolving}
            >
              Cancel
            </Button>

            <Button
              variant="primary"
              onClick={() => selectedSessionId && handleKeepSession(selectedSessionId)}
              disabled={!enableAction || isResolving}
            >
              {isResolving ? 'Resolving...' : 'Keep Selected Session'}
            </Button>
          </div>
        </div>

        <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-3 rounded">
          <strong>Note:</strong> Keeping a session will automatically end all other active sessions.
          This helps prevent time tracking conflicts and ensures accurate work hour reporting.
        </div>
      </div>
    </Modal>
  );
};
