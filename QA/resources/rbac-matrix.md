# RBAC Matrix - Resources Page

## Executive Summary
RBAC permissions matrix for the Resources page, defining access controls for resource allocation management across different user roles.

**Page Route**: `/app/resources`
**Primary Permissions**: `resource:read`, `resource:manage`
**Secondary Permissions**: `project:manage`, `employee:read`
**Role Categories**: 8 roles with granular permissions
**Access Pattern**: Read-heavy with restricted write access

## Permission Definitions

### Core Resource Permissions
| Permission | Description | API Endpoints | UI Components |
|------------|-------------|---------------|---------------|
| `resource:read` | View resource allocations and capacity | GET `/api/resources/*` | All display components |
| `resource:manage` | Create, update, delete allocations | POST/PUT/DELETE `/api/resources/allocations` | Allocation forms, bulk actions |
| `resource:admin` | Administrative resource functions | All resource endpoints | Admin controls |

### Related Permissions
| Permission | Description | Impact on Resources |
|------------|-------------|-------------------|
| `project:manage` | Project management rights | Can allocate resources to projects |
| `employee:read` | Employee data access | Can view employee capacity information |
| `company:admin` | Company administration | Full resource management access |

## Role-Based Access Matrix

### Page-Level Access
| Role | Page Access | Route Permission | Notes |
|------|-------------|------------------|-------|
| **SuperAdmin** | ✅ Full Access | None (bypass) | Complete system access |
| **Admin** | ✅ Full Access | None | Company resource management |
| **FinanceManager** | ✅ Read + Limited Write | `resource:read` + `resource:manage` | Financial resource oversight |
| **HRManager** | ✅ Read + Limited Write | `resource:read` + `resource:manage` | Employee capacity management |
| **ProjectManager** | ✅ Read + Project Write | `resource:read` + `project:manage` | Project-specific allocations |
| **Accountant** | ✅ Read Only | `resource:read` | Resource utilization monitoring |
| **Manager** | ✅ Read + Team Write | `resource:read` + `resource:manage` (team only) | Team resource management |
| **Employee** | ✅ Read Only | `resource:read` | Personal allocation viewing |
| **Viewer** | ✅ Read Only | `resource:read` | General resource visibility |
| **Auditor** | ✅ Read Only | `resource:read` | Compliance and auditing |

### Component-Level Permissions

#### Overview Stats Cards
| Role | Team Capacity | Overallocated | Available Time | Notes |
|------|---------------|---------------|----------------|-------|
| **SuperAdmin** | ✅ Visible | ✅ Visible | ✅ Visible | Full visibility |
| **Admin** | ✅ Visible | ✅ Visible | ✅ Visible | Company metrics |
| **FinanceManager** | ✅ Visible | ✅ Visible | ✅ Visible | Resource cost impact |
| **HRManager** | ✅ Visible | ✅ Visible | ✅ Visible | Capacity planning |
| **ProjectManager** | ✅ Visible | ⚠️ Limited | ✅ Visible | Project-focused view |
| **Accountant** | ✅ Visible | ✅ Visible | ❌ Hidden | Read-only access |
| **Manager** | ✅ Visible | ⚠️ Team Only | ✅ Visible | Team metrics |
| **Employee** | ❌ Hidden | ❌ Hidden | ⚠️ Personal | Limited visibility |
| **Viewer** | ✅ Visible | ❌ Hidden | ❌ Hidden | General overview |
| **Auditor** | ✅ Visible | ✅ Visible | ✅ Visible | Audit access |

#### Resource Allocation Matrix
| Role | View Matrix | Create Allocation | Edit Allocation | Delete Allocation | Bulk Actions |
|------|-------------|-------------------|-----------------|------------------|--------------|
| **SuperAdmin** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Admin** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **FinanceManager** | ✅ | ✅ | ⚠️ Own Projects | ❌ | ✅ |
| **HRManager** | ✅ | ✅ | ✅ | ⚠️ With Approval | ✅ |
| **ProjectManager** | ✅ | ⚠️ Own Projects | ⚠️ Own Projects | ❌ | ⚠️ Own Projects |
| **Accountant** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Manager** | ✅ | ⚠️ Team Members | ⚠️ Team Members | ❌ | ⚠️ Team Members |
| **Employee** | ⚠️ Own Allocations | ❌ | ❌ | ❌ | ❌ |
| **Viewer** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Auditor** | ✅ | ❌ | ❌ | ❌ | ❌ |

