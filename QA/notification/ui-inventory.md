# Notification Page UI Inventory

## Overview
The Notification page provides a comprehensive multi-tab interface for notification management, featuring an inbox for viewing notifications, templates for reusable notifications, preferences for user settings, and analytics for performance insights. The interface uses modern UI components with responsive design and accessibility features.

## Page Structure & Layout

### Main Container
**Element**: `<div className="space-y-6">`
**Purpose**: Main page container with consistent spacing
**Responsive**: Full width with mobile-responsive padding
**Accessibility**: Semantic structure without additional ARIA

### Header Section
**Element**: `<div className="flex justify-between items-center">`
**Components**:
- **Title**: `<h1 className="text-3xl font-bold">Notifications</h1>`
- **Subtitle**: `<p className="text-muted-foreground">Manage notifications, templates, and preferences</p>`
- **Action Buttons**: Create Template and Send Notification buttons

**Button Specifications**:
- **Create Template Button**:
  - Variant: `secondary`
  - Icon: `Plus` (Lucide React)
  - Action: Opens template creation dialog
- **Send Notification Button**:
  - Variant: `secondary`
  - Icon: `Send` (Lucide React)
  - Action: Opens send notification dialog

## Tabbed Interface

### Tabs Component
**Element**: `<Tabs value={activeTab} onValueChange={setActiveTab}>`
**Library**: shadcn/ui Tabs
**Tabs List**: 4 tabs in grid layout (`grid-cols-4`)

**Tab Specifications**:
1. **Inbox Tab**: `value="inbox"` - Notification inbox and management
2. **Templates Tab**: `value="templates"` - Template management
3. **Preferences Tab**: `value="preferences"` - User preference settings
4. **Analytics Tab**: `value="analytics"` - Notification analytics

### Tab Content Areas
**Element**: `<TabsContent value="tabValue">` for each tab
**Layout**: `space-y-6` for consistent internal spacing

## Inbox Tab Components

### Statistics Cards Section
**Condition**: `{stats && (...)`
**Layout**: 4-column grid (`grid-cols-1 md:grid-cols-4 gap-4`)
**Cards**:
1. **Total Notifications**
   - Icon: `Bell` (muted foreground)
   - Title: "Total"
   - Value: `{stats.total}`
2. **Unread Count**
   - Icon: `Eye` (muted foreground)
   - Title: "Unread"
   - Value: `{stats.unread}`
3. **Sent Today**
   - Icon: `Send` (muted foreground)
   - Title: "Sent Today"
   - Value: `{stats.sentToday}`
4. **Failed Count**
   - Icon: `XCircle` (muted foreground)
   - Title: "Failed"
   - Value: `{stats.failed}`

### Recent Notifications Section
**Element**: `<Card>` with header and content
**Header**:
- Title: "Recent Notifications"
- Description: "Your latest notifications and messages"

**Notification List**:
**Container**: `<div className="space-y-4">`
**Individual Notification Card**:
```jsx
<div className={`flex items-start space-x-4 p-4 border rounded-lg ${
  notification.status === 'read' ? 'bg-gray-50' : 'bg-white border-blue-200'
}`}>
```

**Components per Notification**:
1. **Type Icon**:
   - Email: `Mail` icon
   - SMS: `MessageSquare` icon
   - Push: `Smartphone` icon
   - Default: `Bell` icon

2. **Content Area**:
   - **Title**: `<p className="text-sm font-medium text-gray-900">`
   - **Message**: `<p className="text-sm text-gray-500 mt-1">`
   - **Timestamp**: `<p className="text-xs text-gray-400 mt-2">`

3. **Status Badges**:
   - Priority badge with color coding
   - Status badge with color coding

4. **Action Buttons**:
   - **Mark as Read**: `Eye` icon (only if unread)
   - **Delete**: `Trash2` icon

## Templates Tab Components

### Templates Table
**Element**: `<Table>` with header and body
**Headers**:
- Name
- Type
- Subject
- Status
- Actions

**Table Rows**:
- **Name**: Template name text
- **Type**: Badge with template type
- **Subject**: Subject line text
- **Status**: Badge (Active/Inactive with success/secondary variants)
- **Actions**: Send button with `Send` icon

## Preferences Tab Components

