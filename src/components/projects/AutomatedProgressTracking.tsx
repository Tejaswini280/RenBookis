import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { LoadingSpinner } from '../ui/Loading';
import {
  TrendingUp,
  TrendingDown,
  Target,
  AlertCircle,
  CheckCircle,
  Clock,
  RefreshCw,
  BarChart3,
  Zap
} from 'lucide-react';
import { aiProjectManagementService, ProgressAnalysis } from '../../services/aiProjectManagementService';
import { toast } from '../../hooks/use-toast';

interface AutomatedProgressTrackingProps {
  projectId: string;
  projectName: string;
}

export const AutomatedProgressTracking: React.FC<AutomatedProgressTrackingProps> = ({
  projectId,
  projectName
}) => {
  const [analysis, setAnalysis] = useState<ProgressAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    loadProgressAnalysis();
  }, [projectId]);

  const loadProgressAnalysis = async () => {
    setIsLoading(true);
    try {
      const progressData = await aiProjectManagementService.analyzeProjectProgress(projectId);
      setAnalysis(progressData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to load progress analysis:', error);
      toast('Failed to load progress analysis', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'critical': return 'text-red-600 bg-red-100 dark:bg-red-900/20';
      case 'high': return 'text-orange-600 bg-orange-100 dark:bg-orange-900/20';
      case 'medium': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20';
      default: return 'text-green-600 bg-green-100 dark:bg-green-900/20';
    }
  };

  const getVelocityIndicator = (velocity: number) => {
    if (velocity >= 1.2) return { icon: TrendingUp, color: 'text-green-600', text: 'Ahead of schedule' };
    if (velocity >= 0.8) return { icon: Target, color: 'text-blue-600', text: 'On track' };
    return { icon: TrendingDown, color: 'text-red-600', text: 'Behind schedule' };
  };

  if (isLoading && !analysis) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <LoadingSpinner />
            <span className="ml-2">Analyzing project progress...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analysis) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center py-8">
            <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              Progress Analysis Unavailable
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              AI progress analysis could not be generated for this project.
            </p>
            <Button onClick={loadProgressAnalysis} disabled={isLoading}>
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const velocityIndicator = getVelocityIndicator(analysis.currentVelocity);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600" />
              AI Progress Analysis
            </CardTitle>
            <div className="flex items-center gap-2">
              {lastUpdated && (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Last updated: {lastUpdated.toLocaleString()}
                </span>
              )}
              <Button
                onClick={loadProgressAnalysis}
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
            AI-powered velocity analysis for <strong>{projectName}</strong>
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
              <div className="flex items-center justify-center mb-2">
                <velocityIndicator.icon className={`h-8 w-8 ${velocityIndicator.color}`} />
              </div>
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                {analysis.currentVelocity.toFixed(2)}x
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Current Velocity</div>
              <Badge variant="secondary" >
                {velocityIndicator.text}
              </Badge>
            </div>

            <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
              <Clock className="h-8 w-8 mx-auto mb-2 text-blue-600" />
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                {new Date(analysis.projectedCompletion).toLocaleDateString()}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Projected Completion</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Confidence: {analysis.confidence}%
              </div>
            </div>

            <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
              <AlertCircle className={`h-8 w-8 mx-auto mb-2 ${getRiskColor(analysis.riskLevel).split(' ')[0]}`} />
              <div className={`text-3xl font-bold mb-1 ${getRiskColor(analysis.riskLevel).split(' ')[0]}`}>
                {analysis.riskLevel.toUpperCase()}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Risk Level</div>
              <Badge variant={getRiskColor(analysis.riskLevel) as 'secondary' | 'danger' | 'warning' | 'success'} aria-label={`Risk Level: ${analysis.riskLevel}`}>
                {analysis.riskLevel}
              </Badge>
            </div>
          </div>

          {/* Confidence Meter */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Analysis Confidence
              </h3>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {analysis.confidence}% confident
              </span>
            </div>
            <Progress value={analysis.confidence} className="h-3" />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
              <span>Low</span>
              <span>Medium</span>
              <span>High</span>
            </div>
          </div>

          {/* Bottlenecks */}
          {analysis.bottlenecks.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-600" />
                Identified Bottlenecks
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analysis.bottlenecks.map((bottleneck, index) => (
                  <div key={index} className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="h-4 w-4 text-red-600" />
                      <span className="font-medium text-gray-900 dark:text-gray-100">Bottleneck</span>
                    </div>
                    <p className="text-sm text-gray-900 dark:text-gray-100">{bottleneck}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {analysis.recommendations.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                AI Recommendations
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analysis.recommendations.map((recommendation, index) => (
                  <div key={index} className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-gray-900 dark:text-gray-100">Recommendation</span>
                    </div>
                    <p className="text-sm text-gray-900 dark:text-gray-100">{recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Velocity Trend */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Velocity Analysis
            </h3>
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                    {analysis.currentVelocity.toFixed(2)}x
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Current Sprint Velocity</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                    {((analysis.currentVelocity - 1) * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">vs Target Velocity</div>
                </div>
                <div>
                  <div className={`text-2xl font-bold mb-1 ${velocityIndicator.color}`}>
                    {velocityIndicator.text}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Overall Status</div>
                </div>
              </div>
            </div>
          </div>

          {/* Risk Mitigation Actions */}
          {analysis.riskLevel !== 'low' && (
            <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-5 w-5 text-orange-600" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Risk Mitigation Required
                </h3>
              </div>
              <p className="text-gray-900 dark:text-gray-100 mb-3">
                This project is currently at <strong>{analysis.riskLevel} risk</strong> of not meeting its deadlines.
                Consider implementing the AI recommendations above to improve project velocity and reduce bottlenecks.
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary">
                  View Detailed Report
                </Button>
                <Button size="sm">
                  Schedule Team Review
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
