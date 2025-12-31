import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea.tsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/Dialog.tsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table.tsx';
import {
  Building2,
  Users,
  Share2,
  ArrowRightLeft,
  Plus,
  Settings,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  Link,
  Globe,
  TreePine
} from 'lucide-react';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';
import {
  generateId,
  getFormFieldProps,
  getTableProps,
  getTableHeaderProps,
  getTableCellProps,
  getNavigationProps,
  announceToScreenReader,
  announceError,
  announceSuccess,
  useKeyboardNavigation,
  useModalAccessibility,
  useHighContrastMode,
  useReducedMotion,
  useSkipLinks
} from '../utils/accessibility';

interface CompanyRelationship {
  id: string;
  companyId: string;
  relatedCompanyId: string;
  relationshipType: string;
  status: string;
  permissions?: any;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  company: {
    id: string;
    name: string;
    industry?: string;
  };
  relatedCompany: {
    id: string;
    name: string;
    industry?: string;
  };
}

interface SharedResource {
  id: string;
  resourceType: string;
  resourceId: string;
  sharedWithCompanyId: string;
  accessLevel: string;
  expiresAt?: string;
  company: {
    id: string;
    name: string;
  };
  sharedWithCompany: {
    id: string;
    name: string;
  };
}

interface InterCompanyTransaction {
  id: string;
  transactionType: string;
  amount: number;
  currency: string;
  description: string;
  status: string;
  dueDate?: string;
  completedAt?: string;
  fromCompany: {
    id: string;
    name: string;
  };
  toCompany: {
    id: string;
    name: string;
  };
}

interface CompanyHierarchy {
  id: string;
  companyId: string;
  parentCompanyId?: string;
  level: number;
  path?: string;
  company: {
    id: string;
    name: string;
    industry?: string;
  };
  children: CompanyHierarchy[];
}

