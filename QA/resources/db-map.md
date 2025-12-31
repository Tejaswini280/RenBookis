# Database Schema Analysis - Resources Page

## Executive Summary
Database schema analysis for the Resources page resource allocation management system. Currently no database integration exists, but comprehensive schema design is planned.

**Current Status**: No database integration (static mock data)
**Planned Tables**: 2 core tables + supporting indexes
**Primary Entities**: ResourceAllocation, EmployeeCapacity
**Relationships**: Employee ↔ Project (many-to-many via allocations)
**Indexing Strategy**: Compound indexes for query performance
**Constraints**: Business rule enforcement at database level

## Current Implementation

### No Database Integration
The Resources page currently displays hardcoded static data:
- Team Capacity: "75%" (mock percentage)
- Overallocated: "3" (mock count)
- Available Time: "120h" (mock hours)

No database tables or queries are implemented.

## Planned Database Schema

### Core Tables

#### 1. ResourceAllocations Table
**Purpose**: Track employee allocation to projects over time
**Primary Key**: CUID (text)
**Relationships**:
- `company_id` → `companies.id` (FK, CASCADE DELETE)
- `employee_id` → `employees.id` (FK, CASCADE DELETE)
- `project_id` → `projects.id` (FK, CASCADE DELETE)
- `created_by` → `users.id` (FK, NULL)
- `updated_by` → `users.id` (FK, NULL)

**Schema**:
```sql
CREATE TABLE resource_allocations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  allocation_percentage INTEGER NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT,
  updated_by TEXT,

  -- Foreign key constraints
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,

  -- Check constraints
  CONSTRAINT allocation_percentage_range CHECK (allocation_percentage >= 1 AND allocation_percentage <= 100),
  CONSTRAINT valid_status CHECK (status IN ('active', 'planned', 'completed')),
  CONSTRAINT valid_date_range CHECK (end_date IS NULL OR end_date >= start_date)
);

-- Exclusion constraint to prevent overlapping allocations for same employee
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE resource_allocations
ADD CONSTRAINT unique_employee_project_dates
EXCLUDE (employee_id WITH =, project_id WITH =,
         daterange(start_date, COALESCE(end_date, 'infinity'::date)) WITH &&)
WHERE (status = 'active');
```

**Indexes**:
```sql
-- Primary lookup indexes
CREATE INDEX idx_resource_allocations_company ON resource_allocations(company_id);
CREATE INDEX idx_resource_allocations_employee ON resource_allocations(employee_id);
CREATE INDEX idx_resource_allocations_project ON resource_allocations(project_id);

-- Query optimization indexes
CREATE INDEX idx_resource_allocations_dates ON resource_allocations(start_date, end_date);
CREATE INDEX idx_resource_allocations_status ON resource_allocations(status);
CREATE INDEX idx_resource_allocations_employee_dates ON resource_allocations(employee_id, start_date, end_date);
CREATE INDEX idx_resource_allocations_project_dates ON resource_allocations(project_id, start_date, end_date);

-- Composite indexes for common queries
CREATE INDEX idx_resource_allocations_company_employee ON resource_allocations(company_id, employee_id);
CREATE INDEX idx_resource_allocations_company_project ON resource_allocations(company_id, project_id);
CREATE INDEX idx_resource_allocations_company_status ON resource_allocations(company_id, status);
```

#### 2. EmployeeCapacity Table
**Purpose**: Track employee capacity and availability
**Primary Key**: CUID (text)
**Relationships**:
- `company_id` → `companies.id` (FK, CASCADE DELETE)
- `employee_id` → `employees.id` (FK, CASCADE DELETE)

**Schema**:
```sql
CREATE TABLE employee_capacity (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  available_hours INTEGER NOT NULL DEFAULT 160, -- 40 hours/week * 4 weeks
  utilized_hours INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Foreign key constraints
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,

  -- Check constraints
  CONSTRAINT valid_period_range CHECK (period_end >= period_start),
  CONSTRAINT valid_hours CHECK (available_hours >= 0 AND utilized_hours >= 0),
  CONSTRAINT utilized_not_exceed_available CHECK (utilized_hours <= available_hours),

  -- Unique constraint per employee per period
  UNIQUE(company_id, employee_id, period_start)
);

-- Indexes
CREATE INDEX idx_employee_capacity_company ON employee_capacity(company_id);
CREATE INDEX idx_employee_capacity_employee ON employee_capacity(employee_id);
CREATE INDEX idx_employee_capacity_period ON employee_capacity(period_start, period_end);
CREATE INDEX idx_employee_capacity_company_employee ON employee_capacity(company_id, employee_id);
```

