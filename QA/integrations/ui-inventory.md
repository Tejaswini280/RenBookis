# Integrations - UI Inventory & Interactions

## Page Structure

### Layout Hierarchy
```
Integrations Page
├── Header Section (flex items-center justify-between)
│   ├── Title Section (div)
│   │   ├── H1: "Third-Party Integrations" (text-3xl font-bold text-gray-900 dark:text-white)
│   │   └── Description (text-gray-600 dark:text-gray-400 mt-2)
│   │       └── "Connect with accounting software, payment processors, and other business tools"
│   └── Action Buttons (flex gap-3)
│       ├── Add Integration Button (Button variant="secondary")
│       │   └── Plus Icon + "Add Integration" text
│       └── Refresh Button (Button primary)
│           └── RefreshCw Icon + LoadingSpinner (conditional) + "Refresh" text
├── Main Content Tabs (Tabs defaultValue="connected" className="space-y-6")
│   ├── Tab Navigation (TabsList)
│   │   ├── Connected Tab (TabsTrigger value="connected")
│   │   │   └── "Connected ({connectedCount})" with dynamic count
│   │   ├── Available Tab (TabsTrigger value="available")
│   │   │   └── "Available Integrations" static text
│   │   └── Logs Tab (TabsTrigger value="logs")
│   │       └── "Sync Logs" static text
│   ├── Connected Tab Content (TabsContent value="connected")
│   │   ├── Conditional Rendering
│   │   │   ├── Empty State (integrations.length === 0)
│   │   │   │   ├── Empty Card (Card > CardContent flex flex-col items-center justify-center py-12)
│   │   │   │   ├── LinkIcon (h-12 w-12 text-gray-400 mb-4)
│   │   │   │   ├── Title: "No Integrations Connected" (text-lg font-medium)
│   │   │   │   ├── Description (text-gray-600 text-center mb-6)
│   │   │   │   └── CTA Button: "Connect Your First Integration"
│   │   │   └── Connected Grid (grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6)
│   │   │       └── Integration Cards (Card components)
│   │   │           ├── CardHeader (flex items-center justify-between)
│   │   │           │   ├── Integration Info (flex items-center gap-3)
│   │   │           │   │   ├── Provider Icon (Zap icon h-6 w-6)
│   │   │           │   │   └── Details (div)
│   │   │           │   │       ├── CardTitle: integration.name (text-lg)
│   │   │           │   │       └── Provider Name: integration.provider (text-sm text-gray-600)
│   │   │           │   └── Status Badge (getStatusBadge result)
│   │   │           │       ├── Connected: Badge variant="success" text="Connected"
│   │   │           │       ├── Connecting: Badge variant="warning" text="Connecting..."
│   │   │           │       ├── Error: Badge variant="danger" text="Error"
│   │   │           │       ├── Syncing: Badge variant="warning" text="Syncing"
│   │   │           │       └── Disconnected: Badge variant="secondary" text="Disconnected"
│   │   │           └── CardContent (space-y-3)
│   │   │               ├── Last Sync Row (flex items-center justify-between text-sm)
│   │   │               │   ├── Label: "Last Sync" (text-gray-600)
│   │   │               │   └── Value: formatLastSync(integration.lastSyncAt)
│   │   │               │       └── Formats: "Recently", "{X}h ago", "{X}d ago", or full date
│   │   │               ├── Health Section (conditional: integration.health exists)
│   │   │               │   └── Success Rate Row (flex items-center justify-between text-sm)
│   │   │               │       ├── Label: "Success Rate" (text-gray-600)
│   │   │               │       └── Value: integration.health.successRate + "%"
│   │   │               │           └── Color: green (>=90%), yellow (>=70%), red (<70%)
│   │   │               ├── Frequency Row (flex items-center justify-between text-sm)
│   │   │               │   ├── Label: "Sync Frequency" (text-gray-600)
│   │   │               │   └── Value: "{hours}h" from syncFrequency calculation
│   │   │               └── Action Buttons (flex gap-2 pt-2)
│   │   │                   ├── Sync Button (Button size="sm" variant="secondary" flex-1)
│   │   │                   │   └── Content: LoadingSpinner (conditional) + RefreshCw icon + "Sync"
│   │   │                   │   └── Disabled when status === 'Syncing'
│   │   │                   └── Disconnect Button (Button size="sm" variant="danger" flex-1)
│   │   │                       └── Content: Unlink icon + "Disconnect"
│   ├── Available Tab Content (TabsContent value="available")
│   │   └── Category Sections (mapped from providersByCategory object entries)
│   │       └── Category Container (space-y-4)
│   │           ├── Category Title (h3 text-xl font-semibold text-gray-900 dark:text-white)
│   │           └── Provider Grid (grid grid-cols-1 md:grid-cols-2 gap-6)
│   │               └── Provider Cards (Card components)
│   │                   ├── CardHeader (flex items-center justify-between)
│   │                   │   ├── Provider Info (flex items-center gap-3)
│   │                   │   │   ├── Provider Icon (Zap icon h-6 w-6)
│   │                   │   │   └── Details (div)
│   │                   │   │       ├── CardTitle: provider.name (text-lg)
│   │                   │   │       └── Description: provider.description (text-sm text-gray-600)
│   │                   │   └── Connected Badge (conditional: isConnected)
│   │                   │       └── Badge variant="success" text="Connected"
│   │                   └── CardContent (space-y-3)
│   │                       ├── Feature Badges (flex flex-wrap gap-1)
│   │                       │   └── Badge components (mapped from provider.features)
│   │                       │       └── Badge variant="secondary" className="text-xs"
│   │                       └── Connect Button (Button w-full)
│   │                           ├── Connected State (disabled=true)
│   │                           │   └── CheckCircle icon + "Connected" text
│   │                           └── Available State
│   │                               └── LinkIcon icon + "Connect {provider.name}" text
│   └── Logs Tab Content (TabsContent value="logs")
│       └── Activity Card (Card)
│           ├── CardHeader
│           │   └── CardTitle: "Sync Activity" + Activity icon (h-5 w-5)
│           └── CardContent
│               ├── Empty State (conditional: integrations.length === 0)
│               │   └── Text: "No integrations to show sync logs for." (text-center py-8 text-gray-500)
│               └── Integration Logs (space-y-4, conditional)
│                   └── Integration Sections (mapped from integrations array)
│                       └── Log Container (border rounded-lg p-4)
│                           ├── Section Header (flex items-center justify-between mb-3)
│                           │   ├── Integration Name (h4 font-medium)
│                           │   └── Status Badge (getStatusBadge result)
│                           └── Log Entries (conditional: integration.syncLogs.length > 0)
│                               ├── Empty State: "No sync activity yet" (text-sm text-gray-500)
│                               └── Entries List (space-y-2)
│                                   └── Log Entry Rows (mapped from integration.syncLogs)
│                                       └── Entry Container (flex items-center justify-between text-sm)
│                                           ├── Status Section (flex items-center gap-2)
│                                           │   ├── Status Text (colored based on status)
│                                           │   │   ├── "Completed": text-green-600
│                                           │   │   ├── "Failed": text-red-600
│                                           │   │   └── Default: text-yellow-600
│                                           │   └── Operation Text (text-gray-600)
│                                           └── Details Section (text-right)
│                                               ├── Date: log.startedAt.toLocaleDateString()
│                                               └── Stats: "{recordsProcessed} processed, {recordsFailed} failed"
│                                                   └── (text-xs text-gray-500)
└── Connect Integration Modal (Modal isOpen={showConnectModal} size="lg")
    ├── Modal Title: "Add Integration"
    └── Modal Content (space-y-6)
        └── Category Sections (mapped from providersByCategory)
            └── Category Container (div)
                ├── Category Title (h4 font-medium text-gray-900 dark:text-white mb-3)
                └── Provider Grid (grid grid-cols-1 md:grid-cols-2 gap-4)
                    └── Provider Cards (div with click handlers)
                        └── Card Container (border rounded-lg p-4)
                            ├── Card Header (flex items-center gap-3 mb-2)
                            │   ├── Provider Icon (Zap h-6 w-6)
                            │   └── Provider Details (div)
                            │       ├── Name (h5 font-medium)
                            │       └── Description (text-sm text-gray-600)
                            ├── Feature Badges (flex flex-wrap gap-1 mb-3)
                            │   └── Limited Badges (first 3 features + overflow)
                            │       └── Badge variant="secondary" className="text-xs"
                            └── Connection Footer (flex items-center justify-between)
                                ├── Connection Type (text-sm text-gray-600)
                                │   └── "OAuth Connection" or "API Key Required"
                                └── Action Button
                                    ├── Connected: Badge variant="success" text="Connected"
                                    └── Available: Button size="sm" variant="secondary" text="Connect"
```

