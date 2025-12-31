import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { InputSanitizer, InputValidator, SecurityLogger } from '../utils/sanitization.js';
import { config } from '../config/environment.js';
import { prisma } from '../config/prisma.js';
import { RBACService } from '../services/rbacService.js';

// Extend Express Request to include user information
declare module 'express' {
  interface Request {
    user?: {
      id: string;
      email: string;
      companyId: string;
      role: string;
      permissions: string[];
      name?: string;
      sub?: string;
      isSuperAdmin?: boolean;
      superAdminPermissions?: string[];
    };
    prisma?: unknown;
    io?: unknown;
  }
}

// Enhanced authentication middleware with security improvements
export function enhancedAuthMiddleware(requiredRoles?: string[], requiredPermissions?: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Bypass authentication for security events endpoint
      // This allows logging security events even when users are not authenticated
      if (req.path.startsWith('/api/security/events')) {
        return next();
      }

      const header = req.headers.authorization || '';
      const cookieToken = (req as any).cookies?.rb_token || null;
      const token = cookieToken || (header.startsWith('Bearer ') ? header.slice(7) : null);

      if (!token) {
        SecurityLogger.logAuthEvent('login_failure', {
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          reason: 'Missing authentication token',
        });
        return res.status(401).json({
          error: 'Authentication required',
          message: 'Please log in to access this resource'
        });
      }

      try {
        // Verify JWT token with enhanced validation
        const payload = jwt.verify(token, config.jwtSecret, {
          issuer: 'renbooks',
          audience: 'renbooks-users',
          algorithms: ['HS256'],
        }) as jwt.JwtPayload;

        // Validate token payload
        if (!payload.sub || !payload.email || !payload.companyId || !payload.role) {
          SecurityLogger.logAuthEvent('login_failure', {
            userId: String(payload.sub || ''),
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            reason: 'Invalid token payload',
          });
          return res.status(401).json({
            error: 'Invalid token',
            message: 'Authentication token is malformed'
          });
        }

        // Sanitize and validate user data from token
        const userId = InputSanitizer.sanitizeUserId(String(payload.sub));
        const email = InputSanitizer.sanitizeEmail(String(payload.email));
        const companyId = InputSanitizer.sanitizeCompanyId(String(payload.companyId));

        if (!userId || !email || !companyId) {
          SecurityLogger.logAuthEvent('login_failure', {
            userId,
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent'),
            reason: 'Invalid user data in token',
          });
          return res.status(401).json({
            error: 'Invalid token data',
            message: 'Authentication token contains invalid user data'
          });
        }

        // Get user from database to check superadmin status
        // For session validation, we should be more lenient with database errors
        let user = null;
        try {
          user = await prisma.user.findUnique({
            where: { id: userId },
            select: { isSuperAdmin: true} as any,
          });
        } catch (dbError) {
          console.warn('Database error during user lookup, proceeding with token-only validation:', dbError);
          // Continue without superadmin status - user can still access basic features
        }

        // Get user permissions from RBAC system
        let userPermissions: string[] = [];
        try {
          const rbacService = new RBACService(prisma);
          userPermissions = await rbacService.getUserPermissions(String(payload.sub));
        } catch (rbacError) {
          console.warn('RBAC error during permission lookup, using basic permissions:', rbacError);
          // Use basic permissions based on role from token
          const rolePermissions: Record<string, string[]> = {
            'SuperAdmin': ['*'],
            'Admin': ['read', 'write', 'delete'],
            'Manager': ['read', 'write'],
            'User': ['read']
          };
          userPermissions = rolePermissions[String(payload.role || 'User')] || ['read'];
        }

        req.user = {
          id: userId,
          email,
          companyId,
          role: String(payload.role),
          permissions: userPermissions,
          name: payload.name ? String(payload.name) : undefined,
          sub: userId,
          isSuperAdmin: user?.isSuperAdmin || false as any,
          superAdminPermissions: user?.superAdminPermissions || [] as any,
        };

        // Check role requirements
        if (requiredRoles && !requiredRoles.includes(String(payload.role || '')) && payload.role !== 'SuperAdmin') {
          SecurityLogger.logAuthEvent('login_failure', {
            userId,
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent'),
            reason: `Insufficient role: has ${String(payload.role || '')}, needs one of ${requiredRoles.join(', ')}`,
          });
          return res.status(403).json({
            error: 'Insufficient permissions',
            message: 'Your role does not have access to this resource'
          });
        }

        // Check permission requirements
        if (requiredPermissions) {
          // Check if user has wildcard permission
          const hasWildcard = userPermissions.includes('*');
          const hasSpecificPermission = requiredPermissions.some(permission =>
            userPermissions.includes(permission)
          );

          const hasPermission = hasWildcard || hasSpecificPermission;

          if (!hasPermission) {
            SecurityLogger.logAuthEvent('login_failure', {
            userId,
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent'),
            reason: `Missing permissions: needs one of ${requiredPermissions.join(', ')}, has: ${userPermissions.join(', ')}`,
            });
            return res.status(403).json({
              error: 'Insufficient permissions',
              message: 'You do not have the required permissions for this action'
            });
          }
        }

        SecurityLogger.logAuthEvent('login_success', {
          userId,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
        });

        next();
      } catch (tokenError) {
        if (tokenError instanceof jwt.TokenExpiredError) {
          SecurityLogger.logAuthEvent('login_failure', {
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            reason: 'Token expired',
          });
          return res.status(401).json({
            error: 'Token expired',
            message: 'Your session has expired. Please log in again.'
          });
        }

        if (tokenError instanceof jwt.JsonWebTokenError) {
          SecurityLogger.logAuthEvent('login_failure', {
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent'),
            reason: 'Invalid token',
          });
          return res.status(401).json({
            error: 'Invalid token',
            message: 'Authentication token is invalid'
          });
        }

        throw tokenError;
      }
    } catch (error) {
      console.error('Authentication middleware error:', error);
      SecurityLogger.logSecurityEvent({
        type: 'suspicious_activity',
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        resource: req.path,
        action: 'authentication',
        details: { error: (error as Error).message },
        severity: 'high',
      });
      return res.status(500).json({
        error: 'Authentication error',
        message: 'An error occurred during authentication'
      });
    }
  };
}

