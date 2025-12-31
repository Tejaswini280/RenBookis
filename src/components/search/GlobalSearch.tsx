import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, X, FileText, Users, DollarSign, Calendar, Building2, Filter, TrendingUp, Clock, BarChart3 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { api } from '../../lib/api';

interface SearchResult {
  id: string;
  type: 'expense' | 'employee' | 'document' | 'project' | 'invoice';
  title: string;
  description: string;
  url: string;
  metadata: Record<string, any>;
  score: number;
}

interface SearchFilters {
  types: string[];
  dateRange: {
    start: string;
    end: string;
  } | null;
  amountRange: {
    min: number;
    max: number;
  } | null;
  sortBy: 'relevance' | 'date' | 'amount';
}

interface SearchSuggestion {
  text: string;
  type: string;
  category: string;
  count: number;
}

interface SearchAnalytics {
  searchableItems: {
    expenses: number;
    employees: number;
    projects: number;
    invoices: number;
    documents: number;
  };
  recentActivity: {
    newExpenses: number;
    newProjects: number;
  };
  searchTrends: {
    popularTerms: string[];
    popularCategories: string[];
  };
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onResultClick: (result: SearchResult) => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  isOpen,
  onClose,
  onResultClick
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [analytics, setAnalytics] = useState<SearchAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    types: [],
    dateRange: null,
    amountRange: null,
    sortBy: 'relevance'
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchTimeoutRef = useRef<NodeJS.Timeout>();
  const suggestionsTimeoutRef = useRef<NodeJS.Timeout>();
  const inputRef = useRef<HTMLInputElement>(null);

  const searchTypes = [
    { id: 'expense', label: 'Expenses', icon: DollarSign, color: 'text-green-600' },
    { id: 'employee', label: 'Employees', icon: Users, color: 'text-blue-600' },
    { id: 'document', label: 'Documents', icon: FileText, color: 'text-purple-600' },
    { id: 'project', label: 'Projects', icon: Building2, color: 'text-orange-600' },
    { id: 'invoice', label: 'Invoices', icon: Calendar, color: 'text-red-600' },
  ];

