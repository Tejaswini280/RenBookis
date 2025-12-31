import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  Settings,
  ExternalLink,
  RefreshCw,
  Zap
} from 'lucide-react';

interface Integration {
  id?: string;
  name: string;
  description: string;
  provider: string;
  category: string;
  status: 'active' | 'inactive' | 'error' | 'pending';
  lastSyncAt?: string;
  icon?: string;
  version?: string;
  createdAt?: string;
  updatedAt?: string;
  isConnected?: boolean;
}

interface IntegrationCardProps {
  integration: Integration;
  onConnect: (provider: string) => void;
  onDisconnect: (integrationId: string) => void;
  onConfigure: (integrationId: string) => void;
  onSync: (integrationId: string) => void;
  connectionError?: { message: string; timestamp: Date; retryCount: number };
  syncProgress?: number;
  onRetry?: (integrationId: string) => void;
}

export const IntegrationCard: React.FC<IntegrationCardProps> = ({
  integration,
  onConnect,
  onDisconnect,
  onConfigure,
  onSync,
  connectionError,
  syncProgress,
  onRetry
}) => {
  const getStatusIcon = () => {
    switch (integration.status) {
      case 'active':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'inactive':
        return <XCircle className="h-5 w-5 text-gray-400" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      case 'pending':
        return <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />;
      default:
        return <XCircle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusBadge = () => {
    switch (integration.status) {
      case 'active':
        return <Badge variant="success">Active</Badge>;
      case 'inactive':
        return <Badge variant="secondary">Not Connected</Badge>;
      case 'error':
        return <Badge variant="danger">Error</Badge>;
      case 'pending':
        return <Badge variant="primary">Pending...</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const formatLastSync = (lastSyncAt?: string) => {
    if (!lastSyncAt) return 'Never';
    const date = new Date(lastSyncAt);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
              {integration.icon === 'github' && <Code className="h-6 w-6" />}
              {integration.icon === 'slack' && <Zap className="h-6 w-6" />}
              {integration.icon === 'jira' && <Settings className="h-6 w-6" />}
              {!integration.icon && <Settings className="h-6 w-6" />}
            </div>
            <div>
              <CardTitle className="text-lg">{integration.name}</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {integration.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStatusIcon()}
            {getStatusBadge()}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          {/* Category and Features */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Badge variant="secondary">{integration.category}</Badge>
              {integration.lastSyncAt && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Last sync: {formatLastSync(integration.lastSyncAt)}
                </span>
              )}
            </div>

            {integration.version && (
              <div className="flex flex-wrap gap-1">
                <Badge variant="secondary" >
                  v{integration.version}
                </Badge>
              </div>
            )}
          </div>

          {/* Error Display and Retry */}
          {connectionError && (
            <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-800 dark:text-red-200">
                      Connection Error
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                      {connectionError.message}
                    </p>
                    <p className="text-xs text-red-500 dark:text-red-300 mt-1">
                      Attempt {connectionError.retryCount}/3 • {connectionError.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                {onRetry && connectionError.retryCount < 3 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onRetry(integration.id)}
                    className="text-red-600 border-red-300 hover:bg-red-50"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Retry
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Sync Progress */}
          {syncProgress !== undefined && syncProgress > 0 && syncProgress < 100 && (
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600 dark:text-gray-400">Syncing...</span>
                <span className="text-xs text-gray-600 dark:text-gray-400">{syncProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${syncProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2">
              {integration.endpoints && (
                <Button variant="ghost" size="sm">
                  <ExternalLink className="h-4 w-4 mr-1" />
                  API Docs
                </Button>
              )}

              {integration.status === 'active' && integration.id && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSync(integration.id)}
                  disabled={integration.status === 'pending' || !integration.id}
                >
                  <RefreshCw className={`h-4 w-4 mr-1 ${integration.status === 'pending' || !integration.id ? 'animate-spin' : ''}`} />
                  Sync
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {integration.status === 'active' && integration.id ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onConfigure(integration.id)}
                    disabled={!integration.id}
                  >
                    <Settings className="h-4 w-4 mr-1" />
                    Configure
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onDisconnect(integration.id)}
                    className="text-red-600 hover:text-red-800"
                    disabled={!integration.id}
                  >
                    Disconnect
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => onConnect(integration.provider)}
                  disabled={integration.status === 'pending' || !integration.id}
                >
                  <Zap className="h-4 w-4 mr-1" />
                  Connect
                </Button>
              )}
            </div>
          </div>

        </div>
      </CardContent>
    </Card>
  );
};
