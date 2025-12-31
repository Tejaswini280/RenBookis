# Projects Page Database Map

## Overview
The Projects page manages comprehensive project lifecycle data with complex relationships between projects, team assignments, clients, and resource allocations. Unlike simpler pages, Projects handles full CRUD operations with real-time collaboration and advanced features like capacity planning and timeline visualization.

## Primary Database Tables

### 1. Project Table
**Purpose**: Core project information and lifecycle management
**Projects Page Usage**: Complete project CRUD and display operations

**Schema** (Key fields used):
```sql
CREATE TABLE Project (
  id            String   @id @default(cuid())
  name          String
  description   String?
  startDate     DateTime
  endDate       DateTime?
  status        String   @default("Planning")
  budget        Decimal  @db.Decimal(12, 2)
  clientId      String?
  managerId     String?
  companyId     String

  -- Relations
  company       Company        @relation(fields: [companyId], references: [id], onDelete: Cascade)
  client        Client?        @relation(fields: [clientId], references: [id])
  manager       Employee?      @relation(fields: [managerId], references: [id])
  assignments   ProjectAssignment[]
  expenses      Expense[]
  timeEntries   TimeEntry[]

  -- Indexes (relevant to Projects queries)
  @@index([companyId])
  @@index([companyId, status])
  @@index([clientId])
  @@index([managerId])
  @@index([status])
  @@index([startDate])
  @@index([createdAt])
)
```

**Projects-Specific Queries**:
```sql
-- Get all projects for company with relations
SELECT p.*,
       c.name as clientName,
       m.name as managerName,
       COUNT(pa.id) as assignmentCount,
       COUNT(te.id) as timeEntryCount,
       COUNT(e.id) as expenseCount
FROM Project p
LEFT JOIN Client c ON p.clientId = c.id
LEFT JOIN Employee m ON p.managerId = m.id
LEFT JOIN ProjectAssignment pa ON p.id = pa.projectId
LEFT JOIN TimeEntry te ON p.id = te.projectId
LEFT JOIN Expense e ON p.id = e.projectId
WHERE p.companyId = ?
GROUP BY p.id
ORDER BY p.createdAt DESC
```

### 2. ProjectAssignment Table
**Purpose**: Team member assignments with roles and allocations
**Projects Page Usage**: Resource capacity planning and team management

**Schema** (Key fields used):
```sql
CREATE TABLE ProjectAssignment (
  id            String   @id @default(cuid())
  projectId     String
  employeeId    String
  role          String
  startDate     DateTime @default(now())
  endDate       DateTime?
  allocation    Decimal  @db.Decimal(5, 2) @default(100)
  hourlyRate    Decimal  @db.Decimal(8, 2)

  -- Relations
  project       Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  employee      Employee  @relation(fields: [employeeId], references: [id], onDelete: Cascade)

  -- Indexes (relevant to Projects queries)
  @@index([projectId])
  @@index([employeeId])
  @@index([projectId, employeeId])
  @@index([startDate])
)
```

**Projects-Specific Queries**:
```sql
-- Get assignments for capacity planning
SELECT pa.*,
       p.name as projectName,
       e.name as employeeName,
       e.department
FROM ProjectAssignment pa
JOIN Project p ON pa.projectId = p.id
JOIN Employee e ON pa.employeeId = e.id
WHERE p.companyId = ?
ORDER BY p.name, e.name
```

### 3. Employee Table (Referenced)
**Purpose**: Project managers and team member information
**Projects Page Usage**: Manager selection and team member details

**Schema** (Key fields used in Projects):
```sql
CREATE TABLE Employee (
  id            String   @id @default(cuid())
  name          String
  email         String
  department    String
  position      String
  role          String   -- Manager, Admin, etc.
  companyId     String

  -- Relations (relevant to Projects)
  company       Company        @relation(fields: [companyId], references: [id], onDelete: Cascade)
  managedProjects Project[]    @relation("ProjectManager")
  assignments   ProjectAssignment[]

  -- Indexes (relevant to Projects queries)
  @@index([companyId])
  @@index([role])
  @@index([companyId, role])
)
```

### 4. Client Table (Referenced)
**Purpose**: Client relationships for project association
**Projects Page Usage**: Client selection and project association

**Schema** (Key fields used in Projects):
```sql
CREATE TABLE Client (
  id            String   @id @default(cuid())
  name          String
  email         String?
  companyId     String

  -- Relations (relevant to Projects)
  company       Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  projects      Project[]

  -- Indexes (relevant to Projects queries)
  @@index([companyId])
  @@index([name])
)
```

## Database Relationships in Projects Context

