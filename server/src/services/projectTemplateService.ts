import { PrismaClient } from '@prisma/client';

export interface CreateTemplateRequest {
  name: string;
  description?: string;
  category?: string;
  industry?: string;
  complexity?: 'low' | 'medium' | 'high';
  estimatedDuration?: number; // in weeks
  estimatedBudget?: number;
  isPublic?: boolean;
  phases?: CreatePhaseRequest[];
  milestones?: CreateMilestoneRequest[];
  tasks?: CreateTemplateTaskRequest[];
  roles?: CreateTemplateRoleRequest[];
}

export interface CreatePhaseRequest {
  name: string;
  description?: string;
  order: number;
  duration: number; // in days
  color?: string;
}

export interface CreateMilestoneRequest {
  name: string;
  description?: string;
  phaseId?: string;
  dueOffset: number; // days from project start
  criteria?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

export interface CreateTemplateTaskRequest {
  phaseId?: string;
  name: string;
  description?: string;
  order: number;
  duration: number; // in hours
  priority?: 'low' | 'medium' | 'high' | 'critical';
  category?: string;
  requiredSkills: string[];
  estimatedCost?: number;
  autoAssign?: boolean;
  autoAssignRole?: string;
  dependencies?: CreateDependencyRequest[];
}

export interface CreateDependencyRequest {
  dependsOnId: string; // ID of the task this depends on
  dependencyType?: 'finish_to_start' | 'start_to_start' | 'finish_to_finish' | 'start_to_finish';
  lag?: number; // lag time in hours
}

export interface CreateTemplateRoleRequest {
  roleName: string;
  required?: boolean;
  allocation?: number; // percentage
  skills: string[];
  hourlyRate?: number;
}

export interface TemplateWithContent {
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
  createdAt: Date;
  phases: Array<{
    id: string;
    name: string;
    description?: string;
    order: number;
    duration: number;
    color?: string;
    tasks: Array<{
      id: string;
      name: string;
      description?: string;
      order: number;
      duration: number;
      priority: string;
      category?: string;
      requiredSkills: string[];
      estimatedCost?: number;
      autoAssign: boolean;
      autoAssignRole?: string;
      dependencies: Array<{
        dependsOnId: string;
        dependencyType: string;
        lag: number;
      }>;
    }>;
  }>;
  milestones: Array<{
    id: string;
    name: string;
    description?: string;
    phaseId?: string;
    dueOffset: number;
    criteria?: string;
    priority: string;
  }>;
  roles: Array<{
    id: string;
    roleName: string;
    required: boolean;
    allocation: number;
    skills: string[];
    hourlyRate?: number;
  }>;
}

export class ProjectTemplateService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new project template
   */
  async createTemplate(companyId: string, userId: string, request: CreateTemplateRequest): Promise<TemplateWithContent> {
    try {
      // Create the template with all related data in a transaction
      const template = await this.prisma.$transaction(async (tx) => {
        // Create the main template
        const template = await tx.projectTemplate.create({
          data: {
            name: request.name,
            description: request.description,
            category: request.category,
            industry: request.industry,
            complexity: request.complexity || 'medium',
            estimatedDuration: request.estimatedDuration,
            estimatedBudget: request.estimatedBudget,
            isPublic: request.isPublic || false,
            companyId,
            createdBy: userId,
          },
        });

        // Create phases
        if (request.phases && request.phases.length > 0) {
          for (const phaseData of request.phases) {
            await tx.templatePhase.create({
              data: {
                templateId: template.id,
                name: phaseData.name,
                description: phaseData.description,
                order: phaseData.order,
                duration: phaseData.duration,
                color: phaseData.color,
              },
            });
          }
        }

        // Create milestones
        if (request.milestones && request.milestones.length > 0) {
          for (const milestoneData of request.milestones) {
            await tx.templateMilestone.create({
              data: {
                templateId: template.id,
                name: milestoneData.name,
                description: milestoneData.description,
                phaseId: milestoneData.phaseId,
                dueOffset: milestoneData.dueOffset,
                criteria: milestoneData.criteria,
                priority: milestoneData.priority || 'medium',
              },
            });
          }
        }

        // Create roles
        if (request.roles && request.roles.length > 0) {
          for (const roleData of request.roles) {
            await tx.templateRole.create({
              data: {
                templateId: template.id,
                roleName: roleData.roleName,
                required: roleData.required || true,
                allocation: roleData.allocation || 100,
                skills: roleData.skills,
                hourlyRate: roleData.hourlyRate,
              },
            });
          }
        }

        // Create tasks and dependencies
        if (request.tasks && request.tasks.length > 0) {
          const taskIdMap = new Map<string, string>(); // Map of temporary IDs to actual IDs

          for (const taskData of request.tasks) {
            const task = await tx.templateTask.create({
              data: {
                templateId: template.id,
                phaseId: taskData.phaseId,
                name: taskData.name,
                description: taskData.description,
                order: taskData.order,
                duration: taskData.duration,
                priority: taskData.priority || 'medium',
                category: taskData.category,
                requiredSkills: taskData.requiredSkills,
                estimatedCost: taskData.estimatedCost,
                autoAssign: taskData.autoAssign || false,
                autoAssignRole: taskData.autoAssignRole,
              },
            });

            // Store the task ID for dependency creation
            // For now, we'll assume tasks are created in dependency order
            // In a real implementation, you'd use temporary IDs
            taskIdMap.set(`task_${taskData.order}`, task.id);
          }

          // Create dependencies (this would need refinement for complex dependency graphs)
          for (const taskData of request.tasks) {
            if (taskData.dependencies && taskData.dependencies.length > 0) {
              const taskId = taskIdMap.get(`task_${taskData.order}`);
              if (taskId) {
                for (const dep of taskData.dependencies) {
                  const dependsOnId = taskIdMap.get(dep.dependsOnId);
                  if (dependsOnId) {
                    await tx.templateTaskDependency.create({
                      data: {
                        taskId,
                        dependsOnId,
                        dependencyType: dep.dependencyType || 'finish_to_start',
                        lag: dep.lag || 0,
                      },
                    });
                  }
                }
              }
            }
          }
        }

        return template;
      });

      // Return the complete template with all content
      return this.getTemplateWithContent(template.id);
    } catch (error) {
      console.error('Failed to create project template:', error);
      throw new Error('Failed to create project template');
    }
  }

