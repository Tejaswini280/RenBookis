import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { LoadingSpinner } from '../ui/Loading';
import {
  Bot,
  DollarSign,
  Users,
  Target,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp
} from 'lucide-react';
import { aiProjectManagementService, ProjectPlanRequest, ProjectPlan } from '../../services/aiProjectManagementService';
import { toast } from '../../hooks/use-toast';

interface AIProjectAssistantProps {
  onProjectCreated?: (projectData: any) => void;
}

export const AIProjectAssistant: React.FC<AIProjectAssistantProps> = ({ onProjectCreated }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<ProjectPlan | null>(null);
  const [formData, setFormData] = useState<ProjectPlanRequest>({
    name: '',
    description: '',
    budget: undefined,
    duration: undefined,
    teamSize: undefined,
    complexity: 'medium',
    industry: '',
  });

  const handleInputChange = (field: keyof ProjectPlanRequest, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }));
  };

  const generatePlan = async () => {
    if (!formData.name || !formData.description) {
      toast('Please fill in project name and description', 'error');
      return;
    }

    setIsGenerating(true);
    try {
      const plan = await aiProjectManagementService.generateProjectPlan(formData);
      setGeneratedPlan(plan);
      toast('AI project plan generated successfully!', 'success');
    } catch (error) {
      console.error('Failed to generate project plan:', error);
      toast('Failed to generate project plan. Please try again.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const createProjectFromPlan = () => {
    if (!generatedPlan || !onProjectCreated) return;

    // Create a basic project structure from the AI plan
    const projectData = {
      name: formData.name,
      description: formData.description,
      startDate: new Date().toISOString().split('T')[0],
      endDate: generatedPlan.timeline.mostLikely ?
        new Date(Date.now() + generatedPlan.timeline.mostLikely * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : undefined,
      budget: generatedPlan.budgetBreakdown.total,
      status: 'Planning',
    };

    onProjectCreated(projectData);
    toast('Project created from AI plan!', 'success');
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-blue-600" />
            AI Project Assistant
          </CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Let AI create a comprehensive project plan with phases, milestones, risks, and resource requirements.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Project Name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="e.g., Mobile App Development"
              required
            />

            <Input
              label="Industry"
              value={formData.industry}
              onChange={(e) => handleInputChange('industry', e.target.value)}
              placeholder="e.g., Technology, Healthcare, Finance"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
              Project Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Describe your project goals, scope, and key requirements..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 min-h-[100px]"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Budget ($)"
              type="number"
              value={formData.budget || ''}
              onChange={(e) => handleInputChange('budget', parseFloat(e.target.value) || undefined)}
              placeholder="50000"
            />

            <Input
              label="Duration (weeks)"
              type="number"
              value={formData.duration || ''}
              onChange={(e) => handleInputChange('duration', parseInt(e.target.value) || undefined)}
              placeholder="12"
            />

            <Input
              label="Team Size"
              type="number"
              value={formData.teamSize || ''}
              onChange={(e) => handleInputChange('teamSize', parseInt(e.target.value) || undefined)}
              placeholder="5"
            />
          </div>

          <Select
            label="Complexity Level"
            value={formData.complexity}
            onValueChange={(value: string) => handleInputChange('complexity', value as 'low' | 'medium' | 'high')}
            options={[{ value: 'low', label: 'Low - Simple, straightforward project' }, { value: 'medium', label: 'Medium - Moderate complexity with some challenges' }, { value: 'high', label: 'High - Complex project with significant risks' }]}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low - Simple, straightforward project</SelectItem>
              <SelectItem value="medium">Medium - Moderate complexity with some challenges</SelectItem>
              <SelectItem value="high">High - Complex project with significant risks</SelectItem>
            </SelectContent>
          </Select>

          <Button
            onClick={generatePlan}
            disabled={isGenerating}
            className="w-full"
          >
            {isGenerating ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Generating AI Project Plan...
              </>
            ) : (
              <>
                <Bot className="h-4 w-4 mr-2" />
                Generate AI Project Plan
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {generatedPlan && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                AI-Generated Project Plan
              </span>
              <Button onClick={createProjectFromPlan} size="sm">
                Create Project from Plan
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Timeline Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                <Clock className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {generatedPlan.timeline.mostLikely}w
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Duration</div>
              </div>

              <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                <DollarSign className="h-8 w-8 mx-auto mb-2 text-green-600" />
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ${generatedPlan.budgetBreakdown.total.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Budget</div>
              </div>

              <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                <Users className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {generatedPlan.resourceRequirements.length}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Roles Needed</div>
              </div>

              <div className="text-center p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                <Target className="h-8 w-8 mx-auto mb-2 text-orange-600" />
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {generatedPlan.risks.length}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Risks Identified</div>
              </div>
            </div>

            {/* Project Phases */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Project Phases
              </h3>
              <div className="space-y-3">
                {generatedPlan.phases.map((phase, index) => (
                  <div key={index} className="p-4 border border-gray-200 dark:border-slate-600 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">{phase.name}</h4>
                      <Badge variant="secondary">{phase.duration} weeks</Badge>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{phase.description}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Deliverables:</span>
                        <ul className="list-disc list-inside mt-1 text-gray-600 dark:text-gray-400">
                          {phase.deliverables.slice(0, 2).map((deliverable, i) => (
                            <li key={i}>{deliverable}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="font-medium">Required Skills:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {phase.requiredSkills.slice(0, 3).map((skill, i) => (
                            <Badge key={i} variant="secondary" aria-label={`Skill: ${skill}`}>{skill}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Milestones */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Key Milestones
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {generatedPlan.milestones.slice(0, 4).map((milestone, index) => (
                  <div key={index} className="p-3 border border-gray-200 dark:border-slate-600 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">{milestone.name}</h4>
                      <Badge
                        variant={
                          milestone.priority === 'critical' ? 'danger' :
                          milestone.priority === 'high' ? 'warning' : 'secondary'
                        }
                        aria-label={`Priority: ${milestone.priority}`}
                      >
                        {milestone.priority}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{milestone.description}</p>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Due: {milestone.dueDate}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Risks and Recommendations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  Top Risks
                </h3>
                <div className="space-y-2">
                  {generatedPlan.risks.slice(0, 3).map((risk, index) => (
                    <div key={index} className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">
                          {risk.risk}
                        </span>
                        <div className="flex gap-1">
                          <Badge variant={risk.probability === 'high' ? 'danger' : risk.probability === 'medium' ? 'warning' : 'secondary'} aria-label={`P: ${risk.probability}`}>
                            P: {risk.probability}
                          </Badge>
                          <Badge variant={risk.impact === 'high' ? 'danger' : risk.impact === 'medium' ? 'warning' : 'secondary'} aria-label={`I: ${risk.impact}`}>
                            I: {risk.impact}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{risk.mitigation}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  Recommendations
                </h3>
                <div className="space-y-2">
                  {generatedPlan.recommendations.slice(0, 3).map((recommendation, index) => (
                    <div key={index} className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                      <p className="text-sm text-gray-900 dark:text-gray-100">{recommendation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
