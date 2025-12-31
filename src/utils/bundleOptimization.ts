import { ComponentType, lazy } from 'react';

// Bundle optimization utilities
export class BundleOptimizer {
  private static instance: BundleOptimizer;
  private loadedChunks = new Set<string>();
  private chunkLoadTimes = new Map<string, number>();
  private performanceObserver: PerformanceObserver | null = null;

  static getInstance(): BundleOptimizer {
    if (!BundleOptimizer.instance) {
      BundleOptimizer.instance = new BundleOptimizer();
    }
    return BundleOptimizer.instance;
  }

  // Initialize performance monitoring
  init() {
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      this.performanceObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'measure' && entry.name.startsWith('bundle-load-')) {
            const chunkName = entry.name.replace('bundle-load-', '');
            this.chunkLoadTimes.set(chunkName, entry.duration);
          }
        }
      });

      this.performanceObserver.observe({ entryTypes: ['measure'] });
    }
  }

  // Track chunk loading
  trackChunkLoad(chunkName: string, startTime: number) {
    const loadTime = performance.now() - startTime;
    this.loadedChunks.add(chunkName);
    this.chunkLoadTimes.set(chunkName, loadTime);

    // Mark performance
    if (typeof performance !== 'undefined' && performance.mark) {
      performance.mark(`bundle-load-${chunkName}`);
      performance.measure(`bundle-load-${chunkName}`, `bundle-start-${chunkName}`);
    }

    console.log(`📦 Bundle "${chunkName}" loaded in ${loadTime.toFixed(2)}ms`);
  }

  // Get bundle statistics
  getBundleStats() {
    return {
      loadedChunks: Array.from(this.loadedChunks),
      totalLoadedChunks: this.loadedChunks.size,
      averageLoadTime: Array.from(this.chunkLoadTimes.values()).reduce((a, b) => a + b, 0) / this.chunkLoadTimes.size,
      slowestChunk: Array.from(this.chunkLoadTimes.entries()).reduce((max, [name, time]) =>
        time > max.time ? { name, time } : max, { name: '', time: 0 }
      ),
      chunkLoadTimes: Object.fromEntries(this.chunkLoadTimes)
    };
  }

  // Preload critical chunks
  async preloadCriticalChunks() {
    const criticalChunks = [
      'dashboard',
      'expenses',
      'reports',
      'integrations'
    ];

    const preloadPromises = criticalChunks.map(async (chunk) => {
      try {
        const startTime = performance.now();
        // Use dynamic import to preload
        await import(`../pages/${chunk.charAt(0).toUpperCase() + chunk.slice(1)}.tsx`);
        this.trackChunkLoad(`critical-${chunk}`, startTime);
      } catch (error) {
        console.warn(`Failed to preload critical chunk: ${chunk}`, error);
      }
    });

    await Promise.allSettled(preloadPromises);
  }

  // Cleanup
  destroy() {
    if (this.performanceObserver) {
      this.performanceObserver.disconnect();
      this.performanceObserver = null;
    }
  }
}

// Lazy loading wrapper with performance tracking
export function lazyLoad<T extends ComponentType<any>>(
  importFunc: () => Promise<{ default: T }>,
  chunkName: string
) {
  return lazy(() => {
    const startTime = performance.now();
    return importFunc().then((module) => {
      BundleOptimizer.getInstance().trackChunkLoad(chunkName, startTime);
      return module;
    });
  });
}

// Route-based code splitting
export const routeChunks = {
  // Dashboard routes
  dashboard: () => import('../pages/Dashboard'),
  analytics: () => import('../pages/Analytics'),
  reports: () => import('../pages/Reports'),

  // Finance routes
  expenses: () => import('../pages/Expenses'),
  billing: () => import('../pages/Billing'),
  vendors: () => import('../pages/Vendors'),
  bank: () => import('../pages/Bank'),
  'accounting-sync': () => import('../pages/AccountingSync'),

  // People routes
  employees: () => import('../pages/Employees'),
  payroll: () => import('../pages/Payroll'),
  people: () => import('../pages/People'),
  benefits: () => import('../pages/Benefits'),

  // Projects routes
  projects: () => import('../pages/Projects'),
  'time-tracking': () => import('../pages/TimeTracking'),

  // Admin routes
  settings: () => import('../pages/Settings'),
  integrations: () => import('../pages/Integrations'),
  companies: () => import('../pages/Companies'),
  rbac: () => import('../pages/RBACManagement'),
  security: () => import('../pages/Security'),

  // Specialized routes
  notifications: () => import('../pages/Notifications'),
  documents: () => import('../pages/Documents'),
  recurring: () => import('../pages/RecurringExpenses')
} as const;

