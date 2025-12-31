import React, { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, Filter, Download, Eye, Search } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { Input } from './Input';
import { VirtualizedList } from './VirtualizedList';

export interface Column<T> {
  key: string;
  header: string;
  accessor: (item: T) => React.ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
  mobile?: 'show' | 'hide' | 'stack';
  render?: (value: any, item: T) => React.ReactNode;
}

export interface ResponsiveTableProps<T> {
  data: T[];
  columns: Column<T>[];
  sortable?: boolean;
  filterable?: boolean;
  searchable?: boolean;
  pagination?: boolean;
  virtualized?: boolean;
  virtualizedHeight?: number;
  virtualizedItemHeight?: number;
  itemsPerPage?: number;
  onRowClick?: (item: T) => void;
  onExport?: () => void;
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
}

export const ResponsiveTable = <T extends Record<string, any>>({
  data,
  columns,
  sortable = true,
  filterable = true,
  searchable = true,
  pagination = true,
  virtualized = false,
  virtualizedHeight = 400,
  virtualizedItemHeight = 50,
  itemsPerPage = 10,
  onRowClick,
  onExport,
  loading = false,
  emptyMessage = 'No data available',
  className = '',
}: ResponsiveTableProps<T>) => {
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Filter and search data
  const filteredData = useMemo(() => {
    let result = [...data];

    // Apply search
    if (searchTerm) {
      result = result.filter(item =>
        Object.values(item).some(value =>
          String(value).toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        result = result.filter(item => {
          const itemValue = item[key];
          return String(itemValue).toLowerCase().includes(value.toLowerCase());
        });
      }
    });

    return result;
  }, [data, searchTerm, filters]);

  // Sort data
  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [filteredData, sortConfig]);

  // Paginate data
  const paginatedData = useMemo(() => {
    if (!pagination) return sortedData;

    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedData, currentPage, itemsPerPage, pagination]);

  // Handle sorting
  const handleSort = (key: string) => {
    if (!sortable) return;

    setSortConfig(prev => {
      if (prev?.key === key) {
        return {
          key,
          direction: prev.direction === 'asc' ? 'desc' : 'asc',
        };
      }
      return { key, direction: 'asc' };
    });
  };

  // Handle filtering
  const handleFilter = (key: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
    setCurrentPage(1);
  };

  // Handle search
  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  // Get sort icon
  const getSortIcon = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <ChevronUp className="h-4 w-4 text-gray-400" />;
    }
    return sortConfig.direction === 'asc' ? (
      <ChevronUp className="h-4 w-4 text-blue-600" />
    ) : (
      <ChevronDown className="h-4 w-4 text-blue-600" />
    );
  };

  // Calculate total pages
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  
  // Determine if virtual scrolling should be used
  const shouldUseVirtualization = virtualized || (sortedData.length > 1000 && !pagination);

  // Data to display (virtualized or paginated)
  const displayData = shouldUseVirtualization ? sortedData : paginatedData;

  // Row renderer for virtualized list
  const renderTableRow = (item: T) => (
    <tr
      data-testid="table-row"
      className={`hover:bg-gray-50 ${onRowClick ? 'cursor-pointer' : ''}`}
      onClick={() => onRowClick?.(item)}
    >
      {columns.map(col => (
        <td
          key={col.key}
          className={`px-6 py-4 whitespace-nowrap text-sm text-gray-900 ${
            col.mobile === 'hide' ? 'hidden md:table-cell' : ''
          }`}
        >
          {col.render ? col.render(col.accessor(item), item) : col.accessor(item)}
        </td>
      ))}
      {onRowClick && (
        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
          <button className="text-blue-600 hover:text-blue-900">
            <Eye className="h-4 w-4" />
          </button>
        </td>
      )}
    </tr>
  );

  if (loading) {
    return (
      <Card className={`p-6 ${className}`}>
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </Card>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          {searchable && (
            <div className="w-full sm:w-64">
              <Input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                icon={<Search className="h-4 w-4" />}
              />
            </div>
          )}
          
          {filterable && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? 'bg-blue-50 text-blue-600' : ''}
              leftIcon={<Filter className="h-4 w-4" />}
            >
              <span className="hidden sm:inline">Filters</span>
              <span className="sm:hidden">Filter</span>
            </Button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 rounded-lg">
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-2 text-sm rounded-l-lg transition-colors ${
                viewMode === 'table'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span className="hidden sm:inline">Table</span>
              <span className="sm:hidden">List</span>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-2 text-sm rounded-r-lg transition-colors ${
                viewMode === 'cards'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span className="hidden sm:inline">Cards</span>
              <span className="sm:hidden">Grid</span>
            </button>
          </div>

          {onExport && (
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={onExport}
              leftIcon={<Download className="h-4 w-4" />}
            >
              <span className="hidden sm:inline">Export</span>
              <span className="sm:hidden">Export</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      {showFilters && filterable && (
        <Card className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {columns
              .filter(col => col.filterable)
              .map(col => (
                <div key={col.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {col.header}
                  </label>
                  <Input
                    type="text"
                    placeholder={`Filter ${col.header}...`}
                    value={filters[col.key] || ''}
                    onChange={(e) => handleFilter(col.key, e.target.value)}
                  />
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 dark:bg-slate-800">
                <tr>
                  {columns.map(col => (
                    <th
                      key={col.key}
                      className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                        col.sortable ? 'cursor-pointer hover:bg-gray-100' : ''
                      } ${col.mobile === 'hide' ? 'hidden md:table-cell' : ''}`}
                      onClick={() => col.sortable && handleSort(col.key)}
                      style={{ width: col.width }}
                    >
                      <div className="flex items-center space-x-1">
                        <span>{col.header}</span>
                        {col.sortable && getSortIcon(col.key)}
                      </div>
                    </th>
                  ))}
                  {onRowClick && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              {shouldUseVirtualization ? (
                <tbody className="bg-white" data-testid="data-table">
                  <tr>
                    <td colSpan={columns.length + (onRowClick ? 1 : 0)} className="p-0">
                      <VirtualizedList
                        items={displayData}
                        height={virtualizedHeight}
                        itemHeight={virtualizedItemHeight}
                        renderItem={(item, index) => (
                          <div key={index} style={{ height: virtualizedItemHeight }}>
                            <table className="min-w-full">
                              <tbody>
                                {renderTableRow(item)}
                              </tbody>
                            </table>
                          </div>
                        )}
                        className="border-0"
                      />
                    </td>
                  </tr>
                </tbody>
              ) : (
                <tbody className="bg-white divide-y divide-gray-200" data-testid="data-table">
                  {displayData.map((item, index) => renderTableRow(item))}
                </tbody>
              )}
            </table>
          </div>
          {shouldUseVirtualization && (
            <div className="px-4 py-2 bg-gray-50 text-xs text-gray-500 border-t">
              Showing {displayData.length.toLocaleString()} of {filteredData.length.toLocaleString()} results (Virtual Scrolling Enabled)
            </div>
          )}
        </Card>
      )}

      {/* Cards View */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayData.slice(0, shouldUseVirtualization ? 50 : displayData.length).map((item, index) => (
            <Card key={index} className={`p-4 hover:shadow-md transition-shadow ${onRowClick ? 'cursor-pointer' : ''}`}>
              <div className="space-y-3">
                {columns
                  .filter(col => col.mobile !== 'hide')
                  .map(col => (
                    <div key={col.key}>
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {col.header}
                      </div>
                      <div className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                        {col.render ? col.render(col.accessor(item), item) : col.accessor(item)}
                      </div>
                    </div>
                  ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {filteredData.length === 0 && (
        <Card className="p-12 text-center">
          <div className="text-gray-500">
            <Filter className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No results found</h3>
            <p className="text-gray-600 dark:text-gray-400">{emptyMessage}</p>
          </div>
        </Card>
      )}

      {/* Pagination */}
      {pagination && !shouldUseVirtualization && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {((currentPage - 1) * itemsPerPage) + 1} to{' '}
            {Math.min(currentPage * itemsPerPage, filteredData.length)} of{' '}
            {filteredData.length} results
          </div>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            
            <div className="flex items-center space-x-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1 text-sm rounded ${
                    currentPage === page
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