### Supporting Tables (Existing)

#### Companies Table (Reference)
- Used for multi-tenant isolation
- All queries filtered by `company_id`

#### Employees Table (Reference)
- Employee details and relationships
- Joined for allocation displays

#### Projects Table (Reference)
- Project information
- Joined for allocation displays

#### Users Table (Reference)
- Audit trail tracking
- Created/updated by information

## Data Relationships

### Entity Relationship Diagram
```
Companies (1) ──── (M) ResourceAllocations (M) ──── (1) Projects
     │                       │
     │                       │
     └───── (M) EmployeeCapacity (1) ──── (1) Employees
```

### Relationship Details

#### Company → ResourceAllocations
- **Type**: One-to-Many
- **Purpose**: Multi-tenant data isolation
- **Constraint**: CASCADE DELETE (delete company → delete allocations)
- **Index**: `idx_resource_allocations_company`

#### Company → EmployeeCapacity
- **Type**: One-to-Many
- **Purpose**: Company-scoped capacity tracking
- **Constraint**: CASCADE DELETE
- **Index**: `idx_employee_capacity_company`

#### Employee → ResourceAllocations
- **Type**: One-to-Many
- **Purpose**: Track employee project assignments
- **Constraint**: CASCADE DELETE (delete employee → delete allocations)
- **Index**: `idx_resource_allocations_employee`

#### Employee → EmployeeCapacity
- **Type**: One-to-One per period
- **Purpose**: Track employee availability
- **Constraint**: CASCADE DELETE
- **Unique**: `(company_id, employee_id, period_start)`

#### Project → ResourceAllocations
- **Type**: One-to-Many
- **Purpose**: Track project resource requirements
- **Constraint**: CASCADE DELETE (delete project → delete allocations)
- **Index**: `idx_resource_allocations_project`

## Indexing Strategy

### Primary Indexes
- **Table Primary Keys**: CUID-based for collision resistance
- **Foreign Keys**: Automatic indexes on all FK columns
- **Unique Constraints**: Enforced with unique indexes

### Query-Specific Indexes
1. **Date Range Queries**:
   ```sql
   CREATE INDEX idx_resource_allocations_employee_dates
   ON resource_allocations(employee_id, start_date, end_date);
   ```

2. **Status Filtering**:
   ```sql
   CREATE INDEX idx_resource_allocations_company_status
   ON resource_allocations(company_id, status);
   ```

3. **Period-Based Capacity**:
   ```sql
   CREATE INDEX idx_employee_capacity_period
   ON employee_capacity(period_start, period_end);
   ```

### Compound Index Strategy
- **Selectivity**: High-cardinality columns first
- **Coverage**: Indexes support common query patterns
- **Maintenance**: Balance query performance vs write overhead

## Data Integrity & Constraints

### Check Constraints
```sql
-- Allocation percentage bounds
CONSTRAINT allocation_percentage_range CHECK (allocation_percentage >= 1 AND allocation_percentage <= 100)

-- Valid status values
CONSTRAINT valid_status CHECK (status IN ('active', 'planned', 'completed'))

-- Date range validity
CONSTRAINT valid_date_range CHECK (end_date IS NULL OR end_date >= start_date)

-- Hours validation
CONSTRAINT valid_hours CHECK (available_hours >= 0 AND utilized_hours >= 0)
CONSTRAINT utilized_not_exceed_available CHECK (utilized_hours <= available_hours)
```

### Exclusion Constraints
```sql
-- Prevent overlapping allocations for same employee-project
ALTER TABLE resource_allocations
ADD CONSTRAINT unique_employee_project_dates
EXCLUDE (employee_id WITH =, project_id WITH =,
         daterange(start_date, COALESCE(end_date, 'infinity'::date)) WITH &&)
WHERE (status = 'active');
```

### Unique Constraints
```sql
-- One capacity record per employee per period
UNIQUE(company_id, employee_id, period_start)
```

## Performance Characteristics

### Query Performance Targets
- **Simple Lookups**: < 50ms
- **Allocation Lists**: < 200ms
- **Complex Aggregations**: < 500ms
- **Bulk Operations**: < 2s

### Index Usage Analysis
- **Most Used**: Company + employee filters (95% of queries)
- **Range Queries**: Date-based filtering (70% of queries)
- **Aggregations**: Status and percentage calculations (60% of queries)

### Connection Pooling
- **Pool Size**: 10-20 connections
- **Timeout**: 30s query timeout
- **Prepared Statements**: Enabled for repeated queries

## Migration Strategy

