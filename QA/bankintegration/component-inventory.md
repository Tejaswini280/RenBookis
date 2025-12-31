# Bank Integration - Component Inventory

## Overview
The Bank Integration page provides comprehensive bank account management, transaction import, and automated reconciliation capabilities. It features a multi-tab interface with sophisticated data management and real-time synchronization features.

## Component Hierarchy

```
BankIntegration (Main Component)
├── Header Section (flex items-center justify-between)
│   ├── Title Section (div)
│   │   ├── H1: "Bank Integration" (text-3xl font-bold)
│   │   └── Description (text-gray-600 dark:text-gray-400 mt-2)
│   └── Action Buttons (flex gap-3)
│       ├── Import CSV Button (Button variant="secondary")
│       └── Connect Account Button (Button primary)
├── Reconciliation Summary Cards (grid grid-cols-1 md:grid-cols-4 gap-6)
│   ├── Total Transactions Card (Card)
│   │   ├── CardHeader (flex flex-row items-center justify-between)
│   │   │   ├── CardTitle: "Total Transactions"
│   │   │   └── Banknote Icon (h-4 w-4 text-muted-foreground)
│   │   └── CardContent (text-2xl font-bold)
│   ├── Matched Transactions Card (Card)
│   │   ├── CardHeader with CheckCircle Icon (text-green-600)
│   │   ├── CardContent with matched count (text-green-600)
│   │   └── Percentage Display (text-xs text-muted-foreground)
│   ├── Unreconciled Transactions Card (Card)
│   │   ├── CardHeader with AlertCircle Icon (text-yellow-600)
│   │   └── CardContent with unreconciled count (text-yellow-600)
│   └── Last Sync Card (Card)
│       ├── CardHeader with RefreshCw Icon
│       └── CardContent with formatted date or "Never"
├── Main Content Tabs (Tabs)
│   ├── TabsList
│   │   ├── Accounts Tab Trigger
│   │   ├── Transactions Tab Trigger
│   │   └── Reconciliation Tab Trigger
│   ├── Accounts Tab Content (TabsContent value="accounts")
│   │   ├── Empty State Card (when accounts.length === 0)
│   │   │   ├── Building Icon (h-12 w-12 text-gray-400)
│   │   │   ├── Title: "No Bank Accounts Connected"
│   │   │   ├── Description text
│   │   │   └── Connect First Account Button
│   │   └── Accounts Grid (grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6)
│   │       └── Account Cards (mapped from accounts array)
│   │           ├── CardHeader
│   │           │   ├── CardTitle (account.name)
│   │           │   ├── Badge (account.accountType)
│   │           │   └── Institution Name (text-sm text-gray-600)
│   │           └── CardContent
│   │               ├── Transactions Count Row
│   │               ├── Balance Row (conditional)
│   │               └── Last Sync Row
│   ├── Transactions Tab Content (TabsContent value="transactions")
│   │   ├── Action Buttons Row (flex items-center justify-between)
│   │   │   ├── Auto-Match Buttons (flex gap-3)
│   │   │   │   ├── Preview Auto-Match Button (variant="secondary")
│   │   │   │   └── Run Auto-Match Button (primary)
│   │   └── Transactions Table Card (Card)
│   │       └── Table Component (Table)
│   │           ├── TableHeader
│   │           │   └── TableRow with columns: Date, Description, Amount, Status, Account, Actions
│   │           └── TableBody
│   │               └── Transaction Rows (mapped from transactions array)
│   │                   ├── Date Cell (formatted locale date)
│   │                   ├── Description Cell (with merchant subtext)
│   │                   ├── Amount Cell (color-coded positive/negative)
│   │                   ├── Status Cell (Badge component)
│   │                   ├── Account Cell (bankAccount?.name || 'N/A')
│   │                   └── Actions Cell (Find Match Button for Unreconciled)
│   └── Reconciliation Tab Content (TabsContent value="reconciliation")
│       └── Reconciliation Tools Card (Card)
│           ├── CardHeader with CardTitle
│           └── CardContent (space-y-4)
│               └── Tools Grid (grid grid-cols-1 md:grid-cols-2 gap-6)
│                   ├── Auto-Matching Section
│                   │   ├── Section Title
│                   │   ├── Description text
│                   │   └── Action Buttons (Preview Matches, Apply Matches)
│                   └── Bulk Import Section
│                       ├── Section Title
│                       ├── Description text
│                       └── Import CSV Button
├── Connect Account Modal (Modal)
│   ├── Modal Title: "Connect Bank Account"
│   └── Form Content (space-y-4)
│       ├── Account Name Input (Input)
│       ├── Account Type Select (Select)
│       ├── Institution Name Input (Input)
│       ├── Account Number Input (Input, optional)
│       └── Action Buttons (flex gap-3)
│           ├── Cancel Button (variant="secondary")
│           └── Connect Account Button (disabled validation)
├── Import Transactions Modal (Modal)
│   ├── Modal Title: "Import Bank Transactions"
│   └── Form Content (space-y-4)
│       ├── File Input Section
│       │   ├── File Input (input[type="file"])
│       │   └── Helper Text (CSV format requirements)
│       ├── Account Link Select (Select, optional)
│       └── Action Buttons (flex gap-3)
│           ├── Cancel Button (variant="secondary")
│           └── Import Transactions Button (disabled when no file)
└── Loading Overlay (LoadingOverlay, conditional)
    └── Loading Content (div)
```

