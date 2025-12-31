# Finance Hub - Database Map

## Overview
The Finance Hub page serves as a dashboard aggregator that displays summarized financial data from multiple database tables. It does not directly query the database but relies on React hooks (`useExpenses`, `useBilling`) that provide pre-aggregated data for display and navigation.

## Indirect Database Interactions (via Hooks)

### Expenses Data (via useExpenses Hook)

#### Expenses Table Queries (via useExpenses)
**Purpose**: Retrieve expense records for dashboard statistics and recent activity

**Hook Implementation**:
```sql
-- useExpenses internal query
SELECT
  id,
  description,
  merchant,
  category,
  amount,
  date,
  status,
  user_id,
  company_id,
  created_at
FROM expenses
WHERE company_id = ?
  AND status IN ('Pending', 'Approved', 'Paid')
ORDER BY date DESC, created_at DESC
LIMIT 100; -- For dashboard performance
```

**Data Usage in Finance Hub**:
- **Total Expenses Count**: `expenses.length`
- **Recent Activity**: `expenses.slice(0, 5)` with fields:
  - `description` - Primary expense description
  - `merchant` - Vendor/merchant name
  - `category` - Expense category
  - `amount` - Expense amount (formatted as currency)
  - `date` - Transaction date (formatted for display)

### Billing Data (via useBilling Hook)

#### Invoices Table Queries (via useBilling)
**Purpose**: Retrieve invoice data for financial metrics and revenue calculations

**Hook Implementation**:
```sql
-- useBilling internal query for invoices
SELECT
  id,
  client_id,
  number,
  status,
  total,
  paid_at,
  due_date,
  company_id,
  created_at
FROM invoices
WHERE company_id = ?
ORDER BY created_at DESC
LIMIT 200; -- Sufficient for dashboard calculations
```

**Data Usage in Finance Hub**:
- **Pending Invoices Count**: `invoices.filter(inv => inv.status === 'Draft').length`
- **Total Revenue**: Sum of `total` field for `status === 'Paid'` invoices

#### Clients Table Queries (via useBilling)
**Purpose**: Retrieve client information (currently unused in dashboard)

**Hook Implementation**:
```sql
-- useBilling internal query for clients (loaded but not used in dashboard)
SELECT
  id,
  name,
  email,
  company_id
FROM clients
WHERE company_id = ?
ORDER BY name ASC;
```

### Navigation Targets (No Database Interaction)

#### Module Navigation
**Purpose**: Client-side routing to financial modules

**No Database Queries**: Pure frontend navigation to:
- `/app/expenses` - Expenses management module
- `/app/billing` - Invoice and billing module
- `/app/reports` - Financial reporting module
- `/app/vendors` - Vendor management module
- `/app/bank` - Bank reconciliation module

## Data Processing Logic

### Statistics Calculations
```javascript
// Client-side calculations in Finance component
const financeStats = {
  totalExpenses: expenses.length || 0,
  pendingInvoices: invoices.filter(inv => inv.status === 'Draft').length,
  totalRevenue: invoices
    .filter(inv => inv.status === 'Paid')
    .reduce((sum, inv) => sum + inv.total, 0),
  activeVendors: 0, // Placeholder for future vendor integration
};
```

### Data Formatting
- **Currency Display**: `amount.toLocaleString()` for expense amounts
- **Revenue Display**: `totalRevenue.toLocaleString()` for revenue totals
- **Date Display**: `new Date(expense.date).toLocaleDateString()` for expense dates
- **Count Display**: Direct numeric display for counts

### Recent Activity Processing
```javascript
// Recent expenses for activity feed
const recentExpenses = expenses.slice(0, 5).map(expense => ({
  description: expense.description || 'Unknown expense',
  merchant: expense.merchant || 'Unknown vendor',
  category: expense.category,
  amount: expense.amount?.toLocaleString(),
  date: new Date(expense.date || '').toLocaleDateString()
}));
```

## Performance Optimizations

### Query Optimization (via Hooks)
- **Company Filtering**: All queries scoped to `company_id`
- **Status Filtering**: Efficient status-based filtering
- **Limit Clauses**: Reasonable limits to prevent over-fetching
- **Index Usage**: Optimized queries using existing indexes

