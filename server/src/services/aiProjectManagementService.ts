import { PrismaClient } from '@prisma/client';
import { OpenAI } from './aiCategorizationService';

export interface ProjectPlanRequest {
  name: string;
  description: string;
  budget?: number;
  duration?: number; // in weeks
  teamSize?: number;
  complexity?: 'low' | 'medium' | 'high';
  industry?: string;
  companyId: string;
}

export interface ProjectPlan {
  phases: ProjectPhase[];
  milestones: Milestone[];
  risks: RiskAssessment[];
  resourceRequirements: ResourceRequirement[];
  timeline: TimelineEstimate;
  budgetBreakdown: BudgetBreakdown;
  successFactors: string[];
  recommendations: string[];
}

export interface ProjectPhase {
  name: string;
  description: string;
  duration: number; // in weeks
  deliverables: string[];
  dependencies: string[];
  requiredSkills: string[];
  estimatedEffort: number; // in person-hours
}

export interface Milestone {
  name: string;
  description: string;
  dueDate: string;
  deliverables: string[];
  successCriteria: string[];
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export interface RiskAssessment {
  risk: string;
  probability: 'low' | 'medium' | 'high';
  impact: 'low' | 'medium' | 'high';
  mitigation: string;
  owner: string;
  monitoring: string;
}

export interface ResourceRequirement {
  role: string;
  requiredSkills: string[];
  allocationPercentage: number;
  duration: number; // in weeks
  availability: 'immediate' | 'short-term' | 'long-term';
  priority: 'low' | 'medium' | 'high';
}

export interface TimelineEstimate {
  optimistic: number; // in weeks
  pessimistic: number; // in weeks
  mostLikely: number; // in weeks
  confidence: number; // 0-100
  criticalPath: string[];
  bottlenecks: string[];
}

export interface BudgetBreakdown {
  total: number;
  labor: number;
  materials: number;
  overhead: number;
  contingency: number;
  breakdown: Array<{
    category: string;
    amount: number;
    percentage: number;
    justification: string;
  }>;
}

export interface ProgressAnalysis {
  projectId: string;
  currentVelocity: number;
  projectedCompletion: string;
  bottlenecks: string[];
  recommendations: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
}

export interface TeamOptimization {
  projectId: string;
  currentTeam: TeamMember[];
  recommendedChanges: TeamRecommendation[];
  skillGaps: SkillGap[];
  workloadBalance: WorkloadAnalysis;
  diversityScore: number;
  collaborationPotential: number;
}

export interface TeamMember {
  employeeId: string;
  name: string;
  role: string;
  skills: string[];
  currentWorkload: number; // percentage
  availability: number; // percentage
  performance: number; // 1-5 rating
}

export interface TeamRecommendation {
  action: 'add' | 'remove' | 'reassign' | 'train';
  employeeId?: string;
  role?: string;
  skills?: string[];
  reasoning: string;
  impact: number; // expected improvement
  urgency: 'low' | 'medium' | 'high';
}

export interface SkillGap {
  skill: string;
  currentLevel: number; // 1-5
  requiredLevel: number; // 1-5
  gap: number;
  affectedRoles: string[];
  trainingRecommendation: string;
}

export interface WorkloadAnalysis {
  overallBalance: number; // 0-100, higher is better
  overloadedMembers: string[];
  underutilizedMembers: string[];
  recommendations: string[];
}

export class AIProjectManagementService {
  private openai: OpenAI;
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Generate a comprehensive project plan using AI
   */
  async generateProjectPlan(request: ProjectPlanRequest): Promise<ProjectPlan> {
    try {
      // Get company context
      const company = await this.prisma.company.findUnique({
        where: { id: request.companyId },
        include: {
          employees: {
            select: {
              id: true,
              name: true,
              role: true,
              department: true,
              position: true,
            },
          },
          projects: {
            select: {
              name: true,
              status: true,
              budget: true,
              startDate: true,
              endDate: true,
            },
            take: 10,
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!company) {
        throw new Error('Company not found');
      }

      const prompt = this.buildProjectPlanPrompt(request, company);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `You are an expert project manager and AI consultant specializing in creating comprehensive project plans.
            You have extensive experience in various industries and understand modern project management methodologies.
            Your task is to create detailed, actionable project plans that consider risks, resources, timelines, and budgets.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 4000,
        temperature: 0.3,
      });

      const result = response.choices[0]?.message?.content;
      if (!result) {
        throw new Error('No response from AI service');
      }

      return this.parseProjectPlanResponse(result);
    } catch (error) {
      console.error('AI Project Planning Error:', error);
      throw new Error('Failed to generate project plan');
    }
  }

  /**
   * Analyze project progress and provide insights
   */
  async analyzeProgress(projectId: string): Promise<ProgressAnalysis> {
    try {
      const project = await this.prisma.project.findUnique({
        where: { id: projectId },
        include: {
          assignments: {
            include: {
              employee: true,
            },
          },
          expenses: {
            select: {
              amount: true,
              date: true,
              category: true,
            },
          },
        },
      });

      // Get time entries separately
      const timeEntries = await this.prisma.timeEntry.findMany({
        where: {
          projectId,
          date: {
            gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // Last 90 days
          },
        },
        include: {
          employee: true,
        },
      });

      if (!project) {
        throw new Error('Project not found');
      }

      const prompt = this.buildProgressAnalysisPrompt(project, timeEntries);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `You are an expert project analyst specializing in progress tracking and predictive analytics.
            Analyze project data to identify trends, bottlenecks, and provide actionable recommendations.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 2000,
        temperature: 0.2,
      });

      const result = response.choices[0]?.message?.content;
      if (!result) {
        throw new Error('No response from AI service');
      }

      return this.parseProgressAnalysisResponse(result, projectId);
    } catch (error) {
      console.error('AI Progress Analysis Error:', error);
      throw new Error('Failed to analyze project progress');
    }
  }

  /**
   * Optimize team composition for a project
   */
  async optimizeTeam(projectId: string): Promise<TeamOptimization> {
    try {
      const project = await this.prisma.project.findUnique({
        where: { id: projectId },
        include: {
          assignments: {
            include: {
              employee: {
                include: {
                  professional: true,
                  hobbies: true,
                },
              },
            },
          },
        },
      });

      // Get time entries separately
      const timeEntries = await this.prisma.timeEntry.findMany({
        where: {
          projectId,
          date: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
        include: {
          employee: true,
        },
      });

      if (!project) {
        throw new Error('Project not found');
      }

      // Get all available employees for potential recommendations
      const allEmployees = await this.prisma.employee.findMany({
        where: { companyId: project.companyId },
        include: {
          professional: true,
          hobbies: true,
        },
      });

      const prompt = this.buildTeamOptimizationPrompt(project, allEmployees, timeEntries);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `You are an expert HR consultant and team optimization specialist.
            Analyze team composition, skills, workload, and provide recommendations for optimal team performance.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 3000,
        temperature: 0.3,
      });

      const result = response.choices[0]?.message?.content;
      if (!result) {
        throw new Error('No response from AI service');
      }

      return this.parseTeamOptimizationResponse(result, projectId);
    } catch (error) {
      console.error('AI Team Optimization Error:', error);
      throw new Error('Failed to optimize team');
    }
  }

  /**
   * Assess project risks using AI
   */
  async assessRisks(projectId: string): Promise<RiskAssessment[]> {
    try {
      const project = await this.prisma.project.findUnique({
        where: { id: projectId },
        include: {
          assignments: {
            include: {
              employee: true,
            },
          },
          client: true,
          expenses: true,
        },
      });

      if (!project) {
        throw new Error('Project not found');
      }

      const prompt = this.buildRiskAssessmentPrompt(project);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `You are a risk management expert specializing in project risk assessment.
            Identify potential risks, assess their probability and impact, and provide mitigation strategies.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 2500,
        temperature: 0.2,
      });

      const result = response.choices[0]?.message?.content;
      if (!result) {
        throw new Error('No response from AI service');
      }

      return this.parseRiskAssessmentResponse(result);
    } catch (error) {
      console.error('AI Risk Assessment Error:', error);
      throw new Error('Failed to assess project risks');
    }
  }

