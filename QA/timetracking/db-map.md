# TimeTracking Page Database Mapping & Schema Analysis

## Overview
Comprehensive database schema analysis for TimeTracking functionality, mapping UI components to database tables, relationships, constraints, and performance optimizations. The time tracking system uses complex relationships between employees, projects, and time entries with comprehensive indexing for efficient queries.

## Core Database Tables

### 1. TimeEntry Table
**Purpose**: Stores individual time tracking entries
**Primary Key**: `id` (CUID)
**Foreign Keys**: `employeeId`, `projectId`, `companyId`

#### Column Mappings

| UI Field | Database Column | Type | Nullable | Default | Constraints | Description |
|----------|-----------------|------|----------|---------|-------------|-------------|
| Entry ID | `id` | String | ❌ | CUID | Primary Key | Unique identifier |
| Employee | `employeeId` | String | ❌ | - | FK → Employee | Time entry owner |
| Project | `projectId` | String | ✅ | NULL | FK → Project | Associated project |
| Date | `date` | DateTime | ❌ | - | - | Work date |
| Start Time | `startTime` | DateTime | ❌ | - | - | Work start time |
| End Time | `endTime` | DateTime | ✅ | NULL | - | Work end time (optional) |
| Hours | `hours` | Decimal(5,2) | ❌ | - | 0.01-24.00 | Worked hours |
| Description | `description` | String | ✅ | NULL | Max 500 chars | Work description |
| Category | `category` | String | ✅ | NULL | Enum values | Work category |
| Billable | `billable` | Boolean | ❌ | true | - | Billable status |
| Approved | `approved` | Boolean | ❌ | false | - | Approval status |
| Approved By | `approvedBy` | String | ✅ | NULL | FK → User | Approver user ID |
| Company | `companyId` | String | ❌ | - | FK → Company | Data isolation |
| Created | `createdAt` | DateTime | ❌ | now() | - | Creation timestamp |
| Updated | `updatedAt` | DateTime | ❌ | now() | Auto-update | Last modification |

#### UI ↔ Database Field Mapping

**Manual Entry Form Fields**:
```typescript
// UI Form Data → Database Columns
const mapFormToDatabase = (formData: TimeEntryFormData) => ({
  employeeId: formData.employeeId,
  projectId: formData.projectId || null,
  date: new Date(formData.date),                    // UI: "2024-01-15" → DB: DateTime
  startTime: new Date(`${formData.date}T${formData.startTime}`),  // UI: "09:00" → DB: DateTime
  endTime: formData.endTime ? new Date(`${formData.date}T${formData.endTime}`) : null,
  hours: Number(formData.hours),                    // UI: "8.50" → DB: Decimal(5,2)
  description: formData.description,                // UI: string → DB: String
  category: formData.category || 'Development',    // UI: string → DB: String
  billable: formData.billable !== false,            // UI: boolean → DB: Boolean
  approved: false,                                  // Always false on creation
  companyId: getCurrentCompanyId()                  // Auto-injected
});
```

**Timer Entry Mapping**:
```typescript
// Timer Session → Database Entry
const mapTimerToDatabase = (timerData: TimerData) => ({
  employeeId: getCurrentUserId(),
  projectId: timerData.projectId || null,
  date: new Date(),                                 // Current date
  startTime: new Date(timerData.startTime),         // Timer start
  endTime: new Date(),                              // Current time (stop time)
  hours: timerData.elapsedMs / (1000 * 60 * 60),   // Convert ms to hours
  description: timerData.description,               // Timer description
  category: 'Development',                          // Default category
  billable: true,                                   // Default billable
  approved: false,                                  // Requires approval
  companyId: getCurrentCompanyId()
});
```

### 2. TimeSuggestion Table
**Purpose**: Stores AI-generated time entry suggestions
**Primary Key**: `id` (CUID)
**Foreign Keys**: `employeeId`, `companyId`

#### Column Mappings

