import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { LoadingSpinner } from '../ui/Loading';
import {
  Plus,
  Edit,
  Users,
  Calendar,
  Clock,
  Target,
  AlertTriangle,
  CheckCircle,
  Play,
  ArrowRight,
  GitBranch,
  Settings,
  TrendingUp,
  Zap
} from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from '../../hooks/use-toast';

interface ProjectTask {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  startDate?: string;
  dueDate?: string;
  completedDate?: string;
  estimatedHours: number;
  actualHours: number;
  progress: number;
  assignedToId?: string;
  assignedTo?: {
    id: string;
    name: string;
  };
  notes?: string;
  templateTaskId?: string;
  dependencies: Array<{
    dependsOnId: string;
    dependencyType: string;
    lag: number;
  }>;
  dependents: Array<{
    taskId: string;
    dependencyType: string;
    lag: number;
  }>;
}

interface WorkflowRule {
  id: string;
  name: string;
  description?: string;
  trigger: string;
  isActive: boolean;
  priority: number;
}

interface CriticalPathAnalysis {
  projectId: string;
  criticalPath: string[];
  totalDuration: number;
  bottlenecks: Array<{
    taskId: string;
    taskName: string;
    duration: number;
    slack: number;
    isCritical: boolean;
  }>;
  recommendations: string[];
}

interface TaskManagementProps {
  projectId: string;
  projectName: string;
}

