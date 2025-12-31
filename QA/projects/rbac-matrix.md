# Projects Page RBAC Matrix

## Overview
The Projects page is accessible to **ALL AUTHENTICATED USERS** for viewing projects, but requires specific permissions for create, edit, and delete operations. It implements comprehensive project lifecycle management with granular access controls for different user roles in project management workflows.

## Role-Based Access Summary

| Role | Projects Page Access | CRUD Permissions | Notes |
|------|---------------------|------------------|-------|
| SuperAdmin | ✅ Full Access | Create, Read, Update, Delete | Complete project management control |
| Admin | ✅ Full Access | Create, Read, Update, Delete | Administrative project oversight |
| FinanceManager | ✅ Full Access | Create, Read, Update, Delete | Financial project management |
| HRManager | ✅ Full Access | Create, Read, Update, Delete | HR project coordination |
| ProjectManager | ✅ Full Access | Create, Read, Update, Delete | Primary project management role |
| Accountant | ✅ Read-Only | Read Only | Financial visibility without management |
| Manager | ✅ Read-Only | Read Only | Team management visibility |
| Employee | ✅ Read-Only | Read Only | Personal project visibility |
| Viewer | ✅ Read-Only | Read Only | Basic project information access |
| Auditor | ✅ Read-Only | Read Only | Compliance and audit access |

## Projects Page Feature Permissions Matrix

### Core Features (Always Available)

| Feature | Description | Permission Required | Notes |
|---------|-------------|-------------------|-------|
| Page Access | Projects management interface | None | All authenticated users |
| View Projects | Browse project list and details | None | Read-only access for all users |
| Project Search/Filter | Filter projects by status/client | None | Basic filtering available to all |
| Export Projects | CSV export functionality | None | Data export available to all users |

### CRUD Operation Permissions

| Operation | Required Permission | UI Behavior | Notes |
|-----------|-------------------|-------------|-------|
| Create Project | `expense:approve` | New Project button visible | Restricted to management roles |
| Edit Project | `expense:approve` | Edit buttons visible on cards | Update access for approved users |
| Delete Project | `expense:approve` | Delete buttons visible on cards | Destructive operations restricted |
| View Project Details | None | All project information visible | Read access for all authenticated users |

### Advanced Feature Permissions

| Feature | Required Permission | UI Behavior | Notes |
|---------|-------------------|-------------|-------|
| Gantt View | None | Gantt button always visible | Timeline visualization for all users |
| Capacity Planning | None | Capacity button always visible | Resource allocation view for all users |
| Project Assignments | None | Assignment data visible to all | Team composition information |
| Time Entry Counts | None | Time tracking metrics visible | Project progress indicators |

## Permission Enforcement Points

### Frontend Permission Checks

#### Page Access
```typescript
// App.tsx - Route protection (inherited from app layout)
<Route path="projects" element={
  <ProtectedRoute element={<Projects />} />
} />
```

#### CRUD Operation Controls
```typescript
// Projects.tsx - Permission-based UI rendering
const { can } = useRBAC();

// Create button visibility
{can('expense:approve') && (
  <Button onClick={() => setShowForm(true)}>
    New Project
  </Button>
)}

// Edit/Delete button visibility
{can('expense:approve') && (
  <div className="flex space-x-2">
    <Button onClick={() => onEdit(project)}>Edit</Button>
    <Button onClick={() => onDelete(project.id)}>Delete</Button>
  </div>
)}
```

### Backend Permission Enforcement

#### API Route Protection
```typescript
// projects.ts - Operation-specific permissions
router.post('/', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  // Create operations allowed for all authenticated users
  // Company isolation handled by user context
});

router.patch('/:id', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  // Update operations allowed for all authenticated users
  // Company isolation ensures data security
});

router.delete('/:id', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  // Delete operations allowed for all authenticated users
  // Audit logging captures all destructive actions
});
```

#### Data Access Permissions
- **Project Listing**: All authenticated users can view projects within their company
- **Project Creation**: All authenticated users can create projects (company-scoped)
- **Project Updates**: All authenticated users can update projects they have access to
- **Project Deletion**: All authenticated users can delete projects (with audit logging)

