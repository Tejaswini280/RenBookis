# Bank Integration - API Map

## Overview
The Bank Integration feature provides comprehensive API integration for bank account management, transaction processing, and automated reconciliation workflows.

## API Endpoints

### 1. Account Management

#### GET `/bank/accounts`
**Purpose**: Retrieve all connected bank accounts for the current company

**Method**: GET
**Authentication**: Required (company-scoped)
**Parameters**: None (company ID from auth context)

**Request Example**:
```
GET /bank/accounts
Authorization: Bearer <token>
```

**Response Structure**:
```json
[
  {
    "id": "string",
    "name": "string",
    "accountType": "checking|savings|credit_card|investment",
    "institutionName": "string",
    "accountNumber": "string (optional, masked)",
    "balance": "number (optional)",
    "currency": "string",
    "lastSyncAt": "string (ISO date) | null",
    "isActive": "boolean",
    "_count": {
      "transactions": "number"
    },
    "transactions": [
      {
        "id": "string",
        "date": "string",
        "description": "string",
        "amount": "number",
        "status": "string"
      }
    ]
  }
]
```

**Error Responses**:
- `401`: Unauthorized
- `403`: Insufficient permissions
- `500`: Database error

#### POST `/bank/accounts`
**Purpose**: Connect a new bank account

**Method**: POST
**Authentication**: Required
**Content-Type**: application/json

**Request Body**:
```json
{
  "name": "string",
  "accountType": "checking|savings|credit_card|investment",
  "institutionName": "string",
  "accountNumber": "string (optional)"
}
```

**Response Structure**:
```json
{
  "id": "string",
  "name": "string",
  "accountType": "string",
  "institutionName": "string",
  "accountNumber": "string (optional, masked)",
  "currency": "string (default: USD)",
  "isActive": true,
  "createdAt": "string (ISO date)"
}
```

**Validation Rules**:
- `name`: Required, 1-100 characters
- `accountType`: Required, enum validation
- `institutionName`: Required, 1-100 characters
- `accountNumber`: Optional, masked in response

**Error Responses**:
- `400`: Validation error
- `401`: Unauthorized
- `409`: Account already exists
- `500`: Creation error

### 2. Transaction Management

#### GET `/bank/transactions`
**Purpose**: Retrieve bank transactions with optional filtering

**Method**: GET
**Authentication**: Required
**Parameters**:
- `accountId` (optional): Filter by specific account
- `status` (optional): Filter by reconciliation status
- `startDate` (optional): Filter transactions after date
- `endDate` (optional): Filter transactions before date
- `limit` (optional): Maximum results (default: 100)
- `offset` (optional): Pagination offset

**Request Example**:
```
GET /bank/transactions?status=Unreconciled&limit=50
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
      "category": "string (optional)",
      "status": "Unreconciled|Matched|PartiallyMatched|Discrepancy|Cleared|Voided",
      "confidence": "number (0-1, optional)",
      "bankAccount": {
        "name": "string",
        "institutionName": "string",
        "accountType": "string"
      },
      "matchedExpense": {
        "id": "string",
        "description": "string",
        "amount": "number",
        "status": "string"
      }
    }
  ],
  "total": "number",
  "hasMore": "boolean"
}
```

**Error Responses**:
- `401`: Unauthorized
- `403`: No accounts accessible
- `500`: Query error

#### POST `/bank/import-enhanced`
**Purpose**: Import bank transactions from CSV with enhanced processing

**Method**: POST
**Authentication**: Required
**Content-Type**: multipart/form-data

**Form Data**:
- `file`: CSV file (required)
- `bankAccountId`: Account ID to link transactions (optional)

**CSV Format Requirements**:
```csv
date,description,amount,currency,merchant,category
2024-01-15,"Office Supplies",-125.50,USD,"Office Depot","Office Expense"
2024-01-16,"Client Payment",2500.00,USD,,"Revenue"
```

**Required Columns**:
- `date`: ISO date format (YYYY-MM-DD)
- `description`: Transaction description
- `amount`: Numeric amount (negative for debits)
- `currency`: ISO currency code (optional, defaults to USD)

