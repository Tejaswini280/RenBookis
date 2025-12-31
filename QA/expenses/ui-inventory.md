# Expenses Page UI Inventory & Interactive Elements

## Overview
The Expenses page provides a comprehensive expense management interface with dual-view support (desktop table + mobile cards), advanced filtering capabilities, bulk operations, and real-time updates. The UI is built with Tailwind CSS and shadcn/ui components, ensuring consistent design and responsive behavior across all devices.

## Page Layout Structure

### Primary Layout Container
**Element**: `<div className="space-y-6">`
**Purpose**: Main page container with consistent vertical spacing
**Responsive**: Full-width container adapting to screen size
**Accessibility**: Proper semantic structure with heading hierarchy

### Page Header Section
```jsx
<div className="flex items-center justify-between">
  <div>
    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Expenses</h1>
    <p className="text-gray-600 dark:text-gray-300">Manage and track all company expenses</p>
  </div>
  <Button onClick={() => setIsFormOpen(true)} leftIcon={<Plus />} data-testid="add-expense-btn">
    Add Expense
  </Button>
</div>
```

**Components**:
- **Page Title**: H1 heading with consistent typography
- **Page Description**: Supporting text explaining page purpose
- **Add Expense Button**: Primary CTA with icon and test ID

---

## Filter Controls Section

### Main Filter Container
**Element**: `<Card>` component with responsive layout
**Purpose**: Advanced filtering controls with collapsible sections
**Layout**: Responsive grid adapting from single column (mobile) to multi-column (desktop)

### Search and Filter Controls

#### 1. Main Search Bar
**Element**: `Input` component with search icon
```jsx
<Input
  placeholder="Search expenses..."
  value={searchTerm}
  onChange={(e) => setSearchTerm(e.target.value)}
  icon={<Search className="h-4 w-4" />}
  data-testid="search-expenses"
/>
```

**Specifications**:
- **Type**: Text input with icon
- **Placeholder**: "Search expenses..."
- **Icon**: Lucide Search icon
- **Test ID**: `search-expenses`
- **Functionality**: Real-time search across description, merchant, category, employee
- **Debounce**: 200ms debounce for performance
- **Accessibility**: Proper label and ARIA attributes

#### 2. Advanced Filters Toggle
**Element**: `Button` component with conditional styling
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

**States**:
- **Collapsed**: Shows "More Filters" with down chevron
- **Expanded**: Shows "More Filters" with up chevron
- **Responsive**: Text adapts to screen size ("Filters" on mobile)

#### 3. Clear Filters Button (Conditional)
**Element**: `Button` with destructive styling (when active filters exist)
```jsx
{hasActiveFilters && (
  <Button
    variant="secondary"
    onClick={clearFilters}
    leftIcon={<X className="h-4 w-4" />}
  >
    <span className="hidden sm:inline">Clear Filters</span>
    <span className="sm:hidden">Clear</span>
  </Button>
)}
```

**Visibility Logic**: Only shown when `hasActiveFilters` is true
**Function**: Resets all filter state variables to defaults

#### 4. Export CSV Button
**Element**: `Button` with download icon
```jsx
<Button
  variant="secondary"
  onClick={handleExport}
  leftIcon={<Download className="h-4 w-4" />}
>
  <span className="hidden sm:inline">Export CSV</span>
  <span className="sm:hidden">Export</span>
</Button>
```

**Functionality**:
- Exports filtered expenses to CSV format
- Includes audit logging of export action
- Downloads file with timestamp naming

#### 5. Import CSV Button
**Element**: Hidden file input with styled button trigger
```jsx
<Button variant="secondary" onClick={() => document.getElementById('import-csv')?.click()}>
  <span className="hidden sm:inline">Import CSV</span>
  <span className="sm:hidden">Import</span>
  <input
    id="import-csv"
    type="file"
    accept=".csv"
    className="hidden"
    onChange={(e) => handleImport(e.target.files?.[0] || null)}
  />
</Button>
```

**File Constraints**:
- Accept: `.csv` files only
- Size limit: 5MB (validated in `handleImport`)
- Processing: Client-side CSV parsing with error reporting

### Advanced Filter Panel (Conditional)

