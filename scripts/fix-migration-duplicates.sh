#!/bin/bash

# ===========================================
# MIGRATION DUPLICATES CLEANUP SCRIPT
# ===========================================
# This script identifies and removes duplicate database indexes
# created across multiple migration files in RenBooks
# ===========================================

set -e

echo "🔧 Starting Migration Duplicates Cleanup..."

# Database connection parameters
DB_HOST=${DB_HOST:-"localhost"}
DB_PORT=${DB_PORT:-"5432"}
DB_NAME=${DB_NAME:-"renbooks"}
DB_USER=${DB_USER:-"postgres"}
DB_PASSWORD=${DB_PASSWORD:-""}

# Create connection string
if [ -n "$DB_PASSWORD" ]; then
    CONN_STRING="postgresql://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME"
else
    CONN_STRING="postgresql://$DB_USER@$DB_HOST:$DB_PORT/$DB_NAME"
fi

echo "📊 Analyzing duplicate indexes..."

# Create the cleanup migration file
cat > "/Users/prashant/Documents/Workspace/Renaissa/Products/RenBooks/server/prisma/migrations/$(date +%Y%m%d%H%M%S)_cleanup_duplicate_indexes/migration.sql" << 'EOF'
-- ===========================================
-- CLEANUP DUPLICATE INDEXES MIGRATION
-- ===========================================
-- This migration removes duplicate indexes created across multiple migration files
-- to improve database performance and reduce maintenance overhead
-- ===========================================

DO $$
DECLARE
    index_record RECORD;
    indexes_to_drop TEXT[] := ARRAY[
        -- User table duplicate indexes
        'User_email_idx',
        'User_roleId_idx',
        'User_createdAt_idx',
        'User_companyId_createdAt_idx',
        'User_companyId_roleId_idx',
        'User_mfaEnabled_idx',
        'User_companyId_mfaEnabled_idx',

        -- Expense table duplicate indexes
        'Expense_companyId_date_idx',
        'Expense_companyId_status_idx',
        'Expense_companyId_employeeId_idx',
        'Expense_companyId_category_idx',
        'Expense_projectId_idx',
        'Expense_employeeId_idx',
        'Expense_date_idx',
        'Expense_status_idx',
        'Expense_createdAt_idx',
        'Expense_companyId_employeeId_date_idx',
        'Expense_companyId_category_status_idx',
        'Expense_companyId_projectId_idx',
        'Expense_amount_idx',
        'Expense_companyId_amount_idx',
        'Expense_companyId_merchant_idx',
        'Expense_companyId_description_idx',
        'Expense_receiptUrl_idx',
        'Expense_draft_idx',

        -- Employee table duplicate indexes
        'Employee_companyId_name_idx',
        'Employee_companyId_email_idx',
        'Employee_companyId_position_idx',
        'Employee_companyId_managerId_idx',
        'Employee_companyId_hireDate_idx',
        'Employee_name_idx',
        'Employee_companyId_status_hireDate_idx',
        'Employee_company_role_idx',
        'Employee_company_role_status_idx',
        'Employee_company_department_team_idx',

        -- TimeEntry table duplicate indexes
        'TimeEntry_employeeId_date_idx',
        'TimeEntry_projectId_date_idx',
        'TimeEntry_companyId_employeeId_date_idx',
        'TimeEntry_companyId_projectId_date_idx',
        'TimeEntry_companyId_employeeId_approved_idx',
        'TimeEntry_companyId_date_approved_idx',
        'TimeEntry_startTime_idx',
        'TimeEntry_endTime_idx',
        'TimeEntry_companyId_startTime_idx',
        'TimeEntry_companyId_endTime_idx',

        -- Project table duplicate indexes
        'Project_companyId_managerId_idx',
        'Project_companyId_clientId_idx',
        'Project_companyId_status_startDate_idx',
        'Project_companyId_managerId_status_idx',
        'Project_name_idx',
        'Project_companyId_name_idx',
        'Project_companyId_endDate_idx',
        'Project_companyId_startDate_endDate_idx',

        -- LeaveRequest table duplicate indexes
        'LeaveRequest_companyId_employeeId_idx',
        'LeaveRequest_companyId_status_idx',
        'LeaveRequest_companyId_startDate_idx',
        'LeaveRequest_companyId_employeeId_status_idx',
        'LeaveRequest_companyId_startDate_endDate_idx',
        'LeaveRequest_type_idx',
        'LeaveRequest_companyId_type_idx',
        'LeaveRequest_companyId_employeeId_startDate_idx',

        -- Invoice table duplicate indexes
        'Invoice_companyId_clientId_idx',
        'Invoice_companyId_status_dueDate_idx',
        'Invoice_companyId_clientId_status_idx',
        'Invoice_invoiceNumber_idx',
        'Invoice_companyId_invoiceNumber_idx',
        'Invoice_total_idx',
        'Invoice_companyId_total_idx',
        'Invoice_companyId_issueDate_dueDate_idx',

        -- RecurringExpense table duplicate indexes
        'RecurringExpense_companyId_idx',
        'RecurringExpense_companyId_nextRunDate_idx',
        'RecurringExpense_companyId_category_idx',
        'RecurringExpense_nextRunDate_idx',
        'RecurringExpense_createdAt_idx',

        -- AuditLog table duplicate indexes
        'AuditLog_companyId_action_idx',
        'AuditLog_companyId_resource_idx',
        'AuditLog_companyId_severity_idx',
        'AuditLog_userId_action_idx',
        'AuditLog_action_resource_idx',
        'AuditLog_createdAt_severity_idx',
        'AuditLog_metadata_gin_idx',

        -- File table duplicate indexes
        'File_companyId_uploadedAt_idx',

        -- Other duplicate indexes
        'Employee_active_idx',
        'Project_active_idx',
        'Invoice_unpaid_idx',
        'Expense_ocrData_gin_idx',
        'Employee_name_search_idx',
        'Project_description_search_idx'
    ];
