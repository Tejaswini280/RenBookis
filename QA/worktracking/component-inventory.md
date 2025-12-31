# Work Tracking - Component Inventory

## Overview
The Work Tracking page provides comprehensive session monitoring, time tracking, and compliance features for HR management. It includes session history, active session monitoring, geolocation tracking, device information, and administrative controls for session corrections.

## Component Hierarchy

```
WorkTracking (Main Component)
├── Header Section (flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4)
│   ├── Title Section (div)
│   │   ├── H1: "Work Tracking" (text-2xl sm:text-3xl font-bold)
│   │   └── Description (text-sm sm:text-base text-gray-600 dark:text-gray-300)
│   └── Admin Controls (flex flex-wrap gap-2, conditional: isAdmin)
│       └── User Select Dropdown (Select component)
├── Main Content Tabs (Tabs)
│   ├── TabsList (grid w-full grid-cols-2)
│   │   ├── Session History Tab ("history")
│   │   │   └── Clock Icon + "Session History" text
│   │   └── Active Sessions Tab ("active", conditional: isAdmin)
│   │       └── Activity Icon + "Active Sessions ({count})" text
│   ├── History Tab Content (TabsContent value="history")
│   │   ├── Summary Cards (grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4)
│   │   │   ├── Total Sessions Card (Card)
│   │   │   │   ├── CardHeader (pb-2)
│   │   │   │   │   └── CardTitle: "Total Sessions"
│   │   │   │   └── CardContent (text-2xl font-bold)
│   │   │   ├── Total Time Card (Card)
│   │   │   │   ├── CardHeader with CardTitle: "Total Time"
│   │   │   │   └── CardContent with formatted duration
│   │   │   └── Average Session Card (Card)
│   │   │       ├── CardHeader with CardTitle: "Average Session"
│   │   │       └── CardContent with formatted duration
│   │   ├── Date Range Filter Card (Card)
│   │   │   ├── CardHeader
│   │   │   │   └── CardTitle: "Date Range Filter" + Calendar Icon
│   │   │   └── CardContent
│   │   │       └── Filter Controls (flex flex-wrap gap-4)
│   │   │           ├── Start Date Input (div flex-1 min-w-32)
│   │   │           │   ├── Label: "Start Date"
│   │   │           │   └── Input type="date"
│   │   │           ├── End Date Input (div flex-1 min-w-32)
│   │   │           │   ├── Label: "End Date"
│   │   │           │   └── Input type="date"
│   │   │           └── Clear Button (div flex items-end)
│   │   └── Session History Card (Card)
│   │       ├── CardHeader
│   │       │   └── CardTitle: "Session History" + Clock Icon
│   │       └── CardContent
│   │           ├── Loading State (conditional: isLoading)
│   │           │   └── Spinner (animate-spin rounded-full)
│   │           ├── Empty State (conditional: sessions.length === 0)
│   │           │   ├── Clock Icon (h-12 w-12 text-gray-300)
│   │           │   └── "No sessions found" text
│   │           └── Sessions List (space-y-4)
│   │               └── Session Cards (mapped from sessions array)
│   │                   ├── Session Container (border rounded-lg p-4)
│   │                   │   ├── Header Row (flex items-start justify-between)
│   │                   │   │   ├── Status Badges (flex items-center gap-4 mb-2)
│   │                   │   │   │   ├── Active/Completed Badge (Badge)
│   │                   │   │   │   └── Corrected Badge (conditional, Badge variant="warning")
│   │                   │   │   └── Edit Button (conditional: isAdmin && !session.isActive)
│   │                   │   │       └── Edit Icon (Edit className="h-4 w-4")
│   │                   │   └── Session Details Grid (grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 text-sm)
│   │                   │       ├── Login Time Section
│   │                   │       │   ├── Label: "Login Time"
│   │                   │       │   └── Formatted Date/Time
│   │                   │       ├── Logout Time Section
│   │                   │       │   ├── Label: "Logout Time"
│   │                   │       │   └── Formatted Date/Time or "Still active"
│   │                   │       ├── Total Duration Section
│   │                   │       │   ├── Label: "Total Duration"
│   │                   │       │   └── Formatted Duration
│   │                   │       ├── Active Time Section
│   │                   │       │   ├── Label: "Active Time"
│   │                   │       │   └── Formatted Duration
│   │                   │       └── Location Section
│   │                   │           ├── Label: "Location"
│   │                   │           └── Location Info (MapPin icon + formatted location + distance)
│   │                   ├── Device Info Section (grid grid-cols-1 md:grid-cols-2 gap-4 text-sm)
│   │                   │   ├── Device Section
│   │                   │   │   ├── Label: "Device"
│   │                   │   │   └── Device Info (device icon + formatted device info)
│   │                   │   └── IP Address Section
│   │                   │       ├── Label: "IP Address"
│   │                   │       └── IP Address (font-mono text-xs)
│   │                   └── Correction Reason (conditional: session.correctionReason)
│   │                       └── Correction Notice (p-2 bg-yellow-50 dark:bg-yellow-900/20 border)
│   │                           ├── Label: "Correction Reason"
│   │                           └── Reason Text
│   │           └── Pagination Controls (conditional: totalPages > 1)
│   │               └── Pagination Container (flex items-center justify-between pt-4)
│   │                   ├── Previous Button (Button variant="ghost")
│   │                   ├── Page Info ("Page {page} of {totalPages}")
│   │                   └── Next Button (Button variant="ghost")
│   └── Active Tab Content (TabsContent value="active", conditional: isAdmin)
│       ├── Active Sessions Summary Cards (grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4)
│       │   ├── Active Users Card (Card)
│       │   │   ├── CardHeader with Users Icon
│       │   │   │   └── CardTitle: "Active Users"
│       │   │   └── CardContent (text-2xl font-bold text-green-600)
│       │   ├── Remote Workers Card (Card)
│       │   │   ├── CardHeader with UserCheck Icon
│       │   │   │   └── CardTitle: "Remote Workers"
│       │   │   └── CardContent (text-2xl font-bold theme-aware color)
│       │   └── Locations Card (Card)
│       │       ├── CardHeader with MapPin Icon
│       │       │   └── CardTitle: "Locations"
│       │       │   └── CardContent (text-2xl font-bold theme-aware color)
│       └── Active Sessions Card (Card)
│           ├── CardHeader
│           │   └── CardTitle: "Currently Active Sessions" + Activity Icon
│           └── CardContent
│               ├── Loading State (conditional: isLoadingActive)
│               │   └── Spinner
│               ├── Empty State (conditional: activeSessions.length === 0)
│               │   ├── Users Icon (h-12 w-12 text-gray-300)
│               │   └── "No active sessions at the moment"
│               └── Active Sessions List (space-y-4)
│                   └── Active Session Cards (mapped from activeSessions array)
│                       └── Session Container (border rounded-lg p-4 bg-green-50 dark:bg-green-900/10)
│                           └── Session Content (flex items-start justify-between)
│                               ├── User Info Section (flex items-center space-x-3 flex-1)
│                               │   ├── User Avatar (img h-10 w-10 rounded-full)
│                               │   └── User Details (flex-1)
│                               │       ├── Header Row (flex items-center gap-2 mb-1)
│                               │       │   ├── User Name (h3 font-medium)
│                               │       │   └── Active Badge (Badge variant="success")
│                               │       ├── User Email (p text-sm text-gray-600)
│                               │       └── Session Info Grid (grid grid-cols-1 md:grid-cols-3 gap-4 text-sm)
│                               │           ├── Login Time (flex items-center gap-1)
│                               │           │   └── Clock Icon + "Started {time}"
│                               │           ├── Location (flex items-center gap-1)
│                               │           │   └── MapPin Icon + formatted location
│                               │           └── Device (flex items-center gap-1)
│                               │               └── Device Icon + formatted device info
│                               └── Company Info (text-right text-sm text-gray-500)
│                                   └── Company Name
└── Edit Session Modal (Modal, conditional: !!editingSession)
    ├── Modal Title: "Edit Session"
    └── Modal Content (space-y-4)
        ├── Logout Time Input (div)
        │   ├── Label: "Logout Time"
        │   └── Input type="datetime-local"
        ├── Duration Input (div)
        │   ├── Label: "Duration (minutes)"
        │   └── Input type="number" with placeholder
        ├── Correction Reason Input (div)
        │   ├── Label: "Correction Reason *"
        │   └── Input with placeholder and required
        └── Action Buttons (flex justify-end space-x-3)
            ├── Cancel Button (Button variant="secondary")
            └── Save Changes Button (Button, disabled validation)
```