## UI Component Usage

### Core UI Components
1. **Card** (from `../components/ui/Card`)
   - Summary statistic cards (4 total)
   - Empty state container
   - Account detail cards
   - Transactions table container
   - Reconciliation tools container

2. **Button** (from `../components/ui/Button`)
   - Import CSV button (secondary variant)
   - Connect Account button (primary)
   - Preview Auto-Match button (secondary)
   - Run Auto-Match button (primary)
   - Find Match button (small, secondary)
   - Modal action buttons (Cancel/primary actions)
   - Connect First Account button (empty state)

3. **Input** (from `../components/ui/Input`)
   - Account Name field (connect modal)
   - Institution Name field (connect modal)
   - Account Number field (connect modal, optional)

4. **Select** (from `../components/ui/Select`)
   - Account Type dropdown (connect modal)
   - Link to Account dropdown (import modal)

5. **Modal** (from `../components/ui/Modal`)
   - Connect Bank Account modal
   - Import Bank Transactions modal

6. **Tabs** (from `../components/ui/Tabs`)
   - Main navigation tabs (Accounts, Transactions, Reconciliation)
   - Tab content management

7. **Table** (from `../components/ui/Table`)
   - Transactions display table
   - Structured data presentation

8. **Badge** (from `../components/ui/Badge`)
   - Account type display
   - Transaction status indicators

9. **LoadingOverlay** (from `../components/ui/LoadingStates`)
   - Full-page loading state during data operations

### Lucide React Icons
- **Banknote**: Total transactions indicator
- **CheckCircle**: Matched transactions, success states
- **AlertCircle**: Unreconciled transactions warning
- **RefreshCw**: Last sync indicator
- **Plus**: Connect account action
- **Upload**: Import CSV action
- **TrendingUp**: Preview auto-match action
- **Building**: Empty state illustration

## Component Props & Configuration

### BankIntegration Component
- **No external props** (self-contained component)
- **State Management**:
  - `accounts`: Array of `BankAccount` objects
  - `transactions`: Array of `BankTransaction` objects
  - `summary`: `ReconciliationSummary` object or null
  - `loading`: Boolean loading state
  - `showConnectModal`: Boolean modal visibility
  - `showImportModal`: Boolean modal visibility
  - `selectedAccount`: String for account selection
  - `activeTab`: String tab navigation state
  - `newAccount`: Object for account creation form
  - `importFile`: File object for CSV upload
  - `importAccountId`: String for account linking

### Modal Configurations
- **Connect Account Modal**: Form-based modal with validation
- **Import Modal**: File upload modal with account linking

### Table Configuration
- **Fixed Headers**: Date, Description, Amount, Status, Account, Actions
- **Responsive Design**: Horizontal scroll on mobile
- **Row Hover Effects**: Visual feedback on interaction

### Tab Configuration
- **Default Tab**: "accounts"
- **Tab Values**: "accounts", "transactions", "reconciliation"
- **Content Mapping**: Direct value-to-content mapping

## Component Dependencies

### External Libraries
- **React**: Core framework (`useState`, `useEffect`)
- **Lucide React**: Icon library (13+ icons used)
- **Date**: Native date formatting and manipulation

### Internal Components
- **Card**: Layout and content containers
- **Button**: All interactive buttons
- **Input**: Text input fields
- **Select**: Dropdown selections
- **Modal**: Dialog containers
- **Tabs**: Tab navigation system
- **Table**: Data display tables
- **Badge**: Status and type indicators
- **LoadingOverlay**: Loading state management

### Utility Functions
- **useToast**: Notification system integration
- **api**: HTTP client for backend communication

## Data Flow & State Management

### State Variables
1. **accounts** (`BankAccount[]`)
   - Fetched from `/bank/accounts` API
   - Used for account display and selection
   - Includes transaction counts and sync status

2. **transactions** (`BankTransaction[]`)
   - Fetched from `/bank/transactions` API
   - Displayed in transactions table
   - Includes reconciliation status and account links

3. **summary** (`ReconciliationSummary | null`)
   - Fetched from `/bank/reconciliation-summary` API
   - Powers dashboard statistics cards
   - Shows reconciliation progress metrics

