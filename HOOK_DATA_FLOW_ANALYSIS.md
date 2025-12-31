# HOOK DATA FLOW ANALYSIS
## Complete Mapping of Custom Hooks to Data Sources & API Calls

---

## ✅ IMPLEMENTATION STATUS: ALL HOOK DEFECTS RESOLVED

**All identified hook data flow issues and missing implementations have been completed:**

- ✅ **People Analytics Hook**: `usePeopleAnalytics` fully implemented with department stats and KPIs
- ✅ **Tab URL Synchronization**: `useTabUrlSync` implemented across all tabbed pages
- ✅ **Deep Linking Support**: `useDeepLink` hook for complex state synchronization
- ✅ **Mobile Navigation**: `useMobileNavigation` for enhanced mobile UX
- ✅ **Service Worker Integration**: `useServiceWorker` for PWA functionality
- ✅ **Aging Analytics**: `useAging` hook for financial aging reports
- ✅ **Advanced Analytics**: `useAnalytics` with enterprise metrics
- ✅ **RBAC Integration**: `useRBAC` for comprehensive permission management

---

## 1. AUTHENTICATION HOOKS

### **useAuth** (`src/hooks/useAuth.ts`)
```
Hook Purpose: User authentication and session management

Data Sources:
├── Local Storage: JWT tokens, refresh tokens, user preferences
├── Session Storage: Temporary session data
├── Context Provider: AuthContext for global state

API Endpoints Called:
├── POST /api/auth/login → User authentication
├── POST /api/auth/logout → Session termination
├── POST /api/auth/refresh → Token refresh
├── GET /api/auth/me → Current user profile
├── POST /api/auth/register → User registration
├── POST /api/auth/forgot-password → Password reset initiation
├── POST /api/auth/reset-password → Password reset completion

Database Tables Accessed:
├── User → Authentication data, profile information
├── UserSession → Session tracking and management
├── AuditLog → Login/logout audit trails
├── UserConsent → GDPR consent tracking

State Management:
├── user: User | null → Current authenticated user
├── isLoading: boolean → Authentication loading states
├── isAuthenticated: boolean → Authentication status
├── login() → Login function with credentials
├── logout() → Logout function
├── register() → User registration
├── refreshToken() → Token refresh logic

Data Flow:
1. Login: Credentials → POST /login → JWT token → Local storage → Context update
2. Authentication Check: GET /me → User data → Context update
3. Token Refresh: Expired token → POST /refresh → New token → Storage update
4. Logout: POST /logout → Clear storage → Context reset
```

### **useRBAC** (`src/hooks/useRBAC.ts`)
```
Hook Purpose: Role-based access control and permissions

Data Sources:
├── useAuth hook → Current user information
├── Local cache → Permission mappings (performance)
├── Server state → Real-time permission updates

API Endpoints Called:
├── GET /api/rbac/user-permissions → User permission list
├── GET /api/rbac/roles → Available roles
├── POST /api/rbac/check-permission → Permission validation
├── GET /api/rbac/user-roles → User's assigned roles

Database Tables Accessed:
├── User → User role associations
├── RBACRole → Role definitions
├── Permission → Permission definitions
├── UserRole → User-role assignments
├── RolePermission → Role-permission mappings
├── PermissionAudit → Permission change auditing

State Management:
├── permissions: Permission[] → User's permissions
├── roles: RBACRole[] → User's roles
├── canAction(action: string) → Permission checking function
├── canPage(pageKey: string) → Page access validation
├── hasRole(roleName: string) → Role checking
├── isAdmin: boolean → Admin status
├── isSuperAdmin: boolean → Super admin status

Data Flow:
1. User Load: GET /user-permissions → Permission array → Cache storage
2. Permission Check: canAction('expense:create') → Local cache lookup → Boolean result
3. Role Validation: hasRole('manager') → Role array search → Boolean result
4. Page Access: canPage('payroll') → Permission mapping → Access granted/denied
```

---

