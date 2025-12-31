import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { LoadingSpinner } from '../ui/Loading';
import {
  Plus,
  Copy,
  FileText,
  Users,
  Clock,
  DollarSign,
  Target,
  X
} from 'lucide-react';
import { api } from '../../lib/api';

interface Template {
  id: string;
  name: string;
  description?: string;
  category?: string;
  industry?: string;
  complexity: string;
  estimatedDuration?: number;
  estimatedBudget?: number;
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
  phases: Array<{
    id: string;
    name: string;
    description?: string;
    order: number;
    duration: number;
    color?: string;
    tasks: any[];
  }>;
  milestones: any[];
  roles: any[];
}

interface ProjectTemplatesProps {
  onTemplateSelect?: (template: Template) => void;
  onCreateProject?: (templateId: string, projectData: any) => void;
}

export const ProjectTemplates: React.FC<ProjectTemplatesProps> = ({
  onTemplateSelect,
  onCreateProject
}) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [filter, setFilter] = useState({
    category: '',
    industry: '',
    complexity: '',
    includePublic: true,
  });

  useEffect(() => {
    loadTemplates();
  }, [filter]);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
    const queryParams = new URLSearchParams({
      ...filter,
      includePublic: filter.includePublic.toString(),
    });
    const response = await api.get(`/project-templates?${queryParams.toString()}`);
      setTemplates(response.data.templates);
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTemplateSelect = (template: Template) => {
    setSelectedTemplate(template);
    onTemplateSelect?.(template);
  };

  const handleCreateProject = async (template: Template) => {
    if (onCreateProject) {
      // This would open a project creation form with the template pre-selected
      onCreateProject(template.id, {
        name: `${template.name} Project`,
        description: template.description,
        budget: template.estimatedBudget,
      });
    }
  };

  const getComplexityColor = (complexity: string) => {
    switch (complexity) {
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300';
      case 'medium': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300';
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-300';
    }
  };

  const filteredTemplates = templates.filter(template => {
    if (filter.category && template.category !== filter.category) return false;
    if (filter.industry && template.industry !== filter.industry) return false;
    if (filter.complexity && template.complexity !== filter.complexity) return false;
    return true;
  });

  const categories = Array.from(new Set(templates.map(t => t.category).filter(Boolean)));
  const industries = Array.from(new Set(templates.map(t => t.industry).filter(Boolean)));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Project Templates
            </CardTitle>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Create Template
            </Button>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Pre-built project frameworks to accelerate project setup
          </p>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Select value={filter.category} onValueChange={(value) => setFilter(prev => ({ ...prev, category: value }))} options={[{ value: '', label: 'All Categories' }, ...categories.map(category => ({ value: category || '', label: category || '' }))]}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Categories</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category!}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filter.industry} onValueChange={(value) => setFilter(prev => ({ ...prev, industry: value }))} options={[{ value: '', label: 'All Industries' }, ...industries.map(industry => ({ value: industry || '', label: industry || '' }))]}>
              <SelectTrigger>     
                <SelectValue placeholder="All Industries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Industries</SelectItem>
                {industries.map(industry => (
                  <SelectItem key={industry} value={industry!}>{industry}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filter.complexity} onValueChange={(value) => setFilter(prev => ({ ...prev, complexity: value }))} options={[{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]}>
              <SelectTrigger>
                <SelectValue placeholder="All Complexities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Complexities</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="includePublic"
                checked={filter.includePublic}
                onChange={(e) => setFilter(prev => ({ ...prev, includePublic: e.target.checked }))}
                className="rounded"
              />
              <label htmlFor="includePublic" className="text-sm text-gray-700 dark:text-gray-300">
                Include Public Templates
              </label>
            </div>
          </div>

          {/* Templates Grid */}
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner />
              <span className="ml-2">Loading templates...</span>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                No Templates Found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {templates.length === 0 ? 'Create your first project template to get started.' : 'Try adjusting your filters.'}
              </p>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Template
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTemplates.map(template => (
                <Card key={template.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{template.name}</CardTitle>
                        {template.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            {template.description}
                          </p>
                        )}
                      </div>
                      {template.isPublic && (
                        <Badge variant="secondary" >Public</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Template Stats */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-gray-400" />
                        <span className={`px-2 py-1 rounded text-xs ${getComplexityColor(template.complexity)}`}>
                          {template.complexity}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span>{template.estimatedDuration || '?'} weeks</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-gray-400" />
                        <span>${template.estimatedBudget?.toLocaleString() || '?'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span>{template.roles.length} roles</span>
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="flex flex-wrap gap-1">
                      {template.category && (
                        <Badge variant="secondary" >{template.category}</Badge>
                      )}
                      {template.industry && (
                        <Badge variant="secondary" >{template.industry}</Badge>
                      )}
                      <Badge variant="secondary" >
                        {template.phases.length} phases
                      </Badge>
                      <Badge variant="secondary" >
                        {template.phases.reduce((sum, phase) => sum + phase.tasks.length, 0)} tasks
                      </Badge>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={() => handleTemplateSelect(template)}
                        size="sm"
                        className="flex-1"
                      >
                        View Details
                      </Button>
                      <Button
                        onClick={() => handleCreateProject(template)}
                        size="sm"
                        variant="secondary"
                      >
                        Use Template
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Template Detail Modal */}
      {selectedTemplate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-700">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  {selectedTemplate.name}
                </h2>
                {selectedTemplate.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {selectedTemplate.description}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedTemplate(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {/* Template Overview */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                  <Target className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {selectedTemplate.complexity.toUpperCase()}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Complexity</div>
                </div>

                <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                  <Clock className="h-8 w-8 mx-auto mb-2 text-green-600" />
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {selectedTemplate.estimatedDuration || '?'}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Weeks</div>
                </div>

                <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                  <DollarSign className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    ${selectedTemplate.estimatedBudget?.toLocaleString() || '?'}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Budget</div>
                </div>

                <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                  <Users className="h-8 w-8 mx-auto mb-2 text-orange-600" />
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {selectedTemplate.roles.length}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Roles</div>
                </div>
              </div>

              {/* Phases */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Project Phases
                </h3>
                <div className="space-y-4">
                  {selectedTemplate.phases.map(phase => (
                    <div key={phase.id} className="p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: phase.color || '#3B82F6' }}
                          />
                          <h4 className="font-medium text-gray-900 dark:text-gray-100">{phase.name}</h4>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <span>{phase.duration} days</span>
                          <span>{phase.tasks.length} tasks</span>
                        </div>
                      </div>
                      {phase.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{phase.description}</p>
                      )}
                      {phase.tasks.length > 0 && (
                        <div className="space-y-2">
                          <h5 className="text-sm font-medium text-gray-900 dark:text-gray-100">Tasks:</h5>
                          <div className="flex flex-wrap gap-1">
                            {phase.tasks.slice(0, 5).map(task => (
                              <Badge key={task.id} variant="secondary" >
                                {task.name}
                              </Badge>
                            ))}
                            {phase.tasks.length > 5 && (
                              <Badge variant="secondary" >
                                +{phase.tasks.length - 5} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Roles */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Required Roles
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedTemplate.roles.map(role => (
                    <div key={role.id} className="p-3 border border-gray-200 dark:border-slate-600 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">{role.roleName}</h4>
                        <Badge variant={role.required ? 'danger' : 'secondary'}>
                          {role.required ? 'Required' : 'Optional'}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        <div>Allocation: {role.allocation}%</div>
                        {role.hourlyRate && <div>Rate: ${role.hourlyRate}/hr</div>}
                      </div>
                      {role.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {role.skills.map((skill: string, index: number) => (
                            <Badge key={index} variant="secondary" >
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-slate-700">
                <Button onClick={() => handleCreateProject(selectedTemplate)} className="flex-1">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Project from Template
                </Button>
                <Button variant="secondary">
                  <Copy className="h-4 w-4 mr-2" />
                  Duplicate Template
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