const MultiCompany: React.FC = () => {
  const [activeTab, setActiveTab] = useState('relationships');
  const [relationships, setRelationships] = useState<CompanyRelationship[]>([]);
  const [sharedResources, setSharedResources] = useState<SharedResource[]>([]);
  const [accessibleResources, setAccessibleResources] = useState<SharedResource[]>([]);
  const [transactions, setTransactions] = useState<InterCompanyTransaction[]>([]);
  const [hierarchy, setHierarchy] = useState<CompanyHierarchy[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Dialog states
  const [showRelationshipDialog, setShowRelationshipDialog] = useState(false);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [showTransactionDialog, setShowTransactionDialog] = useState(false);

  // Accessibility hooks
  const isHighContrast = useHighContrastMode();
  const prefersReducedMotion = useReducedMotion();
  useSkipLinks();

  // Modal refs for accessibility
  const relationshipModalRef = useRef<HTMLDivElement>(null);
  const shareModalRef = useRef<HTMLDivElement>(null);
  const transactionModalRef = useRef<HTMLDivElement>(null);

  // Modal accessibility
  useModalAccessibility(showRelationshipDialog, () => setShowRelationshipDialog(false), relationshipModalRef);
  useModalAccessibility(showShareDialog, () => setShowShareDialog(false), shareModalRef);
  useModalAccessibility(showTransactionDialog, () => setShowTransactionDialog(false), transactionModalRef);

  // Generate unique IDs for ARIA relationships
  const mainContentId = generateId('main-content');
  const relationshipsTableId = generateId('relationships-table');
  const sharedResourcesTableId = generateId('shared-resources-table');
  const accessibleResourcesTableId = generateId('accessible-resources-table');
  const transactionsTableId = generateId('transactions-table');

  // Form states
  const [relationshipForm, setRelationshipForm] = useState({
    relatedCompanyId: '',
    relationshipType: 'partner',
    permissions: {},
    metadata: {}
  });

  const [shareForm, setShareForm] = useState({
    resourceType: 'project',
    resourceId: '',
    sharedWithCompanyId: '',
    accessLevel: 'read',
    permissions: {},
    expiresAt: ''
  });

  const [transactionForm, setTransactionForm] = useState({
    toCompanyId: '',
    transactionType: 'invoice',
    amount: '',
    description: '',
    dueDate: '',
    metadata: {}
  });

  useEffect(() => {
    loadMultiCompanyData();
  }, [activeTab]);

  const loadMultiCompanyData = async () => {
    try {
      setLoading(true);

      switch (activeTab) {
        case 'relationships': {
          try {
            const relationshipsRes = await api.get('/multi-company/relationships');
            setRelationships(relationshipsRes.relationships || relationshipsRes.data?.relationships || []);
          } catch (error) {
            console.debug('Multi-company relationships endpoint not available:', error);
            setRelationships([]);
          }
          break;
        }
        case 'resources': {
          try {
            const [sharedRes, accessibleRes] = await Promise.all([
              api.get('/multi-company/resources/shared'),
              api.get('/multi-company/resources/accessible')
            ]);
            setSharedResources(sharedRes.sharedResources || sharedRes.data?.sharedResources || []);
            setAccessibleResources(accessibleRes.resources || accessibleRes.data?.resources || []);
          } catch (error) {
            console.debug('Multi-company resources endpoints not available:', error);
            setSharedResources([]);
            setAccessibleResources([]);
          }
          break;
        }
        case 'transactions': {
          try {
            const transactionsRes = await api.get('/multi-company/transactions');
            setTransactions(transactionsRes.transactions || transactionsRes.data?.transactions || []);
          } catch (error) {
            console.debug('Multi-company transactions endpoint not available:', error);
            setTransactions([]);
          }
          break;
        }
        case 'hierarchy': {
          try {
            const hierarchyRes = await api.get('/multi-company/hierarchy/tree');
            setHierarchy(hierarchyRes.hierarchy || hierarchyRes.data?.hierarchy || []);
          } catch (error) {
            console.debug('Multi-company hierarchy endpoint not available:', error);
            setHierarchy([]);
          }
          break;
        }
        case 'analytics': {
          try {
            const analyticsRes = await api.get('/multi-company/analytics/overview');
            setAnalytics(analyticsRes.overview || analyticsRes.data?.overview || null);
          } catch (error) {
            console.debug('Multi-company analytics endpoint not available:', error);
            setAnalytics(null);
          }
          break;
        }
      }
    } catch (error) {
      console.error('Failed to load multi-company data:', error);
      toast('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRelationship = async () => {
    try {
      await api.post('/multi-company/relationships', relationshipForm);
      await loadMultiCompanyData();
      setShowRelationshipDialog(false);
      setRelationshipForm({
        relatedCompanyId: '',
        relationshipType: 'partner',
        permissions: {},
        metadata: {}
      });
      announceSuccess('Company relationship created successfully');
      toast('Company relationship created successfully');
    } catch (error) {
      console.error('Failed to create relationship:', error);
      announceError('Failed to create company relationship');
      toast('Failed to create company relationship');
      toast('Failed to create company relationship');
    }
  };

  const handleShareResource = async () => {
    try {
      await api.post('/multi-company/resources/share', shareForm);
      await loadMultiCompanyData();
      setShowShareDialog(false);
      setShareForm({
        resourceType: 'project',
        resourceId: '',
        sharedWithCompanyId: '',
        accessLevel: 'read',
        permissions: {},
        expiresAt: ''
      });
      announceSuccess('Resource shared successfully');
      toast('Resource shared successfully');
      toast('Resource shared successfully');
    } catch (error) {
      console.error('Failed to share resource:', error);
      announceError('Failed to share resource');
      toast('Failed to share resource');
      toast('Failed to share resource');
    }
  };

  const handleCreateTransaction = async () => {
    try {
      await api.post('/multi-company/transactions', transactionForm);
      await loadMultiCompanyData();
      setShowTransactionDialog(false);
      setTransactionForm({
        toCompanyId: '',
        transactionType: 'invoice',
        amount: '',
        description: '',
        dueDate: '',
        metadata: {}
      });
      announceSuccess('Inter-company transaction created successfully');
      toast('Inter-company transaction created successfully');
      toast('Inter-company transaction created successfully');
    } catch (error) {
      console.error('Failed to create transaction:', error);
      announceError('Failed to create inter-company transaction');
      toast('Failed to create inter-company transaction');
      toast('Failed to create inter-company transaction');
    }
  };

  const handleUpdateRelationshipStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/multi-company/relationships/${id}`, { status });
      await loadMultiCompanyData();
      announceSuccess('Relationship status updated successfully');
      toast('Relationship status updated successfully');
      toast('Relationship status updated successfully');
    } catch (error) {
      console.error('Failed to update relationship:', error);
      announceError('Failed to update relationship status');
      toast('Failed to update relationship status');
      toast('Failed to update relationship status');
    }
  };

  const handleUpdateTransactionStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/multi-company/transactions/${id}/status`, { status });
      await loadMultiCompanyData();
      announceSuccess('Transaction status updated successfully');
      toast('Transaction status updated successfully');
      toast('Transaction status updated successfully');
    } catch (error) {
      console.error('Failed to update transaction:', error);
      announceError('Failed to update transaction status');
      toast('Failed to update transaction status');
      toast('Failed to update transaction status');
    }
  };

  const getRelationshipIcon = (type: string) => {
    switch (type) {
      case 'parent': return <TreePine className="h-4 w-4" />;
      case 'subsidiary': return <Building2 className="h-4 w-4" />;
      case 'partner': return <Users className="h-4 w-4" />;
      case 'client': return <Globe className="h-4 w-4" />;
      case 'vendor': return <Share2 className="h-4 w-4" />;
      default: return <Link className="h-4 w-4" />;
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'secondary';
      case 'pending': return 'warning';
      case 'completed': return 'primary';
      case 'approved': return 'primary';
      case 'cancelled': return 'danger';
      default: return 'secondary';
    }
  };

  const renderHierarchyNode = (node: CompanyHierarchy, level: number = 0) => (
    <div key={node.id} className="ml-4">
      <div className={`flex items-center p-3 border rounded-lg mb-2 ${
        level === 0 ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'
      }`}>
        <Building2 className="h-4 w-4 mr-2 text-blue-600" />
        <div className="flex-1">
          <p className="font-medium text-gray-900">{node.company.name}</p>
          <p className="text-sm text-gray-500">Level {node.level}</p>
        </div>
        <Badge variant="secondary">Level {node.level}</Badge>
      </div>
      {node.children && node.children.length > 0 && (
        <div className="ml-4 border-l-2 border-gray-200 pl-4">
          {node.children.map(child => renderHierarchyNode(child, level + 1))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Skip links for accessibility */}
      <a
        href={`#${mainContentId}`}
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-blue-600 text-white px-4 py-2 rounded z-50"
      >
        Skip to main content
      </a>

      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" id={`${mainContentId}-heading`}>
            Multi-Company Workflows
          </h1>
          <p className="text-muted-foreground">
            Manage cross-company relationships, shared resources, and transactions
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowRelationshipDialog(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Relationship
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowShareDialog(true)}
            leftIcon={<Share2 className="h-4 w-4" />}
          >
            Share Resource
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowTransactionDialog(true)}
            leftIcon={<ArrowRightLeft className="h-4 w-4" />}
          >
            New Transaction
          </Button>
        </div>
      </header>

      <main id={mainContentId} className="space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList
            className="grid w-full grid-cols-5"
            aria-label="Multi-company workflow sections"
          >
            <TabsTrigger
              value="relationships"
              aria-selected={activeTab === 'relationships'}
              aria-controls="relationships-panel"
            >
              Relationships
            </TabsTrigger>
            <TabsTrigger
              value="resources"
              aria-selected={activeTab === 'resources'}
              aria-controls="resources-panel"
            >
              Resources
            </TabsTrigger>
            <TabsTrigger
              value="transactions"
              aria-selected={activeTab === 'transactions'}
              aria-controls="transactions-panel"
            >
              Transactions
            </TabsTrigger>
            <TabsTrigger
              value="hierarchy"
              aria-selected={activeTab === 'hierarchy'}
              aria-controls="hierarchy-panel"
            >
              Hierarchy
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              aria-selected={activeTab === 'analytics'}
              aria-controls="analytics-panel"
            >
              Analytics
            </TabsTrigger>
          </TabsList>

        {/* Relationships Tab */}
        <TabsContent
          value="relationships"
          className="space-y-6"
          aria-labelledby="relationships-tab" aria-controls="relationships-panel"
          >
          <Card>
            <CardHeader>
              <CardTitle>Company Relationships</CardTitle>
              <CardDescription>Manage relationships with other companies</CardDescription>
            </CardHeader>
            <CardContent>
              <Table {...getTableProps('Company relationships table')}>
                <TableHeader>
                  <TableRow>
                    <TableHead {...getTableHeaderProps(true, false, 'asc')} className="text-left">
                      Related Company
                    </TableHead>
                    <TableHead {...getTableHeaderProps(false)} className="text-left">
                      Type
                    </TableHead>
                    <TableHead {...getTableHeaderProps(false)} className="text-left">
                      Status
                    </TableHead>
                    <TableHead {...getTableHeaderProps(true, false, 'desc')} className="text-left">
                      Created
                    </TableHead>
                    <TableHead {...getTableHeaderProps(false)} className="text-left">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {relationships.map((relationship) => (
                    <TableRow key={relationship.id}>
                      <TableCell {...getTableCellProps('related-company')} className="text-left">
                        {relationship.relatedCompany.name}
                      </TableCell>
                      <TableCell {...getTableCellProps('relationship-type')} className="text-left">
                        <div className="flex items-center space-x-2">
                          {getRelationshipIcon(relationship.relationshipType)}
                          <span className="capitalize">{relationship.relationshipType}</span>
                        </div>
                      </TableCell>
                      <TableCell {...getTableCellProps('status')} className="text-left">
                        <Badge variant={getStatusVariant(relationship.status)}>
                          {relationship.status}
                        </Badge>
                      </TableCell>
                      <TableCell {...getTableCellProps('created-date')} className="text-left">
                      {new Date(relationship.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-left" {...getTableCellProps('actions')}>
                        <div className="flex gap-2">
                          {relationship.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleUpdateRelationshipStatus(relationship.id, 'active')}
                              >
                                <CheckCircle className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleUpdateRelationshipStatus(relationship.id, 'inactive')}
                              >
                                <XCircle className="h-3 w-3" />
                              </Button>
                            </>
                          )}
                          <Button size="sm" variant="secondary">
                            <Settings className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Resources Tab */}
        <TabsContent value="resources" className="space-y-6" aria-labelledby="resources-tab" aria-controls="resources-panel">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Shared Resources</CardTitle>
                <CardDescription>Resources you've shared with other companies</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {sharedResources.map((resource) => (
                    <div key={resource.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{resource.resourceType} #{resource.resourceId}</p>
                        <p className="text-sm text-gray-500">Shared with {resource.sharedWithCompany.name}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary">{resource.accessLevel}</Badge>
                        <Button size="sm" variant="secondary">
                          <Settings className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Accessible Resources</CardTitle>
                <CardDescription>Resources shared with your company</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {accessibleResources.map((resource) => (
                    <div key={resource.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{resource.resourceType} #{resource.resourceId}</p>
                        <p className="text-sm text-gray-500">From {resource.company.name}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary">{resource.accessLevel}</Badge>
                        <Button size="sm" variant="secondary">
                          <Eye className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6" aria-labelledby="transactions-tab" aria-controls="transactions-panel">
          <Card>
            <CardHeader>
              <CardTitle>Inter-Company Transactions</CardTitle>
              <CardDescription>Manage transactions between companies</CardDescription>
            </CardHeader>
            <CardContent>
              <Table {...getTableProps('Inter-company transactions table')}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-left">Type</TableHead>
                    <TableHead className="text-left">From/To</TableHead>
                    <TableHead className="text-left">Amount</TableHead>
                    <TableHead className="text-left">Status</TableHead>
                    <TableHead className="text-left">Due Date</TableHead>
                    <TableHead className="text-left">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell className="capitalize" {...getTableCellProps('transaction-type')}>{transaction.transactionType}</TableCell>
                      <TableCell className="text-left" {...getTableCellProps('from-to')}>
                        <div className="text-sm">
                          <p><strong>From:</strong> {transaction.fromCompany.name}</p>
                          <p><strong>To:</strong> {transaction.toCompany.name}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-left" {...getTableCellProps('amount')}>${transaction.amount.toLocaleString()}</TableCell>
                      <TableCell {...getTableCellProps('status')} className="text-left">
                        <Badge variant={getStatusVariant(transaction.status)}>
                          {transaction.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-left" {...getTableCellProps('due-date')}>
                        {transaction.dueDate ? new Date(transaction.dueDate).toLocaleDateString() : 'N/A'}
                      </TableCell>
                      <TableCell className="text-left" {...getTableCellProps('actions')}>
                        <div className="flex gap-2">
                          {transaction.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleUpdateTransactionStatus(transaction.id, 'approved')}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleUpdateTransactionStatus(transaction.id, 'completed')}
                              >
                                Complete
                              </Button>
                            </>
                          )}
                          <Button size="sm" variant="secondary">
                            <Eye className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Hierarchy Tab */}
        <TabsContent value="hierarchy" className="space-y-6" aria-labelledby="hierarchy-tab" aria-controls="hierarchy-panel">
          <Card>
            <CardHeader>
              <CardTitle>Company Hierarchy</CardTitle>
              <CardDescription>Visual representation of company relationships and hierarchy</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {hierarchy.map((node) => renderHierarchyNode(node))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6" aria-labelledby="analytics-tab" aria-controls="analytics-panel">
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Relationships</CardTitle>
                  <Link className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.relationships}</div>
                  <p className="text-xs text-muted-foreground">Active relationships</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Shared Resources</CardTitle>
                  <Share2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.sharedResources}</div>
                  <p className="text-xs text-muted-foreground">Resources shared</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Transactions</CardTitle>
                  <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.transactions}</div>
                  <p className="text-xs text-muted-foreground">Total transactions</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.pendingTransactions}</div>
                  <p className="text-xs text-muted-foreground">Awaiting approval</p>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Relationship Dialog */}
      <Dialog open={showRelationshipDialog} onOpenChange={setShowRelationshipDialog}>
        <DialogContent
          className="max-w-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="relationship-dialog-title"
          aria-describedby="relationship-dialog-description"
        >
          <DialogHeader>
            <DialogTitle id="relationship-dialog-title">
              Create Company Relationship
            </DialogTitle>
            <DialogDescription id="relationship-dialog-description">
              Establish a relationship with another company
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="related-company">Related Company ID</Label>
              <Input
                id="related-company"
                value={relationshipForm.relatedCompanyId}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRelationshipForm(prev => ({ ...prev, relatedCompanyId: e.target.value }))}
                placeholder="Enter company ID"
              />
            </div>

            <div>
              <Label htmlFor="relationship-type">Relationship Type</Label>
              <Select
                value={relationshipForm.relationshipType}
                onValueChange={(value: string) => setRelationshipForm(prev => ({ ...prev, relationshipType: value }))}
                options={[
                  { value: 'parent', label: 'Parent Company' },
                  { value: 'subsidiary', label: 'Subsidiary' },
                  { value: 'partner', label: 'Business Partner' },
                  { value: 'client', label: 'Client' },
                  { value: 'vendor', label: 'Vendor' },
                  { value: 'competitor', label: 'Competitor' }
                ]}
              >
                <SelectTrigger id="relationship-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="parent" onSelect={() => setRelationshipForm(prev => ({ ...prev, relationshipType: 'parent' }))}>Parent Company</SelectItem>
                  <SelectItem value="subsidiary" onSelect={() => setRelationshipForm(prev => ({ ...prev, relationshipType: 'subsidiary' }))}>Subsidiary</SelectItem>
                  <SelectItem value="partner" onSelect={() => setRelationshipForm(prev => ({ ...prev, relationshipType: 'partner' }))}>Business Partner</SelectItem>
                  <SelectItem value="client" onSelect={() => setRelationshipForm(prev => ({ ...prev, relationshipType: 'client' }))}>Client</SelectItem>
                  <SelectItem value="vendor" onSelect={() => setRelationshipForm(prev => ({ ...prev, relationshipType: 'vendor' }))}>Vendor</SelectItem>
                  <SelectItem value="competitor" onSelect={() => setRelationshipForm(prev => ({ ...prev, relationshipType: 'competitor' }))}>Competitor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowRelationshipDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateRelationship}>
                Create Relationship
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Resource Dialog */}
      <Dialog open={showShareDialog} onOpenChange={setShowShareDialog}>
        <DialogContent className="max-w-md" role="dialog" aria-modal="true" aria-labelledby="share-dialog-title" aria-describedby="share-dialog-description">
          <DialogHeader>
            <DialogTitle id="share-dialog-title">Share Resource</DialogTitle>
            <DialogDescription id="share-dialog-description">Share a resource with another company</DialogDescription>
          </DialogHeader>
            <DialogTitle>Share Resource</DialogTitle>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="resource-type">Resource Type</Label>
                <Select
                  value={shareForm.resourceType}
                  onValueChange={(value: string) => setShareForm(prev => ({ ...prev, resourceType: value }))}
                  options={[
                    { value: 'project', label: 'Project' },
                    { value: 'employee', label: 'Employee' },
                    { value: 'vendor', label: 'Vendor' },
                    { value: 'template', label: 'Template' },
                    { value: 'document', label: 'Document' }
                  ]}
                >
                  <SelectTrigger id="resource-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="project" onSelect={() => setShareForm(prev => ({ ...prev, resourceType: 'project' }))}>Project</SelectItem>
                    <SelectItem value="employee" onSelect={() => setShareForm(prev => ({ ...prev, resourceType: 'employee' }))}>Employee</SelectItem>
                    <SelectItem value="vendor" onSelect={() => setShareForm(prev => ({ ...prev, resourceType: 'vendor' }))}>Vendor</SelectItem>
                    <SelectItem value="template" onSelect={() => setShareForm(prev => ({ ...prev, resourceType: 'template' }))}>Template</SelectItem>
                    <SelectItem value="document" onSelect={() => setShareForm(prev => ({ ...prev, resourceType: 'document' }))}>Document</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="resource-id">Resource ID</Label>
                <Input id="resource-id" value={shareForm.resourceId} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setShareForm(prev => ({ ...prev, resourceId: e.target.value }))} placeholder="Enter resource ID" />
              </div>
            </div>

            <div>
              <Label htmlFor="share-with">Share With Company ID</Label>
              <Input id="share-with" value={shareForm.sharedWithCompanyId} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setShareForm(prev => ({ ...prev, sharedWithCompanyId: e.target.value }))} placeholder="Enter company ID" />
            </div>

            <div>
              <Label htmlFor="access-level">Access Level</Label>
              <Select
                value={shareForm.accessLevel}
                onValueChange={(value: string) => setShareForm(prev => ({ ...prev, accessLevel: value }))}
                options={[
                  { value: 'read', label: 'Read Only' },
                  { value: 'write', label: 'Read & Write' },
                  { value: 'admin', label: 'Full Access' }
                ]}
              >
                <SelectTrigger id="access-level-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="read" onSelect={() => setShareForm(prev => ({ ...prev, accessLevel: 'read' }))}>Read Only</SelectItem>
                  <SelectItem value="write" onSelect={() => setShareForm(prev => ({ ...prev, accessLevel: 'write' }))}>Read & Write</SelectItem>
                  <SelectItem value="admin" onSelect={() => setShareForm(prev => ({ ...prev, accessLevel: 'admin' }))}>Full Access</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="expires-at">Expires At (Optional)</Label>
              <Input id="expires-at" value={shareForm.expiresAt} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setShareForm(prev => ({ ...prev, expiresAt: e.target.value }))} />   
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowShareDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleShareResource}>
                Share Resource
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Transaction Dialog */}
      <Dialog open={showTransactionDialog} onOpenChange={setShowTransactionDialog}>
        <DialogContent className="max-w-md" role="dialog" aria-modal="true" aria-labelledby="transaction-dialog-title" aria-describedby="transaction-dialog-description">
          <DialogHeader>
            <DialogTitle id="transaction-dialog-title">Create Inter-Company Transaction</DialogTitle>
            <DialogDescription id="transaction-dialog-description">Create a transaction between companies</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="to-company">To Company ID</Label>
              <Input id="to-company" value={transactionForm.toCompanyId} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTransactionForm(prev => ({ ...prev, toCompanyId: e.target.value }))} placeholder="Enter destination company ID" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="transaction-type">Transaction Type</Label>
                <Select
                  value={transactionForm.transactionType}
                  onValueChange={(value: string) => setTransactionForm(prev => ({ ...prev, transactionType: value }))}
                  options={[
                    { value: 'invoice', label: 'Invoice' },
                    { value: 'payment', label: 'Payment' },
                    { value: 'expense', label: 'Expense' },
                    { value: 'transfer', label: 'Transfer' }
                  ]}
                >
                  <SelectTrigger id="transaction-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="invoice" onSelect={() => setTransactionForm(prev => ({ ...prev, transactionType: 'invoice' }))}>Invoice</SelectItem>
                    <SelectItem value="payment" onSelect={() => setTransactionForm(prev => ({ ...prev, transactionType: 'payment' }))}>Payment</SelectItem>
                    <SelectItem value="expense" onSelect={() => setTransactionForm(prev => ({ ...prev, transactionType: 'expense' }))}>Expense</SelectItem>
                    <SelectItem value="transfer" onSelect={() => setTransactionForm(prev => ({ ...prev, transactionType: 'transfer' }))}>Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="amount">Amount</Label>
                <Input id="amount" type="number" step="0.01" value={transactionForm.amount} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTransactionForm(prev => ({ ...prev, amount: e.target.value }))} placeholder="0.00" />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" value={transactionForm.description} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setTransactionForm(prev => ({ ...prev, description: e.target.value }))} placeholder="Transaction description" />
            </div>

            <div>
              <Label htmlFor="due-date">Due Date (Optional)</Label>
              <Input id="due-date" type="date" value={transactionForm.dueDate} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTransactionForm(prev => ({ ...prev, dueDate: e.target.value }))} />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowTransactionDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateTransaction}>
                Create Transaction
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </main>
    </div>
  );
};

export default MultiCompany;