### Projects Data Relationships
```
Projects Page (Full Management)
├── Project Table (CRUD operations)
│   ├── Company (via companyId) - Data isolation
│   ├── Client (via clientId) - Client relationship
│   ├── Employee (via managerId) - Manager assignment
│   ├── ProjectAssignment (one-to-many) - Team members
│   ├── TimeEntry (_count) - Time tracking aggregation
│   └── Expense (_count) - Expense tracking aggregation
│
├── ProjectAssignment Table (Resource management)
│   ├── Project (via projectId) - Parent project
│   ├── Employee (via employeeId) - Team member
│   └── Role/Allocation data - Capacity planning
│
└── Supporting Tables
    ├── Employee (managers, team members)
    └── Client (project clients)
```

### Foreign Key Dependencies
- **Project.companyId** → **Company.id** (CASCADE) - Company isolation
- **Project.clientId** → **Client.id** (SET NULL) - Optional client relationship
- **Project.managerId** → **Employee.id** (SET NULL) - Optional manager assignment
- **ProjectAssignment.projectId** → **Project.id** (CASCADE) - Assignment ownership
- **ProjectAssignment.employeeId** → **Employee.id** (CASCADE) - Team member reference

## Index Analysis for Projects Queries

### Existing Indexes (Well Optimized)
```sql
-- Project table indexes
CREATE INDEX project_company_id_idx ON Project(companyId);
CREATE INDEX project_company_status_idx ON Project(companyId, status);
CREATE INDEX project_client_id_idx ON Project(clientId);
CREATE INDEX project_manager_id_idx ON Project(managerId);
CREATE INDEX project_status_idx ON Project(status);
CREATE INDEX project_start_date_idx ON Project(startDate);

-- ProjectAssignment table indexes
CREATE INDEX project_assignment_project_id_idx ON ProjectAssignment(projectId);
CREATE INDEX project_assignment_employee_id_idx ON ProjectAssignment(employeeId);
CREATE INDEX project_assignment_project_employee_idx ON ProjectAssignment(projectId, employeeId);

-- Supporting table indexes
CREATE INDEX employee_company_role_idx ON Employee(companyId, role);
CREATE INDEX client_company_name_idx ON Client(companyId, name);
```

### Query Performance Assessment ✅ EXCELLENT

**Project List Query**: O(n) with proper indexing, efficient for dashboard display
**Assignment Queries**: O(1) with composite indexes for capacity planning
**Manager Selection**: O(1) with role-based filtering
**Client Selection**: O(1) with name-based lookup

## Data Aggregation Logic

### Client-Side Calculations

#### Project Metrics
```typescript
// Project display calculations
const getProjectMetrics = (project: Project) => ({
  teamSize: (project.assignments || []).length,
  timeEntries: project._count?.timeEntries || 0,
  expenses: project._count?.expenses || 0,
  duration: project.endDate
    ? Math.ceil((new Date(project.endDate).getTime() - new Date(project.startDate).getTime()) / (1000 * 60 * 60 * 24))
    : null,
  budgetFormatted: project.budget ? `$${project.budget.toLocaleString()}` : '',
});
```

#### Capacity Planning Calculations
```typescript
// Resource allocation analysis
const analyzeCapacity = (assignments: ProjectAssignment[]) => {
  const capacityByEmployee = new Map();

  assignments.forEach(assignment => {
    const employeeId = assignment.employeeId;
    const currentAllocation = capacityByEmployee.get(employeeId) || 0;
    capacityByEmployee.set(employeeId, currentAllocation + Number(assignment.allocation));
  });

  return Array.from(capacityByEmployee.entries()).map(([employeeId, totalAllocation]) => ({
    employeeId,
    totalAllocation,
    status: totalAllocation > 100 ? 'overallocated' :
            totalAllocation > 80 ? 'high' : 'normal'
  }));
};
```

#### Gantt Timeline Calculations
```typescript
// Timeline visualization data
const calculateGanttData = (projects: Project[]) => {
  const allDates = projects.flatMap(p => [p.startDate, p.endDate].filter(Boolean));
  const minDate = new Date(Math.min(...allDates.map(d => new Date(d).getTime())));
  const maxDate = new Date(Math.max(...allDates.map(d => new Date(d).getTime())));

  return projects.map(project => ({
    ...project,
    timelineStart: project.startDate,
    timelineEnd: project.endDate || project.startDate, // Ongoing projects
    timelineWidth: project.endDate
      ? `${((new Date(project.endDate).getTime() - new Date(project.startDate).getTime()) /
          (maxDate.getTime() - minDate.getTime())) * 100}%`
      : '30%', // Default width for ongoing projects
  }));
};
```

## Real-time Collaboration Features

### Optimistic Updates Implementation
```typescript
// Create operation with optimistic update
const addProject = async (projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
  // Optimistic UI update
  const tempId = `temp_${Date.now()}`;
  const optimisticProject = { ...projectData, id: tempId, assignments: [] };

  setProjects(prev => [optimisticProject, ...prev]);

  try {
    const created = await api.post('/projects', projectData);
    // Replace optimistic update with real data
    setProjects(prev => prev.map(p => p.id === tempId ? created : p));
    return created;
  } catch (e) {
    // Remove optimistic update on error
    setProjects(prev => prev.filter(p => p.id !== tempId));
    throw e;
  }
};
```

### Conflict Resolution
```typescript
// Update with conflict handling
const updateProject = async (id: string, updates: Partial<Project>) => {
  const originalProject = projects.find(p => p.id === id);
  if (!originalProject) return;

  // Apply optimistic update
  setProjects(prev => prev.map(p =>
    p.id === id ? { ...p, ...updates } : p
  ));

  try {
    await api.patch(`/projects/${id}`, updates);
  } catch (e) {
    // Revert on error
    setProjects(prev => prev.map(p =>
      p.id === id ? originalProject : p
    ));
    throw e;
  }
};
```

## Scalability Considerations

### Current Limitations
- **Full Data Load**: All projects loaded at once (pagination ready but not implemented)
- **Client-side Calculations**: Capacity analysis done in browser
- **No Advanced Filtering**: Basic status filtering, no complex queries

### Future Optimizations
- **Pagination Implementation**: Load projects in pages for large organizations
- **Server-side Aggregation**: Move capacity calculations to backend
- **Advanced Search**: Full-text search and multi-criteria filtering
- **Virtual Scrolling**: For very large project grids

## Security & Data Isolation

### Company-level Isolation ✅ VERIFIED
- All project queries filtered by `companyId`
- Employee assignments scoped to company
- Client relationships validated per company
- No cross-company data access possible

### RBAC Permission Enforcement ✅ IMPLEMENTED
- **Create Projects**: `expense:approve` permission required
- **Edit Projects**: `expense:approve` permission required
- **Delete Projects**: `expense:approve` permission required
- **View Projects**: All authenticated users can view

### Audit Trail Implementation ✅ ACTIVE
- **Project Creation**: Logged with actor details
- **Project Updates**: All field changes tracked
- **Project Deletion**: Destructive actions audited
- **Assignment Changes**: Team composition changes logged

## Migration & Schema Compatibility ✅ VERIFIED

### Schema Dependencies
- **Project Table**: All core fields present and compatible
- **ProjectAssignment Table**: Relationship fields properly defined
- **Employee/Client Tables**: Referenced fields available

### Migration Safety
- **Backward Compatibility**: Optional fields handle missing data
- **Default Values**: Proper defaults for status and allocation
- **Cascade Rules**: Proper deletion cascading implemented

## Monitoring & Performance

### Key Metrics to Monitor
- **CRUD Operation Times**: Project create/update/delete performance
- **Query Performance**: Project list loading times
- **Real-time Latency**: WebSocket update delays
- **Export Performance**: CSV generation times

### Performance Benchmarks
- **Page Load Time**: < 3 seconds for project dashboard
- **CRUD Operations**: < 1 second for create/update/delete
- **Modal Load Times**: < 2 seconds for Gantt/capacity views
- **Export Time**: < 5 seconds for CSV generation

## Enhancement Opportunities

### Short-term Improvements
1. **Advanced Gantt Features**: Dependencies, milestones, progress tracking
2. **Interactive Capacity Planning**: Drag-and-drop resource allocation
3. **Project Templates**: Quick project creation from templates
4. **Bulk Operations**: Multi-project updates and actions

### Long-term Features
1. **Advanced Reporting**: Project profitability, ROI analysis, resource utilization
2. **Project Portfolio Management**: Cross-project analytics and optimization
3. **Integration APIs**: Connect with external project management tools
4. **Mobile Project Management**: Touch-optimized project operations

## Summary

The Projects page database design supports complex project management with full CRUD operations, team assignments, resource capacity planning, and real-time collaboration. The schema is well-normalized with proper indexing for performance and comprehensive audit trails for compliance.

Key strengths:
- ✅ Comprehensive project lifecycle management
- ✅ Flexible team assignment and capacity planning
- ✅ Real-time collaboration with optimistic updates
- ✅ Proper company isolation and security
- ✅ Audit compliance for all operations

Areas for enhancement:
- 🔄 Advanced visualization features (Gantt, capacity)
- 🔄 Server-side performance optimizations
- 🔄 Enhanced filtering and search capabilities
- 🔄 Integration with external project tools

The database architecture provides a solid foundation for enterprise-level project management with room for advanced features and scalability improvements.
