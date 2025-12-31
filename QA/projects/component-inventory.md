# Projects Page Component Inventory

## Page Overview
**Route**: `/app/projects`
**Purpose**: Comprehensive project management interface with CRUD operations, team assignments, resource capacity planning, and project timeline visualization
**Primary Entities**: Projects, Project Assignments, Time Entries, Expenses, Clients
**RBAC Required**: Create/edit permissions for project management roles

## Component Hierarchy & Import Graph

### Main Projects Component
**File**: `src/pages/Projects.tsx`
**Type**: Full CRUD Page Component
**Imports**:
- React hooks: `useState`, `useForm`, `SubmitHandler` from 'react-hook-form', `zodResolver` from '@hookform/resolvers/zod'
- UI Components: `Card`, `Button`, `Badge`, `ConfirmDialog`
- Icons: Multiple from 'lucide-react' (Plus, Edit, Trash2, Users, Calendar, DollarSign, Building2, Clock, Download)
- Hooks: `useProjects`, `useEmployees`, `useBilling`, `useRBAC`, `useAuth`
- Utils: `recordAuditEvent`, `projectSchema`, `downloadCSV`
- Types: `Project`, `ProjectAssignment`

**Key Props/State**:
- Project list management (CRUD operations)
- Form state management (create/edit projects)
- Modal state management (Gantt, Capacity, Delete confirmation)
- Export functionality (CSV download)

**Triggers/Handlers**:
- Project CRUD operations (add/update/delete)
- Form submissions with validation
- Modal toggles (Gantt chart, capacity planning)
- Export functionality
- Audit logging for destructive operations

### ProjectForm Component (Embedded)
**Type**: Form Component with Validation
**Purpose**: Create and edit project details
**Props**:
- `project?: Project` - Project to edit (optional)
- `onSubmit: (data: ProjectFormData) => void` - Submit handler
- `onCancel: () => void` - Cancel handler

**Form Fields**:
- Project Name (text, required)
- Status (select: Active/Completed/On Hold/Cancelled)
- Start Date (date, required)
- End Date (date, optional)
- Budget (number, optional)
- Client (select from clients list)
- Project Manager (select from managers)
- Description (textarea, optional)

**Validation**: Zod schema validation with react-hook-form

### ProjectCard Component (Embedded)
**Type**: Display Component with Actions
**Purpose**: Display individual project information with edit/delete actions
**Props**:
- `project: Project` - Project data to display
- `onEdit: (project: Project) => void` - Edit handler
- `onDelete: (id: string) => void` - Delete handler

**Display Elements**:
- Project name and description
- Status badge with color coding
- Start/end dates
- Budget amount (formatted)
- Team member count
- Time entries count
- Client information
- Edit/delete action buttons (RBAC controlled)

### Modal Components (Embedded)

#### Gantt Modal
**Type**: Timeline Visualization Modal
**Purpose**: Display project timelines in Gantt chart format
**Features**:
- Project list with timeline bars
- Start/end date visualization
- Horizontal scrolling for timeline view

#### Capacity Planning Modal
**Type**: Resource Allocation Table Modal
**Purpose**: Display team capacity and project allocations
**Features**:
- Project-member allocation matrix
- Allocation percentages with color coding
- Role-based capacity tracking
- Over-allocation warnings (red > 100%, yellow > 80%)

#### Delete Confirmation Modal
**Type**: Confirmation Dialog
**Purpose**: Confirm destructive project deletion
**Features**:
- Danger variant styling
- Warning about permanent data loss
- Audit logging on confirmation

## Projects Page Structure Components

### Header Section
- **Title**: "Projects" (h1)
- **Subtitle**: "Manage your projects and team assignments"
- **Action Buttons**: Gantt, Capacity, Export, New Project (RBAC controlled)

### Project Form Section (Conditional)
- **Create Form**: Displayed when adding new project
- **Edit Form**: Displayed when editing existing project
- **Validation**: Real-time form validation with error display

### Projects Grid
- **Type**: Responsive card grid (1 column mobile, 2 columns tablet, 3 columns desktop)
- **Content**: ProjectCard components for each project
- **Empty State**: No projects message with create project call-to-action

### Modal Overlays
- **Backdrop**: Semi-transparent overlay with click-to-close
- **Positioning**: Centered modal dialogs
- **Responsive**: Full-screen on mobile, contained on desktop

## Projects Hooks & Data Flow

### useProjects Hook
**File**: `src/hooks/useProjects.ts`
**API Calls**:
- GET `/projects` - Fetch all projects with relations
- POST `/projects` - Create new project
- PATCH `/projects/:id` - Update existing project
- DELETE `/projects/:id` - Delete project
- GET `/projects/:id/assignments` - Get project assignments
- POST `/projects/:id/assignments` - Add project assignment
- PATCH `/projects/:id/assignments/:id` - Update assignment
- DELETE `/projects/:id/assignments/:id` - Remove assignment

**Data Usage in Projects**:
- `projects` array for grid display
- CRUD operations for project management
- Real-time updates via WebSocket subscriptions
- Optimistic updates with error rollback

### Supporting Hooks
- **useEmployees**: Manager selection and employee data
- **useBilling**: Client selection for project association
- **useRBAC**: Permission checks for CRUD operations
- **useAuth**: User context for audit logging

## UI Elements Inventory

### Form Elements (ProjectForm)

#### Text Inputs
- **Project Name**: Single-line text input with validation
- **Budget**: Number input with decimal support and placeholder
- **Description**: Multi-line textarea (3 rows)

#### Date Inputs
- **Start Date**: HTML5 date picker with validation
- **End Date**: HTML5 date picker (optional)

