# Bank Feeds - UI Inventory & Interactions

## Page Structure

### Layout Hierarchy
```
Bank Feeds Page
├── Header Section (flex justify-between items-center)
│   ├── Title Section (div)
│   │   ├── H1: "Bank Feeds" (text-2xl font-bold)
│   │   └── Description (text-gray-600 dark:text-gray-300)
│   └── Action Section
│       └── Upload CSV Button (Button component)
│           └── Hidden File Input (input[type="file"])
├── Filters Section (Card)
│   ├── Filter Row (grid grid-cols-1 sm:grid-cols-3 gap-4)
│   │   ├── Status Filter (Select component)
│   │   ├── Empty Spacer (div)
│   │   └── Refresh Button (Button variant="secondary")
├── Transactions Section (Card padding="none")
│   ├── Table Container (overflow-x-auto)
│   │   ├── Transactions Table (min-w-full divide-y)
│   │   │   ├── Table Header (bg-gray-50 dark:bg-slate-800)
│   │   │   └── Table Body (bg-white dark:bg-slate-900)
│   └── Pagination Section (flex items-center justify-between)
│       ├── Page Info (text-sm text-gray-600)
│       └── Navigation Buttons (space-x-2)
│           ├── Previous Button
│           └── Next Button
└── Rules Section (Card)
    ├── Rules Header (border-b pb-4 mb-6)
    │   └── H3: "Rules" (text-lg font-medium)
    └── Rules Grid (grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4)
        └── Rule Cards (border rounded-lg p-4)
            ├── Priority (text-sm text-gray-500)
            ├── Match Text (font-medium)
            └── Category (text-sm text-gray-600)
```

## UI Elements Inventory

### 1. Header Section Elements

#### Title (H1)
- **Element**: `<h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">`
- **Content**: "Bank Feeds"
- **Styling**: Large, bold, theme-aware colors
- **Purpose**: Page title

#### Description (P)
- **Element**: `<p className="text-gray-600 dark:text-gray-300">`
- **Content**: "Import transactions, define rules, and reconcile expenses"
- **Styling**: Medium gray, theme-aware
- **Purpose**: Page subtitle/description

#### Upload CSV Button
- **Element**: `<Button onClick={...}>Upload CSV</Button>`
- **Styling**: Primary button style
- **Interaction**: Triggers hidden file input
- **Purpose**: Initiate CSV file upload

#### Hidden File Input
- **Element**: `<input id="bank-csv" className="hidden" type="file" accept=".csv" onChange={...}>`
- **Styling**: Hidden (className="hidden")
- **Attributes**: accept=".csv" only
- **Interaction**: File selection triggers onUpload handler

### 2. Filters Section Elements

#### Filters Card
- **Element**: `<Card>` container
- **Layout**: Grid with responsive columns (1/3/3 on different screen sizes)

#### Status Select
- **Element**: `<Select label="Status" value={status} onValueChange={...} options={...}>`
- **Options**:
  - `{ value: '', label: 'All' }`
  - `{ value: 'Unreconciled', label: 'Unreconciled' }`
  - `{ value: 'Matched', label: 'Matched' }`
- **Interaction**: Updates status filter, triggers data reload

#### Refresh Button
- **Element**: `<Button variant="secondary" onClick={load}>Refresh</Button>`
- **Styling**: Secondary variant
- **Interaction**: Manually reloads data from APIs

### 3. Transactions Table Elements

#### Table Container
- **Element**: `<div className="overflow-x-auto">`
- **Purpose**: Horizontal scrolling on small screens

#### Table Structure
- **Element**: `<table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">`
- **Styling**: Full width, theme-aware borders

#### Table Header
- **Element**: `<thead className="bg-gray-50 dark:bg-slate-800">`
- **Columns**:
  1. **Date**: "Date" (text-left)
  2. **Description**: "Description" (text-left)
  3. **Amount**: "Amount" (text-right)
  4. **Category**: "Category" (text-left)
  5. **Status**: "Status" (text-left)
  6. **Actions**: "Actions" (text-left)

#### Table Body
- **Element**: `<tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">`
- **Row States**:
  - Loading: Single row with "Loading..." message
  - Empty: Single row with "No transactions" message
  - Data: Multiple rows with transaction data

#### Transaction Row
- **Element**: `<tr className="hover:bg-gray-50 dark:hover:bg-slate-800">`
- **Cells**:
  1. **Date**: Formatted date string
  2. **Description**: Transaction description
  3. **Amount**: Formatted currency (right-aligned)
  4. **Category**: merchant || account || '—'
  5. **Status**: Transaction status
  6. **Actions**: Match/Unmatch buttons

#### Match Button
- **Element**: `<button className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors">`
- **Content**: "Match"
- **Condition**: Only shown when `t.status === 'Unreconciled'`
- **Interaction**: Calls `match(t.id)` function
- **Styling**: Blue background with hover effects

#### Unmatch Button
- **Element**: `<button className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors">`
- **Content**: "Unmatch"
- **Condition**: Only shown when `t.status === 'Matched'`
- **Interaction**: Calls `unmatch(t.id)` function
- **Styling**: Red background with hover effects

### 4. Pagination Elements

#### Pagination Container
- **Element**: `<div className="flex items-center justify-between px-6 py-4">`

#### Page Info
- **Element**: `<div className="text-sm text-gray-600 dark:text-gray-400">`
- **Content**: "Page {page} {total ? `of ${Math.max(1, Math.ceil(total / pageSize))}` : ''}"
- **Purpose**: Display current page and total pages

#### Previous Button
- **Element**: `<button className="px-3 py-1 text-xs bg-gray-200 dark:bg-slate-700 rounded disabled:opacity-50"`
- **Attributes**: `disabled={page <= 1}`
- **Interaction**: `onClick={() => setPage(p => Math.max(1, p - 1))}`
- **Content**: "Prev"

#### Next Button
- **Element**: `<button className="px-3 py-1 text-xs bg-gray-200 dark:bg-slate-700 rounded disabled:opacity-50"`
- **Attributes**: `disabled={total != null && page >= Math.ceil(total / pageSize)}`
- **Interaction**: `onClick={() => setPage(p => p + 1)}`
- **Content**: "Next"

### 5. Rules Section Elements

#### Rules Card
- **Element**: `<Card>` container

#### Rules Header
- **Element**: `<div className="border-b border-gray-200 dark:border-slate-700 pb-4 mb-6">`
- **Content**: `<h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Rules</h3>`

#### Rules Grid
- **Element**: `<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">`
- **Purpose**: Responsive card layout

#### Rule Card
- **Element**: `<div className="border border-gray-200 dark:border-slate-700 rounded-lg p-4 bg-white dark:bg-slate-800">`
- **Content**:
  - Priority: "Priority {r.priority}"
  - Match Text: "Match: {r.matchText}"
  - Category: "Category: {r.category || '—'}"

#### Empty Rules State
- **Element**: `<div className="text-gray-500 dark:text-gray-400">`
- **Content**: "No rules"
- **Condition**: When `rules.length === 0`

## User Interactions

### Primary Interactions

#### 1. File Upload
- **Trigger**: Click "Upload CSV" button
- **Process**:
  1. Hidden file input activated
  2. User selects CSV file
  3. Validation: file extension check (`.csv`)
  4. API call: `POST /bank/import`
  5. Success: Alert "Import complete" + data reload
  6. Error: Alert "Import failed"

#### 2. Transaction Matching
- **Trigger**: Click "Match" button on unreconciled transaction
- **Process**:
  1. API call: `GET /reconcile/suggest/${transactionId}`
  2. Validation: Check if suggestions exist
  3. If no suggestions: Alert "No suggestions found"
  4. If suggestions exist: Use first suggestion
  5. API call: `POST /reconcile/match`
  6. Success: Data reload

#### 3. Transaction Unmatching
- **Trigger**: Click "Unmatch" button on matched transaction
- **Process**:
  1. API call: `POST /reconcile/unmatch`
  2. Success: Data reload

#### 4. Status Filtering
- **Trigger**: Change status dropdown selection
- **Process**:
  1. Update `status` state
  2. Automatic data reload (useEffect dependency)

#### 5. Manual Refresh
- **Trigger**: Click "Refresh" button
- **Process**: Call `load()` function

#### 6. Pagination
- **Trigger**: Click Previous/Next buttons
- **Process**:
  1. Update `page` state
  2. Automatic data reload (useEffect dependency)

### Secondary Interactions

#### Hover Effects
- **Table Rows**: `hover:bg-gray-50 dark:hover:bg-slate-800`
- **Action Buttons**: Background color changes on hover

#### Loading States
- **Table**: Shows "Loading..." when `isLoading = true`
- **Buttons**: No loading states (synchronous operations)

#### Error Handling
- **File Upload**: Basic error alerts
- **API Failures**: Generic error handling
- **Validation**: File type checking only

## Responsive Design

### Breakpoint Behavior

#### Mobile (default grid-cols-1)
- Filters: Single column stack
- Rules: Single column stack
- Table: Horizontal scroll required

#### Small (sm:grid-cols-2/3)
- Filters: 3-column layout
- Rules: 2-column layout
- Table: Horizontal scroll may be needed

#### Large (lg:grid-cols-3)
- Rules: 3-column layout
- Other elements maintain responsive behavior

### Accessibility Features

#### Keyboard Navigation
- **Tab Order**: Logical flow through interactive elements
- **Enter/Space**: Button activation
- **Arrow Keys**: Select dropdown navigation

#### Screen Reader Support
- **Labels**: Proper labeling for form controls
- **Table Headers**: Semantic table structure
- **Button Labels**: Clear action descriptions
- **Status Messages**: Text-based status information

#### Focus Management
- **Visible Focus**: Theme-aware focus indicators
- **Logical Flow**: Tab order follows visual layout

## Theme Support

### Light Theme Classes
- Backgrounds: `bg-white`, `bg-gray-50`
- Text: `text-gray-900`, `text-gray-600`, `text-gray-500`
- Borders: `border-gray-200`, `divide-gray-200`

### Dark Theme Classes
- Backgrounds: `dark:bg-slate-900`, `dark:bg-slate-800`
- Text: `dark:text-gray-100`, `dark:text-gray-300`, `dark:text-gray-400`
- Borders: `dark:border-slate-700`, `dark:divide-slate-700`

### Theme-Specific Interactions
- Hover states adapt to theme
- Button colors support theme overrides (`[data-theme='RedAIssa']`)
- Consistent contrast ratios across themes

## Performance Considerations

### Rendering Optimizations
- **Pagination**: Limits DOM nodes (50 items per page)
- **Conditional Rendering**: Loading/empty states
- **Memoization**: `useMemo` for filtered data (basic implementation)

### Data Loading Strategy
- **Parallel API Calls**: Transactions and rules loaded together
- **Incremental Loading**: Pagination prevents large initial loads
- **Manual Refresh**: User-controlled data updates

### Memory Management
- **State Cleanup**: Automatic cleanup on unmount
- **Efficient Updates**: Minimal re-renders with proper dependencies