## UI Component Usage

### Core UI Components
1. **Tabs** (from `../components/ui/Tabs`)
   - Main navigation between History and Active sessions
   - Conditional rendering based on admin permissions

2. **Card** (from `../components/ui/Card`)
   - Summary statistics cards (6 total)
   - Date filter card
   - Session history container
   - Active sessions container

3. **Button** (from `../components/ui/Button`)
   - Edit session buttons (ghost variant)
   - Pagination controls (ghost variant)
   - Modal action buttons (secondary/primary)
   - Clear filter button (ghost variant)

4. **Badge** (from `../components/ui/Badge`)
   - Session status indicators (Active/Completed)
   - Correction status (warning variant)
   - Active session status (success variant)

5. **Input** (from `../components/ui/Input`)
   - Date range filters (type="date")
   - Modal form inputs (datetime-local, number, text)

6. **Select** (from `../components/ui/Select`)
   - User selection dropdown for admins

7. **Label** (from `../components/ui/Label`)
   - Form field labels in date filters and modal

8. **Modal** (from `../components/ui/Modal`)
   - Session editing modal

### Lucide React Icons
- **Clock**: Session history, login time indicators
- **Calendar**: Date range filtering
- **MapPin**: Location information display
- **Monitor**: Desktop device indicator
- **Smartphone**: Mobile device indicator
- **Edit**: Session editing action
- **AlertTriangle**: Correction status indicator
- **Users**: User count, empty state
- **Activity**: Active sessions tab and card
- **UserCheck**: Remote workers indicator