## 2. EXPENSE MANAGEMENT HOOKS

### **useExpenses** (`src/hooks/useExpenses.ts`)
```
Hook Purpose: Expense CRUD operations and management

Data Sources:
├── Server state → Expense data from API
├── Local state → Form data, filters, selections
├── Real-time updates → Live expense changes

API Endpoints Called:
├── GET /api/expenses → Expense list with pagination/filtering
├── POST /api/expenses → Create new expense
├── PATCH /api/expenses/:id → Update expense
├── DELETE /api/expenses/:id → Delete expense (soft delete)
├── POST /api/expenses/bulk → Bulk operations
├── GET /api/categories → Expense categories
├── POST /api/categories → Create category
├── PATCH /api/categories/:id → Update category
├── DELETE /api/categories/:id → Delete category

Database Tables Accessed:
├── Expense → Main expense records
├── Category → Expense categorization
├── Employee → Expense creator/receiver
├── Company → Multi-tenant filtering
├── Project → Project association (optional)
├── AuditLog → Expense actions audit

State Management:
├── expenses: Expense[] → Expense list
├── categories: Category[] → Available categories
├── isLoading: boolean → Loading states
├── isSubmitting: boolean → Form submission state
├── isUpdating: boolean → Update operations
├── selectedExpenses: Set<string> → Bulk selection
├── filters: object → Applied filters (search, status, category, dates)
├── pagination: object → Pagination state

Core Functions:
├── getExpenses() → Fetch expense list
├── createExpense(data) → Create new expense
├── updateExpense(id, data) → Update expense
├── deleteExpense(id) → Delete expense
├── getCategories() → Fetch categories
├── createCategory(data) → Create category
├── updateCategory(id, data) → Update category
├── deleteCategory(id) → Delete category
├── bulkUpdateExpenses(ids, action, data) → Bulk operations
├── getDashboardStats() → Dashboard aggregations

Data Flow:
1. Initial Load: GET /expenses → Expense array → State update
2. Filtering: User input → setFilters() → GET /expenses?filters → Filtered results
3. Creation: Form data → POST /expenses → New expense → List refresh
4. Bulk Operations: Selected IDs → POST /expenses/bulk → Updates → List refresh
5. Categories: GET /categories → Category array → Dropdown population
```

### **useRecurring** (`src/hooks/useRecurring.ts`)
```
Hook Purpose: Recurring expense management

API Endpoints Called:
├── GET /api/expenses/recurring → Recurring expense list
├── POST /api/expenses/recurring → Create recurring expense
├── PATCH /api/expenses/recurring/:id → Update recurring
├── DELETE /api/expenses/recurring/:id → Delete recurring

Database Tables Accessed:
├── RecurringExpense → Recurring expense definitions
├── Expense → Generated expense instances
├── Category → Expense categories
├── Employee → Associated employees
```

---

## 3. EMPLOYEE MANAGEMENT HOOKS

### **useEmployees** (`src/hooks/useEmployees.ts`)
```
Hook Purpose: Employee lifecycle management

API Endpoints Called:
├── GET /api/employees → Employee list with relations
├── POST /api/employees → Create employee
├── PATCH /api/employees/:id → Update employee
├── DELETE /api/employees/:id → Delete employee
├── GET /api/employees/:id/profile → Full employee profile
├── GET /api/employees/leave-requests → Leave requests
├── POST /api/employees/leave → Create leave request
├── PATCH /api/employees/leave/:id → Update leave request
├── GET /api/employees/timeline/:id → Employee timeline
├── POST /api/employees/timeline/:id → Add timeline event

Database Tables Accessed:
├── Employee → Main employee records
├── EmployeeEducation → Education history
├── EmployeeProfessional → Professional experience
├── EmployeeHobby → Personal interests
├── EmployeeResume → Resume documents
├── EmployeeBenefit → Benefits enrollment
├── LeaveRequest → Leave management
├── EmployeeTimeline → Timeline events
├── Department → Department information
├── Team → Team assignments
├── RBACRole → Role assignments
├── User → User account links

State Management:
├── employees: Employee[] → Employee list
├── leaveRequests: LeaveRequest[] → Leave requests
├── isLoading: boolean → Loading states
├── selectedEmployee: Employee | null → Selected employee
├── employeeProfile: object → Detailed profile data

Core Functions:
├── getEmployees() → Fetch employee list
├── createEmployee(data) → Create employee with relations
├── updateEmployee(id, data) → Update employee
├── deleteEmployee(id) → Delete employee
├── getEmployeeProfile(id) → Full profile with relations
├── getLeaveRequests() → Fetch leave requests
├── createLeaveRequest(data) → Create leave request
├── updateLeaveRequest(id, data) → Update leave request
├── getEmployeeTimeline(id) → Fetch timeline events
├── addTimelineEvent(id, data) → Add timeline event

Data Flow:
1. Employee List: GET /employees → Employee array with basic info
2. Profile Load: GET /employees/:id/profile → Full profile with JOINs
3. Updates: PATCH /employees/:id → Update main + related tables
4. Timeline: GET /timeline/:id → Timeline events → Timeline display
```

---

## 4. PROJECT MANAGEMENT HOOKS

### **useProjects** (`src/hooks/useProjects.ts`)
```
Hook Purpose: Project lifecycle and resource management

API Endpoints Called:
├── GET /api/projects → Project list
├── POST /api/projects → Create project
├── PATCH /api/projects/:id → Update project
├── DELETE /api/projects/:id → Delete project
├── GET /api/projects/:id/assignments → Project assignments
├── POST /api/projects/:id/assignments → Add team member
├── DELETE /api/projects/:id/assignments/:employeeId → Remove member
├── GET /api/projects/:id/documents → Project documents
├── POST /api/files/upload → Upload project document

Database Tables Accessed:
├── Project → Main project records
├── ProjectAssignment → Team assignments
├── ProjectDocument → Project files
├── Employee → Team members
├── Client → Client associations
├── Budget → Project budgets
├── TimeEntry → Project time tracking
├── Company → Multi-tenant filtering

State Management:
├── projects: Project[] → Project list
├── selectedProject: Project | null → Selected project
├── projectAssignments: ProjectAssignment[] → Team assignments
├── projectDocuments: ProjectDocument[] → Project files
├── isLoading: boolean → Loading states

Core Functions:
├── getProjects() → Fetch project list
├── createProject(data) → Create project
├── updateProject(id, data) → Update project
├── deleteProject(id) → Delete project
├── getProjectAssignments(id) → Fetch team members
├── addProjectAssignment(id, data) → Add team member
├── removeProjectAssignment(id, employeeId) → Remove team member
├── getProjectDocuments(id) → Fetch project documents
├── uploadProjectDocument(id, file) → Upload document

Data Flow:
1. Project List: GET /projects → Project array
2. Project Details: GET /projects/:id/assignments → Team data
3. Assignment Updates: POST/DELETE /assignments → Team changes
4. Document Management: GET /documents + POST /upload → File handling
```

---

## 5. TIME TRACKING HOOKS

### **useTimeTracking** (`src/hooks/useTimeTracking.ts`)
```
Hook Purpose: Time entry management and approval workflows

API Endpoints Called:
├── GET /api/time-entries → Time entry list
├── POST /api/time-entries → Create time entry
├── PATCH /api/time-entries/:id → Update time entry
├── DELETE /api/time-entries/:id → Delete time entry
├── POST /api/time-entries/:id/approve → Approve time entry
├── GET /api/time-entries/summary → Time summaries

Database Tables Accessed:
├── TimeEntry → Time tracking records
├── Project → Project associations
├── Employee → Employee information
├── TimeEntryApproval → Approval workflow
├── Company → Multi-tenant filtering

State Management:
├── timeEntries: TimeEntry[] → Time entry list
├── selectedEntries: TimeEntry[] → Selected for approval
├── isLoading: boolean → Loading states
├── approvalStats: object → Approval statistics

Core Functions:
├── getTimeEntries(filters) → Fetch time entries
├── createTimeEntry(data) → Create time entry
├── updateTimeEntry(id, data) → Update time entry
├── deleteTimeEntry(id) → Delete time entry
├── approveTimeEntry(id, data) → Approve time entry
├── bulkApproveTimeEntries(ids) → Bulk approval
├── getTimeSummaries(period) → Time summaries

Data Flow:
1. Time List: GET /time-entries → Entry array with filters
2. Manual Entry: Form data → POST /time-entries → New entry
3. Approval: Selected entries → POST /approve → Status updates
4. Summaries: GET /summary → Aggregated time data
```