4. **Modal States** (`boolean`)
   - Control visibility of connect/import modals
   - Reset on successful operations

5. **Form States** (`object`)
   - `newAccount`: Account creation form data
   - `importFile` & `importAccountId`: Import form data

6. **UI States** (`string`)
   - `selectedAccount`: Currently selected account
   - `activeTab`: Active tab navigation

### Event Handlers
1. **handleConnectAccount**: Account creation workflow
2. **handleImportTransactions**: CSV import with enhanced API
3. **handleMatchTransaction**: Manual transaction matching
4. **handleAutoMatch**: Automated reconciliation (preview/apply)
5. **loadData**: Data refresh function (called after mutations)

## Component Interactions

### User Actions to State Changes
- **Connect Account**: Form submission → API call → State update → Modal close
- **Import CSV**: File selection → Form submission → API call → State update → Modal close
- **Auto-Match**: Button click → API call → Toast notification → Conditional data refresh
- **Tab Navigation**: Tab click → State update → Content display change

### State to UI Updates
- **Accounts Array**: Length check → Show/hide empty state
- **Transactions Array**: Mapping → Table rows generation
- **Summary Object**: Null check → Show/hide dashboard cards
- **Loading State**: Boolean → Show/hide loading overlay

## Performance Considerations

### Rendering Optimizations
- **Conditional Rendering**: Empty states, loading states, conditional buttons
- **Efficient Mapping**: Direct array mapping without intermediate transformations
- **Lazy Loading**: No lazy loading (all data loaded on mount)

### Data Management
- **Batch API Calls**: Parallel loading of accounts, transactions, and summary
- **State Consistency**: Single `loadData` function for all data refresh
- **Form Reset**: Modal state cleanup on successful operations

### Memory Management
- **State Cleanup**: Automatic cleanup on component unmount
- **File Handling**: Temporary file references in import state
- **Large Datasets**: No virtualization (assumes reasonable data sizes)

## Accessibility Features

### Keyboard Navigation
- **Tab Order**: Logical flow through interactive elements
- **Modal Focus**: Focus management in modal dialogs
- **Button Activation**: Enter/Space key support
- **Table Navigation**: Arrow key navigation support

### Screen Reader Support
- **Semantic Markup**: Proper heading hierarchy, table structure
- **ARIA Labels**: Icon buttons with descriptive labels
- **Status Announcements**: Dynamic content announcements
- **Form Labels**: All form inputs properly labeled

### Visual Indicators
- **Focus States**: Visible focus rings on interactive elements
- **Color Coding**: Status-based color schemes (green/yellow/red)
- **Loading States**: Clear loading indicators
- **Error States**: Visual error feedback

## Error Handling

### API Error Scenarios
- **Network Failures**: Toast error messages with retry options
- **Validation Errors**: Form-level validation feedback
- **Permission Errors**: Access denied messaging
- **Data Errors**: Malformed response handling

### User Input Validation
- **File Upload**: CSV format validation, file size limits
- **Form Validation**: Required field validation, data type checking
- **Account Linking**: Valid account ID verification

### Graceful Degradation
- **API Unavailable**: Cached data display with offline indicators
- **Partial Failures**: Continue operation with error logging
- **Invalid Data**: Skip invalid records, continue processing

## Theme Support

### Light Theme Classes
- **Backgrounds**: `bg-white`, `bg-gray-50`
- **Text Colors**: `text-gray-900`, `text-gray-600`, `text-gray-500`
- **Borders**: `border-gray-200`, `divide-gray-200`

### Dark Theme Classes
- **Backgrounds**: `dark:bg-slate-900`, `dark:bg-slate-800`
- **Text Colors**: `dark:text-white`, `dark:text-gray-400`, `dark:text-gray-300`
- **Borders**: `dark:border-slate-700`, `dark:divide-slate-700`

### Theme-Specific Elements
- **File Input Styling**: Custom styling with theme-aware colors
- **Icon Colors**: Theme-adaptive icon coloring
- **Badge Variants**: Theme-consistent status indicators

## Testing Integration Points

### Unit Testing
- **Component Logic**: State management, event handlers
- **Form Validation**: Input validation, submission logic
- **API Integration**: Mock testing of API calls
- **Error Handling**: Error state management

### Integration Testing
- **Modal Interactions**: Modal open/close, form submissions
- **Tab Navigation**: Content switching, state persistence
- **Data Flow**: API responses to UI updates
- **File Upload**: File handling and validation

### E2E Testing
- **Complete Workflows**: Account connection, transaction import, reconciliation
- **Cross-Tab Navigation**: Data consistency across tabs
- **Error Recovery**: Failed operations and recovery paths
- **Performance**: Large dataset handling under test conditions
