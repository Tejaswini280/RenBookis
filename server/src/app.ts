import express, { Request, Response, NextFunction, Router } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { config } from './config/environment.js';
import {
  securityMiddleware,
  cspMiddleware,
  corsOptions,
  sanitizeInput,
  performanceMonitor,
  queryMonitor,
  healthCheckHandler,
  apiVersioning,
  compressionHandler,
  requestSizeLimit,
  auditLog,
  authRateLimit,
  createRateLimit,
  errorBoundary,
  cspViolationHandler,
} from './middleware/security.js';
import { cache, CACHE_TTL } from './middleware/cache.js';
import { convertPrismaError } from './utils/errors.js';

const app = express();

// ===========================================
// BASIC MIDDLEWARE SETUP
// ===========================================

// API versioning
app.use('/api', apiVersioning);

// Performance monitoring
app.use(performanceMonitor);
app.use(queryMonitor);

// Security middleware - Apply in order of importance
app.use(securityMiddleware.securityHeaders);
app.use(cspMiddleware);
app.use(cors(corsOptions));

// Health check endpoint (after CORS middleware)
app.get('/health', healthCheckHandler);

// Request size limit
app.use(requestSizeLimit('10mb'));

// Cookie parser
app.use(cookieParser());

// CSRF protection setup
app.use(securityMiddleware.csrfTokenSetter);

// Compression
app.use(compression({
  level: 6,
  threshold: 1024,
  filter: (req: Request, res: Response) => {
    const contentType = res.get('Content-Type');
    if (contentType && (
      contentType.includes('image/') ||
      contentType.includes('video/') ||
      contentType.includes('audio/') ||
      contentType.includes('application/pdf')
    )) {
      return false;
    }
    return compression.filter(req, res);
  }
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));

// Static file serving for uploads
const uploadsDir = path.resolve(process.cwd(), 'uploads');
try {
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
} catch {
  // Ignore directory creation errors
}

app.use('/uploads', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS, HEAD');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.header('Access-Control-Expose-Headers', 'Content-Length, Content-Type');
  res.header('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }

  if (req.path.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) {
    res.header('Content-Type', 'image/*');
    res.header('Cache-Control', 'public, max-age=31536000');
  }

  next();
}, express.static(uploadsDir));

// ===========================================
// CACHING MIDDLEWARE
// ===========================================

// Cache analytics endpoints
app.use('/api/analytics', cache({
  ttl: CACHE_TTL.MEDIUM,
  condition: (req) => req.method === 'GET'
}));

// Cache notifications
app.use('/api/notifications', cache({
  ttl: CACHE_TTL.SHORT,
  condition: (req) => req.method === 'GET'
}));

// Cache search results
app.use('/api/search', cache({
  ttl: CACHE_TTL.SHORT,
  condition: (req) => req.method === 'GET'
}));

// ===========================================
// RATE LIMITING
// ===========================================

app.use('/auth', authRateLimit);
app.use('/api', createRateLimit(15 * 60 * 1000, (config.isDevelopment || config.environment === 'staging') ? 1000 : 100));
app.use('/files/upload', createRateLimit(15 * 60 * 1000, (config.isDevelopment || config.environment === 'staging') ? 100 : 10));

// ===========================================
// INPUT SANITIZATION & VALIDATION
// ===========================================

app.use(sanitizeInput);
app.use(auditLog);

// ===========================================
// ERROR HANDLING
// ===========================================

// CSRF protection for mutating routes
app.use(securityMiddleware.csrfProtection);

// Minimal error reporting endpoint
app.post('/api/monitoring/error', (req: Request, res: Response) => {
  try {
    const payload = req.body as { message?: string; stack?: string; componentStack?: string } || {};
    console.error('FE_ERROR:', JSON.stringify({
      ts: new Date().toISOString(),
      message: payload.message,
      stack: payload.stack,
      componentStack: payload.componentStack,
      userAgent: req.headers['user-agent'],
      url: req.headers.referer || '',
    }));
  } catch {
    // Ignore logging errors
  }
  res.json({ ok: true });
});

// CSP violation reporting
app.post('/api/security/csp-report', cspViolationHandler);

// Export the configured Express app
export { app };
