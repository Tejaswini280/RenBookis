import { PrismaClient } from '@prisma/client';

export interface WorkflowRule {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  trigger: string; // 'task_completed', 'milestone_reached', 'date_reached', 'dependency_met'
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  isActive: boolean;
  priority: number;
  createdBy: string;
  createdAt: Date;
}

export interface WorkflowCondition {
  type: 'task_status' | 'date_comparison' | 'field_value' | 'dependency_status';
  field?: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'before' | 'after';
  value: any;
  taskId?: string;
}

export interface WorkflowAction {
  type: 'update_task' | 'create_task' | 'send_notification' | 'update_project' | 'assign_task';
  targetId?: string; // task ID, user ID, etc.
  field?: string;
  value?: any;
  message?: string;
  assignees?: string[];
}

export interface CriticalPathAnalysis {
  projectId: string;
  criticalPath: string[]; // array of task IDs in critical path order
  totalDuration: number; // in days
  bottlenecks: Array<{
    taskId: string;
    taskName: string;
    duration: number;
    slack: number;
    isCritical: boolean;
  }>;
  earliestStart: Record<string, number>; // taskId -> days from project start
  latestStart: Record<string, number>; // taskId -> days from project start
  earliestFinish: Record<string, number>;
  latestFinish: Record<string, number>;
  recommendations: string[];
}

export interface TaskExecutionPlan {
  taskId: string;
  taskName: string;
  earliestStart: Date;
  latestStart: Date;
  earliestFinish: Date;
  latestFinish: Date;
  duration: number;
  slack: number;
  isCritical: boolean;
  dependencies: string[];
  dependents: string[];
}