export const TaskManagement: React.FC<TaskManagementProps> = ({
  projectId,
  projectName
}) => {
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [workflowRules, setWorkflowRules] = useState<WorkflowRule[]>([]);
  const [criticalPath, setCriticalPath] = useState<CriticalPathAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [view, setView] = useState<'tasks' | 'workflows' | 'dependencies' | 'critical-path'>('tasks');

  useEffect(() => {
    loadTasks();
    loadWorkflowRules();
  }, [projectId]);

  const loadTasks = async () => {
    try {
      const response = await api.get(`/projects/${projectId}/tasks`);
      setTasks(response.data.tasks || []);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    }
  };

  const loadWorkflowRules = async () => {
    try {
      const response = await api.get(`/workflows/projects/${projectId}/rules`);
      setWorkflowRules(response.data.rules || []);
    } catch (error) {
      console.error('Failed to load workflow rules:', error);
    }
  };

  const loadCriticalPath = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/workflows/projects/${projectId}/critical-path`);
      setCriticalPath(response.data);
      setView('critical-path');
    } catch (error) {
      console.error('Failed to load critical path:', error);
      toast('Failed to calculate critical path', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const updateTaskStatus = async (taskId: string, status: ProjectTask['status']) => {
    try {
      await api.patch(`/projects/${projectId}/tasks/${taskId}`, { status });

      // Trigger workflow rules
      await api.post(`/workflows/projects/${projectId}/trigger/task_completed`, {
        context: { taskId, status }
      });

      loadTasks();
      toast('Task updated successfully', 'success');
    } catch (error) {
      console.error('Failed to update task:', error);
      toast('Failed to update task', 'error');
    }
  };

  const getStatusColor = (status: string): 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | undefined => {
    switch (status) {
      case 'completed': return 'success';
      case 'in_progress': return 'primary';
      case 'blocked': return 'danger';
      case 'pending': return 'secondary';
      default: return 'secondary';
    }
  };

  const getPriorityColor = (priority: string): 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | undefined => {
    switch (priority) {
      case 'low': return 'secondary';
      case 'critical': return 'danger';
      case 'high': return 'warning';
      case 'medium': return 'primary';
      default: return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'in_progress': return <Play className="h-4 w-4" />;
      case 'blocked': return <AlertTriangle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const canStartTask = (task: ProjectTask) => {
    // Check if all dependencies are completed
    return task.dependencies.every(dep => {
      const dependencyTask = tasks.find(t => t.id === dep.dependsOnId);
      return dependencyTask?.status === 'completed';
    });
  };

  const bottleneckTasks = criticalPath?.bottlenecks.filter(b => b.isCritical) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Task Management
              </CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Advanced workflow automation for <strong>{projectName}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setView('tasks')}
                variant={view === 'tasks' ? 'primary' : 'secondary'}
                size="sm"
              >
                Tasks
              </Button>
              <Button
                onClick={() => setView('workflows')}
                variant={view === 'workflows' ? 'primary' : 'secondary'}
                size="sm"
              >
                Workflows
              </Button>
              <Button
                onClick={() => setView('dependencies')}
                variant={view === 'dependencies' ? 'primary' : 'secondary'}
                size="sm"
              >
                Dependencies
              </Button>
              <Button
                onClick={loadCriticalPath}
                variant={view === 'critical-path' ? 'primary' : 'secondary'}
                size="sm"
                disabled={isLoading}
              >
                {isLoading ? <LoadingSpinner size="sm" /> : <TrendingUp className="h-4 w-4 mr-1" />}
                Critical Path
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Tasks View */}
      {view === 'tasks' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Project Tasks</CardTitle>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <div className="text-center py-8">
                <Target className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No Tasks Yet
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Create your first task to get started with project management.
                </p>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Task
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {tasks.map(task => (
                  <div key={task.id} className="p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`p-1 rounded ${getStatusColor(task.status)}`}>
                            {getStatusIcon(task.status)}
                          </div>
                          <h3 className="font-medium text-gray-900 dark:text-gray-100">
                            {task.name}
                          </h3>
                          <Badge variant={getPriorityColor(task.priority)}>
                            {task.priority}
                          </Badge>
                        </div>
                        {task.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            {task.description}
                          </p>
                        )}
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          {task.assignedTo && (
                            <div className="flex items-center gap-1">
                              <Users className="h-4 w-4" />
                              <span>{task.assignedTo.name}</span>
                            </div>
                          )}
                          {task.dueDate && (
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>Due {new Date(task.dueDate).toLocaleDateString()}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            <span>{task.estimatedHours}h estimated</span>
                          </div>
                          {task.dependencies.length > 0 && (
                            <div className="flex items-center gap-1">
                              <GitBranch className="h-4 w-4" />
                              <span>{task.dependencies.length} dependencies</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {task.status !== 'completed' && canStartTask(task) && (
                          <Button
                            onClick={() => updateTaskStatus(task.id, 'in_progress')}
                            size="sm"
                            variant="secondary"
                          >
                            <Play className="h-4 w-4 mr-1" />
                            Start
                          </Button>
                        )}
                        {task.status === 'in_progress' && (
                          <Button
                            onClick={() => updateTaskStatus(task.id, 'completed')}
                            size="sm"
                            variant="secondary"
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Complete
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    {task.status === 'in_progress' && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-gray-600 dark:text-gray-400">Progress</span>
                          <span className="text-sm text-gray-600 dark:text-gray-400">{task.progress}%</span>
                        </div>
                        <Progress value={task.progress} className="h-2" />
                      </div>
                    )}

                    {/* Dependencies */}
                    {task.dependencies.length > 0 && (
                      <div className="pt-3 border-t border-gray-200 dark:border-slate-600">
                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Depends on:</div>
                        <div className="flex flex-wrap gap-1">
                          {task.dependencies.map(dep => {
                            const depTask = tasks.find(t => t.id === dep.dependsOnId);
                            return (
                              <Badge key={dep.dependsOnId} variant="secondary" >
                                {depTask?.name || 'Unknown task'}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Workflows View */}
      {view === 'workflows' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-purple-600" />
                Workflow Automation
              </CardTitle>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Rule
              </Button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Automate task assignments and project workflows
            </p>
          </CardHeader>
          <CardContent>
            {workflowRules.length === 0 ? (
              <div className="text-center py-8">
                <Settings className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No Workflow Rules
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Create automated rules to streamline your project workflows.
                </p>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Rule
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {workflowRules.map(rule => (
                  <div key={rule.id} className="p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-gray-100">
                          {rule.name}
                        </h3>
                        {rule.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            {rule.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={rule.isActive ? 'success' : 'secondary'}>
                          {rule.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        <Badge variant="secondary">
                          {rule.trigger.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Priority: {rule.priority}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Dependencies View */}
      {view === 'dependencies' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-green-600" />
              Task Dependencies
            </CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Visualize and manage complex task relationships
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Dependency Graph Visualization */}
              <div className="border border-gray-200 dark:border-slate-600 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-4">
                  Dependency Network
                </h3>
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <GitBranch className="h-12 w-12 mx-auto mb-4" />
                  <p>Interactive dependency graph visualization</p>
                  <p className="text-sm">Coming soon with advanced visualization</p>
                </div>
              </div>

              {/* Dependency List */}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-4">
                  Dependency Relationships
                </h3>
                <div className="space-y-3">
                  {tasks
                    .filter(task => task.dependencies.length > 0)
                    .map(task => (
                      <div key={task.id} className="p-3 border border-gray-200 dark:border-slate-600 rounded-lg">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`p-1 rounded ${getStatusColor(task.status)}`}>
                            {getStatusIcon(task.status)}
                          </div>
                          <span className="font-medium text-gray-900 dark:text-gray-100">
                            {task.name}
                          </span>
                          <ArrowRight className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            depends on {task.dependencies.length} task{task.dependencies.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {task.dependencies.map(dep => {
                            const depTask = tasks.find(t => t.id === dep.dependsOnId);
                            return (
                            <Badge key={dep.dependsOnId} variant="secondary" >
                                {depTask?.name || 'Unknown'} ({dep.dependencyType.replace('_', ' ')})
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Critical Path View */}
      {view === 'critical-path' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-red-600" />
              Critical Path Analysis
            </CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Identify bottlenecks and optimize project timeline
            </p>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <LoadingSpinner />
                <span className="ml-2">Analyzing critical path...</span>
              </div>
            ) : criticalPath ? (
              <div className="space-y-6">
                {/* Critical Path Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                    <Clock className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {criticalPath.totalDuration.toFixed(1)}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Days Duration</div>
                  </div>

                  <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                    <Target className="h-8 w-8 mx-auto mb-2 text-green-600" />
                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {criticalPath.criticalPath.length}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Critical Tasks</div>
                  </div>

                  <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                    <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-orange-600" />
                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {bottleneckTasks.length}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Bottlenecks</div>
                  </div>

                  <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                    <Zap className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {criticalPath.recommendations.length}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Recommendations</div>
                  </div>
                </div>

                {/* Critical Path Tasks */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                    Critical Path Tasks
                  </h3>
                  <div className="space-y-3">
                    {criticalPath.criticalPath.map((taskId, index) => {
                      const task = tasks.find(t => t.id === taskId);
                      const bottleneck = criticalPath.bottlenecks.find(b => b.taskId === taskId);

                      return task ? (
                        <div key={taskId} className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center justify-center w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-full">
                                <span className="text-sm font-bold text-red-600">{index + 1}</span>
                              </div>
                              <div>
                                <h4 className="font-medium text-gray-900 dark:text-gray-100">
                                  {task.name}
                                </h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {task.description}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {bottleneck?.duration.toFixed(1)} days
                              </div>
                              <div className="text-xs text-gray-600 dark:text-gray-400">
                                Slack: {bottleneck?.slack.toFixed(1)} days
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <span>Status: <Badge variant={getStatusColor(task.status)}>{task.status}</Badge></span>
                            {task.assignedTo && <span>Assigned: {task.assignedTo.name}</span>}
                            {task.dueDate && <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
                          </div>
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>

                {/* Recommendations */}
                {criticalPath.recommendations.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                      AI Recommendations
                    </h3>
                    <div className="space-y-3">
                      {criticalPath.recommendations.map((recommendation, index) => (
                        <div key={index} className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                          <div className="flex items-start gap-3">
                            <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                            <p className="text-gray-900 dark:text-gray-100">{recommendation}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bottleneck Analysis */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                    Bottleneck Analysis
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {criticalPath.bottlenecks
                      .sort((a, b) => a.slack - b.slack)
                      .slice(0, 6)
                      .map(bottleneck => {
                        const task = tasks.find(t => t.id === bottleneck.taskId);
                        return task ? (
                          <div key={bottleneck.taskId} className={`p-4 border rounded-lg ${
                            bottleneck.isCritical
                              ? 'border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800'
                              : bottleneck.slack < 1
                              ? 'border-orange-200 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-800'
                              : 'border-gray-200 dark:border-slate-600'
                          }`}>
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium text-gray-900 dark:text-gray-100">
                                {bottleneck.taskName}
                              </h4>
                              {bottleneck.isCritical && (
                                <Badge variant="danger" >Critical</Badge>
                              )}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                              <div>Duration: {bottleneck.duration.toFixed(1)} days</div>
                              <div>Slack: {bottleneck.slack.toFixed(1)} days</div>
                              <div>Status: <Badge variant={getStatusColor(task.status)}>{task.status}</Badge></div>
                            </div>
                          </div>
                        ) : null;
                      })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <TrendingUp className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  Critical Path Not Calculated
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Run critical path analysis to identify bottlenecks and optimize your project timeline.
                </p>
                <Button onClick={loadCriticalPath} disabled={isLoading}>
                  {isLoading ? <LoadingSpinner size="sm" className="mr-2" /> : <TrendingUp className="h-4 w-4 mr-2" />}
                  Calculate Critical Path
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
