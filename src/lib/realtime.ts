import { io, type Socket } from 'socket.io-client';
import { config } from './config';
import { getAuthToken } from './session';

let socket: Socket | null = null;

export const getSocket = () => {
  if (!socket) {
    // For WebSocket connections, connect directly to the backend server
    // In development, this is localhost:4000, in production it would be the backend URL
    const wsUrl = config.isDevelopment 
      ? 'http://localhost:4000' 
      : config.apiBaseUrl.replace('/api', '');
  
    socket = io(wsUrl, {
      // Allow fallback to HTTP long-polling in environments where WebSocket is blocked (e.g., some CDNs)
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    });

    // Optional: basic connection diagnostics to help track realtime availability
    socket.on('connect_error', (err) => {
      console.warn('[realtime] connect_error:', err?.message || err);
    });
    socket.on('reconnect_attempt', (attempt) => {
      if (attempt % 5 === 0) console.log('[realtime] reconnect_attempt', attempt);
    });
    socket.on('connect', () => {
      console.log('[realtime] connected', socket?.id);
      try {
        const token = getAuthToken?.();
        if (token) socket?.emit('authenticate', token);
      } catch {}
    });
    socket.on('disconnect', (reason) => {
      console.log('[realtime] disconnected:', reason);
    });
  }
  return socket;
};

export const subscribeBilling = (
  onInvoiceCreated: (payload: any) => void,
  onInvoiceUpdated: (payload: any) => void,
  onBillUpdated: (payload: any) => void
) => {
  const s = getSocket();
  s.on('invoice:created', onInvoiceCreated);
  s.on('invoice:updated', onInvoiceUpdated);
  s.on('bill:updated', onBillUpdated);
  return () => {
    s.off('invoice:created', onInvoiceCreated);
    s.off('invoice:updated', onInvoiceUpdated);
    s.off('bill:updated', onBillUpdated);
  };
};

export const subscribeEmployees = (
  onEmployeeUpdated: (payload: any) => void,
  onLeaveCreated: (payload: any) => void,
  onLeaveUpdated: (payload: any) => void,
  onLeaveDeleted?: (payload: any) => void,
) => {
  const s = getSocket();
  s.on('employee:updated', onEmployeeUpdated);
  s.on('leave:created', onLeaveCreated);
  s.on('leave:updated', onLeaveUpdated);
  if (onLeaveDeleted) s.on('leave:deleted', onLeaveDeleted);
  return () => {
    s.off('employee:updated', onEmployeeUpdated);
    s.off('leave:created', onLeaveCreated);
    s.off('leave:updated', onLeaveUpdated);
    if (onLeaveDeleted) s.off('leave:deleted', onLeaveDeleted);
  };
};

export const subscribeProjects = (
  onProjectCreated: (payload: any) => void,
  onProjectUpdated: (payload: any) => void,
  onProjectDeleted: (payload: any) => void
) => {
  const s = getSocket();
  s.on('project:created', onProjectCreated);
  s.on('project:updated', onProjectUpdated);
  s.on('project:deleted', onProjectDeleted);
  return () => {
    s.off('project:created', onProjectCreated);
    s.off('project:updated', onProjectUpdated);
    s.off('project:deleted', onProjectDeleted);
  };
};

export const subscribeExpenses = (
  onExpenseCreated: (payload: any) => void,
  onExpenseUpdated: (payload: any) => void,
  onExpenseDeleted: (payload: any) => void
) => {
  const s = getSocket();
  s.on('expense:created', onExpenseCreated);
  s.on('expense:updated', onExpenseUpdated);
  s.on('expense:deleted', onExpenseDeleted);
  return () => {
    s.off('expense:created', onExpenseCreated);
    s.off('expense:updated', onExpenseUpdated);
    s.off('expense:deleted', onExpenseDeleted);
  };
};

export const subscribeTimeTracking = (
  onTimeCreated: (payload: any) => void,
  onTimeUpdated: (payload: any) => void,
  onTimeDeleted: (payload: any) => void
) => {
  const s = getSocket();
  s.on('time:created', onTimeCreated);
  s.on('time:updated', onTimeUpdated);
  s.on('time:deleted', onTimeDeleted);
  s.on('time:approved', onTimeUpdated);
  return () => {
    s.off('time:created', onTimeCreated);
    s.off('time:updated', onTimeUpdated);
    s.off('time:deleted', onTimeDeleted);
    s.off('time:approved', onTimeUpdated);
  };
};

export const subscribeTimeline = (
  onTimelineEventCreated: (payload: any) => void,
  onTimelineEventUpdated?: (payload: any) => void,
  onTimelineEventDeleted?: (payload: any) => void
) => {
  const s = getSocket();
  s.on('timeline:event:created', onTimelineEventCreated);
  if (onTimelineEventUpdated) s.on('timeline:event:updated', onTimelineEventUpdated);
  if (onTimelineEventDeleted) s.on('timeline:event:deleted', onTimelineEventDeleted);
  return () => {
    s.off('timeline:event:created', onTimelineEventCreated);
    if (onTimelineEventUpdated) s.off('timeline:event:updated', onTimelineEventUpdated);
    if (onTimelineEventDeleted) s.off('timeline:event:deleted', onTimelineEventDeleted);
  };
};


