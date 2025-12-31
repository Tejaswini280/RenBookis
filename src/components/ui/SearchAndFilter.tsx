import React, { useState, useCallback, useMemo } from 'react';
import { Input } from './Input';
import { Select } from './Select';
import { Button } from './Button';
import { Search, Filter, X, ChevronDown, ChevronUp } from 'lucide-react';

interface FilterOption {
  key: string;
  label: string;
  type: 'select' | 'date' | 'number' | 'boolean';
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
}

interface SearchAndFilterProps {
  onSearch: (query: string) => void;
  onFilter: (filters: Record<string, any>) => void;
  onClear: () => void;
  filters: FilterOption[];
  placeholder?: string;
  className?: string;
  showAdvanced?: boolean;
}

export const SearchAndFilter: React.FC<SearchAndFilterProps> = ({
  onSearch,
  onFilter,
  onClear,
  filters,
  placeholder = 'Search...',
  className = '',
  showAdvanced = false
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(showAdvanced);
  const [activeFilters, setActiveFilters] = useState<Record<string, any>>({});

  // Debounced search
  const debouncedSearch = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return (query: string) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          onSearch(query);
        }, 300);
      };
    })(),
    [onSearch]
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    debouncedSearch(value);
  }, [debouncedSearch]);

  const handleFilterChange = useCallback((key: string, value: any) => {
    const newFilters = { ...activeFilters };
    if (value === '' || value === null || value === undefined) {
      delete newFilters[key];
    } else {
      newFilters[key] = value;
    }
    setActiveFilters(newFilters);
    onFilter(newFilters);
  }, [activeFilters, onFilter]);

  const handleClearAll = useCallback(() => {
    setSearchQuery('');
    setActiveFilters({});
    onClear();
  }, [onClear]);

  const activeFilterCount = useMemo(() => {
    return Object.keys(activeFilters).length + (searchQuery ? 1 : 0);
  }, [activeFilters, searchQuery]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 min-w-0">
          <Input
            type="text"
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            icon={<Search className="h-4 w-4" />}
            className="w-full"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
            leftIcon={<Filter className="h-4 w-4" />}
            rightIcon={isAdvancedOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">Filters</span>
            <span className="sm:hidden">Filter</span>
            {activeFilterCount > 0 && (
              <span className="ml-2 bg-blue-600 text-white text-xs rounded-full px-2 py-0.5">
                {activeFilterCount}
              </span>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button
              variant="secondary"
              onClick={handleClearAll}
              leftIcon={<X className="h-4 w-4" />}
            >
              <span className="hidden sm:inline">Clear</span>
              <span className="sm:hidden">Clear</span>
            </Button>
          )}
        </div>
      </div>

      {/* Advanced Filters */}
      {isAdvancedOpen && (
        <div className="bg-gray-50 rounded-lg p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filters.map((filter) => (
              <FilterField
                key={filter.key}
                filter={filter}
                value={activeFilters[filter.key]}
                onChange={(value) => handleFilterChange(filter.key, value)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Active Filters Display */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {searchQuery && (
            <FilterChip
              label={`Search: "${searchQuery}"`}
              onRemove={() => {
                setSearchQuery('');
                onSearch('');
              }}
            />
          )}
          {Object.entries(activeFilters).map(([key, value]) => {
            const filter = filters.find(f => f.key === key);
            return (
              <FilterChip
                key={key}
                label={`${filter?.label || key}: ${formatFilterValue(value, filter)}`}
                onRemove={() => handleFilterChange(key, null)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

interface FilterFieldProps {
  filter: FilterOption;
  value: any;
  onChange: (value: any) => void;
}

const FilterField: React.FC<FilterFieldProps> = ({ filter, value, onChange }) => {
  switch (filter.type) {
    case 'select':
      return (
        <Select
          label={filter.label}
          value={value || ''}
          onValueChange={(e) => onChange(e || null)}
          options={[
            { value: '', label: 'All' },
            ...(filter.options || [])
          ]}
        />
      );

    case 'date':
      return (
        <Input
          label={filter.label}
          type="date"
          value={value || ''}
          onChange={(e) => onChange(e || null)}
        />
      );

    case 'number':
      return (
        <Input
          label={filter.label}
          type="number"
          value={value || ''}
          onChange={(e) => onChange(e ? Number(e) : null)}
          min={filter.min}
          max={filter.max}
        />
      );

    case 'boolean':
      return (
        <div className="flex items-center">
          <input
            type="checkbox"
            id={filter.key}
            checked={value || false}
            onChange={(e) => onChange(e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor={filter.key} className="ml-2 block text-sm text-gray-700">
            {filter.label}
          </label>
        </div>
      );

    default:
      return null;
  }
};

interface FilterChipProps {
  label: string;
  onRemove: () => void;
}

const FilterChip: React.FC<FilterChipProps> = ({ label, onRemove }) => {
  return (
    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
      {label}
      <button
        onClick={onRemove}
        className="ml-2 inline-flex items-center justify-center w-4 h-4 rounded-full text-blue-600 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="Remove filter"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
};

function formatFilterValue(value: any, filter?: FilterOption): string {
  if (filter?.type === 'select') {
    const option = filter.options?.find(opt => opt.value === value);
    return option?.label || value;
  }
  if (filter?.type === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (filter?.type === 'date') {
    return new Date(value).toLocaleDateString();
  }
  return String(value);
}

// Hook for managing search and filter state
export function useSearchAndFilter<T>(
  items: T[],
  searchFields: (keyof T)[],
  filterFields: Record<string, (item: T) => any>
) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<Record<string, any>>({});

  const filteredItems = useMemo(() => {
    let result = items;

    // Apply search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(item =>
        searchFields.some(field => {
          const value = item[field];
          return value && String(value).toLowerCase().includes(query);
        })
      );
    }

    // Apply filters
    Object.entries(filters).forEach(([key, filterValue]) => {
      if (filterValue !== null && filterValue !== undefined && filterValue !== '') {
        const filterFn = filterFields[key];
        if (filterFn) {
          result = result.filter(item => {
            const itemValue = filterFn(item);
            if (Array.isArray(filterValue)) {
              return filterValue.includes(itemValue);
            }
            return itemValue === filterValue;
          });
        }
      }
    });

    return result;
  }, [items, searchQuery, filters, searchFields, filterFields]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleFilter = useCallback((newFilters: Record<string, any>) => {
    setFilters(newFilters);
  }, []);

  const handleClear = useCallback(() => {
    setSearchQuery('');
    setFilters({});
  }, []);

  return {
    searchQuery,
    filters,
    filteredItems,
    handleSearch,
    handleFilter,
    handleClear
  };
}
