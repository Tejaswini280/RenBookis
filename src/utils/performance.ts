import { ComponentType } from 'react';

export interface PerformanceMetrics {
  // Core Web Vitals
  FCP: number; // First Contentful Paint
  LCP: number; // Largest Contentful Paint
  CLS: number; // Cumulative Layout Shift
  FID: number; // First Input Delay
  TTFB: number; // Time to First Byte

  // Additional metrics
  domContentLoaded: number;
  loadComplete: number;
  firstByte: number;
  domInteractive: number;

  // Custom metrics
  bundleLoadTime: number;
  apiResponseTime: number;
  componentRenderTime: number;
}

export interface PerformanceThresholds {
  FCP: { good: number; poor: number };
  LCP: { good: number; poor: number };
  CLS: { good: number; poor: number };
  FID: { good: number; poor: number };
  TTFB: { good: number; poor: number };
  domContentLoaded: { good: number; poor: number };
  loadComplete: { good: number; poor: number };
}

export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: PerformanceMetrics[] = [];
  private thresholds: PerformanceThresholds;
  private observers: PerformanceObserver[] = [];
  private alerts: PerformanceAlert[] = [];

  private constructor() {
    this.thresholds = {
      FCP: { good: 1800, poor: 3000 },
      LCP: { good: 2500, poor: 4000 },
      CLS: { good: 0.1, poor: 0.25 },
      FID: { good: 100, poor: 300 },
      TTFB: { good: 800, poor: 1800 },
      domContentLoaded: { good: 1500, poor: 3000 },
      loadComplete: { good: 2500, poor: 5000 }
    };

    this.initObservers();
  }

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  private initObservers() {
    if (typeof window === 'undefined' || !window.PerformanceObserver) return;

    // Core Web Vitals observer
    const webVitalsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        this.recordWebVital(entry);
      }
    });

    try {
      webVitalsObserver.observe({ entryTypes: ['measure'] });
      this.observers.push(webVitalsObserver);
    } catch (e) {
      console.warn('Web Vitals observer not supported');
    }

    // Navigation timing observer
    const navigationObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.entryType === 'navigation') {
          this.recordNavigationTiming(entry as PerformanceNavigationTiming);
        }
      }
    });

    try {
      navigationObserver.observe({ entryTypes: ['navigation'] });
      this.observers.push(navigationObserver);
    } catch (e) {
      console.warn('Navigation observer not supported');
    }

    // Resource timing observer
    const resourceObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.entryType === 'resource') {
          this.recordResourceTiming(entry as PerformanceResourceTiming);
        }
      }
    });

    try {
      resourceObserver.observe({ entryTypes: ['resource'] });
      this.observers.push(resourceObserver);
    } catch (e) {
      console.warn('Resource observer not supported');
    }
  }

  private recordWebVital(entry: PerformanceEntry) {
    const metric = entry.name;
    const value = entry.startTime;

    switch (metric) {
      case 'FCP':
        this.updateMetric('FCP', value);
        break;
      case 'LCP':
        this.updateMetric('LCP', value);
        break;
      case 'CLS':
        this.updateMetric('CLS', value);
        break;
      case 'FID':
        this.updateMetric('FID', value);
        break;
    }

    this.checkThresholds(metric, value);
  }

  private recordNavigationTiming(entry: PerformanceNavigationTiming) {
    this.updateMetric('TTFB', entry.responseStart - entry.requestStart);
    this.updateMetric('domContentLoaded', entry.domContentLoadedEventEnd - entry.domContentLoadedEventStart);
    this.updateMetric('loadComplete', entry.loadEventEnd - entry.loadEventStart);
    this.updateMetric('domInteractive', entry.domInteractive - entry.domContentLoadedEventStart);
    this.updateMetric('firstByte', entry.responseStart - entry.fetchStart);
  }

  private recordResourceTiming(entry: PerformanceResourceTiming) {
    // Track API calls
    if (entry.name.includes('/api/')) {
      const responseTime = entry.responseEnd - entry.requestStart;
      this.updateMetric('apiResponseTime', responseTime);
    }

    // Track bundle loading
    if (entry.name.includes('.js') && entry.transferSize > 0) {
      const loadTime = entry.responseEnd - entry.requestStart;
      this.updateMetric('bundleLoadTime', loadTime);
    }
  }

  private updateMetric(metric: keyof PerformanceMetrics, value: number) {
    // Update current metrics (keep last 100 measurements)
    if (this.metrics.length >= 100) {
      this.metrics.shift();
    }

    const current = this.metrics[this.metrics.length - 1] || {} as PerformanceMetrics;
    current[metric] = value;

    if (this.metrics.length === 0 || Object.keys(current).length > 1) {
      this.metrics.push({ ...current });
    } else {
      this.metrics[this.metrics.length - 1] = current;
    }
  }

  private checkThresholds(metric: string, value: number) {
    const threshold = this.thresholds[metric as keyof PerformanceThresholds];
    if (!threshold) return;

    const status = value <= threshold.good ? 'good' :
                  value <= threshold.poor ? 'needs-improvement' : 'poor';

    if (status === 'poor') {
      this.createAlert({
        type: 'performance',
        severity: 'high',
        metric,
        value,
        threshold: threshold.poor,
        message: `${metric} is above acceptable threshold: ${value}ms`
      });
    } else if (status === 'needs-improvement') {
      this.createAlert({
        type: 'performance',
        severity: 'medium',
        metric,
        value,
        threshold: threshold.good,
        message: `${metric} needs improvement: ${value}ms`
      });
    }
  }

  private createAlert(alert: PerformanceAlert) {
    this.alerts.push({
      ...alert,
      id: `alert_${Date.now()}`,
      timestamp: Date.now()
    });

    // Keep only last 50 alerts
    if (this.alerts.length > 50) {
      this.alerts.shift();
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.warn(`🚨 Performance Alert: ${alert.message}`);
    }

    // Send to monitoring service (would integrate with actual monitoring)
    this.reportAlert(alert);
  }

  private reportAlert(alert: PerformanceAlert) {
    // In a real application, this would send to monitoring service
    if (typeof window !== 'undefined' && window.navigator.sendBeacon) {
      try {
        window.navigator.sendBeacon('/api/monitoring/alerts', JSON.stringify(alert));
      } catch (e) {
        console.warn('Failed to report performance alert');
      }
    }
  }

  // Public API
  trackWebVitals() {
    // Initialize Core Web Vitals tracking
    if (typeof window !== 'undefined') {
      // FCP (First Contentful Paint)
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            this.updateMetric('FCP', entry.startTime);
          }
        }
      }).observe({ entryTypes: ['paint'] });

      // LCP (Largest Contentful Paint)
      new PerformanceObserver((list) => {
        let maxSize = 0;
        for (const entry of list.getEntries()) {
          const size = (entry as any).size;
          if (size > maxSize) {
            maxSize = size;
            this.updateMetric('LCP', entry.startTime);
          }
        }
      }).observe({ entryTypes: ['largest-contentful-paint'] });

      // CLS (Cumulative Layout Shift)
      let clsValue = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
          }
        }
        this.updateMetric('CLS', clsValue);
      }).observe({ entryTypes: ['layout-shift'] });

      // FID (First Input Delay)
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          this.updateMetric('FID', (entry as any).processingStart - entry.startTime);
        }
      }).observe({ entryTypes: ['first-input'] });
    }
  }

  measureComponentRender<T extends ComponentType<any>>(
    componentName: string,
    component: T
  ): T {
    if (process.env.NODE_ENV === 'development') {
      return component; // Skip in development for performance
    }

    return ((props: any) => {
      const startTime = performance.now();
      const element = component(props);
      const renderTime = performance.now() - startTime;

      this.updateMetric('componentRenderTime', renderTime);

      return element;
    }) as T;
  }

  measureAPIResponse(url: string, startTime: number) {
    const responseTime = performance.now() - startTime;
    this.updateMetric('apiResponseTime', responseTime);

    if (responseTime > 3000) { // Alert on slow API calls
      this.createAlert({
        type: 'api',
        severity: 'medium',
        metric: 'apiResponseTime',
        value: responseTime,
        threshold: 3000,
        message: `Slow API response for ${url}: ${responseTime}ms`
      });
    }
  }

  getMetrics(): PerformanceMetrics[] {
    return [...this.metrics];
  }

  getCurrentMetrics(): PerformanceMetrics | null {
    return this.metrics[this.metrics.length - 1] || null;
  }

  getAlerts(): PerformanceAlert[] {
    return [...this.alerts];
  }

  getAverageMetrics(samples = 10): Partial<PerformanceMetrics> {
    const recent = this.metrics.slice(-samples);
    const averages: Partial<PerformanceMetrics> = {};

    if (recent.length === 0) return averages;

    const metrics = Object.keys(recent[0]) as (keyof PerformanceMetrics)[];
    metrics.forEach(metric => {
      const values = recent.map(m => m[metric]).filter(v => v !== undefined);
      if (values.length > 0) {
        averages[metric] = values.reduce((a, b) => a + b, 0) / values.length;
      }
    });

    return averages;
  }

  setThresholds(newThresholds: Partial<PerformanceThresholds>) {
    this.thresholds = { ...this.thresholds, ...newThresholds };
  }

  exportMetrics() {
    return {
      metrics: this.metrics,
      alerts: this.alerts,
      averages: this.getAverageMetrics(),
      thresholds: this.thresholds,
      timestamp: Date.now()
    };
  }

  clearMetrics() {
    this.metrics = [];
    this.alerts = [];
  }

  destroy() {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
    this.metrics = [];
    this.alerts = [];
  }
}