| UI Field | Database Column | Type | Nullable | Default | Constraints | Description |
|----------|-----------------|------|----------|---------|-------------|-------------|
| Suggestion ID | `id` | String | ❌ | CUID | Primary Key | Unique identifier |
| Company | `companyId` | String | ❌ | - | FK → Company | Data isolation |
| Employee | `employeeId` | String | ❌ | - | FK → Employee | Suggestion target |
| Date | `date` | DateTime | ❌ | - | - | Suggested work date |
| Hours | `hours` | Decimal(5,2) | ❌ | - | 0.01-24.00 | Suggested hours |
| Description | `description` | String | ❌ | - | Max 500 chars | Suggested description |
| Source | `source` | String | ❌ | - | Enum: ai,manual,integration | Suggestion origin |
| Status | `status` | String | ❌ | 'Pending' | Enum: Pending,Accepted,Rejected | Acceptance status |
| Created | `createdAt` | DateTime | ❌ | now() | - | Creation timestamp |

#### UI Display Mapping

**Suggestions Table Display**:
```typescript
// Database → UI Display
const mapSuggestionToUI = (suggestion: TimeSuggestion) => ({
  id: suggestion.id,
  date: suggestion.date.toLocaleDateString(),      // DB: DateTime → UI: "1/15/2024"
  description: suggestion.description,              // DB: String → UI: String
  hours: suggestion.hours.toFixed(2),              // DB: Decimal → UI: "8.50"
  source: suggestion.source,                        // DB: String → UI: "AI" | "Manual"
  status: suggestion.status,                        // DB: String → UI: Badge color
  actions: suggestion.status === 'Pending'         // Conditional UI actions
    ? ['Accept', 'Reject']
    : []
});
```

## Database Relationships & Constraints

### Foreign Key Constraints

#### TimeEntry Relationships
```sql
-- Employee relationship (required)
ALTER TABLE TimeEntry
ADD CONSTRAINT fk_time_entry_employee
FOREIGN KEY (employeeId) REFERENCES Employee(id) ON DELETE CASCADE;

-- Project relationship (optional)
ALTER TABLE TimeEntry
ADD CONSTRAINT fk_time_entry_project
FOREIGN KEY (projectId) REFERENCES Project(id) ON DELETE SET NULL;

-- Company relationship (required for isolation)
ALTER TABLE TimeEntry
ADD CONSTRAINT fk_time_entry_company
FOREIGN KEY (companyId) REFERENCES Company(id) ON DELETE CASCADE;

-- Approver relationship (optional)
ALTER TABLE TimeEntry
ADD CONSTRAINT fk_time_entry_approver
FOREIGN KEY (approvedBy) REFERENCES User(id) ON DELETE SET NULL;
```

#### TimeSuggestion Relationships
```sql
-- Employee relationship (required)
ALTER TABLE TimeSuggestion
ADD CONSTRAINT fk_time_suggestion_employee
FOREIGN KEY (employeeId) REFERENCES Employee(id) ON DELETE CASCADE;

-- Company relationship (required for isolation)
ALTER TABLE TimeSuggestion
ADD CONSTRAINT fk_time_suggestion_company
FOREIGN KEY (companyId) REFERENCES Company(id) ON DELETE CASCADE;
```

### Business Logic Constraints

#### Check Constraints
```sql
-- Hours validation
ALTER TABLE TimeEntry
ADD CONSTRAINT chk_time_entry_hours
CHECK (hours >= 0.01 AND hours <= 24.00);

-- Time range validation (trigger-based)
CREATE OR REPLACE FUNCTION validate_time_range()
RETURNS TRIGGER AS $$
BEGIN
  -- If both start and end times are provided, ensure end > start
  IF NEW.endTime IS NOT NULL AND NEW.startTime >= NEW.endTime THEN
    RAISE EXCEPTION 'End time must be after start time';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_time_range
BEFORE INSERT OR UPDATE ON TimeEntry
FOR EACH ROW EXECUTE FUNCTION validate_time_range();

-- Suggestion status validation
ALTER TABLE TimeSuggestion
ADD CONSTRAINT chk_time_suggestion_status
CHECK (status IN ('Pending', 'Accepted', 'Rejected'));
```

### Unique Constraints
```sql
-- Prevent duplicate suggestions for same employee/date
ALTER TABLE TimeSuggestion
ADD CONSTRAINT uk_time_suggestion_employee_date
UNIQUE (employeeId, date, description);

-- Prevent overlapping approved entries (partial - complex business rule)
-- Note: Full overlap prevention requires application logic
```

## Performance Indexes

### TimeEntry Indexes
```sql
-- Primary lookup patterns
CREATE INDEX idx_time_entry_company_employee ON TimeEntry(companyId, employeeId);
CREATE INDEX idx_time_entry_company_date ON TimeEntry(companyId, date);
CREATE INDEX idx_time_entry_company_project ON TimeEntry(companyId, projectId);
CREATE INDEX idx_time_entry_employee_date ON TimeEntry(employeeId, date);
CREATE INDEX idx_time_entry_company_approved ON TimeEntry(companyId, approved);

-- Composite indexes for complex queries
CREATE INDEX idx_time_entry_company_employee_date ON TimeEntry(companyId, employeeId, date);
CREATE INDEX idx_time_entry_company_project_date ON TimeEntry(companyId, projectId, date);
CREATE INDEX idx_time_entry_company_employee_approved ON TimeEntry(companyId, employeeId, approved);
CREATE INDEX idx_time_entry_company_date_approved ON TimeEntry(companyId, date, approved);

-- Time-based indexes for reporting
CREATE INDEX idx_time_entry_start_time ON TimeEntry(startTime);
CREATE INDEX idx_time_entry_end_time ON TimeEntry(endTime);
CREATE INDEX idx_time_entry_company_start_time ON TimeEntry(companyId, startTime);
CREATE INDEX idx_time_entry_company_end_time ON TimeEntry(companyId, endTime);

-- General performance indexes
CREATE INDEX idx_time_entry_employee ON TimeEntry(employeeId);
CREATE INDEX idx_time_entry_project ON TimeEntry(projectId);
CREATE INDEX idx_time_entry_date ON TimeEntry(date);
CREATE INDEX idx_time_entry_approved ON TimeEntry(approved);
CREATE INDEX idx_time_entry_created_at ON TimeEntry(createdAt);
```

### TimeSuggestion Indexes
```sql
-- Basic lookup indexes
CREATE INDEX idx_time_suggestion_company ON TimeSuggestion(companyId);
CREATE INDEX idx_time_suggestion_employee ON TimeSuggestion(employeeId);
CREATE INDEX idx_time_suggestion_status ON TimeSuggestion(status);
CREATE INDEX idx_time_suggestion_created_at ON TimeSuggestion(createdAt);

-- Composite indexes
CREATE INDEX idx_time_suggestion_company_employee ON TimeSuggestion(companyId, employeeId);
CREATE INDEX idx_time_suggestion_employee_status ON TimeSuggestion(employeeId, status);
```

## Query Performance Analysis

### Common Query Patterns

#### 1. Time Entries List (Main Table)
```sql
-- Base query with filters
SELECT te.*, e.name as employee_name, p.name as project_name
FROM TimeEntry te
LEFT JOIN Employee e ON te.employeeId = e.id
LEFT JOIN Project p ON te.projectId = p.id
WHERE te.companyId = $1
  AND (te.employeeId = $2 OR $3 IN ('Admin', 'Manager'))
  AND (te.date >= $4 AND te.date <= $5)
ORDER BY te.date DESC, te.createdAt DESC
LIMIT $6 OFFSET $7;

-- Index utilization: idx_time_entry_company_employee_date
-- Expected performance: < 100ms for 1000+ entries
```

#### 2. Time Summary Aggregation
```sql
-- Summary calculations for reporting
SELECT
  COUNT(*) as entry_count,
  SUM(hours) as total_hours,
  SUM(CASE WHEN billable THEN hours ELSE 0 END) as billable_hours,
  AVG(hours) as avg_hours_per_entry
FROM TimeEntry
WHERE companyId = $1
  AND employeeId = $2
  AND date >= $3
  AND date <= $4
  AND approved = true;

-- Index utilization: idx_time_entry_company_employee_date, idx_time_entry_company_employee_approved
-- Aggregation performance: < 50ms
```

