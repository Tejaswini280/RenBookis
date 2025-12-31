# API Map - Resources Page

## Executive Summary
API mapping for the Resources page, which currently has no API integration but requires comprehensive backend support for resource allocation management.

**Current Status**: No API integration (static mock data)
**Planned APIs**: 6+ endpoints for resource management
**Database Tables**: ResourceAllocations, ResourceUtilization (planned)
**Authentication**: JWT + RBAC required
**Caching Strategy**: React Query with 5-minute TTL

## Current Implementation

### No Active API Calls
The Resources page currently displays static mock data with no backend integration.

**Static Data Sources**:
- Team Capacity: "75%" (hardcoded)
- Overallocated Count: "3" (hardcoded)
- Available Time: "120h" (hardcoded)

## Planned API Architecture

### 1. Resource Overview APIs

#### GET `/api/resources/overview`
**Purpose**: Get high-level resource utilization metrics
**Method**: GET
**Auth Required**: Yes (JWT)
**RBAC Required**: None (authenticated users)
**Query Parameters**:
- `companyId`: String (from auth context)
- `period`: String (optional, default: 'current_month')

**Response**:
```typescript
{
  success: true,
  data: {
    teamCapacity: {
      averageAllocation: number, // 0-100 percentage
      totalMembers: number,
      allocatedMembers: number
    },
    overallocated: {
      count: number,
      members: Array<{id: string, name: string, allocation: number}>
    },
    availableTime: {
      totalHours: number,
      utilizedHours: number,
      remainingHours: number
    }
  }
}
```

**Database Query**:
```sql
-- Team capacity calculation
SELECT
  AVG(allocation_percentage) as average_allocation,
  COUNT(DISTINCT employee_id) as total_members,
  COUNT(DISTINCT CASE WHEN allocation_percentage > 100 THEN employee_id END) as allocated_members
FROM resource_allocations
WHERE company_id = $1
  AND (start_date <= CURRENT_DATE AND (end_date IS NULL OR end_date >= CURRENT_DATE));

-- Available time calculation (simplified)
SELECT
  SUM(available_hours - utilized_hours) as remaining_hours
FROM employee_capacity
WHERE company_id = $1 AND period = $2;
```

### 2. Resource Allocation APIs

#### GET `/api/resources/allocations`
**Purpose**: Get detailed resource allocation matrix
**Method**: GET
**Auth Required**: Yes
**RBAC Required**: None
**Query Parameters**:
- `companyId`: String
- `startDate`: String (optional)
- `endDate`: String (optional)
- `projectId`: String (optional, filter by project)
- `employeeId`: String (optional, filter by employee)

**Response**:
```typescript
{
  success: true,
  data: {
    allocations: Array<{
      id: string,
      employeeId: string,
      employeeName: string,
      projectId: string,
      projectName: string,
      allocationPercentage: number,
      startDate: string,
      endDate?: string,
      status: 'active' | 'planned' | 'completed'
    }>,
    summary: {
      totalEmployees: number,
      totalProjects: number,
      overallocatedCount: number,
      underallocatedCount: number
    }
  }
}
```

**Database Query**:
```sql
SELECT
  ra.id,
  e.name as employee_name,
  p.name as project_name,
  ra.allocation_percentage,
  ra.start_date,
  ra.end_date,
  ra.status
FROM resource_allocations ra
JOIN employees e ON ra.employee_id = e.id
JOIN projects p ON ra.project_id = p.id
WHERE ra.company_id = $1
  AND ra.start_date <= $3 AND (ra.end_date IS NULL OR ra.end_date >= $2)
ORDER BY e.name, ra.start_date;
```

#### POST `/api/resources/allocations`
**Purpose**: Create new resource allocation
**Method**: POST
**Auth Required**: Yes
**RBAC Required**: `resource:manage` or `project:manage`
**Request Body**:
```typescript
{
  employeeId: string,
  projectId: string,
  allocationPercentage: number (1-100),
  startDate: string,
  endDate?: string,
  notes?: string
}
```

