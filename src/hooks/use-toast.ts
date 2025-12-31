import React, { useState, useCallback } from 'react';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

interface UseToastReturn {
  toasts: Toast[];
  toast: (message: string, type?: Toast['type'], duration?: number) => void;
  removeToast: (id: string) => void;
}

// Global toast function for convenience
let globalToastCallback: ((message: string, type?: Toast['type'], duration?: number) => void) | null = null;

export const setGlobalToastCallback = (callback: (message: string, type?: Toast['type'], duration?: number) => void) => {
  globalToastCallback = callback;
};

export const toast = (message: string, type?: Toast['type'], duration?: number) => {
  if (globalToastCallback) {
    globalToastCallback(message, type, duration);
  } else {
    console.warn('Toast callback not set. Make sure to call setGlobalToastCallback in your app.');
    console.log(`Toast: [${type || 'info'}] ${message}`);
  }
};

export const useToast = (): UseToastReturn => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: Toast['type'] = 'info', duration = 5000) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast: Toast = { id, message, type, duration };

    setToasts(prev => [...prev, newToast]);

    // Auto remove toast after duration
    if (duration > 0) {
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Register this instance's toast function globally
  React.useEffect(() => {
    setGlobalToastCallback(toast);
  }, [toast]);

  return { toasts, toast, removeToast };
};
