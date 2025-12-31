# Employees Page Component Inventory

## Overview
The Employees page provides comprehensive employee lifecycle management with HR, payroll, benefits administration, leave management, and organizational structure visualization. The page supports full CRUD operations on employee records, complex benefits management, automated payroll processing, leave request workflows, and interactive organization charts.

## Primary Page Component: Employees.tsx

### Scope and Purpose
- **Route**: `/app/employees`
- **File**: `src/pages/Employees.tsx`
- **Purpose**: Complete employee lifecycle management from hiring to termination
- **User Roles**: All authenticated users (role-based feature access)
- **Key Features**: Employee CRUD, leave management, payroll processing, benefits admin, org charts

### Component Hierarchy
```
Employees (Main Container)
├── Header Section
│   ├── Page Title & Description
│   ├── Request Leave Button
│   └── Add Employee Button
├── Stats Dashboard (4 Cards)
│   ├── Total Employees
│   ├── Active Employees
│   ├── Pending Leave Requests
│   └── Monthly Payroll Cost
├── Departments Overview
│   ├── Department Cards Grid
│   │   ├── Department Name & Employee Count
│   │   └── Payroll Cost Display
│   └── Organization Chart Button
├── Employee List Table
│   ├── Employee Row (for each employee)
│   │   ├── Avatar & Basic Info
│   │   ├── Salary & Hire Date
│   │   ├── Status Badge
│   │   └── Action Buttons (Profile, Edit, Delete, Status Toggle)
├── Recent Leave Requests Section
│   └── Leave Request Cards
│       ├── Request Details & Status
│       └── Approve/Reject Buttons (Manager+)
├── Payroll Overview Section
│   └── Benefits Summary Cards
├── Advanced Features Section
│   ├── Process Payroll Button
│   ├── View Payroll Button
│   └── Benefits Admin Button
└── Modal Components (External)
    ├── EmployeeForm Modal
    ├── EmployeeProfile Modal
    ├── LeaveRequestForm Modal
    ├── Payroll View Modal
    ├── Benefits Admin Modal
    ├── Organization Chart Modal
    └── Delete Confirmation Dialog
```

## Component Details

### 1. Main Employees Component
**File**: `src/pages/Employees.tsx`
**Type**: React Functional Component with complex state management
**State Management**: 14 useState hooks managing multiple modal states and data
**API Integration**: Extensive use of useEmployees hook with real-time updates
**Key Features**: Multi-modal management, complex data aggregation, permission-based rendering

**Key State Variables**:
- `isEmployeeFormOpen`: Employee creation/editing modal
- `isLeaveFormOpen`: Leave request form modal
- `isPayrollViewOpen`: Payroll data view modal
- `isBenefitsOpen`: Benefits administration modal
- `isOrgOpen`: Organization chart modal
- `isProfileOpen`: Employee profile view modal
- `selectedEmployee`: Currently selected employee for editing/viewing
- `benefitsDraft`: Draft changes for benefits administration
- `org`: Organization hierarchy data
- `deleteEmployeeId`: Employee ID for deletion confirmation
- `showDeleteDialog`: Delete confirmation dialog visibility

**Key Hooks & Data Flow**:
- `useEmployees()`: Core data fetching and CRUD operations for employees, leave requests, payroll
- `useAuth()`: User context and permissions
- `useRBAC()`: Role-based access control for feature visibility
- `useMemo()`: Complex data aggregations (department stats, benefits calculations)
- Real-time updates via WebSocket integration
- Complex payroll calculation logic with overtime and benefits deductions

### 2. Stats Dashboard Section
**Element**: `<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">`
**Purpose**: High-level employee metrics and KPIs
**Components**: 4 statistical cards with icons and responsive layouts

**Stats Cards**:
1. **Total Employees**: Count of all employees
2. **Active Employees**: Count of employees with 'Active' status
3. **Pending Leave Requests**: Count of leave requests awaiting approval
4. **Monthly Payroll Cost**: Calculated total monthly payroll cost

**Implementation**:
```typescript
const stats = getEmployeeStats();
// Returns aggregated statistics from employee data
```

### 3. Departments Overview Section
**Component**: `DepartmentCards` (internal function component)
**Purpose**: Department-wise employee distribution and cost analysis
**Layout**: Responsive grid with department summary cards

**Data Aggregation**:
```typescript
const byDept = employees.reduce<Record<string, { count: number; totalSalary: number }>>((acc, e) => {
  const key = e.department || 'Unassigned';
  if (!acc[key]) acc[key] = { count: 0, totalSalary: 0 };
  acc[key].count += 1;
  acc[key].totalSalary += Number(e.salary || 0);
  return acc;
}, {});
```

**Features**:
- Department-wise employee counts
- Total payroll cost per department
- Organization chart integration
- Responsive card layout

### 4. Employee List Section
**Element**: `<Card padding="none">` with employee rows
**Purpose**: Complete employee directory with actions
**Layout**: List of employee cards with avatar, details, and actions

**Employee Row Structure**:
```jsx
<div className="p-6 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors">
  <div className="flex items-center justify-between">
    {/* Employee Info */}
    <div className="flex items-center">
      <img src={employee.avatar} alt={employee.name} className="h-12 w-12 rounded-full" />
      <div className="ml-4">
        <h4 className="text-lg font-medium">{employee.name}</h4>
        <div className="flex items-center text-sm text-gray-500">
          <Mail className="h-4 w-4 mr-1" />
          {employee.email}
        </div>
        <div className="flex items-center text-sm text-gray-500">
          {employee.position} • {employee.department}
        </div>
      </div>
    </div>

    {/* Salary & Date Info */}
    <div className="flex items-center space-x-6">
      <div className="text-center">
        <p className="text-sm font-medium">${employee.salary.toLocaleString()}</p>
        <p className="text-sm text-gray-500">Annual Salary</p>
      </div>
      <div className="text-center">
        <p className="text-sm font-medium">{format(new Date(employee.hireDate), 'MMM yyyy')}</p>
        <p className="text-sm text-gray-500">Hire Date</p>
      </div>
      <Badge variant={employee.status === 'Active' ? 'success' : 'warning'}>
        {employee.status}
      </Badge>
    </div>

    {/* Action Buttons */}
    <div className="flex space-x-2">
      <Button variant="ghost" size="sm" onClick={() => handleViewProfile(employee)}>
        Profile
      </Button>
      <Button variant="ghost" size="sm" onClick={() => handleEditEmployee(employee)}>
        Edit
      </Button>
      <Button variant="ghost" size="sm" onClick={() => handleDeleteEmployee(employee.id)}>
        <Trash2 className="w-4 h-4 mr-1" /> Delete
      </Button>
      <Button variant="ghost" size="sm" onClick={() => toggleEmployeeStatus(employee)}>
        {employee.status === 'Active' ? 'Set Leave' : 'Activate'}
      </Button>
    </div>
  </div>
</div>
```

### 5. Leave Requests Section
**Element**: `<Card data-testid="leave-requests-table">`
**Purpose**: Recent leave requests with approval workflow
**Features**: Shows last 5 leave requests with approve/reject actions for managers

**Leave Request Card Structure**:
```jsx
<div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
  <div>
    <h4 className="font-medium">{request.employeeName}</h4>
    <p className="text-sm text-gray-600">
      {request.type} • {format(startDate, 'MMM d')} - {format(endDate, 'MMM d, yyyy')} ({request.days} days)
    </p>
    <p className="text-sm text-gray-500 mt-1">{request.reason}</p>
  </div>
  <div className="flex items-center space-x-3">
    <Badge variant={statusVariant}>
      {request.status}
    </Badge>
    {canApprove && (
      <div className="flex space-x-2">
        <Button onClick={() => approveLeave(request.id)}>Approve</Button>
        <Button onClick={() => rejectLeave(request.id)}>Reject</Button>
      </div>
    )}
  </div>
</div>
```

### 6. Payroll Overview Section
**Element**: `<Card>` with benefits summary cards
**Purpose**: High-level payroll and benefits metrics
**Layout**: 3-column grid with summary statistics

**Benefits Summary Cards**:
1. **Total Annual Salaries**: Sum of all employee salaries
2. **Health Insurance Enrolled**: Count of employees with health insurance
3. **Total PTO Days**: Sum of all accrued paid time off

### 7. Advanced Features Section
**Element**: `<Card>` with feature preview and action buttons
**Purpose**: Access to advanced HR features and payroll processing
**Features**: Payroll processing, benefits administration, and future feature previews

**Action Buttons**:
- **Process Payroll**: Triggers automated payroll calculation
- **View Payroll**: Opens payroll data modal
- **Benefits Admin**: Opens benefits management interface

### 8. Modal Components (External)

#### EmployeeForm Modal
**Component**: `EmployeeForm` from `../components/employees/EmployeeForm`
**Purpose**: Comprehensive employee creation and editing
**Features**:
- Multi-step form with validation
- Emergency contact management
- Benefits enrollment
- Education and work history
- File upload capabilities
- Complex Zod schema validation

#### EmployeeProfile Modal
**Component**: `EmployeeProfile` from `../components/employees/EmployeeProfile`
**Purpose**: Read-only employee profile view
**Features**: Complete employee information display

#### LeaveRequestForm Modal
**Component**: `LeaveRequestForm` from `../components/employees/LeaveRequestForm`
**Purpose**: Leave request submission
**Features**: Date range selection, leave type, reason input

#### Payroll View Modal
**Element**: `<Modal>` with payroll table
**Purpose**: Historical payroll data display
**Features**: Sortable payroll records with financial details

#### Benefits Admin Modal
**Element**: `<Modal>` with benefits management table
**Purpose**: Bulk benefits administration
**Features**: Health insurance, retirement, PTO management

#### Organization Chart Modal
**Component**: `OrganizationChart` from `../components/employees/OrganizationChart`
**Purpose**: Visual organization hierarchy
**Features**: Interactive org chart with drill-down capabilities

#### Delete Confirmation Dialog
**Component**: `ConfirmDialog` from shared UI components
**Purpose**: Safe employee deletion with warnings

## Supporting Components

### 1. EmployeeForm Component
**File**: `src/components/employees/EmployeeForm.tsx`
**Complexity**: High (900+ lines) with extensive form validation
**Features**:
- Multi-section form with tabbed interface
- Complex Zod validation schema (89 fields)
- Dynamic form arrays (education, professional history, hobbies)
- File upload handling
- Emergency contact management
- Benefits enrollment configuration

### 2. EmployeeProfile Component
**File**: `src/components/employees/EmployeeProfile.tsx`
**Purpose**: Read-only employee profile display
**Features**: Comprehensive employee information presentation

### 3. LeaveRequestForm Component
**File**: `src/components/employees/LeaveRequestForm.tsx`
**Purpose**: Leave request creation
**Features**: Date picker, leave type selection, reason input

### 4. OrganizationChart Component
**File**: `src/components/employees/OrganizationChart.tsx`
**Purpose**: Interactive organization hierarchy visualization
**Features**: Node selection, profile viewing, editing integration

## Data Processing Logic

### Complex Calculations

#### Payroll Processing Logic
```typescript
// Complex payroll calculation with overtime and benefits
const processPayroll = async () => {
  for (const emp of employees) {
    // Base salary calculation
    const baseSalary = Number(emp.salary || 0);
    const monthlyBase = baseSalary / 12;

    // Project-based hourly calculations
    const projectAssignments = emp.projectAssignments || [];
    const hourlyRate = projectAssignments.length > 0
      ? Number(projectAssignments[0].hourlyRate || 0)
      : baseSalary / (40 * 52);

    // Time tracking integration
    const timeEntries = emp.timeEntries || [];
    const periodHours = timeEntries.filter(/* date range */).reduce(/* sum hours */);

    // Overtime calculation (1.5x after 160 hours/month)
    const regularHours = Math.min(periodHours, 160);
    const overtimeHours = Math.max(0, periodHours - 160);
    const regularPay = regularHours * hourlyRate;
    const overtimePay = overtimeHours * overtimeRate;

    // Benefits deductions
    const insurance = emp.healthInsurance ? 200 : 0;
    const retirement = Math.round((grossPay * (emp.retirement401k ? 0.05 : 0)) * 100) / 100;

    // Tax calculation (simplified)
    const taxRate = 0.2;
    const taxes = Math.round(grossPay * taxRate * 100) / 100;

    // Net pay calculation
    const totalDeductions = taxes + insurance + retirement;
    const netPay = Math.round((grossPay - totalDeductions) * 100) / 100;
  }
};
```

#### Organization Hierarchy Logic
```typescript
// Dynamic org chart generation from employee data
useEffect(() => {
  if (!isOrgOpen) return;

  (async () => {
    try {
      // Try API first for structured hierarchy
      const data = await api.get('/employees/hierarchy');
      const enhancedData = data?.map((node: any) => ({
        ...node,
        email: employees.find(emp => emp.id === node.id)?.email,
        phone: employees.find(emp => emp.id === node.id)?.phone,
        // ... enhanced node data
      }));

      setOrg(enhancedData);
    } catch {
      // Fallback: create hierarchy from flat employee data
      const hierarchy = employees.reduce((acc: any[], emp) => {
        if (emp.role === 'Admin' || emp.role === 'Manager') {
          acc.push({
            id: emp.id,
            name: emp.name,
            directReports: employees
              .filter(report => report.id !== emp.id && report.department === emp.department)
              .map(/* map to node format */)
          });
        }
        return acc;
      }, []);
      setOrg(hierarchy);
    }
  })();
}, [isOrgOpen, employees]);
```

### Benefits Management Logic
```typescript
// Complex benefits state management with draft changes
const [benefitsDraft, setBenefitsDraft] = useState<Record<string, any>>({});

const getBenefitsFor = (emp: Employee) => {
  const base = (emp as any).benefits || {};
  const draft = benefitsDraft[emp.id] || {};
  return {
    healthInsurance: draft.healthInsurance ?? base.healthInsurance ?? false,
    retirement: draft.retirement ?? base.retirement ?? 0,
    paidTimeOff: draft.paidTimeOff ?? base.paidTimeOff ?? 0,
  };
};

const saveBenefits = async () => {
  const entries = Object.entries(benefitsDraft);
  for (const [empId, ben] of entries) {
    try {
      await updateEmployee(empId, { benefits: ben } as any);
    } catch {}
  }
  setBenefitsDraft({});
  setBenefitsOpen(false);
};
```

## Real-time Updates Integration

### WebSocket Event Handlers
```typescript
// Real-time employee and leave request updates
useEffect(() => {
  const load = async () => {
    try {
      const data = await api.get('/employees');
      setEmployees(data.employees);
      setLeaveRequests(data.leaveRequests);
      setPayroll(data.payroll);
    } catch (e) {
      // Error handling
    } finally {
      setIsLoading(false);
    }
  };

  load();

  // WebSocket subscription for real-time updates
  const unsub = subscribeEmployees(
    (emp) => setEmployees(prev => prev.map(e => e.id === emp.id ? emp : e)), // Employee updated
    (req) => setLeaveRequests(prev => [req, ...prev]),                      // Leave request created
    (req) => setLeaveRequests(prev => prev.map(r => r.id === req.id ? req : r)), // Leave request updated
    (payload) => setLeaveRequests(prev => prev.filter(r => r.id === payload.id ? false : true)) // Leave request deleted
  );

  return () => unsub();
}, [user]);
```

## Permission-Based Rendering

### RBAC Integration
```typescript
// Permission checks throughout the component
const { can } = useRBAC();

// Leave approval buttons (manager+ only)
{request.status === 'Pending' && can('leave:approve') && (
  <div className="flex space-x-2">
    <Button onClick={() => approveLeave(request.id)}>Approve</Button>
    <Button onClick={() => rejectLeave(request.id)}>Reject</Button>
  </div>
)}

// Benefits admin access
{can('employees:manage_benefits') && (
  <Button onClick={() => setBenefitsOpen(true)}>Benefits Admin</Button>
)}
```

### Status Transition Permissions
```typescript
// Employee status toggle with permission check
<Button onClick={() => {
  const nextStatus = employee.status === 'Active' ? 'On Leave' : 'Active';
  updateEmployee(employee.id, { status: nextStatus });

  // Audit logging
  recordAuditEvent({
    actorId: user.id,
    actorName: user.name,
    action: 'employee:status_changed',
    entityType: 'employee',
    entityId: employee.id,
    details: { from: employee.status, to: nextStatus }
  });
}}>
  {employee.status === 'Active' ? 'Set Leave' : 'Activate'}
</Button>
```

## Performance Optimizations

### Data Aggregation Optimization
- `useMemo` for expensive calculations (department stats, benefits summaries)
- Debounced search and filtering operations
- Lazy loading of modal components
- Efficient re-rendering with proper dependency arrays

### Memory Management
- Proper cleanup of WebSocket subscriptions
- State cleanup on component unmount
- Efficient data structures for large employee lists
- Pagination for payroll and historical data

## Error Handling & User Feedback

### API Error Handling
- Graceful degradation for failed API calls
- User-friendly error messages
- Retry mechanisms for transient failures
- Offline capability considerations

### Form Validation
- Real-time validation with Zod schemas
- Contextual error messages
- Field-level validation feedback
- Cross-field validation rules

### Audit Logging Integration
```typescript
// Comprehensive audit logging for all major actions
recordAuditEvent({
  actorId: user.id,
  actorName: user.name,
  action: 'employee:deleted',
  entityType: 'employee',
  entityId: deleteEmployeeId,
  details: { /* relevant data */ }
});
```

## Testing Considerations

### Component Testing Focus Areas
- Complex state management with 14+ state variables
- Permission-based rendering logic
- Data aggregation calculations (payroll, department stats)
- Real-time update handling
- Form validation and error states

### Integration Testing Requirements
- WebSocket event handling and cleanup
- API error scenarios and recovery
- Permission enforcement across different user roles
- Data consistency between related entities
- File upload and processing workflows

### E2E Testing Scenarios
- Complete employee onboarding workflow
- Leave request and approval process
- Payroll processing and verification
- Benefits administration workflow
- Organization chart interactions
- Bulk operations and data integrity

The Employees page component architecture provides a comprehensive HR management solution with advanced features like automated payroll processing, benefits administration, leave management, and organizational visualization. The component handles complex business logic while maintaining performance and user experience through careful state management and optimization techniques.