## Component Props & Configuration

### WorkTracking Component
- **No external props** (self-contained component)
- **State Management**:
  - `sessions`: Array of `UserSession` objects
  - `summary`: `SessionSummary` object or null
  - `activeSessions`: Array of `ActiveSession` objects
  - `editingSession`: Current session being edited or null
  - `editForm`: Form state for session editing
  - `users`: Array of user objects for admin selection
  - `page`, `limit`, `totalPages`: Pagination state
  - `startDate`, `endDate`: Date filter state
  - `selectedUserId`: Admin user filtering
  - `activeTab`: Current tab selection
  - `isLoading`, `isLoadingActive`: Loading states

### Tabs Configuration
- **Default Tab**: "history"
- **Dynamic Tab Count**: 1 or 2 based on admin permissions
- **Tab Labels**: Include dynamic counts for active sessions

### Card Configurations
- **Summary Cards**: Consistent styling with icons and metrics
- **List Cards**: Flexible content with loading/empty states
- **Modal Cards**: Form-based with validation

### Modal Configuration
- **Edit Session Modal**: Form validation with required fields
- **Conditional Rendering**: Only shown when editingSession exists

## Component Dependencies

### External Libraries
- **React**: Core framework with hooks
- **date-fns**: Date parsing and formatting (`format`, `parseISO`)
- **Lucide React**: Icon library (10+ icons)

### Internal Components
- **Card**: Layout and content containers
- **Button**: Interactive elements
- **Badge**: Status indicators
- **Input**: Form inputs
- **Select**: Dropdown selections
- **Label**: Form labels
- **Modal**: Dialog containers
- **Tabs**: Navigation system

### Utility Functions
- **useAuth**: Authentication context
- **useRBAC**: Permission checking
- **api**: HTTP client
- **toast**: Notification system

## Data Flow & State Management

### State Variables
1. **sessions** (`UserSession[]`)
   - Fetched from `/sessions/me` or `/sessions/admin/{userId}`
   - Includes pagination metadata
   - Displays in session history cards

2. **summary** (`SessionSummary | null`)
   - Aggregated statistics from API
   - Powers summary cards display
   - Calculated server-side for performance

3. **activeSessions** (`ActiveSession[]`)
   - Real-time active session data
   - Auto-refreshes every 30 seconds
   - Admin-only feature

4. **Modal States**
   - `editingSession`: Controls modal visibility and content
   - `editForm`: Form state for session corrections

5. **Filter States**
   - Date range: `startDate`, `endDate`
   - User filter: `selectedUserId` (admin only)
   - Pagination: `page`, `limit`, `totalPages`

### Event Handlers
1. **loadSessions**: Fetches session history with filters
2. **loadActiveSessions**: Fetches real-time active sessions
3. **handleEditSession**: Opens edit modal with session data
4. **handleSaveEdit**: Submits session corrections
5. **Pagination**: Page navigation with state updates

## Component Interactions