  private buildProjectPlanPrompt(request: ProjectPlanRequest, company: any): string {
    return `
Project Planning Request:

Project Details:
- Name: ${request.name}
- Description: ${request.description}
- Budget: ${request.budget || 'Not specified'}
- Duration: ${request.duration || 'Not specified'} weeks
- Team Size: ${request.teamSize || 'Not specified'}
- Complexity: ${request.complexity || 'medium'}
- Industry: ${request.industry || 'general'}

Company Context:
- Total Employees: ${company.employees.length}
- Recent Projects: ${company.projects.slice(0, 5).map((p: any) => `${p.name} (${p.status})`).join(', ')}

Available Team Members:
${company.employees.map((emp: any) => `- ${emp.name}: ${emp.role} in ${emp.department} (${emp.position})`).join('\n')}

Please create a comprehensive project plan including:
1. Project phases with deliverables and dependencies
2. Key milestones with success criteria
3. Risk assessment with mitigation strategies
4. Resource requirements by role
5. Timeline estimates with confidence levels
6. Budget breakdown with justifications
7. Success factors and recommendations

Format the response as a structured JSON object.`;
  }

  private buildProgressAnalysisPrompt(project: any, timeEntries: any[]): string {
    const now = new Date();
    const startDate = new Date(project.startDate);
    const endDate = project.endDate ? new Date(project.endDate) : null;
    const progress = endDate ? Math.min(100, ((now.getTime() - startDate.getTime()) / (endDate.getTime() - startDate.getTime())) * 100) : 50;

    return `
Project Progress Analysis:

Project: ${project.name}
Status: ${project.status}
Progress: ${progress.toFixed(1)}%
Budget: ${project.budget || 'Not set'}
Duration: ${startDate.toISOString().split('T')[0]} to ${endDate?.toISOString().split('T')[0] || 'TBD'}

Team Assignments:
${project.assignments.map((a: any) => {
  const memberTimeEntries = timeEntries.filter(te => te.employeeId === a.employeeId);
  return `- ${a.employee.name}: ${a.role} (${memberTimeEntries.length} time entries, ${memberTimeEntries.reduce((sum: number, te: any) => sum + te.hours, 0)} hours)`;
}).join('\n')}

Expenses to Date: $${project.expenses.reduce((sum: number, e: any) => sum + Number(e.amount), 0).toFixed(2)}

Please analyze:
1. Current project velocity and completion trajectory
2. Potential bottlenecks and risks
3. Recommendations for improvement
4. Confidence level in meeting deadlines
5. Resource utilization effectiveness

Format as JSON.`;
  }

