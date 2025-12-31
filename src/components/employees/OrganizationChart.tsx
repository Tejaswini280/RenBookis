import React, { useState } from 'react';
import { ChevronDown, ChevronRight, User, Building2, Mail, Phone, ExternalLink } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { config } from '../../lib/config';

interface OrgNode {
  id: string;
  name: string;
  email?: string;
  role?: string;
  department?: string;
  position?: string;
  directReports?: OrgNode[];
  avatar?: string;
  phone?: string;
  status?: 'Active' | 'On Leave' | 'Terminated';
}

interface OrganizationChartProps {
  data: OrgNode[];
  onNodeClick?: (node: OrgNode) => void;
  onEditNode?: (node: OrgNode) => void;
  onViewProfile?: (node: OrgNode) => void;
}

export const OrganizationChart: React.FC<OrganizationChartProps> = ({
  data,
  onNodeClick,
  onEditNode,
  onViewProfile
}) => {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const handleNodeClick = (node: OrgNode) => {
    setSelectedNode(node.id);
    onNodeClick?.(node);
  };

  const getNodeColor = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'ceo':
      case 'president':
        return 'bg-gradient-to-r from-purple-500 to-purple-600';
      case 'manager':
      case 'director':
        return 'bg-gradient-to-r from-blue-500 to-blue-600';
      case 'lead':
      case 'senior':
        return 'bg-gradient-to-r from-green-500 to-green-600';
      case 'admin':
        return 'bg-gradient-to-r from-orange-500 to-orange-600';
      default:
        return 'bg-gradient-to-r from-gray-500 to-gray-600';
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200';
      case 'On Leave':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200';
      case 'Terminated':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200';
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
    }
  };

  const renderNode = (node: OrgNode, level: number = 0): React.ReactNode => {
    const isExpanded = expandedNodes.has(node.id);
    const hasChildren = node.directReports && node.directReports.length > 0;
    const isSelected = selectedNode === node.id;

    return (
      <div key={node.id} className="relative">
        {/* Node Card */}
        <div 
          className={`
            relative group cursor-pointer transition-all duration-200 hover:scale-105
            ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
          `}
          onClick={() => handleNodeClick(node)}
        >
          {/* Connection Lines */}
          {level > 0 && (
            <div className="absolute -top-4 left-1/2 w-px h-4 bg-gray-300 dark:bg-slate-600 transform -translate-x-1/2" />
          )}
          
          <Card className={`
            p-4 min-w-[280px] max-w-[320px] shadow-lg hover:shadow-xl transition-all duration-200
            ${isSelected ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800' : 'bg-white dark:bg-slate-800'}
          `}>
            {/* Header with Avatar and Basic Info */}
            <div className="flex items-start space-x-3">
              <div className={`
                w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg
                ${getNodeColor(node.role)}
                ${!node.avatar ? '' : 'bg-cover bg-center'}
              `}
              style={node.avatar ? { 
                backgroundImage: `url(${(() => {
                  if (node.avatar.startsWith('http')) {
                    return node.avatar;
                  }
                  // Handle both API route and static file URLs
                                        if (node.avatar.startsWith('/uploads/')) {
                      // Static file URL - construct full URL
                      return `${config.apiBaseUrl.replace('/api', '')}${node.avatar}`;
                    } else {
                      // API route URL - use the full API URL (node.avatar already starts with /api)
                      return `${config.apiBaseUrl.replace('/api', '')}${node.avatar}`;
                    }
                })()})` 
              } : {}}
              >
                {!node.avatar && (node.name?.charAt(0) || '?')}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{node.name}</h3>
                  {node.status && (
                    <Badge variant={getStatusColor(node.status) as any}>
                      {node.status}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{node.position || node.role}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{node.department}</p>
              </div>
            </div>

            {/* Contact Info */}
            <div className="mt-3 space-y-1">
              {node.email && (
                <div className="flex items-center space-x-2 text-xs text-gray-600 dark:text-gray-400">
                  <Mail className="h-3 w-3 flex-shrink-0" />
                  <span className="truncate">{node.email}</span>
                </div>
              )}
              {node.phone && (
                <div className="flex items-center space-x-2 text-xs text-gray-600 dark:text-gray-400">
                  <Phone className="h-3 w-3 flex-shrink-0" />
                  <span>{node.phone}</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center space-x-1">
                {hasChildren && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleNode(node.id);
                    }}
                    className="h-6 px-2 text-xs"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                    <span className="ml-1">
                      {node.directReports?.length || 0} reports
                    </span>
                  </Button>
                )}
              </div>
              
              <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {onViewProfile && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewProfile(node);
                    }}
                    className="h-6 px-2 text-xs"
                  >
                    <User className="h-3 w-3" />
                  </Button>
                )}
                {onEditNode && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditNode(node);
                    }}
                    className="h-6 px-2 text-xs"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <div className="mt-4 ml-8 relative">
            {/* Vertical line connecting to children */}
            <div className="absolute left-4 top-0 w-px h-full bg-gray-300 dark:bg-slate-600" />
            
            <div className="space-y-4">
              {node.directReports!.map((child, _index) => (
                <div key={child.id} className="relative">
                  {/* Horizontal line to child */}
                  <div className="absolute left-4 top-6 w-4 h-px bg-gray-300 dark:bg-slate-600" />
                  {renderNode(child, level + 1)}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-500 dark:text-gray-400">
        <Building2 className="h-12 w-12 mb-4 text-gray-300 dark:text-gray-600" />
        <h3 className="text-lg font-medium mb-2 text-gray-900 dark:text-gray-100">No Organization Data</h3>
        <p className="text-sm text-center max-w-md text-gray-600 dark:text-gray-400">
          No hierarchy data available. Add employees and assign managers to build your organization chart.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-800 dark:to-slate-900 min-h-[600px]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Organization Chart</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">Interactive hierarchy view of your organization</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setExpandedNodes(new Set())}
          >
            Collapse All
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const allNodeIds = new Set<string>();
              const collectIds = (nodes: OrgNode[]) => {
                nodes.forEach(node => {
                  allNodeIds.add(node.id);
                  if (node.directReports) {
                    collectIds(node.directReports);
                  }
                });
              };
              collectIds(data);
              setExpandedNodes(allNodeIds);
            }}
          >
            Expand All
          </Button>
        </div>
      </div>

      <div className="flex justify-center">
        <div className="space-y-4">
          {data.map((node) => renderNode(node))}
        </div>
      </div>
    </div>
  );
};
