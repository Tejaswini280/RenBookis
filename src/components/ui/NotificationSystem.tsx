import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { setGlobalToastCallback } from '../../hooks/use-toast';

// Types
export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  duration?: number;
  timestamp: Date;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface NotificationContextType {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
  toast: (message: string, type?: NotificationType, duration?: number) => void;
}

// Create context
const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Hook to use notifications
export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

// Utility functions (moved outside component to avoid hooks rules violations)
const createNotificationUtils = (addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void) => ({
  success: (title: string, message?: string, duration?: number) => {
    addNotification({
      type: 'success',
      title,
      message,
      duration: duration || 5000,
    });
  },
  error: (title: string, message?: string, duration?: number) => {
    addNotification({
      type: 'error',
      title,
      message,
      duration: duration || 7000,
    });
  },
  warning: (title: string, message?: string, duration?: number) => {
    addNotification({
      type: 'warning',
      title,
      message,
      duration: duration || 6000,
    });
  },
  info: (title: string, message?: string, duration?: number) => {
    addNotification({
      type: 'info',
      title,
      message,
      duration: duration || 5000,
    });
  },
});

// Provider component
interface NotificationProviderProps {
  children: React.ReactNode;
  maxNotifications?: number;
}

export function NotificationProvider({ children, maxNotifications = 5 }: NotificationProviderProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp'>) => {
    const newNotification: Notification = {
      ...notification,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date()
    };

    setNotifications(prev => {
      const updated = [newNotification, ...prev];
      return updated.slice(0, maxNotifications);
    });

    if (notification.duration !== 0) {
      setTimeout(() => {
        removeNotification(newNotification.id);
      }, notification.duration || 5000);
    }
  }, [maxNotifications]);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  // Create toast function for global use
  const toast = useCallback((message: string, type: NotificationType = 'info', duration?: number) => {
    addNotification({
      type,
      title: message,
      duration: duration || (type === 'error' ? 7000 : 5000),
    });
  }, [addNotification]);

  // Set global toast callback
  useEffect(() => {
    setGlobalToastCallback(toast);
  }, [toast]);

  return (
    <NotificationContext.Provider value={{
      notifications,
      addNotification,
      removeNotification,
      clearAll,
      toast
    }}>
      {children}
      <NotificationContainer />
      {/* Expose utility functions globally for easy access */}
      {/* {(window as any).notify = notificationUtils;
      } */}
      <ToastContainer />
    </NotificationContext.Provider>
  );
}

// Container component
function NotificationContainer() {
  const { notifications, removeNotification, clearAll } = useNotifications();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      <AnimatePresence>
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onRemove={removeNotification}
          />
        ))}
      </AnimatePresence>
      
      {notifications.length > 1 && (
        <motion.button
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          onClick={clearAll}
          className="w-full px-3 py-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg shadow-sm hover:bg-gray-50 transition-colors"
        >
          Clear all notifications
        </motion.button>
      )}
    </div>
  );
}

// Individual notification item
interface NotificationItemProps {
  notification: Notification;
  onRemove: (id: string) => void;
}

function NotificationItem({ notification, onRemove }: NotificationItemProps) {
  const { type, title, message, action } = notification;

  const iconMap = {
    success: <CheckCircle className="h-5 w-5" />,
    error: <AlertCircle className="h-5 w-5" />,
    warning: <AlertTriangle className="h-5 w-5" />,
    info: <Info className="h-5 w-5" />
  };

  const bgColorMap = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200'
  };

  const textColorMap = {
    success: 'text-green-800',
    error: 'text-red-800',
    warning: 'text-yellow-800',
    info: 'text-blue-800'
  };

  const iconColorMap = {
    success: 'text-green-500',
    error: 'text-red-500',
    warning: 'text-yellow-500',
    info: 'text-blue-500'
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 300, scale: 0.8 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 300, scale: 0.8 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={`p-4 border rounded-lg shadow-lg ${bgColorMap[type]} ${textColorMap[type]}`}
    >
      <div className="flex items-start space-x-3">
        <div className={`flex-shrink-0 ${iconColorMap[type]}`}>
          {iconMap[type]}
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium">{title}</h4>
          {message && (
            <p className="mt-1 text-sm opacity-90">{message}</p>
          )}
          {action && (
            <button
              onClick={action.onClick}
              className="mt-2 text-sm font-medium underline hover:no-underline"
            >
              {action.label}
            </button>
          )}
        </div>
        
        <button
          onClick={() => onRemove(notification.id)}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Close notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
}

// Toast component for simpler notifications
interface ToastProps {
  type: NotificationType;
  message: string;
  duration?: number;
  onClose: () => void;
}

export function Toast({ type, message, duration = 3000, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const bgColorMap = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
    info: 'bg-blue-500'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-lg text-white shadow-lg ${bgColorMap[type]}`}
    >
      {message}
    </motion.div>
  );
}

// Hook for simple toast notifications
export const useToast = () => {
  const { addNotification } = useNotifications();
  
  return {
    success: (message: string, duration?: number) => 
      addNotification({ type: 'success', title: message, duration }),
    error: (message: string, duration?: number) => 
      addNotification({ type: 'error', title: message, duration }),
    warning: (message: string, duration?: number) => 
      addNotification({ type: 'warning', title: message, duration }),
    info: (message: string, duration?: number) => 
      addNotification({ type: 'info', title: message, duration }),
  };
};

// Toast container for managing multiple toasts
export function ToastContainer() {
  const [toasts, setToasts] = useState<Array<{ id: string; type: NotificationType; message: string; duration: number }>>([]);

  const addToast = useCallback((type: NotificationType, message: string, duration = 3000) => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, type, message, duration }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  // Expose addToast globally
  useEffect(() => {
    (window as any).toast = {
      success: (message: string, duration?: number) => addToast('success', message, duration),
      error: (message: string, duration?: number) => addToast('error', message, duration),
      warning: (message: string, duration?: number) => addToast('warning', message, duration),
      info: (message: string, duration?: number) => addToast('info', message, duration),
    };
  }, [addToast]);

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      <AnimatePresence>
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            type={toast.type}
            message={toast.message}
            duration={toast.duration}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

// Utility functions for easy access
export const notificationUtils = {
  success: (title: string, message?: string, duration?: number) => {
    if (typeof window !== 'undefined' && (window as any).notify) {
      (window as any).notify.success(title, message, duration);
    }
  },
  error: (title: string, message?: string, duration?: number) => {
    if (typeof window !== 'undefined' && (window as any).notify) {
      (window as any).notify.error(title, message, duration);
    }
  },
  warning: (title: string, message?: string, duration?: number) => {
    if (typeof window !== 'undefined' && (window as any).notify) {
      (window as any).notify.warning(title, message, duration);
    }
  },
  info: (title: string, message?: string, duration?: number) => {
    if (typeof window !== 'undefined' && (window as any).notify) {
      (window as any).notify.info(title, message, duration);
    }
  },
};