  private buildTeamOptimizationPrompt(project: any, allEmployees: any[], timeEntries: any[]): string {
    return `
Team Optimization Analysis:

Project: ${project.name}
Current Team:
${project.assignments.map((a: any) => {
  const memberTimeEntries = timeEntries.filter(te => te.employeeId === a.employeeId);
  const recentHours = memberTimeEntries.reduce((sum: number, te: any) => sum + te.hours, 0);
  return `- ${a.employee.name}: ${a.role}
    Skills: ${a.employee.professional?.map((p: any) => p.skills?.join(', ')).join(', ') || 'Not specified'}
    Recent Hours: ${recentHours}
    Performance: TBD`;
}).join('\n')}

Available Employees:
${allEmployees.filter(emp => !project.assignments.some((a: any) => a.employeeId === emp.id)).map(emp => `- ${emp.name}: ${emp.role}
  Skills: ${emp.professional?.map((p: any) => p.skills?.join(', ')).join(', ') || 'Not specified'}`).join('\n')}

Please analyze:
1. Current team composition effectiveness
2. Skill gaps and redundancies
3. Workload balance
4. Recommended team changes
5. Diversity and collaboration potential
6. Training needs

Format as JSON.`;
  }

  private buildRiskAssessmentPrompt(project: any): string {
    return `
Risk Assessment for Project: ${project.name}

Project Details:
- Budget: ${project.budget || 'Not set'}
- Timeline: ${project.startDate} to ${project.endDate || 'TBD'}
- Team Size: ${project.assignments.length}
- Client: ${project.client?.name || 'Internal'}

Current Expenses: $${project.expenses.reduce((sum: number, e: any) => sum + Number(e.amount), 0).toFixed(2)}

Please identify and assess risks including:
1. Technical risks (technology, complexity, dependencies)
2. Resource risks (team availability, skills, workload)
3. Schedule risks (timeline, dependencies, critical path)
4. Budget risks (cost overruns, scope creep)
5. External risks (client changes, market conditions, regulations)

For each risk, provide:
- Probability (low/medium/high)
- Impact (low/medium/high)
- Mitigation strategy
- Risk owner
- Monitoring approach

Format as JSON array.`;
  }

