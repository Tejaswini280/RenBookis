import { PrismaClient } from '@prisma/client';
import { config } from './environment.js';

// Prisma client configuration with optimized connection pooling
const createPrismaClient = () => {
  const prisma = new PrismaClient({
    log: config.isDevelopment ? ['query', 'info', 'warn', 'error'] : ['warn', 'error'],
    datasources: {
      db: {
        url: config.databaseUrl,
      },
    },
  });

  // Configure connection pool settings
  // Note: Prisma uses the DATABASE_URL connection string for pool configuration
  // The pool settings are configured via the connection string parameters

  return prisma;
};

// Create singleton instance
export const prisma = createPrismaClient();

// Health check function
export const checkDatabaseHealth = async (): Promise<boolean> => {
  try {
    // Use a simple model query to test database connection
    await prisma.company.count();
    console.log('Database health check passed');
    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
};

// Connection pool monitoring
export const getConnectionInfo = async () => {
  try {
    const result = await prisma.$queryRaw`
      SELECT
        count(*) as active_connections,
        state,
        query_start,
        state_change,
        client_addr,
        client_port
      FROM pg_stat_activity
      WHERE datname = current_database()
      GROUP BY state, query_start, state_change, client_addr, client_port
      ORDER BY query_start DESC
      LIMIT 10
    `;

    return result;
  } catch (error) {
    console.error('Failed to get connection info:', error);
    return null;
  }
};

// Graceful shutdown
export const disconnectPrisma = async (): Promise<void> => {
  try {
    await prisma.$disconnect();
    console.log('Database connection closed gracefully');
  } catch (error) {
    console.error('Error disconnecting from database:', error);
    throw error;
  }
};

// Handle process termination
process.on('SIGTERM', disconnectPrisma);
process.on('SIGINT', disconnectPrisma);

export default prisma;
