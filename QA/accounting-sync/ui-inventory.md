# UI Inventory - AccountingSync Page

## Page Structure

### Page Header
**Location**: Top of page
**Purpose**: Page title, description, and primary actions
**Elements**:
- Title: "Accounting Sync" (h1, text-2xl font-bold)
- Description: "Push invoices and pull payments with your accounting provider"
- Action Buttons:
  - "Push Invoices" (primary button)
  - "Pull Payments" (secondary button)

### Status Overview Cards
**Location**: Middle section
**Purpose**: Display last sync operation timestamps
**Layout**: 2-column responsive grid
**Cards**:
1. **Last Push Card**
   - Background: Blue theme (`bg-blue-50 dark:bg-slate-800`)
   - Label: "Last Push"
   - Value: Timestamp or "Never"
   - Centered layout with padding

2. **Last Pull Card**
   - Background: Green theme (`bg-green-50 dark:bg-slate-800`)
   - Label: "Last Pull"
   - Value: Timestamp or "Never"
   - Centered layout with padding

### Activity Log Card
**Location**: Bottom section
**Purpose**: Show history of sync operations
**Elements**:
- Title: "Activity Log" (h3, text-lg font-semibold)
- Content Area:
  - Empty state: "No activity yet" (when log is empty)
  - Log entries: Chronological list (newest first)
  - Each entry: Timestamp + message

## UI States

### Initial State
- **Last Push**: "Never"
- **Last Pull**: "Never"
- **Activity Log**: Empty ("No activity yet")

### During Operations
- **Visual Feedback**: None (no loading indicators)
- **Button States**: Remain enabled during operations
- **User Feedback**: Only through activity log updates

### Success States
- **Push Success**: Last Push timestamp updates, success message in log
- **Pull Success**: Last Pull timestamp updates, success message in log
- **Log Updates**: New entries appear at top of list

### Error States
- **Operation Failure**: Error message appears in activity log
- **Timestamps**: Remain unchanged on errors
- **User Feedback**: Limited to log entries (no notifications/toasts)

## Responsive Behavior

### Breakpoints
- **Mobile (< 640px)**:
  - Single column layout for status cards
  - Stacked header elements
  - Compact button layout

- **Desktop (≥ 640px)**:
  - Two-column layout for status cards
  - Side-by-side header elements
  - Standard button spacing

### Mobile Optimizations
- Touch-friendly button sizes (default Button component sizing)
- Readable text sizes maintained
- Appropriate spacing for mobile interaction

## Interactive Elements

### Primary Actions
1. **Push Invoices Button**
   - Triggers: Manual invoice sync to accounting provider
   - Feedback: Activity log update
   - State: Always enabled

2. **Pull Payments Button**
   - Triggers: Manual payment sync from accounting provider
   - Feedback: Activity log update
   - State: Always enabled

### Passive Elements
- **Status Cards**: Display-only, no interaction
- **Activity Log**: Display-only, no interaction

## Visual Design

### Color Scheme
- **Primary Actions**: Blue buttons for push operations
- **Secondary Actions**: Gray buttons for pull operations
- **Status Indicators**:
  - Push status: Blue theme (`bg-blue-50`)
  - Pull status: Green theme (`bg-green-50`)
- **Text Colors**: Theme-aware (`text-gray-900 dark:text-gray-100`)

### Typography Hierarchy
- **Page Title**: 2xl size, bold weight
- **Page Description**: Base size, medium weight
- **Section Headers**: lg size, semibold weight
- **Labels**: sm size, medium weight
- **Values/Timestamps**: lg/base size, medium weight
- **Log Entries**: sm size, regular weight

### Spacing and Layout
- **Section Spacing**: 6 units (`space-y-6`)
- **Card Padding**: 4 units (`gap-4`)
- **Element Spacing**: 2-4 units depending on context
- **Grid Gaps**: 4 units between status cards

### Status Card Design
- **Shape**: Rounded corners (`rounded-lg`)
- **Internal Spacing**: 4 units padding (`p-4`)
- **Content Alignment**: Center-aligned text
- **Visual Hierarchy**: Label above value

## Accessibility Features

### Semantic HTML
- Proper heading hierarchy (h1, h3)
- Semantic button elements
- Descriptive text content

### Keyboard Navigation
- Tab order follows logical flow: Header → Push Button → Pull Button → Content
- Button elements are focusable by default
- Enter/Space activation supported

### Screen Reader Support
- Descriptive button text ("Push Invoices", "Pull Payments")
- Clear section headings
- Status information properly structured

## Error Handling UI

### Current Implementation
- **Error Display**: Errors shown only in activity log
- **Error Messages**: Generic ("Push failed", "Pull failed")
- **User Impact**: Errors not prominently displayed
- **Recovery**: No automatic retry options

### Limitations
- No visual error indicators on buttons
- No toast notifications or modal alerts
- Limited error context or troubleshooting information

## Loading and Feedback States

### Current Implementation
- **Loading Indicators**: None implemented
- **Operation Feedback**: Only through activity log
- **Progress Indication**: No progress bars or spinners

### Missing Features
- Loading spinners during sync operations
- Disabled button states during operations
- Progress indicators for long-running syncs
- Success/failure toast notifications

## Data Visualization

### Status Display
- **Format**: "Never" or localized datetime string
- **Updates**: Real-time on successful operations
- **Persistence**: Lost on page refresh (no local storage)

### Activity Log
- **Entry Format**: "Timestamp: Message"
- **Ordering**: Newest entries first
- **Limitation**: Maximum 100 entries
- **Persistence**: Lost on page refresh

## Theme and Customization

### Light Mode Styling
- Status cards: Colored backgrounds (`bg-blue-50`, `bg-green-50`)
- Text: Dark colors (`text-gray-900`, `text-gray-700`)

### Dark Mode Styling
- Status cards: Dark backgrounds (`dark:bg-slate-800`)
- Text: Light colors (`dark:text-gray-100`, `dark:text-gray-300`)

### Theme Consistency
- Follows application theme patterns
- Uses design system color tokens
- Maintains readability in both themes

## Performance Considerations

### UI Performance
- **Render Efficiency**: Simple component structure
- **State Updates**: Minimal re-rendering
- **DOM Complexity**: Low element count

### Perceived Performance
- **Immediate Feedback**: Buttons respond instantly
- **Visual Updates**: Status changes visible immediately
- **No Blocking Operations**: Async operations don't block UI

## Browser Compatibility

### Supported Browsers
- **Modern Browsers**: Full functionality
- **JavaScript Enabled**: Required for interactive features
- **CSS Grid Support**: Required for responsive layout

### Known Limitations
- **No JavaScript**: Page renders but buttons non-functional
- **CSS Grid Unsupported**: Falls back to single column layout
- **Date Localization**: Uses browser locale for timestamps