  private parseProjectPlanResponse(response: string): ProjectPlan {
    try {
      // Clean the response to extract JSON
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Validate and structure the response
      return {
        phases: parsed.phases || [],
        milestones: parsed.milestones || [],
        risks: parsed.risks || [],
        resourceRequirements: parsed.resourceRequirements || [],
        timeline: parsed.timeline || {
          optimistic: 0,
          pessimistic: 0,
          mostLikely: 0,
          confidence: 50,
          criticalPath: [],
          bottlenecks: [],
        },
        budgetBreakdown: parsed.budgetBreakdown || {
          total: 0,
          labor: 0,
          materials: 0,
          overhead: 0,
          contingency: 0,
          breakdown: [],
        },
        successFactors: parsed.successFactors || [],
        recommendations: parsed.recommendations || [],
      };
    } catch (error) {
      console.error('Failed to parse project plan response:', error);
      throw new Error('Invalid AI response format');
    }
  }

  private parseProgressAnalysisResponse(response: string, projectId: string): ProgressAnalysis {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return {
        projectId,
        currentVelocity: parsed.currentVelocity || 1,
        projectedCompletion: parsed.projectedCompletion || new Date().toISOString().split('T')[0],
        bottlenecks: parsed.bottlenecks || [],
        recommendations: parsed.recommendations || [],
        riskLevel: parsed.riskLevel || 'medium',
        confidence: parsed.confidence || 70,
      };
    } catch (error) {
      console.error('Failed to parse progress analysis response:', error);
      throw new Error('Invalid AI response format');
    }
  }

  private parseTeamOptimizationResponse(response: string, projectId: string): TeamOptimization {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return {
        projectId,
        currentTeam: parsed.currentTeam || [],
        recommendedChanges: parsed.recommendedChanges || [],
        skillGaps: parsed.skillGaps || [],
        workloadBalance: parsed.workloadBalance || {
          overallBalance: 50,
          overloadedMembers: [],
          underutilizedMembers: [],
          recommendations: [],
        },
        diversityScore: parsed.diversityScore || 50,
        collaborationPotential: parsed.collaborationPotential || 70,
      };
    } catch (error) {
      console.error('Failed to parse team optimization response:', error);
      throw new Error('Invalid AI response format');
    }
  }

  private parseRiskAssessmentResponse(response: string): RiskAssessment[] {
    try {
      const parsed = JSON.parse(response);
      return Array.isArray(parsed) ? parsed : parsed.risks || [];
    } catch (error) {
      console.error('Failed to parse risk assessment response:', error);
      return [];
    }
  }
}

export const getAIProjectManagementService = (prisma: PrismaClient): AIProjectManagementService => {
  return new AIProjectManagementService(prisma);
};
