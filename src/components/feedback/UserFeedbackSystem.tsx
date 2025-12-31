import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import { Switch } from '../ui/Switch';
import {
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  Star,
  Settings,
  Layout,
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Target,
  Save,
  Share,
  Download,
  Eye
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface FeedbackItem {
  id: string;
  type: 'bug' | 'feature' | 'improvement' | 'general';
  title: string;
  description: string;
  rating: number;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  votes: number;
  tags: string[];
}

interface DashboardPreference {
  id: string;
  name: string;
  widgets: string[];
  layout: 'grid' | 'masonry' | 'list';
  theme: 'light' | 'dark' | 'auto';
  refreshInterval: number;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface Widget {
  id: string;
  name: string;
  category: 'finance' | 'hr' | 'operations' | 'analytics';
  icon: React.ReactNode;
  description: string;
  enabled: boolean;
  position: { x: number; y: number; w: number; h: number };
}

export const UserFeedbackSystem: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'feedback' | 'customization' | 'preferences'>('customization');
  const [feedbackFormOpen, setFeedbackFormOpen] = useState(false);
  const [newFeedback, setNewFeedback] = useState({
    type: 'general' as FeedbackItem['type'],
    title: '',
    description: '',
    rating: 5
  });

  const [dashboardPreferences, setDashboardPreferences] = useState<DashboardPreference>({
    id: 'default',
    name: 'My Dashboard',
    widgets: ['revenue', 'expenses', 'employees', 'projects'],
    layout: 'grid',
    theme: 'auto',
    refreshInterval: 300,
    isPublic: false,
    createdAt: new Date(),
    updatedAt: new Date()
  });

  // Mock feedback data
  const feedbackItems: FeedbackItem[] = useMemo(() => [
    {
      id: '1',
      type: 'feature',
      title: 'Add dark mode toggle',
      description: 'Would love to have a dark mode option for better visibility at night.',
      rating: 4,
      status: 'resolved',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      userId: 'user1',
      votes: 12,
      tags: ['ui', 'ux', 'theme']
    },
    {
      id: '2',
      type: 'bug',
      title: 'Dashboard loading slow',
      description: 'The dashboard takes too long to load when there are many expenses.',
      rating: 2,
      status: 'in-progress',
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      userId: 'user2',
      votes: 8,
      tags: ['performance', 'dashboard']
    },
    {
      id: '3',
      type: 'improvement',
      title: 'Better mobile experience',
      description: 'Mobile app needs better responsiveness and touch interactions.',
      rating: 3,
      status: 'open',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      userId: 'user3',
      votes: 15,
      tags: ['mobile', 'ux']
    }
  ], []);

  // Available widgets for customization
  const availableWidgets: Widget[] = useMemo(() => [
    {
      id: 'revenue',
      name: 'Revenue Overview',
      category: 'finance',
      icon: <DollarSign className="h-4 w-4" />,
      description: 'Monthly revenue trends and forecasts',
      enabled: dashboardPreferences.widgets.includes('revenue'),
      position: { x: 0, y: 0, w: 6, h: 4 }
    },
    {
      id: 'expenses',
      name: 'Expense Tracking',
      category: 'finance',
      icon: <BarChart3 className="h-4 w-4" />,
      description: 'Expense breakdown and analysis',
      enabled: dashboardPreferences.widgets.includes('expenses'),
      position: { x: 6, y: 0, w: 6, h: 4 }
    },
    {
      id: 'employees',
      name: 'Team Overview',
      category: 'hr',
      icon: <Users className="h-4 w-4" />,
      description: 'Employee count and activity',
      enabled: dashboardPreferences.widgets.includes('employees'),
      position: { x: 0, y: 4, w: 6, h: 3 }
    },
    {
      id: 'projects',
      name: 'Project Status',
      category: 'operations',
      icon: <Target className="h-4 w-4" />,
      description: 'Active projects and milestones',
      enabled: dashboardPreferences.widgets.includes('projects'),
      position: { x: 6, y: 4, w: 6, h: 3 }
    },
    {
      id: 'analytics',
      name: 'Analytics Insights',
      category: 'analytics',
      icon: <TrendingUp className="h-4 w-4" />,
      description: 'AI-powered business insights',
      enabled: dashboardPreferences.widgets.includes('analytics'),
      position: { x: 0, y: 7, w: 12, h: 5 }
    }
  ], [dashboardPreferences.widgets]);

  const handleSubmitFeedback = () => {
    if (!newFeedback.title.trim() || !newFeedback.description.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    // In a real app, this would send to an API
    // console.log('Submitting feedback:', newFeedback);

    toast({
      title: "Feedback Submitted",
      description: "Thank you for your feedback! We'll review it shortly.",
    });

    setNewFeedback({
      type: 'general',
      title: '',
      description: '',
      rating: 5
    });
    setFeedbackFormOpen(false);
  };

  const handleWidgetToggle = (widgetId: string) => {
    setDashboardPreferences(prev => ({
      ...prev,
      widgets: prev.widgets.includes(widgetId)
        ? prev.widgets.filter(id => id !== widgetId)
        : [...prev.widgets, widgetId]
    }));
  };

  const handleSavePreferences = () => {
    // In a real app, this would save to backend
    localStorage.setItem('dashboard-preferences', JSON.stringify(dashboardPreferences));

    toast({
      title: "Preferences Saved",
      description: "Your dashboard preferences have been saved successfully.",
    });
  };

  const handleVoteFeedback = (feedbackId: string, voteType: 'up' | 'down') => {
    // In a real app, this would update the vote count via API
    toast({
      title: "Vote Recorded",
      description: `You ${voteType}voted this feedback.`,
    });
  };

  const getStatusColor = (status: FeedbackItem['status']) => {
    switch (status) {
      case 'open':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'in-progress':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'resolved':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'closed':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getCategoryIcon = (category: Widget['category']) => {
    switch (category) {
      case 'finance':
        return <DollarSign className="h-4 w-4 text-green-500" />;
      case 'hr':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'operations':
        return <Target className="h-4 w-4 text-purple-500" />;
      case 'analytics':
        return <BarChart3 className="h-4 w-4 text-orange-500" />;
      default:
        return <BarChart3 className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Settings className="h-6 w-6 text-blue-500" />
            User Feedback & Customization
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Customize your experience and share feedback
          </p>
        </div>
        <Dialog open={feedbackFormOpen} onOpenChange={setFeedbackFormOpen}>
          <DialogTrigger asChild>
            <Button>
              <MessageSquare className="h-4 w-4 mr-2" />
              Give Feedback
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Share Your Feedback</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Type</label>
                <Select
                  value={newFeedback.type}
                  onValueChange={(value) => setNewFeedback(prev => ({ ...prev, type: value as FeedbackItem['type'] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General Feedback</SelectItem>
                    <SelectItem value="bug">Bug Report</SelectItem>
                    <SelectItem value="feature">Feature Request</SelectItem>
                    <SelectItem value="improvement">Improvement</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Title</label>
                <Input
                  placeholder="Brief description of your feedback"
                  value={newFeedback.title}
                  onChange={(e) => setNewFeedback(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Description</label>
                <Textarea
                  placeholder="Provide more details about your feedback"
                  value={newFeedback.description}
                  onChange={(e) => setNewFeedback(prev => ({ ...prev, description: e.target.value }))}
                  rows={4}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Rating</label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setNewFeedback(prev => ({ ...prev, rating: star }))}
                      className="focus:outline-none"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= newFeedback.rating
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setFeedbackFormOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmitFeedback}>
                  Submit Feedback
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
        <TabsList>
          <TabsTrigger value="customization">Dashboard Customization</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="feedback">Feedback History</TabsTrigger>
        </TabsList>

        <TabsContent value="customization" className="space-y-6">
          {/* Widget Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Available Widgets</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableWidgets.map((widget) => (
                  <div
                    key={widget.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${
                      widget.enabled
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                    }`}
                    onClick={() => handleWidgetToggle(widget.id)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {widget.icon}
                        <span className="font-medium">{widget.name}</span>
                      </div>
                      <Switch checked={widget.enabled} onCheckedChange={() => handleWidgetToggle(widget.id)} />
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {widget.description}
                    </p>
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(widget.category)}
                      <Badge variant="secondary" className="text-xs capitalize">
                        {widget.category}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Layout Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Dashboard Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-12 gap-4 min-h-96 p-4 border rounded-lg bg-gray-50 dark:bg-gray-900/50">
                {availableWidgets
                  .filter(widget => widget.enabled)
                  .map((widget) => (
                    <div
                      key={widget.id}
                      className="bg-white dark:bg-gray-800 border rounded-lg p-4 shadow-sm"
                      style={{
                        gridColumn: `span ${widget.position.w}`,
                        gridRow: `span ${widget.position.h}`
                      }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        {widget.icon}
                        <span className="font-medium text-sm">{widget.name}</span>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Widget preview
                      </div>
                    </div>
                  ))}
                {availableWidgets.filter(widget => widget.enabled).length === 0 && (
                  <div className="col-span-12 flex items-center justify-center text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <Layout className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Select widgets above to customize your dashboard</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Layout & Theme</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Dashboard Layout</label>
                  <Select
                    value={dashboardPreferences.layout}
                    onValueChange={(value) => setDashboardPreferences(prev => ({ ...prev, layout: value as any }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="grid">Grid Layout</SelectItem>
                      <SelectItem value="masonry">Masonry Layout</SelectItem>
                      <SelectItem value="list">List Layout</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Theme</label>
                  <Select
                    value={dashboardPreferences.theme}
                    onValueChange={(value) => setDashboardPreferences(prev => ({ ...prev, theme: value as any }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="dark">Dark</SelectItem>
                      <SelectItem value="auto">Auto (System)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Auto-refresh Interval</label>
                  <Select
                    value={dashboardPreferences.refreshInterval.toString()}
                    onValueChange={(value) => setDashboardPreferences(prev => ({ ...prev, refreshInterval: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="60">Every minute</SelectItem>
                      <SelectItem value="300">Every 5 minutes</SelectItem>
                      <SelectItem value="900">Every 15 minutes</SelectItem>
                      <SelectItem value="3600">Every hour</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Public Dashboard</label>
                    <p className="text-xs text-gray-600 dark:text-gray-400">Allow others to view this dashboard</p>
                  </div>
                  <Switch
                    checked={dashboardPreferences.isPublic}
                    onCheckedChange={(checked) => setDashboardPreferences(prev => ({ ...prev, isPublic: checked }))}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleSavePreferences} className="w-full">
                  <Save className="h-4 w-4 mr-2" />
                  Save Preferences
                </Button>

                <Button variant="outline" className="w-full">
                  <Share className="h-4 w-4 mr-2" />
                  Share Dashboard
                </Button>

                <Button variant="outline" className="w-full">
                  <Download className="h-4 w-4 mr-2" />
                  Export Configuration
                </Button>

                <Button variant="outline" className="w-full">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview Dashboard
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="feedback" className="space-y-6">
          {/* Feedback Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-bold text-blue-600">{feedbackItems.length}</div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Feedback</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-bold text-green-600">
                  {feedbackItems.filter(f => f.status === 'resolved').length}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Resolved</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-bold text-yellow-600">
                  {feedbackItems.filter(f => f.status === 'in-progress').length}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">In Progress</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-bold text-purple-600">
                  {feedbackItems.reduce((sum, f) => sum + f.votes, 0)}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Votes</p>
              </CardContent>
            </Card>
          </div>

          {/* Feedback List */}
          <Card>
            <CardHeader>
              <CardTitle>Feedback History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {feedbackItems.map((feedback) => (
                  <div key={feedback.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="capitalize">
                            {feedback.type}
                          </Badge>
                          <Badge className={getStatusColor(feedback.status)}>
                            {feedback.status.replace('-', ' ')}
                          </Badge>
                        </div>
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">
                          {feedback.title}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= feedback.rating
                                  ? 'text-yellow-400 fill-current'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <p className="text-gray-600 dark:text-gray-400 mb-3">
                      {feedback.description}
                    </p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span>{feedback.createdAt.toLocaleDateString()}</span>
                        <span>{feedback.votes} votes</span>
                        {feedback.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleVoteFeedback(feedback.id, 'up')}
                        >
                          <ThumbsUp className="h-4 w-4 mr-1" />
                          Upvote
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleVoteFeedback(feedback.id, 'down')}
                        >
                          <ThumbsDown className="h-4 w-4 mr-1" />
                          Downvote
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
