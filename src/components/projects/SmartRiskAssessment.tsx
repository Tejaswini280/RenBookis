import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { LoadingSpinner } from '../ui/Loading';
import {
  AlertTriangle,
  TrendingUp,
  Shield,
  Target,
  RefreshCw
} from 'lucide-react';
import { aiProjectManagementService, RiskAssessment } from '../../services/aiProjectManagementService';
import { toast } from '../../hooks/use-toast';

interface SmartRiskAssessmentProps {
  projectId: string;
  projectName: string;
}

export const SmartRiskAssessment: React.FC<SmartRiskAssessmentProps> = ({
  projectId,
  projectName
}) => {
  const [risks, setRisks] = useState<RiskAssessment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    loadRiskAssessment();
  }, [projectId]);

  const loadRiskAssessment = async () => {
    setIsLoading(true);
    try {
      const riskData = await aiProjectManagementService.assessProjectRisks(projectId);
      setRisks(riskData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to load risk assessment:', error);
      toast('Failed to load risk assessment', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const getRiskSeverity = (probability: string, impact: string): 'low' | 'medium' | 'high' | 'critical' => {
    const probScore = { low: 1, medium: 2, high: 3 }[probability] || 1;
    const impactScore = { low: 1, medium: 2, high: 3 }[impact] || 1;
    const totalScore = probScore * impactScore;

    if (totalScore >= 6) return 'critical';
    if (totalScore >= 4) return 'high';
    if (totalScore >= 2) return 'medium';
    return 'low';
  };

  const getSeverityColor = (severity: 'low' | 'medium' | 'high' | 'critical') => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300';
      default: return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300';
    }
  };

  const getRiskIcon = (severity: 'low' | 'medium' | 'high' | 'critical') => {
    switch (severity) {
      case 'critical': return <AlertTriangle className="h-4 w-4" />;
      case 'high': return <Shield className="h-4 w-4" />;
      case 'medium': return <TrendingUp className="h-4 w-4" />;
      default: return <Target className="h-4 w-4" />;
    }
  };

  const getRiskStats = () => {
    const total = risks.length;
    const critical = risks.filter(r => getRiskSeverity(r.probability, r.impact) === 'critical').length;
    const high = risks.filter(r => getRiskSeverity(r.probability, r.impact) === 'high').length;
    const medium = risks.filter(r => getRiskSeverity(r.probability, r.impact) === 'medium').length;
    const low = risks.filter(r => getRiskSeverity(r.probability, r.impact) === 'low').length;

    return { total, critical, high, medium, low };
  };

  const stats = getRiskStats();

  if (isLoading && risks.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <LoadingSpinner />
            <span className="ml-2">Analyzing project risks...</span>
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
              <Shield className="h-5 w-5 text-blue-600" />
              Smart Risk Assessment
            </CardTitle>
            <div className="flex items-center gap-2">
              {lastUpdated && (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Last updated: {lastUpdated.toLocaleString()}
                </span>
              )}
              <Button
                onClick={loadRiskAssessment}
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
            AI-powered risk analysis for <strong>{projectName}</strong>
          </p>
        </CardHeader>
        <CardContent>
          {risks.length > 0 ? (
            <>
              {/* Risk Statistics */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Total Risks</div>
                </div>
                <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <div className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.critical}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Critical</div>
                </div>
                <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.high}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">High</div>
                </div>
                <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.medium}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Medium</div>
                </div>
                <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.low}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Low</div>
                </div>
              </div>

              {/* Risk Categories */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Risk Categories</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {['Technical', 'Resource', 'Schedule', 'Budget', 'External'].map(category => {
                    const categoryRisks = risks.filter(r =>
                      r.risk.toLowerCase().includes(category.toLowerCase()) ||
                      r.mitigation.toLowerCase().includes(category.toLowerCase())
                    );
                    const severity = categoryRisks.length > 0 ?
                      Math.max(...categoryRisks.map(r => {
                        const sev = getRiskSeverity(r.probability, r.impact);
                        return { low: 1, medium: 2, high: 3, critical: 4 }[sev] || 1;
                      })) : 0;

                    return (
                      <div key={category} className="p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-900 dark:text-gray-100">{category}</h4>
                          <Badge
                            variant={severity >= 3 ? 'danger' : severity >= 2 ? 'warning' : 'secondary'}
                            aria-label={`${categoryRisks.length} risks`}
                          >
                            {categoryRisks.length} risks
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {categoryRisks.length > 0 ? `${categoryRisks.length} identified risks` : 'No risks identified'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Detailed Risk List */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Detailed Risk Assessment</h3>
                <div className="space-y-4">
                  {risks
                    .sort((a, b) => {
                      const severityA = getRiskSeverity(a.probability, a.impact);
                      const severityB = getRiskSeverity(b.probability, b.impact);
                      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
                      return severityOrder[severityB] - severityOrder[severityA];
                    })
                    .map((risk, index) => {
                      const severity = getRiskSeverity(risk.probability, risk.impact);
                      return (
                        <div
                          key={index}
                          className={`p-4 border rounded-lg ${
                            severity === 'critical' ? 'border-red-300 bg-red-50 dark:bg-red-900/10' :
                            severity === 'high' ? 'border-orange-300 bg-orange-50 dark:bg-orange-900/10' :
                            severity === 'medium' ? 'border-yellow-300 bg-yellow-50 dark:bg-yellow-900/10' :
                            'border-green-300 bg-green-50 dark:bg-green-900/10'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className={`p-1 rounded ${getSeverityColor(severity)}`}>
                                {getRiskIcon(severity)}
                              </div>
                              <h4 className="font-medium text-gray-900 dark:text-gray-100">
                                {risk.risk}
                              </h4>
                            </div>
                            <div className="flex gap-2">
                              <Badge variant={risk.probability === 'high' ? 'danger' : risk.probability === 'medium' ? 'warning' : 'secondary'} aria-label={`P: ${risk.probability}`}>
                                P: {risk.probability}
                              </Badge>
                              <Badge variant={risk.impact === 'high' ? 'danger' : risk.impact === 'medium' ? 'warning' : 'secondary'} aria-label={`I: ${risk.impact}`}>
                                I: {risk.impact}
                              </Badge>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-1">Mitigation Strategy</h5>
                              <p className="text-gray-600 dark:text-gray-400">{risk.mitigation}</p>
                            </div>
                            <div>
                              <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-1">Monitoring</h5>
                              <p className="text-gray-600 dark:text-gray-400">{risk.monitoring}</p>
                              {risk.owner && (
                                <p className="text-gray-600 dark:text-gray-400 mt-1">
                                  <strong>Owner:</strong> {risk.owner}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                No Risk Assessment Available
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                AI risk assessment could not be generated for this project.
              </p>
              <Button onClick={loadRiskAssessment} disabled={isLoading}>
                Try Again
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