export class WorkflowService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a workflow rule
   */
  async createWorkflowRule(
    projectId: string,
    rule: Omit<WorkflowRule, 'id' | 'createdAt'>
  ): Promise<WorkflowRule> {
    try {
      const workflowRule = await this.prisma.workflowRule.create({
        data: {
          projectId,
          name: rule.name,
          description: rule.description,
          trigger: rule.trigger,
          conditions: rule.conditions as any,
          actions: rule.actions as any,
          isActive: rule.isActive,
          priority: rule.priority,
          createdBy: rule.createdBy,
        },
      });

      return {
        id: workflowRule.id,
        projectId: workflowRule.projectId,
        name: workflowRule.name,
        description: workflowRule.description || undefined,
        trigger: workflowRule.trigger,
        conditions: (workflowRule.conditions as unknown) as WorkflowCondition[],
        actions: (workflowRule.actions as unknown) as WorkflowAction[],
        isActive: workflowRule.isActive,
        priority: workflowRule.priority,
        createdBy: workflowRule.createdBy,
        createdAt: workflowRule.createdAt,
      };
    } catch (error) {
      console.error('Failed to create workflow rule:', error);
      throw new Error('Failed to create workflow rule');
    }
  }

  /**
   * Get all workflow rules for a project
   */
  async getProjectWorkflowRules(projectId: string): Promise<WorkflowRule[]> {
    const rules = await this.prisma.workflowRule.findMany({
      where: { projectId, isActive: true },
      orderBy: { priority: 'asc' },
    });

    return rules.map(rule => ({
      id: rule.id,
      projectId: rule.projectId,
      name: rule.name,
      description: rule.description || undefined,
      trigger: rule.trigger,
      conditions: (rule.conditions as unknown) as WorkflowCondition[],
      actions: (rule.actions as unknown) as WorkflowAction[],
      isActive: rule.isActive,
      priority: rule.priority,
      createdBy: rule.createdBy,
      createdAt: rule.createdAt,
    }));
  }

  /**
   * Execute workflow rules based on a trigger
   */
  async executeWorkflowRules(
    projectId: string,
    trigger: string,
    context: Record<string, any>
  ): Promise<Array<{ ruleId: string; actions: WorkflowAction[]; executed: boolean; error?: string }>> {
    const rules = await this.getProjectWorkflowRules(projectId);
    const triggeredRules = rules.filter(rule => rule.trigger === trigger);

    const results = [];

    for (const rule of triggeredRules) {
      try {
        const conditionsMet = this.evaluateConditions(rule.conditions, context);

        if (conditionsMet) {
          const executedActions = await this.executeActions(rule.actions, context);
          results.push({
            ruleId: rule.id,
            actions: executedActions,
            executed: true,
          });
        } else {
          results.push({
            ruleId: rule.id,
            actions: [],
            executed: false,
          });
        }
      } catch (error) {
        console.error(`Failed to execute workflow rule ${rule.id}:`, error);
        results.push({
          ruleId: rule.id,
          actions: [],
          executed: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }

  /**
   * Evaluate workflow conditions
   */
  private evaluateConditions(conditions: WorkflowCondition[], context: Record<string, any>): boolean {
    for (const condition of conditions) {
      const result = this.evaluateCondition(condition, context);
      if (!result) return false;
    }
    return true;
  }

  private evaluateCondition(condition: WorkflowCondition, context: Record<string, any>): boolean {
    switch (condition.type) {
      case 'task_status':
        const taskStatus = context.taskStatus || context.status;
        return this.compareValues(taskStatus, condition.operator, condition.value);

      case 'date_comparison':
        const dateValue = context[condition.field || 'date'];
        return this.compareDates(dateValue, condition.operator, condition.value);

      case 'field_value':
        const fieldValue = context[condition.field!];
        return this.compareValues(fieldValue, condition.operator, condition.value);

      case 'dependency_status':
        // Check if all dependencies are completed
        const dependencies = context.dependencies || [];
        return dependencies.every((dep: any) => dep.status === 'completed');

      default:
        return false;
    }
  }

  private compareValues(actual: any, operator: string, expected: any): boolean {
    switch (operator) {
      case 'equals': return actual === expected;
      case 'not_equals': return actual !== expected;
      case 'greater_than': return actual > expected;
      case 'less_than': return actual < expected;
      case 'contains': return String(actual).includes(String(expected));
      default: return false;
    }
  }

  private compareDates(actual: Date | string, operator: string, expected: Date | string): boolean {
    const actualDate = new Date(actual);
    const expectedDate = new Date(expected);

    switch (operator) {
      case 'before': return actualDate < expectedDate;
      case 'after': return actualDate > expectedDate;
      case 'equals': return actualDate.getTime() === expectedDate.getTime();
      default: return false;
    }
  }

  /**
   * Execute workflow actions
   */
  private async executeActions(actions: WorkflowAction[], context: Record<string, any>): Promise<WorkflowAction[]> {
    const executedActions = [];

    for (const action of actions) {
      try {
        await this.executeAction(action, context);
        executedActions.push(action);
      } catch (error) {
        console.error('Failed to execute action:', action, error);
        // Continue with other actions even if one fails
      }
    }

    return executedActions;
  }

  private async executeAction(action: WorkflowAction, context: Record<string, any>): Promise<void> {
    switch (action.type) {
      case 'update_task':
        if (action.targetId && action.field) {
          await this.prisma.projectTask.update({
            where: { id: action.targetId },
            data: { [action.field]: action.value },
          });
        }
        break;

      case 'create_task':
        const projectId = context.projectId;
        if (projectId) {
          await this.prisma.projectTask.create({
            data: {
              projectId,
              name: action.value?.name || 'Auto-created task',
              description: action.value?.description,
              status: 'pending',
              priority: action.value?.priority || 'medium',
              estimatedHours: action.value?.estimatedHours || 8,
            },
          });
        }
        break;

      case 'assign_task':
        if (action.targetId && action.assignees?.length) {
          await this.prisma.projectTask.update({
            where: { id: action.targetId },
            data: {
              assignedToId: action.assignees[0],
              status: 'in_progress',
            },
          });
        }
        break;

      case 'update_project':
        if (context.projectId && action.field) {
          await this.prisma.project.update({
            where: { id: context.projectId },
            data: { [action.field]: action.value },
          });
        }
        break;

      case 'send_notification':
        // This would integrate with your notification system
        console.log('Sending notification:', action.message);
        break;

      default:
        console.warn('Unknown action type:', action.type);
    }
  }

  /**
   * Calculate critical path and analyze bottlenecks
   */
  async calculateCriticalPath(projectId: string): Promise<CriticalPathAnalysis> {
    try {
      // Get all tasks with their dependencies
      const tasks = await this.prisma.projectTask.findMany({
        where: { projectId },
        include: {
          dependsOn: {
            include: {
              dependsOn: true,
            },
          },
          dependedBy: {
            include: {
              task: true,
            },
          },
        },
      });

      if (tasks.length === 0) {
      return {
        projectId,
        criticalPath: [],
        totalDuration: 0,
        bottlenecks: [],
        earliestStart: {},
        latestStart: {},
        earliestFinish: {},
        latestFinish: {},
        recommendations: ['No tasks found in project'],
      } as CriticalPathAnalysis;
      }

      // Convert to execution plan format
      const executionPlans = await this.calculateExecutionPlan(tasks, projectId);

      // Find critical path using forward and backward pass
      const { criticalPath, earliestStart, latestStart, earliestFinish, latestFinish } =
        this.performCriticalPathAnalysis(executionPlans);

      // Calculate total project duration (longest path)
      const totalDuration = Math.max(...Object.values(earliestFinish));

      // Identify bottlenecks (tasks with zero slack)
      const bottlenecks = executionPlans
        .map(plan => ({
          taskId: plan.taskId,
          taskName: plan.taskName,
          duration: plan.duration,
          slack: plan.slack,
          isCritical: plan.isCritical,
        }))
        .sort((a, b) => a.slack - b.slack);

      // Generate recommendations
      const recommendations = this.generateCriticalPathRecommendations(bottlenecks, totalDuration);

      return {
        projectId,
        criticalPath,
        totalDuration,
        bottlenecks,
        earliestStart,
        latestStart,
        earliestFinish,
        latestFinish,
        recommendations,
      };
    } catch (error) {
      console.error('Failed to calculate critical path:', error);
      throw new Error('Failed to calculate critical path');
    }
  }

  /**
   * Calculate execution plan for all tasks
   */
  private async calculateExecutionPlan(tasks: any[], projectId: string): Promise<TaskExecutionPlan[]> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { startDate: true },
    });

    const projectStart = project?.startDate || new Date();
    const plans: TaskExecutionPlan[] = [];

    // Create dependency graph
    const taskMap = new Map(tasks.map(task => [task.id, task]));
    const dependencyGraph = this.buildDependencyGraph(tasks);

    // Calculate earliest start/finish times (forward pass)
    const earliestStart = new Map<string, number>();
    const earliestFinish = new Map<string, number>();

    // Tasks with no dependencies start at project start
    const startTasks = tasks.filter(task => task.dependsOn.length === 0);
    startTasks.forEach(task => {
      earliestStart.set(task.id, 0);
      earliestFinish.set(task.id, task.estimatedHours / 8); // Convert hours to days
    });

    // Process tasks in topological order
    const processed = new Set<string>();
    const queue = [...startTasks.map(t => t.id)];

    while (queue.length > 0) {
      const taskId = queue.shift()!;
      if (processed.has(taskId)) continue;

      const task = taskMap.get(taskId)!;
      const duration = task.estimatedHours / 8; // Convert to days

      // Calculate earliest start time based on dependencies
      let maxDependencyFinish = 0;
      for (const dep of task.dependsOn) {
        const depFinish = earliestFinish.get(dep.dependsOnId) || 0;
        const lag = dep.lag / 24; // Convert lag from hours to days
        maxDependencyFinish = Math.max(maxDependencyFinish, depFinish + lag);
      }

      earliestStart.set(taskId, maxDependencyFinish);
      earliestFinish.set(taskId, maxDependencyFinish + duration);

      processed.add(taskId);

      // Add dependent tasks to queue
      for (const dependent of task.dependedBy) {
        if (!processed.has(dependent.taskId)) {
          queue.push(dependent.taskId);
        }
      }
    }

    // Calculate latest start/finish times (backward pass)
    const latestStart = new Map<string, number>();
    const latestFinish = new Map<string, number>();

    const projectEnd = Math.max(...Array.from(earliestFinish.values()));

    // Tasks with no dependents finish at project end
    const endTasks = tasks.filter(task => task.dependedBy.length === 0);
    endTasks.forEach(task => {
      latestFinish.set(task.id, projectEnd);
      latestStart.set(task.id, projectEnd - (task.estimatedHours / 8));
    });

    // Process tasks in reverse topological order
    const reverseProcessed = new Set<string>();
    const reverseQueue = [...endTasks.map(t => t.id)];

    while (reverseQueue.length > 0) {
      const taskId = reverseQueue.shift()!;
      if (reverseProcessed.has(taskId)) continue;

      const task = taskMap.get(taskId)!;
      const duration = task.estimatedHours / 8;

      // Calculate latest finish time based on dependents
      let minDependentStart = Infinity;
      for (const dependent of task.dependedBy) {
        const depStart = latestStart.get(dependent.taskId);
        if (depStart !== undefined) {
          const lag = (dependencyGraph.get(taskId)?.get(dependent.taskId)?.lag || 0) / 24;
          minDependentStart = Math.min(minDependentStart, depStart - lag);
        }
      }

      if (minDependentStart === Infinity) {
        minDependentStart = projectEnd;
      }

      latestFinish.set(taskId, minDependentStart);
      latestStart.set(taskId, minDependentStart - duration);

      reverseProcessed.add(taskId);

      // Add dependency tasks to queue
      for (const dep of task.dependsOn) {
        if (!reverseProcessed.has(dep.dependsOnId)) {
          reverseQueue.push(dep.dependsOnId);
        }
      }
    }

    // Create execution plans
    for (const task of tasks) {
      const taskId = task.id;
      const duration = task.estimatedHours / 8;
      const estStart = earliestStart.get(taskId) || 0;
      const latStart = latestStart.get(taskId) || 0;
      const estFinish = earliestFinish.get(taskId) || duration;
      const latFinish = latestFinish.get(taskId) || duration;

      const slack = latStart - estStart;
      const isCritical = Math.abs(slack) < 0.01; // Consider tasks with < 0.01 days slack as critical

      plans.push({
        taskId,
        taskName: task.name,
        earliestStart: new Date(projectStart.getTime() + estStart * 24 * 60 * 60 * 1000),
        latestStart: new Date(projectStart.getTime() + latStart * 24 * 60 * 60 * 1000),
        earliestFinish: new Date(projectStart.getTime() + estFinish * 24 * 60 * 60 * 1000),
        latestFinish: new Date(projectStart.getTime() + latFinish * 24 * 60 * 60 * 1000),
        duration,
        slack,
        isCritical,
        dependencies: task.dependsOn.map((d: any) => d.dependsOnId),
        dependents: task.dependedBy.map((d: any) => d.taskId),
      });
    }

    return plans;
  }

  /**
   * Build dependency graph for topological sorting
   */
  private buildDependencyGraph(tasks: any[]): Map<string, Map<string, any>> {
    const graph = new Map<string, Map<string, any>>();

    for (const task of tasks) {
      if (!graph.has(task.id)) {
        graph.set(task.id, new Map());
      }

      for (const dep of task.dependsOn) {
        if (!graph.has(dep.dependsOnId)) {
          graph.set(dep.dependsOnId, new Map());
        }
        graph.get(dep.dependsOnId)!.set(task.id, dep);
      }
    }

    return graph;
  }

  /**
   * Perform critical path analysis using forward and backward pass results
   */
  private performCriticalPathAnalysis(executionPlans: TaskExecutionPlan[]): {
    criticalPath: string[];
    earliestStart: Record<string, number>;
    latestStart: Record<string, number>;
    earliestFinish: Record<string, number>;
    latestFinish: Record<string, number>;
  } {
    const criticalTasks = executionPlans.filter(plan => plan.isCritical);
    const criticalPath: string[] = [];

    // Find the longest path through critical tasks
    const processed = new Set<string>();
    const startTasks = criticalTasks.filter(task =>
      !criticalTasks.some(other => other.dependents.includes(task.taskId))
    );

    if (startTasks.length > 0) {
      // For simplicity, start with the first critical task that has no critical dependents
      let currentTask: TaskExecutionPlan | null = startTasks[0] || null;

      while (currentTask && !processed.has(currentTask.taskId)) {
        processed.add(currentTask.taskId);
        criticalPath.push(currentTask.taskId);

        // Find next critical task in the chain
        const nextTasks = criticalTasks.filter(task =>
          currentTask && task.dependencies.includes(currentTask.taskId) && !processed.has(task.taskId)
        );

        currentTask = nextTasks.length > 0 ? nextTasks[0] : null;
      }
    }

    // Convert dates back to day offsets for the response
    const earliestStart: Record<string, number> = {};
    const latestStart: Record<string, number> = {};
    const earliestFinish: Record<string, number> = {};
    const latestFinish: Record<string, number> = {};

    executionPlans.forEach(plan => {
      earliestStart[plan.taskId] = (plan.earliestStart.getTime() - plan.earliestStart.getTime()) / (24 * 60 * 60 * 1000);
      latestStart[plan.taskId] = (plan.latestStart.getTime() - plan.earliestStart.getTime()) / (24 * 60 * 60 * 1000);
      earliestFinish[plan.taskId] = (plan.earliestFinish.getTime() - plan.earliestStart.getTime()) / (24 * 60 * 60 * 1000);
      latestFinish[plan.taskId] = (plan.latestFinish.getTime() - plan.earliestStart.getTime()) / (24 * 60 * 60 * 1000);
    });

    return {
      criticalPath,
      earliestStart,
      latestStart,
      earliestFinish,
      latestFinish,
    };
  }

  /**
   * Generate recommendations based on critical path analysis
   */
  private generateCriticalPathRecommendations(bottlenecks: any[], totalDuration: number): string[] {
    const recommendations: string[] = [];

    const criticalTasks = bottlenecks.filter(b => b.isCritical);
    const highSlackTasks = bottlenecks.filter(b => b.slack > 5);

    if (criticalTasks.length > 0) {
      recommendations.push(`Focus on ${criticalTasks.length} critical path tasks to avoid project delays`);
    }

    if (highSlackTasks.length > 0) {
      recommendations.push(`${highSlackTasks.length} tasks have significant slack and can be delayed if needed`);
    }

    const longestTasks = bottlenecks
      .filter(b => b.duration > 10)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 3);

    if (longestTasks.length > 0) {
      recommendations.push(`Consider breaking down long tasks: ${longestTasks.map(t => t.taskName).join(', ')}`);
    }

    if (totalDuration > 90) {
      recommendations.push('Project duration exceeds 90 days - consider phase-based delivery');
    }

    return recommendations;
  }

  /**
   * Get workflow execution history
   */
  async getWorkflowExecutionHistory(projectId: string, limit: number = 50): Promise<any[]> {
    // This would require a separate table to track workflow executions
    // For now, return empty array
    return [];
  }

  /**
   * Validate workflow rule configuration
   */
  validateWorkflowRule(rule: Partial<WorkflowRule>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!rule.name?.trim()) {
      errors.push('Rule name is required');
    }

    if (!rule.trigger) {
      errors.push('Trigger is required');
    }

    if (!rule.actions?.length) {
      errors.push('At least one action is required');
    }

    const validTriggers = ['task_completed', 'milestone_reached', 'date_reached', 'dependency_met'];
    if (rule.trigger && !validTriggers.includes(rule.trigger)) {
      errors.push('Invalid trigger type');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export const createWorkflowService = (prisma: PrismaClient): WorkflowService => {
  return new WorkflowService(prisma);
};
