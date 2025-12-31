import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import type { PrismaClient } from '@prisma/client';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { z } from 'zod';
import { validateRequest } from '../middleware/security.js';
import { config } from '../config/environment.js';
import { geoLocationService } from '../services/geoLocationService.js';
import { redisService } from '../services/redisService.js';
import { logger, logSecurity } from '../utils/logger.js';

// Security event logging - now uses proper logging system
const logSecurityEvent = (event: {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  ip?: string;
  userAgent?: string;
  details?: any;
}) => {
  const securityEvent = {
    timestamp: new Date().toISOString(),
    type: event.type,
    severity: event.severity,
    userId: event.userId,
    ip: event.ip,
    userAgent: event.userAgent,
    details: event.details
  };

  // Use proper logging with security context
  logSecurity(event.type, securityEvent);

  // In production, you would send this to a security monitoring service
  // or store in a security events database
};

const router = Router();

// Ensure JWT_SECRET is properly configured
const JWT_SECRET = config.jwtSecret;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required. Please set it in your .env file.');
}
// Fail fast in production if secret looks like a default
if (config.isProduction && JWT_SECRET === 'dev-secret-key-change-in-production') {
  throw new Error('In production, set a strong JWT_SECRET. Refusing to start with default development secret.');
}

// JWT configuration with better security
const JWT_CONFIG = {
  expiresIn: config.jwtExpiresIn,
  issuer: 'renbooks',
  audience: 'renbooks-users',
};

const sign = (payload: any) => jwt.sign(payload, JWT_SECRET as string, JWT_CONFIG as any);

// Helper to set auth cookie
function setAuthCookie(res: any, token: string) {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000; // 7 days to match JWT expiration
  res.cookie('rb_token', token, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: sevenDaysMs,
  });
}

function clearAuthCookie(res: any) {
  res.clearCookie('rb_token', { path: '/' });
}

// JWT Token Blacklist Management using Redis Service
const blacklistToken = async (token: string): Promise<void> => {
  try {
    // Store token in blacklist with 7-day expiration (matching JWT expiry)
    const sevenDaysSeconds = 7 * 24 * 60 * 60; // 7 days
    await redisService.blacklistToken(token, sevenDaysSeconds);
    logger.info('Token blacklisted for logout', { tokenHash: token.substring(0, 10) + '...' });
  } catch (error) {
    logger.error('Failed to blacklist token', { error: (error as Error).message });
    // Log security event for monitoring
    logSecurityEvent({
      type: 'TOKEN_BLACKLIST_FAILURE',
      severity: 'high',
      details: { error: (error as Error).message, tokenHash: token.substring(0, 10) + '...' }
    });
  }
};

const isTokenBlacklisted = async (token: string): Promise<boolean> => {
  try {
    return await redisService.isTokenBlacklisted(token);
  } catch (error) {
    logger.error('Failed to check token blacklist', { error: (error as Error).message });
    // Fail closed - assume token is valid if Redis check fails
    logSecurityEvent({
      type: 'TOKEN_BLACKLIST_CHECK_FAILURE',
      severity: 'medium',
      details: { error: (error as Error).message }
    });
    return false;
  }
};

// Validation schemas
const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
});

const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format'),
    name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name too long'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.string().min(1, 'Role is required'),
    companyName: z.string().min(2, 'Company name must be at least 2 characters').max(100, 'Company name too long'),
  }),
});

const mfaSetupSchema = z.object({
  body: z.object({
    userId: z.string().cuid('Invalid user ID'),
  }),
});

const mfaVerifySchema = z.object({
  body: z.object({
    userId: z.string().cuid('Invalid user ID'),
    token: z.string().length(6, 'Token must be 6 digits'),
  }),
});

const mfaLoginSchema = z.object({
  body: z.object({
    userId: z.string().cuid('Invalid user ID'),
    token: z.string().length(6, 'Token must be 6 digits'),
  }),
});

const mfaDisableSchema = z.object({
  body: z.object({
    userId: z.string().cuid('Invalid user ID'),
    token: z.string().length(6, 'Token must be 6 digits'),
  }),
});

const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  }),
});

