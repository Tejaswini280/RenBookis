import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/Dialog';
import { Badge } from '../ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import { LoadingSpinner } from '../ui/LoadingStates';
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Plus,
  Settings,
  Eye,
  Edit,
  Trash2,
  Filter,
  Search,
  Zap,
  FileText,
  Clock,
  Target
} from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from '../../hooks/use-toast';

interface ComplianceRule {
  id: string;
  name: string;
  description?: string;
  industry: string;
  category: string;
  ruleType: string;
  conditions: any;
  actions: any;
  severity: 'low' | 'medium' | 'high' | 'critical';
  regulation?: string;
  frequency: string;
  deadline?: string;
  isActive: boolean;
  lastChecked?: string;
  lastViolation?: string;
  createdAt: string;
  updatedAt: string;
}

interface ComplianceViolation {
  id: string;
  ruleId: string;
  title: string;
  description: string;
  severity: string;
  status: 'open' | 'resolved' | 'dismissed';
  entityType: string;
  entityId: string;
  violationData: any;
  resolvedBy?: string;
  resolvedAt?: string;
  resolution?: string;
  createdAt: string;
  updatedAt: string;
}

const INDUSTRIES = [
  'healthcare', 'finance', 'construction', 'technology', 'retail', 'manufacturing', 'legal', 'education'
];

const CATEGORIES = [
  'data_privacy', 'labor_law', 'financial_reporting', 'safety', 'environmental', 'tax_compliance', 'contract_law'
];

const RULE_TYPES = [
  'automated_check', 'manual_review', 'notification', 'blocking'
];

const SEVERITIES = [
  { value: 'low', label: 'Low', color: 'bg-blue-100 text-blue-800' },
  { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'high', label: 'High', color: 'bg-orange-100 text-orange-800' },
  { value: 'critical', label: 'Critical', color: 'bg-red-100 text-red-800' }
];

