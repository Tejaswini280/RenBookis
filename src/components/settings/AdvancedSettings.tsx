import React, { useState, useEffect } from 'react';
import { Settings, Save, RotateCcw, AlertTriangle, CheckCircle, Clock, Shield, Database, Bell, Globe } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';

export interface AdvancedSettingsConfig {
  // Security Settings
  security: {
    mfaRequired: boolean;
    sessionTimeoutMinutes: number;
    passwordMinLength: number;
    passwordRequireSpecialChars: boolean;
    maxLoginAttempts: number;
    lockoutDurationMinutes: number;
    ipWhitelist: string[];
    auditLogRetentionDays: number;
  };
  
  // Performance Settings
  performance: {
    cacheEnabled: boolean;
    cacheTtlMinutes: number;
    maxConcurrentUsers: number;
    autoBackupEnabled: boolean;
    backupFrequencyHours: number;
    compressionEnabled: boolean;
  };
  
  // Notification Settings
  notifications: {
    emailEnabled: boolean;
    smsEnabled: boolean;
    pushEnabled: boolean;
    digestFrequency: 'immediate' | 'hourly' | 'daily' | 'weekly';
    quietHoursStart: string;
    quietHoursEnd: string;
    notificationRetentionDays: number;
  };
  
  // Integration Settings
  integrations: {
    autoSyncEnabled: boolean;
    syncIntervalMinutes: number;
    webhookEnabled: boolean;
    webhookUrl: string;
    apiRateLimit: number;
    thirdPartyIntegrations: {
      slack: boolean;
      teams: boolean;
      zapier: boolean;
    };
  };
  
  // Data Management
  dataManagement: {
    dataRetentionDays: number;
    autoArchiveEnabled: boolean;
    archiveAfterDays: number;
    exportFormat: 'csv' | 'xlsx' | 'json';
    importValidation: boolean;
    duplicateDetection: boolean;
  };
}

interface AdvancedSettingsProps {
  config: AdvancedSettingsConfig;
  onSave: (config: AdvancedSettingsConfig) => Promise<void>;
  onReset: () => void;
  isLoading?: boolean;
}

