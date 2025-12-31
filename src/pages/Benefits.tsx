import React, { useState, useEffect, useCallback } from 'react';
import {
  Heart,
  Shield,
  Eye,
  Users,
  DollarSign,
  Calendar,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  AlertCircle,
  UserCheck
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { useAuth } from '../hooks/useAuth';
import { useRBAC } from '../hooks/useRBAC';
import { api } from '../lib/api';
import { format, parseISO } from 'date-fns';
import { toast } from '../hooks/use-toast';

interface EmployeeBenefit {
  id: string;
  employeeId: string;
  benefitType: string;
  provider?: string;
  policyNumber?: string;
  coverageAmount?: number;
  employeeContribution?: number;
  employerContribution?: number;
  startDate: string;
  endDate?: string;
  isActive: boolean;
  notes?: string;
  employee?: {
    name: string;
    email: string;
    department?: string;
  };
}

interface BenefitPlan {
  id: string;
  name: string;
  type: string;
  description?: string;
  isActive: boolean;
  planDetails?: any;
}

export const Benefits: React.FC = () => {
  const { user } = useAuth();
  const { canAction } = useRBAC();

  const [employeeBenefits, setEmployeeBenefits] = useState<EmployeeBenefit[]>([]);
  const [benefitPlans, setBenefitPlans] = useState<BenefitPlan[]>([]);
  const [employees, setEmployees] = useState<Array<{id: string, name: string, email: string}>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('benefits');

  // Modal states
  const [showBenefitModal, setShowBenefitModal] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingBenefit, setEditingBenefit] = useState<EmployeeBenefit | null>(null);
  const [editingPlan, setEditingPlan] = useState<BenefitPlan | null>(null);

  // Form states
  const [benefitForm, setBenefitForm] = useState({
    employeeId: '',
    benefitType: '',
    provider: '',
    policyNumber: '',
    coverageAmount: '',
    employeeContribution: '',
    employerContribution: '',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: '',
    notes: '',
  });

  const [planForm, setPlanForm] = useState({
    name: '',
    type: '',
    description: '',
    planDetails: '',
  });

  const isAdmin = canAction('rbac:manage');
  const canManageBenefits = canAction('rbac:manage');

  const benefitTypes = [
    { value: 'health_insurance', label: 'Health Insurance', icon: Heart },
    { value: 'dental', label: 'Dental Insurance', icon: Shield },
    { value: 'vision', label: 'Vision Insurance', icon: Eye },
    { value: 'life_insurance', label: 'Life Insurance', icon: Shield },
    { value: 'retirement_401k', label: '401(k) Retirement', icon: DollarSign },
    { value: 'retirement_ira', label: 'IRA Retirement', icon: DollarSign },
    { value: 'paid_time_off', label: 'Paid Time Off', icon: Calendar },
    { value: 'sick_leave', label: 'Sick Leave', icon: Calendar },
    { value: 'maternity_leave', label: 'Maternity Leave', icon: Calendar },
  ];

  const planTypes = [
    { value: 'health', label: 'Health Insurance' },
    { value: 'dental', label: 'Dental Insurance' },
    { value: 'vision', label: 'Vision Insurance' },
    { value: 'life', label: 'Life Insurance' },
    { value: 'retirement', label: 'Retirement' },
    { value: 'time_off', label: 'Time Off' },
  ];

  const loadEmployeeBenefits = useCallback(async () => {
    try {
      const response = await api.get('/benefits/employee-benefits');
      setEmployeeBenefits(response.benefits || []);
    } catch (error) {
      console.warn('Failed to load employee benefits:', error);
      setEmployeeBenefits([]);
    }
  }, []);

  const loadBenefitPlans = useCallback(async () => {
    if (!isAdmin) return;

    try {
      const response = await api.get('/benefits/plans');
      setBenefitPlans(response.plans || []);
    } catch (error) {
      console.warn('Failed to load benefit plans:', error);
      setBenefitPlans([]);
    }
  }, [isAdmin]);

  const loadEmployees = useCallback(async () => {
    if (!isAdmin) return;

    try {
      const response = await api.get('/employees');
      setEmployees(response.employees || []);
    } catch (error) {
      console.warn('Failed to load employees:', error);
      setEmployees([]);
    }
  }, [isAdmin]);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        loadEmployeeBenefits(),
        loadBenefitPlans(),
        loadEmployees(),
      ]);
      setIsLoading(false);
    };

    loadData();
  }, [loadEmployeeBenefits, loadBenefitPlans, loadEmployees]);

  const handleCreateBenefit = () => {
    setEditingBenefit(null);
    setBenefitForm({
      employeeId: '',
      benefitType: '',
      provider: '',
      policyNumber: '',
      coverageAmount: '',
      employeeContribution: '',
      employerContribution: '',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: '',
      notes: '',
    });
    setShowBenefitModal(true);
  };

  const handleEditBenefit = (benefit: EmployeeBenefit) => {
    setEditingBenefit(benefit);
    setBenefitForm({
      employeeId: benefit.employeeId,
      benefitType: benefit.benefitType,
      provider: benefit.provider || '',
      policyNumber: benefit.policyNumber || '',
      coverageAmount: benefit.coverageAmount?.toString() || '',
      employeeContribution: benefit.employeeContribution?.toString() || '',
      employerContribution: benefit.employerContribution?.toString() || '',
      startDate: format(parseISO(benefit.startDate), 'yyyy-MM-dd'),
      endDate: benefit.endDate ? format(parseISO(benefit.endDate), 'yyyy-MM-dd') : '',
      notes: benefit.notes || '',
    });
    setShowBenefitModal(true);
  };

  const handleSaveBenefit = async () => {
    if (!benefitForm.employeeId || !benefitForm.benefitType) {
      toast('Please select an employee and benefit type', 'error');
      return;
    }

    try {
      const benefitData = {
        ...benefitForm,
        coverageAmount: benefitForm.coverageAmount ? Number(benefitForm.coverageAmount) : undefined,
        employeeContribution: benefitForm.employeeContribution ? Number(benefitForm.employeeContribution) : undefined,
        employerContribution: benefitForm.employerContribution ? Number(benefitForm.employerContribution) : undefined,
      };

      if (editingBenefit) {
        await api.patch(`/benefits/employee-benefits/${editingBenefit.id}`, benefitData);
        toast('Benefit updated successfully', 'success');
      } else {
        await api.post('/benefits/employee-benefits', benefitData);
        toast('Benefit created successfully', 'success');
      }

      setShowBenefitModal(false);
      loadEmployeeBenefits();
    } catch (error: any) {
      console.error('Failed to save benefit:', error);
      toast('Failed to save benefit', 'error');
    }
  };

  const handleDeleteBenefit = async (benefitId: string) => {
    if (!confirm('Are you sure you want to delete this benefit?')) return;

    try {
      await api.delete(`/benefits/employee-benefits/${benefitId}`);
      toast('Benefit deleted successfully', 'success');
      loadEmployeeBenefits();
    } catch (error: any) {
      console.error('Failed to delete benefit:', error);
      toast('Failed to delete benefit', 'error');
    }
  };

  const handleCreatePlan = () => {
    setEditingPlan(null);
    setPlanForm({
      name: '',
      type: '',
      description: '',
      planDetails: '',
    });
    setShowPlanModal(true);
  };

  const handleSavePlan = async () => {
    if (!planForm.name || !planForm.type) {
      toast('Please enter a plan name and type', 'error');
      return;
    }

    try {
      const planData = {
        ...planForm,
        planDetails: planForm.planDetails ? JSON.parse(planForm.planDetails) : undefined,
      };

      if (editingPlan) {
        await api.patch(`/benefits/plans/${editingPlan.id}`, planData);
        toast('Benefit plan updated successfully', 'success');
      } else {
        await api.post('/benefits/plans', planData);
        toast('Benefit plan created successfully', 'success');
      }

      setShowPlanModal(false);
      loadBenefitPlans();
    } catch (error: any) {
      console.error('Failed to save benefit plan:', error);
      toast('Failed to save benefit plan', 'error');
    }
  };

  const formatCurrency = (amount?: number) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getBenefitTypeInfo = (type: string) => {
    return benefitTypes.find(bt => bt.value === type) || benefitTypes[0];
  };

  const getStatusBadge = (isActive: boolean, endDate?: string) => {
    if (!isActive) {
      return <Badge variant="secondary">Inactive</Badge>;
    }

    if (endDate && new Date(endDate) < new Date()) {
      return <Badge variant="danger">Expired</Badge>;
    }

    return <Badge variant="success">Active</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Benefits Management</h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
            Manage employee benefits, insurance plans, and compensation packages
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCreateBenefit}>
              <Plus className="h-4 w-4 mr-2" />
              Add Employee Benefit
            </Button>
            <Button variant="secondary" onClick={handleCreatePlan}>
              <Plus className="h-4 w-4 mr-2" />
              Create Benefit Plan
            </Button>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="benefits">Employee Benefits</TabsTrigger>
          {isAdmin && <TabsTrigger value="plans">Benefit Plans</TabsTrigger>}
        </TabsList>

        <TabsContent value="benefits" className="space-y-6">
          {/* Benefits Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  Health Insurance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {employeeBenefits.filter(b => b.benefitType === 'health_insurance' && b.isActive).length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Retirement Plans
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {employeeBenefits.filter(b => b.benefitType.includes('retirement') && b.isActive).length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Time Off Benefits
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {employeeBenefits.filter(b => b.benefitType.includes('time_off') || b.benefitType.includes('leave')).length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Total Monthly Cost
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {formatCurrency(employeeBenefits.reduce((sum, b) => sum + (b.employerContribution || 0), 0))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Employee Benefits List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Employee Benefits
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : employeeBenefits.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Heart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No employee benefits found</p>
                  {isAdmin && (
                    <Button onClick={handleCreateBenefit} className="mt-4">
                      <Plus className="h-4 w-4 mr-2" />
                      Add First Benefit
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {employeeBenefits.map((benefit) => {
                    const typeInfo = getBenefitTypeInfo(benefit.benefitType);
                    const Icon = typeInfo.icon;

                    return (
                      <div key={benefit.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                              <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                              <h3 className="font-medium text-gray-900 dark:text-gray-100">
                                {typeInfo.label}
                              </h3>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {benefit.employee?.name} • {benefit.provider || 'No Provider'}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            {getStatusBadge(benefit.isActive, benefit.endDate)}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">Coverage</div>
                            <div className="text-gray-600 dark:text-gray-400">
                              {formatCurrency(benefit.coverageAmount)}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">Employee Cost</div>
                            <div className="text-red-600 dark:text-red-400">
                              {formatCurrency(benefit.employeeContribution)}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">Employer Cost</div>
                            <div className="text-green-600 dark:text-green-400">
                              {formatCurrency(benefit.employerContribution)}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">Policy Number</div>
                            <div className="text-gray-600 dark:text-gray-400 font-mono text-xs">
                              {benefit.policyNumber || '-'}
                            </div>
                          </div>
                        </div>

                        {benefit.notes && (
                          <div className="mt-3 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {benefit.notes}
                            </div>
                          </div>
                        )}

                        {isAdmin && (
                          <div className="mt-4 flex gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleEditBenefit(benefit)}
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDeleteBenefit(benefit.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="plans" className="space-y-6">
            {/* Benefit Plans List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Benefit Plans
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : benefitPlans.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Shield className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No benefit plans configured</p>
                    <Button onClick={handleCreatePlan} className="mt-4">
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Plan
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {benefitPlans.map((plan) => (
                      <div key={plan.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="font-medium text-gray-900 dark:text-gray-100">
                              {plan.name}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {plan.type} • {plan.description}
                            </p>
                          </div>
                          <Badge variant={plan.isActive ? 'success' : 'secondary'}>
                            {plan.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>

                        <div className="flex gap-2">
                          <Button variant="secondary" size="sm">
                            <Edit className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                          <Button variant="secondary" size="sm">
                            <UserCheck className="h-4 w-4 mr-1" />
                            View Enrollments
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Employee Benefit Modal */}
      <Modal
        isOpen={showBenefitModal}
        onClose={() => setShowBenefitModal(false)}
        title={editingBenefit ? 'Edit Employee Benefit' : 'Add Employee Benefit'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="benefitEmployee">Employee</Label>
              <Select
                id="benefitEmployee"
                value={benefitForm.employeeId}
                onValueChange={(value) => setBenefitForm({ ...benefitForm, employeeId: value })}
                options={employees.map(emp => ({ value: emp.id, label: `${emp.name} (${emp.email})` }))}
                placeholder="Select employee"
              />
            </div>

            <div>
              <Label htmlFor="benefitType">Benefit Type</Label>
              <Select
                id="benefitType"
                value={benefitForm.benefitType}
                onValueChange={(value) => setBenefitForm({ ...benefitForm, benefitType: value })}
                options={benefitTypes.map(type => ({ value: type.value, label: type.label }))}
                placeholder="Select benefit type"
              />
            </div>

            <div>
              <Label htmlFor="provider">Provider</Label>
              <Input
                id="provider"
                value={benefitForm.provider}
                onChange={(e) => setBenefitForm({ ...benefitForm, provider: e.target.value })}
                placeholder="Insurance provider name"
              />
            </div>

            <div>
              <Label htmlFor="policyNumber">Policy Number</Label>
              <Input
                id="policyNumber"
                value={benefitForm.policyNumber}
                onChange={(e) => setBenefitForm({ ...benefitForm, policyNumber: e.target.value })}
                placeholder="Policy or account number"
              />
            </div>

            <div>
              <Label htmlFor="coverageAmount">Coverage Amount</Label>
              <Input
                id="coverageAmount"
                type="number"
                step="0.01"
                value={benefitForm.coverageAmount}
                onChange={(e) => setBenefitForm({ ...benefitForm, coverageAmount: e.target.value })}
                placeholder="0.00"
              />
            </div>

            <div>
              <Label htmlFor="employeeContribution">Employee Contribution</Label>
              <Input
                id="employeeContribution"
                type="number"
                step="0.01"
                value={benefitForm.employeeContribution}
                onChange={(e) => setBenefitForm({ ...benefitForm, employeeContribution: e.target.value })}
                placeholder="Monthly amount"
              />
            </div>

            <div>
              <Label htmlFor="employerContribution">Employer Contribution</Label>
              <Input
                id="employerContribution"
                type="number"
                step="0.01"
                value={benefitForm.employerContribution}
                onChange={(e) => setBenefitForm({ ...benefitForm, employerContribution: e.target.value })}
                placeholder="Monthly amount"
              />
            </div>

            <div>
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={benefitForm.startDate}
                onChange={(e) => setBenefitForm({ ...benefitForm, startDate: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="endDate">End Date (Optional)</Label>
              <Input
                id="endDate"
                type="date"
                value={benefitForm.endDate}
                onChange={(e) => setBenefitForm({ ...benefitForm, endDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="benefitNotes">Notes</Label>
            <textarea
              id="benefitNotes"
              value={benefitForm.notes}
              onChange={(e) => setBenefitForm({ ...benefitForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Additional notes about this benefit"
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="secondary" onClick={() => setShowBenefitModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveBenefit}>
              {editingBenefit ? 'Update Benefit' : 'Create Benefit'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Benefit Plan Modal */}
      <Modal
        isOpen={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        title={editingPlan ? 'Edit Benefit Plan' : 'Create Benefit Plan'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="planName">Plan Name</Label>
              <Input
                id="planName"
                value={planForm.name}
                onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                placeholder="e.g., Gold Health Plan"
              />
            </div>

            <div>
              <Label htmlFor="planType">Plan Type</Label>
              <Select
                id="planType"
                value={planForm.type}
                onValueChange={(value) => setPlanForm({ ...planForm, type: value })}
                options={planTypes}
                placeholder="Select plan type"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="planDescription">Description</Label>
            <textarea
              id="planDescription"
              value={planForm.description}
              onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Describe the benefit plan"
            />
          </div>

          <div>
            <Label htmlFor="planDetails">Plan Details (JSON)</Label>
            <textarea
              id="planDetails"
              value={planForm.planDetails}
              onChange={(e) => setPlanForm({ ...planForm, planDetails: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
              rows={5}
              placeholder='{"coverage": "$500,000", "deductible": "$2,000", "premium": "$150/month"}'
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="secondary" onClick={() => setShowPlanModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleSavePlan}>
              {editingPlan ? 'Update Plan' : 'Create Plan'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