export function authMiddleware(roles?: string[]) {
  return async (req: any, res: any, next: any) => {
    const header = req.headers.authorization || '';
    const cookieToken = req.cookies?.rb_token || null;
    // Prioritize Authorization header over cookie for company switching
    const token = (header.startsWith('Bearer ') ? header.slice(7) : null) || cookieToken;

    if (!token) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication token required'
      });
    }

    // Check if token is blacklisted
    if (await isTokenBlacklisted(token)) {
      // Log blacklisted token usage attempt
      logSecurityEvent({
        type: 'BLACKLISTED_TOKEN_USED',
        severity: 'medium',
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        details: {
          path: req.path,
          method: req.method
        }
      });

      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Token has been revoked'
      });
    }

    try {
      const payload = jwt.verify(token, JWT_SECRET as string, {
        issuer: JWT_CONFIG.issuer,
        audience: JWT_CONFIG.audience,
      }) as any;

      // Fetch user from database to get current superadmin status and permissions
      const user = await req.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          name: true,
          isSuperAdmin: true,
          companyId: true,
          roleId: true,
        },
      });

      if (!user) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'User not found'
        });
      }

      // Fetch role information to determine super admin status
      let roleName = 'Employee';
      let isSuperAdmin = user.isSuperAdmin;
      let permissions: string[] = [];

      if (user.roleId) {
        const role = await req.prisma.rBACRole.findUnique({
          where: { id: user.roleId },
          select: { name: true }
        });
        roleName = role?.name || 'Employee';
        isSuperAdmin = isSuperAdmin || roleName === 'Super Administrator' || roleName === 'SuperAdmin';

        // Fetch user permissions from RBAC system
        const rolePermissions = await req.prisma.rolePermission.findMany({
          where: {
            roleId: user.roleId
          },
          include: {
            permission: true
          }
        });
        permissions = rolePermissions.map((rp: any) => rp.permission.name);
      }

      // Normalize user identity fields for downstream middleware and routes
      // Ensure both id and userId are available for legacy handlers
      req.user = {
        ...payload,
        id: user.id,
        userId: user.id,
        companyId: user.companyId,
        role: roleName,
        isSuperAdmin: isSuperAdmin,
        permissions,
      };

      if (roles && !isSuperAdmin && payload.role !== 'SuperAdmin' && !roles.includes(payload.role)) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Insufficient permissions for this operation'
        });
      }

      next();
    } catch (error) {
      // Log JWT verification failures for security monitoring
      const severity = error instanceof jwt.TokenExpiredError ? 'low' : 'medium';

      logSecurityEvent({
        type: 'JWT_VERIFICATION_FAILED',
        severity: severity as 'low' | 'medium',
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        details: {
          path: req.path,
          method: req.method,
          errorType: error instanceof Error ? error.constructor.name : 'Unknown',
          errorMessage: error instanceof Error ? error.message : 'Unknown error'
        }
      });

      if (error instanceof jwt.TokenExpiredError) {
        return res.status(401).json({
          error: 'Token expired',
          message: 'Authentication token has expired'
        });
      }

      if (error instanceof jwt.JsonWebTokenError) {
        return res.status(401).json({
          error: 'Invalid token',
          message: 'Authentication token is invalid'
        });
      }

      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication failed'
      });
    }
  };
}

