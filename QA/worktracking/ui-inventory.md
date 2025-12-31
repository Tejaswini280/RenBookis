# Work Tracking - UI Inventory & Interactions

## Page Structure

### Layout Hierarchy
```
Work Tracking Page
├── Header Section (flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4)
│   ├── Title Section (div)
│   │   ├── H1: "Work Tracking" (text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100)
│   │   └── Description (text-sm sm:text-base text-gray-600 dark:text-gray-300)
│   │       └── "Monitor login/logout times and work session duration"
│   └── Admin Controls (conditional: isAdmin, flex flex-wrap gap-2)
│       └── User Selection Dropdown (Select)
│           ├── Label: None (placeholder in select)
│           ├── Options: "All Users" + user list
│           └── Placeholder: "Select User"
├── Main Content Tabs (Tabs value={activeTab} onValueChange={setActiveTab})
│   ├── Tab Navigation (TabsList grid w-full grid-cols-2)
│   │   ├── Session History Tab (TabsTrigger value="history")
│   │   │   └── Content: Clock Icon + "Session History"
│   │   └── Active Sessions Tab (conditional: isAdmin, TabsTrigger value="active")
│   │       └── Content: Activity Icon + "Active Sessions ({activeSessions.length})"
│   ├── Session History Tab Content (TabsContent value="history")
│   │   ├── Summary Statistics (conditional: summary exists)
│   │   │   └── Summary Cards Grid (grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4)
│   │   │       ├── Total Sessions Card (Card)
│   │   │       │   ├── Header (CardHeader pb-2)
│   │   │       │   │   └── Title: "Total Sessions" (text-sm font-medium text-gray-600)
│   │   │       │   └── Content (CardContent)
│   │   │       │       └── Value: {summary.totalSessions} (text-2xl font-bold)
│   │   │       ├── Total Time Card (Card)
│   │   │       │   ├── Header with Title: "Total Time"
│   │   │       │   └── Content with formatted duration (formatDuration function)
│   │   │       └── Average Session Card (Card)
│   │   │           ├── Header with Title: "Average Session"
│   │   │           └── Content with formatted duration
│   │   ├── Date Range Filter Card (Card)
│   │   │   ├── Header (CardHeader)
│   │   │   │   └── Title: "Date Range Filter" + Calendar Icon
│   │   │   └── Content (CardContent)
│   │   │       └── Filter Form (flex flex-wrap gap-4)
│   │   │           ├── Start Date Field (div flex-1 min-w-32)
│   │   │           │   ├── Label: "Start Date" (Label htmlFor="startDate")
│   │   │           │   └── Date Input (Input id="startDate" type="date")
│   │   │           ├── End Date Field (div flex-1 min-w-32)
│   │   │           │   ├── Label: "End Date" (Label htmlFor="endDate")
│   │   │           │   └── Date Input (Input id="endDate" type="date")
│   │   │           └── Clear Button (div flex items-end)
│   │   │               └── Button: "Clear" (variant="ghost" onClick=clear dates)
│   │   └── Session History Card (Card)
│   │       ├── Header (CardHeader)
│   │       │   └── Title: "Session History" + Clock Icon
│   │       └── Content (CardContent)
│   │           ├── Loading State (conditional: isLoading)
│   │           │   └── Loading Spinner (flex items-center justify-center h-32)
│   │           │       └── Spinner: animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600
│   │           ├── Empty State (conditional: sessions.length === 0)
│   │           │   └── Empty Content (text-center py-8 text-gray-500)
│   │           │       ├── Clock Icon (h-12 w-12 mx-auto mb-4 text-gray-300)
│   │           │       └── Text: "No sessions found"
│   │           └── Sessions List (conditional: sessions.length > 0, space-y-4)
│   │               └── Session Cards (mapped from sessions array)
│   │                   ├── Session Container (border border-gray-200 dark:border-gray-700 rounded-lg p-4)
│   │                   │   ├── Header Section (flex items-start justify-between)
│   │                   │   │   ├── Status Section (flex-1)
│   │                   │   │   │   ├── Status Badges (flex items-center gap-4 mb-2)
│   │                   │   │   │   │   ├── Status Badge (Badge)
│   │                   │   │   │   │   │   ├── Active: "Active" (variant="success")
│   │                   │   │   │   │   │   └── Completed: "Completed" (variant="secondary")
│   │                   │   │   │   │   └── Corrected Badge (conditional: session.correctedBy)
│   │                   │   │   │   │       ├── AlertTriangle Icon
│   │                   │   │   │   │       └── "Corrected" (variant="warning")
│   │                   │   │   │   └── Session Details Grid (grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 text-sm)
│   │                   │   │   │       ├── Login Time Column
│   │                   │   │   │       │   ├── Label: "Login Time" (font-medium text-gray-900 dark:text-gray-100)
│   │                   │   │   │       │   └── Value: Formatted date/time (text-gray-600 dark:text-gray-400)
│   │                   │   │   │       │       └── Format: "MMM d, yyyy HH:mm" using date-fns
│   │                   │   │   │       ├── Logout Time Column
│   │                   │   │   │       │   ├── Label: "Logout Time"
│   │                   │   │   │       │   └── Value: Formatted date/time OR "Still active"
│   │                   │   │   │       ├── Total Duration Column
│   │                   │   │   │       │   ├── Label: "Total Duration"
│   │                   │   │   │       │   └── Value: formatDuration(session.duration)
│   │                   │   │   │       ├── Active Time Column
│   │                   │   │   │       │   ├── Label: "Active Time"
│   │                   │   │   │       │   └── Value: formatDuration(session.activeDuration)
│   │                   │   │   │       └── Location Column
│   │                   │   │   │           ├── Label: "Location"
│   │                   │   │   │           └── Value: MapPin icon + formatLocation(session.geoLocation)
│   │                   │   │   │               └── Optional: distanceKm "({distance}km)"
│   │                   │   │   └── Device & Network Section (mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm)
│   │                   │   │       ├── Device Column
│   │                   │   │       │   ├── Label: "Device" (font-medium)
│   │                   │   │       │   └── Value: Device icon + formatDeviceInfo(session.deviceInfo)
│   │                   │   │       │       └── Icons: Monitor (desktop) or Smartphone (mobile)
│   │                   │   │       └── IP Address Column
│   │                   │   │           ├── Label: "IP Address" (font-medium)
│   │                   │   │           └── Value: session.ipAddress || "Unknown" (font-mono text-xs)
│   │                   │   └── Correction Notice (conditional: session.correctionReason)
│   │                   │       └── Notice Box (mt-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded)
│   │                   │           ├── Title: "Correction Reason" (font-medium text-yellow-800 dark:text-yellow-200)
│   │                   │           └── Reason: session.correctionReason (text-yellow-700 dark:text-yellow-300)
│   │                   │   └── Edit Button (conditional: isAdmin && !session.isActive)
│   │                   │       └── Button (variant="ghost" size="sm" onClick=handleEditSession)
│   │                   │           └── Edit Icon (h-4 w-4)
│   │           └── Pagination Section (conditional: totalPages > 1, flex items-center justify-between pt-4)
│   │               ├── Previous Button (Button variant="ghost" onClick=decrement page)
│   │               │   └── Disabled when page === 1
│   │               ├── Page Info (text-sm text-gray-600 dark:text-gray-400)
│   │               │   └── "Page {page} of {totalPages}"
│   │               └── Next Button (Button variant="ghost" onClick=increment page)
│   │                   └── Disabled when page === totalPages
│   └── Active Sessions Tab Content (conditional: isAdmin, TabsContent value="active")
│       ├── Active Sessions Summary (grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4)
│       │   ├── Active Users Card (Card)
│       │   │   ├── Header (CardHeader pb-2)
│       │   │   │   └── Title: "Active Users" + Users Icon (h-4 w-4)
│       │   │   │       └── Title classes: text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2
│       │   │   └── Content (CardContent)
│       │   │       └── Count: activeSessions.length (text-2xl font-bold text-green-600 dark:text-green-400)
│       │   ├── Remote Workers Card (Card)
│       │   │   ├── Header with UserCheck Icon
│       │   │   │   └── Title: "Remote Workers"
│       │   │   └── Content: Filtered count (device === 'Mobile')
│       │   │       └── Color: text-blue-600 dark:text-blue-400 [data-theme='RedAIssa']:text-[#E50914]
│       │   └── Locations Card (Card)
│       │       ├── Header with MapPin Icon
│       │       │   └── Title: "Locations"
│       │       └── Content: Unique city count
│       │           └── Color: text-purple-600 dark:text-purple-400 [data-theme='RedAIssa']:text-[#E50914]
│       └── Active Sessions List Card (Card)
│           ├── Header (CardHeader)
│           │   └── Title: "Currently Active Sessions" + Activity Icon
│           └── Content (CardContent)
│               ├── Loading State (conditional: isLoadingActive)
│               │   └── Spinner (same as history tab)
│               ├── Empty State (conditional: activeSessions.length === 0)
│               │   └── Empty Content (text-center py-8 text-gray-500)
│               │       ├── Users Icon (h-12 w-12 mx-auto mb-4 text-gray-300)
│               │       └── Text: "No active sessions at the moment"
│               └── Active Sessions List (conditional: activeSessions.length > 0, space-y-4)
│                   └── Active Session Cards (mapped from activeSessions array)
│                       └── Session Container (border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-green-50 dark:bg-green-900/10)
│                           └── Content Layout (flex items-start justify-between)
│                               ├── User Section (flex items-center space-x-3 flex-1)
│                               │   ├── Avatar (img h-10 w-10 rounded-full object-cover)
│                               │   │   └── Fallback: generic avatar on error
│                               │   └── User Details (flex-1)
│                               │       ├── Header Row (flex items-center gap-2 mb-1)
│                               │       │   ├── Name (h3 font-medium text-gray-900 dark:text-gray-100)
│                               │       │   └── Active Badge (Badge variant="success")
│                               │       │       └── Text: "Active"
│                               │       ├── Email (p text-sm text-gray-600 dark:text-gray-400 mb-2)
│                               │       └── Session Grid (grid grid-cols-1 md:grid-cols-3 gap-4 text-sm)
│                               │           ├── Login Time (flex items-center gap-1)
│                               │           │   └── Clock Icon (h-3 w-3 text-gray-400) + "Started {HH:mm}"
│                               │           ├── Location (flex items-center gap-1)
│                               │           │   └── MapPin Icon (h-3 w-3 text-gray-400) + formatLocation
│                               │           └── Device (flex items-center gap-1)
│                               │               └── Device Icon (h-3 w-3 text-gray-400) + formatDeviceInfo
│                               └── Company Section (text-right)
│                                   └── Company Name (text-sm text-gray-500 dark:text-gray-400)
└── Edit Session Modal (conditional: !!editingSession, Modal)
    ├── Title: "Edit Session" (Modal title)
    └── Content (space-y-4)
        ├── Logout Time Field (div)
        │   ├── Label: "Logout Time" (Label htmlFor="logoutTime")
        │   └── Input (id="logoutTime" type="datetime-local" value=editForm.logoutTime)
        ├── Duration Field (div)
        │   ├── Label: "Duration (minutes)" (Label htmlFor="duration")
        │   └── Input (id="duration" type="number" value=editForm.duration)
        │       └── Placeholder: "Auto-calculated if logout time is set"
        ├── Correction Reason Field (div)
        │   ├── Label: "Correction Reason *" (Label htmlFor="correctionReason")
        │   └── Input (id="correctionReason" value=editForm.correctionReason)
        │       ├── Placeholder: "Required reason for correction"
        │       └── Required attribute
        └── Action Buttons (flex justify-end space-x-3)
            ├── Cancel Button (Button variant="secondary" onClick=close modal)
            └── Save Button (Button onClick=handleSaveEdit, disabled=!editForm.correctionReason)
```