// Get user permissions based on role
// Note: Permissions are now handled by RBACService
// Use: const rbacService = new RBACService(prisma);
// const permissions = await rbacService.getUserPermissions(userId);

// Enhanced password validation middleware
export function validatePasswordStrength() {
  return (req: Request, res: Response, next: NextFunction) => {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        error: 'Password required',
        message: 'Password is required'
      });
    }

    const validation = InputValidator.validatePassword(password);

    if (!validation.isValid) {
      SecurityLogger.logSecurityEvent({
        type: 'suspicious_activity',
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        resource: req.path,
        action: 'password_validation',
        details: { errors: validation.errors },
        severity: 'medium',
      });
      return res.status(400).json({
        error: 'Password too weak',
        message: 'Password does not meet security requirements',
        details: validation.errors
      });
    }

    next();
  };
}

// MFA verification middleware
export function requireMFA() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {user} = req;
      if (!user) {
        return res.status(401).json({
          error: 'Authentication required',
          message: 'Please log in first'
        });
      }

      // Check if user has MFA enabled (this should check the database)
      // For now, we'll assume MFA is required for sensitive operations
      const sensitivePaths = [
        '/auth/change-password',
        '/auth/disable-mfa',
        '/user/delete',
        '/admin/',
      ];

      const isSensitiveOperation = sensitivePaths.some(path =>
        req.path.startsWith(path)
      );

      if (isSensitiveOperation) {
        // TODO: Check if user has MFA enabled and verified for this session
        // For now, we'll allow the operation but log it
        SecurityLogger.logSecurityEvent({
          type: 'suspicious_activity',
          userId: user.id,
          companyId: user.companyId,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          resource: req.path,
          action: req.method,
          details: { reason: 'Sensitive operation without MFA verification' },
          severity: 'medium',
        });
      }

      next();
    } catch (error: unknown) {
      console.error('MFA middleware error:', error);
      return res.status(500).json({
        error: 'MFA verification error',
        message: 'An error occurred during MFA verification'
      });
    }
  };
}

// Rate limiting middleware for authentication endpoints
export function authRateLimit() {
  const attempts = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const windowMs = 15 * 60 * 1000; // 15 minutes
    const maxAttempts = 5;

    const userAttempts = attempts.get(key);

    if (!userAttempts || now > userAttempts.resetTime) {
      attempts.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }

    if (userAttempts.count >= maxAttempts) {
      SecurityLogger.logSecurityEvent({
        type: 'auth_blocked',
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        resource: req.path,
        action: 'rate_limited',
        details: { attempts: userAttempts.count },
        severity: 'high',
      });
      return res.status(429).json({
        error: 'Too many attempts',
        message: 'Too many login attempts. Please try again later.',
        retryAfter: Math.ceil((userAttempts.resetTime - now) / 1000)
      });
    }

    userAttempts.count++;
    attempts.set(key, userAttempts);

    next();
  };
}

// Input sanitization middleware
export function sanitizeInput() {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Sanitize common fields
      if (req.body.email) {
        req.body.email = InputSanitizer.sanitizeEmail(req.body.email);
      }

      if (req.body.name) {
        req.body.name = InputSanitizer.sanitizeText(req.body.name);
      }

      if (req.body.description) {
        req.body.description = InputSanitizer.sanitizeText(req.body.description);
      }

      if (req.body.category) {
        req.body.category = InputSanitizer.sanitizeText(req.body.category);
      }

      // Sanitize query parameters
      if (req.query.search) {
        req.query.search = InputSanitizer.sanitizeSQLInput(req.query.search as string);
      }

      next();
  } catch (error: unknown) {
    console.error('Input sanitization error:', error);
    return res.status(400).json({
      error: 'Invalid input',
      message: 'Input contains invalid characters'
    });
  }
  };
}