#### Select Dropdowns
- **Status**: 5 options (Planning, Active, Completed, On Hold, Cancelled)
- **Client**: Dynamic list from clients API
- **Project Manager**: Filtered list of managers/administrators

#### Form Actions
- **Submit Button**: Dynamic text ("Create Project" / "Update Project")
- **Cancel Button**: Ghost variant, closes form

### Display Elements (ProjectCard)

#### Project Information
- **Title**: Project name (semibold, large)
- **Description**: Project description (muted text)
- **Status Badge**: Color-coded status indicator

#### Project Metrics
- **Dates**: Start date and end date with calendar icons
- **Budget**: Formatted currency amount with dollar sign icon
- **Team Size**: Member count with users icon
- **Time Entries**: Entry count with clock icon
- **Client**: Client name with building icon

#### Action Controls
- **Edit Button**: Pencil icon, opens edit form
- **Delete Button**: Trash icon, opens confirmation dialog
- **RBAC Protection**: Only visible for users with 'expense:approve' permission

### Modal Elements

#### Gantt Modal
- **Timeline Bars**: Visual representation of project duration
- **Project Names**: Listed vertically with timeline bars
- **Scrollable Container**: Horizontal scrolling for timeline view

#### Capacity Modal
- **Data Table**: Project-member allocation matrix
- **Color Coding**: Allocation percentages with status colors
- **Headers**: Project, Member, Role, Allocation %
- **Over-allocation Indicators**: Red (>100%), Yellow (>80%), Green (normal)

#### Delete Modal
- **Danger Styling**: Red accent colors and warning icon
- **Warning Text**: Clear explanation of permanent data loss
- **Confirmation Actions**: Confirm/Cancel buttons

## Interactive Elements & Behaviors

### CRUD Operations
| Action | Trigger | API Call | UI Feedback | Error Handling |
|--------|---------|----------|-------------|----------------|
| Create | Form submit | POST /projects | Form closes, success toast | Form validation errors |
| Read | Page load | GET /projects | Grid populates | Loading spinner |
| Update | Form submit | PATCH /projects/:id | Form closes, optimistic update | Revert on error |
| Delete | Button click | DELETE /projects/:id | Confirmation dialog, audit log | Alert on failure |

### Modal Interactions
| Modal | Open Trigger | Close Triggers | Content |
|-------|--------------|----------------|---------|
| Create/Edit | New Project/Edit button | Cancel, Submit, Backdrop click | ProjectForm |
| Gantt | Gantt button | Close button, Backdrop click | Timeline visualization |
| Capacity | Capacity button | Close button, Backdrop click | Allocation table |
| Delete | Delete button | Cancel, Confirm, Backdrop click | Confirmation dialog |

### Advanced Features
| Feature | Implementation | Data Source | User Benefit |
|---------|----------------|-------------|--------------|
| Export to CSV | Dynamic import of csv utility | Projects array | Data portability |
| Real-time Updates | WebSocket subscriptions | Server events | Live collaboration |
| Optimistic Updates | Local state updates | API responses | Immediate UI feedback |
| Audit Logging | recordAuditEvent utility | User actions | Compliance tracking |

## Data Processing Logic

### Project Calculations
```typescript
// Status color coding
const getStatusColor = (status: string) => {
  switch (status) {
    case 'Active': return 'bg-green-100 text-green-800';
    case 'Completed': return 'bg-blue-100 text-blue-800';
    case 'On Hold': return 'bg-yellow-100 text-yellow-800';
    case 'Cancelled': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

// Budget formatting
const formatBudget = (budget?: number) => {
  return budget ? `$${budget.toLocaleString()}` : '';
};

// Team size calculation
const getTeamSize = (assignments?: ProjectAssignment[]) => {
  return assignments?.length || 0;
};
```

### Form Data Transformation
```typescript
// Form submission processing
const handleSubmit = async (data: ProjectFormData) => {
  const processedData = {
    ...data,
    budget: data.budget ? parseFloat(data.budget) : undefined,
    startDate: new Date(data.startDate),
    endDate: data.endDate ? new Date(data.endDate) : undefined,
  };

  if (editingProject) {
    await updateProject(editingProject.id, processedData);
  } else {
    await addProject({
      ...processedData,
      companyId: '', // Set by backend
    });
  }
};
```

## Status Classification

### Fully Working ✅
- Complete CRUD operations for projects
- Form validation and error handling
- Real-time updates and optimistic UI
- Modal dialogs (Gantt, Capacity, Delete confirmation)
- RBAC permission controls
- Export functionality
- Responsive design across all screen sizes
- Audit logging for destructive operations

### Partially Working ⚠️
- Gantt chart visualization (basic timeline bars, no advanced Gantt features)
- Capacity planning (basic table, no interactive allocation)
- Client/manager selection (functional but basic UI)

### Needs Enhancement 🔄
- Advanced Gantt features (dependencies, milestones, progress tracking)
- Interactive capacity planning (drag-and-drop allocation)
- Project templates and duplication
- Advanced filtering and search
- Bulk operations for multiple projects

## Notes
- **Complex CRUD Page**: Unlike navigation hubs, Projects is a full-featured management interface
- **Multiple Modals**: Three distinct modal types for different project views
- **Real-time Collaboration**: WebSocket support for live project updates
- **Audit Compliance**: Full audit trail for project lifecycle events
- **Resource Management**: Capacity planning and team allocation features
- **Data Export**: CSV export functionality for project reporting

The Projects page represents the most complex page audited so far, combining CRUD operations, advanced visualizations, resource management, and collaborative features into a comprehensive project management interface.