## UI Elements Inventory

### 1. Header Section Elements

#### Page Title (H1)
- **Element**: `<h1 className="text-3xl font-bold text-gray-900 dark:text-white">`
- **Content**: "Third-Party Integrations"
- **Purpose**: Main page heading

#### Page Description
- **Element**: `<p className="text-gray-600 dark:text-gray-400 mt-2">`
- **Content**: "Connect with accounting software, payment processors, and other business tools"
- **Purpose**: Page subtitle and value proposition

#### Add Integration Button
- **Element**: `<Button variant="secondary" onClick={...} className="flex items-center gap-2">`
- **Content**: `<Plus className="h-4 w-4" /> Add Integration`
- **Interaction**: Opens connect integration modal
- **Purpose**: Initiate new integration setup

#### Refresh Button
- **Element**: `<Button onClick={loadData} disabled={loading}>`
- **Content**: Conditional rendering with LoadingSpinner
- **Interaction**: Manually refresh all integration data
- **Purpose**: Data synchronization

### 2. Tab Navigation Elements

#### Tabs Container
- **Element**: `<Tabs defaultValue="connected" className="space-y-6">`
- **Purpose**: Content organization and navigation

#### Connected Tab
- **Element**: `<TabsTrigger value="connected">`
- **Content**: `Connected (${connectedIntegrations.length})`
- **Dynamic**: Count updates based on connected integrations
- **Purpose**: Show active integrations

