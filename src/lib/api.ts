import { config } from './config';
import { normalizeError, retryWithBackoff, withErrorHandling } from '../utils/errorHandling';

// Lazy-loaded security service to reduce initial bundle size
let securityServicePromise: Promise<typeof import('../services/securityService')> | null = null;

const getSecurityService = async () => {
  if (!securityServicePromise) {
    securityServicePromise = import('../services/securityService');
  }
  const { securityService } = await securityServicePromise;
  return securityService;
};

export interface APIOptions {
  baseURL?: string;
  getToken?: () => string | null;
  retryOnFailure?: boolean;
  maxRetries?: number;
  timeout?: number;
}

const defaultOptions: APIOptions = {
  baseURL: config.apiBaseUrl,
  // SECURITY FIX: No token retrieval from localStorage
  // Authentication is handled via httpOnly cookies only
  getToken: () => null,
  retryOnFailure: true,
  maxRetries: 1, // Reduced from 3 to prevent excessive retries when browser is overwhelmed
  timeout: 30000, // 30 seconds
};

export const createApi = (opts: APIOptions = {}) => {
  const options = { ...defaultOptions, ...opts };
  const buildHeaders = () => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    // SECURITY FIX: Authentication handled by httpOnly cookies
    // No Authorization header needed - cookies sent automatically
    
    // CSRF token still used from localStorage for state-changing operations
    const csrf = localStorage.getItem('renbooks_csrf');
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }

    return headers;
  };

  const captureCsrf = (res: Response) => {
    try {
      // Try to read CSRF token from header echo (if server sets), or reflect cookie via endpoint elsewhere
      const csrfHeader = res.headers.get('x-csrf-token');
      if (csrfHeader) localStorage.setItem('renbooks_csrf', csrfHeader);
    } catch {}
  };

  // Enhanced fetch with timeout and error handling
  const enhancedFetch = async (url: string, init: RequestInit = {}): Promise<Response> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        credentials: 'include' as RequestCredentials,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error && error.name === 'AbortError') {
        throw normalizeError(new Error('Request timeout'));
      }

      throw error;
    }
  };

  // Process response with comprehensive error handling
  const processResponse = async (response: Response, context: string): Promise<any> => {
    captureCsrf(response);

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      let errorData: any = null;

      try {
        const text = await response.text();
        if (text) {
          try {
            errorData = JSON.parse(text);
            errorMessage = errorData.message || errorData.error || errorMessage;
          } catch {
            errorMessage = text;
          }
        }
      } catch (parseError) {
        // Ignore parsing errors for error responses
      }

      // Check if this is an expected auth failure (user not logged in)
      const isExpectedAuthFailure = response.status === 401 && 
                                     (context.includes('/auth/me') || 
                                      context.includes('/auth/validate'));
      
      // Only log unexpected errors to console
      if (!isExpectedAuthFailure) {
        console.error(`API Error [${context}]:`, errorMessage);
      }

      const error = new Error(errorMessage);
      (error as any).response = {
        status: response.status,
        statusText: response.statusText,
        data: errorData,
      };

      throw error;
    }

    // Handle empty responses
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return response.json();
    }

    return response.text();
  };

  // Execute API call with optional retry
  const executeApiCall = async (
    method: string,
    path: string,
    body?: any,
    isUpload: boolean = false
  ): Promise<any> => {
    const url = `${options.baseURL}${path}`;
    const headers = isUpload ? {} : buildHeaders();

    const init: RequestInit = {
      method,
      headers,
    };

    if (body) {
      if (isUpload && body instanceof FormData) {
        init.body = body;
      } else if (!isUpload) {
        init.body = JSON.stringify(body);
        headers['Content-Type'] = 'application/json';
      }
    }

    const operation = async () => {
      const response = await enhancedFetch(url, init);
      try {
        return await processResponse(response, `${method} ${path}`);
      } catch (error: any) {
        const status = response.status;
        if (status === 401) {
          if (path.includes('/auth/validate-session')) {
            throw error;
          }
          const token = options.getToken?.();
          if (token) {
            try {
              const securityService = await getSecurityService();
              const user = JSON.parse(localStorage.getItem('renbooks_user') || '{}');
              if (user.id) {
                await securityService.blacklistToken(token, user.id, 'auth_error');
              }
            } catch (e) {
              console.warn('Security service not available for token blacklisting');
            }
            localStorage.removeItem('renbooks_user');
            localStorage.removeItem('renbooks_token');
            window.location.reload();
            return;
          } else {
            throw error;
          }
        } else if (status === 429) {
          try {
            const securityService = await getSecurityService();
            await securityService.logSecurityEvent({
              type: 'rate_limit_exceeded',
              severity: 'medium',
              metadata: { path, method }
            });
          } catch (e) {
            console.warn('Security service not available for logging');
          }
          throw error;
        }
        throw error;
      }
    };

    if (options.retryOnFailure && method === 'GET') {
      return retryWithBackoff(operation, options.maxRetries, 1000, `API ${method} ${path}`);
    }

    return withErrorHandling(operation, `API ${method} ${path}`);
  };

  // Public API methods
  const get = async (path: string): Promise<any> => {
    return executeApiCall('GET', path);
  };

  const post = async (path: string, body?: any): Promise<any> => {
    return executeApiCall('POST', path, body);
  };

  const patch = async (path: string, body?: any): Promise<any> => {
    return executeApiCall('PATCH', path, body);
  };

  const del = async (path: string): Promise<any> => {
    return executeApiCall('DELETE', path);
  };

  const upload = async (path: string, file: File): Promise<any> => {
    const form = new FormData();
    form.append('file', file);

    return executeApiCall('POST', path, form, true);
  };

  return { get, post, patch, upload, delete: del };
};

// Export default instance
export const api = createApi();

// Lazy-loaded API instance for components that need it
export const getLazyApi = async () => {
  return api;
};