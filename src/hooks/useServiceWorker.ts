import { useState, useEffect, useCallback } from 'react';

interface ServiceWorkerState {
  isSupported: boolean;
  isRegistered: boolean;
  isInstalling: boolean;
  isWaiting: boolean;
  isActive: boolean;
  updateAvailable: boolean;
  offlineReady: boolean;
  error: string | null;
}

interface CacheInfo {
  [cacheName: string]: {
    name: string;
    count: number;
    size: string;
  };
}

export const useServiceWorker = () => {
  const [state, setState] = useState<ServiceWorkerState>({
    isSupported: 'serviceWorker' in navigator,
    isRegistered: false,
    isInstalling: false,
    isWaiting: false,
    isActive: false,
    updateAvailable: false,
    offlineReady: false,
    error: null
  });

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [cacheInfo, setCacheInfo] = useState<CacheInfo>({});

  // Register service worker
  const register = useCallback(async () => {
    if (!state.isSupported) {
      setState(prev => ({ ...prev, error: 'Service Worker not supported' }));
      return;
    }

    try {
      setState(prev => ({ ...prev, isInstalling: true, error: null }));

      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('Service Worker registered:', registration);

      // Handle updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          setState(prev => ({ ...prev, isInstalling: true }));

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setState(prev => ({
                ...prev,
                updateAvailable: true,
                isInstalling: false,
                isWaiting: true
              }));
            } else if (newWorker.state === 'activated') {
              setState(prev => ({
                ...prev,
                isActive: true,
                isWaiting: false,
                offlineReady: true
              }));
            }
          });
        }
      });

      // Handle existing service worker
      if (registration.active) {
        setState(prev => ({
          ...prev,
          isActive: true,
          isRegistered: true,
          offlineReady: true
        }));
      }

      // Listen for controller change (service worker activated)
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });

      // Listen for messages from service worker
      navigator.serviceWorker.addEventListener('message', (event) => {
        const { type, data } = event.data;

        switch (type) {
          case 'ONLINE_STATUS':
            setIsOnline(data.online);
            break;
          default:
            console.log('Service Worker message:', type, data);
        }
      });

    } catch (error) {
      console.error('Service Worker registration failed:', error);
      setState(prev => ({
        ...prev,
        error: `Registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        isInstalling: false
      }));
    }
  }, [state.isSupported]);

  // Update service worker
  const update = useCallback(async () => {
    if (!navigator.serviceWorker.controller) return;

    // Send message to service worker to skip waiting
    navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
  }, []);

  // Unregister service worker
  const unregister = useCallback(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      await registration.unregister();
      setState(prev => ({
        ...prev,
        isRegistered: false,
        isActive: false,
        offlineReady: false
      }));
    }
  }, []);

  // Get cache information
  const getCacheInfo = useCallback(async () => {
    if (!navigator.serviceWorker.controller) return {};

    return new Promise<CacheInfo>((resolve) => {
      const messageChannel = new MessageChannel();

      messageChannel.port1.onmessage = (event) => {
        const { type, data } = event.data;
        if (type === 'CACHE_INFO') {
          setCacheInfo(data);
          resolve(data);
        }
      };

      navigator.serviceWorker.controller!.postMessage(
        { type: 'GET_CACHE_INFO' },
        [messageChannel.port2]
      );
    });
  }, []);

  // Clear cache
  const clearCache = useCallback(async () => {
    if (!navigator.serviceWorker.controller) return;

    return new Promise<void>((resolve) => {
      const messageChannel = new MessageChannel();

      messageChannel.port1.onmessage = (event) => {
        const { type } = event.data;
        if (type === 'CACHE_CLEARED') {
          setCacheInfo({});
          resolve();
        }
      };

      navigator.serviceWorker.controller!.postMessage(
        { type: 'CLEAR_CACHE' },
        [messageChannel.port2]
      );
    });
  }, []);

  // Listen for online/offline events
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Register service worker on mount
  useEffect(() => {
    if (state.isSupported && !state.isRegistered) {
      register();
    }
  }, [state.isSupported, state.isRegistered, register]);

  return {
    ...state,
    isOnline,
    cacheInfo,
    register,
    update,
    unregister,
    getCacheInfo,
    clearCache
  };
};
