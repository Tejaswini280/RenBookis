# Projects Page API Map

## Overview
The Projects page provides comprehensive project management functionality with full CRUD operations, team assignments, resource capacity planning, and project timeline visualization. Unlike simpler navigation pages, Projects interacts extensively with multiple API endpoints for complete project lifecycle management.

## Primary API Endpoints

### 1. GET /projects
**Purpose**: Fetch all projects with complete relationship data for project management dashboard
**File**: `server/src/routes/projects.ts`
**Method**: GET
**Auth**: Required (`authMiddleware()`)
**Query Params**:
- `page`: Pagination page number (default: 1)
- `limit`: Records per page (default: 20, max: 100)
- `status`: Filter by project status
- `clientId`: Filter by client
- `managerId`: Filter by project manager
- `search`: Search in project names/descriptions

**Request**:
```typescript
// From useProjects hook
await api.get('/projects');
```

**Response Structure**:
```json
[
  {
    "id": "proj_123",
    "name": "Website Redesign",
    "description": "Complete overhaul of company website",
    "startDate": "2024-01-15",
    "endDate": "2024-03-30",
    "status": "Active",
    "budget": 50000.00,
    "clientId": "client_456",
    "managerId": "emp_789",
    "companyId": "comp_123",
    "client": {
      "id": "client_456",
      "name": "ABC Corporation"
    },
    "manager": {
      "id": "emp_789",
      "name": "John Manager"
    },
    "assignments": [
      {
        "id": "assign_123",
        "employeeId": "emp_111",
        "role": "Developer",
        "allocation": 80.0,
        "hourlyRate": 75.00
      }
    ],
    "_count": {
      "expenses": 12,
      "timeEntries": 45
    }
  }
]
```

**Projects Page Usage**:
- **Project Grid**: Complete project list for dashboard display
- **Project Cards**: Individual project information with metrics
- **Gantt View**: Timeline data for project visualization
- **Capacity Planning**: Assignment data for resource allocation
- **Export**: Raw data for CSV generation

### 2. POST /projects
**Purpose**: Create new projects with all required fields and relationships
**Method**: POST
**Auth**: Required with project creation permissions
**Request Body**:
```json
{
  "name": "New Project",
  "description": "Project description",
  "startDate": "2024-01-15",
  "endDate": "2024-03-30",
  "status": "Active",
  "budget": 50000.00,
  "clientId": "client_456",
  "managerId": "emp_789"
}
```

**Response**: Created project object with generated ID and timestamps

### 3. PATCH /projects/:id
**Purpose**: Update existing project information and relationships
**Method**: PATCH
**Auth**: Required with project edit permissions
**Request Body**: Partial project object with fields to update
**Response**: Updated project object

### 4. DELETE /projects/:id
**Purpose**: Permanently remove projects and associated data
**Method**: DELETE
**Auth**: Required with project deletion permissions
**Response**: Success confirmation
**Side Effects**: Cascading deletion of assignments, time entries, expenses

## Secondary API Endpoints

### Project Assignment Management
**Base Path**: `/projects/:id/assignments`

#### GET /projects/:id/assignments
**Purpose**: Fetch team assignments for specific project
**Response**: Array of project assignments with employee details

#### POST /projects/:id/assignments
**Purpose**: Add team member to project with role and allocation
**Request Body**:
```json
{
  "employeeId": "emp_123",
  "role": "Developer",
  "allocation": 80.0,
  "hourlyRate": 75.00,
  "startDate": "2024-01-15",
  "endDate": "2024-03-30"
}
```

#### PATCH /projects/:id/assignments/:assignmentId
**Purpose**: Update assignment details (allocation, role, dates)

#### DELETE /projects/:id/assignments/:assignmentId
**Purpose**: Remove team member from project

### Supporting Data Endpoints
**Purpose**: Populate form dropdowns and reference data

#### GET /employees (from useEmployees)
- **Purpose**: Project manager selection
- **Filter**: `role === 'Manager' || role === 'Admin'`

#### GET /billing (from useBilling)
- **Purpose**: Client selection for project association
- **Data**: `clients` array for dropdown population

## Data Processing Logic

### Project CRUD Operations

#### Create Project
```typescript
const handleSubmit = async (data: ProjectFormData) => {
  const processedData = {
    ...data,
    budget: data.budget ? parseFloat(data.budget) : undefined,
    startDate: new Date(data.startDate),
    endDate: data.endDate ? new Date(data.endDate) : undefined,
  };

  const newProject = await addProject({
    ...processedData,
    companyId: '', // Backend sets this
  });

  // Optimistic UI update
  setProjects(prev => [newProject, ...prev]);
  setShowForm(false);
};
```

#### Update Project
```typescript
const updateProject = async (id: string, updates: Partial<Project>) => {
  // Optimistic update
  setProjects(prev => prev.map(project =>
    project.id === id ? { ...project, ...updates } : project
  ));

  try {
    await api.patch(`/projects/${id}`, updates);
  } catch (e) {
    // Revert optimistic update on error
    setProjects(prev => prev.map(project =>
      project.id === id ? { ...project, ...updates } : project
    ));
    throw e;
  }
};
```

### Advanced Features

