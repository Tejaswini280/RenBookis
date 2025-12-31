# Expenses Page Component Inventory

## Overview
The Expenses page provides comprehensive expense management functionality for RenBooks users. It includes expense submission, approval workflows, advanced filtering and search, bulk operations, CSV import/export, and receipt management with OCR capabilities. The page supports both desktop table views and mobile card layouts with extensive permission-based features.

## Primary Page Component: Expenses.tsx

### Scope and Purpose
- **Route**: `/app/expenses`
- **File**: `src/pages/Expenses.tsx`
- **Purpose**: Complete expense lifecycle management from creation to approval
- **User Roles**: All authenticated users (Employee+ with role-based features)
- **Key Features**: CRUD operations, advanced filtering, bulk actions, import/export

### Component Hierarchy
```
Expenses (Main Container)
├── Header Section
│   ├── Page Title & Description
│   └── Add Expense Button
├── Filters Card
│   ├── Main Search Bar
│   ├── Filter Toggle Button
│   ├── Clear Filters Button
│   ├── Export CSV Button
│   └── Import CSV Button
├── Advanced Filters (Conditional)
│   ├── Status Filter Dropdown
│   ├── Category Filter Dropdown
│   ├── Date Range Inputs
│   └── Employee Filter Input
├── Bulk Operations Component
├── Expenses Display
│   ├── Desktop Table View
│   │   ├── Selection Checkboxes
│   │   ├── Expense Data Columns
│   │   └── Action Buttons
│   └── Mobile Card View
│       ├── Selection Checkboxes
│       ├── Expense Summary Cards
│       └── Action Buttons
└── Expense Form Modal (External Component)
```

## Component Details

### 1. Main Expenses Component
**File**: `src/pages/Expenses.tsx`
**Type**: React Functional Component with extensive hooks
**State Management**: Complex state with 12+ useState hooks and computed filters
**API Integration**: Multiple endpoints via useExpenses hook + direct API calls

**Key State Variables**:
- `isFormOpen`: Modal visibility for expense form
- `selectedExpense`: Currently editing expense object
- `searchTerm`: Main search input value
- `statusFilter`: Status dropdown selection
- `categoryFilter`: Category dropdown selection
- `dateStart/dateEnd`: Date range filter values
- `employeeFilter`: Employee name filter
- `showMoreFilters`: Advanced filters toggle
- `selectedExpenses`: Set of selected expense IDs for bulk operations

**Key Hooks & Data Flow**:
- `useExpenses()`: Core data fetching and CRUD operations
- `useAuth()`: User context and permissions
- `useRBAC()`: Role-based action permissions
- `useMemo()`: Complex expense filtering logic
- Real-time updates via Socket.IO integration

**Key Handlers**:
- `handleEdit()`: Opens expense form for editing
- `handleStatusChange()`: Updates expense approval status
- `handleExport()`: CSV export with audit logging
- `handleImport()`: CSV import with validation and error handling
- `handleBulkAction()`: Bulk operations on selected expenses

### 2. Filter Controls Section
**Element**: `<Card>` wrapper with responsive flex layout
**Components**:

#### Main Search Bar
```jsx
<Input
  placeholder="Search expenses..."
  value={searchTerm}
  onChange={(e) => setSearchTerm(e.target.value)}
  icon={<Search className="h-4 w-4" />}
  data-testid="search-expenses"
/>
```

#### Filter Toggle Button
```jsx
<Button
  variant="secondary"
  onClick={() => setShowMoreFilters(!showMoreFilters)}
  leftIcon={<Filter className="h-4 w-4" />}
  rightIcon={showMoreFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
>
  <span className="hidden sm:inline">More Filters</span>
  <span className="sm:hidden">Filters</span>
</Button>
```

#### Action Buttons Row
- **Clear Filters**: Conditionally shown when filters are active
- **Export CSV**: Downloads filtered expenses as CSV
- **Import CSV**: Hidden file input for CSV upload

