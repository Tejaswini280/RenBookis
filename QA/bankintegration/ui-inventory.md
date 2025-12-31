# Bank Integration - UI Inventory & Interactions

## Page Structure

### Layout Hierarchy
```
Bank Integration Page
├── Header Section (flex items-center justify-between)
│   ├── Title Section (div)
│   │   ├── H1: "Bank Integration" (text-3xl font-bold text-gray-900 dark:text-white)
│   │   └── Description (text-gray-600 dark:text-gray-400 mt-2)
│   └── Action Buttons (flex gap-3)
│       ├── Import CSV Button (Button variant="secondary")
│       │   └── Upload Icon + "Import CSV" text
│       └── Connect Account Button (Button primary)
│           └── Plus Icon + "Connect Account" text
├── Dashboard Cards (grid grid-cols-1 md:grid-cols-4 gap-6)
│   ├── Total Transactions Card (Card)
│   │   ├── Header (flex flex-row items-center justify-between space-y-0 pb-2)
│   │   │   ├── Title: "Total Transactions" (text-sm font-medium)
│   │   │   └── Banknote Icon (h-4 w-4 text-muted-foreground)
│   │   └── Content (text-2xl font-bold)
│   │       └── Dynamic Count (summary.totalTransactions)
│   ├── Matched Card (Card)
│   │   ├── Header with CheckCircle Icon (text-green-600)
│   │   ├── Content (text-2xl font-bold text-green-600)
│   │   │   └── Matched Count + Percentage
│   │   └── Footer (text-xs text-muted-foreground)
│   ├── Unreconciled Card (Card)
│   │   ├── Header with AlertCircle Icon (text-yellow-600)
│   │   └── Content (text-2xl font-bold text-yellow-600)
│   └── Last Sync Card (Card)
│       ├── Header with RefreshCw Icon
│       └── Content (text-sm formatted date or "Never")
├── Main Content Area (Tabs className="space-y-6")
│   ├── Tab Navigation (TabsList)
│   │   ├── Accounts Tab ("Bank Accounts")
│   │   ├── Transactions Tab ("Transactions")
│   │   └── Reconciliation Tab ("Reconciliation")
│   ├── Accounts Tab Content (TabsContent value="accounts")
│   │   ├── Conditional Rendering
│   │   │   ├── Empty State (accounts.length === 0)
│   │   │   │   ├── Centered Content (flex flex-col items-center justify-center py-12)
│   │   │   │   ├── Building Icon (h-12 w-12 text-gray-400 mb-4)
│   │   │   │   ├── Title: "No Bank Accounts Connected"
│   │   │   │   ├── Description text
│   │   │   │   └── Call-to-Action Button
│   │   │   └── Accounts Grid (grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6)
│   │   │       └── Account Cards (Card components)
│   │   │           ├── Header (CardHeader)
│   │   │           │   ├── Title + Badge (account type)
│   │   │           │   └── Institution Name
│   │   │           └── Content (CardContent)
│   │   │               ├── Transaction Count
│   │   │               ├── Balance (conditional)
│   │   │               └── Last Sync Date
│   ├── Transactions Tab Content (TabsContent value="transactions")
│   │   ├── Action Bar (flex items-center justify-between)
│   │   │   └── Auto-Match Controls (flex gap-3)
│   │   │       ├── Preview Button (TrendingUp icon)
│   │   │       └── Run Button (CheckCircle icon)
│   │   └── Transactions Table (Card > CardContent p-0 > Table)
│   │       ├── Header (TableHeader > TableRow)
│   │       │   ├── Date Column
│   │       │   ├── Description Column
│   │       │   ├── Amount Column
│   │       │   ├── Status Column
│   │       │   ├── Account Column
│   │       │   └── Actions Column
│   │       └── Body (TableBody)
│   │           └── Transaction Rows (TableRow mapped from transactions)
│   │               ├── Date Cell (formatted)
│   │               ├── Description Cell (title + merchant)
│   │               ├── Amount Cell (color-coded)
│   │               ├── Status Cell (Badge)
│   │               ├── Account Cell
│   │               └── Actions Cell (conditional button)
│   └── Reconciliation Tab Content (TabsContent value="reconciliation")
│       └── Tools Card (Card)
│           ├── Header (CardHeader > CardTitle)
│           └── Content (CardContent space-y-4)
│               └── Feature Grid (grid grid-cols-1 md:grid-cols-2 gap-6)
│                   ├── Auto-Matching Section
│                   │   ├── Title (h4 font-medium)
│                   │   ├── Description (text-sm)
│                   │   └── Buttons (flex gap-3)
│                   └── Bulk Import Section
│                       ├── Title (h4 font-medium)
│                       ├── Description (text-sm)
│                       └── Import Button
├── Connect Account Modal (Modal)
│   ├── Title: "Connect Bank Account"
│   └── Content (space-y-4)
│       ├── Account Name Input
│       ├── Account Type Select
│       ├── Institution Name Input
│       ├── Account Number Input (optional)
│       └── Actions (flex gap-3)
├── Import Modal (Modal)
│   ├── Title: "Import Bank Transactions"
│   └── Content (space-y-4)
│       ├── File Input Section
│       │   ├── File Input (styled)
│       │   └── Format Help Text
│       ├── Account Select (optional)
│       └── Actions (flex gap-3)
└── Loading Overlay (conditional)
    └── Loading Message
```