  // Fetch search suggestions
  const fetchSuggestions = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setSuggestionsLoading(true);
    try {
      const response = await api.get(`/search/suggestions?q=${encodeURIComponent(searchQuery)}&limit=8`);
      setSuggestions(response.suggestions || []);
      setShowSuggestions(true);
    } catch (error) {
      console.error('Suggestions fetch failed:', error);
      setSuggestions([]);
    } finally {
      setSuggestionsLoading(false);
    }
  }, []);

  // Fetch search analytics
  const fetchAnalytics = useCallback(async () => {
    try {
      const response = await api.get('/search/analytics');
      setAnalytics(response.analytics);
    } catch (error) {
      console.error('Analytics fetch failed:', error);
    }
  }, []);

  // Debounced search function using advanced endpoint
  const performSearch = useCallback(async (searchQuery: string, searchFilters: SearchFilters) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: searchQuery,
        types: searchFilters.types.join(','),
        sortBy: searchFilters.sortBy,
        limit: '20',
        page: '1',
      });

      if (searchFilters.dateRange?.start) params.append('dateStart', searchFilters.dateRange.start);
      if (searchFilters.dateRange?.end) params.append('dateEnd', searchFilters.dateRange.end);
      if (searchFilters.amountRange?.min) params.append('amountMin', searchFilters.amountRange.min.toString());
      if (searchFilters.amountRange?.max) params.append('amountMax', searchFilters.amountRange.max.toString());

      const response = await api.get(`/search/advanced?${params}`);
      setResults(response.results || []);
      setShowSuggestions(false);
    } catch (error) {
      console.error('Advanced search failed:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search effect
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      performSearch(query, filters);
    }, 300); // 300ms debounce

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [query, filters, performSearch]);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Debounced suggestions effect
  useEffect(() => {
    if (suggestionsTimeoutRef.current) {
      clearTimeout(suggestionsTimeoutRef.current);
    }

    suggestionsTimeoutRef.current = setTimeout(() => {
      if (query.length >= 2 && !results.length) {
        fetchSuggestions(query);
      } else {
        setShowSuggestions(false);
      }
    }, 150); // Faster debounce for suggestions

    return () => {
      if (suggestionsTimeoutRef.current) {
        clearTimeout(suggestionsTimeoutRef.current);
      }
    };
  }, [query, results.length, fetchSuggestions]);

  // Fetch analytics on mount
  useEffect(() => {
    if (isOpen && !analytics) {
      fetchAnalytics();
    }
  }, [isOpen, analytics, fetchAnalytics]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => Math.max(prev - 1, -1));
          break;
        case 'Enter':
          e.preventDefault();
          if (selectedIndex >= 0 && results[selectedIndex]) {
            onResultClick(results[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, onResultClick, onClose]);

  const highlightText = (text: string, searchTerm: string) => {
    if (!searchTerm) return text;
    
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 px-1 rounded">
          {part}
        </mark>
      ) : part
    );
  };

  const getResultIcon = (type: string) => {
    const searchType = searchTypes.find(t => t.id === type);
    if (!searchType) return <FileText className="h-4 w-4" />;
    
    const Icon = searchType.icon;
    return <Icon className={`h-4 w-4 ${searchType.color}`} />;
  };

  const getResultUrl = (result: SearchResult) => {
    switch (result.type) {
      case 'expense':
        return '/expenses';
      case 'employee':
        return '/employees';
      case 'document':
        return '/documents';
      case 'project':
        return '/projects';
      case 'invoice':
        return '/billing';
      default:
        return '/';
    }
  };

  const handleFilterToggle = (typeId: string) => {
    setFilters(prev => ({
      ...prev,
      types: prev.types.includes(typeId)
        ? prev.types.filter(t => t !== typeId)
        : [...prev.types, typeId]
    }));
  };

  const handleClearFilters = () => {
    setFilters({
      types: [],
      dateRange: null,
      amountRange: null,
      sortBy: 'relevance'
    });
  };

  const handleClearSearch = () => {
    setQuery('');
    setResults([]);
    setSelectedIndex(-1);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-3 flex-1">
            <Search className="h-5 w-5 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search expenses, employees, documents, projects..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 text-lg outline-none border-none bg-transparent"
            />
            {query && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearSearch}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={filters.types.length > 0 ? 'bg-blue-100 text-blue-600' : ''}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {filters.types.length > 0 && (
                <span className="ml-2 bg-gray-100 text-gray-800 text-xs font-medium px-2 py-1 rounded-full">
                  {filters.types.length}
                </span>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAnalytics(!showAnalytics)}
              className={showAnalytics ? 'bg-green-100 text-green-600' : ''}
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Analytics
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="p-4 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Search Types</h3>
                <div className="flex flex-wrap gap-2">
                  {searchTypes.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => handleFilterToggle(type.id)}
                      className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm border transition-colors ${
                        filters.types.includes(type.id)
                          ? 'bg-blue-100 border-blue-300 text-blue-700'
                          : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <type.icon className="h-3 w-3" />
                      <span>{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort Options */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Sort By</h3>
                <div className="flex space-x-2">
                  {[
                    { value: 'relevance', label: 'Relevance', icon: TrendingUp },
                    { value: 'date', label: 'Date', icon: Calendar },
                    { value: 'amount', label: 'Amount', icon: DollarSign },
                  ].map((sort) => (
                    <button
                      key={sort.value}
                      onClick={() => setFilters(prev => ({ ...prev, sortBy: sort.value as any }))}
                      className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm border transition-colors ${
                        filters.sortBy === sort.value
                          ? 'bg-blue-100 border-blue-300 text-blue-700'
                          : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <sort.icon className="h-3 w-3" />
                      <span>{sort.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {filters.types.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                >
                  Clear All Filters
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="border-b border-gray-200 bg-white">
            <div className="p-2">
              <div className="text-xs text-gray-500 mb-2 px-2">Suggestions</div>
              <div className="space-y-1">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setQuery(suggestion.text);
                      setShowSuggestions(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-md flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-3">
                      <Search className="h-4 w-4 text-gray-400" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {highlightText(suggestion.text, query)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {suggestion.category}
                        </div>
                      </div>
                    </div>
                    {suggestion.count > 1 && (
                      <Badge variant="secondary" >
                        {suggestion.count}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Analytics Panel */}
        {showAnalytics && analytics && (
          <div className="border-b border-gray-200 bg-gray-50 p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {analytics.searchableItems.expenses.toLocaleString()}
                </div>
                <div className="text-xs text-gray-500">Expenses</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {analytics.searchableItems.employees.toLocaleString()}
                </div>
                <div className="text-xs text-gray-500">Employees</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {analytics.searchableItems.projects.toLocaleString()}
                </div>
                <div className="text-xs text-gray-500">Projects</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {analytics.searchableItems.invoices.toLocaleString()}
                </div>
                <div className="text-xs text-gray-500">Invoices</div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAnalytics(false)}
                className="text-gray-500"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Hide Analytics
              </Button>
            </div>
          </div>
        )}

        {/* Results */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          ) : query && results.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <Search className="h-12 w-12 text-gray-300 mb-4" />
              <p className="text-gray-500">No results found for "{query}"</p>
              <p className="text-sm text-gray-400 mt-1">Try adjusting your search terms or filters</p>
            </div>
          ) : results.length > 0 ? (
            <div className="p-4 space-y-2">
              {results.map((result, index) => (
                <div
                  key={`${result.type}-${result.id}`}
                  className={`p-4 cursor-pointer transition-colors border border-gray-200 rounded-lg ${
                    index === selectedIndex ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => onResultClick(result)}
                >
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 mt-1">
                      {getResultIcon(result.type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {highlightText(result.title, query)}
                        </h4>
                        <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded-full">
                          {result.type}
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {highlightText(result.description, query)}
                      </p>
                      
                      {result.metadata && Object.keys(result.metadata).length > 0 && (
                        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                          {result.metadata.amount && (
                            <span>${result.metadata.amount.toLocaleString()}</span>
                          )}
                          {result.metadata.date && (
                            <span>{new Date(result.metadata.date).toLocaleDateString()}</span>
                          )}
                          {result.metadata.status && (
                            <span className="capitalize">{result.metadata.status}</span>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-shrink-0 text-xs text-gray-400">
                      {Math.round(result.score * 100)}% match
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <Search className="h-12 w-12 text-gray-300 mb-4" />
              <p className="text-gray-500">Start typing to search</p>
              <p className="text-sm text-gray-400 mt-1">Search across expenses, employees, documents, and more</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800">
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <div>
              {results.length > 0 && (
                <span>{results.length} result{results.length !== 1 ? 's' : ''} found</span>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <span>↑↓ Navigate • Enter Select • Esc Close</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
