-- Database Performance Optimization Script
-- Execute these queries to optimize database performance

-- 1. Analyze current query performance (run EXPLAIN ANALYZE on your queries)
-- 2. Add composite indexes for common query patterns
-- 3. Optimize connection pooling settings
-- 4. Add query result caching strategies

-- Additional indexes for better query performance
-- These complement the existing indexes in the Prisma schema

-- Expense search optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_expense_search_description
ON "Expense" USING gin(to_tsvector('english', description))
WHERE company_id IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_expense_search_merchant
ON "Expense" USING gin(to_tsvector('english', merchant))
WHERE merchant IS NOT NULL;

-- Expense date range queries optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_expense_date_range
ON "Expense"(company_id, date DESC, status)
WHERE company_id IS NOT NULL;

-- Expense amount-based queries
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_expense_amount_range
ON "Expense"(company_id, amount DESC, status)
WHERE company_id IS NOT NULL AND amount > 0;

-- Employee search optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_employee_name_search
ON "Employee" USING gin(to_tsvector('english', name))
WHERE company_id IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_employee_department_status
ON "Employee"(company_id, department, status)
WHERE company_id IS NOT NULL;

-- Project optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_project_status_dates
ON "Project"(company_id, status, start_date, end_date)
WHERE company_id IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_project_manager_active
ON "Project"(company_id, manager_id, status)
WHERE company_id IS NOT NULL AND status = 'Active';

-- Audit log optimization (for compliance and security monitoring)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_log_company_action
ON "AuditLog"(company_id, action, created_at DESC)
WHERE company_id IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_log_user_recent
ON "AuditLog"(user_id, created_at DESC)
WHERE user_id IS NOT NULL;

-- File attachment optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_file_company_type
ON "File"(company_id, file_type, created_at DESC)
WHERE company_id IS NOT NULL;

-- Time entry optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_time_entry_employee_date
ON "TimeEntry"(employee_id, date DESC, project_id)
WHERE employee_id IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_time_entry_project_date
ON "TimeEntry"(project_id, date DESC, employee_id)
WHERE project_id IS NOT NULL;

-- Invoice optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoice_client_status
ON "Invoice"(client_id, status, issue_date DESC)
WHERE client_id IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoice_company_status
ON "Invoice"(company_id, status, due_date)
WHERE company_id IS NOT NULL;

-- Category optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_category_company_type
ON "Category"(company_id, type, name)
WHERE company_id IS NOT NULL;

-- Notification optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_notification_user_unread
ON "Notification"(user_id, read, created_at DESC)
WHERE user_id IS NOT NULL AND read = false;

-- Bank transaction optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_bank_transaction_company_date
ON "BankTransaction"(company_id, date DESC, amount)
WHERE company_id IS NOT NULL;

-- Performance monitoring queries
-- Check index usage
SELECT
    schemaname,
    tablename,
    attname,
    n_distinct,
    correlation
FROM pg_stats
WHERE schemaname = 'public'
ORDER BY n_distinct DESC;

-- Check for unused indexes
SELECT
    indexrelname as index_name,
    pg_size_pretty(pg_relation_size(indexrelid)) as index_size,
    idx_scan as index_scans
FROM pg_stat_user_indexes
WHERE idx_scan = 0
ORDER BY pg_relation_size(indexrelid) DESC;

-- Query performance monitoring
-- Enable query logging for slow queries
-- ALTER SYSTEM SET log_min_duration_statement = '1000'; -- Log queries taking > 1 second
-- ALTER SYSTEM SET log_statement = 'ddl'; -- Log DDL statements
-- ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements'; -- Enable query statistics

-- Connection pool optimization
-- Ensure proper connection limits are set in DATABASE_URL
-- Example: postgresql://user:password@localhost:5432/dbname?connection_limit=20&pool_timeout=60

-- Cache configuration hints
-- For Redis cache:
-- maxmemory 256mb
-- maxmemory-policy allkeys-lru
-- tcp-keepalive 300

-- Vacuum and analyze for maintenance
VACUUM ANALYZE "Expense";
VACUUM ANALYZE "Employee";
VACUUM ANALYZE "Project";
VACUUM ANALYZE "AuditLog";
VACUUM ANALYZE "TimeEntry";
VACUUM ANALYZE "Invoice";

-- Monitor table bloat
SELECT
    schemaname,
    tablename,
    n_dead_tup,
    n_live_tup,
    round(n_dead_tup::float / (n_live_tup + n_dead_tup) * 100, 2) as bloat_ratio
FROM pg_stat_user_tables
WHERE n_dead_tup > 0
ORDER BY bloat_ratio DESC;

-- Performance recommendations:
-- 1. Monitor slow queries using pg_stat_statements
-- 2. Consider partitioning large tables by date/company_id
-- 3. Use connection pooling (pgbouncer) for high-traffic scenarios
-- 4. Implement database read replicas for heavy read workloads
-- 5. Consider using TimescaleDB for time-series data (expenses, time entries)
-- 6. Implement database query result caching at application level
-- 7. Use database triggers for automatic cache invalidation
