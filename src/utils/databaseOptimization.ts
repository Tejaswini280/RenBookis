import { api } from './api';

export interface DatabaseIndex {
  table: string;
  columns: string[];
  name: string;
  type: 'btree' | 'hash' | 'gin' | 'gist' | 'spgist' | 'brin' | 'bitmap';
  unique?: boolean;
  where?: string;
  concurrently?: boolean;
}

export interface QueryPerformance {
  query: string;
  executionTime: number;
  rowsAffected: number;
  timestamp: Date;
  slowQuery: boolean;
}

export interface DatabaseMetrics {
  connections: {
    active: number;
    idle: number;
    total: number;
    waiting: number;
  };
  performance: {
    cacheHitRatio: number;
    averageQueryTime: number;
    slowQueriesCount: number;
    deadlocksCount: number;
  };
  storage: {
    totalSize: number;
    tableSizes: Record<string, number>;
    indexSizes: Record<string, number>;
  };
  tables: {
    name: string;
    rowCount: number;
    lastVacuum: Date | null;
    lastAnalyze: Date | null;
    bloatPercentage: number;
  }[];
}

export class DatabaseOptimizer {
  private static instance: DatabaseOptimizer;
  private indexes: DatabaseIndex[] = [];
  private queryMetrics: QueryPerformance[] = [];
  private monitoringInterval: NodeJS.Timeout | null = null;

  private constructor() {
    this.initializeRecommendedIndexes();
    this.startMonitoring();
  }

  static getInstance(): DatabaseOptimizer {
    if (!DatabaseOptimizer.instance) {
      DatabaseOptimizer.instance = new DatabaseOptimizer();
    }
    return DatabaseOptimizer.instance;
  }

  private initializeRecommendedIndexes() {
    // Expense table indexes
    this.addIndex({
      table: 'expenses',
      columns: ['user_id', 'date'],
      name: 'idx_expenses_user_date',
      type: 'btree'
    });

    this.addIndex({
      table: 'expenses',
      columns: ['status', 'created_at'],
      name: 'idx_expenses_status_created',
      type: 'btree'
    });

    this.addIndex({
      table: 'expenses',
      columns: ['category', 'amount'],
      name: 'idx_expenses_category_amount',
      type: 'btree'
    });

    // User table indexes
    this.addIndex({
      table: 'users',
      columns: ['email'],
      name: 'idx_users_email',
      type: 'btree',
      unique: true
    });

    this.addIndex({
      table: 'users',
      columns: ['role', 'created_at'],
      name: 'idx_users_role_created',
      type: 'btree'
    });

    // Company table indexes
    this.addIndex({
      table: 'companies',
      columns: ['name'],
      name: 'idx_companies_name',
      type: 'btree'
    });

    // Audit log indexes
    this.addIndex({
      table: 'audit_logs',
      columns: ['entity_type', 'entity_id', 'created_at'],
      name: 'idx_audit_logs_entity',
      type: 'btree'
    });

    // Partial indexes for active records
    this.addIndex({
      table: 'users',
      columns: ['last_login_at'],
      name: 'idx_users_active_last_login',
      type: 'btree',
      where: 'last_login_at > NOW() - INTERVAL \'30 days\''
    });

    // JSON/JSONB indexes for metadata
    this.addIndex({
      table: 'expenses',
      columns: ['metadata'],
      name: 'idx_expenses_metadata_gin',
      type: 'gin',
      where: 'metadata IS NOT NULL'
    });
  }

  private addIndex(index: DatabaseIndex) {
    this.indexes.push(index);
  }

  private startMonitoring() {
    // Monitor database performance every 5 minutes
    this.monitoringInterval = setInterval(() => {
      this.collectMetrics();
    }, 5 * 60 * 1000);

    // Initial collection
    this.collectMetrics();
  }

  private async collectMetrics() {
    try {
      const response = await api.get('/admin/database/metrics');
      const metrics: DatabaseMetrics = response.data;

      // Analyze metrics and generate recommendations
      this.analyzeMetrics(metrics);

      // Check for slow queries
      this.identifySlowQueries(metrics);

      // Monitor table bloat
      this.checkTableBloat(metrics);
    } catch (error) {
      console.warn('Failed to collect database metrics:', error);
    }
  }

