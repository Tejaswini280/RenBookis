import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { Checkbox } from '../components/ui/Checkbox';
import { Modal } from '../components/ui/Modal';
import { Alert, AlertDescription } from '../components/ui/Alert';
import { LoadingSpinner, LoadingOverlay } from '../components/ui/LoadingStates';
import {
  Building,
  Plus,
  Users,
  Settings,
  Share,
  ArrowRightLeft,
  BarChart3,
  Shield,
  Globe,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Edit,
  Trash2,
  Crown,
  UserCheck,
  DollarSign,
  TrendingUp,
  Calendar,
  Filter,
  Search,
  Upload,
  Download
} from 'lucide-react';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';

interface Company {
  id: string;
  name: string;
  legalName?: string;
  description?: string;
  industry?: string;
  website?: string;
  taxId?: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  phone?: string;
  email?: string;
  logo?: string;
  status: 'active' | 'inactive' | 'suspended';
  plan: 'starter' | 'professional' | 'enterprise';
  createdAt: string;
  employeeCount: number;
  totalRevenue: number;
  settings: {
    currency: string;
    timezone: string;
    fiscalYearStart: number;
    multiCurrency: boolean;
    taxCalculation: boolean;
  };
}

interface CompanyUser {
  id: string;
  userId: string;
  companyId: string;
  role: 'owner' | 'admin' | 'manager' | 'employee' | 'viewer';
  permissions: string[];
  joinedAt: string;
  lastActive: string;
  isActive: boolean;
  user: {
    name: string;
    email: string;
    avatar?: string;
  };
}

interface SharedResource {
  id: string;
  type: 'vendor' | 'category' | 'employee' | 'project';
  name: string;
  companyId: string;
  sharedWith: string[]; // Company IDs
  permissions: {
    read: string[];
    write: string[];
    admin: string[];
  };
  createdAt: string;
  lastModified: string;
}

interface InterCompanyTransaction {
  id: string;
  fromCompanyId: string;
  toCompanyId: string;
  type: 'transfer' | 'reimbursement' | 'allocation' | 'loan';
  amount: number;
  currency: string;
  description: string;
  category?: string;
  status: 'pending' | 'approved' | 'completed' | 'cancelled';
  requestedBy: string;
  approvedBy?: string;
  approvedAt?: string;
  completedAt?: string;
  dueDate?: string;
  notes?: string;
}

interface CompanyGroup {
  id: string;
  name: string;
  description?: string;
  companies: string[]; // Company IDs
  sharedResources: SharedResource[];
  permissions: {
    canCreateTransactions: boolean;
    canShareResources: boolean;
    canViewConsolidatedReports: boolean;
  };
  createdAt: string;
  ownerCompanyId: string;
}