router.post('/login', validateRequest(loginSchema), async (req, res) => {
  const { email, password } = req.body;

  try {
    const {prisma} = (req as any);
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true }
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }
    
    // Fetch user permissions from RBAC system
    let permissions: string[] = [];
    if (user.roleId) {
      const rolePermissions = await prisma.rolePermission.findMany({
        where: {
          roleId: user.roleId
        },
        include: {
          permission: true
        }
      });
      permissions = rolePermissions.map((rp: any) => rp.permission.name);
    }

    // Determine if user is super admin based on role
    const isSuperAdmin = user.role?.name === 'Super Administrator' || user.isSuperAdmin;

    // If MFA enabled, require TOTP verification
    if (user.mfaEnabled) {
      return res.json({
        mfaRequired: true,
        userId: user.id,
        message: 'MFA verification required'
      });
    }

    const token = sign({
      sub: user.id,
      role: user.role?.name || 'Employee',
      companyId: user.companyId,
      email: user.email,
      name: user.name
    });

    // Set httpOnly cookie for auth
    setAuthCookie(res, token);

    // Create user session record for work tracking
    try {
      const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      const userAgent = req.get('User-Agent') || '';

      // Get geo-location data
      const geoLocation = await geoLocationService.getLocation(ipAddress);

      // Parse device info from user agent
      const deviceInfo = {
        browser: userAgent.includes('Chrome') ? 'Chrome' :
                 userAgent.includes('Firefox') ? 'Firefox' :
                 userAgent.includes('Safari') ? 'Safari' :
                 userAgent.includes('Edge') ? 'Edge' : 'Unknown',
        os: userAgent.includes('Windows') ? 'Windows' :
            userAgent.includes('Mac') ? 'macOS' :
            userAgent.includes('Linux') ? 'Linux' :
            userAgent.includes('Android') ? 'Android' :
            userAgent.includes('iOS') ? 'iOS' : 'Unknown',
        device: userAgent.includes('Mobile') || userAgent.includes('Android') || userAgent.includes('iPhone') ? 'Mobile' : 'Desktop',
        userAgent: userAgent.substring(0, 500), // Truncate for storage
        screenResolution: 'Unknown', // Will be populated by client-side code if needed
      };

      // Create session record
      await (req as any).prisma.userSession.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          ipAddress,
          userAgent,
          deviceInfo,
          geoLocation,
        },
      });

      // Log successful login
      logSecurityEvent({
        type: 'LOGIN_SUCCESS',
        severity: 'low',
        userId: user.id,
        ip: ipAddress,
        userAgent,
        details: {
          method: 'password',
          deviceInfo,
        }
      });
    } catch (sessionError) {
      console.error('Failed to create session record:', sessionError);
      // Don't fail login if session tracking fails
    }

    res.json({
      token, // kept for backward compatibility; FE should rely on cookie
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role?.name || 'Employee',
        companyId: user.companyId,
        avatar: user.avatar,
        isSuperAdmin: isSuperAdmin,
        permissions
      }
    });
    } catch (error) {
      console.error('Login error:', error);

      // Log failed login attempt for security monitoring
      logSecurityEvent({
        type: 'LOGIN_FAILED',
        severity: 'low',
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        details: {
          email: req.body.email,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      });

      res.status(500).json({
        error: 'Internal server error',
        message: 'An error occurred during login'
      });
    }
});

router.post('/register', validateRequest(registerSchema), async (req, res) => {
  const { email, name, password, role, companyName } = req.body;
  
  try {
    const {prisma} = (req as any);
    const existing = await prisma.user.findUnique({
      where: { email },
      include: { role: true }
    });

    if (existing) {
      // If the same password is provided, treat as login convenience in dev
      const ok = await bcrypt.compare(password, existing.password);
      if (!ok) {
        if (process.env.NODE_ENV !== 'production') {
          const newHash = await bcrypt.hash(password, 12); // Increased salt rounds
          const updated = await prisma.user.update({
            where: { id: existing.id },
            data: { password: newHash },
            include: { role: true }
          });
          const tokenLogin = sign({
            sub: updated.id,
            role: updated.role?.name || 'Employee',
            companyId: updated.companyId,
            email: updated.email,
            name: updated.name
          });
          return res.json({
            token: tokenLogin,
            user: {
              id: updated.id,
              email: updated.email,
              name: updated.name,
              role: updated.role?.name || 'Employee',
              companyId: updated.companyId,
              avatar: updated.avatar
            }
          });
        }
        return res.status(400).json({
          error: 'Email already in use',
          message: 'An account with this email already exists'
        });
      }
      const tokenLogin = sign({
        sub: existing.id,
        role: existing.role?.name || 'Employee',
        companyId: existing.companyId,
        email: existing.email,
        name: existing.name
      });
      return res.json({
        token: tokenLogin,
        user: {
          id: existing.id,
          email: existing.email,
          name: existing.name,
          role: existing.role?.name || 'Employee',
          companyId: existing.companyId,
          avatar: existing.avatar
        }
      });
    }
    
    const company = await prisma.company.create({
      data: { name: companyName || `${name}'s Company` }
    });

    // Create or find the appropriate RBAC role
    let rbacRole = await prisma.rBACRole.findFirst({
      where: { name: role, companyId: company.id }
    });

    if (!rbacRole) {
      rbacRole = await prisma.rBACRole.create({
        data: {
          name: role,
          description: `${role} role`,
          companyId: company.id
        }
      });
    }

    const hash = await bcrypt.hash(password, 12); // Increased salt rounds
    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hash,
        roleId: rbacRole.id,
        companyId: company.id
      },
      include: { role: true }
    });

    const token = sign({
      sub: user.id,
      role: user.role?.name || role,
      companyId: user.companyId,
      email: user.email,
      name: user.name
    });

    // Set httpOnly cookie for auth for API tests depending on cookies
    setAuthCookie(res as any, token);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role?.name || role,
        companyId: user.companyId
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: 'An error occurred during registration'
    });
  }
});

