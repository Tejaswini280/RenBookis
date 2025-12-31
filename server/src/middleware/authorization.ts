import { Request, Response, NextFunction } from 'express';
import { SecurityLogger } from '../utils/sanitization.js';
import { prisma } from '../config/prisma.js';

// Extend Express Request to include user information
declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      email: string;
      companyId: string;
      role: string;
      permissions: string[];
    };
  }
}

// Authorization middleware factory
export function authorize(action: string, resource?: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {user} = req;

      if (!user) {
        SecurityLogger.logSecurityEvent({
          type: 'auth_failure',
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          resource,
          action,
          details: { reason: 'No authenticated user' },
          severity: 'high',
        });
        return res.status(401).json({ error: 'Authentication required' });
      }

      // Check if user has the required permission
      if (!user.permissions.includes(action)) {
        SecurityLogger.logSecurityEvent({
          type: 'auth_failure',
          userId: user.id,
          companyId: user.companyId,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          resource,
          action,
          details: { reason: 'Insufficient permissions', requiredAction: action },
          severity: 'medium',
        });
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      // Log successful authorization
      SecurityLogger.logDataAccess({
        userId: user.id,
        companyId: user.companyId,
        resource: resource || req.path,
        action,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
      });

      next();
    } catch (error) {
      console.error('Authorization middleware error:', error);
      SecurityLogger.logSecurityEvent({
        type: 'suspicious_activity',
        userId: req.user?.id,
        companyId: req.user?.companyId,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        resource,
        action,
        details: { error: (error as Error).message },
        severity: 'high',
      });
      return res.status(500).json({ error: 'Authorization check failed' });
    }
  };
}

// Company data isolation middleware
export function enforceCompanyIsolation(resourceType: string, idField: string = 'id') {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {user} = req;

      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      // Get the resource ID from request parameters
      const resourceId = req.params[idField];

      if (!resourceId) {
        SecurityLogger.logSecurityEvent({
          type: 'suspicious_activity',
          userId: user.id,
          companyId: user.companyId,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          resource: resourceType,
          action: 'access',
          details: { reason: 'Missing resource ID in request' },
          severity: 'medium',
        });
        return res.status(400).json({ error: 'Resource ID is required' });
      }

      // Check if the resource belongs to the user's company
      let resourceCompanyId: string | null = null;

      try {
        switch (resourceType) {
          case 'expense': {
            const expense = await prisma.expense.findUnique({
              where: { id: resourceId },
              select: { companyId: true },
            });
            resourceCompanyId = expense?.companyId || null;
            break;
          }

          case 'user':
          case 'employee': {
            const employee = await prisma.user.findUnique({
              where: { id: resourceId },
              select: { companyId: true },
            });
            resourceCompanyId = employee?.companyId || null;
            break;
          }

          case 'project': {
            const project = await prisma.project.findUnique({
              where: { id: resourceId },
              select: { companyId: true },
            });
            resourceCompanyId = project?.companyId || null;
            break;
          }

          case 'invoice': {
            const invoice = await prisma.invoice.findUnique({
              where: { id: resourceId },
              select: { companyId: true },
            });
            resourceCompanyId = invoice?.companyId || null;
            break;
          }

          case 'company':
            // For company resources, check if user belongs to the company
            resourceCompanyId = resourceId;
            break;

          default:
            console.warn(`Unknown resource type for company isolation: ${resourceType}`);
            return next();
        }

        if (resourceCompanyId && resourceCompanyId !== user.companyId) {
          SecurityLogger.logSecurityEvent({
            type: 'auth_failure',
            userId: user.id,
            companyId: user.companyId,
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            resource: resourceType,
            action: 'access',
            details: {
              reason: 'Company isolation violation',
              requestedCompanyId: resourceCompanyId,
              userCompanyId: user.companyId,
              resourceId
            },
            severity: 'critical',
          });
          return res.status(403).json({ error: 'Access denied: Resource belongs to different company' });
        }

      } catch (dbError) {
        console.error('Database error in company isolation check:', dbError);
        SecurityLogger.logSecurityEvent({
          type: 'suspicious_activity',
          userId: user.id,
          companyId: user.companyId,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          resource: resourceType,
          action: 'access',
          details: { error: (dbError as Error).message, resourceId },
          severity: 'high',
        });
        return res.status(500).json({ error: 'Failed to verify resource access' });
      }

      next();
    } catch (error) {
      console.error('Company isolation middleware error:', error);
      return res.status(500).json({ error: 'Company isolation check failed' });
    }
  };
}