#### Gantt Chart Data Processing
```typescript
// Simple timeline calculation for Gantt view
const getGanttData = (projects: Project[]) => {
  return projects.map(project => ({
    id: project.id,
    name: project.name,
    startDate: project.startDate,
    endDate: project.endDate,
    duration: project.endDate
      ? Math.ceil((new Date(project.endDate).getTime() - new Date(project.startDate).getTime()) / (1000 * 60 * 60 * 24))
      : null,
    status: project.status
  }));
};
```

#### Capacity Planning Calculations
```typescript
// Resource allocation analysis
const getCapacityData = (projects: Project[]) => {
  return projects.flatMap(project =>
    (project.assignments || []).map(assignment => ({
      projectName: project.name,
      employeeName: assignment.employee?.name,
      role: assignment.role,
      allocation: Number(assignment.allocation),
      isOverallocated: Number(assignment.allocation) > 100,
      isHighAllocation: Number(assignment.allocation) > 80
    }))
  );
};
```

#### CSV Export Processing
```typescript
const exportToCSV = () => {
  const csvData = projects.map(project => ({
    id: project.id,
    name: project.name,
    status: project.status,
    budget: project.budget ?? '',
    client: project.client?.name ?? '',
    manager: project.manager?.name ?? '',
    assignments: (project.assignments || []).length,
    createdAt: project.createdAt,
  }));

  // Dynamic import to avoid bundle bloat
  import('../utils/csv').then(({ downloadCSV }) =>
    downloadCSV(csvData, 'projects')
  );
};
```

## Database Relationships

### Projects Data Flow
```
Projects Page (Full Management)
├── Project Table
│   ├── Company (via companyId) - Data isolation
│   ├── Client (via clientId) - Client relationship
│   ├── Employee (via managerId) - Manager assignment
│   └── ProjectAssignment (one-to-many) - Team members
│
├── ProjectAssignment Table
│   ├── Project (via projectId) - Parent project
│   └── Employee (via employeeId) - Team member
│
└── Supporting Tables
    ├── TimeEntry (_count via aggregation)
    └── Expense (_count via aggregation)
```

### Key Foreign Key Dependencies
- **Project.companyId** → **Company.id** (CASCADE)
- **Project.clientId** → **Client.id** (SET NULL - optional)
- **Project.managerId** → **Employee.id** (SET NULL - optional)
- **ProjectAssignment.projectId** → **Project.id** (CASCADE)
- **ProjectAssignment.employeeId** → **Employee.id** (CASCADE)

## Real-time Updates

### WebSocket Integration
```typescript
// From useProjects hook
const unsub = subscribeProjects(
  (project) => setProjects(prev => [project, ...prev]),        // New project
  (project) => setProjects(prev => prev.map(p => p.id === project.id ? project : p)), // Updated project
  (deleted) => setProjects(prev => prev.filter(p => p.id !== deleted.id)) // Deleted project
);
```

### Live Collaboration Features
- **Project Creation**: Real-time addition to all users' views
- **Status Updates**: Live status changes across team
- **Assignment Changes**: Real-time team composition updates
- **Deletion Events**: Immediate removal from all views

## Performance Considerations

### Data Fetching Strategy
- **Complete Load**: Single API call loads all project data with relations
- **Lazy Loading**: Assignment details loaded on-demand for performance
- **Pagination Ready**: Backend supports pagination for large project lists

### Optimization Opportunities
- **Incremental Loading**: Load project details only when expanded
- **Virtual Scrolling**: For very large project grids
- **Background Sync**: Periodic refresh for stale data

## Error Handling

### CRUD Operation Errors
- **Create/Update**: Form validation with user-friendly error messages
- **Delete**: Confirmation dialog with clear warnings about data loss
- **Network Issues**: Graceful degradation with retry options
- **Permission Errors**: Clear messaging about access restrictions

### Advanced Feature Errors
- **Export Failure**: Fallback messaging if CSV generation fails
- **Modal Loading**: Error states for Gantt and capacity views
- **Real-time Disconnect**: Automatic reconnection with user notification

## Security Considerations

### Data Access Control
- **Company Isolation**: All project queries filtered by companyId
- **RBAC Permissions**: CRUD operations protected by granular permissions
- **Assignment Security**: Users can only see projects they're assigned to (where applicable)

### Audit Trail
- **Project Lifecycle**: All create/update/delete operations logged
- **Assignment Changes**: Team composition changes tracked
- **Export Events**: Data export activities recorded

## Monitoring & Analytics

### Usage Tracking
- **CRUD Operations**: Project creation/update/deletion frequency
- **Modal Usage**: Gantt and capacity planning feature adoption
- **Export Activity**: CSV download usage patterns
- **Form Completion**: Project creation success rates

### Performance Metrics
- **Load Times**: Project grid rendering performance
- **API Response Times**: CRUD operation latency
- **Modal Performance**: Gantt and capacity view load times
- **Export Performance**: CSV generation and download times

## Future Enhancements

### Planned API Integrations
- **Advanced Gantt**: Dependencies, milestones, critical path analysis
- **Interactive Capacity**: Drag-and-drop resource allocation
- **Project Templates**: Pre-configured project structures
- **Advanced Reporting**: Project profitability and ROI analytics

### UI Improvements
- **Kanban View**: Alternative project visualization
- **Advanced Filtering**: Multi-criteria project search and filter
- **Bulk Operations**: Multi-project actions and updates
- **Mobile Optimization**: Touch-friendly project management

The Projects page API architecture supports comprehensive project management with full CRUD operations, real-time collaboration, advanced visualization features, and extensive relationship management across projects, assignments, and team resources.