## UI Elements Inventory

### 1. Header Section Elements

#### Page Title (H1)
- **Element**: `<h1 className="text-3xl font-bold text-gray-900 dark:text-white">`
- **Content**: "Bank Integration"
- **Purpose**: Main page heading

#### Page Description (P)
- **Element**: `<p className="text-gray-600 dark:text-gray-400 mt-2">`
- **Content**: "Connect your bank accounts and reconcile transactions automatically"
- **Purpose**: Page subtitle and value proposition

#### Import CSV Button
- **Element**: `<Button variant="secondary" onClick={...} className="flex items-center gap-2">`
- **Content**: `<Upload className="h-4 w-4" /> Import CSV`
- **Interaction**: Opens import modal
- **Purpose**: Bulk transaction import

#### Connect Account Button
- **Element**: `<Button onClick={...} className="flex items-center gap-2">`
- **Content**: `<Plus className="h-4 w-4" /> Connect Account`
- **Interaction**: Opens connect account modal
- **Purpose**: Add new bank account

### 2. Dashboard Cards

#### Summary Cards Container
- **Element**: `<div className="grid grid-cols-1 md:grid-cols-4 gap-6">`
- **Purpose**: Responsive statistics display

#### Total Transactions Card
- **Icon**: `<Banknote className="h-4 w-4 text-muted-foreground" />`
- **Title**: "Total Transactions"
- **Value**: `summary.totalTransactions` (large number)
- **Purpose**: Overall transaction volume

#### Matched Transactions Card
- **Icon**: `<CheckCircle className="h-4 w-4 text-green-600" />`
- **Title**: "Matched"
- **Value**: `summary.matchedTransactions` (green, large)
- **Additional**: Percentage of total value matched
- **Purpose**: Reconciliation progress indicator

#### Unreconciled Transactions Card
- **Icon**: `<AlertCircle className="h-4 w-4 text-yellow-600" />`
- **Title**: "Unreconciled"
- **Value**: `summary.unmatchedTransactions` (yellow, large)
- **Purpose**: Work remaining indicator

#### Last Sync Card
- **Icon**: `<RefreshCw className="h-4 w-4 text-muted-foreground" />`
- **Title**: "Last Sync"
- **Value**: Formatted date or "Never"
- **Purpose**: Data freshness indicator

### 3. Tab Navigation

#### Tabs Container
- **Element**: `<Tabs value="accounts" onValueChange={...}>`
- **Purpose**: Content organization

#### Tab List
- **Element**: `<TabsList>` with three triggers
- **Tabs**: "Bank Accounts", "Transactions", "Reconciliation"
- **Default**: "accounts" tab active