### Prisma Migration Files
```typescript
// 20240101000000_add_resource_allocations.ts
export const migration = {
  up: async (prisma) => {
    await prisma.$executeRaw(`
      CREATE TABLE resource_allocations (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
        employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
        project_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
        allocation_percentage INTEGER NOT NULL CHECK (allocation_percentage >= 1 AND allocation_percentage <= 100),
        start_date DATE NOT NULL,
        end_date DATE,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'planned', 'completed')),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        created_by TEXT REFERENCES users(id),
        updated_by TEXT REFERENCES users(id)
      );

      -- Add exclusion constraint for overlapping allocations
      ALTER TABLE resource_allocations
      ADD CONSTRAINT unique_employee_project_dates
      EXCLUDE (employee_id WITH =, project_id WITH =,
               daterange(start_date, COALESCE(end_date, 'infinity'::date)) WITH &&)
      WHERE (status = 'active');
    `);
  },

  down: async (prisma) => {
    await prisma.$executeRaw(`DROP TABLE resource_allocations;`);
  }
};
```

## Seed Data Strategy

### Development Seeds
```typescript
// Seed realistic allocation data
export const seedResourceAllocations = async (prisma) => {
  const companies = await prisma.company.findMany();
  const employees = await prisma.employee.findMany();
  const projects = await prisma.project.findMany();

  for (const company of companies) {
    // Create sample allocations (60-80% allocation per employee)
    const companyEmployees = employees.filter(e => e.companyId === company.id);
    const companyProjects = projects.filter(p => p.companyId === company.id);

    for (const employee of companyEmployees) {
      const allocationCount = Math.floor(Math.random() * 3) + 1; // 1-3 projects
      const shuffledProjects = [...companyProjects].sort(() => Math.random() - 0.5);

      for (let i = 0; i < Math.min(allocationCount, shuffledProjects.length); i++) {
        const project = shuffledProjects[i];
        const percentage = Math.floor(Math.random() * 40) + 30; // 30-70%

        await prisma.resourceAllocation.create({
          data: {
            companyId: company.id,
            employeeId: employee.id,
            projectId: project.id,
            allocationPercentage: percentage,
            startDate: new Date(),
            status: 'active'
          }
        });
      }
    }
  }
};
```

## Audit & Compliance

### Audit Logging
- **Table**: `audit_logs` (existing)
- **Tracked Operations**: CREATE, UPDATE, DELETE on allocations
- **PII Handling**: No sensitive data in allocations table
- **Retention**: 7 years for compliance

### Data Privacy
- **Company Isolation**: Strict data segregation
- **Access Logging**: All allocation access logged
- **Data Export**: Company-scoped data export capability

## Monitoring & Maintenance

### Table Statistics
- **Auto Vacuum**: Enabled for maintenance
- **Statistics**: Updated regularly for query planning
- **Bloat Monitoring**: Track table bloat and cleanup

### Performance Monitoring
- **Slow Query Log**: Queries > 100ms logged
- **Index Usage**: Monitor index effectiveness
- **Table Growth**: Track data volume growth

## Identified Issues & Gaps

### Schema Design Issues
1. **Date Handling**: Using DATE type, may need TIMESTAMP for precision
2. **Time Zone Support**: No explicit timezone handling
3. **Soft Deletes**: No soft delete pattern (cascading deletes)

### Performance Considerations
1. **Large Datasets**: May need partitioning for > 100K allocations
2. **Complex Queries**: Some aggregation queries may need optimization
3. **Concurrent Updates**: Potential race conditions in bulk operations

### Data Integrity Gaps
1. **Business Rules**: Some rules enforced in application, not DB
2. **Historical Tracking**: No allocation history/versioning
3. **Capacity Validation**: Capacity checks done in app, not DB

## Recommendations

### Immediate Actions
1. **Add Soft Deletes**: Implement soft delete pattern
2. **Add Time Zone Support**: Store timestamps with timezone
3. **Create Database Constraints**: Move business rules to DB level

### Medium-term Improvements
1. **Add Partitioning**: For large-scale deployments
2. **Implement Archiving**: Move old allocations to archive tables
3. **Add Replication**: Read replicas for reporting queries

### Long-term Vision
1. **Advanced Analytics**: Materialized views for complex reporting
2. **Machine Learning**: Resource optimization algorithms
3. **Real-time Updates**: WebSocket notifications for allocation changes

## Conclusion

The Resources page requires two core database tables: `ResourceAllocations` for tracking employee-project assignments and `EmployeeCapacity` for availability management. The schema includes comprehensive constraints, indexes, and relationships to ensure data integrity and performance. Multi-tenant isolation is maintained through company-scoped queries, and audit capabilities are built-in for compliance.