#### Advanced Filters (Conditional Panel)
**Layout**: 4-column responsive grid with labeled inputs
```jsx
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  <Select label="Status" value={statusFilter} onValueChange={setStatusFilter} />
  <Select label="Category" value={categoryFilter} onValueChange={setCategoryFilter} />
  <Input label="Date From" type="date" value={dateStart} onChange={setDateStart} />
  <Input label="Date To" type="date" value={dateEnd} onChange={setDateEnd} />
</div>
<Input
  label="Filter by Employee"
  placeholder="Search by employee name..."
  value={employeeFilter}
  onChange={setEmployeeFilter}
  icon={<Search className="h-4 w-4" />}
 />
```

### 3. Bulk Operations Component
**Component**: `BulkOperations` from shared UI components
**Props**:
- `selectedItems`: Array of selected expense objects
- `onClearSelection`: Clear selection handler
- `onBulkAction`: Bulk action processor
- `actions`: Filtered action list based on permissions

**Supported Actions**:
- `approve`: Approve selected expenses (manager+ permission)
- `reject`: Reject selected expenses (manager+ permission)
- `delete`: Delete selected expenses (manager+ permission)
- `update_category`: Bulk category updates
- `update_status`: Bulk status changes

### 4. Desktop Table View
**Element**: `<table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">`
**Structure**:

#### Table Header
```jsx
<thead className="bg-gray-50 dark:bg-slate-800">
  <tr>
    <th>Select All Checkbox</th>
    <th>Description</th>
    <th>Category</th>
    <th>Amount</th>
    <th>Date</th>
    <th>Employee</th>
    <th>Status</th>
    <th>Actions</th>
  </tr>
</thead>
```

#### Table Body
**Row Structure**:
```jsx
<tr className="hover:bg-gray-50 dark:hover:bg-slate-800">
  <td>Selection Checkbox</td>
  <td>Description + Merchant Subtext</td>
  <td>Category Badge</td>
  <td>Formatted Amount ($X.XX)</td>
  <td>Formatted Date (MMM d, yyyy)</td>
  <td>Employee Name</td>
  <td>StatusBadge Component</td>
  <td>Action Buttons Row</td>
</tr>
```

#### Action Buttons (Permission-Based)
- **Edit**: Always visible for expense owners
- **Approve**: Pending expenses, manager+ permissions
- **Reject**: Pending expenses, manager+ permissions
- **Reset**: Change status back to Pending, manager+ permissions
- **Delete**: Manager+ permissions

### 5. Mobile Card View
**Element**: `<div className="md:hidden divide-y divide-gray-200 dark:divide-slate-700">`
**Card Structure**:
```jsx
<div className="p-4 hover:bg-gray-50 dark:hover:bg-slate-800">
  <div className="flex items-start mb-3">
    <Checkbox + Expense Summary />
  </div>
  <div className="grid grid-cols-2 gap-4 text-xs mb-3">
    <div>Category: {category}</div>
    <div>Date: {formattedDate}</div>
    <div className="col-span-2">Employee: {employeeName}</div>
  </div>
  <div className="flex flex-wrap gap-2">
    <Action Buttons />
  </div>
</div>
```

### 6. Status Badge Component
**Internal Component**: `StatusBadge`
**Variants**:
- `Draft`: secondary (gray)
- `Pending`: warning (yellow)
- `Approved`: success (green)
- `Rejected`: danger (red)

**Implementation**:
```typescript
const StatusBadge: React.FC<{ status: Expense['status'] }> = ({ status }) => {
  const variants = {
    Draft: 'secondary',
    Pending: 'warning',
    Approved: 'success',
    Rejected: 'danger',
  } as const;
  return <Badge variant={variants[status]}>{status}</Badge>;
};
```

### 7. Expense Form Modal (External Component)
**Component**: `ExpenseForm` from `../components/expenses/ExpenseForm`
**Integration**: Modal state managed by main Expenses component
**Features**:
- Full expense creation/editing form
- OCR receipt processing
- AI-powered categorization
- File upload capabilities
- Form validation with Zod schema

## Data Processing Logic

### Filtering System
**Complex `useMemo` Hook** with multiple filter criteria:
- **Text Search**: Description, merchant, category, employee name
- **Status Filter**: Exact match against expense status
- **Category Filter**: Exact match or "all" for no filter
- **Employee Filter**: Case-insensitive substring match
- **Date Range**: Inclusive date range with proper boundary handling

### Bulk Operations Processing
**Handler**: `handleBulkAction(action, selectedItems, data)`
- Validates action permissions for each selected item
- Constructs API payload with expense IDs and action data
- Handles success/error responses with user feedback
- Clears selection and refreshes data on success

### CSV Import/Export Logic
**Export Function**: `handleExport()`
- Filters current expenses based on active filters
- Maps to CSV-compatible format with proper headers
- Downloads via browser with timestamped filename
- Audit logs the export action

**Import Function**: `handleImport(file)`
- Validates file type and size (CSV, 5MB limit)
- Parses CSV with required headers validation
- Validates each row data (amount, date, required fields)
- Creates expenses with error tracking
- Provides user feedback on import results

## Real-time Updates Integration

### Socket.IO Event Handlers
```typescript
useEffect(() => {
  const socket = getSocket();

  const onCreated = (data: any) =>
    setExpenses(prev => [{ ...data, amount: Number(data.amount) }, ...prev]);

  const onUpdated = (data: any) =>
    setExpenses(prev => prev.map(expense =>
      expense.id === data.id ? { ...expense, ...data } : expense
    ));

  const onDeleted = ({ id }: any) =>
    setExpenses(prev => prev.filter(expense => expense.id !== id));

  socket.on('expense:created', onCreated);
  socket.on('expense:updated', onUpdated);
  socket.on('expense:deleted', onDeleted);

  return () => {
    socket.off('expense:created', onCreated);
    socket.off('expense:updated', onUpdated);
    socket.off('expense:deleted', onDeleted);
  };
}, [user]);
```

## Permission-Based Rendering

### RBAC Integration
```typescript
const { canAction } = useRBAC();

// Action buttons conditionally rendered
{canAction('expense:approve') && (
  <ApproveButton onClick={() => handleStatusChange(expense.id, 'Approved')} />
)}

{canAction('expense:delete') && (
  <DeleteButton onClick={() => deleteExpense(expense.id)} />
)}
```

### Bulk Actions Filtering
```typescript
const filteredActions = commonBulkActions.expenses.filter(action => {
  switch (action.id) {
    case 'approve':
    case 'reject':
      return canAction('expense:edit');
    case 'delete':
      return canAction('expense:delete');
    default:
      return true;
  }
});
```

## Performance Optimizations

### Filtering Optimization
- `useMemo` hook prevents unnecessary recalculations
- Debounced search input to reduce filter operations
- Efficient array operations on large expense lists

### Loading States
- Skeleton loading for initial data fetch
- Spinner indicators for individual expense updates
- Optimistic UI updates for immediate user feedback

### Memory Management
- Proper cleanup of socket event listeners
- Efficient state updates to prevent unnecessary re-renders
- Pagination support for large expense datasets (future enhancement)

## Error Handling & User Feedback

### API Error Handling
- Network error detection with user-friendly messages
- Form validation errors with field-level feedback
- Bulk operation error handling with partial success reporting
- Import error tracking with detailed row-by-row feedback

### Audit Logging Integration
```typescript
// All major actions are audit logged
recordAuditEvent({
  actorId: user.id,
  actorName: user.name,
  action: 'expenses:exported',
  entityType: 'expense',
  entityId: expenseId,
  details: { count: filteredExpenses.length }
});
```

## Testing Considerations

### Component Testing
- Filter logic unit tests with various input combinations
- Permission-based rendering tests for different user roles
- Form validation and error state testing
- Bulk operation logic and edge case handling

### Integration Testing
- API contract validation for all expense endpoints
- Socket.IO real-time update testing
- File upload and CSV import/export testing
- Permission enforcement across different user contexts

### E2E Testing
- Complete expense submission and approval workflows
- Bulk operations with multiple expense selections
- Import/export functionality with various CSV formats
- Real-time updates and concurrent user interactions
- Mobile responsiveness and touch interactions

The Expenses page component architecture provides a comprehensive, scalable solution for expense management with advanced filtering, bulk operations, real-time updates, and extensive permission controls. The dual-view approach (desktop table + mobile cards) ensures optimal user experience across all devices while maintaining consistent functionality and security.