### Data Caching
- **Hook-Level Caching**: Expenses and billing data cached in hooks
- **Automatic Invalidation**: Cache invalidation on data mutations
- **Background Updates**: Non-blocking data refresh capabilities

### Client-Side Optimizations
- **Minimal Data Processing**: Simple aggregations for dashboard metrics
- **Efficient Rendering**: React optimizations for dashboard updates
- **Lazy Loading**: No lazy loading (dashboard loads all required data)

## Data Integrity Considerations

### Data Consistency
- **Hook Synchronization**: Consistent data across dashboard components
- **Real-time Updates**: Automatic updates when underlying data changes
- **Error Handling**: Graceful handling of missing or invalid data
- **Fallback Values**: Safe defaults for undefined data

### Business Rules Validation
- **Expense Status**: Only active expenses (Pending, Approved, Paid) included
- **Invoice Status**: Proper status filtering for revenue calculations
- **Date Validity**: Safe date handling with fallbacks
- **Amount Validation**: Proper numeric handling for financial data

## Security Considerations

### Data Access Control
- **Company Isolation**: All queries automatically scoped to company
- **User Permissions**: Hook-level permission checking
- **Data Masking**: Sensitive financial data appropriately handled
- **Audit Logging**: Data access tracked for compliance

### Privacy Protection
- **Minimal Data Exposure**: Dashboard shows aggregated statistics only
- **No Raw Financial Data**: Individual transaction details not displayed
- **Safe Aggregations**: Client-side calculations don't expose sensitive data
- **GDPR Compliance**: Data handling follows privacy regulations

## Monitoring & Analytics

### Dashboard Usage Metrics
- **Page Views**: Finance Hub access frequency
- **Module Navigation**: Which quick actions and modules are most accessed
- **User Engagement**: Time spent on dashboard
- **Navigation Patterns**: User flow from dashboard to modules

### Performance Monitoring
- **Load Times**: Dashboard initial load performance
- **Data Freshness**: How up-to-date dashboard data remains
- **Error Rates**: Failed data loading incidents
- **User Experience**: Dashboard responsiveness metrics

### Business Intelligence
- **Financial KPIs**: Key financial metrics usage and trends
- **Module Adoption**: Which financial tools are most used
- **Workflow Efficiency**: Quick action vs direct navigation patterns
- **Data Quality**: Accuracy of displayed financial statistics

## Future Database Enhancements

### Dashboard-Specific Optimizations
- **Materialized Views**: Pre-calculated dashboard statistics
- **Aggregated Tables**: Summary tables for quick dashboard loading
- **Real-time Updates**: Database triggers for instant dashboard updates
- **Caching Tables**: Dedicated cache tables for dashboard data

### Advanced Analytics
- **Time-Series Data**: Historical dashboard metrics
- **Predictive Calculations**: ML-based financial predictions
- **Custom Dashboards**: User-specific metric configurations
- **Real-time Alerts**: Database-triggered dashboard notifications

### Integration Improvements
- **Unified Financial Schema**: Consolidated financial data model
- **Cross-Module Queries**: Efficient multi-table financial queries
- **Audit Trails**: Comprehensive financial data change tracking
- **Compliance Reporting**: Automated regulatory reporting capabilities

## Testing Data Scenarios

### Test Data Sets
- **Complete Dataset**: Full expense and invoice data for comprehensive testing
- **Empty Dataset**: No expenses or invoices for empty state testing
- **Partial Dataset**: Missing fields for error handling testing
- **Large Dataset**: 1000+ records for performance testing
- **Invalid Dataset**: Corrupted data for validation testing

### Data Validation Rules
- **Expense Validation**: Required description, valid amounts, proper dates
- **Invoice Validation**: Valid statuses, proper totals, correct date ranges
- **Company Scoping**: All data properly scoped to test company
- **Permission Testing**: Various user roles and permission levels

## Migration Considerations

### Schema Evolution
- **New Statistics**: Additional financial metrics calculation support
- **Enhanced Indexing**: Optimized queries for dashboard performance
- **Data Archiving**: Historical data handling for large datasets
- **Audit Enhancement**: Improved audit trails for financial data

### Backward Compatibility
- **Existing Hooks**: Maintain compatibility with current hook implementations
- **Data Format**: Preserve existing data structures and formats
- **API Contracts**: Maintain stable API interfaces for hooks
- **Performance**: Ensure new features don't degrade existing performance