import React, { useState, useEffect, createContext, useContext } from 'react';
import type { User } from '../types';
import { api } from '../lib/api';
import { securityService } from '../services/securityService';

interface LoginResult {
  success: boolean;
  error?: string;
  errorCode?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

const useAuthProvider = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [tokenRefreshTimer, setTokenRefreshTimer] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const initializeAuth = async () => {
      console.log('🔐 Auth initializing...');

      try {
        // Check if user is authenticated by calling /auth/me endpoint
        // This will use the httpOnly cookie automatically
        const me = await api.get('/auth/me');
        console.log('🔐 Auth initialized with user:', me.user);
        setUser(me.user);
      } catch (error: any) {
        // 401 is EXPECTED for non-authenticated users - don't log as error
        if (error.code === 'HTTP_401' || error.status === 401) {
          console.debug('🔐 No active session (expected for logged-out users)');
        } else {
          console.warn('🔐 Auth initialization failed:', error);
        }
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    // Cleanup timer on unmount
    return () => {
      if (tokenRefreshTimer) {
        clearTimeout(tokenRefreshTimer);
      }
    };
  }, []);

  // Setup automatic token refresh
  const setupTokenRefresh = () => {
    // Clear existing timer
    if (tokenRefreshTimer) {
      clearTimeout(tokenRefreshTimer);
    }

    // Refresh token 5 minutes before expiration (assuming 1 hour tokens)
    const refreshTime = 55 * 60 * 1000; // 55 minutes
    const timer = setTimeout(async () => {
      try {
        await refreshToken();
      } catch (error) {
        console.warn('Token refresh failed:', error);
      }
    }, refreshTime);

    setTokenRefreshTimer(timer);
  };

  // Token refresh function
  const refreshToken = async () => {
    try {
      const response = await api.post('/auth/refresh-token');
      if (response.token) {
        // Cookie is set server-side; only track last validation
        localStorage.setItem('renbooks_last_validation', Date.now().toString());

        // Log successful token refresh
        await securityService.logSecurityEvent({
          type: 'token_refreshed' as any,
          userId: user?.id || '',
          severity: 'low',
          metadata: { method: 'automatic' }
        });

        // Setup next refresh
        setupTokenRefresh();
      }
    } catch (error) {
      console.warn('Token refresh failed:', error);
      // If refresh fails, the session validation will handle it
    }
  };

  const validateSessionWithRetry = async (userData: User, attempt = 1, maxAttempts = 3) => {
    try {
      const isValid = await securityService.validateSession();

      if (isValid) {
        setUser(userData);
        setIsLoading(false);
        setupTokenRefresh();
        return;
      } else {
        // Session is invalid, check for offline access first
        const lastValidation = localStorage.getItem('renbooks_last_validation');
        const now = Date.now();

        if (lastValidation) {
          const timeSinceLastValidation = now - parseInt(lastValidation);
          const maxOfflineTime = 24 * 60 * 60 * 1000; // 24 hours

          if (timeSinceLastValidation < maxOfflineTime) {
            console.log('Session validation failed but allowing offline access');
            setUser(userData);
            setIsLoading(false);
            setupTokenRefresh();
            return;
          }
        }

        // No offline access available, clear session
        console.warn('Session validation failed and no offline access available - clearing stored session');
        localStorage.removeItem('renbooks_user');
        localStorage.removeItem('renbooks_last_validation');
        setUser(null);
        setIsLoading(false);
        return;
      }
    } catch (error) {
      console.warn(`Session validation attempt ${attempt} failed:`, error);

      // Check if we should retry
      if (attempt < maxAttempts) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt - 1) * 1000;
        console.log(`Retrying session validation in ${delay}ms (attempt ${attempt + 1}/${maxAttempts})`);

        setTimeout(() => {
          validateSessionWithRetry(userData, attempt + 1, maxAttempts);
        }, delay);
      } else {
        // All retries failed, check for offline access
        const lastValidation = localStorage.getItem('renbooks_last_validation');
        const now = Date.now();

        if (lastValidation) {
          const timeSinceLastValidation = now - parseInt(lastValidation);
          const maxOfflineTime = 24 * 60 * 60 * 1000; // 24 hours

          if (timeSinceLastValidation < maxOfflineTime) {
            console.log('All session validation attempts failed but allowing offline access');
            setUser(userData);
            setIsLoading(false);
            setupTokenRefresh();
            return;
          }
        }

        console.error('All session validation attempts failed and no offline access available - clearing session');
        localStorage.removeItem('renbooks_user');
        localStorage.removeItem('renbooks_last_validation');
        setUser(null);
        setIsLoading(false);
      }
    }
  };

  const login = async (email: string, password: string): Promise<LoginResult> => {
    setIsLoading(true);
    try {
      const loginResp = await api.post('/auth/login', { email, password });
      // SECURITY FIX: Token is now stored in httpOnly cookie by backend
      // No localStorage usage to prevent XSS attacks
      // After login, use cookie-based /auth/me to populate user
      const me = await api.get('/auth/me');
      setUser(me.user);

      // Log successful login
      await securityService.logSecurityEvent({
        type: 'login',
        userId: me.user.id,
        severity: 'low',
        metadata: { email, method: 'password' }
      });

      // Only seed in development environment
      if (import.meta.env.DEV) {
        try {
          await api.post('/dev/comprehensive-seed');
        } catch (seedError) {
          console.warn('Development seeding failed:', seedError);
        }
      }

      // Setup automatic token refresh
      setupTokenRefresh();
      setIsLoading(false);

      return { success: true };
    } catch (error: any) {
      let errorMessage = 'Login failed';
      let errorCode = 'UNKNOWN_ERROR';

      // Determine specific error message based on response
      if (error?.response?.status === 401) {
        errorMessage = 'Invalid email or password';
        errorCode = 'INVALID_CREDENTIALS';
      } else if (error?.response?.status === 429) {
        errorMessage = 'Too many login attempts. Please try again later';
        errorCode = 'RATE_LIMIT_EXCEEDED';
      } else if (error?.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later';
        errorCode = 'SERVER_ERROR';
      } else if (!navigator.onLine) {
        errorMessage = 'No internet connection. Please check your network';
        errorCode = 'NETWORK_ERROR';
      }

      // Log failed login attempt (but don't spam console for invalid credentials)
      await securityService.logSecurityEvent({
        type: 'failed_login',
        severity: 'low',
        metadata: {
          email,
          error: error?.response?.data?.error || errorMessage,
          statusCode: error?.response?.status,
          errorCode
        }
      });

      // Only log non-credential errors to console to reduce noise
      if (errorCode !== 'INVALID_CREDENTIALS') {
        console.error('Login failed:', error);
      } else {
        console.debug('Login failed: Invalid credentials');
      }

      setIsLoading(false);
      return {
        success: false,
        error: errorMessage,
        errorCode
      };
    }
  };

  const logout = async () => {
    const currentUser = user;

    // Clear token refresh timer
    if (tokenRefreshTimer) {
      clearTimeout(tokenRefreshTimer);
      setTokenRefreshTimer(null);
    }

    // Clear local session first
    setUser(null);

    // Call logout endpoint to clear cookie and blacklist token server-side
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.warn('Logout API call failed:', error);
    }

    if (currentUser) {
      try {
        await securityService.logSecurityEvent({
          type: 'logout',
          userId: currentUser.id,
          severity: 'low',
          metadata: { method: 'user_initiated' }
        });
      } catch (error) {
        console.warn('Failed to log logout event:', error);
      }
    }
  };

  return { user, login, logout, isLoading };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useAuthProvider();

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContext };


