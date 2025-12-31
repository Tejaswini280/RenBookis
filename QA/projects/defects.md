# Projects Page Defects Log

## Overview
**Audit Date**: October 2, 2025
**Tester**: Senior Full-Stack QE
**Environment**: Development (localhost:5173 frontend, localhost:4000 backend)
**Database**: PostgreSQL with seeded project and employee data

## Defect Classification

### Severity Levels
- **Critical (P0)**: Blocks core project management functionality, data corruption risks
- **High (P1)**: Major UX issues, project data accuracy problems
- **Medium (P2)**: Minor functionality issues, visual inconsistencies
- **Low (P3)**: Cosmetic issues, minor improvements

---

## High Severity Defects (P1)

### DEF-PROJECTS-001: Gantt Chart Basic Implementation
**Severity**: High (P1)
**Status**: Open
**Area**: Advanced Features / Project Visualization
**Title**: Gantt chart shows only basic timeline bars without advanced project management features

**Description**:
The Gantt modal displays simple colored bars representing project duration but lacks essential project management features like dependencies, milestones, critical path analysis, and interactive timeline manipulation.

**Steps to Reproduce**:
1. Access projects page with existing projects
2. Click "Gantt" button to open timeline view
3. Observe basic horizontal bars with minimal functionality
4. Note absence of dependency lines, milestone markers, or interactive features

**Expected Behavior**:
- Visual dependency relationships between project tasks
- Milestone markers for key project dates
- Interactive timeline with drag-and-drop capabilities
- Critical path highlighting
- Resource allocation visualization

**Actual Behavior**:
- Static colored bars representing project duration
- No dependency relationships or milestone visualization
- No interactive timeline manipulation
- Basic tooltip with date information only

**Root Cause**:
```typescript
// Projects.tsx:440-447 - Basic timeline implementation
<div className="h-4 bg-gray-100 rounded">
  {p.startDate && (
    <div
      className="h-4 bg-blue-500 rounded"
      style={{ width: p.endDate ? '60%' : '30%' }}
      title={`${new Date(p.startDate).toLocaleDateString()} - ${p.endDate ? new Date(p.endDate).toLocaleDateString() : 'ongoing'}`}
    />
  )}
</div>
```

**Impact**: Project managers cannot visualize project dependencies, identify critical paths, or perform timeline analysis

**Fix Recommendation**:
Implement proper Gantt chart with:
- Dependency relationship visualization
- Milestone markers and progress indicators
- Interactive timeline manipulation
- Critical path calculation and highlighting
- Resource allocation overlays

---

### DEF-PROJECTS-002: Capacity Planning Read-Only
**Severity**: High (P1)
**Status**: Open
**Area**: Resource Management / Project Planning
**Title**: Capacity planning modal shows static table without interactive resource allocation features

**Description**:
The capacity modal displays a read-only table of project assignments and allocations but provides no interactive features for resource planning, allocation adjustments, or capacity optimization.

**Steps to Reproduce**:
1. Access projects page with project assignments
2. Click "Capacity" button to open resource view
3. Observe static table with allocation percentages
4. Note inability to modify allocations or plan resources interactively

**Expected Behavior**:
- Drag-and-drop resource allocation adjustments
- Real-time capacity conflict detection and warnings
- Resource leveling and optimization suggestions
- Historical capacity utilization trends
- Capacity forecasting based on project pipeline

**Actual Behavior**:
- Static table display with color-coded allocation levels
- Read-only view of current resource assignments
- No interactive planning or optimization features
- Basic over-allocation visual indicators only

**Root Cause**:
```typescript
// Projects.tsx:476-488 - Read-only table implementation
<tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
  {projects.flatMap(p => (p.assignments || []).map(a => ({ p, a }))).map(({ p, a }, index) => (
    <tr key={`capacity-${a.id}-${p.id}-${index}`} className="hover:bg-gray-50 dark:hover:bg-slate-800">
      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{p.name}</td>
      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{a.employee?.name}</td>
      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{a.role}</td>
      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
        <span className={`px-2 py-0.5 rounded ${Number(a.allocation) > 100 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : Number(a.allocation) > 80 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}>
          {Number(a.allocation).toFixed(0)}%
        </span>
      </td>
    </tr>
  ))}
</tbody>
```

**Impact**: Project managers cannot perform interactive resource planning, capacity optimization, or real-time allocation adjustments

**Fix Recommendation**:
Implement interactive capacity planning with:
- Drag-and-drop allocation adjustments
- Real-time conflict detection and warnings
- Capacity leveling algorithms
- Resource utilization forecasting
- Historical trend analysis

---

## Medium Severity Defects (P2)

### DEF-PROJECTS-003: Status Badge Inconsistency
**Severity**: Medium (P2)
**Status**: Open
**Area**: UI Consistency / Visual Design
**Title**: Project status badges use different color schemes than other status indicators in the application

**Description**:
Project status badges use custom color classes instead of the standardized Shadcn badge variants used throughout the rest of the application, creating visual inconsistency.

**Steps to Reproduce**:
1. Access projects page with projects in different statuses
2. Observe status badge colors on project cards
3. Compare with status badges in other parts of the application (e.g., expenses, leave requests)
4. Note color and styling differences

**Expected Behavior**:
- Consistent status badge styling across the entire application
- Use of standardized Shadcn badge variants
- Uniform color coding for status types

**Actual Behavior**:
- Custom color classes: `bg-green-100 text-green-800` etc.
- Inconsistent with other application status indicators
- Custom styling instead of standardized variants

**Root Cause**:
```typescript
// Projects.tsx:183-190 - Custom status colors
const getStatusColor = (status: string) => {
  switch (status) {
    case 'Active': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300';
    case 'Completed': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300';
    case 'On Hold': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300';
    case 'Cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300';
    default: return 'bg-gray-100 text-gray-800';
  }
};
```

**Impact**: Visual inconsistency across the application, poor user experience with status indicators

**Fix Recommendation**:
Replace custom colors with standardized Shadcn badge variants:
```typescript
// Use consistent badge variants
const getStatusVariant = (status: string) => {
  switch (status) {
    case 'Active': return 'success';
    case 'Completed': return 'secondary';
    case 'On Hold': return 'warning';
    case 'Cancelled': return 'danger';
    default: return 'secondary';
  }
};

// Then use: <Badge variant={getStatusVariant(project.status)}>
```

---

### DEF-PROJECTS-004: Project Assignment Data Incomplete
**Severity**: Medium (P2)
**Status**: Open
**Area**: Data Display / Project Management
**Title**: Project cards show incomplete assignment information without role details

**Description**:
Project cards display team member count but don't show individual assignments, roles, or allocation details, limiting visibility into project team composition.

**Steps to Reproduce**:
1. Access projects page with projects that have team assignments
2. Observe project cards showing "X members"
3. Note lack of detailed assignment information
4. Compare with capacity modal which shows detailed assignment data

**Expected Behavior**:
- Project cards should show key team member information
- Role-based team composition visibility
- Allocation status indicators on project cards
- Quick access to team assignment details

**Actual Behavior**:
- Only shows member count: "X members"
- No role or allocation information visible
- Team composition details hidden in modal only

**Root Cause**:
```typescript
// Projects.tsx:222-223 - Basic member count only
<div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
  <Users className="w-4 h-4 mr-2" />
  <span>{(project.assignments || []).length} members</span>
</div>
```

**Impact**: Project managers cannot quickly assess team composition without opening additional views

**Fix Recommendation**:
Enhance project cards with assignment details:
```typescript
// Show key team members and roles
<div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
  <Users className="w-4 h-4 mr-2" />
  <span>{getTeamSummary(project.assignments)}</span>
</div>

// Helper function
const getTeamSummary = (assignments: ProjectAssignment[]) => {
  if (!assignments || assignments.length === 0) return 'No team members';
  if (assignments.length <= 3) {
    return assignments.map(a => `${a.employee?.name} (${a.role})`).join(', ');
  }
  return `${assignments[0].employee?.name} (${assignments[0].role}) + ${assignments.length - 1} others`;
};
```

---

### DEF-PROJECTS-005: Modal Close Behavior Inconsistent
**Severity**: Medium (P2)
**Status**: Open
**Area**: UX Consistency / Modal Behavior
**Title**: Modal close buttons use different styling and positioning across Gantt and capacity modals

**Description**:
The Gantt modal uses text-based "Close" button while the capacity modal uses icon-based close button, creating inconsistent user experience for modal dismissal.

**Steps to Reproduce**:
1. Open Gantt modal and observe close button (text-based)
2. Close Gantt modal
3. Open capacity modal and observe close button (text-based, same as Gantt)
4. Note inconsistent close button implementation

**Expected Behavior**:
- Consistent close button styling across all modals
- Standardized close button positioning and appearance
- Uniform modal dismissal experience

**Actual Behavior**:
- Gantt modal: Text "Close" button
- Capacity modal: Text "Close" button (same styling)
- Inconsistent with other application modal patterns

**Root Cause**:
```typescript
// Both modals use identical close button implementation
// Projects.tsx:432 and 463 - Same close button code
<button className="text-gray-600 dark:text-gray-300" onClick={() => setShowGantt(false)}>
  Close
</button>
```

**Impact**: Minor UX inconsistency in modal interactions

**Fix Recommendation**:
Standardize close button implementation:
```typescript
// Use consistent close button across all modals
<button className="absolute top-4 right-4 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100">
  <X className="w-6 h-6" />
</button>
```

---

## Low Severity Defects (P3)

### DEF-PROJECTS-006: Form Status Options Limited
**Severity**: Low (P3)
**Status**: Open
**Area**: Data Integrity / Form Validation
**Title**: Project status dropdown includes "Planning" status not handled in status badge logic

**Description**:
The project creation form includes "Planning" as a status option, but the status badge color logic doesn't handle this status, potentially causing display issues.

**Steps to Reproduce**:
1. Create a new project and set status to "Planning"
2. Save the project
3. Observe status badge on project card
4. Check if "Planning" status is properly styled

**Expected Behavior**:
- All status options in form should have corresponding badge styling
- Consistent status handling across create/edit and display
- Proper visual representation for all project statuses

**Actual Behavior**:
- Form includes "Planning" status option
- Badge color logic may not handle "Planning" status properly
- Potential styling inconsistency for planning projects

**Root Cause**:
```typescript
// Form includes "Planning" status
// Projects.tsx:81 - <option value="Planning">Planning</option>

// But badge logic doesn't handle it
// Projects.tsx:183-190 - getStatusColor function missing "Planning" case
```

**Impact**: Minor styling inconsistency for projects in planning status

**Fix Recommendation**:
Add "Planning" status to badge color logic:
```typescript
const getStatusColor = (status: string) => {
  switch (status) {
    case 'Planning': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300';
    case 'Active': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300';
    // ... existing cases
  }
};
```

---

### DEF-PROJECTS-007: Export Functionality Basic
**Severity**: Low (P3)
**Status**: Open
**Area**: Feature Completeness / Data Export
**Title**: CSV export includes minimal fields and lacks advanced export options

**Description**:
The CSV export functionality provides basic project data export but lacks advanced features like custom field selection, date range filtering, or multiple export formats.

**Steps to Reproduce**:
1. Access projects page with existing projects
2. Click "Export" button
3. Download and examine exported CSV file
4. Note limited fields and lack of customization options

**Expected Behavior**:
- Comprehensive field export including all project data
- Custom field selection and filtering options
- Multiple export formats (CSV, Excel, PDF)
- Date range and status filtering for exports

**Actual Behavior**:
- Basic field export: id, name, status, budget, client, manager, assignments, createdAt
- No customization or filtering options
- Single CSV format only

**Root Cause**:
```typescript
// Projects.tsx:266-279 - Basic CSV export
const exportToCSV = () => {
  const rows = projects.map(p => ({
    id: p.id,
    name: p.name,
    status: p.status,
    budget: p.budget ?? '',
    client: p.client?.name ?? '',
    manager: p.manager?.name ?? '',
    assignments: (p.assignments || []).length,
    createdAt: p.createdAt,
  }));
  // dynamic import to avoid circular
  import('../utils/csv').then(({ downloadCSV }) => downloadCSV(rows, 'projects'));
};
```

**Impact**: Basic export functionality meets minimal requirements but lacks advanced features

**Fix Recommendation**:
Enhance export functionality with:
- Comprehensive field inclusion
- Export format options
- Filtering and customization
- Scheduled/bulk export capabilities

---

## Summary

### Defect Distribution
- **Critical (P0)**: 0 defects - No blocking project management functionality issues
- **High (P1)**: 2 defects - Advanced feature limitations requiring enhancement
- **Medium (P2)**: 3 defects - UX consistency and data display improvements
- **Low (P3)**: 2 defects - Minor feature enhancements and styling fixes

### Total: 7 defects identified

### Priority Action Items
1. **Immediate (This Sprint)**: Enhance Gantt chart with basic dependency visualization
2. **Short-term (Next Sprint)**: Implement interactive capacity planning features
3. **Medium-term (Next Month)**: Standardize status badge styling and enhance team assignment display
4. **Future**: Improve export functionality and modal consistency

### Testing Recommendations
- All visualization enhancements should include usability testing with project managers
- Status consistency fixes need visual regression testing
- Interactive features require accessibility testing for keyboard navigation
- Export enhancements should validate data integrity and format options

### Risk Assessment
- **Advanced Features**: High priority - Gantt and capacity planning are core project management tools
- **UX Consistency**: Medium priority - Status badges and modal styling affect professional appearance
- **Feature Completeness**: Medium priority - Export and assignment display enhance usability
- **Data Integrity**: Low priority - Form status handling ensures consistent data representation