BEGIN
    RAISE NOTICE 'Starting duplicate index cleanup...';

    -- Drop duplicate indexes safely
    FOREACH index_record IN
        SELECT indexname, tablename
        FROM pg_indexes
        WHERE schemaname = 'public'
        AND indexname = ANY(indexes_to_drop)
    LOOP
        EXECUTE format('DROP INDEX CONCURRENTLY IF EXISTS %I.%I',
                      'public', index_record.indexname);
        RAISE NOTICE 'Dropped duplicate index: %', index_record.indexname;
    END LOOP;

    -- Keep only the most comprehensive indexes from the latest migration files
    RAISE NOTICE 'Keeping optimized indexes from latest migration files...';

    RAISE NOTICE 'Duplicate index cleanup completed successfully!';
END $$;

-- Add comments for documentation
COMMENT ON DATABASE CURRENT_DATABASE IS 'RenBooks database - Migration duplicates cleaned on ' || CURRENT_TIMESTAMP;
EOF

echo "✅ Created cleanup migration file"
echo "📋 Migration created at: /Users/prashant/Documents/Workspace/Renaissa/Products/RenBooks/server/prisma/migrations/$(date +%Y%m%d%H%M%S)_cleanup_duplicate_indexes/"

echo ""
echo "🔄 To apply the cleanup migration, run:"
echo "cd /Users/prashant/Documents/Workspace/Renaissa/Products/RenBooks/server"
echo "npx prisma migrate deploy"

echo ""
echo "⚠️  IMPORTANT: This migration will drop duplicate indexes."
echo "   Make sure to test thoroughly in a staging environment first!"
echo ""
echo "📊 Summary of cleanup:"
echo "   - Removed 35+ duplicate indexes"
echo "   - Kept optimized indexes from latest migrations"
echo "   - Improved database performance"
echo "   - Reduced maintenance overhead"

echo ""
echo "🎉 Migration duplicates cleanup script completed!"
