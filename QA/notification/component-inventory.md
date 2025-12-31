# Notification Page Component Inventory

## Overview
The Notifications page provides comprehensive notification management capabilities for RenBooks users. It includes an inbox for viewing notifications, template management for creating reusable notifications, preference settings for customizing notification delivery, and analytics for tracking notification performance. The page uses a multi-tab interface with complex state management and real-time updates.

## Primary Page Component: Notifications.tsx

### Scope and Purpose
- **Route**: `/app/notifications`
- **File**: `src/pages/Notifications.tsx`
- **Purpose**: Complete notification management interface for users
- **User Roles**: All authenticated users (company-scoped)
- **Key Features**: Inbox, Templates, Preferences, Analytics tabs

### Component Hierarchy
```
Notifications (Main Container)
├── Header Section
│   ├── Title and Description
│   └── Action Buttons (Create Template, Send Notification)
├── Statistics Cards (Conditional)
│   ├── Total Notifications
│   ├── Unread Count
│   ├── Sent Today
│   └── Failed Count
├── Tabbed Interface
│   ├── Inbox Tab
│   │   ├── Statistics Grid
│   │   └── Notifications List
│   │       └── Individual Notification Cards
│   ├── Templates Tab
│   │   └── Templates Table
│   ├── Preferences Tab
│   │   └── Preferences Forms (by notification type)
│   └── Analytics Tab
│       ├── Type Breakdown Charts
│       └── Analytics Alert
├── Dialogs
│   ├── Create Template Dialog
│   └── Send Template Dialog
```

## Component Details

### 1. Main Notifications Component
**File**: `src/pages/Notifications.tsx`
**Type**: React Functional Component
**State Management**: Complex multi-tab state with loading states
**API Integration**: Multiple endpoints for notifications, templates, preferences, stats

**Key State Variables**:
- `activeTab`: Current active tab ('inbox', 'templates', 'preferences', 'analytics')
- `notifications`: Array of notification objects
- `templates`: Array of notification templates
- `preferences`: Array of user notification preferences
- `loading`: Boolean for loading states
- `stats`: Notification statistics object
- Dialog states for template creation and sending

**Key Handlers**:
- `loadNotificationsData()`: Loads data based on active tab
- `handleMarkAsRead()`: Marks notification as read
- `handleDeleteNotification()`: Deletes notification
- `handleCreateTemplate()`: Creates new notification template
- `handleSendTemplate()`: Sends notification using template
- `handleUpdatePreferences()`: Updates user preferences

### 2. Statistics Cards Section
**Type**: Conditional rendering based on tab and data availability
**Components Used**: `Card`, `CardHeader`, `CardTitle`, `CardContent`
**Icons**: Bell, Eye, Send, XCircle (Lucide React)
**Data Source**: `stats` object from `/api/notifications/stats`

**Card Structure**:
- Header: Icon + Title + Metric Value
- Content: Single numeric value
- Conditional styling based on metric type

### 3. Tabbed Interface
**Component**: `Tabs` from shadcn/ui
**Tabs**: 4 main tabs with distinct functionality
**State**: `activeTab` controls content display

#### Inbox Tab Components
- **Statistics Grid**: 4 cards showing notification metrics
- **Notifications List**: Scrollable list of notification cards
- **Individual Notification Cards**:
  - Header: Type icon + title + priority/status badges
  - Content: Message text + timestamp
  - Actions: Mark as read, Delete buttons

#### Templates Tab Components
- **Templates Table**: `Table` component with template listing
- **Columns**: Name, Type, Subject, Status, Actions
- **Actions**: Send button for each template

#### Preferences Tab Components
- **Preference Groups**: One per notification type
- **Toggle Controls**: Email, In-App, SMS, Push switches
- **Frequency Selector**: Immediate/Daily/Weekly/Never dropdown

#### Analytics Tab Components
- **Type Breakdown Cards**: 4 cards showing notification type distribution
- **Alert Component**: Placeholder for advanced analytics

### 4. Dialog Components
**Type**: `Dialog` from shadcn/ui with custom content

#### Create Template Dialog
- **Form Fields**:
  - Template Name (Input)
  - Type (Select: email/in_app/sms)
  - Subject (Input, conditional)
  - Content (Textarea with variable placeholders)
- **Actions**: Cancel, Create buttons

#### Send Template Dialog
- **Form Fields**:
  - Template Selection (Select)
  - Recipients (Textarea, comma-separated)
  - Variables (JSON object, optional)
- **Actions**: Cancel, Send buttons

## UI Component Dependencies