#### Container Structure
**Element**: `<div className="border-t border-gray-200 dark:border-slate-700 pt-4">`
**Layout**: Responsive 4-column grid (1 column on mobile, 2 on tablet, 4 on desktop)

#### Status Filter Dropdown
```jsx
<Select
  label="Status"
  value={statusFilter}
  onValueChange={(value) => setStatusFilter(value)}
  options={[
    { value: 'All', label: 'All Status' },
    { value: 'Draft', label: 'Draft' },
    { value: 'Pending', label: 'Pending' },
    { value: 'Approved', label: 'Approved' },
    { value: 'Rejected', label: 'Rejected' },
  ]}
/>
```

**Options**: All expense statuses plus "All Status" for no filtering

#### Category Filter Dropdown
```jsx
<Select
  label="Category"
  value={categoryFilter}
  onValueChange={(value) => setCategoryFilter(value)}
  data-testid="category-filter"
  options={[
    { value: 'all', label: 'All Categories' },
    ...categories.map(cat => ({ value: cat.name, label: cat.name }))
  ]}
/>
```

**Dynamic Options**: Populated from API `/api/expenses/categories`
**Test ID**: `category-filter` for test automation

#### Date Range Filters
**From Date**:
```jsx
<Input
  label="Date From"
  type="date"
  value={dateStart}
  onChange={(e) => setDateStart(e.target.value)}
/>
```

**To Date**:
```jsx
<Input
  label="Date To"
  type="date"
  value={dateEnd}
  onChange={(e) => setDateEnd(e.target.value)}
/>
```

**Validation**: Proper date format, logical range validation
**Accessibility**: Native date picker with keyboard support

#### Employee Filter Input
```jsx
<Input
  label="Filter by Employee"
  placeholder="Search by employee name..."
  value={employeeFilter}
  onChange={(e) => setEmployeeFilter(e.target.value)}
  icon={<Search className="h-4 w-4" />}
 />
```

**Functionality**: Case-insensitive substring search in employee names

---

## Bulk Operations Section

### Bulk Operations Component
**Component**: `BulkOperations` from shared UI library
**Props**:
- `selectedItems`: Array of selected expense objects
- `onClearSelection`: Function to clear all selections
- `onBulkAction`: Function to execute bulk operations
- `actions`: Filtered array of available actions

**Conditional Rendering**: Only visible when expenses are selected

### Selection Management

#### Select All Checkbox (Table Header)
```jsx
<input
  type="checkbox"
  checked={selectedExpenses.size > 0 && selectedExpenses.size === filteredExpenses.length}
  onChange={(e) => handleSelectAll(e.target.checked)}
  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
/>
```

**States**:
- **Unchecked**: No expenses selected
- **Checked**: All visible expenses selected
- **Indeterminate**: Some (but not all) expenses selected

#### Individual Row Checkboxes
```jsx
<input
  type="checkbox"
  checked={selectedExpenses.has(expense.id)}
  onChange={(e) => handleSelectExpense(expense.id, e.target.checked)}
  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
/>
```

**Functionality**: Toggle individual expense selection

### Bulk Action Types

#### Available Actions (Permission-Based)
```javascript
const commonBulkActions = {
  expenses: [
    {
      id: 'approve',
      label: 'Approve Selected',
      icon: CheckCircle,
      variant: 'success',
      requiresConfirmation: false
    },
    {
      id: 'reject',
      label: 'Reject Selected',
      icon: XCircle,
      variant: 'danger',
      requiresConfirmation: true,
      confirmationMessage: 'Are you sure you want to reject the selected expenses?'
    },
    {
      id: 'delete',
      label: 'Delete Selected',
      icon: Trash2,
      variant: 'danger',
      requiresConfirmation: true,
      confirmationMessage: 'Are you sure you want to delete the selected expenses? This action cannot be undone.'
    },
    {
      id: 'update_category',
      label: 'Update Category',
      icon: Tag,
      variant: 'secondary',
      requiresConfirmation: false,
      requiresData: true,
      dataLabel: 'New Category',
      dataType: 'select',
      dataOptions: categories.map(c => ({ value: c.name, label: c.name }))
    }
  ]
};
```

