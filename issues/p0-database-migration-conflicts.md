# 🚨 P0 CRITICAL: Database Migration Conflicts & Schema Drift

## Issue Summary
41 migration files contain conflicts and schema inconsistencies that risk production data corruption. Multiple migrations modify the same tables without proper coordination.

## Priority & Impact
- **Priority**: P0 (Data Integrity Critical)
- **Severity**: Critical (Data Loss Risk)
- **Business Impact**: Production deployment failures, data inconsistencies
- **User Impact**: System instability, potential data loss

## Technical Details

### Migration Conflicts Identified
**Location**: `server/prisma/migrations/`

#### Duplicate Performance Indexes (Critical)
1. `20250101000000_performance_indexes` - Adds performance indexes
2. `20250101000001_add_performance_indexes` - **DUPLICATE** - Adds overlapping indexes
3. `20250105000000_performance_indexes_v2` - More performance indexes

**Impact**: Index conflicts, migration failures, performance degradation

#### RBAC Model Conflicts
1. `20250902173731_add_comprehensive_rbac_roles_and_audit` - Adds RBAC tables
2. `20250902205244_add_rbac_models` - **DUPLICATE** - Adds same RBAC tables again
3. `20250903063843_add_audit_logging_schema` - Adds audit tables (should be consolidated)

#### Unnecessary Test Migrations
- `20250825155337_test1` - Test migration in production codebase
- Should be removed immediately

### Schema Drift Issues
1. **Missing Foreign Keys**: Some relationships lack proper constraints
2. **Inconsistent Naming**: Mixed naming conventions across migrations
3. **Index Overlap**: Same queries indexed multiple times
4. **Seed Dependencies**: Migrations assume seed data exists

## Evidence from Codebase
```bash
# Migration file conflicts found:
ls server/prisma/migrations/ | grep -E "(performance|rbac)" | sort
20250101000000_performance_indexes
20250101000001_add_performance_indexes  # CONFLICT
20250105000000_performance_indexes_v2   # CONFLICT
20250902173731_add_comprehensive_rbac_roles_and_audit
20250902205244_add_rbac_models          # CONFLICT
```

## Remediation Steps

### Phase 1: Migration Consolidation (1-2 weeks)
1. **Analyze all migrations**
   ```bash
   # Create migration analysis script
   node scripts/analyze-migrations.js
   ```

2. **Create consolidated migration**
   ```sql
   -- Create new consolidated migration
   -- This replaces 41 separate migrations
   BEGIN;

   -- Drop conflicting indexes first
   DROP INDEX IF EXISTS "Expense_companyId_idx";
   DROP INDEX IF EXISTS "Expense_companyId_date_idx";
   -- ... drop all conflicting indexes

   -- Apply consolidated schema changes
   ALTER TABLE "Company" ADD COLUMN ...;
   ALTER TABLE "User" ADD COLUMN ...;
   -- ... all schema changes in correct order

   -- Create optimized indexes
   CREATE INDEX CONCURRENTLY "Expense_company_status_date_idx"
     ON "Expense"("companyId", "status", "date");

   COMMIT;
   ```

3. **Remove conflicting migrations**
   ```bash
   # Backup and remove conflicting files
   mkdir -p server/prisma/migrations/archive
   mv server/prisma/migrations/20250101000001_* archive/
   mv server/prisma/migrations/20250902205244_* archive/
   mv server/prisma/migrations/20250825155337_* archive/
   ```

### Phase 2: Schema Validation (1 week)
1. **Add foreign key constraints**
   ```sql
   -- Add missing FKs identified in db-checklist.md
   ALTER TABLE "File" ADD CONSTRAINT "File_entity_fkey"
     FOREIGN KEY ("entityType", "entityId") REFERENCES ...;
   ```

2. **Optimize indexes**
   ```sql
   -- Remove over-indexing (Expense table has 15+ indexes)
   -- Keep only the most selective and commonly used
   CREATE INDEX CONCURRENTLY "Expense_compound_idx"
     ON "Expense"("companyId", "status", "date", "category");
   ```

3. **Validate constraints**
   ```sql
   -- Check for orphaned records
   SELECT 'Orphaned expenses' as issue, COUNT(*)
   FROM "Expense" e LEFT JOIN "Company" c ON e."companyId" = c.id
   WHERE c.id IS NULL;
   ```

### Phase 3: Testing & Deployment (2 weeks)
1. **Test migration on staging**
   ```bash
   # Test consolidated migration
   npm run db:migrate:staging
   npm run db:seed:staging
   npm run qa:phase0  # Run QA tests
   ```

2. **Gradual rollout plan**
   - Deploy to staging first
   - Run comprehensive data validation
   - Monitor performance metrics
   - Gradual production rollout

## Files to Modify
- `server/prisma/migrations/` (consolidate and clean up)
- `server/prisma/schema.prisma` (update with consolidated schema)
- `scripts/analyze-migrations.js` (new analysis script)
- `scripts/validate-schema.js` (new validation script)

## Acceptance Criteria
- [ ] Single consolidated migration file
- [ ] No conflicting migration files
- [ ] All foreign key constraints properly defined
- [ ] Optimized index strategy (no over-indexing)
- [ ] Schema validation passes on all environments
- [ ] Migration successfully tested on staging
- [ ] Performance benchmarks meet targets

## Rollback Plan
- Complete database backup before migration
- Point-in-time recovery capability
- Schema diff tools for comparison
- Gradual rollout with monitoring

## Timeline
- **Week 1-2**: Migration analysis and consolidation
- **Week 3**: Schema optimization and constraint addition
- **Week 4-5**: Testing, validation, and staging deployment
- **Week 6**: Production rollout with monitoring

## Risk Mitigation
- **Data Backup**: Full database backup before changes
- **Staging Testing**: Complete migration testing on staging
- **Gradual Rollout**: Feature flags for migration phases
- **Monitoring**: Comprehensive performance and error monitoring
- **Rollback Plan**: Tested rollback procedures

## Related Issues
- DB-001: Consolidate migration conflicts
- PERF-002: Optimize database indexes
- TEST-004: Add migration validation tests
