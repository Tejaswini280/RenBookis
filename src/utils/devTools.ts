import { ComponentType } from 'react';

export interface DebugInfo {
  componentName: string;
  props: Record<string, any>;
  state: Record<string, any>;
  renderTime: number;
  renderCount: number;
  lastRender: Date;
  dependencies: string[];
}

export interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: Date;
  component?: string;
}

export interface NetworkRequest {
  id: string;
  url: string;
  method: string;
  status?: number;
  duration?: number;
  requestHeaders: Record<string, string>;
  responseHeaders?: Record<string, string>;
  requestBody?: any;
  responseBody?: any;
  timestamp: Date;
}

export class DevelopmentTools {
  private static instance: DevelopmentTools;
  private debugMode = process.env.NODE_ENV === 'development';
  private componentDebugInfo = new Map<string, DebugInfo>();
  private performanceMetrics: PerformanceMetric[] = [];
  private networkRequests: NetworkRequest[] = [];
  private maxStoredItems = 1000;
  private consoleOverrides: Record<string, any> = {};

  private constructor() {
    if (this.debugMode) {
      this.initializeDevTools();
    }
  }

  static getInstance(): DevelopmentTools {
    if (!DevelopmentTools.instance) {
      DevelopmentTools.instance = new DevelopmentTools();
    }
    return DevelopmentTools.instance;
  }

  private initializeDevTools() {
    // Override console methods to capture logs
    this.overrideConsoleMethods();

    // Add global debugging helpers
    this.addGlobalHelpers();

    // Monitor performance
    this.startPerformanceMonitoring();

    // Monitor network requests
    this.startNetworkMonitoring();

    console.log('🚀 RenBooks DevTools initialized');
  }

  private overrideConsoleMethods() {
    const originalConsole = { ...console };

    ['log', 'warn', 'error', 'info', 'debug'].forEach(method => {
      this.consoleOverrides[method] = originalConsole[method as keyof typeof originalConsole];
      (console as any)[method] = (...args: any[]) => {
        // Call original method
        this.consoleOverrides[method](...args);

        // Store log entry
        this.storeLogEntry(method, args);
      };
    });
  }

  private storeLogEntry(level: string, args: any[]) {
    // In a real implementation, this would store logs for the dev tools UI
    if (this.debugMode) {
      // Store in memory for dev tools access
      const logs = JSON.parse(localStorage.getItem('devtools_logs') || '[]');
      logs.push({
        level,
        message: args.map(arg =>
          typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
        ).join(' '),
        timestamp: new Date().toISOString(),
        stack: new Error().stack
      });

      // Keep only last 1000 entries
      if (logs.length > 1000) {
        logs.shift();
      }

      localStorage.setItem('devtools_logs', JSON.stringify(logs));
    }
  }

  private addGlobalHelpers() {
    if (typeof window === 'undefined') return;

    // Add global debugging helpers
    (window as any).RenBooksDevTools = {
      // Component debugging
      inspectComponent: (componentName: string) => this.getComponentDebugInfo(componentName),
      listComponents: () => Array.from(this.componentDebugInfo.keys()),

      // Performance monitoring
      getPerformanceMetrics: () => this.performanceMetrics,
      clearPerformanceMetrics: () => { this.performanceMetrics = []; },

      // Network monitoring
      getNetworkRequests: () => this.networkRequests,
      clearNetworkRequests: () => { this.networkRequests = []; },

      // Utilities
      triggerError: () => { throw new Error('Manually triggered error for testing'); },
      simulateSlowNetwork: () => this.simulateNetworkDelay(2000),
      exportDebugData: () => this.exportDebugData(),

      // Console logs
      getLogs: () => JSON.parse(localStorage.getItem('devtools_logs') || '[]'),
      clearLogs: () => localStorage.removeItem('devtools_logs')
    };

    console.log('💡 Global helpers available at window.RenBooksDevTools');
  }