#### Available Tab
- **Element**: `<TabsTrigger value="available">`
- **Content**: "Available Integrations"
- **Purpose**: Browse integration catalog

#### Logs Tab
- **Element**: `<TabsTrigger value="logs">`
- **Content**: "Sync Logs"
- **Purpose**: View synchronization activity

### 3. Connected Integrations Elements

#### Empty State Card
- **Condition**: `integrations.length === 0`
- **Layout**: Centered content with icon and messaging
- **CTA**: Button linking to add integration modal

#### Integration Cards
- **Layout**: 3-column responsive grid
- **Content**: Status, metrics, and action buttons
- **Interactive**: Sync and disconnect operations

#### Status Badges
- **Variants**: success, warning, danger, secondary
- **Colors**: Theme-aware status indication
- **Purpose**: Visual status representation

#### Action Buttons
- **Sync**: Secondary button with loading state
- **Disconnect**: Danger button with confirmation

### 4. Available Integrations Elements

#### Category Sections
- **Dynamic**: Generated from provider categories
- **Layout**: Titled sections with provider grids
- **Purpose**: Organized integration catalog

#### Provider Cards
- **Content**: Features, descriptions, connection status
- **Interactive**: Click to connect (if not connected)
- **Visual States**: Connected vs available styling

#### Feature Badges
- **Display**: First 3 features + overflow indicator
- **Purpose**: Highlight integration capabilities

### 5. Sync Logs Elements

#### Activity Card
- **Structure**: Integration sections with log entries
- **Content**: Sync operation history and status
- **Organization**: Per-integration activity logs

#### Log Entries
- **Format**: Status, operation, date, and statistics
- **Color Coding**: Status-based text coloring
- **Purpose**: Detailed sync activity tracking

### 6. Modal Elements

#### Connect Integration Modal
- **Size**: Large (lg) for spacious layout
- **Content**: Categorized provider selection
- **Interactive**: Clickable provider cards

#### Provider Selection Cards
- **Visual States**: Connected (disabled) vs available
- **Information**: Features, connection type, status
- **Actions**: Connect buttons for available providers

## User Interactions

### Primary Interactions

#### 1. Tab Navigation
- **Trigger**: Click on tab headers
- **Process**:
  1. Update active tab state
  2. Show corresponding tab content
  3. Maintain scroll position

#### 2. Add Integration
- **Trigger**: Click "Add Integration" button
- **Process**:
  1. Open connect integration modal
  2. Display categorized provider list
  3. User selects provider to connect

#### 3. Connect Provider
- **Trigger**: Click on available provider card
- **Process**:
  1. API call to `/integrations/connect`
  2. Receive OAuth authorization URL
  3. Redirect to external OAuth flow
  4. Handle callback and complete connection

#### 4. Sync Integration
- **Trigger**: Click "Sync" button on connected integration
- **Process**:
  1. API call to `/integrations/{id}/sync`
  2. Show loading state on button
  3. Display success/error notification
  4. Auto-refresh data after delay

#### 5. Disconnect Integration
- **Trigger**: Click "Disconnect" button
- **Process**:
  1. Show browser confirmation dialog
  2. If confirmed: API call to delete integration
  3. Display success notification
  4. Refresh integration list

