import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/Dialog';
import { Badge } from '../ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { LoadingSpinner } from '../ui/LoadingStates';
import {
  ArrowRightLeft,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Link,
  Unlink,
  RefreshCw,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from '../../hooks/use-toast';

interface IntegrationMapping {
  id: string;
  integrationId: string;
  entityType: string;
  externalId: string;
  internalId: string;
  mappingType: 'bidirectional' | 'import_only' | 'export_only';
  lastSyncedAt?: string;
  syncStatus: 'synced' | 'pending' | 'failed';
  createdAt: string;
  updatedAt: string;
}

interface Integration {
  id: string;
  name: string;
  provider: string;
  status: string;
}

const ENTITY_TYPES = [
  'project', 'task', 'employee', 'invoice', 'customer', 'vendor', 'account', 'transaction'
];

const MAPPING_TYPES = [
  { value: 'bidirectional', label: 'Bidirectional', description: 'Sync both ways' },
  { value: 'import_only', label: 'Import Only', description: 'Only import from external system' },
  { value: 'export_only', label: 'Export Only', description: 'Only export to external system' }
];

export const IntegrationMappings: React.FC = () => {
  const [mappings, setMappings] = useState<IntegrationMapping[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMappingDialog, setShowMappingDialog] = useState(false);
  const [editingMapping, setEditingMapping] = useState<IntegrationMapping | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [integrationFilter, setIntegrationFilter] = useState<string>('all');
  const [entityFilter, setEntityFilter] = useState<string>('all');

  // Form state
  const [mappingForm, setMappingForm] = useState({
    integrationId: '',
    entityType: '',
    externalId: '',
    internalId: '',
    mappingType: 'bidirectional' as const
  });

  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [mappingsRes, integrationsRes] = await Promise.all([
          api.get('/integrations/mappings'),
          api.get('/integrations')
        ]);

        setMappings(mappingsRes.data || []);
        setIntegrations(integrationsRes.data || []);
      } catch (error) {
        console.error('Failed to fetch integration mappings:', error);
        toast({
          title: "Failed to load mappings",
          description: "Unable to fetch integration mappings",
          variant: "error",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter mappings
  const filteredMappings = useMemo(() => {
    return mappings.filter(mapping => {
      const integration = integrations.find(i => i.id === mapping.integrationId);
      const matchesSearch = mapping.externalId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           mapping.internalId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           integration?.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesIntegration = integrationFilter === 'all' || mapping.integrationId === integrationFilter;
      const matchesEntity = entityFilter === 'all' || mapping.entityType === entityFilter;

      return matchesSearch && matchesIntegration && matchesEntity;
    });
  }, [mappings, integrations, searchTerm, integrationFilter, entityFilter]);

  const handleCreateMapping = async () => {
    try {
      const response = await api.post('/integrations/mappings', mappingForm);
      setMappings(prev => [...prev, response.data]);
      setShowMappingDialog(false);
      resetMappingForm();
      toast({
        title: "Mapping Created",
        description: "Integration mapping has been successfully created",
        variant: "success",
      });
    } catch (error: any) {
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create integration mapping",
        variant: "error",
      });
    }
  };

  const handleUpdateMapping = async () => {
    if (!editingMapping) return;

    try {
      const response = await api.patch(`/integrations/mappings/${editingMapping.id}`, mappingForm);
      setMappings(prev => prev.map(mapping =>
        mapping.id === editingMapping.id ? response.data : mapping
      ));
      setShowMappingDialog(false);
      setEditingMapping(null);
      resetMappingForm();
      toast({
        title: "Mapping Updated",
        description: "Integration mapping has been successfully updated",
        variant: "success",
      });
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update integration mapping",
        variant: "error",
      });
    }
  };

  const handleDeleteMapping = async (mappingId: string) => {
    if (!confirm('Are you sure you want to delete this integration mapping? This may affect data synchronization.')) {
      return;
    }

    try {
      await api.delete(`/integrations/mappings/${mappingId}`);
      setMappings(prev => prev.filter(mapping => mapping.id !== mappingId));
      toast({
        title: "Mapping Deleted",
        description: "Integration mapping has been successfully deleted",
        variant: "success",
      });
    } catch (error: any) {
      toast({
        title: "Deletion Failed",
        description: error.message || "Failed to delete integration mapping",
        variant: "error",
      });
    }
  };

  const handleSyncMapping = async (mappingId: string) => {
    try {
      const response = await api.post(`/integrations/mappings/${mappingId}/sync`);
      // Update the mapping's last synced time
      setMappings(prev => prev.map(mapping =>
        mapping.id === mappingId
          ? { ...mapping, lastSyncedAt: new Date().toISOString(), syncStatus: 'synced' }
          : mapping
      ));
      toast({
        title: "Sync Completed",
        description: "Mapping synchronization completed successfully",
        variant: "success",
      });
    } catch (error: any) {
      // Update the mapping's sync status to failed
      setMappings(prev => prev.map(mapping =>
        mapping.id === mappingId
          ? { ...mapping, syncStatus: 'failed' }
          : mapping
      ));
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync mapping",
        variant: "error",
      });
    }
  };

  const resetMappingForm = () => {
    setMappingForm({
      integrationId: '',
      entityType: '',
      externalId: '',
      internalId: '',
      mappingType: 'bidirectional'
    });
  };

  const openMappingDialog = (mapping?: IntegrationMapping) => {
    if (mapping) {
      setEditingMapping(mapping);
      setMappingForm({
        integrationId: mapping.integrationId,
        entityType: mapping.entityType,
        externalId: mapping.externalId,
        internalId: mapping.internalId,
        mappingType: mapping.mappingType
      });
    } else {
      resetMappingForm();
      setEditingMapping(null);
    }
    setShowMappingDialog(true);
  };

  const getIntegrationName = (integrationId: string) => {
    const integration = integrations.find(i => i.id === integrationId);
    return integration?.name || 'Unknown Integration';
  };

  const getSyncStatusBadge = (status: string) => {
    switch (status) {
      case 'synced':
        return <Badge variant="success" className="flex items-center gap-1">
          <CheckCircle className="h-3 w-3" />
          Synced
        </Badge>;
      case 'pending':
        return <Badge variant="warning">Pending</Badge>;
      case 'failed':
        return <Badge variant="danger" className="flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          Failed
        </Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const stats = useMemo(() => {
    const totalMappings = mappings.length;
    const syncedMappings = mappings.filter(m => m.syncStatus === 'synced').length;
    const failedMappings = mappings.filter(m => m.syncStatus === 'failed').length;
    const pendingMappings = mappings.filter(m => m.syncStatus === 'pending').length;

    return { totalMappings, syncedMappings, failedMappings, pendingMappings };
  }, [mappings]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <ArrowRightLeft className="h-6 w-6 text-blue-500" />
            Integration Mappings
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Map fields between external systems and internal data structures
          </p>
        </div>
        <Button onClick={() => openMappingDialog()}>
          <Plus className="h-4 w-4 mr-2" />
          Add Mapping
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Mappings</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totalMappings}</p>
              </div>
              <Link className="h-8 w-8 text-gray-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Synced</p>
                <p className="text-2xl font-bold text-green-600">{stats.syncedMappings}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pendingMappings}</p>
              </div>
              <RefreshCw className="h-8 w-8 text-yellow-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Failed</p>
                <p className="text-2xl font-bold text-red-600">{stats.failedMappings}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-red-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search mappings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <Label>Integration</Label>
              <Select value={integrationFilter} onValueChange={setIntegrationFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Integrations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Integrations</SelectItem>
                  {integrations.map(integration => (
                    <SelectItem key={integration.id} value={integration.id}>
                      {integration.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Entity Type</Label>
              <Select value={entityFilter} onValueChange={setEntityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Entities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Entities</SelectItem>
                  {ENTITY_TYPES.map(entity => (
                    <SelectItem key={entity} value={entity}>
                      {entity.charAt(0).toUpperCase() + entity.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button variant="outline" onClick={() => {
                setSearchTerm('');
                setIntegrationFilter('all');
                setEntityFilter('all');
              }}>
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mappings Table */}
      <Card>
        <CardHeader>
          <CardTitle>Field Mappings</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredMappings.length === 0 ? (
            <div className="text-center py-12">
              <ArrowRightLeft className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                No Integration Mappings Found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Create mappings to synchronize data between external systems and your internal data.
              </p>
              <Button onClick={() => openMappingDialog()}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Mapping
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Integration</TableHead>
                  <TableHead>Entity Type</TableHead>
                  <TableHead>External ID</TableHead>
                  <TableHead>Internal ID</TableHead>
                  <TableHead>Mapping Type</TableHead>
                  <TableHead>Sync Status</TableHead>
                  <TableHead>Last Synced</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMappings.map((mapping) => (
                  <TableRow key={mapping.id}>
                    <TableCell className="font-medium">
                      {getIntegrationName(mapping.integrationId)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {mapping.entityType}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {mapping.externalId}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {mapping.internalId}
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        mapping.mappingType === 'bidirectional' ? 'secondary' :
                        mapping.mappingType === 'import_only' ? 'primary' : 'outline'
                      }>
                        {mapping.mappingType.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {getSyncStatusBadge(mapping.syncStatus)}
                    </TableCell>
                    <TableCell>
                      {mapping.lastSyncedAt
                        ? new Date(mapping.lastSyncedAt).toLocaleDateString()
                        : 'Never'
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSyncMapping(mapping.id)}
                          disabled={mapping.syncStatus === 'pending'}
                        >
                          <RefreshCw className={`h-4 w-4 ${
                            mapping.syncStatus === 'pending' ? 'animate-spin' : ''
                          }`} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openMappingDialog(mapping)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteMapping(mapping.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Mapping Creation/Edit Dialog */}
      <Dialog open={showMappingDialog} onOpenChange={setShowMappingDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingMapping ? 'Edit Integration Mapping' : 'Create Integration Mapping'}
            </DialogTitle>
            <DialogDescription>
              Map external system fields to internal data structures
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="mapping-integration">Integration</Label>
              <Select
                value={mappingForm.integrationId}
                onValueChange={(value) => setMappingForm(prev => ({ ...prev, integrationId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select integration" />
                </SelectTrigger>
                <SelectContent>
                  {integrations.filter(i => i.status === 'active').map(integration => (
                    <SelectItem key={integration.id} value={integration.id}>
                      {integration.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="mapping-entity">Entity Type</Label>
              <Select
                value={mappingForm.entityType}
                onValueChange={(value) => setMappingForm(prev => ({ ...prev, entityType: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select entity type" />
                </SelectTrigger>
                <SelectContent>
                  {ENTITY_TYPES.map(entity => (
                    <SelectItem key={entity} value={entity}>
                      {entity.charAt(0).toUpperCase() + entity.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="mapping-external">External ID</Label>
              <Input
                id="mapping-external"
                value={mappingForm.externalId}
                onChange={(e) => setMappingForm(prev => ({ ...prev, externalId: e.target.value }))}
                placeholder="ID from external system"
              />
            </div>

            <div>
              <Label htmlFor="mapping-internal">Internal ID</Label>
              <Input
                id="mapping-internal"
                value={mappingForm.internalId}
                onChange={(e) => setMappingForm(prev => ({ ...prev, internalId: e.target.value }))}
                placeholder="Internal system ID"
              />
            </div>

            <div>
              <Label htmlFor="mapping-type">Mapping Type</Label>
              <Select
                value={mappingForm.mappingType}
                onValueChange={(value) => setMappingForm(prev => ({ ...prev, mappingType: value as any }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MAPPING_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      <div>
                        <div className="font-medium">{type.label}</div>
                        <div className="text-sm text-gray-500">{type.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" onClick={() => setShowMappingDialog(false)}>
                Cancel
              </Button>
              <Button onClick={editingMapping ? handleUpdateMapping : handleCreateMapping}>
                {editingMapping ? 'Update Mapping' : 'Create Mapping'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