export const Companies: React.FC = () => {
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'overview',
    validTabs: ['overview', 'companies', 'users', 'sharing', 'transactions', 'groups', 'settings'],
    tabParam: 'tab'
  });

  // State management
  const [companies, setCompanies] = useState<Company[]>([]);
  const [currentCompany, setCurrentCompany] = useState<Company | null>(null);
  const [companyUsers, setCompanyUsers] = useState<CompanyUser[]>([]);
  const [sharedResources, setSharedResources] = useState<SharedResource[]>([]);
  const [interCompanyTransactions, setInterCompanyTransactions] = useState<InterCompanyTransaction[]>([]);
  const [companyGroups, setCompanyGroups] = useState<CompanyGroup[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal states
  const [showCreateCompany, setShowCreateCompany] = useState(false);
  const [showInviteUser, setShowInviteUser] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showInterCompanyTransfer, setShowInterCompanyTransfer] = useState(false);
  const [showShareResource, setShowShareResource] = useState(false);

  // Additional state for role selection
  const [selectedRole, setSelectedRole] = useState<string>('employee');

  // Filters and search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCompany, setSelectedCompany] = useState<string>('');

  // Form states
  const [newCompany, setNewCompany] = useState<Partial<Company>>({ 
    name: '',
    legalName: '',
    description: '',
    industry: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: ''
    },
    settings: {
      currency: 'USD',
      timezone: 'America/New_York',
      fiscalYearStart: 1,
      multiCurrency: false,
      taxCalculation: false
    }
  });

  useEffect(() => {
    loadCompanies();
    loadCurrentCompany();
  }, []);

  const loadCompanies = async () => {
    setLoading(true);
    try {
      // Load companies - this is the critical one
      const companiesRes = await api.get('/companies');
      setCompanies(companiesRes.companies || companiesRes.data?.companies || []);

      // Load users - handle separately
      try {
        const usersRes = await api.get('/companies/users');
        setCompanyUsers(usersRes.users || usersRes.data?.users || []);
      } catch (error) {
        console.debug('Companies users endpoint not available:', error);
        setCompanyUsers([]);
      }

      // Load shared resources - handle separately
      try {
        const resourcesRes = await api.get('/companies/shared-resources');
        setSharedResources(resourcesRes.resources || resourcesRes.data?.resources || []);
      } catch (error) {
        console.debug('Shared resources endpoint not available:', error);
        setSharedResources([]);
      }

      // Load inter-company transactions - handle separately
      try {
        const transactionsRes = await api.get('/companies/inter-company-transactions');
        setInterCompanyTransactions(transactionsRes.transactions || transactionsRes.data?.transactions || []);
      } catch (error) {
        console.debug('Inter-company transactions endpoint not available:', error);
        setInterCompanyTransactions([]);
      }

      // Load company groups - handle separately
      try {
        const groupsRes = await api.get('/companies/groups');
        setCompanyGroups(groupsRes.groups || groupsRes.data?.groups || []);
      } catch (error) {
        console.debug('Company groups endpoint not available:', error);
        setCompanyGroups([]);
      }
    } catch (error: any) {
      toast(error.message || 'Failed to load company data', 'error');
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentCompany = async () => {
    try {
      const response = await api.get('/companies/current');
      setCurrentCompany(response.company || response.data?.company || null);
    } catch (error: any) {
      console.debug('Current company endpoint not available:', error);
      setCurrentCompany(null);
    }
  };

  const handleCreateCompany = async () => {
    try {
      await api.post('/companies', newCompany);
      await loadCompanies();
      setShowCreateCompany(false);
      setNewCompany({
        name: '',
        legalName: '',
        description: '',
        industry: '',
        address: {
          street: '',
          city: '',
          state: '',
          zipCode: '',
          country: ''
        },
        settings: {
          currency: 'USD',
          timezone: 'America/New_York',
          fiscalYearStart: 1,
          multiCurrency: false,
          taxCalculation: false
        }
      });
      toast('Company created successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to create company', 'error');
    }
  };

  const handleSwitchCompany = async (companyId: string) => {
    try {
      await api.post('/companies/switch', { companyId });
      await loadCurrentCompany();
      toast('Switched company successfully', 'success');
      // Reload the page to refresh all data
      window.location.reload();
    } catch (error: any) {
      toast(error.message || 'Failed to switch company', 'error');
    }
  };

  const handleInviteUser = async (userData: any) => {
    try {
      await api.post('/companies/invite-user', userData);
      await loadCompanies();
      setShowInviteUser(false);
      toast('User invited successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to invite user', 'error');
    }
  };

  const handleShareResource = async (resourceData: any) => {
    try {
      await api.post('/companies/share-resource', resourceData);
      await loadCompanies();
      setShowShareResource(false);
      toast('Resource shared successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to share resource', 'error');
    }
  };

  const handleInterCompanyTransfer = async (transferData: any) => {
    try {
      await api.post('/companies/inter-company-transfer', transferData);
      await loadCompanies();
      setShowInterCompanyTransfer(false);
      toast('Transfer initiated successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to initiate transfer', 'error');
    }
  };

  const handleCreateGroup = async (groupData: any) => {
    try {
      await api.post('/companies/groups', groupData);
      await loadCompanies();
      setShowCreateGroup(false);
      toast('Company group created successfully', 'success');
    } catch (error: any) {
      toast(error.message || 'Failed to create group', 'error');
    }
  };

  const getRoleBadge = (role: string) => {
    const roleConfig = {
      owner: { variant: 'success' as const, icon: Crown, label: 'Owner' },
      admin: { variant: 'warning' as const, icon: Shield, label: 'Admin' },
      manager: { variant: 'secondary' as const, icon: UserCheck, label: 'Manager' },
      employee: { variant: 'secondary' as const, icon: Users, label: 'Employee' },
      viewer: { variant: 'outline' as const, icon: Eye, label: 'Viewer' }
    };

    const config = roleConfig[role as keyof typeof roleConfig] || roleConfig.employee;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant as any} >
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { variant: 'success' as const, label: 'Active' },
      inactive: { variant: 'secondary' as const, label: 'Inactive' },
      suspended: { variant: 'danger' as const, label: 'Suspended' },
      pending: { variant: 'warning' as const, label: 'Pending' },
      approved: { variant: 'success' as const, label: 'Approved' },
      completed: { variant: 'success' as const, label: 'Completed' },
      cancelled: { variant: 'danger' as const, label: 'Cancelled' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || { variant: 'secondary' as const, label: status };
    return <Badge variant={config.variant as any}>{config.label}</Badge>;
  };

  const formatCurrency = (amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency
    }).format(amount);
  };

  const filteredCompanies = companies.filter(company => {
    if (searchQuery && !company.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (statusFilter !== 'all' && company.status !== statusFilter) return false;
    return true;
  });

  const consolidatedStats = {
    totalCompanies: companies.length,
    activeCompanies: companies.filter(c => c.status === 'active').length,
    totalUsers: companyUsers.length,
    totalRevenue: companies.reduce((sum, c) => sum + (c.totalRevenue || 0), 0),
    sharedResources: sharedResources.length,
    pendingTransfers: interCompanyTransactions.filter(t => t.status === 'pending').length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Multi-Company Management</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage multiple companies, shared resources, and inter-company transactions</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowCreateCompany(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Company
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowCreateGroup(true)}
            leftIcon={<Users className="h-4 w-4" />}
          >
            Create Group
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowInterCompanyTransfer(true)}
            leftIcon={<ArrowRightLeft className="h-4 w-4" />}
          >
            Inter-Company Transfer
          </Button>
        </div>
      </div>

      {/* Current Company Info */}
      {currentCompany && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <Building className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{currentCompany.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {currentCompany.industry} • {currentCompany.employeeCount} employees
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-sm text-muted-foreground">Total Revenue</div>
                  <div className="text-lg font-semibold">{formatCurrency(currentCompany.totalRevenue)}</div>
                </div>
                {getStatusBadge(currentCompany.status as any)}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Consolidated Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Companies</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{consolidatedStats.totalCompanies}</div>
            <p className="text-xs text-muted-foreground">
              {consolidatedStats.activeCompanies} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{consolidatedStats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              Across all companies
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(consolidatedStats.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">
              Combined across companies
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Shared Resources</CardTitle>
            <Share className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{consolidatedStats.sharedResources}</div>
            <p className="text-xs text-muted-foreground">
              Resources shared between companies
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Transfers</CardTitle>
            <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{consolidatedStats.pendingTransfers}</div>
            <p className="text-xs text-muted-foreground">
              Inter-company transactions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Company Groups</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{companyGroups.length}</div>
            <p className="text-xs text-muted-foreground">
              Organized company clusters
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="companies">Companies ({companies.length})</TabsTrigger>
          <TabsTrigger value="users">Users ({companyUsers.length})</TabsTrigger>
          <TabsTrigger value="sharing">Sharing ({sharedResources.length})</TabsTrigger>
          <TabsTrigger value="transactions">Transactions ({interCompanyTransactions.length})</TabsTrigger>
          <TabsTrigger value="groups">Groups ({companyGroups.length})</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common multi-company management tasks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => setShowCreateCompany(true)}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Create New Company
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => setShowInviteUser(true)}
                  leftIcon={<Users className="h-4 w-4" />}
                >
                  Invite User to Company
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => setShowInterCompanyTransfer(true)}
                  leftIcon={<ArrowRightLeft className="h-4 w-4" />}
                >
                  Inter-Company Transfer
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => setShowShareResource(true)}
                  leftIcon={<Share className="h-4 w-4" />}
                >
                  Share Resource
                </Button>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest inter-company activities</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {interCompanyTransactions.slice(0, 5).map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <ArrowRightLeft className="h-4 w-4 text-blue-500" />
                        <div>
                          <p className="font-medium">{transaction.description}</p>
                          <p className="text-sm text-muted-foreground">
                            {companies.find(c => c.id === transaction.fromCompanyId)?.name} → {companies.find(c => c.id === transaction.toCompanyId)?.name}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(transaction.amount)}</div>
                        {getStatusBadge(transaction.status)}
                      </div>
                    </div>
                  ))}
                  {interCompanyTransactions.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <ArrowRightLeft className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No inter-company transactions yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Companies Tab */}
        <TabsContent value="companies" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="search">Search Companies</Label>
                  <div className="relative">
                    <Input
                      id="search"
                      placeholder="Search by name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                    <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="status-filter">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" onSelect={() => setStatusFilter('all')}>All Statuses</SelectItem>
                      <SelectItem value="active" onSelect={() => setStatusFilter('active')}>Active</SelectItem>
                      <SelectItem value="inactive" onSelect={() => setStatusFilter('inactive')}>Inactive</SelectItem>
                      <SelectItem value="suspended" onSelect={() => setStatusFilter('suspended')}>Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Companies Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCompanies.map((company) => (
              <Card key={company.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <Building className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{company.name}</CardTitle>
                        <CardDescription>{company.industry}</CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(company.status as any)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Employees</span>
                        <div className="font-semibold">{company.employeeCount}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Revenue</span>
                        <div className="font-semibold">{formatCurrency(company.totalRevenue)}</div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleSwitchCompany(company.id)}
                        className="flex-1"
                        disabled={currentCompany?.id === company.id}
                      >
                        {currentCompany?.id === company.id ? 'Current' : 'Switch To'}
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Company Users</span>
                <Button onClick={() => setShowInviteUser(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Invite User
                </Button>
              </CardTitle>
              <CardDescription>Manage users across all companies</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {companyUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                            {user.user.avatar ? (
                              <img src={user.user.avatar} alt={user.user.name} className="w-8 h-8 rounded-full" />
                            ) : (
                              <span className="text-sm font-medium">{user.user.name.charAt(0)}</span>
                            )}
                          </div>
                          <div>
                            <div className="font-medium">{user.user.name}</div>
                            <div className="text-sm text-muted-foreground">{user.user.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {companies.find(c => c.id === user.companyId)?.name || 'Unknown'}
                      </TableCell>
                      <TableCell>{getRoleBadge(user.role)}</TableCell>
                      <TableCell>
                        <Badge variant={user.isActive ? 'success' : 'secondary' as any}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(user.lastActive).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Button variant="secondary" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sharing Tab */}
        <TabsContent value="sharing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Shared Resources</span>
                <Button onClick={() => setShowShareResource(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Share Resource
                </Button>
              </CardTitle>
              <CardDescription>Resources shared between companies</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Resource</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Owner Company</TableHead>
                    <TableHead>Shared With</TableHead>
                    <TableHead>Permissions</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sharedResources.map((resource) => (
                    <TableRow key={resource.id}>
                      <TableCell className="font-medium">{resource.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" >
                          {resource.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {companies.find(c => c.id === resource.companyId)?.name || 'Unknown'}
                      </TableCell>
                      <TableCell>{resource.sharedWith.length} companies</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {resource.permissions.read.length > 0 && <Eye className="h-4 w-4 text-green-500" />}
                          {resource.permissions.write.length > 0 && <Edit className="h-4 w-4 text-blue-500" />}
                          {resource.permissions.admin.length > 0 && <Shield className="h-4 w-4 text-red-500" />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button variant="secondary" size="sm">
                          <Settings className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Inter-Company Transactions</CardTitle>
              <CardDescription>Transfers and transactions between companies</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>From → To</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Requested</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {interCompanyTransactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        <Badge variant="secondary" >
                          {transaction.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {companies.find(c => c.id === transaction.fromCompanyId)?.name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            → {companies.find(c => c.id === transaction.toCompanyId)?.name}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(transaction.amount, transaction.currency)}
                      </TableCell>
                      <TableCell>{transaction.description}</TableCell>
                      <TableCell>{getStatusBadge(transaction.status)}</TableCell>
                      <TableCell>{new Date(transaction.requestedBy).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Button variant="secondary" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Groups Tab */}
        <TabsContent value="groups" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Company Groups</span>
                <Button onClick={() => setShowCreateGroup(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Group
                </Button>
              </CardTitle>
              <CardDescription>Organize companies into groups for better management</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {companyGroups.map((group) => (
                  <Card key={group.id}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Globe className="h-5 w-5" />
                        {group.name}
                      </CardTitle>
                      <CardDescription>{group.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Companies</span>
                          <span className="font-medium">{group.companies.length}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Shared Resources</span>
                          <span className="font-medium">{group.sharedResources.length}</span>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="secondary" size="sm" className="flex-1">
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          <Button variant="secondary" size="sm">
                            <Settings className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Multi-Company Settings</CardTitle>
              <CardDescription>Configure multi-company features and permissions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Allow Company Creation</h4>
                  <p className="text-sm text-muted-foreground">Let users create new companies</p>
                </div>
                <Checkbox defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Inter-Company Transfers</h4>
                  <p className="text-sm text-muted-foreground">Enable transfers between companies</p>
                </div>
                <Checkbox defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Resource Sharing</h4>
                  <p className="text-sm text-muted-foreground">Allow sharing resources between companies</p>
                </div>
                <Checkbox defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Consolidated Reporting</h4>
                  <p className="text-sm text-muted-foreground">Generate reports across all companies</p>
                </div>
                <Checkbox defaultChecked />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Company Modal */}
      <Modal
        isOpen={showCreateCompany}
        onClose={() => setShowCreateCompany(false)}
        title="Create New Company"
        size="lg"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="company-name">Company Name *</Label>
              <Input
                id="company-name"
                value={newCompany.name}
                onChange={(e) => setNewCompany(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter company name"
              />
            </div>
            <div>
              <Label htmlFor="legal-name">Legal Name</Label>
              <Input
                id="legal-name"
                value={newCompany.legalName}
                onChange={(e) => setNewCompany(prev => ({ ...prev, legalName: e.target.value }))}
                placeholder="Legal entity name"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="industry">Industry</Label>
            <Select
              value={newCompany.industry}
              onValueChange={(value) => setNewCompany(prev => ({ ...prev, industry: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select industry" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="technology" onSelect={() => setNewCompany(prev => ({ ...prev, industry: 'technology' }))}  >Technology</SelectItem>
                <SelectItem value="healthcare" onSelect={() => setNewCompany(prev => ({ ...prev, industry: 'healthcare' }))}>Healthcare</SelectItem>
                <SelectItem value="finance" onSelect={() => setNewCompany(prev => ({ ...prev, industry: 'finance' }))}>Finance</SelectItem>
                <SelectItem value="manufacturing" onSelect={() => setNewCompany(prev => ({ ...prev, industry: 'manufacturing' }))}>Manufacturing</SelectItem>
                <SelectItem value="retail" onSelect={() => setNewCompany(prev => ({ ...prev, industry: 'retail' }))}>Retail</SelectItem>
                <SelectItem value="consulting" onSelect={() => setNewCompany(prev => ({ ...prev, industry: 'consulting' }))}>Consulting</SelectItem>
                <SelectItem value="other" onSelect={() => setNewCompany(prev => ({ ...prev, industry: 'other' }))}>Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={newCompany.description}
              onChange={(e) => setNewCompany(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Company description"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="currency">Currency</Label>
            <Select
              value={newCompany.settings?.currency}
              onValueChange={(value) => setNewCompany(prev => ({
                ...prev,
                settings: {
                  ...(prev.settings || {}),
                  currency: value as string
                } as any
              }))}
              options={[
                { label: 'USD', value: 'USD' },
                { label: 'EUR', value: 'EUR' },
                { label: 'GBP', value: 'GBP' },
                { label: 'CAD', value: 'CAD' }
              ]}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), currency: 'USD' } as any }))}>USD - US Dollar</SelectItem>
                <SelectItem value="EUR" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), currency: 'EUR' } as any }))}>EUR - Euro</SelectItem>
                <SelectItem value="GBP" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), currency: 'GBP' } as any }))}>GBP - British Pound</SelectItem>
                <SelectItem value="CAD" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), currency: 'CAD' } as any }))}>CAD - Canadian Dollar</SelectItem>
              </SelectContent>
            </Select>
            </div>
            <div>
              <Label htmlFor="timezone">Timezone</Label>
            <Select
              value={newCompany.settings?.timezone}
              onValueChange={(value) => setNewCompany(prev => ({
                ...prev,
                settings: {
                  ...(prev.settings || {}),
                  timezone: value as string
                } as any
              }))}
              options={[
                { label: 'America/New_York', value: 'America/New_York' },
                { label: 'America/Chicago', value: 'America/Chicago' },
                { label: 'America/Denver', value: 'America/Denver' },
                { label: 'America/Los_Angeles', value: 'America/Los_Angeles' },
                { label: 'UTC', value: 'UTC' }
              ]}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="America/New_York" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), timezone: 'America/New_York' } as any }))}>Eastern Time</SelectItem>
                <SelectItem value="America/Chicago" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), timezone: 'America/Chicago' } as any }))}>Central Time</SelectItem>
                <SelectItem value="America/Denver" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), timezone: 'America/Denver' } as any }))}>Mountain Time</SelectItem>
                <SelectItem value="America/Los_Angeles" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), timezone: 'America/Los_Angeles' } as any }))}>Pacific Time</SelectItem>
                <SelectItem value="UTC" onSelect={() => setNewCompany(prev => ({ ...prev, settings: { ...(prev.settings || {}), timezone: 'UTC' } as any }))}>UTC</SelectItem>
              </SelectContent>
            </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowCreateCompany(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateCompany}>
              Create Company
            </Button>
          </div>
        </div>
      </Modal>

      {/* Other modals would follow similar patterns */}
      {/* Invite User Modal */}
      <Modal
        isOpen={showInviteUser}
        onClose={() => setShowInviteUser(false)}
        title="Invite User to Company"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="invite-email">Email Address</Label>
            <Input id="invite-email" type="email" placeholder="user@company.com" />
          </div>
          <div>
            <Label htmlFor="invite-company">Company</Label>
            <Select onValueChange={setSelectedCompany}>
              <SelectTrigger>
                <SelectValue placeholder="Select company" />
              </SelectTrigger>
              <SelectContent>
                {companies.map(company => (
                  <SelectItem key={company.id} value={company.id} onSelect={() => setSelectedCompany(company.id)}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="invite-role">Role</Label>
            <Select onValueChange={setSelectedRole}>
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="viewer" onSelect={() => setSelectedRole('viewer')}>Viewer</SelectItem>
                <SelectItem value="employee" onSelect={() => setSelectedRole('employee')}>Employee</SelectItem>
                <SelectItem value="manager" onSelect={() => setSelectedRole('manager')}>Manager</SelectItem>
                <SelectItem value="admin" onSelect={() => setSelectedRole('admin')}>Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowInviteUser(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleInviteUser({})}>
              Send Invitation
            </Button>
          </div>
        </div>
      </Modal>

      {loading && <LoadingOverlay isVisible={loading} message="Loading companies..."><div /></LoadingOverlay>}
    </div>
  );
};
