import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

// Security utilities for input sanitization, XSS prevention, and data protection

export class InputSanitizer {
  private static instance: InputSanitizer;
  private domPurify: any;

  private constructor() {
    // Initialize DOMPurify
    if (typeof window !== 'undefined') {
      this.domPurify = DOMPurify;
    } else {
      // Server-side initialization
      const window = new JSDOM('').window;
      this.domPurify = DOMPurify(window as any);
    }
  }

  static getInstance(): InputSanitizer {
    if (!InputSanitizer.instance) {
      InputSanitizer.instance = new InputSanitizer();
    }
    return InputSanitizer.instance;
  }

  // Sanitize HTML content
  sanitizeHTML(html: string, options?: any): string {
    if (!html || typeof html !== 'string') return '';

    const defaultOptions = {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'a'],
      ALLOWED_ATTR: ['href', 'target', 'rel'],
      ALLOW_DATA_ATTR: false,
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
      FORBID_ATTR: ['onload', 'onerror', 'onclick', 'onmouseover']
    };

    return this.domPurify.sanitize(html, { ...defaultOptions, ...options });
  }

  // Sanitize plain text input
  sanitizeText(text: string): string {
    if (!text || typeof text !== 'string') return '';

    // Remove null bytes and control characters
    text = text.replace(/[\x00-\x1F\x7F-\x9F]/g, '');

    // Trim whitespace
    text = text.trim();

    // Limit length (configurable)
    const maxLength = 10000;
    if (text.length > maxLength) {
      text = text.substring(0, maxLength);
    }

    return text;
  }

  // Sanitize email addresses
  sanitizeEmail(email: string): string {
    if (!email || typeof email !== 'string') return '';

    // Basic email validation and sanitization
    const sanitized = email.toLowerCase().trim();

    // Remove any HTML tags
    const withoutTags = sanitized.replace(/<[^>]*>/g, '');

    // Basic email regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(withoutTags)) {
      throw new Error('Invalid email format');
    }

    return withoutTags;
  }

  // Sanitize phone numbers
  sanitizePhone(phone: string): string {
    if (!phone || typeof phone !== 'string') return '';

    // Remove all non-digit characters except + and spaces
    const sanitized = phone.replace(/[^\d+\s-()]/g, '').trim();

    // Basic phone validation (allow international format)
    const phoneRegex = /^[\+]?[\d\s\-\(\)]{7,20}$/;
    if (!phoneRegex.test(sanitized)) {
      throw new Error('Invalid phone number format');
    }

    return sanitized;
  }

  // Sanitize SQL-like inputs (prevent SQL injection patterns)
  sanitizeSQLInput(input: string): string {
    if (!input || typeof input !== 'string') return '';

    // Remove dangerous SQL keywords and patterns
    const dangerousPatterns = [
      /(\bUNION\b|\bSELECT\b|\bINSERT\b|\bUPDATE\b|\bDELETE\b|\bDROP\b|\bCREATE\b|\bALTER\b)/gi,
      /(-{2}|\/\*|\*\/)/g, // Comments
      /('|(\\x27)|(\\x2D))/g // Quotes
    ];

    let sanitized = input;
    dangerousPatterns.forEach(pattern => {
      sanitized = sanitized.replace(pattern, '');
    });

    return this.sanitizeText(sanitized);
  }

  // Sanitize file names
  sanitizeFileName(filename: string): string {
    if (!filename || typeof filename !== 'string') return '';

    // Remove path traversal attempts
    const withoutPath = filename.replace(/(\.\.|\/|\\)/g, '');

    // Remove dangerous characters
    const safeName = withoutPath.replace(/[<>:\"|?*\x00-\x1f]/g, '');

    // Limit length
    return safeName.substring(0, 255);
  }

  // Sanitize URL parameters
  sanitizeURLParam(param: string): string {
    if (!param || typeof param !== 'string') return '';

    // Decode URI component safely
    try {
      const decoded = decodeURIComponent(param);

      // Remove dangerous characters
      const sanitized = decoded.replace(/[<>'\"\\]/g, '');

      return this.sanitizeText(sanitized);
    } catch (error) {
      return '';
    }
  }

  // Validate and sanitize JSON input
  sanitizeJSON(jsonString: string): any {
    if (!jsonString || typeof jsonString !== 'string') return null;

    try {
      const parsed = JSON.parse(jsonString);

      // Recursively sanitize string values
      const sanitizeObject = (obj: any): any => {
        if (typeof obj === 'string') {
          return this.sanitizeText(obj);
        } else if (Array.isArray(obj)) {
          return obj.map(item => sanitizeObject(item));
        } else if (obj && typeof obj === 'object') {
          const sanitized: any = {};
          for (const [key, value] of Object.entries(obj)) {
            if (typeof key === 'string') {
              sanitized[this.sanitizeText(key)] = sanitizeObject(value);
            }
          }
          return sanitized;
        }
        return obj;
      };

      return sanitizeObject(parsed);
    } catch (error) {
      throw new Error('Invalid JSON format');
    }
  }
}

// Content Security Policy utilities
export class CSPManager {
  private static instance: CSPManager;
  private policies: Map<string, string> = new Map();

  private constructor() {
    this.initializeDefaultPolicies();
  }

  static getInstance(): CSPManager {
    if (!CSPManager.instance) {
      CSPManager.instance = new CSPManager();
    }
    return CSPManager.instance;
  }

  private initializeDefaultPolicies() {
    // Default CSP for production
    const defaultPolicy = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://unpkg.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https: blob:",
      "connect-src 'self' https://api.",
      "frame-src 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "upgrade-insecure-requests"
    ].join('; ');

    this.policies.set('default', defaultPolicy);
    this.policies.set('development', defaultPolicy.replace("upgrade-insecure-requests", ""));
  }

  getCSPHeader(environment: 'development' | 'production' = 'production'): string {
    return this.policies.get(environment) || this.policies.get('default')!;
  }

  addCustomPolicy(name: string, policy: string) {
    this.policies.set(name, policy);
  }

  generateNonce(): string {
    const array = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(array);
    } else {
      // Fallback for environments without crypto
      for (let i = 0; i < array.length; i++) {
        array[i] = Math.floor(Math.random() * 256);
      }
    }

    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  injectCSPIntoHTML(html: string, nonce?: string): string {
    const csp = this.getCSPHeader();
    const nonceAttr = nonce ? ` nonce="${nonce}"` : '';

    // Add CSP meta tag to head
    const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${csp}" />`;

    // Inject into head section
    return html.replace(
      /<head[^>]*>/,
      `<head>${
        nonce ? `<meta name="csp-nonce" content="${nonce}" />` : ''
      }${cspMeta}`
    );
  }
}

// GDPR consent management
export interface ConsentSettings {
  necessary: boolean; // Always true, cannot be disabled
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
  preferences: {
    language: string;
    theme: 'light' | 'dark' | 'system';
    notifications: boolean;
    emailUpdates: boolean;
  };
}

export class GDPRManager {
  private static instance: GDPRManager;
  private consentSettings: ConsentSettings | null = null;
  private consentCallbacks: Array<(consent: ConsentSettings) => void> = [];

  private constructor() {
    this.loadConsentSettings();
  }

  static getInstance(): GDPRManager {
    if (!GDPRManager.instance) {
      GDPRManager.instance = new GDPRManager();
    }
    return GDPRManager.instance;
  }

  private loadConsentSettings() {
    if (typeof window === 'undefined') return;

    try {
      const stored = localStorage.getItem('gdpr-consent');
      if (stored) {
        this.consentSettings = JSON.parse(stored);
      }
    } catch (error) {
      console.warn('Failed to load GDPR consent settings:', error);
    }
  }

  private saveConsentSettings() {
    if (typeof window === 'undefined' || !this.consentSettings) return;

    try {
      localStorage.setItem('gdpr-consent', JSON.stringify({
        ...this.consentSettings,
        lastUpdated: new Date().toISOString()
      }));
    } catch (error) {
      console.warn('Failed to save GDPR consent settings:', error);
    }
  }

  getConsentSettings(): ConsentSettings | null {
    return this.consentSettings;
  }

  updateConsent(settings: Partial<ConsentSettings>) {
    this.consentSettings = {
      necessary: true, // Always required
      analytics: false,
      marketing: false,
      functional: false,
      preferences: {
        language: 'en',
        theme: 'system',
        notifications: true,
        emailUpdates: false,
        ...settings.preferences
      },
      ...settings
    };

    this.saveConsentSettings();
    this.notifyConsentCallbacks();
  }

  hasConsent(category: keyof ConsentSettings): boolean {
    if (!this.consentSettings) return false;
    if (category === 'necessary') return true;

    return this.consentSettings[category] as boolean;
  }

  canUseAnalytics(): boolean {
    return this.hasConsent('analytics');
  }

  canUseMarketing(): boolean {
    return this.hasConsent('marketing');
  }

  canUseFunctional(): boolean {
    return this.hasConsent('functional');
  }

  onConsentChange(callback: (consent: ConsentSettings) => void) {
    this.consentCallbacks.push(callback);
    return () => {
      const index = this.consentCallbacks.indexOf(callback);
      if (index > -1) {
        this.consentCallbacks.splice(index, 1);
      }
    };
  }

  private notifyConsentCallbacks() {
    if (!this.consentSettings) return;

    this.consentCallbacks.forEach(callback => {
      try {
        callback(this.consentSettings!);
      } catch (error) {
        console.error('Error in consent callback:', error);
      }
    });
  }

  // Data export for GDPR compliance
  async exportUserData(userId: string): Promise<any> {
    // This would integrate with your backend to export all user data
    const response = await fetch(`/api/gdpr/export/${userId}`);
    if (!response.ok) {
      throw new Error('Failed to export user data');
    }
    return response.json();
  }

  // Data deletion for GDPR compliance
  async deleteUserData(userId: string): Promise<void> {
    const response = await fetch(`/api/gdpr/delete/${userId}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error('Failed to delete user data');
    }

    // Clear local data
    if (typeof window !== 'undefined') {
      localStorage.clear();
      sessionStorage.clear();
    }
  }

  // Generate privacy policy acceptance record
  acceptPrivacyPolicy(version: string) {
    const acceptance = {
      version,
      acceptedAt: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown'
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem('privacy-policy-acceptance', JSON.stringify(acceptance));
    }

    return acceptance;
  }

  getPrivacyPolicyAcceptance() {
    if (typeof window === 'undefined') return null;

    try {
      const stored = localStorage.getItem('privacy-policy-acceptance');
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      return null;
    }
  }
}

// Data anonymization utilities
export class DataAnonymizer {
  private static instance: DataAnonymizer;
  private anonymizationRules: Map<string, (value: any) => any> = new Map();

  private constructor() {
    this.initializeDefaultRules();
  }

  static getInstance(): DataAnonymizer {
    if (!DataAnonymizer.instance) {
      DataAnonymizer.instance = new DataAnonymizer();
    }
    return DataAnonymizer.instance;
  }

  private initializeDefaultRules() {
    // Email anonymization
    this.anonymizationRules.set('email', (email: string) => {
      if (!email || typeof email !== 'string') return email;
      const [local, domain] = email.split('@');
      if (local.length <= 2) return `${local}***@${domain}`;
      return `${local.substring(0, 2)}***@${domain}`;
    });

    // Phone number anonymization
    this.anonymizationRules.set('phone', (phone: string) => {
      if (!phone || typeof phone !== 'string') return phone;
      if (phone.length <= 4) return phone;
      return phone.replace(/(\d{2})\d*(\d{2})/, '$1****$2');
    });

    // Name anonymization
    this.anonymizationRules.set('name', (name: string) => {
      if (!name || typeof name !== 'string') return name;
      const parts = name.split(' ');
      return parts.map(part => part.length > 1 ? part[0] + '*'.repeat(part.length - 1) : part).join(' ');
    });

    // Address anonymization
    this.anonymizationRules.set('address', (address: string) => {
      if (!address || typeof address !== 'string') return address;
      // Keep city/state, anonymize street
      const parts = address.split(',');
      if (parts.length >= 2) {
        return `***${parts[parts.length - 2]}, ${parts[parts.length - 1]}`;
      }
      return '***';
    });

    // IP address anonymization
    this.anonymizationRules.set('ip', (ip: string) => {
      if (!ip || typeof ip !== 'string') return ip;
      const parts = ip.split('.');
      if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.***.***`;
      }
      return ip;
    });

    // Credit card number anonymization
    this.anonymizationRules.set('creditCard', (card: string) => {
      if (!card || typeof card !== 'string') return card;
      const cleaned = card.replace(/\D/g, '');
      if (cleaned.length >= 4) {
        const lastFour = cleaned.slice(-4);
        return `****-****-****-${lastFour}`;
      }
      return card;
    });
  }

  addAnonymizationRule(fieldType: string, rule: (value: any) => any) {
    this.anonymizationRules.set(fieldType, rule);
  }

  anonymizeData(data: any, fieldsToAnonymize: Record<string, string>): any {
    if (!data || typeof data !== 'object') return data;

    const anonymized = Array.isArray(data) ? [...data] : { ...data };

    const anonymizeValue = (value: any, fieldType: string) => {
      const rule = this.anonymizationRules.get(fieldType);
      return rule ? rule(value) : value;
    };

    // Apply anonymization rules
    Object.entries(fieldsToAnonymize).forEach(([fieldPath, fieldType]) => {
      const path = fieldPath.split('.');
      let current = anonymized;

      for (let i = 0; i < path.length - 1; i++) {
        if (current[path[i]] && typeof current[path[i]] === 'object') {
          current = current[path[i]];
        } else {
          return; // Path doesn't exist
        }
      }

      const fieldName = path[path.length - 1];
      if (current[fieldName] !== undefined) {
        current[fieldName] = anonymizeValue(current[fieldName], fieldType);
      }
    });

    return anonymized;
  }

  anonymizeForAnalytics(data: any): any {
    // Default anonymization rules for analytics
    const analyticsFields = {
      'user.email': 'email',
      'user.phone': 'phone',
      'user.name': 'name',
      'user.address': 'address',
      'user.ipAddress': 'ip',
      'payment.cardNumber': 'creditCard',
      'billing.address': 'address'
    };

    return this.anonymizeData(data, analyticsFields);
  }

  createHash(value: string, salt = ''): string {
    // Simple hash function for anonymization (not cryptographically secure)
    let hash = 0;
    const combined = value + salt;

    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }

    return Math.abs(hash).toString(36);
  }
}