### Action-Level Permissions

#### Allocation Management Actions
| Action | Required Permission | Roles Allowed | API Endpoint |
|--------|-------------------|---------------|--------------|
| View All Allocations | `resource:read` | All roles | GET `/api/resources/allocations` |
| View Team Allocations | `resource:read` + team filter | Manager, ProjectManager | GET `/api/resources/allocations` |
| View Own Allocations | `resource:read` + user filter | Employee, All | GET `/api/resources/allocations` |
| Create Allocation | `resource:manage` | Admin, FinanceManager, HRManager | POST `/api/resources/allocations` |
| Create Project Allocation | `project:manage` | ProjectManager + project owner | POST `/api/resources/allocations` |
| Edit Allocation | `resource:manage` | Admin, FinanceManager, HRManager | PUT `/api/resources/allocations/:id` |
| Edit Own Project Allocation | `project:manage` | ProjectManager + project owner | PUT `/api/resources/allocations/:id` |
| Delete Allocation | `resource:manage` | Admin, FinanceManager, HRManager | DELETE `/api/resources/allocations/:id` |
| Bulk Allocation Update | `resource:manage` | Admin, FinanceManager, HRManager | POST `/api/resources/allocations/bulk` |

#### Capacity Management Actions
| Action | Required Permission | Roles Allowed | API Endpoint |
|--------|-------------------|---------------|--------------|
| View Capacity Overview | `resource:read` | All roles | GET `/api/resources/capacity` |
| Update Employee Capacity | `resource:manage` + `employee:manage` | Admin, HRManager | PUT `/api/resources/capacity/:id` |
| View Capacity Conflicts | `resource:read` | All roles | GET `/api/resources/conflicts` |
| Resolve Capacity Conflicts | `resource:manage` | Admin, FinanceManager, HRManager | POST `/api/resources/conflicts/resolve` |

## Data Filtering & Visibility

### Company Isolation
- **All Queries**: Filtered by `req.user.companyId`
- **Cross-Company Access**: Blocked at database level
- **SuperAdmin Override**: Can access all companies

### Role-Based Data Filtering
```typescript
// Example: Allocation visibility filtering
const getAllocations = async (req, res) => {
  const { user } = req;
  let whereClause = { companyId: user.companyId };

  // Role-based filtering
  if (user.role === 'ProjectManager') {
    // Only show allocations for projects they manage
    whereClause.projectId = {
      in: await getManagedProjectIds(user.id)
    };
  } else if (user.role === 'Manager') {
    // Only show allocations for their team members
    whereClause.employeeId = {
      in: await getTeamMemberIds(user.id)
    };
  } else if (user.role === 'Employee') {
    // Only show their own allocations
    whereClause.employeeId = user.employeeId;
  }

  const allocations = await prisma.resourceAllocation.findMany({
    where: whereClause
  });
};
```

## Feature Flag Integration

### Planned Feature Flags
| Feature Flag | Description | Permission Required | Default State |
|--------------|-------------|-------------------|---------------|
| `resourceManagement` | Enable resource allocation features | `resource:read` | `true` |
| `advancedCapacity` | Advanced capacity planning | `resource:manage` | `false` |
| `bulkAllocations` | Bulk allocation operations | `resource:manage` | `false` |
| `resourceAnalytics` | Advanced resource analytics | `resource:read` | `false` |