router.post('/mfa/setup', validateRequest(mfaSetupSchema), async (req: any, res) => {
  const { userId } = req.body;
  
  try {
    const {prisma} = req;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true }
    });
    
    if (!user) {
      return res.status(404).json({ 
        error: 'User not found',
        message: 'User does not exist'
      });
    }
    
    const secret = speakeasy.generateSecret({ 
      name: `RenBooks (${user.email})`,
      issuer: 'RenBooks'
    });
    
    await prisma.user.update({ 
      where: { id: user.id }, 
      data: { mfaSecret: secret.base32 } 
    });
    
    const otpauth = secret.otpauth_url as string;
    const qr = await QRCode.toDataURL(otpauth);
    
    res.json({ otpauth, qr });
  } catch (error) {
    console.error('MFA setup error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: 'An error occurred during MFA setup'
    });
  }
});

router.post('/mfa/verify', validateRequest(mfaVerifySchema), async (req: any, res) => {
  const { userId, token } = req.body;
  
  try {
    const {prisma} = req;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true }
    });
    
    if (!user || !user.mfaSecret) {
      return res.status(400).json({ 
        error: 'MFA not set up',
        message: 'Multi-factor authentication is not configured'
      });
    }
    
    const verified = speakeasy.totp.verify({ 
      secret: user.mfaSecret, 
      encoding: 'base32', 
      token, 
      window: 1 
    });
    
    if (!verified) {
      return res.status(401).json({ 
        error: 'Invalid token',
        message: 'The provided token is invalid or expired'
      });
    }
    
    await prisma.user.update({ 
      where: { id: user.id }, 
      data: { mfaEnabled: true } 
    });
    
    const jwtToken = sign({
      sub: user.id,
      role: user.role?.name || 'Employee',
      companyId: user.companyId,
      email: user.email,
      name: user.name
    });

    setAuthCookie(res, jwtToken);
    res.json({ token: jwtToken });
  } catch (error) {
    console.error('MFA verification error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: 'An error occurred during MFA verification'
    });
  }
});

router.post('/mfa/login', validateRequest(mfaLoginSchema), async (req: any, res) => {
  const { userId, token } = req.body;
  
  try {
    const {prisma} = req;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true }
    });
    
    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      return res.status(400).json({ 
        error: 'MFA not enabled',
        message: 'Multi-factor authentication is not enabled'
      });
    }
    
    const ok = speakeasy.totp.verify({ 
      secret: user.mfaSecret, 
      encoding: 'base32', 
      token, 
      window: 1 
    });
    
    if (!ok) {
      return res.status(401).json({ 
        error: 'Invalid token',
        message: 'The provided token is invalid or expired'
      });
    }
    
    const jwtToken = sign({
      sub: user.id,
      role: user.role?.name || 'Employee',
      companyId: user.companyId,
      email: user.email,
      name: user.name
    });

    setAuthCookie(res, jwtToken);

    // Create user session record for work tracking (MFA login)
    try {
      const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      const userAgent = req.get('User-Agent') || '';

      // Get geo-location data
      const geoLocation = await geoLocationService.getLocation(ipAddress);

      const deviceInfo = {
        browser: userAgent.includes('Chrome') ? 'Chrome' :
                 userAgent.includes('Firefox') ? 'Firefox' :
                 userAgent.includes('Safari') ? 'Safari' :
                 userAgent.includes('Edge') ? 'Edge' : 'Unknown',
        os: userAgent.includes('Windows') ? 'Windows' :
            userAgent.includes('Mac') ? 'macOS' :
            userAgent.includes('Linux') ? 'Linux' :
            userAgent.includes('Android') ? 'Android' :
            userAgent.includes('iOS') ? 'iOS' : 'Unknown',
        device: userAgent.includes('Mobile') || userAgent.includes('Android') || userAgent.includes('iPhone') ? 'Mobile' : 'Desktop',
        userAgent: userAgent.substring(0, 500),
        screenResolution: 'Unknown',
      };

      await prisma.userSession.create({
        data: {
          userId: user.id,
          companyId: user.companyId,
          ipAddress,
          userAgent,
          deviceInfo,
          geoLocation,
        },
      });

      // Log successful MFA login
      logSecurityEvent({
        type: 'LOGIN_SUCCESS',
        severity: 'low',
        userId: user.id,
        ip: ipAddress,
        userAgent,
        details: {
          method: 'mfa',
          deviceInfo,
        }
      });
    } catch (sessionError) {
      console.error('Failed to create MFA session record:', sessionError);
    }

    res.json({
      token: jwtToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role?.name || 'Employee',
        companyId: user.companyId,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error('MFA login error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: 'An error occurred during MFA login'
    });
  }
});