  private startPerformanceMonitoring() {
    if (typeof window === 'undefined' || !window.PerformanceObserver) return;

    // Monitor long tasks
    const longTaskObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration > 50) { // Tasks longer than 50ms
          this.recordPerformanceMetric({
            name: 'long_task',
            value: entry.duration,
            timestamp: new Date(entry.startTime),
            component: 'main_thread'
          });
        }
      }
    });

    try {
      longTaskObserver.observe({ entryTypes: ['longtask'] });
    } catch (e) {
      console.warn('Long task monitoring not supported');
    }

    // Monitor layout shifts (CLS)
    const layoutShiftObserver = new PerformanceObserver((list) => {
      let clsValue = 0;
      for (const entry of list.getEntries()) {
        if (!(entry as any).hadRecentInput) {
          clsValue += (entry as any).value;
        }
      }

      if (clsValue > 0) {
        this.recordPerformanceMetric({
          name: 'layout_shift',
          value: clsValue,
          timestamp: new Date()
        });
      }
    });

    try {
      layoutShiftObserver.observe({ entryTypes: ['layout-shift'] });
    } catch (e) {
      console.warn('Layout shift monitoring not supported');
    }
  }

  private startNetworkMonitoring() {
    if (typeof window === 'undefined') return;

    // Override fetch to monitor requests
    const originalFetch = window.fetch;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const startTime = Date.now();
      const requestId = Math.random().toString(36).substr(2, 9);

      const request: NetworkRequest = {
        id: requestId,
        url: typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
        method: init?.method || 'GET',
        requestHeaders: init?.headers as Record<string, string> || {},
        requestBody: init?.body,
        timestamp: new Date()
      };

      this.networkRequests.push(request);

      try {
        const response = await originalFetch(input, init);

        // Clone response to read body
        const responseClone = response.clone();
        const responseBody = await responseClone.text();

        request.status = response.status;
        request.duration = Date.now() - startTime;
        request.responseHeaders = Object.fromEntries(response.headers.entries());
        request.responseBody = this.tryParseJSON(responseBody);

        return response;
      } catch (error) {
        request.duration = Date.now() - startTime;
        throw error;
      } finally {
        // Keep only last 1000 requests
        if (this.networkRequests.length > this.maxStoredItems) {
          this.networkRequests = this.networkRequests.slice(-this.maxStoredItems);
        }
      }
    };

    // Override XMLHttpRequest
    const originalXHR = window.XMLHttpRequest;
    window.XMLHttpRequest = class extends originalXHR {
      private requestId = Math.random().toString(36).substr(2, 9);
      private startTime = Date.now();

      constructor() {
        super();

        this.addEventListener('loadend', () => {
          const devTools = DevelopmentTools.getInstance();
          const request: NetworkRequest = {
            id: this.requestId,
            url: this.responseURL || '',
            method: 'XHR',
            status: this.status,
            duration: Date.now() - this.startTime,
            requestHeaders: {},
            timestamp: new Date()
          };

          devTools['networkRequests'].push(request);
        });
      }
    };
  }

  private recordPerformanceMetric(metric: PerformanceMetric) {
    this.performanceMetrics.push(metric);

    // Keep only last 1000 metrics
    if (this.performanceMetrics.length > this.maxStoredItems) {
      this.performanceMetrics = this.performanceMetrics.slice(-this.maxStoredItems);
    }
  }

  private tryParseJSON(text: string): any {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  private simulateNetworkDelay(delay: number) {
    const originalFetch = window.fetch;
    window.fetch = async (input, init) => {
      await new Promise(resolve => setTimeout(resolve, delay));
      return originalFetch(input, init);
    };

    console.log(`🐌 Network delay of ${delay}ms simulated`);
  }

  private exportDebugData() {
    const debugData = {
      componentDebugInfo: Object.fromEntries(this.componentDebugInfo),
      performanceMetrics: this.performanceMetrics,
      networkRequests: this.networkRequests,
      logs: JSON.parse(localStorage.getItem('devtools_logs') || '[]'),
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    const blob = new Blob([JSON.stringify(debugData, null, 2)], {
      type: 'application/json'
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `renbooks-debug-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log('📄 Debug data exported');
  }

  // Public API methods
  trackComponentRender(
    componentName: string,
    props: Record<string, any>,
    state: Record<string, any>,
    renderTime: number
  ) {
    if (!this.debugMode) return;

    const existing = this.componentDebugInfo.get(componentName);
    const renderCount = (existing?.renderCount || 0) + 1;

    this.componentDebugInfo.set(componentName, {
      componentName,
      props,
      state,
      renderTime,
      renderCount,
      lastRender: new Date(),
      dependencies: this.extractDependencies(props)
    });

    // Record performance metric
    this.recordPerformanceMetric({
      name: 'component_render',
      value: renderTime,
      timestamp: new Date(),
      component: componentName
    });
  }

  getComponentDebugInfo(componentName: string): DebugInfo | undefined {
    return this.componentDebugInfo.get(componentName);
  }

  getAllComponentDebugInfo(): DebugInfo[] {
    return Array.from(this.componentDebugInfo.values());
  }

  private extractDependencies(props: Record<string, any>): string[] {
    const dependencies: string[] = [];

    Object.entries(props).forEach(([key, value]) => {
      if (typeof value === 'function') {
        dependencies.push(`${key}: function`);
      } else if (typeof value === 'object' && value !== null) {
        dependencies.push(`${key}: ${value.constructor?.name || 'object'}`);
      } else {
        dependencies.push(`${key}: ${typeof value}`);
      }
    });

    return dependencies;
  }

  // Component wrapper for debugging
  withDebugging<P extends object>(
    Component: ComponentType<P>,
    componentName: string
  ): ComponentType<P> {
    if (!this.debugMode) return Component;

    return (props: P) => {
      const startTime = performance.now();

      // Track props changes
      const prevProps = this.componentDebugInfo.get(componentName)?.props;
      if (JSON.stringify(prevProps) !== JSON.stringify(props)) {
        console.log(`🔄 ${componentName} props changed:`, props);
      }

      const element = Component(props);

      const renderTime = performance.now() - startTime;

      // Track render performance
      this.trackComponentRender(componentName, props as Record<string, any>, {}, renderTime);

      // Warn about slow renders
      if (renderTime > 16.67) { // More than one frame at 60fps
        console.warn(`🐌 Slow render detected in ${componentName}: ${renderTime.toFixed(2)}ms`);
      }

      return element;
    };
  }

  // Memory usage monitoring
  getMemoryUsage() {
    if (typeof window === 'undefined' || !performance.memory) return null;

    return {
      used: performance.memory.usedJSHeapSize,
      total: performance.memory.totalJSHeapSize,
      limit: performance.memory.jsHeapSizeLimit,
      usedMB: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
      totalMB: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
      limitMB: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024)
    };
  }

  // Error boundary helper
  createErrorBoundary() {
    return class DevToolsErrorBoundary extends Component<{
      children: React.ReactNode;
      componentName?: string;
    }> {
      state = { hasError: false, error: null, errorInfo: null };

      static getDerivedStateFromError(error: Error) {
        return { hasError: true };
      }

      componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error(`💥 Error in ${this.props.componentName || 'component'}:`, error, errorInfo);

        this.setState({
          error,
          errorInfo
        });

        // Store error for debugging
        DevelopmentTools.getInstance().storeLogEntry('error', [
          `Error in ${this.props.componentName}: ${error.message}`,
          errorInfo
        ]);
      }

      render() {
        if (this.state.hasError) {
          return (
            <div style={{
              padding: '20px',
              margin: '20px',
              border: '2px solid #dc3545',
              borderRadius: '8px',
              backgroundColor: '#f8d7da',
              color: '#721c24'
            }}>
              <h3>🚨 Development Error</h3>
              <p><strong>Component:</strong> {this.props.componentName}</p>
              <p><strong>Error:</strong> {this.state.error?.message}</p>
              <details style={{ marginTop: '10px' }}>
                <summary>Stack Trace</summary>
                <pre style={{ fontSize: '12px', marginTop: '10px' }}>
                  {this.state.error?.stack}
                </pre>
              </details>
              <button
                onClick={() => this.setState({ hasError: false, error: null, errorInfo: null })}
                style={{
                  marginTop: '10px',
                  padding: '8px 16px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
            </div>
          );
        }

        return this.props.children;
      }
    };
  }

  // Cleanup
  destroy() {
    // Restore original console methods
    Object.entries(this.consoleOverrides).forEach(([method, original]) => {
      (console as any)[method] = original;
    });

    // Clear stored data
    this.componentDebugInfo.clear();
    this.performanceMetrics = [];
    this.networkRequests = [];
  }
}

// React hooks for development tools
export const useDevTools = () => {
  const devTools = DevelopmentTools.getInstance();

  return {
    trackComponentRender: devTools.trackComponentRender.bind(devTools),
    getComponentDebugInfo: devTools.getComponentDebugInfo.bind(devTools),
    getAllComponentDebugInfo: devTools.getAllComponentDebugInfo.bind(devTools),
    getMemoryUsage: devTools.getMemoryUsage.bind(devTools),
    withDebugging: devTools.withDebugging.bind(devTools),
    createErrorBoundary: devTools.createErrorBoundary.bind(devTools)
  };
};

// Development overlay component
export const DevToolsOverlay = () => {
  const [isVisible, setIsVisible] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState('components');
  const devTools = DevelopmentTools.getInstance();

  React.useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        setIsVisible(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  if (!isVisible || process.env.NODE_ENV !== 'development') return null;

  const tabs = [
    { id: 'components', label: 'Components', icon: '🧩' },
    { id: 'performance', label: 'Performance', icon: '⚡' },
    { id: 'network', label: 'Network', icon: '🌐' },
    { id: 'console', label: 'Console', icon: '📝' }
  ];

  const renderComponentsTab = () => {
    const components = devTools.getAllComponentDebugInfo();

    return (
      <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
        <div style={{ marginBottom: '10px', fontSize: '14px', color: '#666' }}>
          {components.length} components tracked
        </div>
        {components.map(comp => (
          <div key={comp.componentName} style={{
            padding: '10px',
            margin: '5px 0',
            background: '#f8f9fa',
            borderRadius: '4px',
            border: '1px solid #dee2e6'
          }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
              {comp.componentName}
            </div>
            <div style={{ fontSize: '12px', color: '#666' }}>
              Renders: {comp.renderCount} |
              Last render: {comp.renderTime.toFixed(2)}ms |
              {comp.lastRender.toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderPerformanceTab = () => {
    const metrics = devTools.performanceMetrics.slice(-20);
    const memory = devTools.getMemoryUsage();

    return (
      <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
        {memory && (
          <div style={{ marginBottom: '15px', padding: '10px', background: '#e7f3ff', borderRadius: '4px' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Memory Usage</div>
            <div style={{ fontSize: '12px' }}>
              Used: {memory.usedMB}MB | Total: {memory.totalMB}MB | Limit: {memory.limitMB}MB
            </div>
          </div>
        )}

        <div style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
          Recent Metrics ({metrics.length})
        </div>

        {metrics.map((metric, index) => (
          <div key={index} style={{
            padding: '8px',
            margin: '2px 0',
            background: '#f8f9fa',
            borderRadius: '4px',
            fontSize: '12px'
          }}>
            <span style={{ fontWeight: 'bold' }}>{metric.name}:</span> {metric.value.toFixed(2)}
            {metric.component && <span> ({metric.component})</span>}
            <span style={{ color: '#666', marginLeft: '10px' }}>
              {metric.timestamp.toLocaleTimeString()}
            </span>
          </div>
        ))}
      </div>
    );
  };

  const renderNetworkTab = () => {
    const requests = devTools.networkRequests.slice(-20);

    return (
      <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
        <div style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
          Recent Requests ({requests.length})
        </div>

        {requests.map(req => (
          <div key={req.id} style={{
            padding: '8px',
            margin: '2px 0',
            background: '#f8f9fa',
            borderRadius: '4px',
            fontSize: '12px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontWeight: 'bold' }}>
                {req.method} {req.url.split('/').pop() || req.url}
              </span>
              <span style={{
                color: req.status && req.status >= 400 ? '#dc3545' :
                        req.status && req.status >= 300 ? '#ffc107' : '#28a745'
              }}>
                {req.status || 'pending'}
              </span>
            </div>
            {req.duration && (
              <div style={{ color: '#666' }}>
                {req.duration}ms at {req.timestamp.toLocaleTimeString()}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderConsoleTab = () => {
    const logs = JSON.parse(localStorage.getItem('devtools_logs') || '[]').slice(-20);

    return (
      <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
        <div style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
          Recent Logs ({logs.length})
        </div>

        {logs.map((log: any, index: number) => (
          <div key={index} style={{
            padding: '8px',
            margin: '2px 0',
            background: '#f8f9fa',
            borderRadius: '4px',
            fontSize: '12px',
            borderLeft: `4px solid ${
              log.level === 'error' ? '#dc3545' :
              log.level === 'warn' ? '#ffc107' :
              log.level === 'info' ? '#17a2b8' : '#6c757d'
            }`
          }}>
            <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>
              {log.level.toUpperCase()}
            </div>
            <div style={{ wordBreak: 'break-word' }}>{log.message}</div>
            <div style={{ color: '#666', fontSize: '10px', marginTop: '2px' }}>
              {new Date(log.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{
      position: 'fixed',
      top: '10px',
      right: '10px',
      width: '500px',
      height: '600px',
      background: 'white',
      border: '1px solid #ccc',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      zIndex: 9999,
      fontFamily: 'monospace',
      fontSize: '14px'
    }}>
      <div style={{
        padding: '10px',
        background: '#f8f9fa',
        borderBottom: '1px solid #dee2e6',
        borderRadius: '8px 8px 0 0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ fontWeight: 'bold' }}>🚀 RenBooks DevTools</div>
        <button
          onClick={() => setIsVisible(false)}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '18px',
            cursor: 'pointer',
            padding: '0'
          }}
        >
          ×
        </button>
      </div>

      <div style={{ display: 'flex', borderBottom: '1px solid #dee2e6' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              padding: '10px',
              background: activeTab === tab.id ? '#007bff' : 'transparent',
              color: activeTab === tab.id ? 'white' : '#666',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px'
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div style={{ padding: '15px', height: '500px', overflow: 'hidden' }}>
        {activeTab === 'components' && renderComponentsTab()}
        {activeTab === 'performance' && renderPerformanceTab()}
        {activeTab === 'network' && renderNetworkTab()}
        {activeTab === 'console' && renderConsoleTab()}
      </div>

      <div style={{
        padding: '10px',
        background: '#f8f9fa',
        borderTop: '1px solid #dee2e6',
        borderRadius: '0 0 8px 8px',
        fontSize: '12px',
        color: '#666',
        textAlign: 'center'
      }}>
        Press Ctrl+Shift+D to toggle | Memory: {devTools.getMemoryUsage()?.usedMB || 0}MB
      </div>
    </div>
  );
};

// Import React for the overlay component
import React from 'react';