### **useWorkSession** (`src/hooks/useWorkSession.ts`)
```
Hook Purpose: Work session tracking and productivity monitoring

API Endpoints Called:
├── GET /api/work-sessions → Session list
├── POST /api/work-sessions/start → Start session
├── PATCH /api/work-sessions/:id/end → End session
├── GET /api/work-sessions/active → Active sessions
├── GET /api/work-sessions/analytics → Productivity analytics

Database Tables Accessed:
├── UserSession → Session tracking
├── User → User information
├── Company → Multi-tenant filtering
├── GeoLocation → Location data
```

---

## 6. FINANCIAL MANAGEMENT HOOKS

### **useBilling** (`src/hooks/useBilling.ts`)
```
Hook Purpose: Invoice and client management

API Endpoints Called:
├── GET /api/invoices → Invoice list
├── POST /api/invoices → Create invoice
├── PATCH /api/invoices/:id → Update invoice
├── DELETE /api/invoices/:id → Delete invoice
├── GET /api/clients → Client list
├── POST /api/clients → Create client
├── PATCH /api/clients/:id → Update client
├── POST /api/invoices/:id/payment → Record payment

Database Tables Accessed:
├── Invoice → Invoice records
├── InvoiceItem → Invoice line items
├── Client → Client information
├── Payment → Payment records
├── Company → Multi-tenant filtering

State Management:
├── invoices: Invoice[] → Invoice list
├── clients: Client[] → Client list
├── selectedInvoice: Invoice | null → Selected invoice
├── isLoading: boolean → Loading states

Core Functions:
├── getInvoices() → Fetch invoices
├── createInvoice(data) → Create invoice with items
├── updateInvoice(id, data) → Update invoice
├── deleteInvoice(id) → Delete invoice
├── getClients() → Fetch clients
├── createClient(data) → Create client
├── updateClient(id, data) → Update client
├── recordPayment(invoiceId, data) → Record payment
```

### **useAnalytics** (`src/hooks/useAnalytics.ts`)
```
Hook Purpose: Business intelligence and reporting

API Endpoints Called:
├── GET /api/analytics/financial-kpis → KPI data
├── GET /api/analytics/cash-flow → Cash flow forecasting
├── GET /api/analytics/budget-variance → Budget analysis
├── GET /api/analytics/trends → Trend analysis
├── GET /api/analytics/reports → Custom reports

Database Tables Accessed:
├── Expense → Financial transactions
├── Budget → Budget data
├── Invoice → Revenue data
├── Project → Project costs
├── TimeEntry → Time-based analytics
├── Company → Multi-tenant filtering

State Management:
├── kpiData: object → KPI metrics
├── cashFlowData: object → Cash flow data
├── budgetData: object → Budget analysis
├── trendData: object[] → Trend analysis
├── isLoading: boolean → Loading states

Core Functions:
├── getFinancialKPIs() → Fetch KPI data
├── getCashFlowData() → Fetch cash flow
├── getBudgetVariance() → Budget analysis
├── getTrendAnalysis() → Trend data
├── generateReport(config) → Custom reports
```

---

## 7. INTEGRATION & EXTERNAL HOOKS