#### 6. Manual Refresh
- **Trigger**: Click "Refresh" button
- **Process**:
  1. Show loading state
  2. Parallel API calls for integrations and providers
  3. Update all state with fresh data
  4. Clear loading state

### Secondary Interactions

#### Status Updates
- **Real-time**: Status changes reflected in UI
- **Visual Feedback**: Badge color and text updates
- **Notifications**: Toast messages for operations

#### Data Filtering
- **Connected Count**: Dynamic tab label updates
- **Category Grouping**: Automatic provider organization
- **Status Filtering**: Visual status indicators

#### Error Handling
- **API Failures**: Toast error notifications
- **OAuth Errors**: Clear error messaging
- **Network Issues**: Graceful failure handling

## Responsive Design

### Breakpoint Behavior

#### Mobile (default)
- **Header**: Stacked layout with wrapped buttons
- **Cards**: Single column layout
- **Modal**: Full-screen modal experience
- **Tabs**: Full-width tab navigation

#### Medium (md:)
- **Cards**: 2-column layouts
- **Modal**: 2-column provider grid
- **Content**: Improved spacing and layout

#### Large (lg:)
- **Cards**: 3-column integration grid
- **Content**: Maximum width utilization

### Mobile Optimizations
- **Touch Targets**: Adequate button and card sizes
- **Text Scaling**: Readable font sizes
- **Navigation**: Easy tab switching

## Accessibility Considerations

### Keyboard Navigation
- **Tab Order**: Logical flow through interactive elements
- **Modal Focus**: Focus trapped in connect modal
- **Button Activation**: Enter/Space key support
- **Card Navigation**: Arrow key navigation support

### Screen Reader Support
- **Semantic Structure**: Proper headings and sections
- **ARIA Labels**: Status and action descriptions
- **Dynamic Content**: Status change announcements
- **Table Data**: Accessible log entry presentation

### Visual Accessibility
- **Color Contrast**: High contrast status indicators
- **Status Colors**: Color with text alternatives
- **Focus Indicators**: Visible focus outlines
- **Text Alternatives**: Icon and status descriptions

## Theme Support

### Light Theme
- **Cards**: White backgrounds
- **Text**: Gray color schemes
- **Borders**: Gray borders
- **Status Colors**: Standard color palette

### Dark Theme
- **Cards**: Dark slate backgrounds
- **Text**: Light gray schemes
- **Borders**: Dark borders
- **Connected States**: Dark green backgrounds

### Theme Transitions
- **Smooth Changes**: Consistent theme application
- **Status Colors**: Theme-aware status indication
- **Interactive States**: Proper hover and focus states

## Performance Considerations

### Rendering Performance
- **Conditional Rendering**: Empty states and loading prevention
- **Efficient Mapping**: Direct array rendering
- **Category Computation**: Pre-computed provider grouping
- **State Updates**: Targeted re-renders

### Data Loading Strategy
- **Parallel Requests**: Integrations and providers together
- **Manual Refresh**: User-controlled data updates
- **Incremental Loading**: All data loaded at once

### Memory Management
- **State Cleanup**: Automatic unmount cleanup
- **Data Persistence**: Fresh data on each load
- **Efficient Updates**: Minimal state changes

## Error Handling & Edge Cases

### Data Edge Cases
- **Missing Providers**: Empty available integrations tab
- **Failed Syncs**: Error status with retry options
- **Partial Data**: Graceful handling of incomplete records
- **Connection Failures**: Clear error states and recovery

### User Experience Edge Cases
- **Duplicate Connections**: Prevention of multiple same-provider connections
- **OAuth Timeouts**: Handling expired authorization flows
- **Rate Limiting**: API rate limit handling
- **Network Instability**: Offline operation considerations

## Future UI Enhancements

### Planned Features
- **Bulk Operations**: Multi-integration sync/disconnect
- **Advanced Filtering**: Status and category filters
- **Real-time Updates**: WebSocket sync status updates
- **Integration Testing**: Test connection workflows
- **Usage Analytics**: Integration usage metrics
- **Custom Configurations**: Per-integration settings
- **Webhook Management**: Event subscription management
- **API Key Management**: Secure credential handling

### UI Improvements
- **Skeleton Loading**: Better loading state UX
- **Progress Indicators**: Sync operation progress
- **Detailed Logs**: Expandable log entry details
- **Search Functionality**: Provider and integration search
- **Drag & Drop**: Integration reordering
- **Context Menus**: Right-click actions
- **Keyboard Shortcuts**: Efficiency features
- **Export Capabilities**: Configuration export