interface PerformanceAlert {
  id: string;
  type: 'performance' | 'api' | 'resource';
  severity: 'low' | 'medium' | 'high' | 'critical';
  metric: string;
  value: number;
  threshold: number;
  message: string;
  timestamp: number;
}

// React hooks for performance monitoring
export const usePerformanceMonitor = () => {
  const monitor = PerformanceMonitor.getInstance();

  return {
    trackWebVitals: () => monitor.trackWebVitals(),
    getMetrics: () => monitor.getMetrics(),
    getCurrentMetrics: () => monitor.getCurrentMetrics(),
    getAlerts: () => monitor.getAlerts(),
    getAverageMetrics: (samples?: number) => monitor.getAverageMetrics(samples),
    exportMetrics: () => monitor.exportMetrics(),
    clearMetrics: () => monitor.clearMetrics()
  };
};

// HOC for component performance monitoring
export const withPerformanceMonitoring = <P extends object>(
  Component: ComponentType<P>,
  componentName: string
) => {
  const monitor = PerformanceMonitor.getInstance();

  return monitor.measureComponentRender(componentName, Component);
};

// Custom hook for API call monitoring
export const useMonitoredAPI = () => {
  const monitor = PerformanceMonitor.getInstance();

  const monitoredFetch = async (url: string, options?: RequestInit) => {
    const startTime = performance.now();

    try {
      const response = await fetch(url, options);
      monitor.measureAPIResponse(url, startTime);
      return response;
    } catch (error) {
      monitor.measureAPIResponse(url, startTime);
      throw error;
    }
  };

  return { monitoredFetch };
};