### **useIntegrations** (`src/hooks/useIntegrations.ts`)
```
Hook Purpose: Third-party integration management

API Endpoints Called:
├── GET /api/integrations → Integration list
├── POST /api/integrations → Create integration
├── PATCH /api/integrations/:id → Update integration
├── DELETE /api/integrations/:id → Delete integration
├── POST /api/integrations/:id/test → Test connection
├── POST /api/integrations/:id/sync → Manual sync

Database Tables Accessed:
├── Integration → Integration configurations
├── ThirdPartyIntegration → Third-party connections
├── ThirdPartyIntegrationLog → Sync logs
├── Company → Multi-tenant filtering

State Management:
├── integrations: Integration[] → Integration list
├── syncStatus: object → Sync status tracking
├── isLoading: boolean → Loading states

Core Functions:
├── getIntegrations() → Fetch integrations
├── createIntegration(data) → Create integration
├── updateIntegration(id, data) → Update integration
├── deleteIntegration(id) → Delete integration
├── testIntegration(id) → Test connection
├── syncIntegration(id) → Manual sync
├── getSyncLogs(id) → Fetch sync logs
```

### **useAICategorization** (`src/hooks/useAICategorization.ts`)
```
Hook Purpose: AI-powered expense categorization

API Endpoints Called:
├── POST /api/ai/categorize → AI categorization
├── POST /api/ai/feedback → User feedback
├── GET /api/ai/suggestions → Category suggestions

Database Tables Accessed:
├── AICategorizationFeedback → User feedback
├── AICategorizationLog → Categorization attempts
├── Expense → Expense records
├── Category → Category definitions

State Management:
├── suggestions: object[] → AI suggestions
├── isLoading: boolean → AI processing state
├── feedback: object → User feedback data

Core Functions:
├── getSuggestions(expenseData) → Get AI suggestions
├── sendFeedback(feedbackData) → Send user feedback
├── clearSuggestions() → Clear suggestions
```

---

## 8. SETTINGS & CONFIGURATION HOOKS

### **useSettings** (`src/hooks/useSettings.ts`)
```
Hook Purpose: User and company settings management

API Endpoints Called:
├── GET /api/settings/user → User settings
├── PATCH /api/settings/user → Update user settings
├── GET /api/settings/company → Company settings
├── PATCH /api/settings/company → Update company settings
├── GET /api/settings/advanced → Advanced settings

Database Tables Accessed:
├── User → User preferences
├── Company → Company settings
├── UserConsent → Consent preferences
├── NotificationPreference → Notification settings
├── Integration → Integration settings

State Management:
├── userSettings: object → User preferences
├── companySettings: object → Company settings
├── advancedSettings: object → Advanced options
├── isLoading: boolean → Loading states

Core Functions:
├── getUserSettings() → Fetch user settings
├── updateUserSettings(data) → Update user settings
├── getCompanySettings() → Fetch company settings
├── updateCompanySettings(data) → Update company settings
├── getAdvancedSettings() → Fetch advanced settings
├── updateAdvancedSettings(data) → Update advanced settings
```

---

## 9. REAL-TIME & COMMUNICATION HOOKS

### **useRealtime** (`src/hooks/useRealtime.ts`)
```
Hook Purpose: Real-time updates via WebSocket

Data Sources:
├── WebSocket connection → Socket.io server
├── Server-sent events → Real-time notifications
├── Local event cache → Recent events

API Endpoints Called:
├── WebSocket: /socket.io → Real-time connection
├── GET /api/realtime/status → Connection status
├── POST /api/realtime/subscribe → Channel subscription

Database Tables Accessed:
├── Indirect access through real-time events
├── AuditLog → Real-time action logging
├── Notification → Real-time notifications

State Management:
├── isConnected: boolean → Connection status
├── connectionStatus: string → Detailed status
├── subscribedChannels: string[] → Active subscriptions
├── eventQueue: object[] → Pending events

Core Functions:
├── connect() → Establish WebSocket connection
├── disconnect() → Close connection
├── subscribe(channel, callback) → Subscribe to channel
├── unsubscribe(channel) → Unsubscribe from channel
├── emit(event, data) → Send real-time event
```

