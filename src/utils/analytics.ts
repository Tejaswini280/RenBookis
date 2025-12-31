// Analytics utility for RenBooks
export interface AnalyticsEvent {
  event: string;
  properties?: Record<string, any>;
  userId?: string;
  sessionId?: string;
  timestamp?: string;
}

export interface PageView {
  page: string;
  title?: string;
  url: string;
  referrer?: string;
  userId?: string;
  sessionId?: string;
}

export interface UserProperties {
  userId: string;
  email?: string;
  role?: string;
  companyId?: string;
  plan?: string;
  signupDate?: string;
}

class Analytics {
  private isEnabled: boolean;
  private isDevelopment: boolean;
  private sessionId: string;
  private userId?: string;
  private googleAnalyticsId?: string;
  private mixpanelToken?: string;

  constructor() {
    this.isDevelopment = process.env.NODE_ENV === 'development';
    this.isEnabled = process.env.ENABLE_ANALYTICS === 'true';
    this.sessionId = this.generateSessionId();
    this.googleAnalyticsId = process.env.GOOGLE_ANALYTICS_ID;
    this.mixpanelToken = process.env.MIXPANEL_TOKEN;
    
    this.initialize();
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private initialize(): void {
    if (this.isEnabled && !this.isDevelopment) {
      this.initializeGoogleAnalytics();
      this.initializeMixpanel();
    }
  }

  private initializeGoogleAnalytics(): void {
    if (!this.googleAnalyticsId) return;

    // TODO: Initialize Google Analytics when the package is available
    // Example implementation:
    // gtag('config', this.googleAnalyticsId, {
    //   page_title: document.title,
    //   page_location: window.location.href,
    // });
  }

  private initializeMixpanel(): void {
    if (!this.mixpanelToken) return;

    // TODO: Initialize Mixpanel when the package is available
    // Example implementation:
    // mixpanel.init(this.mixpanelToken);
  }

  setUserId(userId: string): void {
    this.userId = userId;
    
    if (this.isDevelopment) {
      console.log('Analytics: User ID set to', userId);
    }
  }

  trackEvent(event: string, properties: Record<string, any> = {}): void {
    if (!this.isEnabled) return;

    const analyticsEvent: AnalyticsEvent = {
      event,
      properties: {
        ...properties,
        timestamp: new Date().toISOString(),
        sessionId: this.sessionId,
      },
      userId: this.userId,
      sessionId: this.sessionId,
      timestamp: new Date().toISOString(),
    };

    if (this.isDevelopment) {
      console.log('Analytics Event:', analyticsEvent);
      return;
    }

    this.sendToAnalyticsServices(analyticsEvent);
  }

  trackPageView(page: string, title?: string, url?: string): void {
    if (!this.isEnabled) return;

    const pageView: PageView = {
      page,
      title: title || document.title,
      url: url || window.location.href,
      referrer: document.referrer,
      userId: this.userId,
      sessionId: this.sessionId,
    };

    if (this.isDevelopment) {
      console.log('Analytics Page View:', pageView);
      return;
    }

    this.sendPageViewToAnalyticsServices(pageView);
  }

  identifyUser(properties: UserProperties): void {
    if (!this.isEnabled) return;

    this.setUserId(properties.userId);

    if (this.isDevelopment) {
      console.log('Analytics: Identify User', properties);
      return;
    }

    this.sendUserIdentificationToAnalyticsServices(properties);
  }

  private sendToAnalyticsServices(event: AnalyticsEvent): void {
    // TODO: Implement actual analytics service integration
    
    // Google Analytics
    if (this.googleAnalyticsId) {
      // gtag('event', event.event, {
      //   event_category: event.properties?.category || 'general',
      //   event_label: event.properties?.label,
      //   value: event.properties?.value,
      //   user_id: event.userId,
      // });
    }

    // Mixpanel
    if (this.mixpanelToken) {
      // mixpanel.track(event.event, {
      //   ...event.properties,
      //   distinct_id: event.userId,
      //   session_id: event.sessionId,
      // });
    }
  }

  private sendPageViewToAnalyticsServices(pageView: PageView): void {
    // TODO: Implement page view tracking
    
    // Google Analytics
    if (this.googleAnalyticsId) {
      // gtag('config', this.googleAnalyticsId, {
      //   page_title: pageView.title,
      //   page_location: pageView.url,
      //   user_id: pageView.userId,
      // });
    }

    // Mixpanel
    if (this.mixpanelToken) {
      // mixpanel.track('Page View', {
      //   page: pageView.page,
      //   title: pageView.title,
      //   url: pageView.url,
      //   referrer: pageView.referrer,
      //   distinct_id: pageView.userId,
      //   session_id: pageView.sessionId,
      // });
    }
  }

  private sendUserIdentificationToAnalyticsServices(properties: UserProperties): void {
    // TODO: Implement user identification
    
    // Mixpanel
    if (this.mixpanelToken) {
      // mixpanel.identify(properties.userId);
      // mixpanel.people.set({
      //   $email: properties.email,
      //   $role: properties.role,
      //   $company_id: properties.companyId,
      //   $plan: properties.plan,
      //   $signup_date: properties.signupDate,
      // });
    }
  }

  // Convenience methods for common tracking patterns
  trackLogin(method: string, success: boolean): void {
    this.trackEvent('User Login', {
      method,
      success,
      category: 'authentication',
    });
  }

  trackLogout(): void {
    this.trackEvent('User Logout', {
      category: 'authentication',
    });
  }

  trackExpenseCreated(amount: number, category: string): void {
    this.trackEvent('Expense Created', {
      amount,
      category,
    });
  }

  trackExpenseUpdated(amount: number, category: string): void {
    this.trackEvent('Expense Updated', {
      amount,
      category,
    });
  }

  trackEmployeeCreated(role: string, department: string): void {
    this.trackEvent('Employee Created', {
      role,
      department,
      category: 'employees',
    });
  }

  trackProjectCreated(name: string, budget?: number): void {
    this.trackEvent('Project Created', {
      name,
      budget,
      category: 'projects',
    });
  }

  trackFeatureUsage(feature: string, action: string): void {
    this.trackEvent('Feature Used', {
      feature,
      action,
      category: 'features',
    });
  }

  trackError(error: string, context: string): void {
    this.trackEvent('Error Occurred', {
      error,
      context,
      category: 'errors',
    });
  }

  trackPerformance(operation: string, duration: number): void {
    this.trackEvent('Performance Metric', {
      operation,
      duration,
      category: 'performance',
    });
  }
}

// Create and export a singleton instance
export const analytics = new Analytics();

// Export convenience functions
export const track = {
  event: (event: string, properties?: Record<string, any>) => analytics.trackEvent(event, properties),
  pageView: (page: string, title?: string, url?: string) => analytics.trackPageView(page, title, url),
  login: (method: string, success: boolean) => analytics.trackLogin(method, success),
  logout: () => analytics.trackLogout(),
  expenseCreated: (amount: number, category: string) => analytics.trackExpenseCreated(amount, category),
  expenseUpdated: (amount: number, category: string) => analytics.trackExpenseUpdated(amount, category),
  employeeCreated: (role: string, department: string) => analytics.trackEmployeeCreated(role, department),
  projectCreated: (name: string, budget?: number) => analytics.trackProjectCreated(name, budget),
  featureUsage: (feature: string, action: string) => analytics.trackFeatureUsage(feature, action),
  error: (error: string, context: string) => analytics.trackError(error, context),
  performance: (operation: string, duration: number) => analytics.trackPerformance(operation, duration),
  identify: (properties: UserProperties) => analytics.identifyUser(properties),
  setUserId: (userId: string) => analytics.setUserId(userId),
};