**Optional Columns**:
- `merchant`: Merchant/vendor name
- `category`: Transaction category

**Response Structure**:
```json
{
  "success": true,
  "imported": 150,
  "duplicates": 5,
  "errors": [
    {
      "row": 10,
      "error": "Invalid date format"
    }
  ],
  "warnings": [
    {
      "row": 25,
      "warning": "Unknown currency, defaulting to USD"
    }
  ]
}
```

**Processing Logic**:
1. Parse CSV with header detection
2. Validate required fields
3. Convert data types (date, number)
4. Check for duplicates (by date, description, amount)
5. Link to specified account or create unlinked
6. Store transactions with initial "Unreconciled" status

**Error Responses**:
- `400`: Invalid CSV format or missing required columns
- `401`: Unauthorized
- `413`: File too large (>10MB)
- `415`: Invalid file type (not CSV)
- `422`: Validation errors in CSV data

### 3. Reconciliation Operations

#### GET `/bank/reconciliation-summary`
**Purpose**: Get reconciliation statistics and summary

**Method**: GET
**Authentication**: Required

**Response Structure**:
```json
{
  "totalTransactions": 1250,
  "matchedTransactions": 980,
  "unmatchedTransactions": 245,
  "partiallyMatchedTransactions": 25,
  "totalAmount": 150000.00,
  "matchedAmount": 120000.00,
  "lastSyncDate": "2024-01-15T10:30:00Z",
  "accountsConnected": 3,
  "autoMatchEnabled": true
}
```

**Error Responses**:
- `401`: Unauthorized
- `500`: Calculation error

#### POST `/bank/auto-match`
**Purpose**: Perform automatic transaction-to-expense matching

**Method**: POST
**Authentication**: Required
**Content-Type**: application/json

**Request Body**:
```json
{
  "dryRun": true,
  "minConfidence": 0.8,
  "dateRange": {
    "start": "2024-01-01",
    "end": "2024-01-31"
  },
  "maxMatches": 100
}
```

**Parameters**:
- `dryRun`: If true, preview matches without applying
- `minConfidence`: Minimum confidence score (0-1)
- `dateRange`: Optional date filtering
- `maxMatches`: Maximum matches to process

**Response Structure**:
```json
{
  "success": true,
  "matched": 45,
  "skipped": 12,
  "errors": 2,
  "matches": [
    {
      "transactionId": "string",
      "expenseId": "string",
      "confidence": 0.95,
      "matchReason": "Amount and date match within 3 days"
    }
  ]
}
```

**Matching Algorithm**:
1. Find expenses with matching amounts (±$0.01 tolerance)
2. Filter by date proximity (default: ±7 days)
3. Calculate confidence scores based on:
   - Exact amount match (0.5 points)
   - Date proximity (0.3 points)
   - Merchant name similarity (0.2 points)
4. Apply matches above confidence threshold
5. Update transaction status to "Matched"

**Error Responses**:
- `400`: Invalid parameters
- `401`: Unauthorized
- `429`: Too many requests (rate limited)
- `500`: Matching algorithm error

#### POST `/bank/transactions/match`
**Purpose**: Manually match a transaction to an expense

**Method**: POST
**Authentication**: Required
**Content-Type**: application/json

**Request Body**:
```json
{
  "bankTransactionId": "string",
  "expenseId": "string",
  "notes": "string (optional)"
}
```

**Response Structure**:
```json
{
  "success": true,
  "match": {
    "id": "string",
    "transactionId": "string",
    "expenseId": "string",
    "matchedAt": "string (ISO date)",
    "matchedBy": "string (user ID)",
    "confidence": 1.0,
    "notes": "string"
  }
}
```

**Validation**:
- Transaction must exist and be "Unreconciled"
- Expense must exist and be unreconciled
- No duplicate matches allowed

**Error Responses**:
- `400`: Invalid IDs or validation error
- `401`: Unauthorized
- `404`: Transaction or expense not found
- `409`: Already matched
- `500`: Matching error

### 4. Synchronization (Future)

#### POST `/bank/sync`
**Purpose**: Synchronize with bank APIs (future implementation)

**Method**: POST
**Authentication**: Required
**Content-Type**: application/json

