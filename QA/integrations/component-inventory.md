# Integrations - Component Inventory

## Overview
The Integrations page provides comprehensive third-party integration management with OAuth connections, API key management, sync monitoring, and health tracking. It features a multi-tab interface with real-time status updates and extensive integration controls.

## Component Hierarchy

```
Integrations (Main Component)
├── Header Section (flex items-center justify-between)
│   ├── Title Section (div)
│   │   ├── H1: "Third-Party Integrations" (text-3xl font-bold)
│   │   └── Description (text-gray-600 dark:text-gray-400 mt-2)
│   └── Action Buttons (flex gap-3)
│       ├── Add Integration Button (Button variant="secondary")
│       │   └── Plus Icon + "Add Integration" text
│       └── Refresh Button (Button primary, with loading state)
│           └── RefreshCw Icon + LoadingSpinner (conditional) + "Refresh" text
├── Main Content Tabs (Tabs defaultValue="connected")
│   ├── TabsList
│   │   ├── Connected Tab ("connected")
│   │   │   └── "Connected ({count})" with dynamic count
│   │   ├── Available Tab ("available")
│   │   │   └── "Available Integrations" static text
│   │   └── Logs Tab ("logs")
│   │       └── "Sync Logs" static text
│   ├── Connected Tab Content (TabsContent value="connected")
│   │   ├── Conditional Rendering
│   │   │   ├── Empty State (integrations.length === 0)
│   │   │   │   ├── Centered Content Card (flex flex-col items-center justify-center py-12)
│   │   │   │   ├── LinkIcon (h-12 w-12 text-gray-400 mb-4)
│   │   │   │   ├── Title: "No Integrations Connected"
│   │   │   │   ├── Description text
│   │   │   │   └── Call-to-Action Button
│   │   │   └── Connected Integrations Grid (grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6)
│   │   │       └── Integration Cards (mapped from integrations array)
│   │   │           ├── Card Container (Card)
│   │   │           │   ├── CardHeader
│   │   │           │   │   └── Header Content (flex items-center justify-between)
│   │   │           │   │       ├── Integration Info (flex items-center gap-3)
│   │   │           │   │       │   ├── Provider Icon (getProviderIcon function)
│   │   │           │   │       │   └── Integration Details (div)
│   │   │           │   │       │       ├── CardTitle (integration.name)
│   │   │           │   │       │       └── Provider Name (text-sm text-gray-600)
│   │   │           │   │       └── Status Badge (getStatusBadge function)
│   │   │           │   └── CardContent
│   │   │           │       └── Integration Metrics (space-y-3)
│   │   │           │           ├── Last Sync Row (flex items-center justify-between text-sm)
│   │   │           │           │   ├── Label: "Last Sync"
│   │   │           │           │   └── Value: formatLastSync(integration.lastSyncAt)
│   │   │           │           ├── Health Metrics (conditional: integration.health)
│   │   │           │           │   ├── Success Rate Row (flex items-center justify-between text-sm)
│   │   │           │           │   │   ├── Label: "Success Rate"
│   │   │           │           │   │   └── Value: colored percentage based on rate
│   │   │           │           ├── Sync Frequency Row (flex items-center justify-between text-sm)
│   │   │           │           │   ├── Label: "Sync Frequency"
│   │   │           │           │   └── Value: formatted hours
│   │   │           │           └── Action Buttons (flex gap-2 pt-2)
│   │   │           │               ├── Sync Button (Button size="sm" variant="secondary")
│   │   │           │               │   └── LoadingSpinner (conditional) + RefreshCw Icon + "Sync"
│   │   │           │               └── Disconnect Button (Button size="sm" variant="danger")
│   │   │           │                   └── Unlink Icon + "Disconnect"
│   ├── Available Tab Content (TabsContent value="available")
│   │   └── Provider Categories (mapped from providersByCategory)
│   │       └── Category Sections (space-y-4)
│   │           ├── Category Title (h3 text-xl font-semibold)
│   │           └── Provider Grid (grid grid-cols-1 md:grid-cols-2 gap-6)
│   │               └── Provider Cards (mapped from categoryProviders)
│   │                   ├── Card Container (Card)
│   │                   │   ├── CardHeader
│   │                   │   │   └── Header Content (flex items-center justify-between)
│   │                   │   │       ├── Provider Info (flex items-center gap-3)
│   │                   │   │       │   ├── Provider Icon (getProviderIcon function)
│   │                   │   │       │   └── Provider Details (div)
│   │                   │   │       │       ├── CardTitle (provider.name)
│   │                   │   │       │       └── Description (text-sm text-gray-600)
│   │                   │   │       └── Connected Badge (conditional: isConnected)
│   │                   │   │           └── Badge variant="success" text="Connected"
│   │                   │   └── CardContent
│   │                   │       └── Provider Features (space-y-3)
│   │                   │           ├── Feature Badges (flex flex-wrap gap-1)
│   │                   │           │   └── Badge components (mapped from provider.features)
│   │                   │           └── Connect Button (Button full width)
│   │                   │               ├── Connected State (CheckCircle icon + "Connected")
│   │                   │               └── Disconnected State (LinkIcon icon + "Connect {name}")
│   └── Logs Tab Content (TabsContent value="logs")
│       └── Sync Activity Card (Card)
│           ├── CardHeader
│           │   └── CardTitle: "Sync Activity" + Activity Icon
│           └── CardContent
│               ├── Empty State (conditional: integrations.length === 0)
│               │   └── Text: "No integrations to show sync logs for."
│               └── Integration Logs (space-y-4, conditional)
│                   └── Integration Log Sections (mapped from integrations)
│                       └── Log Container (border rounded-lg p-4)
│                           ├── Integration Header (flex items-center justify-between mb-3)
│                           │   ├── Integration Name (h4 font-medium)
│                           │   └── Status Badge (getStatusBadge function)
│                           └── Log Entries (conditional: integration.syncLogs.length > 0)
│                               ├── Empty State: "No sync activity yet"
│                               └── Log Entries List (space-y-2)
│                                   └── Log Entry Rows (mapped from integration.syncLogs)
│                                       └── Entry Container (flex items-center justify-between text-sm)
│                                           ├── Status & Operation (flex items-center gap-2)
│                                           │   ├── Status Text (colored based on status)
│                                           │   └── Operation Text (text-gray-600)
│                                           └── Details & Timestamp (text-right)
│                                               ├── Date (toLocaleDateString)
│                                               └── Stats ("{processed} processed, {failed} failed")
└── Connect Integration Modal (Modal, conditional: showConnectModal)
    ├── Modal Title: "Add Integration"
    └── Modal Content (space-y-6)
        └── Provider Categories (mapped from providersByCategory)
            └── Category Sections (div)
                ├── Category Title (h4 font-medium mb-3)
                └── Provider Grid (grid grid-cols-1 md:grid-cols-2 gap-4)
                    └── Provider Cards (div with click handlers)
                        └── Card Container (border rounded-lg p-4)
                            ├── Provider Header (flex items-center gap-3 mb-2)
                            │   ├── Provider Icon
                            │   └── Provider Info (div)
                            │       ├── Provider Name (h5 font-medium)
                            │       └── Description (text-sm text-gray-600)
                            ├── Feature Badges (flex flex-wrap gap-1 mb-3)
                            │   └── Badge components (limited to first 3 features)
                            │       └── Overflow Badge ("+{count} more")
                            └── Connection Status (flex items-center justify-between)
                                ├── Connection Type ("OAuth Connection" or "API Key Required")
                                └── Status Button
                                    ├── Connected: Badge variant="success"
                                    └── Available: Button size="sm" variant="secondary"
```