### 4. Accounts Tab Content

#### Empty State Card
- **Condition**: `accounts.length === 0`
- **Layout**: Centered content with icon and text
- **CTA Button**: Links to connect account modal

#### Accounts Grid
- **Layout**: Responsive grid (1/2/3 columns)
- **Cards**: One per account in `accounts` array

#### Account Card Structure
- **Header**: Account name + type badge + institution
- **Content**: Transaction count, balance (if available), last sync

### 5. Transactions Tab Content

#### Auto-Match Controls
- **Preview Button**: `<TrendingUp /> Preview Auto-Match`
- **Run Button**: `<CheckCircle /> Run Auto-Match`
- **Purpose**: Automated reconciliation controls

#### Transactions Table
- **Structure**: Full-width table with 6 columns
- **Headers**: Date, Description, Amount, Status, Account, Actions
- **Rows**: One per transaction with conditional actions

#### Transaction Row Details
- **Date**: Formatted locale date
- **Description**: Primary text + merchant subtext
- **Amount**: Color-coded (green positive, red negative)
- **Status**: Badge with status-specific styling
- **Account**: Bank account name or "N/A"
- **Actions**: "Find Match" button for unreconciled transactions

### 6. Reconciliation Tab Content

#### Tools Card
- **Sections**: Auto-Matching and Bulk Import
- **Layout**: 2-column responsive grid

#### Auto-Matching Section
- **Title**: "Auto-Matching"
- **Description**: Explains automatic matching process
- **Buttons**: Preview Matches, Apply Matches

#### Bulk Import Section
- **Title**: "Bulk Import"
- **Description**: CSV import explanation
- **Button**: Import CSV (links to modal)

### 7. Modal Components

#### Connect Account Modal
- **Fields**:
  - Account Name (required Input)
  - Account Type (required Select)
  - Institution Name (required Input)
  - Account Number (optional Input)
- **Actions**: Cancel, Connect Account (validation-dependent)

#### Import Transactions Modal
- **Fields**:
  - CSV File (styled file input)
  - Link to Account (optional Select)
- **Actions**: Cancel, Import Transactions (file-dependent)

## User Interactions

### Primary Interactions

#### 1. Account Connection
- **Trigger**: Click "Connect Account" button
- **Process**:
  1. Open connect modal
  2. Fill required fields (name, type, institution)
  3. Optional: account number
  4. Click "Connect Account"
  5. API call to `/bank/accounts`
  6. Success: Toast + modal close + data refresh
  7. Error: Toast with error message

#### 2. CSV Import
- **Trigger**: Click "Import CSV" button
- **Process**:
  1. Open import modal
  2. Select CSV file
  3. Optional: link to specific account
  4. Click "Import Transactions"
  5. API call to `/bank/import-enhanced`
  6. Success: Toast with count + modal close + data refresh
  7. Error: Toast with error message

#### 3. Auto-Match Operations
- **Trigger**: Click "Preview Auto-Match" or "Run Auto-Match"
- **Process**:
  1. API call to `/bank/auto-match` (dryRun parameter)
  2. Success: Toast with result message
  3. If not dryRun: data refresh

#### 4. Tab Navigation
- **Trigger**: Click tab headers
- **Process**: Update `activeTab` state, show corresponding content

#### 5. Transaction Matching (Future)
- **Trigger**: Click "Find Match" button on unreconciled transaction
- **Process**: Currently shows "Manual matching UI coming soon" toast

### Secondary Interactions

#### Data Refresh
- **Trigger**: Successful mutations (connect, import, auto-match)
- **Process**: Call `loadData()` to refresh all data

#### Form Validation
- **Connect Modal**: Button disabled until required fields filled
- **Import Modal**: Button disabled until file selected

#### Loading States
- **Initial Load**: Loading overlay during `loadData()`
- **Button States**: No disabled states during operations

#### Error Handling
- **API Errors**: Toast notifications with error messages
- **Validation Errors**: Form-level validation feedback

## Responsive Design