const PRESET_CONFIGS = {
  development: {
    name: 'Development',
    description: 'Optimized for development and testing',
    config: {
      security: {
        mfaRequired: false,
        sessionTimeoutMinutes: 480,
        passwordMinLength: 6,
        passwordRequireSpecialChars: false,
        maxLoginAttempts: 10,
        lockoutDurationMinutes: 5,
        ipWhitelist: [],
        auditLogRetentionDays: 7,
      },
      performance: {
        cacheEnabled: false,
        cacheTtlMinutes: 5,
        maxConcurrentUsers: 10,
        autoBackupEnabled: false,
        backupFrequencyHours: 24,
        compressionEnabled: false,
      },
      notifications: {
        emailEnabled: false,
        smsEnabled: false,
        pushEnabled: false,
        digestFrequency: 'daily' as const,
        quietHoursStart: '22:00',
        quietHoursEnd: '08:00',
        notificationRetentionDays: 7,
      },
      integrations: {
        autoSyncEnabled: false,
        syncIntervalMinutes: 60,
        webhookEnabled: false,
        webhookUrl: '',
        apiRateLimit: 1000,
        thirdPartyIntegrations: {
          slack: false,
          teams: false,
          zapier: false,
        },
      },
      dataManagement: {
        dataRetentionDays: 30,
        autoArchiveEnabled: false,
        archiveAfterDays: 90,
        exportFormat: 'json' as const,
        importValidation: true,
        duplicateDetection: false,
      },
    },
  },
  production: {
    name: 'Production',
    description: 'Secure and optimized for production use',
    config: {
      security: {
        mfaRequired: true,
        sessionTimeoutMinutes: 60,
        passwordMinLength: 12,
        passwordRequireSpecialChars: true,
        maxLoginAttempts: 5,
        lockoutDurationMinutes: 30,
        ipWhitelist: [],
        auditLogRetentionDays: 365,
      },
      performance: {
        cacheEnabled: true,
        cacheTtlMinutes: 30,
        maxConcurrentUsers: 1000,
        autoBackupEnabled: true,
        backupFrequencyHours: 6,
        compressionEnabled: true,
      },
      notifications: {
        emailEnabled: true,
        smsEnabled: true,
        pushEnabled: true,
        digestFrequency: 'immediate' as const,
        quietHoursStart: '22:00',
        quietHoursEnd: '08:00',
        notificationRetentionDays: 90,
      },
      integrations: {
        autoSyncEnabled: true,
        syncIntervalMinutes: 15,
        webhookEnabled: true,
        webhookUrl: '',
        apiRateLimit: 100,
        thirdPartyIntegrations: {
          slack: true,
          teams: true,
          zapier: true,
        },
      },
      dataManagement: {
        dataRetentionDays: 2555, // 7 years
        autoArchiveEnabled: true,
        archiveAfterDays: 365,
        exportFormat: 'xlsx' as const,
        importValidation: true,
        duplicateDetection: true,
      },
    },
  },
  highSecurity: {
    name: 'High Security',
    description: 'Maximum security with strict policies',
    config: {
      security: {
        mfaRequired: true,
        sessionTimeoutMinutes: 30,
        passwordMinLength: 16,
        passwordRequireSpecialChars: true,
        maxLoginAttempts: 3,
        lockoutDurationMinutes: 60,
        ipWhitelist: [],
        auditLogRetentionDays: 2555,
      },
      performance: {
        cacheEnabled: false,
        cacheTtlMinutes: 1,
        maxConcurrentUsers: 100,
        autoBackupEnabled: true,
        backupFrequencyHours: 1,
        compressionEnabled: false,
      },
      notifications: {
        emailEnabled: true,
        smsEnabled: true,
        pushEnabled: true,
        digestFrequency: 'immediate' as const,
        quietHoursStart: '00:00',
        quietHoursEnd: '00:00',
        notificationRetentionDays: 2555,
      },
      integrations: {
        autoSyncEnabled: false,
        syncIntervalMinutes: 60,
        webhookEnabled: false,
        webhookUrl: '',
        apiRateLimit: 10,
        thirdPartyIntegrations: {
          slack: false,
          teams: false,
          zapier: false,
        },
      },
      dataManagement: {
        dataRetentionDays: 3650, // 10 years
        autoArchiveEnabled: true,
        archiveAfterDays: 180,
        exportFormat: 'csv' as const,
        importValidation: true,
        duplicateDetection: true,
      },
    },
  },
};