### Preference Groups
**Container**: `<div className="space-y-6">`
**Individual Group**: `<div key={pref.type} className="border rounded-lg p-4">`

**Group Header**:
```jsx
<h3 className="text-lg font-medium capitalize">
  {pref.type.replace('_', ' ')} Notifications
</h3>
```

**Channel Toggles**:
**Layout**: 4-column grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4`)
**Toggle Groups** (4 per preference type):
1. **Email Toggle**:
   - Switch component
   - Label: `Mail` icon + "Email" text
2. **In-App Toggle**:
   - Switch component
   - Label: `Bell` icon + "In-App" text
3. **SMS Toggle**:
   - Switch component
   - Label: `MessageSquare` icon + "SMS" text
4. **Push Toggle**:
   - Switch component
   - Label: `Smartphone` icon + "Push" text

**Frequency Selector**:
```jsx
<Select
  options={[
    { value: 'immediate', label: 'Immediate' },
    { value: 'daily', label: 'Daily Digest' },
    { value: 'weekly', label: 'Weekly Summary' },
    { value: 'never', label: 'Never' }
  ]}
  value={pref.frequency}
  onValueChange={(value) => handleUpdate(value)}
>
```

## Analytics Tab Components

### Type Breakdown Cards
**Condition**: `{stats && stats.typeBreakdown.map(...)}`
**Layout**: 4-column grid for breakdown cards
**Card Structure**:
```jsx
<Card key={item.type}>
  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
    <CardTitle className="text-sm font-medium capitalize">
      {item.type} Notifications
    </CardTitle>
    {getNotificationIcon(item.type)}
  </CardHeader>
  <CardContent>
    <div className="text-2xl font-bold">{item.count}</div>
    <p className="text-xs text-muted-foreground">
      {((item.count / stats.total) * 100).toFixed(1)}% of total
    </p>
  </CardContent>