## UI Component Usage

### Core UI Components
1. **Tabs** (from `../components/ui/Tabs`)
   - Main navigation between Connected, Available, and Logs views
   - Dynamic tab labels with counts

2. **Card** (from `../components/ui/Card`)
   - Integration display cards (connected and available)
   - Empty state containers
   - Sync logs container
   - Modal content sections

3. **Button** (from `../components/ui/Button`)
   - Add Integration button (secondary variant)
   - Refresh button (primary with loading state)
   - Connect buttons (full-width, various states)
   - Sync buttons (small, secondary with loading)
   - Disconnect buttons (small, danger variant)
   - Modal action buttons (small, secondary)

4. **Badge** (from `../components/ui/Badge`)
   - Integration status indicators (Connected, Connecting, etc.)
   - Feature tags for available integrations
   - Connection status in modal

5. **Modal** (from `../components/ui/Modal`)
   - Add Integration modal with large size
   - Provider selection interface

6. **LoadingOverlay** (from `../components/ui/LoadingStates`)
   - Full-page loading state during data refresh

### Lucide React Icons
- **Plus**: Add integration action
- **RefreshCw**: Refresh data action
- **LinkIcon**: Connect integration, empty state
- **Unlink**: Disconnect integration
- **CheckCircle**: Connected status, success states
- **Activity**: Sync logs tab and card
- **Zap**: Generic provider icon placeholder