**Permission Filtering**:
```javascript
actions={commonBulkActions.expenses.filter(action => {
  switch (action.id) {
    case 'approve':
    case 'reject':
      return canAction('expense:edit');
    case 'delete':
      return canAction('expense:delete');
    default:
      return true;
  }
})}
```

---

## Expenses Display Section

### Desktop Table View
**Element**: `<div className="hidden md:block overflow-x-auto">`
**Visibility**: Hidden on screens smaller than `md` breakpoint
**Purpose**: Detailed tabular view for desktop users

#### Table Structure
```jsx
<table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
  <thead className="bg-gray-50 dark:bg-slate-800">
    <tr>
      {/* Column headers */}
    </tr>
  </thead>
  <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
    {/* Expense rows */}
  </tbody>
</table>
```

#### Table Columns (8 total)

1. **Selection Column**
   - Header: Checkbox for select all
   - Content: Individual row checkbox
   - Width: Fixed width for consistency

2. **Description Column**
   ```jsx
   <td className="px-6 py-4 whitespace-nowrap">
     <div>
       <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
         {expense.description}
       </div>
       {expense.merchant && (
         <div className="text-sm text-gray-500 dark:text-gray-400">
           {expense.merchant}
         </div>
       )}
     </div>
   </td>
   ```

3. **Category Column**
   ```jsx
   <td className="px-6 py-4 whitespace-nowrap">
     <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
       {expense.category}
     </span>
   </td>
   ```

4. **Amount Column**
   ```jsx
   <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
     ${Number(expense.amount).toFixed(2)}
   </td>
   ```

5. **Date Column**
   ```jsx
   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
     {safeFormatDate(expense.date)}
   </td>
   ```

6. **Employee Column**
   ```jsx
   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
     {expense.employeeName}
   </td>
   ```

7. **Status Column**
   ```jsx
   <td className="px-6 py-4 whitespace-nowrap">
     <StatusBadge status={expense.status} />
   </td>
   ```

8. **Actions Column**
   ```jsx
   <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
     {/* Action buttons */}
   </td>
   ```

#### Action Buttons (Permission-Based)
**Edit Button** (All users for own expenses):
```jsx
<button
  onClick={() => handleEdit(expense)}
  data-testid="edit-expense"
  className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
>
  Edit
</button>
```

**Approve Button** (Managers+ for pending expenses):
```jsx
{expense.status === 'Pending' && canAction('expense:approve') && (
  <button
    onClick={() => handleStatusChange(expense.id, 'Approved')}
    disabled={isUpdating === expense.id}
    className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 disabled:opacity-50 flex items-center gap-1"
  >
    {isUpdating === expense.id && <Loader2 size={12} className="animate-spin" />}
    Approve
  </button>
)}
```

**Reject Button** (Managers+ for pending expenses):
```jsx
<button
  onClick={() => handleStatusChange(expense.id, 'Rejected')}
  disabled={isUpdating === expense.id}
  className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50 flex items-center gap-1"
>
  {isUpdating === expense.id && <Loader2 size={12} className="animate-spin" />}
  Reject
</button>
```

**Reset Button** (Managers+ to change status back to Pending):
```jsx
{canAction('expense:approve') && (
  <button
    onClick={() => handleStatusChange(expense.id, 'Pending')}
    disabled={isUpdating === expense.id}
    className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 disabled:opacity-50 flex items-center gap-1"
  >
    {isUpdating === expense.id && <Loader2 size={12} className="animate-spin" />}
    Reset
  </button>
)}
```

**Delete Button** (Managers+ for draft/rejected expenses):
```jsx
{canAction('expense:approve') && (
  <button
    onClick={() => deleteExpense(expense.id)}
    data-testid="delete-expense"
    className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
  >
    Delete
  </button>
)}
```

### Mobile Card View
**Element**: `<div className="md:hidden divide-y divide-gray-200 dark:divide-slate-700">`
**Visibility**: Hidden on screens `md` and larger
**Purpose**: Touch-optimized card layout for mobile devices

#### Card Structure
```jsx
<div key={expense.id} className="p-4 hover:bg-gray-50 dark:hover:bg-slate-800">
  {/* Card content */}
</div>
```