  private analyzeMetrics(metrics: DatabaseMetrics) {
    const recommendations: string[] = [];

    // Cache hit ratio should be > 0.99
    if (metrics.performance.cacheHitRatio < 0.99) {
      recommendations.push('Cache hit ratio is low. Consider increasing shared_buffers or improving query patterns.');
    }

    // Average query time should be < 100ms
    if (metrics.performance.averageQueryTime > 100) {
      recommendations.push('Average query time is high. Review slow queries and consider adding indexes.');
    }

    // Monitor connection usage
    const connectionUsage = metrics.connections.active / metrics.connections.total;
    if (connectionUsage > 0.8) {
      recommendations.push('High connection usage detected. Consider increasing max_connections or implementing connection pooling.');
    }

    // Check for deadlocks
    if (metrics.performance.deadlocksCount > 0) {
      recommendations.push(`${metrics.performance.deadlocksCount} deadlocks detected in the last monitoring period. Review transaction patterns.`);
    }

    if (recommendations.length > 0) {
      console.warn('🗄️ Database Performance Recommendations:', recommendations);
    }
  }

  private identifySlowQueries(metrics: DatabaseMetrics) {
    if (metrics.performance.slowQueriesCount > 0) {
      console.warn(`🐌 ${metrics.performance.slowQueriesCount} slow queries detected. Check query logs for optimization opportunities.`);
    }
  }

  private checkTableBloat(metrics: DatabaseMetrics) {
    const bloatedTables = metrics.tables.filter(table => table.bloatPercentage > 20);

    if (bloatedTables.length > 0) {
      console.warn('📊 Tables with high bloat detected:', bloatedTables.map(t => `${t.name}: ${t.bloatPercentage.toFixed(1)}%`));
    }
  }

  // Index management
  async createIndexes() {
    const results: { index: string; success: boolean; error?: string }[] = [];

    for (const index of this.indexes) {
      try {
        const indexDef = this.generateIndexSQL(index);
        await api.post('/admin/database/create-index', { sql: indexDef });
        results.push({ index: index.name, success: true });
      } catch (error: any) {
        results.push({ index: index.name, success: false, error: error.message });
      }
    }

    return results;
  }

  async analyzeIndexUsage() {
    try {
      const response = await api.get('/admin/database/index-usage');
      return response.data;
    } catch (error) {
      console.error('Failed to analyze index usage:', error);
      return null;
    }
  }

  async removeUnusedIndexes() {
    try {
      const usage = await this.analyzeIndexUsage();
      const unusedIndexes = usage?.filter((idx: any) => idx.usage_count === 0) || [];

      for (const index of unusedIndexes) {
        await api.post('/admin/database/drop-index', { indexName: index.index_name });
      }

      return unusedIndexes.length;
    } catch (error) {
      console.error('Failed to remove unused indexes:', error);
      return 0;
    }
  }

  private generateIndexSQL(index: DatabaseIndex): string {
    const concurrently = index.concurrently ? 'CONCURRENTLY' : '';
    const unique = index.unique ? 'UNIQUE' : '';
    const where = index.where ? `WHERE ${index.where}` : '';

    return `CREATE ${unique} INDEX ${concurrently} ${index.name} ON ${index.table} USING ${index.type} (${index.columns.join(', ')}) ${where};`.trim();
  }

  // Query optimization
  async analyzeQuery(query: string): Promise<any> {
    try {
      const response = await api.post('/admin/database/analyze-query', { query });
      return response.data;
    } catch (error) {
      console.error('Failed to analyze query:', error);
      return null;
    }
  }

  async getQueryPlan(query: string): Promise<any> {
    try {
      const response = await api.post('/admin/database/explain-query', { query });
      return response.data;
    } catch (error) {
      console.error('Failed to get query plan:', error);
      return null;
    }
  }

  // Table maintenance
  async vacuumTables() {
    try {
      const response = await api.post('/admin/database/vacuum');
      return response.data;
    } catch (error) {
      console.error('Failed to vacuum tables:', error);
      return null;
    }
  }

  async analyzeTables() {
    try {
      const response = await api.post('/admin/database/analyze');
      return response.data;
    } catch (error) {
      console.error('Failed to analyze tables:', error);
      return null;
    }
  }

  async reindexTables() {
    try {
      const response = await api.post('/admin/database/reindex');
      return response.data;
    } catch (error) {
      console.error('Failed to reindex tables:', error);
      return null;
    }
  }

  // Backup and recovery
  async createBackup(options: {
    type: 'full' | 'incremental' | 'schema-only';
    compress?: boolean;
    includeData?: boolean;
  } = { type: 'full' }) {
    try {
      const response = await api.post('/admin/database/backup', options);
      return response.data;
    } catch (error) {
      console.error('Failed to create backup:', error);
      return null;
    }
  }

