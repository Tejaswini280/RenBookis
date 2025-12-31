# Bank Feeds - Component Inventory

## Overview
The Bank Feeds page provides comprehensive bank transaction management including CSV import, reconciliation, and rule-based matching capabilities.

## Component Hierarchy

```
BankFeeds (Main Component)
├── Header Section
│   ├── Title ("Bank Feeds")
│   ├── Description
│   └── Upload CSV Button
│       └── Hidden File Input
├── Filters Card
│   ├── Status Select Dropdown
│   ├── Empty Placeholder
│   └── Refresh Button
├── Transactions Table Card
│   ├── Table Header
│   │   ├── Date Column
│   │   ├── Description Column
│   │   ├── Amount Column
│   │   ├── Category Column
│   │   ├── Status Column
│   │   └── Actions Column
│   ├── Table Body
│   │   ├── Loading Row (when isLoading=true)
│   │   ├── Empty Row (when no transactions)
│   │   └── Transaction Rows (mapped from filtered array)
│   │       ├── Date Cell (formatted date)
│   │       ├── Description Cell
│   │       ├── Amount Cell (right-aligned, formatted currency)
│   │       ├── Category Cell (merchant || account || '—')
│   │       ├── Status Cell
│   │       └── Actions Cell
│   │           ├── Match Button (when status='Unreconciled')
│   │           └── Unmatch Button (when status='Matched')
│   └── Pagination Controls
│       ├── Page Info Display
│       ├── Previous Button
│       └── Next Button
└── Rules Card
    ├── Rules Header ("Rules")
    └── Rules Grid
        ├── Rule Cards (mapped from rules array)
        │   ├── Priority Display
        │   ├── Match Text
        │   └── Category Display
        └── Empty State ("No rules")
```

## UI Component Usage

### Core UI Components
1. **Card** (from `../components/ui/Card`)
   - Filters section container
   - Transactions table container
   - Rules section container

2. **Button** (from `../components/ui/Button`)
   - Upload CSV button (with hidden file input)
   - Refresh button (variant="secondary")
   - Match button (inline action)
   - Unmatch button (inline action)
   - Previous/Next pagination buttons

3. **Select** (from `../components/ui/Select`)
   - Status filter dropdown with options:
     - All (value: '')
     - Unreconciled (value: 'Unreconciled')
     - Matched (value: 'Matched')

### Native HTML Elements
1. **File Input** (`<input type="file" accept=".csv">`)
   - Hidden file input for CSV upload
   - Triggered by "Upload CSV" button click

2. **Table** (`<table>`)
   - Responsive transaction display
   - Fixed header with sortable columns
   - Hover effects on rows

3. **Table Headers** (`<th>`)
   - 6 columns: Date, Description, Amount, Category, Status, Actions

4. **Table Rows** (`<tr>`)
   - Loading state row
   - Empty state row
   - Data rows (one per transaction)

5. **Table Cells** (`<td>`)
   - Various content types and alignments

## Component Props & Configuration

### BankFeeds Component
- **No props** (self-contained component)
- **State Management**:
  - `txns`: Array of `BankTransaction` objects
  - `rules`: Array of `BankRule` objects
  - `status`: String filter value
  - `page`: Current page number (default: 1)
  - `total`: Total transaction count
  - `isLoading`: Boolean loading state

### Button Configurations
- **Upload CSV**: Primary action button with file input trigger
- **Refresh**: Secondary variant button
- **Match/Unmatch**: Inline action buttons with color coding
- **Pagination**: Small buttons with disabled states

### Select Configuration
- **Label**: "Status"
- **Options**: 3 filter options (All, Unreconciled, Matched)
- **Controlled**: Updates `status` state

## Data Flow & State Management

### State Variables
1. **txns** (`BankTransaction[]`)
   - Fetched from `/bank/transactions` API
   - Filtered by status and paginated
   - Rendered in table rows

2. **rules** (`BankRule[]`)
   - Fetched from `/bank/rules` API
   - Displayed in rules grid

3. **status** (`string`)
   - Controls transaction filtering
   - Default: '' (all transactions)

4. **page** (`number`)
   - Controls pagination
   - Default: 1

5. **total** (`number`)
   - Total transaction count for pagination

6. **isLoading** (`boolean`)
   - Controls loading state display

### Event Handlers
1. **onUpload**: File upload handler with validation
2. **match**: Transaction reconciliation handler
3. **unmatch**: Transaction unmatching handler
4. **load**: Data refresh function
5. **Pagination**: Page navigation handlers

## Component Dependencies

### External Libraries
- **React**: Core framework (`useState`, `useEffect`, `useMemo`)
- **api**: Custom API client (`../lib/api`)
- **Date**: Native date formatting
- **Number**: Currency formatting

### Internal Components
- **Card**: Layout container component
- **Button**: Action button component
- **Select**: Dropdown selection component

## Accessibility Considerations

### Keyboard Navigation
- File upload triggered by button (not direct input access)
- Select dropdown keyboard accessible
- Table navigation with Tab key
- Button actions keyboard accessible

### Screen Reader Support
- Table headers properly labeled
- Button actions have clear labels
- Status information conveyed through text
- Loading states announced

### Visual Indicators
- Color-coded action buttons (blue for match, red for unmatch)
- Hover states on interactive elements
- Disabled state styling on pagination buttons
- Loading and empty state messaging

## Performance Considerations

### Rendering Optimization
- **useMemo** for filtered transactions (currently just returns txns)
- Pagination with 50 items per page
- Conditional rendering based on loading state

### Data Loading
- Parallel API calls in `load()` function
- Pagination reduces initial load size
- Refresh capability for data updates

### Memory Management
- State cleanup on component unmount (implicit)
- Efficient re-rendering with proper dependency arrays

## Testing Hooks

### Unit Testing
- Component mounting and rendering
- State updates and event handlers
- API call mocking
- Error handling scenarios

### Integration Testing
- API integration with mock responses
- File upload functionality
- Pagination behavior
- Filter application

### E2E Testing
- Complete transaction import workflow
- Reconciliation matching process
- Rule display and validation
- Error handling and user feedback