## UI Elements Inventory

### 1. Header Section Elements

#### Page Title (H1)
- **Element**: `<h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">`
- **Content**: "Work Tracking"
- **Responsive**: Smaller on mobile (`text-2xl sm:text-3xl`)

#### Page Description
- **Element**: `<p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">`
- **Content**: "Monitor login/logout times and work session duration"
- **Responsive**: Smaller text on mobile

#### User Select Dropdown (Admin Only)
- **Element**: `<Select value={selectedUserId} onValueChange={setSelectedUserId} className="w-64">`
- **Options**: 
  - `{ value: '', label: 'All Users' }`
  - User options: `{ value: user.id, label: \`${user.name} (\${user.email})\` }`
- **Purpose**: Admin filtering of session data

### 2. Tab Navigation Elements

#### Tabs Container
- **Element**: `<Tabs value={activeTab} onValueChange={setActiveTab}>`
- **Dynamic**: 1 or 2 tabs based on admin permissions

#### Session History Tab
- **Element**: `<TabsTrigger value="history" className="flex items-center gap-2">`
- **Content**: `<Clock className="h-4 w-4" /> Session History`
- **Always Visible**: Available to all users

#### Active Sessions Tab
- **Element**: `<TabsTrigger value="active" className="flex items-center gap-2">`
- **Content**: `<Activity className="h-4 w-4" /> Active Sessions ({activeSessions.length})`
- **Conditional**: Only visible to admins
- **Dynamic Count**: Updates with active session count

