// Service Worker registration and management utilities

interface ServiceWorkerConfig {
  onUpdate?: (registration: ServiceWorkerRegistration) => void;
  onSuccess?: (registration: ServiceWorkerRegistration) => void;
  onError?: (error: Error) => void;
}

export class ServiceWorkerManager {
  private registration: ServiceWorkerRegistration | null = null;
  private updateAvailable = false;

  async register(config: ServiceWorkerConfig = {}) {
    if ('serviceWorker' in navigator) {
      try {
        // Check if we should skip service worker in development
        if (process.env.NODE_ENV === 'development' && import.meta.env.VITE_ENABLE_SW === 'false') {
          console.log('Service Worker: Skipped in development');
          return;
        }

        this.registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/'
        });

        console.log('Service Worker: Registered successfully');

        // Handle updates
        this.registration.addEventListener('updatefound', () => {
          const newWorker = this.registration!.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                this.updateAvailable = true;
                config.onUpdate?.(this.registration!);
              }
            });
          }
        });

        // Handle controller change (new SW activated)
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (this.updateAvailable) {
            window.location.reload();
          }
        });

        // Listen for messages from SW
        navigator.serviceWorker.addEventListener('message', (event) => {
          if (event.data && event.data.type === 'UPDATE_AVAILABLE') {
            this.updateAvailable = true;
            config.onUpdate?.(this.registration!);
          }
        });

        config.onSuccess?.(this.registration);

      } catch (error) {
        console.error('Service Worker registration failed:', error);
        config.onError?.(error as Error);
      }
    } else {
      console.warn('Service Worker: Not supported in this browser');
    }
  }

  async update() {
    if (this.registration) {
      try {
        await this.registration.update();
        console.log('Service Worker: Updated successfully');
      } catch (error) {
        console.error('Service Worker update failed:', error);
      }
    }
  }

  async unregister() {
    if (this.registration) {
      try {
        await this.registration.unregister();
        this.registration = null;
        console.log('Service Worker: Unregistered successfully');
      } catch (error) {
        console.error('Service Worker unregistration failed:', error);
      }
    }
  }

  getRegistration() {
    return this.registration;
  }

  isUpdateAvailable() {
    return this.updateAvailable;
  }

  async skipWaiting() {
    if (this.registration && this.registration.waiting) {
      this.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  }

  async getVersion() {
    return new Promise<string>((resolve) => {
      if (navigator.serviceWorker.controller) {
        const messageChannel = new MessageChannel();
        messageChannel.port1.onmessage = (event) => {
          resolve(event.data.version);
        };
        navigator.serviceWorker.controller.postMessage(
          { type: 'GET_VERSION' },
          [messageChannel.port2]
        );
      } else {
        resolve('unknown');
      }
    });
  }

  async clearCache() {
    return new Promise<boolean>((resolve) => {
      if (navigator.serviceWorker.controller) {
        const messageChannel = new MessageChannel();
        messageChannel.port1.onmessage = (event) => {
          resolve(event.data.success);
        };
        navigator.serviceWorker.controller.postMessage(
          { type: 'CLEAR_CACHE' },
          [messageChannel.port2]
        );
      } else {
        resolve(false);
      }
    });
  }
}

// Singleton instance
export const swManager = new ServiceWorkerManager();

// Utility function to register SW with default config
export const registerServiceWorker = (config?: ServiceWorkerConfig) => {
  swManager.register({
    onUpdate: (registration) => {
      console.log('Service Worker: Update available');
      // Show update notification to user
      if (window.confirm('A new version is available. Reload to update?')) {
        swManager.skipWaiting();
      }
    },
    onSuccess: (registration) => {
      console.log('Service Worker: Ready for offline use');
    },
    onError: (error) => {
      console.error('Service Worker: Registration failed', error);
    },
    ...config
  });
};
