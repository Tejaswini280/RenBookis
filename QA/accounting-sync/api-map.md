# API Map - AccountingSync Page

## Overview
The AccountingSync page provides manual synchronization controls for integrating with external accounting providers. It supports pushing invoices to and pulling payments from accounting systems like Xero. The page maintains a simple activity log and status tracking.

## API Endpoints Used

### Push Invoices Endpoint
**POST /accounting/push/invoices**
- **Purpose**: Push invoice data from RenBooks to external accounting provider
- **Method**: POST
- **Query Parameters**:
  - `provider`: Accounting provider (e.g., "xero")
- **Request Body**: Empty object `{}`
- **Authentication**: Required (via api client)
- **Response Structure**:
  ```json
  {
    "synced": number,
    "provider": string
  }
  ```
- **Usage**: Triggered by "Push Invoices" button click
- **Error Handling**: Generic error logging on failure

### Pull Payments Endpoint
**POST /accounting/pull/payments**
- **Purpose**: Pull payment data from external accounting provider to RenBooks
- **Method**: POST
- **Query Parameters**:
  - `provider`: Accounting provider (e.g., "xero")
- **Request Body**: Empty object `{}`
- **Authentication**: Required (via api client)
- **Response Structure**:
  ```json
  {
    "pulled": number,
    "provider": string
  }
  ```
- **Usage**: Triggered by "Pull Payments" button click
- **Error Handling**: Generic error logging on failure

## Data Flow

### Push Operation Flow
1. User clicks "Push Invoices" button
2. API call made to `/accounting/push/invoices?provider=xero`
3. On success:
   - `lastPush` state updated with current timestamp
   - Success message logged: "Pushed X invoices to provider"
4. On failure:
   - Error message logged: "Push failed"
   - `lastPush` remains unchanged

### Pull Operation Flow
1. User clicks "Pull Payments" button
2. API call made to `/accounting/pull/payments?provider=xero`
3. On success:
   - `lastPull` state updated with current timestamp
   - Success message logged: "Pulled X payments from provider"
4. On failure:
   - Error message logged: "Pull failed"
   - `lastPull` remains unchanged

## State Management

### Component State
- **lastPush**: String timestamp of last successful push ("Never" initially)
- **lastPull**: String timestamp of last successful pull ("Never" initially)
- **log**: Array of activity messages (limited to 100 entries)

### State Updates
- **Timestamps**: Updated only on successful operations
- **Activity Log**: Prepended with new entries, maintains chronological order
- **Persistence**: No persistence - state lost on page refresh

## Error Handling

### Client-Side Error Handling
- **Network Errors**: Caught by try/catch, logged as "Push failed"/"Pull failed"
- **API Errors**: All API errors treated generically
- **User Feedback**: Limited to activity log entries
- **Recovery**: No retry mechanisms or user recovery options

### Error Scenarios
- **Network Failure**: Connection timeout, DNS resolution failure
- **Authentication Error**: Invalid or expired tokens
- **Authorization Error**: Insufficient permissions
- **Provider Error**: External accounting provider issues
- **Data Validation Error**: Invalid data format or business rules

## Security Considerations

### Authentication & Authorization
- **API Client**: Uses authenticated api client with CSRF protection
- **Provider Specification**: Provider passed as query parameter
- **Permission Checks**: Server-side validation required
- **Data Access**: Financial data transmission requires secure connection

### Data Privacy
- **Financial Data**: Invoice and payment data contains sensitive financial information
- **Transmission Security**: HTTPS required for all API calls
- **Audit Trail**: Operations logged for compliance
- **Data Minimization**: Only necessary data transmitted

## Performance Characteristics

### Request Characteristics
- **Frequency**: Manual operations only (user-initiated)
- **Payload Size**: Minimal (empty request bodies)
- **Response Size**: Small (count + provider name)
- **Timeout Expectations**: May take time for large data syncs

### Client Performance
- **Blocking Operations**: No UI blocking during API calls
- **Memory Usage**: Minimal state management
- **Render Performance**: Simple component updates
- **Concurrent Operations**: No protection against concurrent push/pull

## Integration Patterns

### Provider Support
- **Current Implementation**: Xero-specific endpoints
- **Extensibility**: Provider-agnostic design (provider as parameter)
- **Future Providers**: Easy to add new accounting providers
- **Configuration**: Provider selection could be made configurable

### Data Synchronization
- **Directionality**: Separate push/pull operations
- **Conflict Resolution**: Not implemented (manual operations)
- **Idempotency**: Operations may not be idempotent
- **Rollback**: No rollback mechanisms for failed syncs

## Monitoring & Observability

### Activity Logging
- **Client-Side Logging**: All operations logged with timestamps
- **Log Retention**: Maximum 100 entries in memory
- **Log Format**: "Timestamp: Message"
- **Log Persistence**: Lost on page refresh

### Success Metrics
- **Sync Counts**: Number of records synced/pulled
- **Success Rate**: Percentage of successful operations
- **Average Duration**: Time taken for sync operations
- **Error Frequency**: Rate of failed operations

## Testing Considerations

### API Testing
- **Mock Responses**: Need to mock push/pull API responses
- **Error Scenarios**: Test various failure modes
- **Network Conditions**: Test slow networks, timeouts
- **Authentication**: Test auth failure scenarios

### State Testing
- **Initial State**: Verify "Never" defaults
- **State Updates**: Test timestamp and log updates
- **Log Limiting**: Test 100-entry limit behavior
- **Persistence**: Verify state loss on refresh

## Limitations & Future Improvements

### Current Limitations
- **No Loading States**: Users get no feedback during operations
- **Generic Errors**: Limited error information provided
- **No Retry Logic**: Failed operations require manual retry
- **No Auto-sync**: Only manual operations supported
- **Single Provider**: Hardcoded to Xero

### Potential Enhancements
- **Real-time Sync Status**: WebSocket updates during sync
- **Progress Indicators**: Show sync progress for large operations
- **Detailed Error Messages**: Specific error information and troubleshooting
- **Retry Mechanisms**: Automatic retry with exponential backoff
- **Multi-provider Support**: Dynamic provider selection
- **Scheduled Sync**: Automated periodic synchronization
- **Conflict Resolution**: Handle data conflicts during sync
- **Audit Trail**: Detailed logging and reporting

## Compliance Considerations

### Financial Data Handling
- **PCI DSS**: If payment data contains card information
- **SOX Compliance**: Financial reporting requirements
- **Data Retention**: Financial data retention policies
- **Audit Requirements**: Detailed audit trails for financial operations

### API Security
- **OAuth Integration**: Secure authentication with accounting providers
- **Data Encryption**: End-to-end encryption for financial data
- **Access Logging**: Comprehensive access and operation logging
- **Rate Limiting**: Protection against excessive API calls