## Component Props & Configuration

### Integrations Component
- **No external props** (self-contained component)
- **State Management**:
  - `integrations`: Array of `Integration` objects with status and logs
  - `providers`: Array of `Provider` objects with features and categories
  - `loading`: Boolean loading state for refresh operations
  - `showConnectModal`: Boolean modal visibility control
  - `providersByCategory`: Computed object grouping providers by category

### Tabs Configuration
- **Default Tab**: "connected"
- **Dynamic Labels**: Connected tab shows count of connected integrations
- **Tab Values**: "connected", "available", "logs"

### Card Configurations
- **Integration Cards**: Consistent layout with status, metrics, and actions
- **Provider Cards**: Feature showcase with connection status
- **Empty States**: Centered content with icons and call-to-actions

### Modal Configuration
- **Size**: "lg" for spacious provider selection
- **Title**: "Add Integration"
- **Content**: Categorized provider grid with interactive cards

## Component Dependencies

### External Libraries
- **React**: Core framework with hooks and state management
- **Lucide React**: Icon library (9 icons used)

### Internal Components
- **Card**: Layout containers for content organization
- **Button**: Interactive elements with various states
- **Badge**: Status and feature indicators
- **Modal**: Dialog containers for complex interactions
- **Tabs**: Navigation system for content organization
- **LoadingOverlay**: Loading state management

### Utility Functions
- **useNotifications**: Toast notification system
- **api**: HTTP client for backend communication
- **formatLastSync**: Time formatting utility
- **getStatusBadge**: Status badge generator
- **getProviderIcon**: Provider icon selector

## Data Flow & State Management

### State Variables
1. **integrations** (`Integration[]`)
   - Fetched from `/integrations` API
   - Contains connection status, sync logs, and health metrics
   - Powers connected integrations display and sync logs

2. **providers** (`Provider[]`)
   - Fetched from `/integrations/providers` API
   - Categorized by provider.category
   - Powers available integrations catalog

3. **loading** (`boolean`)
   - Controls refresh button loading state
   - Triggered by manual refresh operations

4. **showConnectModal** (`boolean`)
   - Controls Add Integration modal visibility
   - Toggled by Add Integration button

5. **providersByCategory** (computed)
   - Derived from providers array
   - Groups providers by category for display organization

### Event Handlers
1. **loadData**: Fetches integrations and providers data
2. **handleConnect**: Initiates OAuth flow for provider connection
3. **handleSync**: Triggers manual sync for specific integration
4. **handleDisconnect**: Removes integration connection with confirmation

## Component Interactions

### User Actions to State Changes
- **Add Integration**: Button click → Modal open → Provider selection → OAuth redirect
- **Refresh Data**: Button click → Loading state → API calls → State updates
- **Connect Provider**: Modal card click → OAuth initiation → External redirect
- **Sync Integration**: Button click → API call → Success notification → Delayed data refresh
- **Disconnect Integration**: Button click → Confirmation dialog → API call → Success notification → Data refresh