### 3. Summary Cards

#### Total Sessions Card
- **Value**: `summary.totalSessions`
- **Display**: Large number with standard styling

#### Total Time Card
- **Value**: `formatDuration(summary.totalDurationMinutes)`
- **Display**: Formatted as "Xh Ym"

#### Average Session Card
- **Value**: `formatDuration(summary.averageSessionMinutes)`
- **Display**: Formatted as "Xh Ym"

### 4. Date Filter Elements

#### Date Range Filter Card
- **Purpose**: Filter sessions by date range
- **Layout**: Horizontal form with responsive wrapping

#### Start Date Input
- **Element**: `<Input id="startDate" type="date" value={startDate} onChange={...}>`
- **Label**: "Start Date"

#### End Date Input
- **Element**: `<Input id="endDate" type="date" value={endDate} onChange={...}>`
- **Label**: "End Date"

#### Clear Button
- **Element**: `<Button variant="ghost" onClick={clearDates}>`
- **Content**: "Clear"
- **Action**: Resets both date fields

### 5. Session Display Elements

#### Session Status Badges
- **Active Badge**: Green, "Active"
- **Completed Badge**: Gray, "Completed"  
- **Corrected Badge**: Yellow with warning icon, "Corrected"

#### Session Data Fields
- **Login Time**: Formatted timestamp
- **Logout Time**: Formatted timestamp or "Still active"
- **Total Duration**: Formatted hours/minutes
- **Active Time**: Formatted hours/minutes
- **Location**: City/Region/Country with optional distance
- **Device**: Browser/OS with device type icon
- **IP Address**: Monospace font, small text

