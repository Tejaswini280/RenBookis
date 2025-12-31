import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Card } from './Card';
import { useServiceWorker } from '../../hooks/useServiceWorker';

interface OfflineIndicatorProps {
  className?: string;
  showDetails?: boolean;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  className = '',
  showDetails = false
}) => {
  const {
    isOnline,
    isSupported,
    offlineReady,
    updateAvailable,
    update,
    isInstalling
  } = useServiceWorker();

  if (!isSupported) {
    return null; // Don't show anything if service worker is not supported
  }

  const handleRetryConnection = () => {
    window.location.reload();
  };

  const handleUpdate = () => {
    update();
  };

  if (isOnline) {
    // Online - show update available if applicable
    if (updateAvailable) {
      return (
        <Card className={`border-blue-200 bg-blue-50 dark:bg-blue-900/20 ${className}`}>
          <div className="p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                  Update Available
                </span>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleUpdate}
                disabled={isInstalling}
                className="text-xs"
              >
                {isInstalling ? 'Updating...' : 'Update'}
              </Button>
            </div>
            <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
              A new version is ready. Refresh to get the latest features.
            </p>
          </div>
        </Card>
      );
    }

    if (offlineReady && showDetails) {
      return (
        <Badge variant="success" >
          <Wifi className="h-3 w-3" />
          Online
        </Badge>
      );
    }

    return null;
  }

  // Offline - show offline indicator
  return (
    <Card className={`border-orange-200 bg-orange-50 dark:bg-orange-900/20 ${className}`}>
      <div className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 text-orange-600" />
            <div>
              <span className="text-sm font-medium text-orange-800 dark:text-orange-200">
                You're Offline
              </span>
              {offlineReady && (
                <p className="text-xs text-orange-600 dark:text-orange-300 mt-1">
                  Limited functionality available
                </p>
              )}
            </div>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleRetryConnection}
            className="text-xs"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Retry
          </Button>
        </div>

        {showDetails && (
          <div className="mt-2 text-xs text-orange-600 dark:text-orange-300">
            <p>• Some features may be unavailable</p>
            <p>• Data may be outdated</p>
            {!offlineReady && <p>• No offline cache available</p>}
          </div>
        )}
      </div>
    </Card>
  );
};

// Compact version for header/status bar
export const OfflineStatusBadge: React.FC = () => {
  const { isOnline, offlineReady, isSupported } = useServiceWorker();

  if (!isSupported) return null;

  if (isOnline) {
    return (
      <Badge variant="success" >
        <Wifi className="h-3 w-3" />
        Online
      </Badge>
    );
  }

  return (
    <Badge variant={offlineReady ? "warning" : "danger"} >
      <WifiOff className="h-3 w-3" />
      Offline
      {offlineReady && " (Cached)"}
    </Badge>
  );
};

// Hook for programmatic offline status checking
export const useOfflineStatus = () => {
  const { isOnline, offlineReady, isSupported } = useServiceWorker();

  return {
    isOnline,
    isOffline: !isOnline,
    offlineReady,
    isSupported
  };
};