### Flag Permission Matrix
| Role | resourceManagement | advancedCapacity | bulkAllocations | resourceAnalytics |
|------|-------------------|------------------|----------------|-------------------|
| **SuperAdmin** | ✅ | ✅ | ✅ | ✅ |
| **Admin** | ✅ | ✅ | ✅ | ✅ |
| **FinanceManager** | ✅ | ✅ | ✅ | ✅ |
| **HRManager** | ✅ | ✅ | ⚠️ Limited | ✅ |
| **ProjectManager** | ✅ | ❌ | ❌ | ⚠️ Basic |
| **Accountant** | ✅ | ❌ | ❌ | ✅ |
| **Manager** | ✅ | ❌ | ⚠️ Team Only | ⚠️ Basic |
| **Employee** | ✅ | ❌ | ❌ | ❌ |
| **Viewer** | ✅ | ❌ | ❌ | ❌ |
| **Auditor** | ✅ | ❌ | ❌ | ✅ |

## Permission Testing Scenarios

### Test Case 1: Project Manager Allocation
```typescript
// Given: User is ProjectManager for "Project Alpha"
const user = { id: 'user1', role: 'ProjectManager', companyId: 'comp1' };

// When: Creating allocation for "Project Alpha"
const allocation = {
  employeeId: 'emp1',
  projectId: 'project_alpha', // User's managed project
  allocationPercentage: 50
};

// Then: Should succeed
expect(canCreateAllocation(user, allocation)).toBe(true);
```

### Test Case 2: Project Manager Cross-Project Access
```typescript
// Given: User is ProjectManager for "Project Alpha"
const user = { id: 'user1', role: 'ProjectManager', companyId: 'comp1' };

// When: Creating allocation for "Project Beta" (not managed)
const allocation = {
  employeeId: 'emp1',
  projectId: 'project_beta', // Not user's managed project
  allocationPercentage: 50
};

// Then: Should fail
expect(canCreateAllocation(user, allocation)).toBe(false);
```

### Test Case 3: Employee Self-View
```typescript
// Given: User is Employee
const user = { id: 'user1', role: 'Employee', employeeId: 'emp1', companyId: 'comp1' };

// When: Viewing allocations
const query = { companyId: 'comp1' };

// Then: Should only see own allocations
const visibleAllocations = await getVisibleAllocations(user, query);
// Should filter: allocation.employeeId === user.employeeId
```

## Security Considerations

### Data Isolation
- **Company Boundary**: All queries scoped to user's company
- **Row-Level Security**: Database-level tenant isolation
- **Access Logging**: All allocation changes audited

### Permission Elevation Risks
- **SuperAdmin Bypass**: Monitored and logged
- **Role Changes**: Require admin approval
- **Temporary Access**: Time-limited permission grants

### Audit Requirements
- **Sensitive Operations**: All allocation changes logged
- **Permission Changes**: Role/permission modifications audited
- **Access Attempts**: Failed authorization attempts logged

## Implementation Notes

### Frontend Permission Checks
```typescript
// Component-level permission check
const ResourcesPage = () => {
  const { canAction, canPage } = useRBAC();

  if (!canPage('resources')) {
    return <AccessDenied />;
  }

  return (
    <div>
      {canAction('resource:manage') && (
        <CreateAllocationButton />
      )}
      <ResourceMatrix />
    </div>
  );
};
```

### Backend Authorization
```typescript
// API-level permission check
router.post('/allocations', authMiddleware(), authorizeAction('resource:manage'), async (req, res) => {
  // Implementation
});

// Project-specific authorization
router.post('/allocations', authMiddleware(), async (req, res) => {
  const { user } = req;
  const { projectId } = req.body;

  if (user.role === 'ProjectManager') {
    const canManageProject = await checkProjectPermission(user.id, projectId);
    if (!canManageProject) {
      return res.status(403).json({ error: 'Cannot allocate to this project' });
    }
  }

  // Continue with allocation creation
});
```

## Monitoring & Alerting

### Permission Violation Alerts
- **Threshold**: > 5 violations per hour
- **Alert**: Security team notification
- **Action**: Review user access patterns

### Role Change Monitoring
- **Event**: Any role/permission modification
- **Log Level**: INFO with full context
- **Audit**: 7-year retention for compliance

## Conclusion

The Resources page implements a comprehensive RBAC system with granular permissions for different user roles. SuperAdmin and Admin roles have full access, while specialized roles like ProjectManager and HRManager have context-appropriate permissions. Data isolation is maintained through company-scoped queries, and all sensitive operations are audited for compliance.