  /**
   * Get a template with all its content
   */
  async getTemplateWithContent(templateId: string): Promise<TemplateWithContent> {
    const template = await this.prisma.projectTemplate.findUnique({
      where: { id: templateId },
      include: {
        phases: {
          include: {
            tasks: {
              include: {
                dependsOn: {
                  include: {
                    dependsOn: true,
                  },
                },
              },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
        milestones: {
          orderBy: { dueOffset: 'asc' },
        },
        roles: true,
      },
    });

    if (!template) {
      throw new Error('Template not found');
    }

    // Transform dependencies for easier consumption
    const transformedPhases = template.phases.map(phase => ({
      ...phase,
      tasks: phase.tasks.map(task => ({
        ...task,
        dependencies: task.dependsOn.map(dep => ({
          dependsOnId: dep.dependsOnId,
          dependencyType: dep.dependencyType,
          lag: dep.lag,
        })),
      })),
    }));

    return {
      id: template.id,
      name: template.name,
      description: template.description || undefined,
      category: template.category || undefined,
      industry: template.industry || undefined,
      complexity: template.complexity,
      estimatedDuration: template.estimatedDuration || undefined,
      estimatedBudget: template.estimatedBudget ? Number(template.estimatedBudget) : undefined,
      isPublic: template.isPublic,
      createdBy: template.createdBy,
      createdAt: template.createdAt,
      phases: transformedPhases.map(phase => ({
        id: phase.id,
        name: phase.name,
        description: phase.description || undefined,
        order: phase.order,
        duration: phase.duration,
        color: phase.color || undefined,
        tasks: phase.tasks.map(task => ({
          id: task.id,
          name: task.name,
          description: task.description || undefined,
          order: task.order,
          duration: task.duration,
          priority: task.priority,
          category: task.category || undefined,
          requiredSkills: task.requiredSkills,
          estimatedCost: task.estimatedCost ? Number(task.estimatedCost) : undefined,
          autoAssign: task.autoAssign,
          autoAssignRole: task.autoAssignRole || undefined,
          dependencies: task.dependencies,
        })),
      })),
      milestones: template.milestones.map(m => ({
        id: m.id,
        name: m.name,
        description: m.description || undefined,
        phaseId: m.phaseId || undefined,
        dueOffset: m.dueOffset,
        criteria: m.criteria || undefined,
        priority: m.priority,
      })),
      roles: template.roles.map(r => ({
        id: r.id,
        roleName: r.roleName,
        required: r.required,
        allocation: Number(r.allocation),
        skills: r.skills,
        hourlyRate: r.hourlyRate ? Number(r.hourlyRate) : undefined,
      })),
    };
  }

  /**
   * Get all templates for a company
   */
  async getCompanyTemplates(companyId: string, includePublic: boolean = true): Promise<TemplateWithContent[]> {
    const whereClause: any = {
      companyId,
    };

    if (includePublic) {
      whereClause.OR = [
        { companyId },
        { isPublic: true },
      ];
    }

    const templates = await this.prisma.projectTemplate.findMany({
      where: whereClause,
      include: {
        phases: {
          include: {
            _count: {
              select: { tasks: true },
            },
          },
          orderBy: { order: 'asc' },
        },
        milestones: {
          select: { id: true },
        },
        roles: {
          select: { id: true },
        },
        _count: {
          select: {
            projects: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get full content for each template
    const templatesWithContent = await Promise.all(
      templates.map(template => this.getTemplateWithContent(template.id))
    );

    return templatesWithContent;
  }

  /**
   * Apply a template to create a new project
   */
  async applyTemplate(templateId: string, projectData: {
    name: string;
    description?: string;
    startDate: Date;
    budget?: number;
    managerId?: string;
    clientId?: string;
  }, companyId: string): Promise<string> {
    try {
      const template = await this.getTemplateWithContent(templateId);

      // Verify template belongs to company or is public
      const templateRecord = await this.prisma.projectTemplate.findUnique({
        where: { id: templateId },
      });

      if (!templateRecord || (templateRecord.companyId !== companyId && !templateRecord.isPublic)) {
        throw new Error('Template not accessible');
      }

      // Create project from template
      const project = await this.prisma.$transaction(async (tx) => {
        // Create the project
        const project = await tx.project.create({
          data: {
            name: projectData.name,
            description: projectData.description,
            startDate: projectData.startDate,
            endDate: template.estimatedDuration
              ? new Date(projectData.startDate.getTime() + template.estimatedDuration * 7 * 24 * 60 * 60 * 1000)
              : undefined,
            status: 'Planning',
            budget: projectData.budget || template.estimatedBudget,
            managerId: projectData.managerId,
            clientId: projectData.clientId,
            companyId,
            templateId,
          },
        });

        // Create tasks from template
        const taskIdMap = new Map<string, string>();

        for (const phase of template.phases) {
          for (const templateTask of phase.tasks) {
            const task = await tx.projectTask.create({
              data: {
                projectId: project.id,
                name: templateTask.name,
                description: templateTask.description,
                status: 'pending',
                priority: templateTask.priority,
                estimatedHours: templateTask.duration,
                templateTaskId: templateTask.id,
              },
            });

            taskIdMap.set(templateTask.id, task.id);
          }
        }

        // Create task dependencies
        for (const phase of template.phases) {
          for (const templateTask of phase.tasks) {
            if (templateTask.dependencies && templateTask.dependencies.length > 0) {
              const taskId = taskIdMap.get(templateTask.id);
              if (taskId) {
                for (const dep of templateTask.dependencies) {
                  const dependsOnId = taskIdMap.get(dep.dependsOnId);
                  if (dependsOnId) {
                    await tx.taskDependency.create({
                      data: {
                        taskId,
                        dependsOnId,
                        dependencyType: dep.dependencyType,
                        lag: dep.lag,
                      },
                    });
                  }
                }
              }
            }
          }
        }

        // Create assignments based on template roles
        for (const role of template.roles) {
          // This would need logic to assign actual employees based on skills and availability
          // For now, we'll create placeholder assignments that can be filled later
          await tx.projectAssignment.create({
            data: {
              projectId: project.id,
              employeeId: projectData.managerId || '', // Placeholder - would need employee selection logic
              role: role.roleName,
              startDate: projectData.startDate,
              allocation: role.allocation,
            },
          });
        }

        return project;
      });

      return project.id;
    } catch (error) {
      console.error('Failed to apply template:', error);
      throw new Error('Failed to create project from template');
    }
  }

  /**
   * Delete a template
   */
  async deleteTemplate(templateId: string, companyId: string): Promise<void> {
    const template = await this.prisma.projectTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template || template.companyId !== companyId) {
      throw new Error('Template not found or not accessible');
    }

    // Check if template is being used by any projects
    const projectsUsingTemplate = await this.prisma.project.count({
      where: { templateId },
    });

    if (projectsUsingTemplate > 0) {
      throw new Error('Cannot delete template that is being used by active projects');
    }

    await this.prisma.projectTemplate.delete({
      where: { id: templateId },
    });
  }
}

export const createProjectTemplateService = (prisma: PrismaClient): ProjectTemplateService => {
  return new ProjectTemplateService(prisma);
};