#### Edit Button
- **Condition**: Admin user AND session not active
- **Element**: `<Button variant="ghost" size="sm" onClick={handleEditSession}>`
- **Icon**: Edit icon

### 6. Pagination Elements

#### Pagination Controls
- **Condition**: `totalPages > 1`
- **Layout**: Previous | Page Info | Next

#### Navigation Buttons
- **Previous**: Disabled when `page === 1`
- **Next**: Disabled when `page === totalPages`
- **Page Info**: "Page {page} of {totalPages}"

### 7. Active Sessions Elements

#### Summary Cards
- **Active Users**: Total active sessions count
- **Remote Workers**: Sessions with mobile devices
- **Locations**: Unique city count from active sessions

#### Active Session Cards
- **Background**: Light green background (`bg-green-50 dark:bg-green-900/10`)
- **Avatar**: User profile image with fallback
- **User Info**: Name, email, active badge
- **Session Details**: Start time, location, device
- **Company**: Right-aligned company name

### 8. Edit Modal Elements

#### Form Fields
- **Logout Time**: datetime-local input
- **Duration**: number input with placeholder
- **Correction Reason**: text input, required

#### Validation
- **Required Field**: Correction reason must be filled
- **Save Button**: Disabled when correction reason is empty

## User Interactions

### Primary Interactions

#### 1. Tab Navigation
- **Trigger**: Click on tab headers
- **Process**:
  1. Update `activeTab` state
  2. Show corresponding tab content
  3. Load relevant data if needed

#### 2. Date Filtering
- **Trigger**: Change date inputs or click Clear
- **Process**:
  1. Update `startDate`/`endDate` state
  2. Automatically trigger `loadSessions()`
  3. Update displayed sessions

#### 3. User Filtering (Admin)
- **Trigger**: Change user dropdown selection
- **Process**:
  1. Update `selectedUserId` state
  2. Switch API endpoint if needed
  3. Reload sessions data

#### 4. Session Editing
- **Trigger**: Click Edit button on completed session
- **Process**:
  1. Open edit modal
  2. Populate form with current session data
  3. Allow editing of logout time and duration
  4. Require correction reason

#### 5. Pagination
- **Trigger**: Click Previous/Next buttons
- **Process**:
  1. Update `page` state
  2. Load new page of sessions
  3. Update URL state

#### 6. Active Session Monitoring
- **Automatic**: Polls every 30 seconds for admin users
- **Manual**: Can be triggered by tab changes

### Secondary Interactions

#### Real-time Updates
- **Active Sessions**: Auto-refresh every 30 seconds
- **Cleanup**: Clear interval on component unmount