// Component-based code splitting
export const componentChunks = {
  // Analytics components
  'analytics-dashboard': () => import('../components/AnalyticsDashboard'),
  'predictive-analytics': () => import('../components/analytics/PredictiveAnalytics'),
  'expense-analytics': () => import('../components/analytics/ExpenseAnalytics'),
  'anomaly-detection': () => import('../components/analytics/AnomalyDetection'),

  // Business components
  'unified-business-platform': () => import('../components/business/UnifiedBusinessPlatform'),

  // Compliance components
  'enterprise-compliance': () => import('../components/compliance/EnterpriseCompliance'),

  // Feedback components
  'user-feedback-system': () => import('../components/feedback/UserFeedbackSystem'),

  // People components
  'people-analytics': () => import('../components/people/PeopleAnalytics'),
  'people-reports': () => import('../components/people/PeopleReports'),

  // Integration components
  'integration-manager': () => import('../components/integrations/IntegrationManager'),

  // Layout components
  'user-profile-modal': () => import('../components/layout/UserProfileModal'),

  // Report components
  'custom-dashboard': () => import('../components/reports/CustomDashboard'),

  // UI components (larger ones)
  'data-visualization': () => import('../components/ui/DataVisualization'),
  'advanced-filters': () => import('../components/ui/AdvancedFilters'),
  'bulk-actions': () => import('../components/ui/BulkActions')
} as const;

// Utility for creating optimized lazy components
export function createOptimizedLazyComponent<T extends ComponentType<any>>(
  chunkName: string,
  importPath: keyof typeof routeChunks | keyof typeof componentChunks
) {
  const chunks = { ...routeChunks, ...componentChunks };
  const importFunc = chunks[importPath];

  if (!importFunc) {
    throw new Error(`Unknown chunk: ${importPath}`);
  }

  return lazyLoad(importFunc as () => Promise<{ default: T }>, chunkName);
}

// Bundle size monitoring
export class BundleSizeMonitor {
  private static instance: BundleSizeMonitor;
  private sizeThresholds = {
    warning: 500 * 1024, // 500KB
    critical: 1024 * 1024 // 1MB
  };

  static getInstance(): BundleSizeMonitor {
    if (!BundleSizeMonitor.instance) {
      BundleSizeMonitor.instance = new BundleSizeMonitor();
    }
    return BundleSizeMonitor.instance;
  }

  monitorBundleSize() {
    if (typeof performance !== 'undefined' && 'getEntriesByType' in performance) {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];

      resources.forEach((resource) => {
        if (resource.name.includes('.js') && resource.transferSize > 0) {
          const sizeKB = resource.transferSize / 1024;

          if (resource.transferSize > this.sizeThresholds.critical) {
            console.warn(`🚨 Large bundle detected: ${resource.name} (${sizeKB.toFixed(1)}KB)`);
          } else if (resource.transferSize > this.sizeThresholds.warning) {
            console.warn(`⚠️ Bundle size warning: ${resource.name} (${sizeKB.toFixed(1)}KB)`);
          }
        }
      });
    }
  }

  setSizeThresholds(warning: number, critical: number) {
    this.sizeThresholds = { warning, critical };
  }
}

// Compression and caching utilities
export class AssetOptimizer {
  private static instance: AssetOptimizer;
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

  static getInstance(): AssetOptimizer {
    if (!AssetOptimizer.instance) {
      AssetOptimizer.instance = new AssetOptimizer();
    }
    return AssetOptimizer.instance;
  }

  // Cache API responses
  cacheResponse(key: string, data: any, ttl = 300000) { // 5 minutes default
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  // Get cached response
  getCachedResponse(key: string) {
    const cached = this.cache.get(key);
    if (!cached) return null;

    if (Date.now() - cached.timestamp > cached.ttl) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  // Clear expired cache entries
  clearExpiredCache() {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > value.ttl) {
        this.cache.delete(key);
      }
    }
  }

  // Preload critical assets
  async preloadCriticalAssets() {
    const criticalAssets = [
      '/favicon.ico',
      '/manifest.json'
    ];

    const preloadPromises = criticalAssets.map(async (asset) => {
      try {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.href = asset;
        link.as = asset.endsWith('.js') ? 'script' : 'image';
        document.head.appendChild(link);
      } catch (error) {
        console.warn(`Failed to preload asset: ${asset}`, error);
      }
    });

    await Promise.allSettled(preloadPromises);
  }
}

// Performance monitoring hook
export const useBundlePerformance = () => {
  const optimizer = BundleOptimizer.getInstance();
  const sizeMonitor = BundleSizeMonitor.getInstance();
  const assetOptimizer = AssetOptimizer.getInstance();

  const getPerformanceMetrics = () => ({
    bundleStats: optimizer.getBundleStats(),
    cacheStats: {
      size: assetOptimizer['cache'].size,
      hitRate: 0 // Would need to implement hit/miss tracking
    }
  });

  const optimizeBundle = async () => {
    await optimizer.preloadCriticalChunks();
    await assetOptimizer.preloadCriticalAssets();
    sizeMonitor.monitorBundleSize();
  };

  return {
    getPerformanceMetrics,
    optimizeBundle,
    trackChunkLoad: optimizer.trackChunkLoad.bind(optimizer)
  };
};
