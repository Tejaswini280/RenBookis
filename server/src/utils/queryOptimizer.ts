import { PrismaClient } from '@prisma/client';

interface QueryMetrics {
  query: string;
  duration: number;
  timestamp: Date;
  resultCount?: number;
  slowQuery: boolean;
}

interface QueryOptimization {
  table: string;
  recommendation: string;
  impact: 'high' | 'medium' | 'low';
  sql: string;
}

export class QueryOptimizer {
  private prisma: PrismaClient;
  private metrics: QueryMetrics[] = [];
  private readonly SLOW_QUERY_THRESHOLD = 1000; // 1 second

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Monitor query performance
   */
  async monitorQuery<T>(
    operation: () => Promise<T>,
    queryDescription: string
  ): Promise<T> {
    const startTime = Date.now();

    try {
      const result = await operation();
      const duration = Date.now() - startTime;

      const metrics: QueryMetrics = {
        query: queryDescription,
        duration,
        timestamp: new Date(),
        slowQuery: duration > this.SLOW_QUERY_THRESHOLD
      };

      // Add result count if it's an array
      if (Array.isArray(result)) {
        metrics.resultCount = result.length;
      }

      this.metrics.push(metrics);

      // Log slow queries
      if (metrics.slowQuery) {
        console.warn(`🐌 Slow query detected: ${queryDescription} took ${duration}ms`);
      }

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`❌ Query failed: ${queryDescription} after ${duration}ms`, error);
      throw error;
    }
  }

  /**
   * Get query performance metrics
   */
  getMetrics(timeframeMinutes: number = 60): QueryMetrics[] {
    const cutoff = new Date(Date.now() - timeframeMinutes * 60 * 1000);
    return this.metrics.filter(m => m.timestamp > cutoff);
  }

  /**
   * Get slow query statistics
   */
  getSlowQueryStats(): {
    totalQueries: number;
    slowQueries: number;
    avgDuration: number;
    slowestQuery: QueryMetrics | null;
  } {
    const recentMetrics = this.getMetrics();

    if (recentMetrics.length === 0) {
      return {
        totalQueries: 0,
        slowQueries: 0,
        avgDuration: 0,
        slowestQuery: null
      };
    }

    const slowQueries = recentMetrics.filter(m => m.slowQuery);
    const avgDuration = recentMetrics.reduce((sum, m) => sum + m.duration, 0) / recentMetrics.length;
    const slowestQuery = recentMetrics.reduce((slowest, current) =>
      current.duration > slowest.duration ? current : slowest
    );

    return {
      totalQueries: recentMetrics.length,
      slowQueries: slowQueries.length,
      avgDuration,
      slowestQuery
    };
  }

  /**
   * Analyze and provide optimization recommendations
   */
  async analyzeOptimizations(): Promise<QueryOptimization[]> {
    const recommendations: QueryOptimization[] = [];

    try {
      // Check for missing indexes on frequently queried columns
      const expenseStats = await this.prisma.$queryRaw`
        SELECT
          COUNT(*) as total_expenses,
          COUNT(DISTINCT company_id) as companies_count,
          AVG(EXTRACT(EPOCH FROM (NOW() - created_at))) / 86400 as avg_age_days
        FROM "Expense"
      `;

      // Check for large tables that might benefit from partitioning
      const largeTables = await this.prisma.$queryRaw`
        SELECT
          schemaname,
          tablename,
          pg_total_relation_size(schemaname||'.'||tablename) as size_bytes
        FROM pg_tables
        WHERE schemaname = 'public'
        AND pg_total_relation_size(schemaname||'.'||tablename) > 100000000 -- 100MB
        ORDER BY size_bytes DESC
      `;

      // Check for tables with high dead tuple ratio
      const bloatedTables = await this.prisma.$queryRaw`
        SELECT
          schemaname,
          tablename,
          n_dead_tup,
          n_live_tup,
          CASE
            WHEN n_live_tup = 0 THEN 0
            ELSE round((n_dead_tup::float / (n_live_tup + n_dead_tup)) * 100, 2)
          END as bloat_ratio
        FROM pg_stat_user_tables
        WHERE n_dead_tup > 1000
        AND (n_live_tup + n_dead_tup) > 10000
        ORDER BY bloat_ratio DESC
        LIMIT 5
      `;

      // Generate recommendations based on analysis
      if (Array.isArray(expenseStats) && expenseStats[0] && (expenseStats[0] as any).total_expenses > 10000) {
        recommendations.push({
          table: 'Expense',
          recommendation: 'Consider table partitioning by date for better query performance',
          impact: 'high',
          sql: `
            -- Create partitioned table by month
            CREATE TABLE "Expense_2024_01" PARTITION OF "Expense"
              FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
          `
        });
      }

      if (Array.isArray(largeTables) && largeTables.length > 0) {
        recommendations.push({
          table: 'Multiple Tables',
          recommendation: 'Large tables detected - consider archiving old data or partitioning',
          impact: 'high',
          sql: '-- Review and archive old data to reduce table sizes'
        });
      }

      if (Array.isArray(bloatedTables) && bloatedTables.length > 0) {
        const highBloatTables = bloatedTables.filter((table: any) => table.bloat_ratio > 20);
        if (highBloatTables.length > 0) {
          recommendations.push({
            table: 'Multiple Tables',
            recommendation: 'High table bloat detected - run VACUUM FULL during maintenance window',
            impact: 'medium',
            sql: 'VACUUM FULL ANALYZE;'
          });
        }
      }

      // Add standard optimization recommendations
      recommendations.push(
        {
          table: 'General',
          recommendation: 'Ensure connection pooling is configured properly',
          impact: 'high',
          sql: '-- Set connection_limit=20 in DATABASE_URL'
        },
        {
          table: 'Cache',
          recommendation: 'Implement Redis caching for frequently accessed data',
          impact: 'high',
          sql: '-- Configure Redis cache with appropriate TTL values'
        },
        {
          table: 'Queries',
          recommendation: 'Use EXPLAIN ANALYZE to identify slow queries and missing indexes',
          impact: 'medium',
          sql: 'EXPLAIN ANALYZE SELECT * FROM "Expense" WHERE company_id = $1;'
        }
      );

    } catch (error) {
      console.error('Error analyzing database optimizations:', error);
    }

    return recommendations;
  }

  /**
   * Optimize expense queries with proper indexes and query patterns
   */
  async optimizeExpenseQueries(companyId: string, filters: any = {}) {
    const startTime = Date.now();

    // Build optimized query with proper indexes
    const where: any = { companyId };

    if (filters.status) where.status = filters.status;
    if (filters.category) where.category = filters.category;
    if (filters.employeeId) where.employeeId = filters.employeeId;
    if (filters.dateFrom || filters.dateTo) {
      where.date = {};
      if (filters.dateFrom) where.date.gte = new Date(filters.dateFrom);
      if (filters.dateTo) where.date.lte = new Date(filters.dateTo);
    }

    // Use select to avoid loading unnecessary fields
    const expenses = await this.prisma.expense.findMany({
      where,
      select: {
        id: true,
        amount: true,
        category: true,
        description: true,
        date: true,
        status: true,
        employee: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: filters.sortBy ? { [filters.sortBy]: filters.sortOrder || 'desc' } : { createdAt: 'desc' },
      take: Math.min(filters.limit || 50, 500), // Reasonable limits
      skip: filters.offset || 0
    });

    const duration = Date.now() - startTime;

    // Log query performance
    if (duration > this.SLOW_QUERY_THRESHOLD) {
      console.warn(`🐌 Optimized expense query took ${duration}ms for ${expenses.length} results`);
    }

    return expenses;
  }

  /**
   * Get database health metrics
   */
  async getDatabaseHealth(): Promise<{
    connectionCount: number;
    activeConnections: number;
    cacheHitRatio?: number;
    slowQueriesCount: number;
    averageQueryTime: number;
  }> {
    try {
      // Get connection information
      const connectionInfo = await this.prisma.$queryRaw`
        SELECT
          count(*) as total_connections,
          count(*) filter (where state = 'active') as active_connections
        FROM pg_stat_activity
        WHERE datname = current_database()
      `;

      const stats = this.getSlowQueryStats();

      return {
        connectionCount: Array.isArray(connectionInfo) && connectionInfo[0]
          ? (connectionInfo[0] as any).total_connections || 0
          : 0,
        activeConnections: Array.isArray(connectionInfo) && connectionInfo[0]
          ? (connectionInfo[0] as any).active_connections || 0
          : 0,
        slowQueriesCount: stats.slowQueries,
        averageQueryTime: Math.round(stats.avgDuration),
        cacheHitRatio: undefined // Would need Redis stats for this
      };
    } catch (error) {
      console.error('Error getting database health:', error);
      return {
        connectionCount: 0,
        activeConnections: 0,
        slowQueriesCount: 0,
        averageQueryTime: 0
      };
    }
  }

  /**
   * Clear old metrics to prevent memory leaks
   */
  clearOldMetrics(maxAgeMinutes: number = 60) {
    const cutoff = new Date(Date.now() - maxAgeMinutes * 60 * 1000);
    this.metrics = this.metrics.filter(m => m.timestamp > cutoff);
  }
}

// Export singleton instance
let queryOptimizer: QueryOptimizer | null = null;

export const getQueryOptimizer = (prisma: PrismaClient): QueryOptimizer => {
  if (!queryOptimizer) {
    queryOptimizer = new QueryOptimizer(prisma);
  }
  return queryOptimizer;
};