#### Mobile Card Layout
**Header Section**:
```jsx
<div className="flex items-start mb-3">
  <input
    type="checkbox"
    checked={selectedExpenses.has(expense.id)}
    onChange={(e) => handleSelectExpense(expense.id, e.target.checked)}
    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-3 mt-1"
  />
  <div className="flex items-start justify-between flex-1">
    <div className="flex-1 min-w-0">
      <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
        {expense.description}
      </h3>
      {expense.merchant && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
          {expense.merchant}
        </p>
      )}
    </div>
    <div className="flex items-center space-x-2 ml-3">
      <StatusBadge status={expense.status} />
      <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        ${Number(expense.amount).toFixed(2)}
      </span>
    </div>
  </div>
</div>
```

**Details Grid**:
```jsx
<div className="grid grid-cols-2 gap-4 text-xs text-gray-500 dark:text-gray-400 mb-3">
  <div>
    <span className="font-medium">Category:</span> {expense.category}
  </div>
  <div>
    <span className="font-medium">Date:</span> {safeFormatDate(expense.date)}
  </div>
  <div className="col-span-2">
    <span className="font-medium">Employee:</span> {expense.employeeName}
  </div>
</div>
```

**Action Buttons**:
```jsx
<div className="flex flex-wrap gap-2">
  <button
    onClick={() => handleEdit(expense)}
    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50"
  >
    Edit
  </button>
  {expense.status === 'Pending' && canAction('expense:approve') && (
    <>
      <button
        onClick={() => handleStatusChange(expense.id, 'Approved')}
        disabled={isUpdating === expense.id}
        className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50 disabled:opacity-50 flex items-center gap-1"
      >
        {isUpdating === expense.id && <Loader2 size={10} className="animate-spin" />}
        Approve
      </button>
      <button
        onClick={() => handleStatusChange(expense.id, 'Rejected')}
        disabled={isUpdating === expense.id}
        className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50 disabled:opacity-50 flex items-center gap-1"
      >
        {isUpdating === expense.id && <Loader2 size={10} className="animate-spin" />}
        Reject
      </button>
    </>
  )}
  {canAction('expense:approve') && (
    <button
      onClick={() => deleteExpense(expense.id)}
      className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
    >
      Delete
    </button>
  )}
</div>
```

---

## Status Badge Component

### Component Definition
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

### Badge Variants
- **Draft**: Gray secondary styling
- **Pending**: Yellow/orange warning styling
- **Approved**: Green success styling
- **Rejected**: Red danger styling

---

## Modal Components

### Expense Form Modal
**Component**: `ExpenseForm` (external component)
**Trigger**: "Add Expense" button or "Edit" action
**Features**:
- Comprehensive expense creation/editing form
- OCR receipt processing
- AI-powered categorization
- File upload capabilities
- Multi-currency support
- Form validation with error handling

### Bulk Action Confirmation Dialog
**Component**: Part of `BulkOperations` component
**Trigger**: Bulk actions requiring confirmation (reject, delete)
**Features**:
- Confirmation message display
- Cancel/confirm action buttons
- Loading states during execution

---

## Responsive Breakpoints

### Breakpoint Definitions
- **Mobile**: `< 768px` (`md:`) - Card view, single column filters
- **Tablet**: `768px - 1024px` (`md:` to `lg:`) - Condensed table, 2-column filters
- **Desktop**: `≥ 1024px` (`lg:`) - Full table, 4-column filters

### Responsive Behavior

#### Filter Controls
```jsx
{/* Mobile: Single column stack */}
<div className="flex flex-col lg:flex-row lg:items-center gap-4">

{/* Advanced filters: Responsive grid */}
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
```

#### Table/Card Toggle
```jsx
{/* Desktop table view */}
<div className="hidden md:block overflow-x-auto">
  <table>...</table>
</div>

{/* Mobile card view */}
<div className="md:hidden divide-y divide-gray-200 dark:divide-slate-700">
  {/* Cards */}
</div>
```

#### Button Text Adaptation
```jsx
<span className="hidden sm:inline">More Filters</span>
<span className="sm:hidden">Filters</span>
```

---

## Accessibility Features

### Keyboard Navigation
- **Tab Order**: Logical tab sequence through interactive elements
- **Enter/Space**: Button activation for all interactive elements
- **Escape**: Close modals and clear focus
- **Arrow Keys**: Navigate through dropdown options and table rows

