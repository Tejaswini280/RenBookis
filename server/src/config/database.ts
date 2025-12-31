import { PrismaClient } from '@prisma/client';
import { config } from './environment.js';
import { checkDatabaseHealth, getConnectionInfo } from './prisma.js';

// Initialize Prisma client with optimized connection pooling
const prisma = new PrismaClient({
  log: config.isDevelopment ? ['query', 'error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: config.databaseUrl,
    },
  },
});

// Test database connection on startup with improved health check
checkDatabaseHealth()
  .then((isHealthy: boolean) => {
    if (isHealthy) {
      console.log('✅ Database connected successfully with optimized connection pooling');
      console.log(`🔧 Connection pool configured for ${config.environment} environment`);
      console.log(`📊 Max connections: ${config.database.connectionLimit}`);
    } else {
      console.error('❌ Database health check failed');
    }
  })
  .catch((error: unknown) => {
    console.error('❌ Database connection failed on startup:', error);
    // Don't exit in development, but log the issue
    if (config.isProduction) {
      console.error('🚨 Production environment: exiting due to database connection failure');
      process.exit(1);
    }
  });

export { prisma };
