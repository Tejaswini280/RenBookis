import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './useAuth';
import { config } from '../lib/config';

export interface RealtimeEvent {
  type: string;
  data: any;
  timestamp: Date;
}

export const useRealtime = () => {
  const { user } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Create socket connection
    const initSocket = () => {
      if (socketRef.current) return;

      const socket = io(config.apiBaseUrl.replace('/api', ''), {
        auth: {
          // Token handled via httpOnly cookie
        },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 10000,
      });

      socket.on('connect', async () => {
        console.log('🔌 Connected to realtime server');
        // Only authenticate if we have a user (should already be checked, but double-check)
        if (user) {
          // Authenticate with the server using JWT token from cookie
          try {
            const token = document.cookie
              .split('; ')
              .find(row => row.startsWith('rb_token='))
              ?.split('=')[1];

            if (token) {
              socket.emit('authenticate', token);
            } else {
              console.warn('🔌 Connected but no auth token found - disconnecting');
              socket.disconnect();
            }
          } catch (error) {
            console.error('🔌 Failed to authenticate WebSocket:', error);
            socket.disconnect();
          }
        } else {
          console.warn('🔌 Connected but no authenticated user - disconnecting');
          socket.disconnect();
        }
      });

      socket.on('disconnect', () => {
        console.log('🔌 Disconnected from realtime server');
      });

      socket.on('connect_error', (error) => {
        console.debug('🔌 Socket connection error:', error.message);
        // Socket.io will automatically retry with exponential backoff
        // No need to manually retry here
      });

      socketRef.current = socket;
    };

    initSocket();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [user]);

  const subscribe = useCallback((event: string, callback: (data: any) => void) => {
    if (!socketRef.current) return () => {};

    const wrappedCallback = (data: any) => {
      console.log(`📡 Received event: ${event}`, data);
      callback(data);
    };

    socketRef.current.on(event, wrappedCallback);

    // Return unsubscribe function
    return () => {
      if (socketRef.current) {
        socketRef.current.off(event, wrappedCallback);
      }
    };
  }, []);

  const emit = (event: string, data: any) => {
    if (socketRef.current) {
      socketRef.current.emit(event, data);
    }
  };

  return {
    subscribe,
    emit,
    isConnected: socketRef.current?.connected || false,
    socket: socketRef.current,
  };
};
