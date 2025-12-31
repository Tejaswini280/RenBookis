# Bank Feeds - API Map

## Overview
The Bank Feeds page integrates with multiple backend services for transaction management, reconciliation, and rule processing.

## API Endpoints

### 1. Transaction Management

#### GET `/bank/transactions`
**Purpose**: Retrieve paginated bank transactions with optional status filtering

**Method**: GET
**Authentication**: Required
**Parameters**:
- `status` (query): Filter by transaction status ('Unreconciled', 'Matched', or empty for all)
- `page` (query): Page number for pagination (default: 1)
- `limit` (query): Number of items per page (hardcoded: 50)

**Request Example**:
```
GET /bank/transactions?status=Unreconciled&page=1&limit=50
```

**Response Structure**:
```json
{
  "transactions": [
    {
      "id": "string",
      "date": "string (ISO date)",
      "description": "string",
      "amount": "number",
      "currency": "string",
      "merchant": "string (optional)",
      "account": "string (optional)",
      "status": "string",
      "matchedExpenseId": "string | null"
    }
  ],
  "pagination": {
    "total": "number",
    "page": "number",
    "limit": "number"
  }
}
```

**Error Responses**:
- `401`: Unauthorized
- `403`: Forbidden
- `500`: Internal server error

#### POST `/bank/import`
**Purpose**: Upload and import CSV file containing bank transactions

**Method**: POST
**Authentication**: Required
**Content-Type**: multipart/form-data
**Body**: File upload with CSV data

**Request Example**:
```
POST /bank/import
Content-Type: multipart/form-data
Body: file=<CSV_FILE>
```

**Response Structure**:
```json
{
  "success": true,
  "imported": 150,
  "duplicates": 5,
  "errors": 0
}
```

**Error Responses**:
- `400`: Invalid file format or malformed CSV
- `401`: Unauthorized
- `413`: File too large
- `415`: Unsupported file type (not CSV)
- `500`: Processing error

### 2. Reconciliation Services

#### GET `/reconcile/suggest/{transactionId}`
**Purpose**: Get expense suggestions for transaction matching

**Method**: GET
**Authentication**: Required
**Parameters**:
- `transactionId` (path): Bank transaction ID to find matches for

**Request Example**:
```
GET /reconcile/suggest/txn_123456789
```

**Response Structure**:
```json
[
  {
    "id": "string (expense ID)",
    "description": "string",
    "amount": "number",
    "date": "string",
    "confidence": "number (0-1)",
    "matchReason": "string"
  }
]
```

**Error Responses**:
- `401`: Unauthorized
- `404`: Transaction not found
- `500`: Matching service error

#### POST `/reconcile/match`
**Purpose**: Match a bank transaction to an expense

**Method**: POST
**Authentication**: Required
**Content-Type**: application/json

**Request Body**:
```json
{
  "transactionId": "string",
  "expenseId": "string"
}
```

**Response Structure**:
```json
{
  "success": true,
  "matchId": "string",
  "updatedTransaction": {
    "id": "string",
    "status": "Matched",
    "matchedExpenseId": "string"
  }
}
```

**Error Responses**:
- `400`: Invalid request data
- `401`: Unauthorized
- `404`: Transaction or expense not found
- `409`: Transaction already matched
- `500`: Matching error

#### POST `/reconcile/unmatch`
**Purpose**: Remove matching between a bank transaction and expense

**Method**: POST
**Authentication**: Required
**Content-Type**: application/json

**Request Body**:
```json
{
  "transactionId": "string"
}
```

**Response Structure**:
```json
{
  "success": true,
  "updatedTransaction": {
    "id": "string",
    "status": "Unreconciled",
    "matchedExpenseId": null
  }
}
```

**Error Responses**:
- `400`: Invalid request data
- `401`: Unauthorized
- `404`: Transaction not found
- `409`: Transaction not currently matched
- `500`: Unmatching error

### 3. Rule Management

#### GET `/bank/rules`
**Purpose**: Retrieve all bank transaction matching rules

**Method**: GET
**Authentication**: Required
**Parameters**: None

**Request Example**:
```
GET /bank/rules
```

**Response Structure**:
```json
[
  {
    "id": "string",
    "priority": "number",
    "matchText": "string (regex or pattern)",
    "category": "string (optional)",
    "projectId": "string (optional)"
  }
]
```

**Error Responses**:
- `401`: Unauthorized
- `500`: Database error

## API Integration Patterns

### Authentication
- All endpoints require authentication
- Uses custom `api` client with automatic token handling
- CSRF protection included in POST requests

### Error Handling
- Consistent error response format
- HTTP status codes for different error types
- User-friendly error messages via alert()

### Loading States
- `isLoading` state managed during API calls
- UI feedback during long-running operations
- Sequential API calls (no parallel processing beyond what's implemented)

### Data Synchronization
- Manual refresh capability via "Refresh" button
- Automatic reload after successful mutations
- No real-time updates (static data approach)

## Data Flow Architecture

### Initial Load Sequence
1. Component mounts
2. `load()` function called
3. Parallel API calls:
   - `GET /bank/transactions` (with current filters)
   - `GET /bank/rules`
4. State updates with response data
5. Loading state cleared

### Upload Flow
1. User clicks "Upload CSV" button
2. File input triggered
3. User selects CSV file
4. Client validation (file extension)
5. `POST /bank/import` with file data
6. Success: Alert + reload data
7. Error: Alert with failure message

### Reconciliation Flow
1. User clicks "Match" on unreconciled transaction
2. `GET /reconcile/suggest/{transactionId}` called
3. If suggestions exist, use first suggestion
4. `POST /reconcile/match` with transactionId and expenseId
5. Success: Reload all data
6. Error: Alert with failure message

### Filter Changes
1. User changes status filter
2. `status` state updated
3. useEffect triggers `load()` function
4. Fresh data fetched with new filter
5. UI updates with filtered results

### Pagination Flow
1. User clicks Next/Previous
2. `page` state updated
3. useEffect triggers `load()` function
4. New page of data fetched
5. UI updates with new page data

## Performance Considerations

### API Call Optimization
- Pagination limits data transfer (50 items per page)
- Parallel loading of transactions and rules
- No caching implemented (fresh data on each load)

### Error Recovery
- Graceful degradation on API failures
- User feedback via alerts
- State consistency maintained on errors

### Rate Limiting
- No explicit rate limiting handling
- Sequential operations prevent overwhelming backend
- Manual refresh gives user control over request frequency

## Security Considerations

### Data Protection
- Authentication required for all endpoints
- HTTPS assumed for all communications
- CSRF protection on state-changing operations

### Input Validation
- Client-side file type validation
- Server-side validation assumed
- Safe parameter encoding for query strings

### Error Information Disclosure
- Generic error messages prevent information leakage
- No sensitive data in error responses
- Failed operations don't expose system details

## Testing API Contracts

### Unit Testing
- Mock API responses for component testing
- Error scenario simulation
- Loading state verification

### Integration Testing
- End-to-end API workflows
- Authentication flow validation
- Error handling verification

### Performance Testing
- API response time monitoring
- Pagination efficiency validation
- Concurrent user scenario testing

## Future API Enhancements

### Potential Additions
- Real-time transaction updates via WebSocket
- Bulk reconciliation operations
- Advanced filtering options
- Transaction categorization rules management
- Reconciliation history and audit trails

### API Versioning
- Current endpoints lack version prefixes
- Consider `/v1/bank/transactions` pattern for future compatibility
- Backward compatibility planning needed for breaking changes
