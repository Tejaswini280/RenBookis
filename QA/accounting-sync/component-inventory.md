# Component Inventory - AccountingSync Page

## Overview
The AccountingSync page provides a simple interface for synchronizing invoices and payments with external accounting providers (like Xero). It displays sync status, allows manual push/pull operations, and shows an activity log.

## UI Components Used

### Core Components
- **Card**: Container for status display and activity log (from `../components/ui/Card`)
- **Button**: Primary action buttons for push/pull operations (from `../components/ui/Button`)

### Layout Components
- **div**: Standard HTML div elements for layout structure
- **Grid System**: CSS Grid (`grid grid-cols-1 sm:grid-cols-2`) for responsive status cards

## Component Hierarchy

```
AccountingSync (FC)
├── Header Section
│   ├── Title & Description
│   └── Action Buttons (Push/Pull)
├── Status Cards Grid (2 cards)
│   ├── Last Push Card
│   └── Last Pull Card
└── Activity Log Card
    └── Log Entries List (or empty state)
```

## Data Dependencies

### State Management
- **lastPush**: String state for last push timestamp
- **lastPull**: String state for last pull timestamp
- **log**: Array of log entries (limited to 100 entries)

### API Integration
- **api**: Custom API client for HTTP requests
- **Push Endpoint**: `POST /accounting/push/invoices?provider=xero`
- **Pull Endpoint**: `POST /accounting/pull/payments?provider=xero`

## Component Interactions

### User Interactions
1. **Push Invoices Button**: Triggers push operation, updates log and timestamp
2. **Pull Payments Button**: Triggers pull operation, updates log and timestamp
3. **Automatic Logging**: All operations are logged with timestamps

### Data Flow
1. Component mounts → Initial state set to "Never"
2. User clicks button → API call made
3. Success: Log updated, timestamp updated
4. Error: Error logged (basic error handling)

## Styling & Theming

### CSS Classes Used
- **Layout**: `space-y-6`, `grid`, `gap-4`, `flex`, `justify-between`
- **Colors**: Status-specific colors (`bg-blue-50`, `bg-green-50`)
- **Typography**: `text-2xl`, `font-bold`, `text-sm`, `text-lg`
- **Responsive**: `grid-cols-1 sm:grid-cols-2`
- **Dark Mode**: `dark:text-gray-100`, `dark:bg-slate-800`

### Theme Integration
- Supports light/dark themes through conditional classes
- Status cards use theme-aware background colors

## Performance Considerations

### Optimization Features
- **Log Limiting**: Activity log limited to 100 entries using `.slice(0, 100)`
- **Simple State**: Minimal state management, no complex computations
- **Direct API Calls**: No caching or complex data processing

### Performance Characteristics
- **Lightweight**: Simple component with minimal DOM elements
- **Fast Rendering**: No heavy computations or large datasets
- **Efficient Updates**: State updates are localized and fast

## Error Handling

### Current Implementation
- Basic try/catch blocks around API calls
- Error messages logged to activity log
- No user-facing error notifications beyond log entries

### Limitations
- No retry mechanisms
- No detailed error information
- No loading states during operations

## Security Considerations

### API Security
- API calls use authenticated client
- Provider specified in query parameters (`provider=xero`)
- No sensitive data exposed in component state

### Data Privacy
- Sync operations handle financial data
- Activity log shows operation summaries only
- No sensitive payment details stored in component

## Testing Considerations

### Testable Elements
- Button click handlers
- API call responses
- State updates
- Log management
- Error scenarios

### Mock Requirements
- API response mocking for push/pull operations
- Error response simulation
- State verification after operations

## Maintenance Notes

### Code Quality
- Simple, readable component structure
- Clear separation of concerns
- Consistent naming conventions

### Potential Improvements
- Add loading states
- Implement retry logic
- Add more detailed error handling
- Consider real-time sync status updates