  async listBackups() {
    try {
      const response = await api.get('/admin/database/backups');
      return response.data;
    } catch (error) {
      console.error('Failed to list backups:', error);
      return [];
    }
  }

  async restoreBackup(backupId: string, options: {
    dropExisting?: boolean;
    createRoles?: boolean;
  } = {}) {
    try {
      const response = await api.post(`/admin/database/restore/${backupId}`, options);
      return response.data;
    } catch (error) {
      console.error('Failed to restore backup:', error);
      return null;
    }
  }

  // Data retention and archival
  async setupDataRetentionPolicy(table: string, policy: {
    retentionPeriod: string; // e.g., '1 year', '30 days'
    archiveTable?: string;
    deleteOldData?: boolean;
  }) {
    try {
      const response = await api.post('/admin/database/retention-policy', {
        table,
        ...policy
      });
      return response.data;
    } catch (error) {
      console.error('Failed to setup retention policy:', error);
      return null;
    }
  }

  async archiveOldData(table: string, olderThan: string) {
    try {
      const response = await api.post('/admin/database/archive', {
        table,
        olderThan
      });
      return response.data;
    } catch (error) {
      console.error('Failed to archive old data:', error);
      return null;
    }
  }

  async getDataRetentionStatus() {
    try {
      const response = await api.get('/admin/database/retention-status');
      return response.data;
    } catch (error) {
      console.error('Failed to get retention status:', error);
      return null;
    }
  }

  // Audit trail implementation
  async setupAuditTrail(table: string) {
    try {
      // Create audit table
      const auditTable = `${table}_audit`;
      const createAuditTableSQL = `
        CREATE TABLE IF NOT EXISTS ${auditTable} (
          id SERIAL PRIMARY KEY,
          ${table}_id INTEGER REFERENCES ${table}(id),
          operation VARCHAR(10) NOT NULL,
          old_data JSONB,
          new_data JSONB,
          changed_by INTEGER REFERENCES users(id),
          changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          client_ip INET,
          user_agent TEXT
        );
      `;

      // Create audit trigger function
      const createAuditFunctionSQL = `
        CREATE OR REPLACE FUNCTION audit_${table}() RETURNS TRIGGER AS $$
        BEGIN
          IF TG_OP = 'DELETE' THEN
            INSERT INTO ${auditTable} (${table}_id, operation, old_data, changed_by)
            VALUES (OLD.id, TG_OP, row_to_json(OLD), current_setting('app.current_user_id', true)::integer);
            RETURN OLD;
          ELSIF TG_OP = 'UPDATE' THEN
            INSERT INTO ${auditTable} (${table}_id, operation, old_data, new_data, changed_by)
            VALUES (OLD.id, TG_OP, row_to_json(OLD), row_to_json(NEW), current_setting('app.current_user_id', true)::integer);
            RETURN NEW;
          ELSIF TG_OP = 'INSERT' THEN
            INSERT INTO ${auditTable} (${table}_id, operation, new_data, changed_by)
            VALUES (NEW.id, TG_OP, row_to_json(NEW), current_setting('app.current_user_id', true)::integer);
            RETURN NEW;
          END IF;
          RETURN NULL;
        END;
        $$ LANGUAGE plpgsql;
      `;

      // Create trigger
      const createTriggerSQL = `
        DROP TRIGGER IF EXISTS audit_trigger ON ${table};
        CREATE TRIGGER audit_trigger
          AFTER INSERT OR UPDATE OR DELETE ON ${table}
          FOR EACH ROW EXECUTE FUNCTION audit_${table}();
      `;

      await api.post('/admin/database/execute-sql', {
        sql: [createAuditTableSQL, createAuditFunctionSQL, createTriggerSQL].join('\n')
      });

      return { success: true, auditTable };
    } catch (error) {
      console.error('Failed to setup audit trail:', error);
      return { success: false, error };
    }
  }

  async getAuditTrail(table: string, recordId: number, limit = 50) {
    try {
      const response = await api.get(`/admin/database/audit/${table}/${recordId}`, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to get audit trail:', error);
      return [];
    }
  }

  // Performance monitoring
  async getPerformanceReport() {
    try {
      const response = await api.get('/admin/database/performance-report');
      return response.data;
    } catch (error) {
      console.error('Failed to get performance report:', error);
      return null;
    }
  }

  // Cleanup
  destroy() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }
}