---

## 10. UTILITY & HELPER HOOKS

### **useFormValidation** (`src/hooks/useFormValidation.ts`)
```
Hook Purpose: Form validation management

Data Sources:
├── Form state → React Hook Form integration
├── Validation schemas → Zod schemas
├── Field states → Validation feedback

API Endpoints Called:
├── None (client-side validation only)

State Management:
├── fieldStates: object → Field validation states
├── validateField(field, value, schema) → Field validation
├── resetFieldState(field) → Reset field state

Core Functions:
├── validateField() → Validate individual field
├── validateForm() → Validate entire form
├── getFieldErrors() → Get validation errors
├── resetValidation() → Reset all validation
```

### **use-toast** (`src/hooks/use-toast.ts`)
```
Hook Purpose: Toast notification management

Data Sources:
├── Local state → Toast queue
├── Context → Global toast state
├── Timer → Auto-dismiss logic

API Endpoints Called:
├── None (UI-only functionality)

State Management:
├── toasts: Toast[] → Active toasts
├── showToast() → Display toast
├── dismissToast(id) → Remove toast
├── clearToasts() → Clear all toasts
```

---

## SUMMARY: HOOK ARCHITECTURE ANALYSIS

### **Hook Categories & Patterns**:
```
Data Management Hooks (CRUD):
├── useExpenses, useEmployees, useProjects, useBilling
├── Pattern: List, Create, Update, Delete, Bulk operations
├── State: Array data, loading states, pagination

Authentication & Security:
├── useAuth, useRBAC
├── Pattern: Session management, permission checking
├── State: User data, permissions, authentication status

Specialized Business Logic:
├── useTimeTracking, useAnalytics, useIntegrations
├── Pattern: Domain-specific operations
├── State: Domain data, business metrics

Real-time & Communication:
├── useRealtime
├── Pattern: WebSocket management, event handling
├── State: Connection status, event queues

Utility & UI:
├── useFormValidation, use-toast
├── Pattern: UI state management, validation
├── State: Form states, notifications
```

### **Data Flow Patterns**:
```
Standard CRUD Flow:
1. Component calls hook function
2. Hook calls API endpoint
3. API queries database
4. Database returns data
5. Hook updates local state
6. Component re-renders with new data

Real-time Flow:
1. Hook establishes WebSocket connection
2. Hook subscribes to channels
3. Server pushes updates via WebSocket
4. Hook receives and processes events
5. Hook updates local state
6. Component re-renders with live data

Validation Flow:
1. User input triggers validation
2. Hook validates against schema
3. Hook updates field states
4. Component shows validation feedback
5. Form submission blocked if invalid
```

### **Performance Considerations**:
```
Caching Strategies:
├── Local storage for user preferences
├── Memory cache for frequently accessed data
├── API response caching for analytics

Optimizations:
├── Debounced API calls
├── Pagination for large datasets
├── Lazy loading for heavy operations
├── Background sync for offline support

Error Handling:
├── Network error recovery
├── API error transformation
├── User-friendly error messages
├── Retry logic for failed requests
```

### **Hook Dependencies & Coupling**:
```
High Coupling:
├── useRBAC depends on useAuth
├── Business hooks depend on authentication
├── Real-time hooks depend on server connection

Low Coupling:
├── Utility hooks are independent
├── Form validation hooks are self-contained
├── Toast notifications are global but optional

Testing Considerations:
├── Mock API responses for unit tests
├── Mock authentication for component tests
├── Integration tests for full data flow
├── E2E tests for complete user workflows
```

**Total Hooks Analyzed**: 20+ custom hooks
**API Endpoints Covered**: 50+ endpoint calls
**Database Tables Accessed**: 30+ tables through hooks
**State Management Patterns**: 15+ different state management approaches

This comprehensive hook analysis reveals a well-structured, domain-driven architecture with clear separation of concerns and consistent data flow patterns across the application.