**Validation Rules**:
- Employee must exist and be active
- Project must exist and be active
- Allocation percentage must be 1-100
- Date range must be valid
- No overlapping allocations for same employee
- Total allocation for employee shouldn't exceed 100%

#### PUT `/api/resources/allocations/:id`
**Purpose**: Update resource allocation
**Method**: PUT
**Auth Required**: Yes
**RBAC Required**: `resource:manage` or `project:manage`
**Same validation as POST**

#### DELETE `/api/resources/allocations/:id`
**Purpose**: Remove resource allocation
**Method**: DELETE
**Auth Required**: Yes
**RBAC Required**: `resource:manage` or `project:manage`

### 3. Resource Conflict APIs

#### GET `/api/resources/conflicts`
**Purpose**: Identify resource allocation conflicts
**Method**: GET
**Auth Required**: Yes
**RBAC Required**: None
**Response**:
```typescript
{
  success: true,
  data: {
    overallocated: Array<{
      employeeId: string,
      employeeName: string,
      totalAllocation: number,
      projects: Array<{projectName: string, allocation: number}>
    }>,
    dateConflicts: Array<{
      employeeId: string,
      employeeName: string,
      conflictingProjects: Array<string>,
      dateRange: {start: string, end: string}
    }>
  }
}
```

### 4. Capacity Planning APIs

#### GET `/api/resources/capacity`
**Purpose**: Get employee capacity and availability
**Method**: GET
**Auth Required**: Yes
**RBAC Required**: None
**Query Parameters**:
- `employeeId`: String (optional)
- `period`: String (month/year)

**Response**:
```typescript
{
  success: true,
  data: {
    employees: Array<{
      id: string,
      name: string,
      totalCapacity: number, // hours per period
      allocatedHours: number,
      availableHours: number,
      allocations: Array<{
        projectName: string,
        hours: number,
        percentage: number
      }>
    }>
  }
}
```

### 5. Bulk Operations APIs

#### POST `/api/resources/allocations/bulk`
**Purpose**: Bulk create/update allocations
**Method**: POST
**Auth Required**: Yes
**RBAC Required**: `resource:manage`
**Request Body**:
```typescript
{
  allocations: Array<{
    employeeId: string,
    projectId: string,
    allocationPercentage: number,
    startDate: string,
    endDate?: string
  }>,
  mode: 'create' | 'update' | 'replace' // replace = delete existing first
}
```

## Database Schema Design

### ResourceAllocations Table
```sql
CREATE TABLE resource_allocations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  allocation_percentage INTEGER NOT NULL CHECK (allocation_percentage >= 1 AND allocation_percentage <= 100),
  start_date DATE NOT NULL,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'planned', 'completed')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT REFERENCES users(id),
  updated_by TEXT REFERENCES users(id),

  -- Constraints
  CONSTRAINT valid_date_range CHECK (end_date IS NULL OR end_date >= start_date),
  CONSTRAINT unique_employee_project_dates EXCLUDE (
    employee_id WITH =,
    project_id WITH =,
    daterange(start_date, COALESCE(end_date, 'infinity'::date)) WITH &&
  ) WHERE (status = 'active')
);

-- Indexes
CREATE INDEX idx_resource_allocations_company ON resource_allocations(company_id);
CREATE INDEX idx_resource_allocations_employee ON resource_allocations(employee_id);
CREATE INDEX idx_resource_allocations_project ON resource_allocations(project_id);
CREATE INDEX idx_resource_allocations_dates ON resource_allocations(start_date, end_date);
CREATE INDEX idx_resource_allocations_status ON resource_allocations(status);
```

