// Performance monitoring and optimization utilities

import { useCallback, useMemo, useRef, useEffect, useState, memo, forwardRef } from 'react';

// Performance monitoring
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Map<string, number[]> = new Map();

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  startTiming(label: string) {
    if (typeof performance !== 'undefined') {
      performance.mark(`${label}-start`);
    }
  }

  endTiming(label: string) {
    if (typeof performance !== 'undefined') {
      performance.mark(`${label}-end`);
      performance.measure(label, `${label}-start`, `${label}-end`);

      const measure = performance.getEntriesByName(label)[0];
      if (measure) {
        const duration = measure.duration;
        if (!this.metrics.has(label)) {
          this.metrics.set(label, []);
        }
        this.metrics.get(label)!.push(duration);
      }
    }
  }

  getMetrics(label: string) {
    return this.metrics.get(label) || [];
  }

  getAverage(label: string) {
    const metrics = this.getMetrics(label);
    if (metrics.length === 0) return 0;
    return metrics.reduce((sum, val) => sum + val, 0) / metrics.length;
  }

  clearMetrics(label?: string) {
    if (label) {
      this.metrics.delete(label);
    } else {
      this.metrics.clear();
    }
  }

  // Web Vitals tracking
  trackWebVitals() {
    if (typeof window !== 'undefined' && 'web-vitals' in window) {
      // This would use the web-vitals library if installed
      // For now, we'll use basic Performance API
      this.trackCoreWebVitals();
    }
  }

  private trackCoreWebVitals() {
    // LCP - Largest Contentful Paint
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      console.log('LCP:', lastEntry.startTime);
    }).observe({ entryTypes: ['largest-contentful-paint'] });

    // FID - First Input Delay
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        console.log('FID:', (entry as any).processingStart - entry.startTime);
      }
    }).observe({ entryTypes: ['first-input'] });

    // CLS - Cumulative Layout Shift
    let clsValue = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!(entry as any).hadRecentInput) {
          clsValue += (entry as any).value;
        }
      }
      console.log('CLS:', clsValue);
    }).observe({ entryTypes: ['layout-shift'] });
  }
}

// React performance hooks
export const usePerformanceMonitor = () => {
  const monitor = useMemo(() => PerformanceMonitor.getInstance(), []);

  return {
    startTiming: useCallback((label: string) => monitor.startTiming(label), [monitor]),
    endTiming: useCallback((label: string) => monitor.endTiming(label), [monitor]),
    getMetrics: useCallback((label: string) => monitor.getMetrics(label), [monitor]),
    getAverage: useCallback((label: string) => monitor.getAverage(label), [monitor]),
  };
};

// Memoization utilities
export function useMemoCompare<T>(
  next: T,
  compare: (previous: T | undefined, next: T) => boolean
): T {
  const previousRef = useRef<T>();
  const previous = previousRef.current;

  const isEqual = compare(previous, next);

  useEffect(() => {
    if (!isEqual) {
      previousRef.current = next;
    }
  });

  return isEqual ? previous! : next;
};

// Deep comparison for objects
export const deepEqual = (a: any, b: any): boolean => {
  if (a === b) return true;

  if (a == null || b == null) return false;

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }

  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);

    if (keysA.length !== keysB.length) return false;

    for (const key of keysA) {
      if (!keysB.includes(key)) return false;
      if (!deepEqual(a[key], b[key])) return false;
    }
    return true;
  }

  return false;
};

// Optimized useMemo with deep comparison
export function useDeepMemo<T>(factory: () => T, deps: React.DependencyList): T {
  const ref = useRef<{ deps: React.DependencyList; value: T }>();

  if (!ref.current || !deepEqual(ref.current.deps, deps)) {
    ref.current = { deps, value: factory() };
  }

  return ref.current.value;
};

// Intersection Observer hook for lazy loading
export const useIntersectionObserver = (
  ref: React.RefObject<Element>,
  options: IntersectionObserverInit = {}
) => {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
        if (entry.isIntersecting && !hasIntersected) {
          setHasIntersected(true);
        }
      },
      {
        threshold: 0.1,
        rootMargin: '50px',
        ...options
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [ref, options, hasIntersected]);

  return { isIntersecting, hasIntersected };
};

// Debounce hook
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Throttle hook
export const useThrottle = <T extends (...args: never[]) => unknown>(
  callback: T,
  delay: number
): T => {
  const lastRan = useRef<number>(Date.now());

  return useCallback(((...args: never[]) => {
    if (Date.now() - lastRan.current >= delay) {
      callback(...args);
      lastRan.current = Date.now();
    }
  }) as T, [callback, delay]);
};

// Resource preloading utilities
export const preloadImage = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = src;
  });
};

export const preloadScript = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.onload = () => resolve();
    script.onerror = reject;
    script.src = src;
    document.head.appendChild(script);
  });
};

export const preloadStyle = (href: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'style';
    link.onload = () => resolve();
    link.onerror = reject;
    link.href = href;
    document.head.appendChild(link);
  });
};

// Bundle size monitoring
export const logBundleSize = () => {
  if (typeof performance !== 'undefined' && performance.getEntriesByType) {
    const resources = performance.getEntriesByType('resource');
    const scripts = resources.filter(r => r.name.endsWith('.js'));
    const styles = resources.filter(r => r.name.endsWith('.css'));

    console.group('Bundle Analysis');
    console.log('JavaScript bundles:', scripts.length);
    scripts.forEach(script => {
      console.log(`  ${script.name}: ${(script as any).transferSize || 0} bytes`);
    });

    console.log('CSS bundles:', styles.length);
    styles.forEach(style => {
      console.log(`  ${style.name}: ${(style as any).transferSize || 0} bytes`);
    });
    console.groupEnd();
  }
};

// Error boundary performance tracking
export const trackError = (error: Error, errorInfo?: any) => {
  // Log to monitoring service
  console.error('Error tracked:', error, errorInfo);

  // Send to error monitoring service (e.g., Sentry, LogRocket)
  if (typeof window !== 'undefined' && (window as any).errorMonitoring) {
    (window as any).errorMonitoring.captureException(error, {
      contexts: { react: { componentStack: errorInfo?.componentStack } }
    });
  }
};

// React component optimization utilities
export const withMemo = <P extends Record<string, unknown>>(
  Component: React.ComponentType<P>,
  propsAreEqual?: (prevProps: P, nextProps: P) => boolean
) => memo(Component, propsAreEqual);

export const withForwardRef = <P extends Record<string, unknown>, T = unknown>(
  Component: React.ComponentType<P>
) => forwardRef<T, P>(Component as any);

// Performance monitoring HOC
export const withPerformanceTracking = <P extends Record<string, unknown>>(
  Component: React.ComponentType<P>,
  componentName: string
) => {
  return memo((props: P) => {
    const monitor = PerformanceMonitor.getInstance();

    useEffect(() => {
      monitor.startTiming(`render-${componentName}`);
      return () => {
        monitor.endTiming(`render-${componentName}`);
      };
    });

    return <Component {...props} />;
  });
};