import 'dotenv/config';
// Initialize OpenTelemetry (no-op unless OTEL_ENABLED=true)
import './observability/otel.js';
import { loadSecretsFromAWSIfConfigured } from './config/secrets.js';
import { config } from './config/environment.js';
import { httpServer } from './server.js';
import { app } from './app.js';
import { registerRoutes } from './routes/index.js';
import { prisma } from './config/database.js';
import { io } from './server.js';
import {
  errorHandler,
  notFoundHandler,
  createGracefulShutdownHandler,
  logError
} from './utils/errors.js';

// Initialize configurations
await loadSecretsFromAWSIfConfigured().catch(() => {
  // Ignore AWS secrets loading errors in development
});

// ===========================================
// GRACEFUL SHUTDOWN HANDLING
// ===========================================

const gracefulShutdownHandler = createGracefulShutdownHandler(httpServer);

process.on('SIGTERM', gracefulShutdownHandler);
process.on('SIGINT', gracefulShutdownHandler);

// Handle uncaught exceptions and unhandled rejections
process.on('uncaughtException', (error: Error) => {
  logError(error, { type: 'uncaughtException' });
  if (process.env.VITEST_WORKER_ID == null && process.env.NODE_ENV !== 'test') {
    process.exit(1);
  }
});

process.on('unhandledRejection', (reason: any, promise: any) => {
  logError(new Error(`Unhandled Rejection at: ${promise}, reason: ${reason}`), {
    type: 'unhandledRejection',
    promise: String(promise),
    reason: String(reason)
  });
  if (process.env.VITEST_WORKER_ID == null && process.env.NODE_ENV !== 'test') {
    process.exit(1);
  }
});

// ===========================================
// MIDDLEWARE TO ATTACH PRISMA AND IO TO REQUEST
// ===========================================

app.use((req: any, res, next) => {
  req.prisma = prisma;
  req.io = io;
  next();
});

// ===========================================
// REGISTER ROUTES
// ===========================================

registerRoutes(app);

// ===========================================
// ERROR HANDLING MIDDLEWARE
// ===========================================

// 404 handler - must be before error handler
app.use(notFoundHandler);

// Global error handler - must be last
app.use(errorHandler);

// ===========================================
// SERVICE INITIALIZATION
// ===========================================

// Initialize notification service
import { NotificationService } from './services/notificationService.js';
await NotificationService.initialize().catch((error) => {
  console.warn('Failed to initialize notification service:', error);
});

// Initialize AI services for SuperAdmin
const { initializeAIServices } = await import('./routes/superadmin.js');
initializeAIServices(prisma, io);

// ===========================================
// START SERVER
// ===========================================

const { port } = config;
/* eslint-disable no-console */
httpServer.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
  console.log(`🌍 Environment: ${config.environment}`);
  console.log(`🤖 AI services initialized for SuperAdmin`);
  console.log(`📊 Health check available at: http://localhost:${port}/api/health`);
});
/* eslint-enable no-console */

// Seeding is now disabled on startup - use manual seeding scripts instead
/* eslint-disable no-console */
console.log('ℹ️  Seeding disabled on startup. Use manual seeding scripts when needed.');
/* eslint-enable no-console */

// Export app for integration tests
export { app };