### Breakpoint Behavior

#### Mobile (default)
- **Header**: Stacked title, side-by-side buttons
- **Dashboard**: Single column card stack
- **Tabs**: Full-width tab navigation
- **Accounts Grid**: Single column
- **Tools Grid**: Single column
- **Table**: Horizontal scroll required

#### Medium (md:)
- **Dashboard**: 4-column layout
- **Accounts Grid**: 2-column layout
- **Tools Grid**: 2-column layout

#### Large (lg:)
- **Accounts Grid**: 3-column layout

### Mobile Optimizations
- **Touch Targets**: Adequate button sizes
- **Text Scaling**: Readable font sizes
- **Spacing**: Touch-friendly spacing

## Accessibility Considerations

### Keyboard Navigation
- **Tab Order**: Logical flow through page elements
- **Modal Focus**: Focus trapped in modals
- **Button Activation**: Enter/Space key support
- **Form Navigation**: Proper form field ordering

### Screen Reader Support
- **Table Structure**: Proper table semantics
- **Icon Labels**: Screen reader accessible icons
- **Status Messages**: Announced status changes
- **Form Labels**: All inputs properly labeled

### Visual Accessibility
- **Color Contrast**: High contrast ratios
- **Focus Indicators**: Visible focus outlines
- **Color Coding**: Not sole method of conveying information
- **Text Alternatives**: Icon alternatives provided

## Theme Support

### Light Theme
- **Cards**: `bg-white` backgrounds
- **Text**: `text-gray-900`, `text-gray-600`
- **Borders**: `border-gray-200`
- **Icons**: Theme-aware colors

### Dark Theme
- **Cards**: `dark:bg-slate-900`, `dark:bg-slate-800`
- **Text**: `dark:text-white`, `dark:text-gray-400`
- **Borders**: `dark:border-slate-700`
- **File Input**: Custom dark theme styling

### Theme Transitions
- **Smooth Transitions**: Color changes on theme switch
- **Consistent Styling**: Theme-aware component variants
- **Icon Adaptation**: Icon colors adapt to theme

## Loading & Error States

### Loading States
- **Full Page**: Loading overlay during initial data load
- **Granular**: No per-action loading states
- **Duration**: Variable based on API response times

### Error States
- **API Failures**: Toast error messages
- **Form Errors**: Inline validation messages
- **Network Issues**: Retry capabilities not implemented
- **Recovery**: Manual page refresh for recovery

## Performance Considerations

### Rendering Performance
- **Large Lists**: No virtualization for accounts/transactions
- **Efficient Updates**: State updates trigger minimal re-renders
- **Conditional Rendering**: Empty states and optional content

### Data Loading
- **Parallel Requests**: Accounts, transactions, summary loaded together
- **Caching**: No client-side caching implemented
- **Incremental Loading**: All data loaded at once

### Memory Usage
- **State Size**: Arrays of accounts and transactions
- **File Handling**: Temporary file references in import state
- **Cleanup**: Automatic cleanup on component unmount

## Animation & Transitions

### Hover Effects
- **Buttons**: Background color changes
- **Cards**: Subtle shadow effects
- **Table Rows**: Background color changes

### Loading Transitions
- **Overlay**: Fade in/out transitions
- **Content**: Smooth state transitions

### Modal Transitions
- **Entry/Exit**: Smooth modal animations
- **Focus**: Focus transitions within modals

## Future UI Enhancements

### Planned Features
- **Manual Matching UI**: Transaction-to-expense matching interface
- **Bulk Actions**: Multi-select operations
- **Advanced Filtering**: Date ranges, amount filters
- **Real-time Updates**: WebSocket-based live updates
- **Export Functionality**: Data export capabilities
- **Audit Trail**: Match history and changes log

### UI Improvements
- **Skeleton Loading**: Better loading state UX
- **Progress Indicators**: Long-running operation feedback
- **Confirmation Dialogs**: Destructive action confirmations
- **Toast Enhancements**: Rich notification system
- **Advanced Search**: Transaction search capabilities