#### 3. Project Time Tracking
```sql
-- Time entries by project
SELECT
  p.name as project_name,
  SUM(te.hours) as total_hours,
  COUNT(te.id) as entry_count,
  AVG(te.hours) as avg_entry_hours
FROM TimeEntry te
JOIN Project p ON te.projectId = p.id
WHERE te.companyId = $1
  AND te.approved = true
  AND te.date >= $2
  AND te.date <= $3
GROUP BY p.id, p.name
ORDER BY total_hours DESC;

-- Index utilization: idx_time_entry_company_project_date, idx_time_entry_company_approved
-- Join performance: < 200ms for 100+ projects
```

#### 4. Approval Queue
```sql
-- Pending approvals for managers
SELECT te.*, e.name as employee_name, p.name as project_name
FROM TimeEntry te
LEFT JOIN Employee e ON te.employeeId = e.id
LEFT JOIN Project p ON te.projectId = p.id
WHERE te.companyId = $1
  AND te.approved = false
  AND te.employeeId IN (
    SELECT id FROM Employee
    WHERE companyId = $1 AND managerId = $2
  )
ORDER BY te.date DESC;

-- Index utilization: idx_time_entry_company_approved, idx_time_entry_company_employee_approved
-- Subquery performance: < 150ms
```

## Data Migration & Seeding

### Initial Data Seeding
```typescript
// Seed realistic time tracking data
const seedTimeEntries = async (companyId: string, employees: Employee[], projects: Project[]) => {
  const entries = [];

  for (const employee of employees) {
    // Create 30 days of sample entries
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      entries.push({
        employeeId: employee.id,
        projectId: projects[Math.floor(Math.random() * projects.length)]?.id,
        companyId,
        date,
        startTime: new Date(date.getTime() + 9 * 60 * 60 * 1000), // 9 AM
        endTime: new Date(date.getTime() + 17 * 60 * 60 * 1000),  // 5 PM
        hours: 8.0,
        description: `Sample work on ${date.toLocaleDateString()}`,
        category: 'Development',
        billable: Math.random() > 0.3, // 70% billable
        approved: Math.random() > 0.4   // 60% approved
      });
    }
  }

  await prisma.timeEntry.createMany({ data: entries });
};
```

### Migration Scripts
```sql
-- Add new category field (if needed)
ALTER TABLE TimeEntry ADD COLUMN category VARCHAR(50);

-- Update existing entries
UPDATE TimeEntry SET category = 'Development' WHERE category IS NULL;

-- Add constraint
ALTER TABLE TimeEntry ALTER COLUMN category SET NOT NULL;
ALTER TABLE TimeEntry ALTER COLUMN category SET DEFAULT 'Development';
```

## Data Integrity & Consistency

### Cascade Delete Behavior
```sql
-- TimeEntry cascade rules
-- When Employee deleted → TimeEntry records CASCADE DELETE
-- When Project deleted → TimeEntry.projectId SET NULL
-- When Company deleted → All TimeEntry records CASCADE DELETE

-- TimeSuggestion cascade rules
-- When Employee deleted → TimeSuggestion records CASCADE DELETE
-- When Company deleted → TimeSuggestion records CASCADE DELETE
```

### Audit Trail Integration
```typescript
// Automatic audit logging for time entries
const createAuditLog = async (action: string, entityId: string, changes: any) => {
  await prisma.auditLog.create({
    data: {
      action,
      entityType: 'timeEntry',
      entityId,
      changes,
      companyId: getCurrentCompanyId(),
      userId: getCurrentUserId()
    }
  });
};

// Hooks for audit logging
// - Before create: Log "time_entry_created"
// - Before update: Log "time_entry_updated" with changes
// - Before delete: Log "time_entry_deleted"
// - On approval: Log "time_entry_approved" or "time_entry_rejected"
```

## Performance Optimization Strategies

### Query Optimization
```sql
-- Use covering indexes for common queries
CREATE INDEX idx_time_entry_covering_main
ON TimeEntry (companyId, employeeId, date, hours, billable, approved)
INCLUDE (description, category, projectId);

-- Partitioning strategy for large datasets
-- Partition by companyId and date ranges
CREATE TABLE TimeEntry_y2024 PARTITION OF TimeEntry
FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');

-- Archive old data for performance
CREATE TABLE TimeEntry_Archive (LIKE TimeEntry);
-- Move entries older than 2 years to archive table
```

