import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import {
  CheckCircle,
  Clock,
  AlertTriangle,
  User,
  Users,
  ArrowRight,
  Settings,
  Plus,
  Edit,
  Eye,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  FileText,
  DollarSign,
  Calendar,
  Target
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface ApprovalRequest {
  id: string;
  title: string;
  description: string;
  amount: number;
  category: string;
  requester: string;
  requesterRole: string;
  submittedDate: Date;
  dueDate?: Date;
  status: 'pending' | 'approved' | 'rejected' | 'in_review' | 'escalated';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  currentStep: number;
  totalSteps: number;
  workflowId: string;
  attachments?: string[];
  comments: ApprovalComment[];
}

interface ApprovalWorkflow {
  id: string;
  name: string;
  description: string;
  category: string;
  steps: ApprovalStep[];
  conditions: ApprovalCondition[];
  isActive: boolean;
  autoApproveThreshold?: number;
  escalationRules?: EscalationRule[];
}

interface ApprovalStep {
  id: string;
  name: string;
  approvers: string[];
  requiredApprovals: number; // Number of approvals needed from this step
  timeoutHours: number;
  canEscalate: boolean;
  conditions?: string[];
}

interface ApprovalCondition {
  field: string;
  operator: 'gt' | 'lt' | 'eq' | 'contains';
  value: any;
  action: 'auto_approve' | 'auto_reject' | 'escalate' | 'require_additional';
}

interface EscalationRule {
  condition: string;
  escalateTo: string[];
  notifyUsers: string[];
  priorityIncrease: boolean;
}

interface ApprovalComment {
  id: string;
  user: string;
  message: string;
  timestamp: Date;
  type: 'comment' | 'approval' | 'rejection' | 'escalation';
}

export const AdvancedApprovalWorkflows: React.FC = () => {
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>('expense-approval');
  const [showCreateWorkflow, setShowCreateWorkflow] = useState(false);
  const [showApprovalDetails, setShowApprovalDetails] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ApprovalRequest | null>(null);

  // Mock approval requests
  const approvalRequests: ApprovalRequest[] = useMemo(() => [
    {
      id: '1',
      title: 'Office Equipment Purchase',
      description: 'Purchase of new laptops and monitors for development team',
      amount: 25000,
      category: 'IT Equipment',
      requester: 'Sarah Johnson',
      requesterRole: 'Engineering Manager',
      submittedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      status: 'in_review',
      priority: 'high',
      currentStep: 2,
      totalSteps: 3,
      workflowId: 'expense-approval',
      attachments: ['quote.pdf', 'requirements.docx'],
      comments: [
        {
          id: '1',
          user: 'Mike Chen',
          message: 'Approved for technical specifications',
          timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          type: 'approval'
        }
      ]
    },
    {
      id: '2',
      title: 'Marketing Campaign Budget',
      description: 'Q4 digital marketing campaign for product launch',
      amount: 75000,
      category: 'Marketing',
      requester: 'Lisa Wang',
      requesterRole: 'Marketing Director',
      submittedDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      status: 'pending',
      priority: 'urgent',
      currentStep: 1,
      totalSteps: 3,
      workflowId: 'marketing-budget',
      comments: []
    },
    {
      id: '3',
      title: 'Travel Expense Reimbursement',
      description: 'Conference attendance and business travel expenses',
      amount: 3200,
      category: 'Travel',
      requester: 'David Kim',
      requesterRole: 'Sales Representative',
      submittedDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      status: 'approved',
      priority: 'medium',
      currentStep: 3,
      totalSteps: 3,
      workflowId: 'expense-reimbursement',
      comments: [
        {
          id: '2',
          user: 'Jane Smith',
          message: 'Approved - within policy limits',
          timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000),
          type: 'approval'
        }
      ]
    },
    {
      id: '4',
      title: 'Contract Signing Authority',
      description: 'Request for increased contract signing authority',
      amount: 0,
      category: 'Authority',
      requester: 'Robert Davis',
      requesterRole: 'VP Sales',
      submittedDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      status: 'escalated',
      priority: 'high',
      currentStep: 1,
      totalSteps: 2,
      workflowId: 'authority-request',
      comments: [
        {
          id: '3',
          user: 'System',
          message: 'Automatically escalated due to amount threshold',
          timestamp: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
          type: 'escalation'
        }
      ]
    }
  ], []);

  // Mock approval workflows
  const approvalWorkflows: ApprovalWorkflow[] = useMemo(() => [
    {
      id: 'expense-approval',
      name: 'Expense Approval Workflow',
      description: 'Multi-level approval for business expenses',
      category: 'Expenses',
      isActive: true,
      autoApproveThreshold: 1000,
      steps: [
        {
          id: 'manager',
          name: 'Manager Approval',
          approvers: ['manager-1', 'manager-2'],
          requiredApprovals: 1,
          timeoutHours: 48,
          canEscalate: true
        },
        {
          id: 'finance',
          name: 'Finance Review',
          approvers: ['finance-1', 'finance-2'],
          requiredApprovals: 1,
          timeoutHours: 24,
          canEscalate: true
        },
        {
          id: 'executive',
          name: 'Executive Approval',
          approvers: ['cfo', 'ceo'],
          requiredApprovals: 1,
          timeoutHours: 72,
          canEscalate: false
        }
      ],
      conditions: [
        {
          field: 'amount',
          operator: 'gt',
          value: 50000,
          action: 'require_additional'
        }
      ]
    },
    {
      id: 'contract-approval',
      name: 'Contract Approval',
      description: 'Legal and executive approval for contracts',
      category: 'Legal',
      isActive: true,
      steps: [
        {
          id: 'legal',
          name: 'Legal Review',
          approvers: ['legal-counsel'],
          requiredApprovals: 1,
          timeoutHours: 168, // 1 week
          canEscalate: true
        },
        {
          id: 'executive',
          name: 'Executive Approval',
          approvers: ['cfo', 'coo', 'ceo'],
          requiredApprovals: 2,
          timeoutHours: 168,
          canEscalate: false
        }
      ],
      conditions: []
    }
  ], []);

  const getStatusColor = (status: ApprovalRequest['status']) => {
    switch (status) {
      case 'approved':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'rejected':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'pending':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'in_review':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'escalated':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getPriorityColor = (priority: ApprovalRequest['priority']) => {
    switch (priority) {
      case 'urgent':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'high':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-green-600 bg-green-50 border-green-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const handleApprovalAction = (requestId: string, action: 'approve' | 'reject' | 'escalate', comment?: string) => {
    const request = approvalRequests.find(r => r.id === requestId);
    if (!request) return;

    const actionMessage = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'escalated';

    toast(`Request ${actionMessage}`, 'success');

    if (comment) {
      // Add comment to request
      console.log(`Added comment: ${comment}`);
    }

    setShowApprovalDetails(false);
  };

  const handleCreateWorkflow = () => {
    toast('Workflow created successfully', 'success');
    setShowCreateWorkflow(false);
  };

  const stats = useMemo(() => {
    const total = approvalRequests.length;
    const pending = approvalRequests.filter(r => r.status === 'pending').length;
    const approved = approvalRequests.filter(r => r.status === 'approved').length;
    const inReview = approvalRequests.filter(r => r.status === 'in_review').length;
    const escalated = approvalRequests.filter(r => r.status === 'escalated').length;

    return {
      total,
      pending,
      approved,
      inReview,
      escalated,
      approvalRate: total > 0 ? Math.round((approved / total) * 100) : 0
    };
  }, [approvalRequests]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <CheckCircle className="h-6 w-6 text-blue-500" />
            Advanced Approval Workflows
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Multi-level approval processes with automated routing and compliance tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setShowCreateWorkflow(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Workflow
          </Button>
          <Button variant="secondary">
            <Settings className="h-4 w-4 mr-2" />
            Configure
          </Button>
        </div>
      </div>

      {/* Approval Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Requests</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stats.total}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  This month
                </p>
              </div>
              <FileText className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending Review</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {stats.pending + stats.inReview}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Requires attention
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Approval Rate</p>
                <p className="text-2xl font-bold text-green-600">
                  {stats.approvalRate}%
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Overall success rate
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Escalated</p>
                <p className="text-2xl font-bold text-red-600">
                  {stats.escalated}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Need executive review
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value="requests" onValueChange={(value) => setActiveTab(value as 'requests' | 'workflows' | 'analytics' | 'automation')} className="space-y-6">
        <TabsList>
          <TabsTrigger value="requests">Approval Requests</TabsTrigger>
          <TabsTrigger value="workflows">Workflow Management</TabsTrigger>
          <TabsTrigger value="analytics">Approval Analytics</TabsTrigger>
          <TabsTrigger value="automation">Automation Rules</TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="space-y-6">
          {/* Approval Requests Table */}
          <Card>
            <CardHeader>
              <CardTitle>Pending Approvals</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request</TableHead>
                    <TableHead>Requester</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {approvalRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{request.title}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {request.category}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{request.requester}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {request.requesterRole}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {request.amount > 0 ? `$${request.amount.toLocaleString()}` : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getPriorityColor(request.priority) as any}>
                          {request.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(request.status) as any}>
                          {request.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-sm">
                            {request.currentStep}/{request.totalSteps}
                          </span>
                          <Progress
                            value={(request.currentStep / request.totalSteps) * 100}
                            className="w-16 h-2"
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedRequest(request);
                              setShowApprovalDetails(true);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {request.status === 'in_review' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleApprovalAction(request.id, 'approve')}
                              >
                                <ThumbsUp className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleApprovalAction(request.id, 'reject')}
                              >
                                <ThumbsDown className="h-4 w-4 text-red-600" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workflows" className="space-y-6">
          {/* Workflow Management */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {approvalWorkflows.map((workflow) => (
              <Card key={workflow.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{workflow.name}</CardTitle>
                    <Badge variant={workflow.isActive ? 'success' : 'secondary'}>
                      {workflow.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {workflow.description}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-gray-400" />
                      <span className="text-sm">{workflow.category}</span>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-medium">Approval Steps:</p>
                      <div className="space-y-1">
                        {workflow.steps.map((step, index) => (
                          <div key={step.id} className="flex items-center gap-2 text-sm">
                            <span className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-xs font-medium">
                              {index + 1}
                            </span>
                            <span>{step.name}</span>
                            <span className="text-gray-500">({step.requiredApprovals}/{step.approvers.length})</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {workflow.autoApproveThreshold && (
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span>Auto-approve under ${workflow.autoApproveThreshold.toLocaleString()}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2">
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Approval Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Average Approval Time</span>
                    <span className="text-lg font-bold">2.3 days</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Auto-approval Rate</span>
                    <span className="text-lg font-bold">34%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Escalation Rate</span>
                    <span className="text-lg font-bold">8%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Compliance Rate</span>
                    <span className="text-lg font-bold">96%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Approval Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded">
                    <p className="text-sm font-medium text-green-900 dark:text-green-100">Trending Up</p>
                    <p className="text-xs text-green-700 dark:text-green-300">
                      Approval speed improved by 15% this month
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Most Active Approver</p>
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      Sarah Johnson processed 47 approvals
                    </p>
                  </div>
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                    <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100">Bottleneck Identified</p>
                    <p className="text-xs text-yellow-700 dark:text-yellow-300">
                      Marketing approvals taking 4.2 days on average
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="automation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Automation Rules</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Configure automatic approval and escalation rules
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Auto-approval Rules */}
                <div>
                  <h4 className="font-medium mb-3">Auto-Approval Rules</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Low-value expenses</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Auto-approve expenses under $500
                        </p>
                      </div>
                      <Badge variant="success">Active</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Travel reimbursements</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Auto-approve reimbursements under $1,000
                        </p>
                      </div>
                      <Badge variant="success">Active</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Office supplies</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Auto-approve supplies under $200
                        </p>
                      </div>
                      <Badge variant="warning">Inactive</Badge>
                    </div>
                  </div>
                </div>

                {/* Escalation Rules */}
                <div>
                  <h4 className="font-medium mb-3">Escalation Rules</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">Overdue approvals</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Escalate after 48 hours without action
                        </p>
                      </div>
                      <Badge variant="success">Active</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">High-value requests</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Escalate requests over $50,000 to executive team
                        </p>
                      </div>
                      <Badge variant="success">Active</Badge>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button variant="ghost">
                    <Settings className="h-4 w-4 mr-2" />
                    Configure Rules
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Approval Details Dialog */}
      <Dialog open={showApprovalDetails} onOpenChange={setShowApprovalDetails}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Approval Request Details</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-2">Request Information</h4>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Title:</span> {selectedRequest.title}</p>
                    <p><span className="font-medium">Requester:</span> {selectedRequest.requester}</p>
                    <p><span className="font-medium">Amount:</span> ${selectedRequest.amount.toLocaleString()}</p>
                    <p><span className="font-medium">Submitted:</span> {selectedRequest.submittedDate.toLocaleDateString()}</p>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Approval Progress</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Step {selectedRequest.currentStep} of {selectedRequest.totalSteps}</span>
                      <span>{Math.round((selectedRequest.currentStep / selectedRequest.totalSteps) * 100)}%</span>
                    </div>
                    <Progress value={(selectedRequest.currentStep / selectedRequest.totalSteps) * 100} className="h-2" />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2">Description</h4>
                <p className="text-gray-600 dark:text-gray-400">{selectedRequest.description}</p>
              </div>

              {selectedRequest.attachments && selectedRequest.attachments.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Attachments</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedRequest.attachments.map((attachment, index) => (
                      <Badge key={index} variant="secondary">
                        <FileText className="h-3 w-3 mr-1" />
                        {attachment}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-medium mb-2">Comments & History</h4>
                <div className="space-y-3">
                  {selectedRequest.comments.map((comment) => (
                    <div key={comment.id} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded">
                      <User className="h-5 w-5 text-gray-400 mt-0.5" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{comment.user}</span>
                          <Badge variant="secondary" >
                            {comment.type}
                          </Badge>
                          <span className="text-xs text-gray-500">
                            {comment.timestamp.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm">{comment.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedRequest.status === 'in_review' && (
                <div className="flex items-center gap-3 pt-4 border-t">
                  <div className="flex-1">
                    <Input placeholder="Add a comment (optional)" />
                  </div>
                  <Button variant="ghost" onClick={() => handleApprovalAction(selectedRequest.id, 'escalate')}>
                    Escalate
                  </Button>
                  <Button variant="ghost" onClick={() => handleApprovalAction(selectedRequest.id, 'reject')}>
                    <ThumbsDown className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                  <Button variant="ghost" onClick={() => handleApprovalAction(selectedRequest.id, 'approve')}>
                    <ThumbsUp className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Workflow Dialog */}
      <Dialog open={showCreateWorkflow} onOpenChange={setShowCreateWorkflow}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Approval Workflow</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Workflow Name</label>
              <Input placeholder="e.g., Contract Approval Workflow" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Category</label>
              <Select options={['expenses', 'contracts', 'hr', 'it'].map((category) => ({ label: category, value: category }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expenses">Expenses</SelectItem>
                  <SelectItem value="contracts">Contracts</SelectItem>
                  <SelectItem value="hr">Human Resources</SelectItem>
                  <SelectItem value="it">IT & Security</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Auto-approve Threshold</label>
              <Input type="number" placeholder="Amount in dollars" />
            </div>
            <div className="flex justify-end gap-2 pt-4">
            <Button variant="ghost" onClick={() => setShowCreateWorkflow(false)}>
                Cancel
              </Button>
              <Button variant="secondary" onClick={handleCreateWorkflow}>
                Create Workflow
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
