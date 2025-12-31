import React, { useState, useEffect, useCallback } from 'react';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import {
  Calendar,
  Briefcase,
  DollarSign,
  Target,
  GraduationCap,
  FileText,
  FolderOpen,
  User,
  Settings,
  Zap,
  Heart,
  Star,
  TrendingUp,
  Award,
  Clock,
  MapPin,
  Users,
  Plus,
  Search,
  RefreshCw,
  Pin,
  MessageSquare,
  ThumbsUp,
  MoreHorizontal
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/Tabs';
import { Input } from './ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/Select';
// Avatar component not available, using div instead
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';
import { subscribeTimeline } from '../lib/realtime';

interface TimelineEvent {
  id: string;
  eventType: string;
  title: string;
  description?: string;
  category: string;
  eventData?: any;
  eventDate: string;
  isImportant: boolean;
  tags: string[];
  createdBy?: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
}

interface TimelineCategory {
  value: string;
  label: string;
  icon: string;
  color: string;
}

interface TimelineEventType {
  value: string;
  label: string;
  category: string;
}

interface EmployeeTimelineProps {
  employeeId: string;
  employeeName: string;
  employeeAvatar?: string;
  canEdit?: boolean;
}

const iconMap = {
  Briefcase,
  DollarSign,
  Calendar,
  Target,
  GraduationCap,
  FileText,
  FolderOpen,
  User,
  Settings,
  Zap,
  Heart,
  Star,
  TrendingUp,
  Award,
  Clock,
  MapPin,
  Users
};

const getEventIcon = (eventType: string) => {
  const iconMappings: Record<string, React.ComponentType<any>> = {
    HIRED: Briefcase,
    TERMINATED: Briefcase,
    RESIGNED: Briefcase,
    PROMOTED: TrendingUp,
    DEMOTED: TrendingUp,
    TRANSFERRED: MapPin,
    ROLE_CHANGE: Briefcase,
    SALARY_CHANGE: DollarSign,
    BONUS: DollarSign,
    RAISE: TrendingUp,
    PAY_CUT: TrendingUp,
    BENEFIT_CHANGE: Heart,
    LEAVE_REQUESTED: Calendar,
    LEAVE_APPROVED: Calendar,
    LEAVE_STARTED: Calendar,
    LEAVE_ENDED: Calendar,
    SICK_LEAVE: Heart,
    VACATION: Calendar,
    PERFORMANCE_REVIEW: Target,
    GOAL_SET: Target,
    GOAL_ACHIEVED: Star,
    AWARD_RECEIVED: Award,
    TRAINING_COMPLETED: GraduationCap,
    CERTIFICATION_EARNED: Award,
    DOCUMENT_UPLOADED: FileText,
    CONTRACT_SIGNED: FileText,
    PROJECT_ASSIGNED: FolderOpen,
    PROJECT_COMPLETED: FolderOpen,
    TASK_COMPLETED: FolderOpen,
    ADDRESS_CHANGE: MapPin,
    EMERGENCY_CONTACT_UPDATE: User,
    PROFILE_UPDATED: User,
    NOTE_ADDED: MessageSquare,
    ANNOUNCEMENT: Zap,
    SYSTEM_EVENT: Settings
  };

  return iconMappings[eventType] || Zap;
};

const getCategoryColor = (category: string) => {
  const colors: Record<string, string> = {
    EMPLOYMENT: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    COMPENSATION: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    LEAVE: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300',
    PERFORMANCE: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
    TRAINING: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-300',
    DOCUMENTS: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-300',
    PROJECTS: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-300',
    PERSONAL: 'bg-pink-100 text-pink-800 dark:bg-pink-900/20 dark:text-pink-300',
    ADMINISTRATIVE: 'bg-slate-100 text-slate-800 dark:bg-slate-900/20 dark:text-slate-300',
    SYSTEM: 'bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300'
  };

  return colors[category] || 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-300';
};

const EmployeeTimeline: React.FC<EmployeeTimelineProps> = ({
  employeeId,
  employeeName,
  employeeAvatar,
  canEdit = true
}) => {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [categories, setCategories] = useState<{
    categories: TimelineCategory[];
    eventTypes: TimelineEventType[];
  }>({ categories: [], eventTypes: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterEventType, setFilterEventType] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [pagination, setPagination] = useState({
    total: 0,
    limit: 50,
    offset: 0,
    hasMore: false
  });

  const loadTimeline = useCallback(async (reset = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (!reset) {
        if (activeTab !== 'all') params.append('category', activeTab);
        if (searchTerm) params.append('search', searchTerm);
        if (filterCategory) params.append('category', filterCategory);
        if (filterEventType) params.append('eventType', filterEventType);
      }

      params.append('limit', pagination.limit.toString());
      params.append('offset', reset ? '0' : pagination.offset.toString());

      const response = await api.get(`/employees/timeline/${employeeId}?${params}`);
      setEvents(reset ? response.events : [...events, ...response.events]);
      setPagination(response.pagination);
    } catch (error) {
      console.warn('Failed to load timeline:', error);
      toast('Failed to load timeline', 'error');
    } finally {
      setLoading(false);
    }
  }, [employeeId, activeTab, searchTerm, filterCategory, filterEventType, pagination.limit, pagination.offset, events]);

  const loadCategories = useCallback(async () => {
    try {
      const response = await api.get('/employees/timeline/categories');
      setCategories(response);
    } catch (error) {
      console.warn('Failed to load categories:', error);
    }
  }, []);

  useEffect(() => {
    loadCategories();
    loadTimeline(true);
  }, [loadCategories, loadTimeline]);

  useEffect(() => {
    loadTimeline(true);
  }, [activeTab, filterCategory, filterEventType]);

  // WebSocket subscription for real-time timeline updates
  useEffect(() => {
    const handleTimelineEventCreated = (event: any) => {
      // Only update if the event is for this employee
      if (event.employeeId === employeeId) {
        setEvents(prev => [event, ...prev]);
        toast(`New Timeline Event: ${event.title}`);
      }
    };

    const handleTimelineEventUpdated = (event: any) => {
      if (event.employeeId === employeeId) {
        setEvents(prev => prev.map(e => e.id === event.id ? event : e));
      }
    };

    const handleTimelineEventDeleted = (eventId: string) => {
      setEvents(prev => prev.filter(e => e.id !== eventId));
    };

    const unsubscribe = subscribeTimeline(
      handleTimelineEventCreated,
      handleTimelineEventUpdated,
      handleTimelineEventDeleted
    );

    return unsubscribe;
  }, [employeeId]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setFilterCategory(value === 'all' ? '' : value);
  };

  const handleLoadMore = () => {
    setPagination(prev => ({
      ...prev,
      offset: prev.offset + prev.limit
    }));
    loadTimeline();
  };

  const filteredEvents = events.filter(event => {
    if (activeTab !== 'all' && event.category !== activeTab) return false;
    if (searchTerm && !event.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !event.description?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                {employeeAvatar ? (
                  <img src={employeeAvatar} alt={employeeName} className="w-10 h-10 rounded-full" />
                ) : (
                  <span className="text-lg font-medium text-blue-600">
                    {employeeName.split(' ').map(n => n[0]).join('')}
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {employeeName}'s Timeline
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Complete history of events, achievements, and milestones
                </p>
              </div>
            </div>
            {canEdit && (
              <Button onClick={() => setShowCreateModal(true)} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                Add Event
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Filters and Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search timeline..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={filterEventType}
              onValueChange={setFilterEventType}
              options={[
                { value: '', label: 'All Types' },
                ...categories.eventTypes.map(type => ({ value: type.value, label: type.label }))
              ]}
              className="w-48"
              placeholder="Filter by type"
            />
            <Button
              variant="ghost"
              onClick={() => loadTimeline(true)}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Timeline Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="grid w-full grid-cols-6 lg:grid-cols-11">
          <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
          {categories.categories.map((category) => {
            const IconComponent = iconMap[category.icon as keyof typeof iconMap] || Zap;
            return (
              <TabsTrigger key={category.value} value={category.value} className="text-xs">
                <IconComponent className="h-3 w-3 mr-1" />
                {category.label.split(' ')[0]}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {loading && events.length === 0 ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredEvents.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Clock className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No timeline events found
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {activeTab === 'all'
                    ? "This employee's timeline will show here as events are added."
                    : `No ${activeTab.toLowerCase()} events found for this employee.`
                  }
                </p>
                {canEdit && (
                  <Button
                    onClick={() => setShowCreateModal(true)}
                    className="mt-4"
                    variant="ghost"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Event
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Timeline Events */}
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700"></div>

                {filteredEvents.map((event) => {
                  const EventIcon = getEventIcon(event.eventType);
                  const eventDate = parseISO(event.eventDate);
                  const timeAgo = formatDistanceToNow(eventDate, { addSuffix: true });

                  return (
                    <div key={event.id} className="relative flex items-start gap-4 mb-8">
                      {/* Timeline dot */}
                      <div className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center ${
                        event.isImportant
                          ? 'bg-yellow-100 dark:bg-yellow-900/20 border-2 border-yellow-400'
                          : 'bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600'
                      }`}>
                        <EventIcon className={`h-5 w-5 ${
                          event.isImportant
                            ? 'text-yellow-600'
                            : 'text-gray-600 dark:text-gray-400'
                        }`} />
                        {event.isImportant && (
                          <Star className="absolute -top-1 -right-1 h-3 w-3 text-yellow-500 fill-current" />
                        )}
                      </div>

                      {/* Event Card */}
                      <Card className={`flex-1 ${
                        event.isImportant
                          ? 'border-yellow-300 dark:border-yellow-600 shadow-lg'
                          : ''
                      }`}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                  {event.title}
                                </h3>
                                {event.isImportant && (
                                  <Badge variant="secondary" >
                                    <Pin className="h-3 w-3 mr-1" />
                                    Important
                                  </Badge>
                                )}
                                <Badge variant={getCategoryColor(event.category) as any}>
                                  {event.category}
                                </Badge>
                              </div>

                              {event.description && (
                                <p className="text-gray-600 dark:text-gray-400 mb-3">
                                  {event.description}
                                </p>
                              )}

                              {/* Event-specific data */}
                              {event.eventData && (
                                <div className="mb-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                                  {Object.entries(event.eventData).map(([key, value]) => (
                                    <div key={key} className="flex justify-between text-sm">
                                      <span className="font-medium">{key.replace(/([A-Z])/g, ' $1').toLowerCase()}:</span>
                                      <span>{String(value)}</span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Tags */}
                              {event.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mb-3">
                                  {event.tags.map((tag) => (
                                    <Badge key={tag} variant="secondary" >
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>

                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </div>

                          {/* Footer */}
                          <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                            <div className="flex items-center gap-4">
                              <span>{format(eventDate, 'PPP')}</span>
                              <span>({timeAgo})</span>
                              {event.createdBy && (
                                <span>by {event.createdBy.name}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Button variant="ghost" size="sm">
                                <ThumbsUp className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm">
                                <MessageSquare className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
              </div>

              {/* Load More */}
              {pagination.hasMore && (
                <div className="text-center">
                  <Button
                    onClick={handleLoadMore}
                    disabled={loading}
                    variant="ghost"
                  >
                    {loading ? (
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Plus className="h-4 w-4 mr-2" />
                    )}
                    Load More Events
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Event Modal Placeholder */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Add Timeline Event</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Event creation modal will be implemented in the next phase.
              </p>
              <Button onClick={() => setShowCreateModal(false)} className="w-full">
                Close
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default EmployeeTimeline;