#### Form Validation
- **Modal**: Real-time validation on save attempt
- **Required Fields**: Visual indicators and disabled states

#### Loading States
- **Session Loading**: Spinner during data fetch
- **Active Loading**: Separate spinner for active sessions

#### Error Handling
- **API Failures**: Toast notifications
- **Network Issues**: Graceful error handling
- **Permission Issues**: Feature hiding

## Responsive Design

### Breakpoint Behavior

#### Mobile (default)
- **Header**: Stacked layout
- **Summary Cards**: Single column
- **Session Grid**: 1 column, stacked layout
- **Active Session Grid**: 1 column
- **Date Filters**: Wrapped layout
- **Modal**: Full screen on small devices

#### Small (sm:)
- **Summary Cards**: 2 columns
- **Session Details**: 2 columns

#### Medium (md:)
- **Summary Cards**: 3 columns
- **Session Details**: 2 columns
- **Active Session Details**: 3 columns

#### Large (lg:)
- **Session Details**: 5 columns (full grid)

### Mobile Optimizations
- **Touch Targets**: Adequate button sizes
- **Text Scaling**: Responsive font sizes
- **Grid Adaptation**: Collapsible layouts

## Accessibility Considerations

### Keyboard Navigation
- **Tab Order**: Logical flow through controls
- **Modal Focus**: Trapped focus in edit modal
- **Button Activation**: Enter/Space support
- **Form Navigation**: Proper input sequencing

### Screen Reader Support
- **Semantic Structure**: Proper headings and sections
- **Icon Labels**: Screen reader accessible icons
- **Dynamic Content**: Announced updates
- **Form Labels**: Associated labels for all inputs

### Visual Accessibility
- **Color Contrast**: High contrast ratios
- **Focus Indicators**: Visible focus outlines
- **Status Colors**: Color with text indicators
- **Text Alternatives**: Icon descriptions

## Theme Support

### Light Theme
- **Cards**: White backgrounds
- **Text**: Gray color scheme
- **Active Sessions**: Light green background
- **Correction Notices**: Light yellow background

### Dark Theme
- **Cards**: Dark slate backgrounds
- **Text**: Light gray color scheme
- **Active Sessions**: Dark green background
- **Correction Notices**: Dark yellow background

### Theme Variables
- **Status Colors**: Theme-aware badge colors
- **Icons**: Context-appropriate colors
- **Borders**: Theme-consistent borders
- **Focus States**: Theme-aware focus indicators

## Performance Considerations

### Rendering Performance
- **Pagination**: 20 sessions per page limit
- **Conditional Rendering**: Admin features only when authorized
- **Efficient Updates**: Minimal re-renders
- **Polling**: Controlled refresh intervals

### Data Loading Strategy
- **Parallel Loading**: Sessions and active sessions together
- **Incremental**: Pagination prevents large loads
- **Caching**: No explicit caching (fresh data)

### Memory Management
- **State Cleanup**: Automatic unmount cleanup
- **Polling Cleanup**: Interval clearing
- **Efficient Mapping**: Direct array rendering

## Error Handling & Edge Cases

### Data Edge Cases
- **Missing Data**: Graceful handling of null/undefined values
- **Malformed Dates**: Fallback formatting
- **Invalid Locations**: "Unknown" fallbacks
- **Missing Sessions**: Empty state displays

### Permission Edge Cases
- **Admin Demotion**: Dynamic feature hiding
- **Session Access**: Proper data scoping
- **Edit Permissions**: Button visibility controls

### Network Edge Cases
- **Failed Loads**: Error toasts and retry options
- **Partial Failures**: Continue with available data
- **Timeout Handling**: Appropriate user feedback

## Future UI Enhancements

### Planned Features
- **Bulk Editing**: Multi-session corrections
- **Export Functionality**: Session data export
- **Advanced Filtering**: More filter options
- **Real-time Notifications**: Session alerts
- **Time Tracking**: Detailed activity logging
- **Compliance Reports**: Automated reporting
- **Geofencing**: Location-based controls
- **Device Management**: Device approval workflows

### UI Improvements
- **Skeleton Loading**: Better loading states
- **Infinite Scroll**: Alternative to pagination
- **Drag & Drop**: Session reordering
- **Context Menus**: Right-click actions
- **Keyboard Shortcuts**: Efficiency features
- **Data Visualization**: Charts and graphs
- **Search Functionality**: Session search
- **Bookmarking**: Saved filter states