export const AdvancedSettings: React.FC<AdvancedSettingsProps> = ({
  config,
  onSave,
  onReset,
  isLoading = false,
}) => {
  const [currentConfig, setCurrentConfig] = useState<AdvancedSettingsConfig>(config);
  const [hasChanges, setHasChanges] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [selectedPreset, setSelectedPreset] = useState<string>('');

  useEffect(() => {
    setCurrentConfig(config);
  }, [config]);

  useEffect(() => {
    setHasChanges(JSON.stringify(currentConfig) !== JSON.stringify(config));
  }, [currentConfig, config]);

  const validateConfig = (): Record<string, string> => {
    const errors: Record<string, string> = {};

    // Security validation
    if (currentConfig.security.passwordMinLength < 6) {
      errors.passwordMinLength = 'Password minimum length must be at least 6 characters';
    }
    if (currentConfig.security.sessionTimeoutMinutes < 5) {
      errors.sessionTimeout = 'Session timeout must be at least 5 minutes';
    }
    if (currentConfig.security.maxLoginAttempts < 1) {
      errors.maxLoginAttempts = 'Maximum login attempts must be at least 1';
    }

    // Performance validation
    if (currentConfig.performance.cacheTtlMinutes < 1) {
      errors.cacheTtl = 'Cache TTL must be at least 1 minute';
    }
    if (currentConfig.performance.maxConcurrentUsers < 1) {
      errors.maxConcurrentUsers = 'Maximum concurrent users must be at least 1';
    }

    // Notification validation
    if (currentConfig.notifications.notificationRetentionDays < 1) {
      errors.notificationRetention = 'Notification retention must be at least 1 day';
    }

    // Integration validation
    if (currentConfig.integrations.webhookEnabled && !currentConfig.integrations.webhookUrl) {
      errors.webhookUrl = 'Webhook URL is required when webhooks are enabled';
    }
    if (currentConfig.integrations.syncIntervalMinutes < 1) {
      errors.syncInterval = 'Sync interval must be at least 1 minute';
    }

    // Data management validation
    if (currentConfig.dataManagement.dataRetentionDays < 1) {
      errors.dataRetention = 'Data retention must be at least 1 day';
    }

    return errors;
  };

  const handleSave = async () => {
    const errors = validateConfig();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    await onSave(currentConfig);
    setHasChanges(false);
  };

  const handlePresetChange = (presetName: string) => {
    if (presetName && PRESET_CONFIGS[presetName as keyof typeof PRESET_CONFIGS]) {
      const preset = PRESET_CONFIGS[presetName as keyof typeof PRESET_CONFIGS];
      setCurrentConfig(preset.config);
      setSelectedPreset(presetName);
    }
  };

  const updateConfig = (path: string, value: any) => {
    const keys = path.split('.');
    setCurrentConfig(prev => {
      const newConfig = { ...prev };
      let current: any = newConfig;
      
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      return newConfig;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Settings className="h-6 w-6 text-gray-400" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Advanced Settings</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Configure advanced system settings and security policies
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          {hasChanges && (
            <Badge variant="warning">
              <AlertTriangle className="h-3 w-3" />
              <span>Unsaved Changes</span>
            </Badge>
          )}
          
          <Button
            variant="secondary"
            size="sm"
            onClick={onReset}
            disabled={isLoading}
            leftIcon={<RotateCcw className="h-4 w-4" />}
          >
            Reset
          </Button>
          
          <Button
            size="sm"
            onClick={handleSave}
            isLoading={isLoading}
            disabled={!hasChanges}
            leftIcon={<Save className="h-4 w-4" />}
          >
            Save Changes
          </Button>
        </div>
      </div>

      {/* Configuration Presets */}
      <Card className="p-6">
        <h4 className="text-md font-semibold text-gray-900 mb-4">Configuration Presets</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(PRESET_CONFIGS).map(([key, preset]) => (
            <div
              key={key}
              className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                selectedPreset === key
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => handlePresetChange(key)}
            >
              <h5 className="font-medium text-gray-900 dark:text-gray-100">{preset.name}</h5>
              <p className="text-sm text-gray-600 mt-1">{preset.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Settings Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Security Settings */}
        <Card className="p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Shield className="h-5 w-5 text-red-500" />
            <h4 className="text-md font-semibold text-gray-900 dark:text-gray-100">Security</h4>
          </div>
          
          <div className="space-y-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={currentConfig.security.mfaRequired}
                onChange={(e) => updateConfig('security.mfaRequired', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Require Multi-Factor Authentication</span>
            </label>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Session Timeout (minutes)
              </label>
              <Input
                type="number"
                value={currentConfig.security.sessionTimeoutMinutes}
                onChange={(e) => updateConfig('security.sessionTimeoutMinutes', parseInt(e.target.value))}
                min={1}
                max={1440}
              />
              {validationErrors.sessionTimeout && (
                <p className="text-sm text-red-600 mt-1">{validationErrors.sessionTimeout}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password Minimum Length
              </label>
              <Input
                type="number"
                value={currentConfig.security.passwordMinLength}
                onChange={(e) => updateConfig('security.passwordMinLength', parseInt(e.target.value))}
                min={6}
                max={50}
              />
              {validationErrors.passwordMinLength && (
                <p className="text-sm text-red-600 mt-1">{validationErrors.passwordMinLength}</p>
              )}
            </div>
            
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={currentConfig.security.passwordRequireSpecialChars}
                onChange={(e) => updateConfig('security.passwordRequireSpecialChars', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Require Special Characters in Passwords</span>
            </label>
          </div>
        </Card>

        {/* Performance Settings */}
        <Card className="p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Database className="h-5 w-5 text-blue-500" />
            <h4 className="text-md font-semibold text-gray-900 dark:text-gray-100">Performance</h4>
          </div>
          
          <div className="space-y-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={currentConfig.performance.cacheEnabled}
                onChange={(e) => updateConfig('performance.cacheEnabled', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Enable Caching</span>
            </label>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cache TTL (minutes)
              </label>
              <Input
                type="number"
                value={currentConfig.performance.cacheTtlMinutes}
                onChange={(e) => updateConfig('performance.cacheTtlMinutes', parseInt(e.target.value))}
                min={1}
                max={1440}
              />
              {validationErrors.cacheTtl && (
                <p className="text-sm text-red-600 mt-1">{validationErrors.cacheTtl}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Maximum Concurrent Users
              </label>
              <Input
                type="number"
                value={currentConfig.performance.maxConcurrentUsers}
                onChange={(e) => updateConfig('performance.maxConcurrentUsers', parseInt(e.target.value))}
                min={1}
                max={10000}
              />
              {validationErrors.maxConcurrentUsers && (
                <p className="text-sm text-red-600 mt-1">{validationErrors.maxConcurrentUsers}</p>
              )}
            </div>
            
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={currentConfig.performance.autoBackupEnabled}
                onChange={(e) => updateConfig('performance.autoBackupEnabled', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Enable Automatic Backups</span>
            </label>
          </div>
        </Card>

        {/* Notification Settings */}
        <Card className="p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Bell className="h-5 w-5 text-green-500" />
            <h4 className="text-md font-semibold text-gray-900 dark:text-gray-100">Notifications</h4>
          </div>
          
          <div className="space-y-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={currentConfig.notifications.emailEnabled}
                onChange={(e) => updateConfig('notifications.emailEnabled', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Enable Email Notifications</span>
            </label>
            
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={currentConfig.notifications.smsEnabled}
                onChange={(e) => updateConfig('notifications.smsEnabled', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Enable SMS Notifications</span>
            </label>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Digest Frequency
              </label>
              <Select
                value={currentConfig.notifications.digestFrequency}
                onChange={(e) => updateConfig('notifications.digestFrequency', e.target.value)}
                options={[
                  { value: 'immediate', label: 'Immediate' },
                  { value: 'hourly', label: 'Hourly' },
                  { value: 'daily', label: 'Daily' },
                  { value: 'weekly', label: 'Weekly' },
                ]}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quiet Hours Start
                </label>
                <Input
                  type="time"
                  value={currentConfig.notifications.quietHoursStart}
                  onChange={(e) => updateConfig('notifications.quietHoursStart', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quiet Hours End
                </label>
                <Input
                  type="time"
                  value={currentConfig.notifications.quietHoursEnd}
                  onChange={(e) => updateConfig('notifications.quietHoursEnd', e.target.value)}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Integration Settings */}
        <Card className="p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Globe className="h-5 w-5 text-purple-500" />
            <h4 className="text-md font-semibold text-gray-900 dark:text-gray-100">Integrations</h4>
          </div>
          
          <div className="space-y-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={currentConfig.integrations.autoSyncEnabled}
                onChange={(e) => updateConfig('integrations.autoSyncEnabled', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Enable Auto-Sync</span>
            </label>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sync Interval (minutes)
              </label>
              <Input
                type="number"
                value={currentConfig.integrations.syncIntervalMinutes}
                onChange={(e) => updateConfig('integrations.syncIntervalMinutes', parseInt(e.target.value))}
                min={1}
                max={1440}
              />
              {validationErrors.syncInterval && (
                <p className="text-sm text-red-600 mt-1">{validationErrors.syncInterval}</p>
              )}
            </div>
            
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={currentConfig.integrations.webhookEnabled}
                onChange={(e) => updateConfig('integrations.webhookEnabled', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Enable Webhooks</span>
            </label>
            
            {currentConfig.integrations.webhookEnabled && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Webhook URL
                </label>
                <Input
                  type="url"
                  value={currentConfig.integrations.webhookUrl}
                  onChange={(e) => updateConfig('integrations.webhookUrl', e.target.value)}
                  placeholder="https://your-webhook-url.com"
                />
                {validationErrors.webhookUrl && (
                  <p className="text-sm text-red-600 mt-1">{validationErrors.webhookUrl}</p>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Validation Summary */}
      {Object.keys(validationErrors).length > 0 && (
        <Card className="p-4 border-red-200 bg-red-50">
          <div className="flex items-center space-x-2 mb-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <h4 className="text-md font-semibold text-red-900">Validation Errors</h4>
          </div>
          <ul className="text-sm text-red-700 space-y-1">
            {Object.values(validationErrors).map((error, index) => (
              <li key={index}>• {error}</li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};