// React hooks for database optimization
export const useDatabaseOptimization = () => {
  const optimizer = DatabaseOptimizer.getInstance();

  return {
    createIndexes: () => optimizer.createIndexes(),
    analyzeIndexUsage: () => optimizer.analyzeIndexUsage(),
    removeUnusedIndexes: () => optimizer.removeUnusedIndexes(),
    analyzeQuery: (query: string) => optimizer.analyzeQuery(query),
    getQueryPlan: (query: string) => optimizer.getQueryPlan(query),
    vacuumTables: () => optimizer.vacuumTables(),
    analyzeTables: () => optimizer.analyzeTables(),
    reindexTables: () => optimizer.reindexTables(),
    createBackup: (options?: any) => optimizer.createBackup(options),
    listBackups: () => optimizer.listBackups(),
    restoreBackup: (backupId: string, options?: any) => optimizer.restoreBackup(backupId, options),
    setupDataRetentionPolicy: (table: string, policy: any) => optimizer.setupDataRetentionPolicy(table, policy),
    archiveOldData: (table: string, olderThan: string) => optimizer.archiveOldData(table, olderThan),
    getDataRetentionStatus: () => optimizer.getDataRetentionStatus(),
    setupAuditTrail: (table: string) => optimizer.setupAuditTrail(table),
    getAuditTrail: (table: string, recordId: number, limit?: number) => optimizer.getAuditTrail(table, recordId, limit),
    getPerformanceReport: () => optimizer.getPerformanceReport()
  };
};

// Database Health Dashboard Component
export const DatabaseHealthDashboard = () => {
  const [metrics, setMetrics] = React.useState<DatabaseMetrics | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const response = await api.get('/admin/database/metrics');
        setMetrics(response.data);
      } catch (error) {
        console.error('Failed to fetch database metrics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
    const interval = setInterval(fetchMetrics, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div>Loading database health metrics...</div>;
  }

  if (!metrics) {
    return <div>Failed to load database health metrics</div>;
  }

  const formatBytes = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Active Connections</h3>
          <div className="text-2xl font-bold text-blue-600">{metrics.connections.active}</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Idle Connections</h3>
          <div className="text-2xl font-bold text-green-600">{metrics.connections.idle}</div>
        </div>

        <div className="text-sm font-medium text-gray-500">Cache Hit Ratio</h3>
          <div className="text-2xl font-bold text-purple-600">
            {(metrics.performance.cacheHitRatio * 100).toFixed(1)}%
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Avg Query Time</h3>
          <div className="text-2xl font-bold text-orange-600">
            {metrics.performance.averageQueryTime.toFixed(0)}ms
          </div>
        </div>
      </div>

      {/* Storage Usage */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium mb-4">Storage Usage</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-sm text-gray-500">Total Database Size</div>
            <div className="text-xl font-semibold">{formatBytes(metrics.storage.totalSize)}</div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Largest Table</div>
            <div className="text-xl font-semibold">
              {Object.entries(metrics.storage.tableSizes).reduce((a, b) =>
                metrics.storage.tableSizes[a[0]] > metrics.storage.tableSizes[b[0]] ? a : b
              )[0]}
            </div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Total Indexes Size</div>
            <div className="text-xl font-semibold">
              {formatBytes(Object.values(metrics.storage.indexSizes).reduce((a, b) => a + b, 0))}
            </div>
          </div>
        </div>
      </div>

      {/* Table Health */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium mb-4">Table Health</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Table</th>
                <th className="text-left py-2">Rows</th>
                <th className="text-left py-2">Bloat</th>
                <th className="text-left py-2">Last Vacuum</th>
                <th className="text-left py-2">Last Analyze</th>
              </tr>
            </thead>
            <tbody>
              {metrics.tables.map(table => (
                <tr key={table.name} className="border-b">
                  <td className="py-2 font-medium">{table.name}</td>
                  <td className="py-2">{table.rowCount.toLocaleString()}</td>
                  <td className="py-2">
                    <span className={`px-2 py-1 rounded text-xs ${
                      table.bloatPercentage > 30 ? 'bg-red-100 text-red-800' :
                      table.bloatPercentage > 20 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {table.bloatPercentage.toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-2 text-sm">
                    {table.lastVacuum ? new Date(table.lastVacuum).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="py-2 text-sm">
                    {table.lastAnalyze ? new Date(table.lastAnalyze).toLocaleDateString() : 'Never'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Import React for the dashboard component
import React from 'react';
