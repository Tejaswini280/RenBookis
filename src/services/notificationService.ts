// Browser notification service for idle warnings and session alerts
export class NotificationService {
  private permission: NotificationPermission = 'default';

  constructor() {
    this.checkPermission();
  }

  async checkPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return 'denied';
    }

    this.permission = Notification.permission;
    return this.permission;
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return 'denied';
    }

    try {
      this.permission = await Notification.requestPermission();
      return this.permission;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return 'denied';
    }
  }

  async showIdleWarning(minutesIdle: number): Promise<void> {
    if (this.permission !== 'granted') {
      return;
    }

    const notification = new Notification('Work Session Idle Warning', {
      body: `You have been idle for ${minutesIdle} minutes. Your session will auto-logout in ${30 - minutesIdle} minutes if no activity is detected.`,
      icon: '/favicon.ico',
      tag: 'idle-warning',
      requireInteraction: true,
      silent: false,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    // Auto-close after 10 seconds
    setTimeout(() => {
      notification.close();
    }, 10000);
  }

  async showSessionAutoLogout(): Promise<void> {
    if (this.permission !== 'granted') {
      return;
    }

    const notification = new Notification('Work Session Ended', {
      body: 'You have been automatically logged out due to extended inactivity.',
      icon: '/favicon.ico',
      tag: 'auto-logout',
      requireInteraction: true,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    // Auto-close after 15 seconds
    setTimeout(() => {
      notification.close();
    }, 15000);
  }

  async showOfflineWarning(): Promise<void> {
    if (this.permission !== 'granted') {
      return;
    }

    const notification = new Notification('Connection Lost', {
      body: 'You are currently offline. Work session actions will be synced when connection is restored.',
      icon: '/favicon.ico',
      tag: 'offline-warning',
      requireInteraction: false,
    });

    // Auto-close after 5 seconds
    setTimeout(() => {
      notification.close();
    }, 5000);
  }

  async showOnlineSync(): Promise<void> {
    if (this.permission !== 'granted') {
      return;
    }

    const notification = new Notification('Connection Restored', {
      body: 'Connection restored. Syncing pending work session actions...',
      icon: '/favicon.ico',
      tag: 'online-sync',
      requireInteraction: false,
    });

    // Auto-close after 3 seconds
    setTimeout(() => {
      notification.close();
    }, 3000);
  }

  async showSessionConflict(): Promise<void> {
    if (this.permission !== 'granted') {
      return;
    }

    const notification = new Notification('Session Conflict Detected', {
      body: 'Multiple active sessions detected. Please review your work sessions.',
      icon: '/favicon.ico',
      tag: 'session-conflict',
      requireInteraction: true,
    });

    notification.onclick = () => {
      // Navigate to work tracking page
      window.location.href = '/work-tracking';
      notification.close();
    };

    // Don't auto-close conflict notifications
  }

  // Close all notifications with a specific tag
  closeNotifications(tag: string): void {
    // This is a simplified approach - in a real implementation,
    // you'd need to track notification instances
    if ('serviceWorker' in navigator && 'getNotifications' in ServiceWorkerRegistration.prototype) {
      navigator.serviceWorker.getRegistration().then(registration => {
        if (registration) {
          registration.getNotifications({ tag }).then(notifications => {
            notifications.forEach(notification => notification.close());
          });
        }
      });
    }
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
