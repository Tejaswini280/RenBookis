import { api } from '../lib/api';

export interface ProjectPlanRequest {
  name: string;
  description: string;
  budget?: number;
  duration?: number; // in weeks
  teamSize?: number;
  complexity?: 'low' | 'medium' | 'high';
  industry?: string;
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

export interface AIInsightsSummary {
  insights: Array<{
    projectId: string;
    projectName: string;
    progress: ProgressAnalysis;
    risks: RiskAssessment[];
    teamOptimization: {
      workloadBalance: number;
      skillGaps: number;
      recommendations: number;
    };
  }>;
  summary: {
    totalProjects: number;
    analyzedProjects: number;
    highRiskProjects: number;
    projectsNeedingOptimization: number;
  };
}

class AIProjectManagementFrontendService {
  /**
   * Generate a comprehensive project plan using AI
   */
  async generateProjectPlan(request: ProjectPlanRequest): Promise<ProjectPlan> {
    try {
      const response = await api.post('/ai/project-management/project-plan', request);
      return response.data;
    } catch (error: any) {
      console.warn('AI project planning failed:', error);
      throw error;
    }
  }

  /**
   * Assess project risks using AI
   */
  async assessProjectRisks(projectId: string): Promise<RiskAssessment[]> {
    try {
      const response = await api.get(`/ai/project-management/projects/${projectId}/risks`);
      return response.data.risks;
    } catch (error: any) {
      console.warn('AI risk assessment failed:', error);
      throw error;
    }
  }

  /**
   * Analyze project progress using AI
   */
  async analyzeProjectProgress(projectId: string): Promise<ProgressAnalysis> {
    try {
      const response = await api.get(`/ai/project-management/projects/${projectId}/progress`);
      return response.data;
    } catch (error: any) {
      console.warn('AI progress analysis failed:', error);
      throw error;
    }
  }

  /**
   * Optimize team composition using AI
   */
  async optimizeTeamComposition(projectId: string): Promise<TeamOptimization> {
    try {
      const response = await api.get(`/ai/project-management/projects/${projectId}/team-optimization`);
      return response.data;
    } catch (error: any) {
      console.warn('AI team optimization failed:', error);
      throw error;
    }
  }

  /**
   * Get AI insights for all projects (dashboard summary)
   */
  async getAIInsights(): Promise<AIInsightsSummary> {
    try {
      const response = await api.get('/ai/project-management/projects/insights');
      return response.data;
    } catch (error: any) {
      console.warn('AI insights failed:', error);
      throw error;
    }
  }

  /**
   * Check if AI services are available
   */
  async checkAIServiceHealth(): Promise<{
    available: boolean;
    services: Record<string, boolean>;
  }> {
    try {
      // Test basic connectivity to AI endpoints
      const results = await Promise.allSettled([
        api.get('/ai/project-management/projects/insights').catch(() => false),
      ]);

      return {
        available: results.some(result => result.status === 'fulfilled'),
        services: {
          projectPlanning: results[0]?.status === 'fulfilled',
        }
      };
    } catch {
      return {
        available: false,
        services: {
          projectPlanning: false,
        }
      };
    }
  }
}

export const aiProjectManagementService = new AIProjectManagementFrontendService();