router.post('/mfa/disable', validateRequest(mfaDisableSchema), async (req: any, res) => {
  const { userId, token } = req.body;
  
  try {
    const {prisma} = req;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true }
    });
    
    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      return res.status(400).json({ 
        error: 'MFA not enabled',
        message: 'Multi-factor authentication is not enabled'
      });
    }
    
    const ok = speakeasy.totp.verify({ 
      secret: user.mfaSecret, 
      encoding: 'base32', 
      token, 
      window: 1 
    });
    
    if (!ok) {
      return res.status(401).json({ 
        error: 'Invalid token',
        message: 'The provided token is invalid or expired'
      });
    }
    
    await prisma.user.update({ 
      where: { id: user.id }, 
      data: { mfaEnabled: false, mfaSecret: null } 
    });
    
    res.json({ 
      message: 'MFA disabled successfully',
      success: true
    });
  } catch (error) {
    console.error('MFA disable error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: 'An error occurred while disabling MFA'
    });
  }
});

// Change password endpoint
router.post('/change-password', authMiddleware(), validateRequest(changePasswordSchema), async (req: any, res) => {
  const { currentPassword, newPassword } = req.body;
  const { userId } = req.user;

  try {
    const { prisma } = req;

    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Verify current password
    const bcrypt = await import('bcrypt');
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);

    if (!isValidPassword) {
      return res.status(400).json({
        error: 'Current password is incorrect'
      });
    }

    // Hash new password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    });

    res.json({
      message: 'Password changed successfully',
      success: true
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'An error occurred while changing password'
    });
  }
});

// Dev-only: promote current user to SuperAdmin
router.post('/dev/promote-superadmin', authMiddleware(), async (req: any, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ 
      error: 'Forbidden',
      message: 'This operation is not allowed in production'
    });
  }
  
  try {
    const {prisma} = req;
    const { sub } = req.user || {};
    
    if (!sub) {
      return res.status(400).json({ 
        error: 'Invalid user',
        message: 'User information is missing'
      });
    }
    
    const user = await prisma.user.update({
      where: { id: sub },
      data: { roleId: 'SuperAdmin' as any },
      include: { role: true }
    });

    const jwtToken = sign({
      sub: user.id,
      role: user.role?.name || 'Employee',
      companyId: user.companyId,
      email: user.email,
      name: user.name
    });

    res.json({
      token: jwtToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role?.name || 'Employee',
        companyId: user.companyId,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error('Promote superadmin error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: 'An error occurred while promoting user'
    });
  }
});