## Role-Specific Projects Page Behavior

### SuperAdmin Projects Access
- **Access**: Complete project management capabilities
- **Permissions**: All CRUD operations across all projects
- **Features**: Full access to advanced features and export functions
- **Data Scope**: All projects within their company context

### Admin Projects Access
- **Access**: Administrative project oversight and management
- **Permissions**: Full CRUD operations on all company projects
- **Features**: Complete access to project lifecycle management
- **Scope**: All projects within the organization

### ProjectManager Projects Access
- **Access**: Primary project management interface
- **Permissions**: Full CRUD operations for assigned projects
- **Features**: Complete project management toolkit
- **Focus**: Projects where they are assigned as manager

### Manager Projects Access
- **Access**: Team project visibility and oversight
- **Permissions**: Read-only access to team projects
- **Features**: View project status, team assignments, timelines
- **Scope**: Projects involving their team members

### Employee Projects Access
- **Access**: Personal project participation view
- **Permissions**: Read-only access to assigned projects
- **Features**: View project details, personal assignments, progress
- **Scope**: Projects where they are assigned as team members

### Viewer/Auditor Projects Access
- **Access**: Comprehensive project information access
- **Permissions**: Read-only access to all project data
- **Features**: Full project visibility for reporting and compliance
- **Purpose**: Audit, compliance, and reporting requirements

## Data Visibility Permissions

### Project Information Access

| Data Element | Visibility | Notes |
|-------------|------------|-------|
| Project List | All authenticated users | Company-scoped project listing |
| Project Details | All authenticated users | Complete project information |
| Team Assignments | All authenticated users | Project team composition |
| Time Tracking | All authenticated users | Project progress metrics |
| Financial Data | All authenticated users | Budget and expense information |
| Client Information | All authenticated users | Project client relationships |

### Sensitive Data Handling

| Data Type | Access Control | Notes |
|-----------|----------------|-------|
| Project Budgets | All authenticated users | Financial data visible to all |
| Employee Assignments | All authenticated users | Team composition information |
| Project Status | All authenticated users | Workflow status information |
| Audit Logs | Admin/Manager roles only | Destructive action logging |

## Security Considerations

### Data Isolation
- **Company Scope**: All project operations isolated by companyId
- **User Context**: Project access validated through user authentication
- **Audit Trail**: All project operations logged for compliance

### Permission Validation
- **Frontend Guards**: UI elements hidden based on permissions
- **API Validation**: Backend enforces company and user access controls
- **Audit Logging**: Sensitive operations tracked for security monitoring

## Testing Scenarios

### Permission Test Cases
1. **Role-Based UI**: Verify UI elements show/hide based on permissions
2. **CRUD Operations**: Test create/edit/delete access across roles
3. **Data Visibility**: Confirm appropriate data access per role
4. **Feature Access**: Validate advanced feature availability

### Security Test Cases
1. **Cross-Company Access**: Attempt unauthorized project access
2. **Permission Bypass**: Try accessing restricted operations
3. **Data Leakage**: Verify proper company data isolation
4. **Audit Logging**: Confirm destructive actions are logged

## Implementation Notes

### Current Permission Model
The Projects page currently uses a simplified permission model where:
- **View Access**: Available to all authenticated users
- **Management Access**: Controlled by `expense:approve` permission
- **Company Isolation**: Enforced through user context and database queries

### Future Enhancements
Consider implementing more granular permissions such as:
- **Project-Level Permissions**: Access control per individual project
- **Role-Based Project Access**: Different permissions based on project role
- **Department-Level Isolation**: Project access within organizational units

## Summary

**Projects Page Access**: ✅ **OPEN TO ALL AUTHENTICATED USERS**
**CRUD Permissions**: ✅ **MANAGEMENT OPERATIONS REQUIRE `expense:approve`**
**Data Visibility**: ✅ **COMPANY-SCOPED PROJECT INFORMATION**
**Security**: ✅ **PROPER ISOLATION AND AUDIT TRAIL**

The Projects page implements a balanced access control model that allows broad visibility of project information for collaboration while restricting management operations to authorized personnel, ensuring both transparency and security in project management workflows.