### State to UI Updates
- **Integrations Array**: Length check → Show/hide empty states
- **Providers Array**: Category grouping → Dynamic modal content
- **Loading State**: Boolean → Button loading indicators
- **Modal State**: Boolean → Modal visibility
- **Connection Status**: Computed from integrations → Button states and badges

## Performance Considerations

### Rendering Optimizations
- **Computed Categorization**: providersByCategory computed once on data load
- **Conditional Rendering**: Empty states and loading states prevent unnecessary renders
- **Efficient Mapping**: Direct array mapping for integration and provider lists
- **Memoization**: No explicit memoization (moderate component complexity)

### Data Management
- **Parallel Loading**: Integrations and providers loaded simultaneously
- **Incremental Updates**: Manual refresh for data synchronization
- **State Consistency**: Single loadData function for all data refresh
- **Error Recovery**: Graceful error handling with user notifications

### Memory Management
- **State Cleanup**: Automatic cleanup on component unmount
- **Data Persistence**: No local storage (fresh data on each load)
- **Efficient Updates**: Targeted state updates for performance

## Accessibility Features

### Keyboard Navigation
- **Tab Order**: Logical flow through interactive elements
- **Modal Focus**: Focus management in connection modal
- **Button Activation**: Enter/Space key support for all buttons
- **Card Navigation**: Arrow key navigation through provider selections

### Screen Reader Support
- **Semantic Structure**: Proper heading hierarchy and sectioning
- **ARIA Labels**: Descriptive labels for status indicators and actions
- **Dynamic Content**: Announced status changes and loading states
- **Table Structure**: Accessible data presentation in logs

### Visual Accessibility
- **Color Contrast**: High contrast ratios for text and status indicators
- **Status Colors**: Color-coded badges with text alternatives
- **Focus Indicators**: Visible focus outlines on interactive elements
- **Text Alternatives**: Icon descriptions and status text

## Error Handling

### API Error Scenarios
- **Network Failures**: Toast notifications with retry options
- **OAuth Failures**: Clear error messages for connection issues
- **Sync Failures**: Specific error messages for sync operations
- **Permission Errors**: Access denied messaging

### User Input Validation
- **Confirmation Dialogs**: Disconnect operations require confirmation
- **OAuth Redirects**: Secure external link handling
- **State Validation**: Connection status prevents duplicate connections

### Graceful Degradation
- **Missing Data**: Fallback displays for incomplete integration data
- **API Unavailable**: Cached data display with refresh options
- **Partial Failures**: Continue operation with error logging
- **Loading States**: Clear feedback during asynchronous operations

## Theme Support

### Light Theme Classes
- **Cards**: `bg-white` backgrounds
- **Text**: `text-gray-900`, `text-gray-600`, `text-gray-500`
- **Borders**: `border-gray-200`, `border-green-200`
- **Status Colors**: Theme-aware color schemes

### Dark Theme Classes
- **Cards**: `dark:bg-slate-900`, `dark:bg-slate-800`
- **Text**: `dark:text-white`, `dark:text-gray-400`, `dark:text-gray-300`
- **Borders**: `dark:border-gray-700`, `dark:border-green-800`
- **Backgrounds**: `dark:bg-green-900/20` for connected states

### Theme-Specific Elements
- **Success Rates**: Color-coded based on theme (green/yellow/red)
- **Modal Backgrounds**: Theme-appropriate modal styling
- **Badge Variants**: Consistent status indication across themes
- **Loading States**: Theme-aware loading indicators

## Testing Integration Points

### Unit Testing
- **Component Logic**: State management and data categorization
- **Event Handlers**: Connection, sync, and disconnect operations
- **Utility Functions**: Status formatting and icon selection
- **Conditional Rendering**: Permission-based feature visibility

### Integration Testing
- **API Integration**: Data loading and mutation operations
- **OAuth Flow**: External connection handling
- **Modal Interactions**: Provider selection and connection initiation
- **Notification System**: Success and error message delivery

### E2E Testing
- **Complete Workflows**: Integration connection, sync, and management
- **Cross-Tab Navigation**: Content switching and state consistency
- **Real-time Updates**: Sync status changes and log updates
- **Error Recovery**: Failed operations and recovery paths
