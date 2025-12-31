import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { LoadingSpinner } from '../ui/Loading';
import {
  Users,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  UserPlus,
  UserMinus,
  RefreshCw,
  Target,
  Brain,
  Zap
} from 'lucide-react';
import { aiProjectManagementService, TeamOptimization } from '../../services/aiProjectManagementService';
import { toast } from '../../hooks/use-toast';

interface ResourceOptimizationProps {
  projectId: string;
  projectName: string;
}

export const ResourceOptimization: React.FC<ResourceOptimizationProps> = ({
  projectId,
  projectName
}) => {
  const [optimization, setOptimization] = useState<TeamOptimization | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    loadTeamOptimization();
  }, [projectId]);

  const loadTeamOptimization = async () => {
    setIsLoading(true);
    try {
      const optimizationData = await aiProjectManagementService.optimizeTeamComposition(projectId);
      setOptimization(optimizationData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to load team optimization:', error);
      toast('Failed to load team optimization', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const getActionIcon = (action: string): React.ReactNode => {
    switch (action) {
      case 'add': return <UserPlus className="h-4 w-4 text-green-600" />;
      case 'remove': return <UserMinus className="h-4 w-4 text-red-600" />;
      case 'reassign': return <Users className="h-4 w-4 text-blue-600" />;
      case 'train': return <Target className="h-4 w-4 text-purple-600" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  const getActionColor = (action: string): 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'gray' => {
    switch (action) {
      case 'add': return 'success';
      case 'remove': return 'danger';
      case 'reassign': return 'primary';
      case 'train': return 'warning';
      default: return 'gray';
    }
  };

  const getUrgencyColor = (urgency: string): 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'gray' => {
    switch (urgency) {
      case 'high': return 'danger';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'gray';
    }
  };

  if (isLoading && !optimization) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <LoadingSpinner />
            <span className="ml-2">Optimizing team composition...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!optimization) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center py-8">
            <Brain className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              Team Optimization Unavailable
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              AI team optimization could not be generated for this project.
            </p>
            <Button onClick={loadTeamOptimization} disabled={isLoading}>
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-blue-600" />
              AI Team Optimization
            </CardTitle>
            <div className="flex items-center gap-2">
              {lastUpdated && (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Last updated: {lastUpdated.toLocaleString()}
                </span>
              )}
              <Button
                onClick={loadTeamOptimization}
                disabled={isLoading}
                size="sm"
                variant="secondary"
              >
                {isLoading ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            AI-powered team composition recommendations for <strong>{projectName}</strong>
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
              <Users className="h-8 w-8 mx-auto mb-2 text-blue-600" />
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                {optimization.workloadBalance.overallBalance}%
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Workload Balance</div>
              <Progress value={optimization.workloadBalance.overallBalance} className="mt-2 h-2" />
            </div>

            <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
              <Target className="h-8 w-8 mx-auto mb-2 text-purple-600" />
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                {optimization.skillGaps.length}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Skill Gaps</div>
              <Badge variant={optimization.skillGaps.length > 3 ? 'danger' : optimization.skillGaps.length > 0 ? 'warning' : 'secondary'} >
                {optimization.skillGaps.length > 0 ? 'Action needed' : 'Optimal'}
              </Badge>
            </div>

            <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
              <TrendingUp className="h-8 w-8 mx-auto mb-2 text-green-600" />
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                {optimization.diversityScore}%
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Diversity Score</div>
              <Progress value={optimization.diversityScore} className="mt-2 h-2" />
            </div>

            <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
              <Zap className="h-8 w-8 mx-auto mb-2 text-orange-600" />
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                {optimization.collaborationPotential}%
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Collaboration</div>
              <Progress value={optimization.collaborationPotential} className="mt-2 h-2" />
            </div>
          </div>

          {/* Workload Analysis */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Workload Analysis
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">Overloaded Members</span>
                </div>
                {optimization.workloadBalance.overloadedMembers.length > 0 ? (
                  <ul className="text-sm text-gray-900 dark:text-gray-100 space-y-1">
                    {optimization.workloadBalance.overloadedMembers.map((member, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-600 rounded-full"></div>
                        {member}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-400">No overloaded members</p>
                )}
              </div>

              <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">Underutilized Members</span>
                </div>
                {optimization.workloadBalance.underutilizedMembers.length > 0 ? (
                  <ul className="text-sm text-gray-900 dark:text-gray-100 space-y-1">
                    {optimization.workloadBalance.underutilizedMembers.map((member, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                        {member}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-400">No underutilized members</p>
                )}
              </div>

              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-5 w-5 text-blue-600" />
                  <span className="font-medium text-gray-900 dark:text-gray-100">Recommendations</span>
                </div>
                {optimization.workloadBalance.recommendations.length > 0 ? (
                  <ul className="text-sm text-gray-900 dark:text-gray-100 space-y-1">
                    {optimization.workloadBalance.recommendations.slice(0, 3).map((rec, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                        {rec}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-400">Workload is balanced</p>
                )}
              </div>
            </div>
          </div>

          {/* Team Recommendations */}
          {optimization.recommendedChanges.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                AI Team Recommendations
              </h3>
              <div className="space-y-4">
                {optimization.recommendedChanges
                  .sort((a, b) => {
                    const urgencyOrder = { high: 3, medium: 2, low: 1 };
                    return urgencyOrder[b.urgency as keyof typeof urgencyOrder] - urgencyOrder[a.urgency as keyof typeof urgencyOrder];
                  })
                  .map((recommendation, index) => (
                    <div key={index} className="p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${getActionColor(recommendation.action)}`}>
                            {getActionIcon(recommendation.action)}
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-gray-100 capitalize">
                              {recommendation.action} {recommendation.role || recommendation.employeeId}
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {recommendation.reasoning}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Badge variant={getUrgencyColor(recommendation.urgency) as any}>
                            {recommendation.urgency} priority
                          </Badge>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            Impact: +{recommendation.impact}%
                          </div>
                        </div>
                      </div>

                      {recommendation.skills && recommendation.skills.length > 0 && (
                        <div className="mt-3">
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Required Skills: </span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {recommendation.skills.map((skill, i) => (
                              <Badge key={i} variant="secondary" >
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Skill Gaps */}
          {optimization.skillGaps.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-orange-600" />
                Skill Gaps Identified
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {optimization.skillGaps.map((gap, index) => (
                  <div key={index} className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">{gap.skill}</h4>
                      <Badge variant="warning" >
                        Gap: {gap.gap}/5
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      Current: {gap.currentLevel}/5 | Required: {gap.requiredLevel}/5
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      <strong>Affected roles:</strong> {gap.affectedRoles.join(', ')}
                    </div>
                    {gap.trainingRecommendation && (
                      <div className="mt-2 p-2 bg-white dark:bg-gray-800 rounded text-sm">
                        <strong>Recommendation:</strong> {gap.trainingRecommendation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Optimization Summary */}
          <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <Brain className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                AI Optimization Summary
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="font-medium text-gray-900 dark:text-gray-100">Team Health</div>
                <div className="text-gray-600 dark:text-gray-400">
                  {optimization.workloadBalance.overallBalance > 70 ? 'Excellent' :
                   optimization.workloadBalance.overallBalance > 50 ? 'Good' :
                   optimization.workloadBalance.overallBalance > 30 ? 'Needs attention' : 'Critical'}
                </div>
              </div>
              <div>
                <div className="font-medium text-gray-900 dark:text-gray-100">Optimization Potential</div>
                <div className="text-gray-600 dark:text-gray-400">
                  {optimization.recommendedChanges.length > 5 ? 'High impact available' :
                   optimization.recommendedChanges.length > 2 ? 'Moderate improvements possible' :
                   optimization.recommendedChanges.length > 0 ? 'Minor optimizations' : 'Optimal configuration'}
                </div>
              </div>
              <div>
                <div className="font-medium text-gray-900 dark:text-gray-100">Next Steps</div>
                <div className="text-gray-600 dark:text-gray-400">
                  {optimization.skillGaps.length > 0 ? 'Address skill gaps' :
                   optimization.recommendedChanges.length > 0 ? 'Implement team changes' :
                   'Monitor and maintain'}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