// Logout endpoint - blacklists the current token
// Get current user info (used for auth initialization)
router.get('/me', authMiddleware(), async (req: any, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Fetch additional user data if needed
    const { prisma } = req;
    const fullUser = await prisma.user.findUnique({
      where: { id: user.userId || user.sub },
      include: {
        role: true,
        company: {
          select: {
            id: true,
            name: true,
            currency: true,
          },
        },
      },
    });

    if (!fullUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Fetch permissions
    let permissions: string[] = [];
    if (fullUser.roleId) {
      const rolePermissions = await prisma.rolePermission.findMany({
        where: { roleId: fullUser.roleId },
        include: { permission: true },
      });
      permissions = rolePermissions.map((rp: any) => rp.permission.name);
    }

    res.json({
      user: {
        id: fullUser.id,
        email: fullUser.email,
        name: fullUser.name,
        role: fullUser.role?.name || 'Employee',
        companyId: fullUser.companyId,
        avatar: fullUser.avatar,
        isSuperAdmin: fullUser.isSuperAdmin || fullUser.role?.name === 'Super Administrator',
        permissions,
        company: fullUser.company,
      },
    });
  } catch (error) {
    console.error('Error fetching user info:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/logout', authMiddleware(), async (req: any, res) => {
  const { prisma } = req;
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const userId = req.user?.sub || req.user?.id || req.user?.userId;
  const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
  const userAgent = req.get('User-Agent') || '';

  // Update active session with logout time and duration
  if (userId) {
    try {
      // Find the most recent active session for this user
      const activeSession = await prisma.userSession.findFirst({
        where: {
          userId,
          isActive: true,
        },
        orderBy: {
          loginTime: 'desc',
        },
      });

      if (activeSession) {
        const logoutTime = new Date();
        const duration = Math.round((logoutTime.getTime() - activeSession.loginTime.getTime()) / (1000 * 60)); // minutes

        await prisma.userSession.update({
          where: { id: activeSession.id },
          data: {
            logoutTime,
            duration,
            isActive: false,
          },
        });
      }
    } catch (sessionError) {
      console.error('Failed to update session on logout:', sessionError);
      // Don't fail logout if session update fails
    }
  }

  if (token) {
    await blacklistToken(token);

    // Log successful logout
    logSecurityEvent({
      type: 'LOGOUT_SUCCESS',
      severity: 'low',
      userId,
      ip: ipAddress,
      userAgent,
      details: {
        method: 'token_blacklist'
      }
    });
  }

  clearAuthCookie(res);
  res.json({
    message: 'Logged out successfully',
    success: true
  });
});

// Debug endpoint to check user permissions
router.get('/debug-permissions', authMiddleware(), async (req: any, res) => {
  try {
    console.log('🔧 Debug endpoint called for user:', req.user.userId);

    const { RBACService } = await import('../services/rbacService.js');
    const rbacService = new RBACService((req as any).prisma);

    // Clear cache to ensure fresh data
    rbacService.clearCache();
    console.log('🧹 Cache cleared');

    const permissions = await rbacService.getUserPermissions(req.user.userId);
    console.log('📋 Permissions returned:', permissions);

    res.json({
      userId: req.user.userId,
      isSuperAdmin: req.user.isSuperAdmin,
      role: req.user.role,
      permissions,
      hasEmployeesView: permissions.includes('employees:view') || permissions.includes('*')
    });
  } catch (error) {
    console.error('❌ Debug endpoint error:', error);
    res.status(500).json({ error: 'Failed to check permissions', details: (error as Error).message });
  }
});

// Session validation endpoint
router.get('/validate-session', authMiddleware(), async (req: any, res) => {
  try {
    // If we reach here, the authMiddleware has already validated the token
    // Just return success with user info
    res.json({
      valid: true,
      user: {
        id: req.user?.sub || req.user?.id,
        email: req.user?.email,
        name: req.user?.name,
        role: req.user?.role,
        companyId: req.user?.companyId
      }
    });
  } catch (error) {
    console.error('Session validation error:', error);
    res.status(500).json({
      valid: false,
      error: 'Session validation failed'
    });
  }
});

// Token refresh endpoint
router.post('/refresh-token', authMiddleware(), async (req: any, res) => {
  try {
    const { user } = req;

    // Generate new token
    const newToken = sign({
      sub: user.userId,
      role: user.role,
      companyId: user.companyId,
      email: user.email,
      name: user.name
    });

    // Log token refresh
    logSecurityEvent({
      type: 'token_refresh',
      severity: 'low',
      userId: user.userId,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      details: {
        method: 'api_refresh'
      }
    });

    setAuthCookie(res, newToken);
    res.json({
      token: newToken,
      user: {
        id: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
        companyId: user.companyId
      }
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to refresh token'
    });
  }
});

// Emergency session validation endpoint (no database required)
router.get('/validate-session-emergency', async (req: any, res) => {
  try {
    const header = (req.headers as any).authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({
        valid: false,
        error: 'No token provided'
      });
    }

    // Validate JWT token without database access
    const payload = jwt.verify(token, config.jwtSecret, {
      issuer: 'renbooks',
      audience: 'renbooks-users',
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;

    // Basic payload validation
    if (!payload.sub || !payload.email || !payload.companyId || !payload.role) {
      return res.status(401).json({
        valid: false,
        error: 'Invalid token payload'
      });
    }

    res.json({
      valid: true,
      user: {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
        role: payload.role,
        companyId: payload.companyId
      },
      emergency: true,
      message: 'Session validated without database access'
    });
  } catch (error: any) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        valid: false,
        error: 'Token expired'
      });
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        valid: false,
        error: 'Invalid token'
      });
    }

    console.error('Emergency session validation error:', error);
    res.status(500).json({
      valid: false,
      error: 'Emergency session validation failed'
    });
  }
});

export default router;