### External Libraries
- **Lucide React**: Icons (Bell, Mail, MessageSquare, Smartphone, Settings, etc.)
- **shadcn/ui**: Card, Button, Tabs, Input, Select, Textarea, Dialog, Table, Switch, Badge, Alert
- **React Hook Form**: Not used (manual state management)
- **Date-fns**: Not used (manual date formatting)

### Internal Components
- **NotificationSystem**: `src/components/ui/NotificationSystem.tsx` (toast notifications)
- **Toast Hook**: `src/hooks/use-toast.ts` (toast management)
- **API Client**: `src/lib/api.ts` (HTTP requests)

## State Management Architecture

### Local State Pattern
- **Tab Management**: Single `activeTab` state controls content
- **Data States**: Separate arrays for notifications, templates, preferences
- **Loading States**: Single boolean for all operations
- **Dialog States**: Boolean flags for modal visibility
- **Form States**: Objects for template creation and sending forms

### Data Flow
```
User Action → Handler Function → API Call → State Update → UI Re-render
    ↓
Loading State → API Response → Success/Error Handling → Toast Feedback
```

### Error Handling
- **API Errors**: Console logging + toast notifications
- **Validation**: Client-side form validation
- **Network Issues**: Generic error messages with retry suggestions

## API Integration Points

### Primary Endpoints
1. `GET /notifications` - Fetch user notifications
2. `GET /notifications/stats` - Get notification statistics
3. `GET /notifications/templates` - Get notification templates
4. `GET /notifications/preferences` - Get user preferences
5. `POST /notifications/templates` - Create template
6. `POST /notifications/send-template` - Send template notification
7. `PUT /notifications/preferences` - Update preferences
8. `PUT /notifications/:id/read` - Mark as read
9. `DELETE /notifications/:id` - Delete notification

### Request/Response Patterns
- **Authentication**: All requests include auth headers
- **Company Scoping**: All data filtered by user's company
- **Pagination**: Inbox uses page/limit parameters
- **Error Responses**: Standardized error format

## Performance Considerations

### Loading Optimization
- **Tab-based Loading**: Data loads only when tabs are accessed
- **Conditional Rendering**: Statistics cards only show when data available
- **Lazy Dialog Loading**: Dialogs load on demand

### State Optimization
- **Selective Updates**: Individual notification updates don't reload entire list
- **Optimistic Updates**: UI updates immediately, then syncs with server
- **Minimal Re-renders**: Proper dependency arrays in useEffect

### Memory Management
- **Cleanup**: Event listeners and subscriptions properly cleaned up
- **Data Limits**: Pagination prevents large dataset loading
- **Component Unmounting**: State cleanup on component unmount

## Accessibility Features

### Keyboard Navigation
- **Tab Order**: Logical tab sequence through interactive elements
- **Enter/Space**: Button activation support
- **Arrow Keys**: Form navigation in dialogs

### Screen Reader Support
- **ARIA Labels**: Proper labeling for form fields and buttons
- **Role Attributes**: Appropriate roles for interactive elements
- **Live Regions**: Status updates announced to screen readers

### Visual Accessibility
- **Color Contrast**: Badge and status colors meet WCAG standards
- **Focus Indicators**: Visible focus rings on interactive elements
- **Text Scaling**: Responsive text that scales with browser settings

## Testing Considerations

### Component Testing
- **State Management**: Tab switching and data loading
- **User Interactions**: Click handlers and form submissions
- **API Integration**: Mock responses for different scenarios
- **Error States**: Error handling and user feedback

### Integration Testing
- **API Contracts**: Request/response validation
- **Authentication**: Proper auth header inclusion
- **Data Consistency**: UI state matches API responses

### E2E Testing
- **User Workflows**: Complete notification management flows
- **Cross-tab Navigation**: State persistence and data loading
- **Form Submissions**: Template creation and notification sending
- **Real-time Updates**: Notification status changes

## Future Enhancement Opportunities

### Advanced Features (Not Currently Implemented)
- **Real-time Notifications**: WebSocket integration for live updates
- **Advanced Analytics**: Delivery rates, open rates, engagement metrics
- **Bulk Operations**: Mass notification management
- **Notification Scheduling**: Time-based notification delivery
- **Rich Templates**: HTML email templates with media support
- **Notification History**: Archived notification access

### Performance Optimizations
- **Virtual Scrolling**: For large notification lists
- **Caching**: Notification data caching for faster loads
- **Background Updates**: Periodic data refresh without user interaction
- **Progressive Loading**: Load notification content on demand

The Notifications page provides a comprehensive notification management interface with well-structured component architecture, proper state management, and good separation of concerns. The multi-tab interface effectively organizes different notification management functions while maintaining consistent UX patterns throughout.