// Role validation middleware
export function validateRoleUpdate() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {user} = req;
      const targetUserId = req.params.id;
      const newRole = req.body.role;

      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      // Prevent users from modifying their own role
      if (targetUserId === user.id) {
        SecurityLogger.logSecurityEvent({
          type: 'auth_failure',
          userId: user.id,
          companyId: user.companyId,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          resource: 'user',
          action: 'update_role',
          details: { reason: 'Attempted to modify own role', targetUserId, newRole },
          severity: 'critical',
        });
        return res.status(403).json({ error: 'Cannot modify your own role' });
      }

      // Check if user has permission to modify roles
      if (!user.permissions.includes('user:manage')) {
        SecurityLogger.logSecurityEvent({
          type: 'auth_failure',
          userId: user.id,
          companyId: user.companyId,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          resource: 'user',
          action: 'update_role',
          details: { reason: 'Insufficient permissions for role modification', targetUserId, newRole },
          severity: 'high',
        });
        return res.status(403).json({ error: 'Insufficient permissions to modify user roles' });
      }

      // Validate role hierarchy (prevent privilege escalation)
      const roleHierarchy = {
        'employee': 1,
        'manager': 2,
        'admin': 3,
        'super_admin': 4,
      };

      const currentUserRoleLevel = roleHierarchy[user.role as keyof typeof roleHierarchy] || 0;
      const targetRoleLevel = roleHierarchy[newRole as keyof typeof roleHierarchy] || 0;

      if (targetRoleLevel >= currentUserRoleLevel) {
        SecurityLogger.logSecurityEvent({
          type: 'auth_failure',
          userId: user.id,
          companyId: user.companyId,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          resource: 'user',
          action: 'update_role',
          details: {
            reason: 'Privilege escalation attempt',
            targetUserId,
            newRole,
            targetRoleLevel,
            currentUserRoleLevel
          },
          severity: 'critical',
        });
        return res.status(403).json({ error: 'Cannot assign role with higher or equal privileges' });
      }

      next();
    } catch (error: unknown) {
      console.error('Role validation middleware error:', error);
      return res.status(500).json({ error: 'Role validation failed' });
    }
  };
}

// Input validation middleware
export function validateInput(schema: unknown) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = (schema as any).safeParse(req.body);

      if (!result.success) {
        SecurityLogger.logSecurityEvent({
          type: 'suspicious_activity',
          userId: req.user?.id,
          companyId: req.user?.companyId,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          resource: req.path,
          action: 'input_validation',
          details: {
            errors: result.error.errors,
            input: req.body
          },
          severity: 'medium',
        });
        return res.status(400).json({
          error: 'Invalid input data',
          details: result.error.errors
        });
      }

      req.body = result.data;
      next();
    } catch (error: unknown) {
      console.error('Input validation middleware error:', error);
      return res.status(500).json({ error: 'Input validation failed' });
    }
  };
}

// Rate limiting for sensitive operations
export function rateLimitSensitiveOperations() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {user} = req;
      if (!user) return next();

      // TODO: Re-implement rate limiting with proper audit log model
      // Check recent activity for rate limiting
      // const recentActivity = await prisma.auditLog.count({
      //   where: {
      //     userId: user.id,
      //     action: {
      //       in: ['user:create', 'user:update', 'expense:create', 'expense:update'],
      //     },
      //     createdAt: {
      //       gte: new Date(Date.now() - 60000), // Last minute
      //     },
      //   },
      // });

      // if (recentActivity > 10) { // More than 10 operations per minute
      //   SecurityLogger.logSecurityEvent({
      //     type: 'auth_blocked',
      //     userId: user.id,
      //     companyId: user.companyId,
      //     ip: req.ip || req.connection.remoteAddress,
      //     userAgent: req.get('User-Agent'),
      //     resource: req.path,
      //     action: req.method,
      //     details: { reason: 'Rate limit exceeded', recentActivity },
      //     severity: 'high',
      //   });
      //   return res.status(429).json({ error: 'Too many requests. Please try again later.' });
      // }

      next();
    } catch (error: unknown) {
      console.error('Rate limiting middleware error:', error);
      next(); // Don't block on rate limiting errors
    }
  };
}