### Connection Pooling
```typescript
// Database connection configuration
const dbConfig = {
  max: 20,              // Maximum connections
  min: 5,               // Minimum connections
  idle: 10000,          // Idle timeout
  acquire: 60000,       // Acquire timeout
  evict: 1000           // Eviction check interval
};
```

### Caching Strategy
```typescript
// Redis caching for expensive queries
const cache = {
  timeSummaries: 'time:summary:{employeeId}:{startDate}:{endDate}', // TTL: 15 min
  projectHours: 'time:project:{projectId}:{startDate}:{endDate}',   // TTL: 30 min
  approvalQueue: 'time:approvals:{managerId}',                      // TTL: 5 min
  employeeStats: 'time:stats:{companyId}',                          // TTL: 10 min
  suggestions: 'time:suggestions:{employeeId}'                      // TTL: 60 min
};
```

## Backup & Recovery

### Backup Strategy
```sql
-- Daily full backup
pg_dump -Fc timetracking_db > timetracking_full_$(date +%Y%m%d).dump

-- Incremental WAL archiving
archive_command = 'cp %p /var/lib/postgresql/archive/%f'

-- Point-in-time recovery capability
recovery_target_time = '2024-01-15 10:00:00';
```

### Data Validation Scripts
```sql
-- Consistency checks
SELECT 'Orphaned time entries' as issue, COUNT(*) as count
FROM TimeEntry te
LEFT JOIN Employee e ON te.employeeId = e.id
WHERE e.id IS NULL;

SELECT 'Invalid time ranges' as issue, COUNT(*) as count
FROM TimeEntry
WHERE endTime IS NOT NULL AND startTime >= endTime;

SELECT 'Hours mismatch' as issue, COUNT(*) as count
FROM TimeEntry
WHERE endTime IS NOT NULL
  AND ABS(EXTRACT(EPOCH FROM (endTime - startTime))/3600 - hours) > 0.01;
```

## Monitoring & Alerting

### Database Metrics
```sql
-- Query performance monitoring
SELECT
  query,
  calls,
  total_time / 1000 as total_seconds,
  mean_time / 1000 as mean_seconds,
  rows
FROM pg_stat_statements
WHERE query LIKE '%TimeEntry%'
ORDER BY total_time DESC
LIMIT 10;

-- Index usage analysis
SELECT
  schemaname,
  tablename,
  indexname,
  idx_scan,
  idx_tup_read,
  idx_tup_fetch
FROM pg_stat_user_indexes
WHERE tablename = 'TimeEntry'
ORDER BY idx_scan DESC;
```

### Alert Conditions
```sql
-- Slow query alerts (> 5 seconds)
-- High connection count (> 80% of max)
-- Low index hit ratio (< 90%)
-- High dead tuple ratio (> 20%)
-- Replication lag (> 30 seconds)
```

## Future Schema Enhancements

### Planned Additions
```sql
-- Time entry attachments
ALTER TABLE TimeEntry ADD COLUMN attachmentUrls JSONB;

-- Break time tracking
ALTER TABLE TimeEntry ADD COLUMN breakMinutes INTEGER DEFAULT 0;

-- Location tracking (optional)
ALTER TABLE TimeEntry ADD COLUMN location JSONB;

-- Custom fields support
ALTER TABLE TimeEntry ADD COLUMN customFields JSONB;

-- Integration source tracking
ALTER TABLE TimeEntry ADD COLUMN integrationSource VARCHAR(50);
ALTER TABLE TimeEntry ADD COLUMN integrationId VARCHAR(100);
```

### Performance Improvements
- **Partitioning**: By company and date ranges
- **Compression**: For historical data
- **Sharding**: For multi-tenant scaling
- **Read Replicas**: For reporting queries

This comprehensive database mapping ensures the TimeTracking system maintains data integrity, optimal performance, and scalability while supporting complex time tracking workflows and reporting requirements.