### EmployeeCapacity Table (Future)
```sql
CREATE TABLE employee_capacity (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  available_hours INTEGER NOT NULL DEFAULT 160, -- 40 hours/week * 4 weeks
  utilized_hours INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(company_id, employee_id, period_start)
);
```

## Caching Strategy

### React Query Configuration
```typescript
// Resource overview - 5 minutes
const { data: overview } = useQuery({
  queryKey: ['resources', 'overview', companyId],
  queryFn: () => api.get('/api/resources/overview'),
  staleTime: 5 * 60 * 1000, // 5 minutes
});

// Allocations - 2 minutes (more dynamic)
const { data: allocations } = useQuery({
  queryKey: ['resources', 'allocations', filters],
  queryFn: () => api.get('/api/resources/allocations', filters),
  staleTime: 2 * 60 * 1000, // 2 minutes
});
```

### Redis Caching (Backend)
- **Overview Data**: 10-minute TTL
- **Allocation Lists**: 5-minute TTL
- **Capacity Data**: 15-minute TTL
- **Invalidation**: On allocation changes

## Error Handling Patterns

### Validation Errors (400)
```typescript
{
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Invalid resource allocation',
    details: {
      allocationPercentage: 'Must be between 1 and 100',
      dateRange: 'End date must be after start date'
    }
  }
}
```

### Conflict Errors (409)
```typescript
{
  success: false,
  error: {
    code: 'ALLOCATION_CONFLICT',
    message: 'Employee is already allocated to another project in this period',
    details: {
      employeeId: 'emp_123',
      conflictingProject: 'Project Alpha',
      dateRange: { start: '2024-01-01', end: '2024-01-31' }
    }
  }
}
```

### Authorization Errors (403)
```typescript
{
  success: false,
  error: {
    code: 'INSUFFICIENT_PERMISSIONS',
    message: 'You do not have permission to manage resource allocations',
    details: { required: ['resource:manage'] }
  }
}
```

## Performance Considerations

### Query Optimization
- **Compound Indexes**: employee_id + date ranges
- **Partitioning**: By company_id for large deployments
- **Materialized Views**: For complex capacity calculations
- **Connection Pooling**: Optimized pool size

### Response Time Targets
- **Overview API**: < 500ms
- **Allocations List**: < 1s (with pagination)
- **Create/Update**: < 200ms
- **Bulk Operations**: < 5s

## Security Considerations

### Data Isolation
- **Company Scoping**: All queries filtered by company_id
- **Access Control**: RBAC permissions for sensitive operations
- **Audit Logging**: All allocation changes logged

### Input Validation
- **Date Validation**: Prevent invalid date ranges
- **Percentage Limits**: 1-100% allocation limits
- **Reference Integrity**: Valid employee/project IDs
- **Business Rules**: No overallocation without warnings

## Migration Strategy

### Phase 1: Basic Allocation Tracking
1. Create ResourceAllocations table
2. Implement basic CRUD APIs
3. Add to UI with simple form

### Phase 2: Capacity Management
1. Add EmployeeCapacity table
2. Implement capacity calculation APIs
3. Add capacity visualization

### Phase 3: Advanced Features
1. Conflict detection
2. Bulk operations
3. Advanced reporting

## Testing Strategy

### Unit Tests
- API validation logic
- Business rule enforcement
- Date range calculations

### Integration Tests
- Full allocation workflows
- Conflict detection
- Capacity calculations

### E2E Tests
- Complete allocation management flow
- Bulk operations
- Error scenarios

## Monitoring & Observability

### Key Metrics
- API response times
- Allocation creation rate
- Conflict detection accuracy
- Cache hit rates

### Alerts
- High error rates on allocation APIs
- Performance degradation
- Data consistency issues

## Conclusion

The Resources page requires comprehensive API development to support resource allocation management. The planned API suite includes overview metrics, detailed allocation management, conflict detection, and capacity planning. Database design focuses on proper constraints and indexing for performance. Security emphasizes company data isolation and proper RBAC controls.
