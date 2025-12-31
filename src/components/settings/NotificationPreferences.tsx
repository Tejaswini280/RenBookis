import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Switch } from '../ui/Switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Separator } from '../ui/Separator';
import {
  Bell,
  Mail,
  MessageSquare,
  Smartphone,
  Settings,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from '../../hooks/use-toast';

interface NotificationPreference {
  id?: string;
  notificationType: string;
  enabled: boolean;
  frequency: 'immediate' | 'hourly' | 'daily' | 'weekly' | 'never';
  channels: string[];
}

interface NotificationPreferencesProps {
  className?: string;
}

export const NotificationPreferences: React.FC<NotificationPreferencesProps> = ({ className }) => {
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const notificationTypes = [
    {
      type: 'expense_approval',
      name: 'Expense Approvals',
      description: 'Notifications when expenses need approval or are approved/rejected',
      icon: CheckCircle,
      category: 'Expenses'
    },
    {
      type: 'expense_submission',
      name: 'Expense Submissions',
      description: 'Notifications when new expenses are submitted',
      icon: AlertCircle,
      category: 'Expenses'
    },
    {
      type: 'budget_alerts',
      name: 'Budget Alerts',
      description: 'Notifications when budget limits are approached or exceeded',
      icon: AlertCircle,
      category: 'Budgets'
    },
    {
      type: 'weekly_reports',
      name: 'Weekly Reports',
      description: 'Weekly summary reports of company activity',
      icon: RefreshCw,
      category: 'Reports'
    },
    {
      type: 'invoice_due',
      name: 'Invoice Due Dates',
      description: 'Notifications for upcoming invoice due dates',
      icon: AlertCircle,
      category: 'Billing'
    },
    {
      type: 'payment_received',
      name: 'Payment Received',
      description: 'Notifications when payments are received',
      icon: CheckCircle,
      category: 'Billing'
    },
    {
      type: 'employee_updates',
      name: 'Employee Updates',
      description: 'Notifications about employee information changes',
      icon: AlertCircle,
      category: 'HR'
    },
    {
      type: 'system_alerts',
      name: 'System Alerts',
      description: 'Important system notifications and maintenance updates',
      icon: Settings,
      category: 'System'
    }
  ];

  const channels = [
    { id: 'email', name: 'Email', icon: Mail },
    { id: 'in_app', name: 'In-App', icon: Bell },
    { id: 'sms', name: 'SMS', icon: MessageSquare },
    { id: 'push', name: 'Push Notification', icon: Smartphone }
  ];

  const frequencies = [
    { value: 'immediate', label: 'Immediate' },
    { value: 'hourly', label: 'Hourly Digest' },
    { value: 'daily', label: 'Daily Digest' },
    { value: 'weekly', label: 'Weekly Digest' },
    { value: 'never', label: 'Never' }
  ];

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const response = await api.get('/notifications/preferences');
      setPreferences(response.preferences || []);
    } catch (error) {
      console.error('Failed to fetch notification preferences:', error);
      toast({
        title: 'Error',
        description: 'Failed to load notification preferences',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = (type: string, updates: Partial<NotificationPreference>) => {
    setPreferences(prev =>
      prev.map(pref =>
        pref.notificationType === type
          ? { ...pref, ...updates }
          : pref
      )
    );
    setHasChanges(true);
  };

  const toggleChannel = (type: string, channel: string) => {
    const preference = preferences.find(p => p.notificationType === type);
    if (!preference) return;

    const newChannels = preference.channels.includes(channel)
      ? preference.channels.filter(c => c !== channel)
      : [...preference.channels, channel];

    updatePreference(type, { channels: newChannels });
  };

  const savePreferences = async () => {
    setSaving(true);
    try {
      await api.put('/notifications/preferences', { preferences });
      setHasChanges(false);
      toast({
        title: 'Success',
        description: 'Notification preferences updated successfully',
      });
    } catch (error) {
      console.error('Failed to save notification preferences:', error);
      toast({
        title: 'Error',
        description: 'Failed to save notification preferences',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const getPreference = (type: string): NotificationPreference => {
    return preferences.find(p => p.notificationType === type) || {
      notificationType: type,
      enabled: true,
      frequency: 'immediate',
      channels: ['email', 'in_app']
    };
  };

  const groupByCategory = () => {
    const grouped: Record<string, typeof notificationTypes> = {};
    notificationTypes.forEach(type => {
      if (!grouped[type.category]) {
        grouped[type.category] = [];
      }
      grouped[type.category].push(type);
    });
    return grouped;
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center h-32">
          <RefreshCw className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const groupedTypes = groupByCategory();

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notification Preferences
        </CardTitle>
        <CardDescription>
          Customize how and when you receive notifications for different types of activities.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {Object.entries(groupedTypes).map(([category, types]) => (
          <div key={category}>
            <h3 className="text-lg font-semibold mb-4 text-gray-900">{category}</h3>
            <div className="space-y-4">
              {types.map((type) => {
                const preference = getPreference(type.type);
                const Icon = type.icon;

                return (
                  <div key={type.type} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3">
                        <Icon className="h-5 w-5 text-gray-500 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-gray-900">{type.name}</h4>
                          <p className="text-sm text-gray-600">{type.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge variant={preference.enabled ? 'default' : 'secondary'}>
                          {preference.enabled ? 'Enabled' : 'Disabled'}
                        </Badge>
                        <Switch
                          checked={preference.enabled}
                          onCheckedChange={(checked) =>
                            updatePreference(type.type, { enabled: checked })
                          }
                        />
                      </div>
                    </div>

                    {preference.enabled && (
                      <>
                        <Separator className="mb-3" />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Frequency */}
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                              Frequency
                            </label>
                            <Select
                              value={preference.frequency}
                              onValueChange={(value) =>
                                updatePreference(type.type, {
                                  frequency: value as NotificationPreference['frequency']
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {frequencies.map((freq) => (
                                  <SelectItem key={freq.value} value={freq.value}>
                                    {freq.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {/* Channels */}
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                              Notification Channels
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {channels.map((channel) => {
                                const ChannelIcon = channel.icon;
                                const isSelected = preference.channels.includes(channel.id);

                                return (
                                  <button
                                    key={channel.id}
                                    onClick={() => toggleChannel(type.type, channel.id)}
                                    className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm border transition-colors ${
                                      isSelected
                                        ? 'bg-blue-100 border-blue-300 text-blue-700'
                                        : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                                    }`}
                                  >
                                    <ChannelIcon className="h-3 w-3" />
                                    {channel.name}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Save Button */}
        {hasChanges && (
          <div className="flex justify-end pt-4 border-t">
            <Button
              onClick={savePreferences}
              disabled={saving}
              className="flex items-center gap-2"
            >
              {saving ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? 'Saving...' : 'Save Preferences'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
