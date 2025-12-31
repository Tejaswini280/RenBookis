import { useCallback, useEffect, useRef } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';

interface DeepLinkState {
  [key: string]: any;
}

interface DeepLinkOptions {
  serialize?: (state: DeepLinkState) => string;
  deserialize?: (value: string) => DeepLinkState;
  debounceMs?: number;
  maxHistorySize?: number;
}

export const useDeepLink = (
  key: string,
  initialState: DeepLinkState = {},
  options: DeepLinkOptions = {}
) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const {
    serialize = JSON.stringify,
    deserialize = JSON.parse,
    debounceMs = 300,
    maxHistorySize = 10
  } = options;

  const debounceRef = useRef<NodeJS.Timeout>();
  const historyRef = useRef<DeepLinkState[]>([]);
  const currentStateRef = useRef<DeepLinkState>(initialState);

  // Get current state from URL
  const getStateFromUrl = useCallback(() => {
    const paramValue = searchParams.get(key);
    if (!paramValue) return initialState;

    try {
      return deserialize(paramValue);
    } catch (error) {
      console.warn(`Failed to deserialize deep link state for key "${key}":`, error);
      return initialState;
    }
  }, [searchParams, key, deserialize, initialState]);

  // Update URL with new state
  const updateUrl = useCallback((newState: DeepLinkState) => {
    const newSearchParams = new URLSearchParams(searchParams);

    if (Object.keys(newState).length === 0) {
      newSearchParams.delete(key);
    } else {
      try {
        newSearchParams.set(key, serialize(newState));
      } catch (error) {
        console.warn(`Failed to serialize deep link state for key "${key}":`, error);
        return;
      }
    }

    setSearchParams(newSearchParams, { replace: true });
  }, [searchParams, setSearchParams, key, serialize]);

  // Debounced URL update
  const debouncedUpdateUrl = useCallback((newState: DeepLinkState) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      updateUrl(newState);
    }, debounceMs);
  }, [updateUrl, debounceMs]);

  // Set new state
  const setState = useCallback((newState: DeepLinkState | ((prev: DeepLinkState) => DeepLinkState)) => {
    const prevState = currentStateRef.current;
    const resolvedState = typeof newState === 'function' ? newState(prevState) : newState;

    // Add to history
    historyRef.current.push(prevState);
    if (historyRef.current.length > maxHistorySize) {
      historyRef.current.shift();
    }

    currentStateRef.current = resolvedState;
    debouncedUpdateUrl(resolvedState);
  }, [debouncedUpdateUrl, maxHistorySize]);

  // Get current state
  const getState = useCallback(() => currentStateRef.current, []);

  // Reset state
  const resetState = useCallback(() => {
    currentStateRef.current = initialState;
    updateUrl(initialState);
  }, [initialState, updateUrl]);

  // Go back in history
  const undo = useCallback(() => {
    if (historyRef.current.length > 0) {
      const previousState = historyRef.current.pop()!;
      currentStateRef.current = previousState;
      updateUrl(previousState);
      return previousState;
    }
    return null;
  }, [updateUrl]);

  // Check if state has changed from initial
  const hasChanges = useCallback(() => {
    return JSON.stringify(currentStateRef.current) !== JSON.stringify(initialState);
  }, [initialState]);

  // Initialize state from URL on mount
  useEffect(() => {
    const urlState = getStateFromUrl();
    currentStateRef.current = urlState;
  }, [getStateFromUrl]);

  // Listen for browser back/forward navigation
  useEffect(() => {
    const urlState = getStateFromUrl();
    if (JSON.stringify(urlState) !== JSON.stringify(currentStateRef.current)) {
      currentStateRef.current = urlState;
    }
  }, [location, getStateFromUrl]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return {
    state: currentStateRef.current,
    setState,
    getState,
    resetState,
    undo,
    hasChanges,
    history: historyRef.current
  };
};

// Specialized hook for complex component states
export const useComplexDeepLink = (
  componentId: string,
  initialState: DeepLinkState = {},
  options: DeepLinkOptions = {}
) => {
  const key = `component_${componentId}`;
  return useDeepLink(key, initialState, options);
};

// Hook for table state persistence
export const useTableDeepLink = (tableId: string) => {
  return useComplexDeepLink(`table_${tableId}`, {
    page: 1,
    pageSize: 50,
    sortBy: '',
    sortOrder: 'asc',
    filters: {},
    search: ''
  });
};

// Hook for form state persistence
export const useFormDeepLink = (formId: string, initialValues: Record<string, any> = {}) => {
  return useComplexDeepLink(`form_${formId}`, initialValues);
};

// Hook for dashboard state persistence
export const useDashboardDeepLink = (dashboardId: string) => {
  return useComplexDeepLink(`dashboard_${dashboardId}`, {
    dateRange: { start: '', end: '' },
    filters: {},
    selectedMetrics: [],
    chartType: 'line',
    refreshInterval: 300000 // 5 minutes
  });
};

// Hook for modal state persistence
export const useModalDeepLink = (modalId: string) => {
  return useComplexDeepLink(`modal_${modalId}`, {
    isOpen: false,
    step: 1,
    formData: {}
  });
};