</Card>
```

### Analytics Alert
**Element**: `<Alert>`
**Icon**: `BarChart3` (Lucide React)
**Message**: "Advanced analytics features like delivery rates, open rates, and engagement metrics will be available in future updates."

## Dialog Components

### Create Template Dialog
**Element**: `<Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>`
**Structure**:
- **Header**: "Create Notification Template"
- **Form Fields**:
  1. **Template Name**: Input field with placeholder
  2. **Type**: Select dropdown (Email/In-App/SMS)
  3. **Subject**: Conditional input (email/in-app only)
  4. **Content**: Textarea with variable placeholder help
- **Actions**: Cancel and Create buttons

### Send Template Dialog
**Element**: `<Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>`
**Structure**:
- **Header**: "Send Notification"
- **Form Fields**:
  1. **Template Selection**: Select dropdown with available templates
  2. **Recipients**: Textarea for comma-separated emails
- **Actions**: Cancel and Send buttons

## Form Field Specifications

### Input Fields
- **Template Name**: `Input` with `placeholder="e.g., Expense Approved"`
- **Template Subject**: `Input` with `placeholder="Email subject or notification title"`
- **Template Content**: `Textarea` with `rows={8}` and `placeholder="Use {{variable}} for dynamic content"`

### Select Fields
- **Template Type**: Options for 'email', 'in_app', 'sms'
- **Notification Frequency**: Options for 'immediate', 'daily', 'weekly', 'never'
- **Template Selection**: Dynamic options from available templates

### Switch/Toggle Fields
- **Notification Channels**: Boolean toggles for email/in-app/sms/push
- **All switches use**: `Switch` component with `checked` and `onChange` props

## Interactive Elements & Behaviors

### Button Actions
- **Create Template**: Opens dialog, resets form state
- **Send Notification**: Opens send dialog, pre-selects template if available
- **Mark as Read**: Updates notification status, removes from unread list
- **Delete Notification**: Removes from list, shows confirmation via toast
- **Update Preferences**: Saves preference changes, shows success feedback

### Form Submissions
- **Template Creation**: Validates required fields, creates template, refreshes list
- **Template Sending**: Parses recipients, sends to multiple users, shows count feedback
- **Preference Updates**: Batch updates multiple preferences, handles errors gracefully

### State Changes
- **Tab Switching**: Loads different data based on active tab
- **Loading States**: Shows loading indicators during API calls
- **Optimistic Updates**: UI updates immediately, syncs with server response

## Responsive Design Features

### Breakpoint Behavior
- **Mobile (< 768px)**: Single column layouts, stacked preference toggles
- **Tablet (768px - 1024px)**: 2-column grids for statistics and preferences
- **Desktop (> 1024px)**: 4-column grids for full feature display

### Mobile Optimizations
- **Touch Targets**: Adequate button sizes for touch interaction
- **Readable Text**: Appropriate font sizes for mobile viewing
- **Scrollable Content**: Tables and long lists handle mobile overflow
- **Dialog Sizing**: Modals adapt to mobile screen constraints

## Accessibility Features

### Keyboard Navigation
- **Tab Order**: Logical navigation through interactive elements
- **Enter/Space**: Button activation and form submission
- **Arrow Keys**: Form navigation and select dropdowns
- **Escape**: Dialog closure

### Screen Reader Support
- **ARIA Labels**: Proper labeling for form fields and buttons
- **Semantic HTML**: Appropriate heading hierarchy and landmarks
- **Status Announcements**: Toast messages announce state changes
- **Focus Management**: Dialog focus trapping and restoration

### Visual Accessibility
- **Color Contrast**: Badge colors meet WCAG contrast requirements
- **Focus Indicators**: Visible focus rings on interactive elements
- **Text Scaling**: Responsive text that scales with browser settings
- **Icon Alternatives**: Icons have text labels for context

## Error Handling & Feedback

### Loading States
- **Tab Loading**: Spinner during data fetch operations
- **Button States**: Disabled states during form submissions
- **Skeleton Loading**: Placeholder content during initial loads

### Error States
- **API Errors**: Toast notifications for failed operations
- **Validation Errors**: Form field validation with error messages
- **Network Issues**: Graceful handling of connection problems

### Success Feedback
- **Toast Messages**: Success notifications for completed actions
- **Visual Updates**: Immediate UI feedback for state changes
- **Confirmation**: Action confirmation via toast messages

## Data Display Patterns

### Badge Color Coding
- **Priority Badges**:
  - `urgent`: `bg-red-100 text-red-800`
  - `high`: `bg-orange-100 text-orange-800`
  - `normal`: `bg-blue-100 text-blue-800`
  - `low`: `bg-gray-100 text-gray-800`

- **Status Badges**:
  - `read`: `bg-green-100 text-green-800`
  - `sent`: `bg-blue-100 text-blue-800`
  - `delivered`: `bg-purple-100 text-purple-800`
  - `failed`: `bg-red-100 text-red-800`
  - `pending`: `bg-gray-100 text-gray-800`

### Date Formatting
- **Timestamp Display**: `new Date(notification.createdAt).toLocaleString()`
- **Relative Time**: Could be enhanced with time-ago formatting

### Number Formatting
- **Statistics**: Direct number display (could include localization)
- **Percentages**: `toFixed(1)` for analytics percentages

## Component Dependencies

### External Libraries
- **Lucide React**: 10+ icons (Bell, Mail, MessageSquare, Smartphone, etc.)
- **shadcn/ui**: 8+ components (Card, Button, Tabs, Dialog, Table, etc.)
- **React Hook Form**: Not used (manual form state management)
- **Date-fns**: Not used (native Date methods)

### Internal Components
- **NotificationSystem**: Toast notifications for user feedback
- **API Client**: HTTP request handling with error management
- **Loading States**: Consistent loading indicators across the interface

## Future Enhancement Opportunities

### Advanced Analytics
- Interactive charts for delivery rates and trends
- User engagement metrics and visualization
- A/B testing results for template performance
- Geographic delivery analytics

### Enhanced Templates
- Rich text editor for template content
- Drag-and-drop variable insertion
- Template preview functionality
- Template versioning and history

### Improved UX
- Bulk notification operations
- Notification search and filtering
- Keyboard shortcuts for power users
- Notification scheduling and automation

### Mobile Optimization
- Swipe actions for mobile notification management
- Push notification settings integration
- Mobile-optimized template editor
- Offline notification queuing

The Notification page UI provides a comprehensive, accessible, and responsive interface for notification management with clear information hierarchy, consistent interaction patterns, and robust error handling. The multi-tab structure effectively organizes different notification management functions while maintaining a cohesive user experience across all device types.
