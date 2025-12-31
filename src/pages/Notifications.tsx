import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { Switch } from '../components/ui/Switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/Dialog.tsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table.tsx';
import { Alert, AlertDescription } from '../components/ui/Alert';
import {
  Bell,
  Mail,
  MessageSquare,
  Smartphone,
  Settings,
  Plus,
  Send,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Users,
  DollarSign,
  Calendar,
  BarChart3
} from 'lucide-react';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';

interface Notification {
  id: string;
  type: 'email' | 'in_app' | 'sms' | 'push';
  title: string;
  message: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
  recipient: string;
  createdAt: string;
  readAt?: string;
}

interface NotificationTemplate {
  id: string;
  name: string;
  type: 'email' | 'in_app' | 'sms';
  subject?: string;
  content: string;
  variables?: Record<string, string>;
  isActive: boolean;
}

interface NotificationPreferences {
  type: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
  frequency: string;
}

const Notifications: React.FC = () => {
  const [activeTab, setActiveTab] = useState('inbox');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);

  // Dialog states
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');

  // Form states
  const [templateForm, setTemplateForm] = useState({
    name: '',
    type: 'email',
    subject: '',
    content: '',
    variables: {}
  });

  const [sendForm, setSendForm] = useState({
    templateId: '',
    recipients: '',
    variables: {} as Record<string, string>
  });

  useEffect(() => {
    loadNotificationsData();
  }, [activeTab]);

  const loadNotificationsData = async () => {
    try {
      setLoading(true);

      if (activeTab === 'inbox') {
        const [notificationsRes, statsRes] = await Promise.all([
          api.get('/notifications?page=1&limit=50'),
          api.get('/notifications/stats')
        ]);
        setNotifications(notificationsRes.data.notifications);
        setStats(statsRes.data.stats);
      } else if (activeTab === 'templates') {
        const templatesRes = await api.get('/notifications/templates');
        setTemplates(templatesRes.data.templates);
      } else if (activeTab === 'preferences') {
        const preferencesRes = await api.get('/notifications/preferences');
        setPreferences(preferencesRes.data.preferences);
      }
    } catch (error: any) {
      console.error('Failed to load notifications data:', error);
      toast('Failed to load notifications data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === notificationId
            ? { ...notification, status: 'read', readAt: new Date().toISOString() }
            : notification
        )
      );
      toast('Notification marked as read', 'success');
    } catch (error: any) {
      console.error('Failed to mark notification as read:', error);
      toast('Failed to mark notification as read', 'error');
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    try {
      await api.delete(`/notifications/${notificationId}`);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      toast('Notification deleted successfully', 'success');
    } catch (error: any) {
      console.error('Failed to delete notification:', error);
      toast('Failed to delete notification', 'error');
    }
  };

  const handleCreateTemplate = async () => {
    try {
      await api.post('/notifications/templates', templateForm);
      await loadNotificationsData();
      setShowTemplateDialog(false);
      setTemplateForm({
        name: '',
        type: 'email',
        subject: '',
        content: '',
        variables: {}
      });
      toast('Notification template created successfully', 'success');
    } catch (error: any) {
      console.error('Failed to create template:', error);
      toast('Failed to create notification template', 'error');
    }
  };

  const handleSendTemplate = async () => {
    try {
      const recipients = sendForm.recipients.split(',').map(email => email.trim()).filter(Boolean);
      await api.post('/notifications/send-template', {
        templateId: sendForm.templateId,
        variables: sendForm.variables,
        recipients
      });
      setShowSendDialog(false);
      setSendForm({
        templateId: '',
        recipients: '',
        variables: {}
      });
      toast(`Notification sent to ${recipients.length} recipients`, 'success');
    } catch (error: any) {
      console.error('Failed to send template:', error);
      toast('Failed to send notification', 'error');
    }
  };

  const handleUpdatePreferences = async (updatedPreferences: NotificationPreferences[]) => {
    try {
      await api.patch('/notifications/preferences', { preferences: updatedPreferences }); 
      setPreferences(updatedPreferences);
      toast('Notification preferences updated successfully', 'success');
    } catch (error: any) {
      console.error('Failed to update preferences:', error);
      toast('Failed to update notification preferences', 'error');
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="h-4 w-4" />;
      case 'sms': return <MessageSquare className="h-4 w-4" />;
      case 'push': return <Smartphone className="h-4 w-4" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'normal': return 'bg-blue-100 text-blue-800';
      case 'low': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'read': return 'bg-green-100 text-green-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'delivered': return 'bg-purple-100 text-purple-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">Manage notifications, templates, and preferences</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowTemplateDialog(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Template
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowSendDialog(true)}
            leftIcon={<Send className="h-4 w-4" />}
          >
            Send Notification
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Inbox Tab */}
        <TabsContent value="inbox" className="space-y-6">
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total</CardTitle>
                  <Bell className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.total}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Unread</CardTitle>
                  <Eye className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.unread}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Sent Today</CardTitle>
                  <Send className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.sentToday}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Failed</CardTitle>
                  <XCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.failed}</div>
                </CardContent>
              </Card>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Recent Notifications</CardTitle>
              <CardDescription>Your latest notifications and messages</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`flex items-start space-x-4 p-4 border rounded-lg ${
                      notification.status === 'read' ? 'bg-gray-50' : 'bg-white border-blue-200'
                    }`}
                  >
                    <div className="flex-shrink-0">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-900">
                          {notification.title}
                        </p>
                        <div className="flex items-center space-x-2">
                          <Badge variant="secondary">
                            {notification.priority}
                          </Badge>
                          <Badge variant="secondary">
                            {notification.status}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex-shrink-0 flex space-x-2">
                      {notification.status !== 'read' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleMarkAsRead(notification.id)}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleDeleteNotification(notification.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No notifications found
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Templates</CardTitle>
              <CardDescription>Manage reusable notification templates</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell className="font-medium">{template.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {template.type}
                        </Badge>
                      </TableCell>
                      <TableCell>{template.subject}</TableCell>
                      <TableCell>
                        <Badge variant={template.isActive ? 'success' : 'secondary'}>
                          {template.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setSelectedTemplate(template.id);
                            setSendForm(prev => ({ ...prev, templateId: template.id }));
                            setShowSendDialog(true);
                          }}
                        >
                          <Send className="h-3 w-3 mr-1" />
                          Send
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Customize how and when you receive notifications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {preferences.map((pref, index) => (
                  <div key={pref.type} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-medium capitalize">
                        {pref.type.replace('_', ' ')} Notifications
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={pref.emailEnabled}
                          onChange={(checked: boolean) => {
                            const updated = [...preferences];
                            updated[index] = { ...pref, emailEnabled: checked };
                            handleUpdatePreferences(updated);
                          }}
                        />
                        <Label className="flex items-center space-x-2">
                          <Mail className="h-4 w-4" />
                          <span>Email</span>
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={pref.inAppEnabled}
                          onChange={(checked: boolean) => {
                            const updated = [...preferences];
                            updated[index] = { ...pref, inAppEnabled: checked };
                            handleUpdatePreferences(updated);
                          }}
                        />
                        <Label className="flex items-center space-x-2">
                          <Bell className="h-4 w-4" />
                          <span>In-App</span>
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={pref.inAppEnabled}
                          onChange={(checked: boolean) => {
                            const updated = [...preferences];
                            updated[index] = { ...pref, inAppEnabled: checked };
                            handleUpdatePreferences(updated);
                          }}
                        />
                        <Label className="flex items-center space-x-2">
                          <Bell className="h-4 w-4" />
                          <span>In-App</span>
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={pref.smsEnabled}
                          onChange={(checked: boolean) => {
                            const updated = [...preferences];
                            updated[index] = { ...pref, smsEnabled: checked };
                            handleUpdatePreferences(updated);
                          }}
                        />
                        <Label className="flex items-center space-x-2">
                          <MessageSquare className="h-4 w-4" />
                          <span>SMS</span>
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={pref.smsEnabled}
                          onChange={(checked: boolean) => {
                            const updated = [...preferences];
                            updated[index] = { ...pref, smsEnabled: checked };
                            handleUpdatePreferences(updated);
                          }}
                        />
                        <Label className="flex items-center space-x-2">
                          <MessageSquare className="h-4 w-4" />
                          <span>SMS</span>
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={pref.pushEnabled}
                          onChange={(checked: boolean) => {
                            const updated = [...preferences];
                            updated[index] = { ...pref, pushEnabled: checked };
                            handleUpdatePreferences(updated);
                          }}
                        />
                        <Label className="flex items-center space-x-2">
                          <Smartphone className="h-4 w-4" />
                          <span>Push</span>
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={pref.pushEnabled}
                          onChange={(checked: boolean) => {
                            const updated = [...preferences];
                            updated[index] = { ...pref, pushEnabled: checked };
                            handleUpdatePreferences(updated);
                          }}
                        />
                        <Label className="flex items-center space-x-2">
                          <Smartphone className="h-4 w-4" />
                          <span>Push</span>
                        </Label>
                      </div>
                    </div>

                    <div className="mt-4">
                      <Label htmlFor={`frequency-${pref.type}`}>Frequency</Label>
                      <Select
                        options={[
                          { value: 'immediate', label: 'Immediate' },
                          { value: 'daily', label: 'Daily Digest' },
                          { value: 'weekly', label: 'Weekly Summary' },
                          { value: 'never', label: 'Never' }
                        ]}
                        id={`frequency-${pref.type}-select`}
                        value={pref.frequency}
                        onValueChange={(value: string) => {
                          const updated = [...preferences];
                          updated[index] = { ...pref, frequency: value };
                          handleUpdatePreferences(updated);
                        }}
                      >
                      <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="immediate">Immediate</SelectItem>
                          <SelectItem value="daily">Daily Digest</SelectItem>
                          <SelectItem value="weekly">Weekly Summary</SelectItem>
                          <SelectItem value="never">Never</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Analytics</CardTitle>
              <CardDescription>Insights into your notification performance</CardDescription>
            </CardHeader>
            <CardContent>
              {stats && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  {stats.typeBreakdown.map((item: any) => (
                    <Card key={item.type}>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium capitalize">
                          {item.type} Notifications
                        </CardTitle>
                        {getNotificationIcon(item.type)}
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{item.count}</div>
                        <p className="text-xs text-muted-foreground">
                          {((item.count / stats.total) * 100).toFixed(1)}% of total
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              <Alert>
                <BarChart3 className="h-4 w-4" />
                <AlertDescription>
                  Advanced analytics features like delivery rates, open rates, and engagement metrics
                  will be available in future updates.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Template Dialog */}
      <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Notification Template</DialogTitle>
            <DialogDescription>
              Create a reusable template for notifications
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="template-name">Template Name</Label>
                <Input
                  id="template-name-input"
                  value={templateForm.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTemplateForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Expense Approved"
                />
              </div>
              <div>
                <Label htmlFor="template-type">Type</Label>
                  <Select options={[
                  { value: 'email', label: 'Email' },
                  { value: 'in_app', label: 'In-App' },
                  { value: 'sms', label: 'SMS' }
                ]}
                  id="template-type-select"
                  value={templateForm.type}
                  onValueChange={(value: string) => setTemplateForm(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger id="template-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="in_app">In-App</SelectItem>
                    <SelectItem value="sms">SMS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {(templateForm.type === 'email' || templateForm.type === 'in_app') && (
              <div>
                <Label htmlFor="template-subject">Subject</Label>
                <Input
                  id="template-subject-input"
                  value={templateForm.subject}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTemplateForm(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="Email subject or notification title"
                />
              </div>
            )}

            <div>
              <Label htmlFor="template-content">Content</Label>
              <Textarea
                id="template-content-textarea"
                value={templateForm.content}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setTemplateForm(prev => ({ ...prev, content: e.target.value }))}
                placeholder="Use {{variable}} for dynamic content"
                rows={8}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowTemplateDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateTemplate}>
                Create Template
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Send Template Dialog */}
      <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Notification</DialogTitle>
            <DialogDescription>
              Send a notification using a template
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="select-template">Select Template</Label>
              <Select
                options={[
                  { value: 'email', label: 'Email' },
                  { value: 'in_app', label: 'In-App' },
                  { value: 'sms', label: 'SMS' }
                ]}
                id="select-template-select"
                value={sendForm.templateId}
                onValueChange={(value: string) => setSendForm(prev => ({ ...prev, templateId: value }))}
              >
                <SelectTrigger id="select-template-select">
                  <SelectValue placeholder="Choose a template" />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="recipients">Recipients</Label>
              <Textarea
                id="recipients-textarea"
                value={sendForm.recipients}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setSendForm(prev => ({ ...prev, recipients: e.target.value }))}
                placeholder="email1@example.com, email2@example.com"
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowSendDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleSendTemplate}>
                Send Notification
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Notifications;