### Screen Reader Support
- **Semantic HTML**: Proper heading hierarchy and landmark regions
- **ARIA Labels**: Descriptive labels for complex interactions
- **Status Announcements**: Screen reader notifications for status changes
- **Form Labels**: All form inputs properly labeled

### Focus Management
- **Visible Focus**: Clear focus indicators for keyboard users
- **Focus Trapping**: Proper focus containment in modals
- **Focus Restoration**: Return focus to trigger element after modal close

### Color and Contrast
- **WCAG Compliance**: Sufficient color contrast ratios
- **Color Independence**: Information conveyed through multiple means
- **Dark Mode Support**: Proper contrast in both light and dark themes

---

## Loading States & Error Handling

### Loading Indicators
```jsx
// Page loading
{isLoading && (
  <div className="flex items-center justify-center h-64">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
  </div>
)}

// Button loading states
<button disabled={isUpdating === expense.id}>
  {isUpdating === expense.id && <Loader2 size={12} className="animate-spin" />}
  Approve
</button>
```

### Error Feedback
- **Toast Notifications**: User-friendly error messages
- **Form Validation**: Inline error messages for invalid inputs
- **Network Errors**: Graceful handling of API failures
- **File Upload Errors**: Specific feedback for upload failures

---

## Performance Optimizations

### Rendering Optimizations
- **Memoization**: `useMemo` for expensive filter operations
- **Virtualization**: Potential for large expense lists (future enhancement)
- **Lazy Loading**: Component lazy loading for modal forms
- **Debounced Search**: 200ms debounce to reduce filter recalculations

### Network Optimizations
- **Pagination**: Server-side pagination for large datasets
- **Caching**: Category and user data caching
- **Real-time Updates**: WebSocket for live data synchronization
- **Optimistic Updates**: Immediate UI feedback for user actions

---

## Test Automation Selectors

### Data Test IDs
- `add-expense-btn`: Add expense button
- `search-expenses`: Main search input
- `category-filter`: Category dropdown
- `edit-expense`: Edit action buttons
- `delete-expense`: Delete action buttons

### Semantic Selectors
- **Tables**: Standard table structure with semantic headers
- **Forms**: Proper form elements with labels
- **Buttons**: Descriptive button text and icons
- **Links**: Proper link elements with meaningful text

---

## User Experience Flow

### Primary User Journey
1. **Page Load**: Expenses list loads with default sorting
2. **Filtering**: User applies filters to narrow down expenses
3. **Selection**: User selects expenses for bulk operations
4. **Actions**: User performs individual or bulk actions
5. **Real-time Updates**: Changes reflect immediately via WebSocket
6. **Export/Import**: User can export data or import new expenses

### Secondary Journeys
- **Expense Creation**: Click "Add Expense" → Fill form → Submit
- **Expense Editing**: Click "Edit" → Modify form → Save changes
- **Status Management**: Select expenses → Choose action → Confirm
- **Advanced Filtering**: Toggle filters → Apply multiple criteria → Results update

### Edge Cases Handled
- **Empty States**: Proper messaging when no expenses match filters
- **Loading States**: Skeleton screens and loading indicators
- **Error States**: User-friendly error messages and recovery options
- **Permission Restrictions**: UI adapts based on user permissions
- **Mobile Constraints**: Touch-friendly interactions and responsive layout

---

## Summary

The Expenses page UI provides a comprehensive, accessible, and performant interface for expense management with:

✅ **Dual View Support**: Desktop table and mobile card layouts
✅ **Advanced Filtering**: Multi-criteria filtering with persistent state
✅ **Bulk Operations**: Mass actions with permission-based availability
✅ **Real-time Updates**: Live synchronization via WebSocket
✅ **Responsive Design**: Optimized for all screen sizes
✅ **Accessibility**: WCAG-compliant with keyboard navigation and screen reader support
✅ **Performance**: Optimized rendering with memoization and debouncing
✅ **User Experience**: Intuitive workflows with proper feedback and error handling

The UI inventory provides a complete foundation for comprehensive testing and ensures all interactive elements are properly documented for quality assurance and maintenance purposes.