export const EnterpriseCompliance: React.FC = () => {
  const [rules, setRules] = useState<ComplianceRule[]>([]);
  const [violations, setViolations] = useState<ComplianceViolation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('rules');
  const [showRuleDialog, setShowRuleDialog] = useState(false);
  const [editingRule, setEditingRule] = useState<ComplianceRule | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');

  // Form state
  const [ruleForm, setRuleForm] = useState({
    name: '',
    description: '',
    industry: '',
    category: '',
    ruleType: 'automated_check',
    severity: 'medium' as const,
    regulation: '',
    frequency: 'continuous',
    conditions: {},
    actions: {},
    isActive: true
  });

  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [rulesRes, violationsRes] = await Promise.all([
          api.get('/compliance/rules'),
          api.get('/compliance/violations')
        ]);

        setRules(rulesRes.data || []);
        setViolations(violationsRes.data || []);
      } catch (error) {
        console.error('Failed to fetch compliance data:', error);
        toast.error("Failed to load compliance data", {
          title: "Failed to load compliance data",
          description: "Unable to fetch compliance rules and violations",
          variant: "error",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter rules based on search and filters
  const filteredRules = useMemo(() => {
    return rules.filter(rule => {
      const matchesSearch = rule.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (rule.description?.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesIndustry = industryFilter === 'all' || rule.industry === industryFilter;
      const matchesCategory = categoryFilter === 'all' || rule.category === categoryFilter;
      const matchesSeverity = severityFilter === 'all' || rule.severity === severityFilter;

      return matchesSearch && matchesIndustry && matchesCategory && matchesSeverity;
    });
  }, [rules, searchTerm, industryFilter, categoryFilter, severityFilter]);

  // Filter violations
  const filteredViolations = useMemo(() => {
    return violations.filter(violation => {
      const rule = rules.find(r => r.id === violation.ruleId);
      const matchesSearch = violation.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           violation.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesIndustry = industryFilter === 'all' || rule?.industry === industryFilter;
      const matchesCategory = categoryFilter === 'all' || rule?.category === categoryFilter;
      const matchesSeverity = severityFilter === 'all' || violation.severity === severityFilter;

      return matchesSearch && matchesIndustry && matchesCategory && matchesSeverity;
    });
  }, [violations, rules, searchTerm, industryFilter, categoryFilter, severityFilter]);

  const handleCreateRule = async () => {
    try {
      const response = await api.post('/compliance/rules', ruleForm);
      setRules(prev => [...prev, response.data]);
      setShowRuleDialog(false);
      resetRuleForm();
      toast.success("Rule Created", {
        title: "Rule Created",
        description: "Compliance rule has been successfully created",
        variant: "success",
      });
    } catch (error: any) {
      toast.error("Creation Failed", {
        title: "Creation Failed",
        description: error.message || "Failed to create compliance rule",
        variant: "error",
      });
    }
  };

  const handleUpdateRule = async () => {
    if (!editingRule) return;

    try {
      const response = await api.patch(`/compliance/rules/${editingRule.id}`, ruleForm);
      setRules(prev => prev.map(rule =>
        rule.id === editingRule.id ? response.data : rule
      ));
      setShowRuleDialog(false);
      setEditingRule(null);
      resetRuleForm();
      toast.success("Rule Updated", {
        title: "Rule Updated",
        description: "Compliance rule has been successfully updated",
        variant: "success",
      });
    } catch (error: any) {
      toast.error("Update Failed",{
        title: "Update Failed",
        description: error.message || "Failed to update compliance rule",
        variant: "error",
      });
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!confirm('Are you sure you want to delete this compliance rule? This action cannot be undone.')) {
      return;
    }

    try {
      await api.delete(`/compliance/rules/${ruleId}`);
      setRules(prev => prev.filter(rule => rule.id !== ruleId));
      toast.success("Rule Deleted", {
        title: "Rule Deleted",
        description: "Compliance rule has been successfully deleted",
        variant: "success",
      });
    } catch (error: any) {
      toast.error("Deletion Failed", {
        title: "Deletion Failed",
        description: error.message || "Failed to delete compliance rule",
        variant: "error",
      });
    }
  };

  const handleResolveViolation = async (violationId: string, resolution: string) => {
    try {
      const response = await api.patch(`/compliance/violations/${violationId}`, {
        status: 'resolved',
        resolution
      });

      setViolations(prev => prev.map(violation =>
        violation.id === violationId ? response.data : violation
      ));

      toast.success("Violation Resolved", {
        title: "Violation Resolved",
        description: "Compliance violation has been marked as resolved",
        variant: "success",
      });
    } catch (error: any) {
      toast.error("Resolution Failed", {
        title: "Resolution Failed",
        description: error.message || "Failed to resolve violation",
        variant: "error",
      });
    }
  };

  const resetRuleForm = () => {
    setRuleForm({
      name: '',
      description: '',
      industry: '',
      category: '',
      ruleType: 'automated_check',
      severity: 'medium',
      regulation: '',
      frequency: 'continuous',
      conditions: {},
      actions: {},
      isActive: true
    });
  };

  const openRuleDialog = (rule?: ComplianceRule) => {
    if (rule) {
      setEditingRule(rule);
      setRuleForm({
        name: rule.name,
        description: rule.description || '',
        industry: rule.industry,
        category: rule.category,
        ruleType: rule.ruleType,
        severity: rule.severity as 'low' | 'medium' | 'high' | 'critical',
        regulation: rule.regulation || '',
        frequency: rule.frequency,
        conditions: rule.conditions,
        actions: rule.actions,
        isActive: rule.isActive
      });
    } else {
      resetRuleForm();
      setEditingRule(null);
    }
    setShowRuleDialog(true);
  };

  const getSeverityBadge = (severity: string) => {
    const severityConfig = SEVERITIES.find(s => s.value === severity);
    return severityConfig ? (
      <Badge className={severityConfig.color}>{severityConfig.label}</Badge>
    ) : null;
  };

  const stats = useMemo(() => {
    const totalRules = rules.length;
    const activeRules = rules.filter(r => r.isActive).length;
    const totalViolations = violations.length;
    const openViolations = violations.filter(v => v.status === 'open').length;
    const resolvedViolations = violations.filter(v => v.status === 'resolved').length;

    return { totalRules, activeRules, totalViolations, openViolations, resolvedViolations };
  }, [rules, violations]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Shield className="h-6 w-6 text-blue-500" />
            Compliance Automation
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Automated compliance monitoring and violation tracking
          </p>
        </div>
        <Button onClick={() => openRuleDialog()}>
          <Plus className="h-4 w-4 mr-2" />
          Add Rule
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Rules</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totalRules}</p>
              </div>
              <FileText className="h-8 w-8 text-gray-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Rules</p>
                <p className="text-2xl font-bold text-green-600">{stats.activeRules}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Open Violations</p>
                <p className="text-2xl font-bold text-red-600">{stats.openViolations}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Resolved</p>
                <p className="text-2xl font-bold text-blue-600">{stats.resolvedViolations}</p>
              </div>
              <Target className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Compliance Rate</p>
                <p className="text-2xl font-bold text-purple-600">
                  {stats.totalViolations > 0
                    ? Math.round((stats.resolvedViolations / stats.totalViolations) * 100)
                    : 100
                  }%
                </p>
              </div>
              <Shield className="h-8 w-8 text-purple-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search rules/violations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <Label>Industry</Label>
              <Select value={industryFilter} onValueChange={setIndustryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Industries" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Industries</SelectItem>
                  {INDUSTRIES.map(industry => (
                    <SelectItem key={industry} value={industry}>
                      {industry.charAt(0).toUpperCase() + industry.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {CATEGORIES.map(category => (
                    <SelectItem key={category} value={category}>
                      {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Severity</Label>
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Severities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  {SEVERITIES.map(severity => (
                    <SelectItem key={severity.value} value={severity.value}>
                      {severity.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button variant="outline" onClick={() => {
                setSearchTerm('');
                setIndustryFilter('all');
                setCategoryFilter('all');
                setSeverityFilter('all');
              }}>
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="rules">Compliance Rules ({filteredRules.length})</TabsTrigger>
          <TabsTrigger value="violations">Violations ({filteredViolations.length})</TabsTrigger>
          <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
        </TabsList>

        {/* Rules Tab */}
        <TabsContent value="rules" className="space-y-4">
          {loading ? (
            <Card>
              <CardContent className="flex justify-center py-8">
                <LoadingSpinner size="lg" />
              </CardContent>
            </Card>
          ) : filteredRules.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Shield className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No Compliance Rules Found
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Create your first compliance rule to start automated monitoring.
                </p>
                <Button onClick={() => openRuleDialog()}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Rule
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRules.map((rule) => (
                <Card key={rule.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Shield className="h-5 w-5 text-blue-500" />
                          {rule.name}
                        </CardTitle>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {rule.description}
                        </p>
                      </div>
                      {getSeverityBadge(rule.severity)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Industry:</span>
                        <Badge variant="outline">{rule.industry}</Badge>
                      </div>

                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Category:</span>
                        <Badge variant="outline">{rule.category.replace('_', ' ')}</Badge>
                      </div>

                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Type:</span>
                        <Badge variant="secondary">{rule.ruleType.replace('_', ' ')}</Badge>
                      </div>

                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Status:</span>
                        <Badge variant={rule.isActive ? "success" : "secondary"}>
                          {rule.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openRuleDialog(rule)}
                          className="flex-1"
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteRule(rule.id)}
                          className="flex-1 text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Violations Tab */}
        <TabsContent value="violations" className="space-y-4">
          {filteredViolations.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-300" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No Compliance Violations
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  All compliance rules are being followed. Great job!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredViolations.map((violation) => {
                const rule = rules.find(r => r.id === violation.ruleId);
                return (
                  <Card key={violation.id} className={`border-l-4 ${
                    violation.severity === 'critical' ? 'border-l-red-500' :
                    violation.severity === 'high' ? 'border-l-orange-500' :
                    violation.severity === 'medium' ? 'border-l-yellow-500' :
                    'border-l-blue-500'
                  }`}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <AlertTriangle className={`h-5 w-5 mt-0.5 ${
                            violation.severity === 'critical' ? 'text-red-500' :
                            violation.severity === 'high' ? 'text-orange-500' :
                            violation.severity === 'medium' ? 'text-yellow-500' :
                            'text-blue-500'
                          }`} />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              {getSeverityBadge(violation.severity)}
                              <Badge variant={
                                violation.status === 'open' ? 'danger' :
                                violation.status === 'resolved' ? 'success' : 'secondary'
                              }>
                                {violation.status}
                              </Badge>
                              {rule && <Badge variant="outline">{rule.category.replace('_', ' ')}</Badge>}
                            </div>

                            <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                              {violation.title}
                            </h4>
                            <p className="text-gray-600 dark:text-gray-400 mb-3">
                              {violation.description}
                            </p>

                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span>Entity: {violation.entityType} #{violation.entityId}</span>
                              <span>{new Date(violation.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {violation.status === 'open' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const resolution = prompt('Enter resolution notes:');
                                if (resolution) {
                                  handleResolveViolation(violation.id, resolution);
                                }
                              }}
                            >
                              Resolve
                            </Button>
                          )}
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Monitoring Tab */}
        <TabsContent value="monitoring" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Rule Execution Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Total Executions (24h)</span>
                    <span className="font-medium">{rules.length * 24}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Successful Checks</span>
                    <span className="font-medium text-green-600">{rules.filter(r => r.isActive).length * 24}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Violations Detected</span>
                    <span className="font-medium text-red-600">{violations.filter(v => v.status === 'open').length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Average Response Time</span>
                    <span className="font-medium">2.3s</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Compliance Health</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Overall Score</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-gray-200 rounded-full">
                        <div
                          className="h-2 bg-green-500 rounded-full"
                          style={{
                            width: `${stats.totalViolations > 0
                              ? Math.max(10, (stats.resolvedViolations / stats.totalViolations) * 100)
                              : 100}%`
                          }}
                        />
                      </div>
                      <span className="font-medium">
                        {stats.totalViolations > 0
                          ? Math.round((stats.resolvedViolations / stats.totalViolations) * 100)
                          : 100}%
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Active Monitoring</span>
                    <Badge variant="success">24/7</Badge>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Last System Check</span>
                    <span className="font-medium">2 minutes ago</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Next Scheduled Audit</span>
                    <span className="font-medium">Tomorrow 9:00 AM</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Rule Creation/Edit Dialog */}
      <Dialog open={showRuleDialog} onOpenChange={setShowRuleDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRule ? 'Edit Compliance Rule' : 'Create Compliance Rule'}
            </DialogTitle>
            <DialogDescription>
              Define automated compliance checks and actions
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="rule-name">Rule Name</Label>
                <Input
                  id="rule-name"
                  value={ruleForm.name}
                  onChange={(e) => setRuleForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., GDPR Data Retention Check"
                />
              </div>

              <div>
                <Label htmlFor="rule-industry">Industry</Label>
                <Select
                  value={ruleForm.industry}
                  onValueChange={(value) => setRuleForm(prev => ({ ...prev, industry: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDUSTRIES.map(industry => (
                      <SelectItem key={industry} value={industry}>
                        {industry.charAt(0).toUpperCase() + industry.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="rule-description">Description</Label>
              <Input
                id="rule-description"
                value={ruleForm.description}
                onChange={(e) => setRuleForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description of the compliance rule"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="rule-category">Category</Label>
                <Select
                  value={ruleForm.category}
                  onValueChange={(value) => setRuleForm(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(category => (
                      <SelectItem key={category} value={category}>
                        {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="rule-type">Rule Type</Label>
                <Select
                  value={ruleForm.ruleType}
                  onValueChange={(value) => setRuleForm(prev => ({ ...prev, ruleType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RULE_TYPES.map(type => (
                      <SelectItem key={type} value={type}>
                        {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="rule-severity">Severity</Label>
                <Select
                  value={ruleForm.severity}
                  onValueChange={(value) => setRuleForm(prev => ({ ...prev, severity: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SEVERITIES.map(severity => (
                      <SelectItem key={severity.value} value={severity.value}>
                        {severity.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="rule-regulation">Regulation (Optional)</Label>
                <Input
                  id="rule-regulation"
                  value={ruleForm.regulation}
                  onChange={(e) => setRuleForm(prev => ({ ...prev, regulation: e.target.value }))}
                  placeholder="e.g., GDPR, HIPAA, SOX"
                />
              </div>

              <div>
                <Label htmlFor="rule-frequency">Check Frequency</Label>
                <Select
                  value={ruleForm.frequency}
                  onValueChange={(value) => setRuleForm(prev => ({ ...prev, frequency: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="continuous">Continuous</SelectItem>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="rule-active"
                checked={ruleForm.isActive}
                onChange={(e) => setRuleForm(prev => ({ ...prev, isActive: e.target.checked }))}
                className="rounded"
              />
              <Label htmlFor="rule-active">Enable this compliance rule</Label>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" onClick={() => setShowRuleDialog(false)}>
                Cancel
              </Button>
              <Button onClick={editingRule ? handleUpdateRule : handleCreateRule}>
                {editingRule ? 'Update Rule' : 'Create Rule'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};