// React hooks for security utilities
export const useInputSanitizer = () => {
  const sanitizer = InputSanitizer.getInstance();

  return {
    sanitizeHTML: sanitizer.sanitizeHTML.bind(sanitizer),
    sanitizeText: sanitizer.sanitizeText.bind(sanitizer),
    sanitizeEmail: sanitizer.sanitizeEmail.bind(sanitizer),
    sanitizePhone: sanitizer.sanitizePhone.bind(sanitizer),
    sanitizeSQLInput: sanitizer.sanitizeSQLInput.bind(sanitizer),
    sanitizeFileName: sanitizer.sanitizeFileName.bind(sanitizer),
    sanitizeURLParam: sanitizer.sanitizeURLParam.bind(sanitizer),
    sanitizeJSON: sanitizer.sanitizeJSON.bind(sanitizer)
  };
};

export const useGDPR = () => {
  const gdpr = GDPRManager.getInstance();

  return {
    getConsentSettings: () => gdpr.getConsentSettings(),
    updateConsent: (settings: Partial<ConsentSettings>) => gdpr.updateConsent(settings),
    hasConsent: (category: keyof ConsentSettings) => gdpr.hasConsent(category),
    canUseAnalytics: () => gdpr.canUseAnalytics(),
    canUseMarketing: () => gdpr.canUseMarketing(),
    canUseFunctional: () => gdpr.canUseFunctional(),
    onConsentChange: (callback: (consent: ConsentSettings) => void) => gdpr.onConsentChange(callback),
    exportUserData: (userId: string) => gdpr.exportUserData(userId),
    deleteUserData: (userId: string) => gdpr.deleteUserData(userId),
    acceptPrivacyPolicy: (version: string) => gdpr.acceptPrivacyPolicy(version),
    getPrivacyPolicyAcceptance: () => gdpr.getPrivacyPolicyAcceptance()
  };
};

export const useDataAnonymizer = () => {
  const anonymizer = DataAnonymizer.getInstance();

  return {
    anonymizeData: anonymizer.anonymizeData.bind(anonymizer),
    anonymizeForAnalytics: anonymizer.anonymizeForAnalytics.bind(anonymizer),
    addAnonymizationRule: anonymizer.addAnonymizationRule.bind(anonymizer),
    createHash: anonymizer.createHash.bind(anonymizer)
  };
};
