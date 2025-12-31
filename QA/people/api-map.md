# API Map - People Page

## Overview
The People page is a read-only hub that displays HR statistics and navigation. It relies on the `useEmployees` hook to fetch employee, leave request, and payroll data. No direct API calls are made in the component itself.

## API Endpoints Used

### Primary Data Endpoint
**GET /employees**
- **Purpose**: Fetch all employee-related data in a single request
- **Method**: GET
- **Authentication**: Required (via api client)
- **Response Structure**:
  ```json
  {
    "employees": Employee[],
    "leaveRequests": LeaveRequest[],
    "payroll": Payroll[]
  }
  ```
- **Usage**: Called on component mount and when user changes
- **Caching**: No explicit caching (hook manages state)
- **Error Handling**: Falls back to empty arrays on error

### Real-time Subscriptions
**WebSocket Events** (via subscribeEmployees)
- **employee:updated**: Updates individual employee records
- **leave:created**: Adds new leave requests to the list
- **leave:updated**: Updates existing leave requests
- **leave:deleted**: Removes leave requests from the list

## Data Models

### Employee Interface
```typescript
interface Employee {
  id: string;
  name: string;
  email: string;
  role: string; // Role-based access levels
  department: string;
  position: string;
  salary: number;
  hireDate: string;
  status: 'Active' | 'On Leave' | 'Terminated';
  avatar?: string;
  phone?: string;
  address?: string;

  // Emergency contacts
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;

  // Benefits
  healthInsurance?: boolean;
  retirement401k?: boolean;
  paidTimeOff?: number;

  // Personal info
  dateOfBirth?: string;
  nationality?: string;
  maritalStatus?: string;

  // Manager hierarchy
  managerId?: string;
  manager?: Employee;
  directReports?: Employee[];
}
```

### LeaveRequest Interface
```typescript
interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: 'Vacation' | 'Sick' | 'Personal' | 'Maternity' | 'Paternity';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}
```

### Payroll Interface
```typescript
interface Payroll {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  grossPay: number;
  taxes: number;
  insurance: number;
  retirement: number;
  other: number;
  netPay: number;
  status: string;
  payDate: string;
  createdAt: string;
}
```

## Data Flow

### Initial Load
1. Component mounts
2. useEmployees hook checks authentication
3. If authenticated: calls GET /employees
4. Data stored in local state (employees, leaveRequests, payroll)
5. Real-time subscriptions established
6. UI renders with fetched data

### Real-time Updates
1. WebSocket events received
2. State updated optimistically
3. UI re-renders with new data
4. No additional API calls triggered

### Data Calculations
- **peopleStats**: Computed from employees and leaveRequests arrays
- **getEmployeeStats**: Available but not used on People page
- All calculations are client-side, no server-side computation

## Error Handling

### Network Errors
- API failures result in empty arrays
- No user-facing error messages
- Graceful degradation to zero counts

### Authentication Errors
- Unauthenticated users see empty state
- No API calls made for unauthenticated users

### Real-time Connection Issues
- Subscription failures don't affect initial data
- UI continues to work with cached data

## Performance Characteristics

### Request Frequency
- **Initial Load**: One request on mount
- **Real-time**: Continuous WebSocket connection
- **Re-loads**: Only on user authentication changes

### Data Volume
- **Employees**: Full list (potentially large for big companies)
- **Leave Requests**: Recent requests only (filtered client-side)
- **Payroll**: Full history (could be large)

### Optimization Opportunities
- **Pagination**: Employee list could be paginated for large organizations
- **Filtering**: Leave requests could be filtered server-side
- **Lazy Loading**: Module data could be loaded on demand

## Security Considerations

### Data Access
- All data requires authentication
- Role-based access controls likely enforced server-side
- Sensitive data (salaries, personal info) included in response

### Real-time Security
- WebSocket connections authenticated
- Event filtering based on user permissions

### Data Privacy
- Employee personal information exposed to authorized users
- No client-side data filtering beyond authentication

## Testing Considerations

### Mock Data Requirements
- Employee objects with all required fields
- Leave request arrays with various statuses
- Payroll data for calculations

### API Response Variations
- Empty arrays (no employees/requests)
- Large datasets (performance testing)
- Malformed data (error handling)

### Real-time Testing
- WebSocket connection simulation
- Event ordering and conflicts
- Offline/online state transitions