### User Actions to State Changes
- **Tab Navigation**: Click → Update `activeTab` → Content switch
- **Date Filtering**: Input change → Update date state → Auto-reload sessions
- **User Filtering**: Select change → Update `selectedUserId` → Reload sessions
- **Edit Session**: Button click → Set `editingSession` → Open modal
- **Save Edit**: Form submit → API call → Update session → Close modal → Reload data

### State to UI Updates
- **Admin Permissions**: `isAdmin` → Show/hide admin features
- **Loading States**: Boolean flags → Show/hide spinners
- **Data Arrays**: Length checks → Show/hide empty states
- **Modal State**: `editingSession` → Show/hide edit modal

## Performance Considerations

### Rendering Optimizations
- **Conditional Rendering**: Admin features only when authorized
- **Pagination**: Limits DOM nodes (20 sessions per page)
- **Real-time Updates**: Polling every 30 seconds for active sessions
- **Memoization**: No explicit memoization (small component tree)

### Data Management
- **Batch Loading**: Sessions and summary loaded together
- **Incremental Loading**: Pagination prevents large initial loads
- **State Consistency**: Single source of truth for session data

### Memory Management
- **State Cleanup**: Automatic cleanup on unmount
- **Polling Cleanup**: Clear interval on component unmount
- **Efficient Updates**: Minimal re-renders with proper state management

## Accessibility Features

### Keyboard Navigation
- **Tab Order**: Logical flow through interactive elements
- **Modal Focus**: Focus management in edit modal
- **Button Activation**: Enter/Space key support
- **Form Navigation**: Proper input field ordering

### Screen Reader Support
- **Semantic Markup**: Proper headings and list structures
- **ARIA Labels**: Icon buttons with descriptive purposes
- **Status Announcements**: Dynamic session status information
- **Table Structure**: Screen reader compatible data presentation

### Visual Accessibility
- **Color Contrast**: High contrast ratios for text and icons
- **Focus Indicators**: Visible focus outlines
- **Color Coding**: Status-based colors with text alternatives
- **Text Scaling**: Responsive text sizes

## Error Handling

### API Error Scenarios
- **Network Failures**: Toast notifications with user-friendly messages
- **Permission Errors**: Graceful hiding of unauthorized features
- **Data Errors**: Fallback displays for missing or malformed data
- **Rate Limiting**: Built-in delays for polling operations

### User Input Validation
- **Date Ranges**: Logical date ordering (start before end)
- **Required Fields**: Modal form validation
- **Data Types**: Type checking for numeric inputs
- **Length Limits**: Reasonable input constraints

### Graceful Degradation
- **Admin Features**: Hidden for non-admin users
- **Real-time Updates**: Continue functioning if polling fails
- **Partial Data**: Display available data even if some fields missing
- **Offline State**: Basic functionality without real-time features

## Theme Support

### Light Theme Classes
- **Cards**: `bg-white` backgrounds
- **Text**: `text-gray-900`, `text-gray-600`, `text-gray-500`
- **Borders**: `border-gray-200`
- **Active Sessions**: `bg-green-50` background

### Dark Theme Classes
- **Cards**: `dark:bg-slate-900`, `dark:bg-slate-800`
- **Text**: `dark:text-gray-100`, `dark:text-gray-400`, `dark:text-gray-300`
- **Borders**: `dark:border-gray-700`
- **Active Sessions**: `dark:bg-green-900/10` background

### Theme-Specific Elements
- **Status Colors**: Theme-aware badge colors
- **Correction Notices**: `bg-yellow-50 dark:bg-yellow-900/20`
- **Icons**: Context-aware color theming
- **Focus States**: Theme-consistent focus indicators

## Testing Integration Points

### Unit Testing
- **Component Logic**: State management and permission checks
- **Data Formatting**: Duration and location formatting functions
- **Event Handlers**: Form submissions and API interactions
- **Conditional Rendering**: Admin-only feature visibility

### Integration Testing
- **API Integration**: Session loading and editing workflows
- **Real-time Updates**: Active session polling functionality
- **Tab Navigation**: Content switching and state persistence
- **Modal Interactions**: Edit modal open/close and form handling

### E2E Testing
- **Complete Workflows**: Session viewing, editing, and monitoring
- **Admin vs User**: Different experiences based on permissions
- **Data Filtering**: Date ranges and user selection filtering
- **Real-time Monitoring**: Active session updates and accuracy
