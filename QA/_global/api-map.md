# API Map - RenBooks Backend Services

## Executive Summary
Comprehensive mapping of all API endpoints, their purposes, authentication requirements, and frontend usage patterns.

**Audit Date**: September 13, 2025
**Total Routes**: 45+ API route files
**Authentication**: JWT + Session-based
**Database**: PostgreSQL with Prisma ORM
**Caching**: Redis-based caching middleware

## API Route Structure

### Authentication & Security
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/auth/login` | POST | User authentication | No | N/A | LoginForm |
| `/api/auth/register` | POST | User registration | No | N/A | RegisterForm |
| `/api/auth/logout` | POST | Session termination | Yes | N/A | App-wide |
| `/api/auth/validate-session` | GET | Session validation | Yes | N/A | useAuth hook |
| `/api/auth/blacklist-token` | POST | Token invalidation | Yes | N/A | Security service |
| `/api/security/events` | POST | Security event logging | Yes | N/A | Security service |

### Expense Management
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/expenses` | GET | List expenses with filters | Yes | None | Expenses page |
| `/api/expenses` | POST | Create expense | Yes | None | ExpenseForm |
| `/api/expenses/:id` | GET | Get expense details | Yes | None | Expense details |
| `/api/expenses/:id` | PUT | Update expense | Yes | None | ExpenseForm |
| `/api/expenses/:id` | DELETE | Delete expense | Yes | None | Expense actions |
| `/api/expenses/bulk` | POST | Bulk expense operations | Yes | None | BulkOperations |
| `/api/expenses/recurring` | GET | List recurring expenses | Yes | expense:approve | RecurringExpenses page |
| `/api/expenses/recurring` | POST | Create recurring expense | Yes | expense:approve | RecurringForm |

### Employee Management
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/employees` | GET | List employees | Yes | leave:approve | Employees page |
| `/api/employees` | POST | Create employee | Yes | leave:approve | EmployeeForm |
| `/api/employees/:id` | GET | Get employee details | Yes | leave:approve | Employee profile |
| `/api/employees/:id` | PUT | Update employee | Yes | leave:approve | EmployeeForm |
| `/api/employees/:id` | DELETE | Delete employee | Yes | leave:approve | Employee actions |
| `/api/employees/:id/education` | GET/POST/PUT | Education records | Yes | leave:approve | Employee education |
| `/api/employees/:id/professional` | GET/POST/PUT | Professional history | Yes | leave:approve | Employee experience |
| `/api/employees/:id/hobbies` | GET/POST/PUT | Hobbies/interests | Yes | leave:approve | Employee hobbies |
| `/api/employees/:id/resume` | GET/POST/DELETE | Resume management | Yes | leave:approve | Employee resume |

### Project Management
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/projects` | GET | List projects | Yes | expense:approve | Projects page |
| `/api/projects` | POST | Create project | Yes | expense:approve | ProjectForm |
| `/api/projects/:id` | GET | Get project details | Yes | expense:approve | Project details |
| `/api/projects/:id` | PUT | Update project | Yes | expense:approve | ProjectForm |
| `/api/projects/:id` | DELETE | Delete project | Yes | expense:approve | Project actions |
| `/api/projects/:id/assignments` | GET/POST/PUT | Team assignments | Yes | expense:approve | Project assignments |
| `/api/projects/:id/documents` | GET/POST/DELETE | Project documents | Yes | expense:approve | Project documents |

### Time Tracking
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/time` | GET | List time entries | Yes | None | TimeTracking page |
| `/api/time` | POST | Create time entry | Yes | None | TimeEntryForm |
| `/api/time/:id` | GET | Get time entry | Yes | None | Time details |
| `/api/time/:id` | PUT | Update time entry | Yes | None | TimeEntryForm |
| `/api/time/:id` | DELETE | Delete time entry | Yes | None | Time actions |
| `/api/time/suggestions` | GET/POST | AI time suggestions | Yes | None | Time suggestions |

### Billing & Invoicing
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/billing` | GET | List invoices | Yes | invoice:updateStatus,bill:markPaid | Billing page |
| `/api/billing` | POST | Create invoice | Yes | invoice:updateStatus,bill:markPaid | InvoiceForm |
| `/api/billing/:id` | GET | Get invoice details | Yes | invoice:updateStatus,bill:markPaid | Invoice details |
| `/api/billing/:id` | PUT | Update invoice | Yes | invoice:updateStatus,bill:markPaid | InvoiceForm |
| `/api/billing/:id/status` | PUT | Update invoice status | Yes | invoice:updateStatus | Invoice actions |
| `/api/billing/payments` | GET/POST | Payment processing | Yes | bill:markPaid | Payment processing |

### Vendor Management
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/vendors` | GET | List vendors | Yes | None | Vendors page |
| `/api/vendors` | POST | Create vendor | Yes | None | VendorForm |
| `/api/vendors/:id` | GET | Get vendor details | Yes | None | Vendor details |
| `/api/vendors/:id` | PUT | Update vendor | Yes | None | VendorForm |
| `/api/vendors/:id` | DELETE | Delete vendor | Yes | None | Vendor actions |
| `/api/vendors/bills` | GET | List bills | Yes | None | Bills page |
| `/api/vendors/bills` | POST | Create bill | Yes | None | BillForm |
| `/api/vendors/payments` | GET/POST | Payment processing | Yes | None | PaymentForm |
| `/api/vendors/dashboard` | GET | Vendor dashboard data | Yes | None | Vendor dashboard |

### Bank Integration
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/bank/accounts` | GET | List bank accounts | Yes | expense:approve | BankIntegration page |
| `/api/bank/accounts` | POST | Add bank account | Yes | expense:approve | BankAccountForm |
| `/api/bank/transactions` | GET | List transactions | Yes | expense:approve | TransactionTable |
| `/api/bank/import-enhanced` | POST | Import bank data | Yes | expense:approve | Bank import |
| `/api/bank/transactions/match` | POST | Match transactions | Yes | expense:approve | Transaction matching |
| `/api/bank/auto-match` | POST | Auto-match transactions | Yes | expense:approve | Auto-matching |
| `/api/bank/reconciliation-summary` | GET | Reconciliation status | Yes | expense:approve | Reconciliation dashboard |

### Analytics & Reporting
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/analytics/dashboard` | GET | Dashboard metrics | Yes | expense:approve | Dashboard |
| `/api/analytics/category-breakdown` | GET | Category analytics | Yes | expense:approve | Analytics page |
| `/api/analytics/monthly-comparison` | GET | Monthly trends | Yes | expense:approve | Analytics page |
| `/api/analytics/predictive-insights` | GET | Predictive analytics | Yes | expense:approve | AdvancedAnalytics |
| `/api/reports` | GET/POST | Report generation | Yes | expense:approve | Reports page |
| `/api/performance` | GET | Performance metrics | Yes | None | Performance monitoring |

### AI & Machine Learning
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/ai/categorize` | POST | Categorize expense | Yes | None | ExpenseForm |
| `/api/ai/suggestions/:id` | GET | Get AI suggestions | Yes | None | Expense categorization |
| `/api/ai/feedback` | POST | Submit feedback | Yes | None | AI feedback |
| `/api/ai/analytics` | GET | AI performance metrics | Yes | None | AI analytics |
| `/api/ai/batch-categorize` | POST | Batch categorization | Yes | None | Bulk categorization |

### File Management
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/files/upload` | POST | File upload | Yes | None | File upload components |
| `/api/files/:id` | GET | File download | Yes | None | File viewer |
| `/api/files/:id` | DELETE | File deletion | Yes | None | File management |
| `/api/ocr` | POST | OCR processing | Yes | None | Receipt OCR |

### User Management & RBAC
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/users` | GET | List users | Yes | None | User management |
| `/api/users/:id` | GET/PUT | User profile | Yes | None | Profile management |
| `/api/rbac/roles` | GET | List roles | Yes | rbac:manage | RBACManagement |
| `/api/rbac/roles` | POST | Create role | Yes | rbac:manage | RoleForm |
| `/api/rbac/permissions` | GET | List permissions | Yes | rbac:manage | PermissionMatrix |
| `/api/companies` | GET | Company management | Yes | None | MultiCompany |

### Integrations
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/integrations` | GET | List integrations | Yes | None | Integrations page |
| `/api/integrations/providers` | GET | Available providers | Yes | None | Integration setup |
| `/api/integrations/connect` | POST | Connect integration | Yes | None | Integration wizard |
| `/api/integrations/:id/sync` | POST | Manual sync | Yes | None | Sync actions |
| `/api/integrations/:id` | DELETE | Remove integration | Yes | None | Integration management |

### Notifications
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/notifications` | GET | List notifications | Yes | None | Notifications page |
| `/api/notifications/preferences` | GET/PUT | Notification settings | Yes | None | NotificationPreferences |

### Super Admin
| Endpoint | Method | Purpose | Auth Required | RBAC | Frontend Usage |
|----------|--------|---------|---------------|------|----------------|
| `/api/superadmin/companies` | GET | Company management | Yes | superadmin | SuperAdmin page |
| `/api/superadmin/users` | GET | User management | Yes | superadmin | User management |
| `/api/superadmin/pricing` | GET/PUT | Pricing management | Yes | superadmin | SuperAdminPricing |

## Database Operations Analysis

### ORM Usage Patterns
- **Prisma Client**: All database operations use Prisma ORM
- **Connection Pooling**: Configured via DATABASE_URL parameters
- **Transaction Management**: Complex operations use transactions
- **Query Optimization**: Includes strategic indexes for performance

### Data Relationships
- **Company Isolation**: All queries include companyId filtering
- **Cascading Deletes**: Implemented for referential integrity
- **Soft Deletes**: Not consistently implemented (gap identified)
- **Audit Logging**: Comprehensive audit trails for sensitive operations

## Caching Strategy

### Cache Implementation
- **Redis Backend**: Redis-based caching for performance
- **TTL Configuration**: Different TTLs for different data types
- **Cache Keys**: Structured by resource and parameters
- **Cache Invalidation**: Manual invalidation on data changes

### Cached Endpoints
- Analytics endpoints (5-10 minute TTL)
- User permissions (long TTL with manual invalidation)
- Static reference data (long TTL)
- Search results (short TTL)

## Security Implementation

### Authentication
- **JWT Tokens**: Stateless authentication with refresh tokens
- **Session Management**: Redis-backed session store
- **MFA Support**: TOTP-based multi-factor authentication
- **Password Security**: bcrypt hashing with salt rounds

### Authorization
- **RBAC System**: Role-based access control with granular permissions
- **Company Isolation**: Multi-tenant data isolation
- **API Rate Limiting**: Configurable rate limits by endpoint
- **CSRF Protection**: Double-submit cookie pattern

### Input Validation
- **Zod Schemas**: Runtime type validation for all inputs
- **Sanitization**: DOMPurify for HTML content
- **File Upload Security**: Type, size, and content validation
- **SQL Injection Prevention**: Parameterized queries via Prisma

## Error Handling Patterns

### Error Response Format
- **Consistent Structure**: { success: boolean, data/error: object, message?: string }
- **HTTP Status Codes**: Proper semantic status codes
- **Error Logging**: Structured logging with correlation IDs
- **Client Error Handling**: Graceful error states in UI

### Error Types
- **Validation Errors**: 400 with detailed field errors
- **Authentication Errors**: 401 with clear messages
- **Authorization Errors**: 403 with permission details
- **Not Found Errors**: 404 with resource information
- **Server Errors**: 500 with sanitized messages

## Performance Characteristics

### Response Times
- **Simple Queries**: < 100ms (cached)
- **Complex Queries**: < 500ms
- **File Operations**: < 2s (depending on size)
- **Bulk Operations**: < 10s (with progress tracking)

### Scalability Considerations
- **Database Indexing**: Comprehensive indexing strategy
- **Connection Pooling**: Optimized connection limits
- **Caching Layers**: Multi-level caching (Redis + browser)
- **Background Jobs**: Queue-based processing for heavy operations

## Monitoring & Observability

### Logging
- **Structured Logging**: JSON format with correlation IDs
- **Log Levels**: DEBUG, INFO, WARN, ERROR
- **PII Handling**: Sensitive data redaction
- **Performance Logging**: Response time tracking

### Metrics
- **API Metrics**: Request count, latency, error rates
- **Database Metrics**: Query performance, connection usage
- **Cache Metrics**: Hit rates, miss rates
- **Business Metrics**: Feature usage, conversion rates

## Identified Issues & Gaps

### Security Gaps
1. **Rate Limiting**: Not consistently applied across all endpoints
2. **Input Sanitization**: Some endpoints lack proper sanitization
3. **Audit Logging**: Incomplete audit trails for some operations
4. **Session Management**: No automatic session cleanup

### Performance Issues
1. **N+1 Queries**: Potential N+1 issues in some list endpoints
2. **Missing Indexes**: Some complex queries lack proper indexes
3. **Cache Invalidation**: Incomplete cache invalidation strategies
4. **File Upload Handling**: No resumable upload support

### API Design Issues
1. **Inconsistent Naming**: Some endpoints use different naming conventions
2. **Versioning**: No API versioning strategy implemented
3. **Pagination**: Inconsistent pagination across list endpoints
4. **Filtering**: Limited advanced filtering capabilities

### Reliability Issues
1. **Error Handling**: Some endpoints don't handle all error cases
2. **Transaction Rollbacks**: Incomplete transaction handling
3. **Timeout Handling**: No request timeout configuration
4. **Circuit Breaker**: No circuit breaker pattern implemented

## Recommendations

### Immediate Actions
1. **Implement API Versioning**: Add version prefixes to all endpoints
2. **Standardize Error Handling**: Consistent error response format
3. **Add Request Timeouts**: Prevent hanging requests
4. **Implement Circuit Breakers**: For external service calls

### Medium-term Improvements
1. **Add Comprehensive Caching**: Implement application-level caching
2. **Optimize Database Queries**: Add missing indexes and fix N+1 issues
3. **Implement Rate Limiting**: Consistent rate limiting across all endpoints
4. **Add Request Validation**: Comprehensive input validation schemas

### Long-term Vision
1. **GraphQL API**: Consider GraphQL for complex data requirements
2. **API Gateway**: Implement API gateway for better control
3. **Event-driven Architecture**: Move to event-driven patterns
4. **Microservices**: Split into domain-specific microservices
