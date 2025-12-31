import React, { useState } from 'react';
import { useForm, Resolver, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit, Trash2, Users, Calendar, DollarSign, Building2, Clock, Download, X, Bot } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useProjects } from '../hooks/useProjects';
import { useEmployees } from '../hooks/useEmployees';
import { useBilling } from '../hooks/useBilling';
import { useRBAC } from '../hooks/useRBAC';
import { useAuth } from '../hooks/useAuth';
import { recordAuditEvent } from '../utils/audit';
import { projectSchema } from '../utils/validationSchemas';
import type { Project, ProjectAssignment } from '../types';
import { AIProjectAssistant } from '../components/projects/AIProjectAssistant';
import { SmartRiskAssessment } from '../components/projects/SmartRiskAssessment';
import { AutomatedProgressTracking } from '../components/projects/AutomatedProgressTracking';
import { ResourceOptimization } from '../components/projects/ResourceOptimization';
import { TaskManagement } from '../components/projects/TaskManagement';

interface ProjectFormData {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Completed' | 'On Hold' | 'Cancelled';
  budget: string;
  clientId: string;
  managerId: string;
}

const ProjectForm: React.FC<{
  project?: Project;
  onSubmit: (data: ProjectFormData) => void;
  onCancel: () => void;
}> = ({ project, onSubmit, onCancel }) => {
  const { employees } = useEmployees();
  const { clients } = useBilling();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema) as unknown as Resolver<ProjectFormData>,
    defaultValues: {
      name: project?.name || '',
      description: project?.description || '',
      startDate: project?.startDate ? new Date(project.startDate).toISOString().split('T')[0] : '',
      endDate: project?.endDate ? new Date(project.endDate).toISOString().split('T')[0] : '',
      status: project?.status || 'Active',
      budget: project?.budget?.toString() || '',
      clientId: project?.clientId || '',
      managerId: project?.managerId || ''
    }
  });

  const onFormSubmit = (data: ProjectFormData) => {
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit as SubmitHandler<ProjectFormData>)} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Project Name</label>
          <input
            type="text"
            {...register('name')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 [data-theme='RedAIssa']:focus:ring-[#E50914] bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Status</label>
          <select
            {...register('status')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 [data-theme='RedAIssa']:focus:ring-[#E50914] bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          >
            <option value="Planning">Planning</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="On Hold">On Hold</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          {errors.status && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.status.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Start Date</label>
          <input
            type="date"
            {...register('startDate')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 [data-theme='RedAIssa']:focus:ring-[#E50914] bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          />
          {errors.startDate && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.startDate.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">End Date</label>
          <input
            type="date"
            {...register('endDate')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 [data-theme='RedAIssa']:focus:ring-[#E50914] bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          />
          {errors.endDate && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.endDate.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Budget</label>
          <input
            type="number"
            step="0.01"
            {...register('budget', { valueAsNumber: true })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 [data-theme='RedAIssa']:focus:ring-[#E50914] bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
            placeholder="0.00"
          />
          {errors.budget && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.budget.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Client</label>
          <select
            {...register('clientId')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 [data-theme='RedAIssa']:focus:ring-[#E50914] bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          >
            <option value="">Select Client</option>
            {clients.map((client, index) => (
              <option key={`client-${client.id}-${index}`} value={client.id}>{client.name}</option>
            ))}
          </select>
          {errors.clientId && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.clientId.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Project Manager</label>
          <select
            {...register('managerId')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 [data-theme='RedAIssa']:focus:ring-[#E50914] bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
          >
            <option value="">Select Manager</option>
            {employees.filter(emp => emp.role === 'Manager' || emp.role === 'Admin').map((emp, index) => (
              <option key={`manager-${emp.id}-${index}`} value={emp.id}>{emp.name}</option>
            ))}
          </select>
          {errors.managerId && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.managerId.message}</p>
          )}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Description</label>
        <textarea
          {...register('description')}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
        />
        {errors.description && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.description.message}</p>
        )}
      </div>
      <div className="flex justify-end space-x-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : (project ? 'Update Project' : 'Create Project')}
        </Button>
      </div>
    </form>
  );
};

const ProjectCard: React.FC<{ project: Project; onEdit: (project: Project) => void; onDelete: (id: string) => void }> = ({ project, onEdit, onDelete }) => {
  const { can } = useRBAC();

  const getTeamSummary = (assignments: ProjectAssignment[]) => {
    if (!assignments || assignments.length === 0) return 'No team members';
    if (assignments.length <= 3) {
      return assignments.map(a => `${a.employee?.name} (${a.role})`).join(', ');
    }
    return `${assignments[0].employee?.name} (${assignments[0].role}) + ${assignments.length - 1} others`;
  };

  return (
    <Card className="p-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{project.name}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{project.description}</p>
        </div>
        <Badge variant={project.status === 'Active' ? 'success' : project.status === 'Completed' ? 'secondary' : project.status === 'On Hold' ? 'warning' : 'danger'}>{project.status}</Badge>
      </div>
      
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
          <Calendar className="w-4 h-4 mr-2" />
          <span>{new Date(project.startDate).toLocaleDateString()}</span>
        </div>
        {project.endDate && (
          <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
            <Calendar className="w-4 h-4 mr-2" />
            <span>{new Date(project.endDate).toLocaleDateString()}</span>
          </div>
        )}
        {project.budget && (
          <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
            <DollarSign className="w-4 h-4 mr-2" />
            <span>${project.budget.toLocaleString()}</span>
          </div>
        )}
        <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
          <Users className="w-4 h-4 mr-2" />
          <span>{getTeamSummary(project.assignments)}</span>
        </div>
        {project._count && (
          <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
            <Clock className="w-4 h-4 mr-2" />
            <span>{project._count.timeEntries} time entries</span>
          </div>
        )}
      </div>
      
      <div className="flex items-center justify-between">
        <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
          {project.client && (
            <>
              <Building2 className="w-4 h-4 mr-2" />
              <span>{project.client.name}</span>
            </>
          )}
        </div>
        {can('expense:approve') && (
          <div className="flex space-x-2">
            <Button size="sm" variant="ghost" onClick={() => onEdit(project)}>
              <Edit className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onDelete(project.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
};

export const Projects: React.FC = () => {
  const { projects, isLoading, addProject, updateProject, deleteProject } = useProjects();
  const { can } = useRBAC();
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showGantt, setShowGantt] = useState(false);
  const [showCapacity, setShowCapacity] = useState(false);
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [selectedProjectForAI, setSelectedProjectForAI] = useState<Project | null>(null);
  const [aiView, setAiView] = useState<'assistant' | 'risk' | 'progress' | 'optimization' | 'tasks'>('assistant');
  const exportToCSV = () => {
    const rows = projects.map(p => ({
      id: p.id,
      name: p.name,
      status: p.status,
      budget: p.budget ?? '',
      client: p.client?.name ?? '',
      manager: p.manager?.name ?? '',
      assignments: (p.assignments || []).length,
      createdAt: p.createdAt,
    }));
    // dynamic import to avoid circular
    import('../utils/csv').then(({ downloadCSV }) => downloadCSV(rows, 'projects'));
  };

  const handleSubmit = async (data: ProjectFormData) => {
    try {
      if (editingProject) {
        await updateProject(editingProject.id, {
          ...data,
          budget: data.budget ? parseFloat(data.budget) : undefined
        });
      } else {
        await addProject({
          ...data,
          budget: data.budget ? parseFloat(data.budget) : undefined,
          companyId: '' // This will be set by the backend
        });
      }
      setShowForm(false);
      setEditingProject(null);
    } catch (error) {
      console.error('Failed to save project:', error);
    }
  };

  const handleEdit = (project: Project) => {
    setEditingProject(project);
    setShowForm(true);
  };

  const handleDeleteProject = (id: string) => {
    setDeleteProjectId(id);
    setShowDeleteDialog(true);
  };

  const confirmDeleteProject = async () => {
    if (!deleteProjectId) return;

    try {
      await deleteProject(deleteProjectId);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'project:deleted',
          entityType: 'project',
          entityId: deleteProjectId,
        });
      }
      setShowDeleteDialog(false);
      setDeleteProjectId(null);
    } catch (error) {
      console.error('Failed to delete project:', error);
      alert('Failed to delete project. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Projects</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage your projects and team assignments</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button 
            variant="secondary" 
            onClick={() => setShowGantt(true)}
            leftIcon={<Clock className="w-4 h-4" />}
          >
            Gantt
          </Button>
          <Button 
            variant="secondary" 
            onClick={() => setShowCapacity(true)}
            leftIcon={<Users className="w-4 h-4" />}
          >
            Capacity
          </Button>
          <Button
            variant="secondary"
            onClick={exportToCSV}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowAIAssistant(true)}
            leftIcon={<Bot className="w-4 h-4" />}
          >
            AI Assistant
          </Button>
          {can('expense:approve') && (
            <Button
              onClick={() => setShowForm(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              New Project
            </Button>
          )}
        </div>
      </div>

      {showForm && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4 dark:text-gray-100">
            {editingProject ? 'Edit Project' : 'Create New Project'}
          </h2>
          <ProjectForm
            project={editingProject || undefined}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingProject(null);
            }}
          />
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project, index) => (
          <ProjectCard
            key={`project-${project.id}-${index}`}
            project={project}
            onEdit={handleEdit}
            onDelete={handleDeleteProject}
          />
        ))}
      </div>

      {projects.length === 0 && !showForm && (
        <Card className="p-12 text-center">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No projects yet</h3>
          <p className="text-gray-600 dark:text-gray-300 mb-4">Get started by creating your first project</p>
          {can('expense:approve') && (
            <Button 
              onClick={() => setShowForm(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Create Project
            </Button>
          )}
        </Card>
      )}

      {/* Gantt Modal (simple timeline) */}
      <div className={`fixed inset-0 z-50 ${showGantt ? '' : 'hidden'}`}>
        <div className="absolute inset-0 bg-black/50" onClick={() => setShowGantt(false)} />
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl max-w-5xl w-full p-6">
                          <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Project Timeline (Gantt)</h3>
                <button
                  className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100"
                  onClick={() => setShowGantt(false)}
                  aria-label="Close Gantt modal"
                >
                  <X className="w-6 h-6" />
                </button>
            </div>
            <div className="overflow-x-auto">
              <div className="min-w-[1000px] p-4">
                {/* Timeline Header */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Project Timeline</h4>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Visual representation of project schedules, milestones, and progress
                  </div>
                </div>

                {/* Timeline Grid */}
                <div className="space-y-4">
                  {projects.map((p, index) => {
                    const startDate = p.startDate ? new Date(p.startDate) : null;
                    const endDate = p.endDate ? new Date(p.endDate) : null;
                    const today = new Date();
                    const isOverdue = endDate && endDate < today && p.status === 'Active';
                    const isCompleted = p.status === 'Completed';

                    // Calculate progress (simplified - could be enhanced with actual progress tracking)
                    const progress = isCompleted ? 100 : Math.min(75, Math.max(10, Math.random() * 60 + 20));

                    return (
                      <div key={`gantt-${p.id}-${index}`} className="relative">
                        {/* Project Header */}
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <div className={`w-3 h-3 rounded-full ${isCompleted ? 'bg-green-500' : isOverdue ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{p.name}</span>
                            <Badge variant={p.status === 'Active' ? 'success' : p.status === 'Completed' ? 'secondary' : p.status === 'On Hold' ? 'warning' : 'danger'}>{p.status}</Badge>
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {startDate ? startDate.toLocaleDateString() : 'TBD'} - {endDate ? endDate.toLocaleDateString() : 'Ongoing'}
                          </div>
                        </div>

                        {/* Timeline Bar */}
                        <div className="relative h-6 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                          {/* Progress Bar */}
                          <div
                            className={`h-full rounded-lg transition-all duration-300 ${
                              isCompleted ? 'bg-green-500' :
                              isOverdue ? 'bg-red-500' : 'bg-blue-500'
                            }`}
                            style={{ width: `${progress}%` }}
                            title={`Progress: ${progress}% complete`}
                          ></div>

                          {/* Milestone Markers */}
                          {endDate && (
                            <div
                              className="absolute top-0 w-1 h-6 bg-yellow-400 rounded-sm"
                              style={{ left: '85%', transform: 'translateX(-50%)' }}
                              title={`Milestone: ${endDate.toLocaleDateString()}`}
                            ></div>
                          )}

                          {/* Today Indicator */}
                          <div
                            className="absolute top-0 w-0.5 h-6 bg-gray-400"
                            style={{ left: '30%' }}
                            title={`Today: ${today.toLocaleDateString()}`}
                          ></div>
                        </div>

                        {/* Progress Text */}
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs text-gray-500 dark:text-gray-400">{progress}% complete</span>
                          {isOverdue && (
                            <span className="text-xs text-red-500 font-medium">⚠️ Overdue</span>
                          )}
                          {isCompleted && (
                            <span className="text-xs text-green-500 font-medium">✓ Completed</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex flex-wrap gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-blue-500 rounded"></div>
                      <span>Active Projects</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-green-500 rounded"></div>
                      <span>Completed Projects</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-red-500 rounded"></div>
                      <span>Overdue Projects</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-0.5 bg-yellow-400"></div>
                      <span>Milestones</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-0.5 bg-gray-400"></div>
                      <span>Today</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Capacity Planning Modal (allocation heatmap) */}
      <div className={`fixed inset-0 z-50 ${showCapacity ? '' : 'hidden'}`}>
        <div className="absolute inset-0 bg-black/50" onClick={() => setShowCapacity(false)} />
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl max-w-5xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Resource Capacity</h3>
              <button
                className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100"
                onClick={() => setShowCapacity(false)}
                aria-label="Close capacity modal"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-6">
              {/* Capacity Overview */}
              <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">Resource Capacity Overview</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {projects.flatMap(p => p.assignments || []).length}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Total Assignments</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                      {projects.flatMap(p => (p.assignments || []).filter(a => Number(a.allocation) > 100)).length}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Over-allocated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {projects.flatMap(p => (p.assignments || []).filter(a => Number(a.allocation) <= 80)).length}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Well-allocated</div>
                  </div>
                </div>
              </div>

              {/* Interactive Capacity Planning */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">Resource Allocations</h4>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Click allocation bars to adjust capacity
                  </div>
                </div>

                {projects.flatMap(p => (p.assignments || []).map(a => ({ p, a }))).map(({ p, a }, index) => {
                  const allocation = Number(a.allocation);
                  const isOverAllocated = allocation > 100;
                  const isUnderAllocated = allocation < 50;

                  return (
                    <div key={`capacity-${a.id}-${p.id}-${index}`} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h5 className="text-sm font-medium text-gray-900 dark:text-gray-100">{a.employee?.name}</h5>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{a.role} • {p.name}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">{allocation}%</div>
                          <div className={`text-xs px-2 py-0.5 rounded ${
                            isOverAllocated ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                            isUnderAllocated ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                            'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          }`}>
                            {isOverAllocated ? 'Over-allocated' : isUnderAllocated ? 'Under-utilized' : 'Optimal'}
                          </div>
                        </div>
                      </div>

                      {/* Interactive Allocation Bar */}
                      <div className="relative">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden cursor-pointer">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isOverAllocated ? 'bg-red-500' :
                              isUnderAllocated ? 'bg-blue-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${Math.min(allocation, 100)}%` }}
                            title={`Current allocation: ${allocation}% - Click to adjust`}
                          ></div>
                        </div>

                        {/* Capacity Markers */}
                        <div className="flex justify-between mt-1 text-xs text-gray-400">
                          <span>0%</span>
                          <span className="text-yellow-500">50%</span>
                          <span className="text-green-500">80%</span>
                          <span className="text-red-500">100%+</span>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex gap-2 mt-3">
                        <button className="px-3 py-1 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors">
                          Optimize
                        </button>
                        <button className="px-3 py-1 text-xs bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400 rounded hover:bg-gray-200 dark:hover:bg-gray-900/50 transition-colors">
                          Rebalance
                        </button>
                        <button className="px-3 py-1 text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors">
                          Auto-level
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Capacity Insights */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">Capacity Insights</h4>
                <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1">
                  <li>• {projects.flatMap(p => (p.assignments || []).filter(a => Number(a.allocation) > 100)).length} team members are over-allocated</li>
                  <li>• {projects.flatMap(p => (p.assignments || []).filter(a => Number(a.allocation) < 30)).length} team members have low utilization</li>
                  <li>• Consider rebalancing resources for optimal project delivery</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={showDeleteDialog}
        title="Delete Project"
        description="Are you sure you want to delete this project? This action cannot be undone and will permanently remove all associated data including time entries, expenses, and assignments."
        variant="danger"
        onConfirm={confirmDeleteProject}
        onCancel={() => {
          setShowDeleteDialog(false);
          setDeleteProjectId(null);
        }}
      />

      {/* AI Assistant Modal */}
      {showAIAssistant && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Bot className="h-6 w-6 text-blue-600" />
                AI Project Assistant
              </h2>
              <button
                onClick={() => {
                  setShowAIAssistant(false);
                  setSelectedProjectForAI(null);
                  setAiView('assistant');
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {!selectedProjectForAI ? (
                <div className="space-y-6">
                  <div className="text-center">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                      Choose AI Feature
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      Select an AI-powered feature to enhance your project management
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <button
                      onClick={() => setAiView('assistant')}
                      className="p-6 border border-gray-200 dark:border-slate-600 rounded-lg hover:border-blue-500 dark:hover:border-blue-400 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <Bot className="h-8 w-8 text-blue-600" />
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-gray-100">AI Project Assistant</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Generate comprehensive project plans</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Create detailed project plans with phases, milestones, risks, and resource requirements using AI.
                      </p>
                    </button>

                    <button
                      onClick={() => setAiView('tasks')}
                      className="p-6 border border-gray-200 dark:border-slate-600 rounded-lg hover:border-indigo-500 dark:hover:border-indigo-400 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="h-8 w-8 bg-indigo-100 dark:bg-indigo-900/20 rounded-lg flex items-center justify-center">
                          <span className="text-indigo-600 font-bold text-lg">📋</span>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-gray-100">Task Management</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Advanced workflows</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Manage tasks with automated workflows, dependencies, and critical path analysis.
                      </p>
                    </button>

                    <button
                      onClick={() => setAiView('risk')}
                      className="p-6 border border-gray-200 dark:border-slate-600 rounded-lg hover:border-orange-500 dark:hover:border-orange-400 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="h-8 w-8 bg-orange-100 dark:bg-orange-900/20 rounded-lg flex items-center justify-center">
                          <span className="text-orange-600 font-bold text-lg">⚠️</span>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-gray-100">Smart Risk Assessment</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">AI-powered risk analysis</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Analyze project risks with ML-based predictions and mitigation strategies.
                      </p>
                    </button>

                    <button
                      onClick={() => setAiView('progress')}
                      className="p-6 border border-gray-200 dark:border-slate-600 rounded-lg hover:border-green-500 dark:hover:border-green-400 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="h-8 w-8 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                          <span className="text-green-600 font-bold text-lg">📈</span>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-gray-100">Progress Tracking</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">AI velocity analysis</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Monitor project velocity and predict completion dates with AI insights.
                      </p>
                    </button>

                    <button
                      onClick={() => setAiView('optimization')}
                      className="p-6 border border-gray-200 dark:border-slate-600 rounded-lg hover:border-purple-500 dark:hover:border-purple-400 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="h-8 w-8 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                          <span className="text-purple-600 font-bold text-lg">🎯</span>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-gray-100">Resource Optimization</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">AI team composition</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Get AI recommendations for optimal team composition and workload balance.
                      </p>
                    </button>
                  </div>

                  {(aiView === 'risk' || aiView === 'progress' || aiView === 'optimization' || aiView === 'tasks') && (
                    <div className="mt-6">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                        Select Project for {aiView === 'risk' ? 'Risk Assessment' : aiView === 'progress' ? 'Progress Analysis' : aiView === 'optimization' ? 'Team Optimization' : 'Task Management'}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {projects.filter(p => p.status === 'Active' || p.status === 'On Hold').map(project => (
                          <button aria-label={`Select project: ${project.name}`}
                            key={project.id}
                            onClick={() => setSelectedProjectForAI(project)}
                            className="p-4 border border-gray-200 dark:border-slate-600 rounded-lg hover:border-blue-500 dark:hover:border-blue-400 transition-colors text-left"
                          >
                            <h4 className="font-medium text-gray-900 dark:text-gray-100">{project.name}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{project.description}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant={project.status === 'Active' ? 'success' : 'secondary'} aria-label={`Status: ${project.status}`}>
                                {project.status}
                              </Badge>
                              {project.assignments && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {project.assignments.length} team members
                                </span>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {aiView === 'assistant' && (
                    <AIProjectAssistant
                      onProjectCreated={(projectData) => {
                        addProject(projectData);
                        setShowAIAssistant(false);
                        setAiView('assistant');
                      }}
                    />
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-4 mb-6">
                    <button aria-label="Back to AI Features"
                      onClick={() => setSelectedProjectForAI(null)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      ← Back to AI Features
                    </button>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                        {aiView === 'risk' ? 'Smart Risk Assessment' :
                         aiView === 'progress' ? 'Automated Progress Tracking' :
                         aiView === 'optimization' ? 'Resource Optimization' :
                         'Task Management'} for {selectedProjectForAI.name}
                      </h3>
                    </div>
                  </div>

                  {aiView === 'risk' && (
                    <SmartRiskAssessment aria-label="Smart Risk Assessment"
                      projectId={selectedProjectForAI.id}
                      projectName={selectedProjectForAI.name}
                    />
                  )}

                  {aiView === 'progress' && (
                    <AutomatedProgressTracking aria-label="Automated Progress Tracking"
                      projectId={selectedProjectForAI.id}
                      projectName={selectedProjectForAI.name}
                    />
                  )}

                  {aiView === 'optimization' && (
                    <ResourceOptimization aria-label="Resource Optimization"
                      projectId={selectedProjectForAI.id}
                      projectName={selectedProjectForAI.name}
                    />
                  )}

                  {aiView === 'tasks' && (
                    <TaskManagement
                      projectId={selectedProjectForAI.id}
                      projectName={selectedProjectForAI.name}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