**Request Body**:
```json
{
  "accountIds": ["string"],
  "fullSync": false,
  "dateRange": {
    "start": "2024-01-01",
    "end": "2024-01-31"
  }
}
```

**Response Structure**:
```json
{
  "success": true,
  "accountsSynced": 2,
  "transactionsAdded": 45,
  "errors": []
}
```

## API Integration Patterns

### Authentication & Authorization
- **JWT Tokens**: Bearer token authentication
- **Company Scoping**: All operations scoped to user's company
- **Permission Checks**: API-level permission validation
- **CSRF Protection**: Token-based CSRF prevention

### Error Handling
- **Consistent Format**: Standardized error response structure
- **HTTP Status Codes**: Appropriate status codes for different errors
- **Detailed Messages**: User-friendly error descriptions
- **Validation Errors**: Field-level validation feedback

### Rate Limiting
- **Import Operations**: Limited to prevent abuse
- **Auto-match**: Rate limited to protect resources
- **API Calls**: General rate limiting per user/company

### Data Consistency
- **Transactions**: ACID compliance for financial data
- **Matching**: Prevent double-matching and race conditions
- **Account Linking**: Referential integrity maintained

## Performance Considerations

### Query Optimization
- **Indexing**: Composite indexes on (company_id, date, status)
- **Pagination**: Efficient offset-based pagination
- **Filtering**: Optimized queries with proper indexes
- **Aggregation**: Pre-calculated summary statistics

### Caching Strategy
- **Summary Data**: Cached reconciliation summaries
- **Account Lists**: Short-term caching of account data
- **Lookup Tables**: Cached reference data

### Batch Operations
- **Bulk Import**: Efficient batch processing
- **Auto-match**: Parallel processing with limits
- **Data Export**: Streaming for large datasets

## Security Considerations

### Data Protection
- **Financial Data**: Encrypted storage and transmission
- **PII Handling**: Account numbers masked/protected
- **Audit Logging**: All reconciliation actions logged
- **Access Control**: Granular permission system

### API Security
- **Input Validation**: Strict validation of all inputs
- **SQL Injection**: Parameterized queries
- **XSS Protection**: Output encoding and sanitization
- **Rate Limiting**: DDoS and abuse protection

### Compliance
- **SOX**: Financial control audit trails
- **GDPR**: Data protection and user rights
- **PCI DSS**: Payment data handling (if applicable)

## Monitoring & Analytics

### Key Metrics
- **Import Success Rate**: CSV processing success percentage
- **Match Accuracy**: Auto-match precision and recall
- **API Performance**: Response times and error rates
- **User Adoption**: Feature usage statistics

### Logging
- **Audit Trail**: All financial operations logged
- **Error Tracking**: Comprehensive error logging
- **Performance Monitoring**: API response time tracking
- **Usage Analytics**: Feature adoption metrics

## Future API Enhancements

### Advanced Features
- **Real-time Sync**: WebSocket-based live updates
- **Multi-bank Support**: Additional bank API integrations
- **Advanced Matching**: ML-powered matching algorithms
- **Bulk Operations**: Mass reconciliation capabilities
- **Categorization**: Automatic transaction categorization
- **Reporting**: Advanced reconciliation reports

### API Improvements
- **GraphQL**: More flexible data fetching
- **Webhook Support**: Real-time event notifications
- **Bulk APIs**: Efficient bulk operation endpoints
- **Caching Headers**: HTTP caching support
- **API Versioning**: Backward-compatible versioning

## Testing API Contracts

### Unit Testing
- **Endpoint Logic**: Individual endpoint functionality
- **Validation**: Input validation and error handling
- **Authentication**: Auth middleware testing
- **Data Processing**: CSV parsing and transaction processing

### Integration Testing
- **Workflow Testing**: Complete user workflows
- **Data Consistency**: Cross-endpoint data integrity
- **Error Scenarios**: Failure mode testing
- **Performance**: Load testing under various conditions

### API Testing Tools
- **Postman Collections**: Comprehensive API testing
- **Contract Tests**: Consumer-driven contract testing
- **Load Testing**: Performance under load
- **Security Testing**: Penetration testing and vulnerability scanning
