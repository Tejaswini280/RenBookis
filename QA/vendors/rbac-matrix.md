# RBAC Matrix - Vendors Page

## Executive Summary
Comprehensive RBAC matrix for the Vendors page, defining granular permissions for vendor management, bill processing, and payment operations across different user roles.

**Page Route**: `/app/vendors`
**Permission Categories**: 8 core permissions (vendor:*, bill:*, payment:*)
**Role Complexity**: 9 roles with varying access levels
**Business Impact**: Financial operations require strict access controls
**Audit Requirements**: All financial operations logged for compliance

## Permission Definitions

### Vendor Management Permissions
| Permission | Description | API Endpoints | UI Components |
|------------|-------------|---------------|---------------|
| `vendor:read` | View vendor information | GET `/api/vendors*` | All vendor display components |
| `vendor:create` | Create new vendors | POST `/api/vendors` | Add Vendor button, VendorForm modal |
| `vendor:edit` | Update vendor information | PUT `/api/vendors/:id` | Edit buttons, VendorForm modal |
| `vendor:delete` | Remove vendors | DELETE `/api/vendors/:id` | Delete buttons, confirmation dialogs |
| `vendor:manage` | Full vendor lifecycle management | All vendor endpoints | All vendor management UI |

### Bill Management Permissions
| Permission | Description | API Endpoints | UI Components |
|------------|-------------|---------------|---------------|
| `bill:read` | View bill information | GET `/api/vendors/bills*` | Bills table, bill details |
| `bill:create` | Create new bills | POST `/api/vendors/bills` | New Bill button, BillForm modal |
| `bill:edit` | Update bill information | PUT `/api/vendors/bills/:id` | Edit buttons, BillForm modal |
| `bill:delete` | Remove bills | DELETE `/api/vendors/bills/:id` | Delete actions in bulk operations |
| `bill:approve` | Approve pending bills | PUT `/api/vendors/bills/:id` | Status change actions |
| `bill:pay` | Process bill payments | POST `/api/vendors/payments` | Pay buttons, PaymentForm modal |
| `bill:bulk` | Perform bulk bill operations | POST `/api/vendors/bills/bulk` | Bulk operations bar and actions |

### Payment Management Permissions
| Permission | Description | API Endpoints | UI Components |
|------------|-------------|---------------|---------------|
| `payment:read` | View payment history | GET `/api/vendors/payments*` | Payment history (planned) |
| `payment:create` | Process payments | POST `/api/vendors/payments` | Payment forms and actions |
| `payment:manage` | Full payment management | All payment endpoints | All payment-related UI |

## Role-Based Access Matrix

### Page-Level Access
| Role | Page Access | Route Permission | Notes |
|------|-------------|------------------|-------|
| **SuperAdmin** | ✅ Full Access | None (bypass) | Complete system access, all financial operations |
| **Admin** | ✅ Full Access | None | Company-wide financial management |
| **FinanceManager** | ✅ Full Access | None | Financial operations oversight |
| **HRManager** | ⚠️ Limited Access | `vendor:read`, `bill:read` | Read-only vendor and bill access |
| **ProjectManager** | ❌ No Access | None | No vendor management responsibilities |
| **Accountant** | ✅ Read + Payment | `vendor:read`, `bill:read`, `bill:pay` | Accounting and payment processing |
| **Manager** | ✅ Read + Limited Edit | `vendor:read`, `bill:read`, `bill:create` | Department-level vendor management |
| **Employee** | ❌ No Access | None | No vendor management access |
| **Viewer** | ✅ Read Only | `vendor:read`, `bill:read` | General financial visibility |
| **Auditor** | ✅ Read Only | `vendor:read`, `bill:read`, `payment:read` | Compliance and audit access |

### Component-Level Permissions

#### Dashboard Stats Cards
| Role | Total Vendors | Pending Bills | Overdue Bills | Monthly Spending | Notes |
|------|---------------|---------------|---------------|------------------|-------|
| **SuperAdmin** | ✅ | ✅ | ✅ | ✅ | Full financial visibility |
| **Admin** | ✅ | ✅ | ✅ | ✅ | Company financial overview |
| **FinanceManager** | ✅ | ✅ | ✅ | ✅ | Financial management dashboard |
| **HRManager** | ✅ | ⚠️ Department Only | ⚠️ Department Only | ❌ | Limited to relevant bills |
| **ProjectManager** | ❌ | ❌ | ❌ | ❌ | No financial visibility |
| **Accountant** | ✅ | ✅ | ✅ | ✅ | Complete financial overview |
| **Manager** | ✅ | ⚠️ Team Related | ⚠️ Team Related | ⚠️ Team Budget | Limited scope |
| **Employee** | ❌ | ❌ | ❌ | ❌ | No financial access |
| **Viewer** | ✅ | ✅ | ✅ | ✅ | General financial visibility |
| **Auditor** | ✅ | ✅ | ✅ | ✅ | Audit and compliance access |

#### Tab-Level Access
| Role | Vendors Tab | Bills Tab | Payments Tab | Notes |
|------|-------------|-----------|--------------|-------|
| **SuperAdmin** | ✅ Full | ✅ Full | ✅ Full | All financial operations |
| **Admin** | ✅ Full | ✅ Full | ✅ Full | Company administration |
| **FinanceManager** | ✅ Full | ✅ Full | ✅ Full | Financial oversight |
| **HRManager** | ✅ Read | ✅ Read | ❌ Hidden | Limited visibility |
| **ProjectManager** | ❌ Hidden | ❌ Hidden | ❌ Hidden | No access |
| **Accountant** | ✅ Read | ✅ Read + Pay | ✅ Read | Payment processing focus |
| **Manager** | ✅ Read + Create | ✅ Read + Create | ❌ Hidden | Limited management |
| **Employee** | ❌ Hidden | ❌ Hidden | ❌ Hidden | No access |
| **Viewer** | ✅ Read | ✅ Read | ✅ Read | General visibility |
| **Auditor** | ✅ Read | ✅ Read | ✅ Read | Audit access |

### Action-Level Permissions

#### Vendor Management Actions
| Action | Required Permission | Roles Allowed | API Endpoint | UI Trigger |
|--------|-------------------|---------------|--------------|------------|
| View Vendors | `vendor:read` | All with page access | GET `/api/vendors` | Page load |
| Create Vendor | `vendor:create` | Admin, FinanceManager, Manager | POST `/api/vendors` | Add Vendor button |
| Edit Vendor | `vendor:edit` | Admin, FinanceManager, Manager | PUT `/api/vendors/:id` | Edit button |
| Delete Vendor | `vendor:delete` | Admin, FinanceManager | DELETE `/api/vendors/:id` | Delete button |
| Search Vendors | `vendor:read` | All with page access | GET `/api/vendors` (filtered) | Search input |
| Filter Vendors | `vendor:read` | All with page access | GET `/api/vendors` (filtered) | Status buttons |

#### Bill Management Actions
| Action | Required Permission | Roles Allowed | API Endpoint | UI Trigger |
|--------|-------------------|---------------|--------------|------------|
| View Bills | `bill:read` | All with bills tab access | GET `/api/vendors/bills` | Tab load |
| Create Bill | `bill:create` | Admin, FinanceManager, Manager | POST `/api/vendors/bills` | New Bill button |
| Edit Bill | `bill:edit` | Admin, FinanceManager, Manager | PUT `/api/vendors/bills/:id` | Edit button |
| Delete Bill | `bill:delete` | Admin, FinanceManager | DELETE `/api/vendors/bills/:id` | Bulk delete |
| Approve Bill | `bill:approve` | Admin, FinanceManager | PUT `/api/vendors/bills/:id` | Status change |
| Pay Bill | `bill:pay` | Admin, FinanceManager, Accountant | POST `/api/vendors/payments` | Pay button |
| Bulk Mark Paid | `bill:bulk` + `bill:pay` | Admin, FinanceManager, Accountant | POST `/api/vendors/bills/bulk` | Bulk actions |
| Bulk Mark Sent | `bill:bulk` | Admin, FinanceManager | POST `/api/vendors/bills/bulk` | Bulk actions |
| Bulk Delete | `bill:bulk` + `bill:delete` | Admin, FinanceManager | POST `/api/vendors/bills/bulk` | Bulk actions |

#### Payment Management Actions
| Action | Required Permission | Roles Allowed | API Endpoint | UI Trigger |
|--------|-------------------|---------------|--------------|------------|
| View Payments | `payment:read` | Admin, FinanceManager, Accountant, Auditor | GET `/api/vendors/payments` | Payments tab |
| Process Payment | `payment:create` | Admin, FinanceManager, Accountant | POST `/api/vendors/payments` | Payment form |

## Data Filtering & Visibility

### Company Isolation
- **All Queries**: Filtered by `req.user.companyId`
- **Cross-Company Access**: Blocked at database level
- **SuperAdmin Override**: Can access all companies

### Role-Based Data Filtering
```typescript
// Vendor visibility filtering
const getVendors = async (req, res) => {
  const { user } = req;
  const whereClause = { companyId: user.companyId };

  // Role-based filtering logic
  if (user.role === 'HRManager') {
    // HR can only see vendors related to their department
    whereClause.services = {
      hasSome: ['hr', 'benefits', 'recruiting'] // Department-specific services
    };
  } else if (user.role === 'Manager') {
    // Managers can only create/edit vendors, not delete
    // Additional filtering could be applied based on business rules
  }

  const vendors = await prisma.vendor.findMany({
    where: whereClause,
    include: {
      _count: { select: { bills: true } }
    }
  });
};

// Bill visibility filtering
const getBills = async (req, res) => {
  const { user } = req;
  const whereClause = { companyId: user.companyId };

  // Role-based filtering
  if (user.role === 'Manager') {
    // Managers can only see bills for vendors they created or related projects
    whereClause.createdBy = user.id; // Only bills they created
  }

  const bills = await prisma.bill.findMany({
    where: whereClause,
    include: {
      vendor: { select: { id: true, name: true, email: true } }
    }
  });
};
```

## Feature Flag Integration

### Planned Feature Flags
| Feature Flag | Description | Permission Required | Default State |
|--------------|-------------|-------------------|---------------|
| `vendorManagement` | Enable vendor management features | `vendor:read` | `true` |
| `billProcessing` | Enable bill processing and payments | `bill:read` | `true` |
| `bulkOperations` | Enable bulk bill operations | `bill:bulk` | `false` |
| `advancedPayments` | Enable advanced payment tracking | `payment:read` | `false` |
| `realTimeUpdates` | Enable real-time bill updates | `bill:read` | `true` |

### Flag Permission Matrix
| Role | vendorManagement | billProcessing | bulkOperations | advancedPayments | realTimeUpdates |
|------|------------------|----------------|----------------|------------------|-----------------|
| **SuperAdmin** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Admin** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **FinanceManager** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **HRManager** | ✅ | ⚠️ Limited | ❌ | ❌ | ✅ |
| **ProjectManager** | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Accountant** | ✅ | ✅ | ⚠️ Limited | ✅ | ✅ |
| **Manager** | ✅ | ⚠️ Limited | ❌ | ❌ | ✅ |
| **Employee** | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Viewer** | ✅ | ✅ | ❌ | ❌ | ✅ |
| **Auditor** | ✅ | ✅ | ❌ | ✅ | ✅ |

## Security Considerations

### Data Protection
- **Financial Data**: All bill and payment data encrypted at rest
- **PII Handling**: Vendor contact information properly secured
- **Audit Trail**: All financial operations comprehensively logged

### Access Control Validation
```typescript
// Server-side permission validation for financial operations
const validateBillPayment = async (req, res, next) => {
  const { user } = req;
  const { billId } = req.body;

  // Check if user can pay bills
  if (!await canPerformAction(user, 'bill:pay', user.companyId)) {
    return res.status(403).json({
      error: 'Insufficient permissions to process payments'
    });
  }

  // Check if bill belongs to user's company
  const bill = await prisma.bill.findFirst({
    where: { id: billId, companyId: user.companyId }
  });

  if (!bill) {
    return res.status(404).json({ error: 'Bill not found' });
  }

  // Check if bill is already paid
  if (bill.status === 'paid') {
    return res.status(400).json({ error: 'Bill is already paid' });
  }

  // Additional business rule validations
  if (bill.status !== 'approved') {
    return res.status(400).json({
      error: 'Bill must be approved before payment'
    });
  }

  req.bill = bill; // Attach for use in route handler
  next();
};
```

### Audit Logging Requirements
- **All Financial Operations**: Vendor creation, bill processing, payments
- **Permission Checks**: Failed authorization attempts logged
- **Data Changes**: Before/after values captured for compliance
- **Retention**: 7 years for financial audit requirements

## Implementation Notes

### Frontend Permission Checks
```typescript
// Component-level permission validation
const VendorsPage = () => {
  const { canAction } = useRBAC();

  return (
    <div>
      {/* Conditionally render based on permissions */}
      {canAction('vendor:create') && (
        <Button onClick={() => setIsVendorFormOpen(true)}>
          Add Vendor
        </Button>
      )}

      {/* Bills tab with conditional actions */}
      <TabsContent value="bills">
        {canAction('bill:create') && (
          <Button onClick={() => setIsBillFormOpen(true)}>
            New Bill
          </Button>
        )}

        {/* Bulk operations with permission checks */}
        {selectedBills.size > 0 && canAction('bill:bulk') && (
          <BulkOperations
            selectedItems={selectedBillObjects}
            onBulkAction={handleBulkAction}
            actions={[
              canAction('bill:pay') && {
                id: 'mark_paid',
                label: 'Mark as Paid',
                action: () => {/* ... */}
              },
              canAction('bill:delete') && {
                id: 'delete',
                label: 'Delete',
                action: () => {/* ... */}
              }
            ].filter(Boolean)}
          />
        )}
      </TabsContent>
    </div>
  );
};
```

### Backend Authorization
```typescript
// API-level permission enforcement
router.post('/vendors', authMiddleware(), authorizeAction('vendor:create'), async (req, res) => {
  // Implementation
});

router.post('/vendors/bills', authMiddleware(), authorizeAction('bill:create'), async (req, res) => {
  // Implementation
});

router.post('/vendors/payments', authMiddleware(), authorizeAction('bill:pay'), validateBillPayment, async (req, res) => {
  // Process payment
});
```

## Testing Strategy for Permissions

### Unit Testing
```typescript
describe('Vendor Permissions', () => {
  test('should allow Admin to create vendors', () => {
    const user = { role: 'Admin', companyId: 'comp1' };
    expect(canAction(user, 'vendor:create')).toBe(true);
  });

  test('should deny Employee vendor creation', () => {
    const user = { role: 'Employee', companyId: 'comp1' };
    expect(canAction(user, 'vendor:create')).toBe(false);
  });
});
```

### Integration Testing
```typescript
describe('Vendor API Permissions', () => {
  test('should allow authorized user to create vendor', async () => {
    const adminToken = await getAuthToken('admin@test.com');
    const response = await api.post('/api/vendors', {
      name: 'Test Vendor',
      email: 'test@vendor.com'
    }, { headers: { Authorization: `Bearer ${adminToken}` } });

    expect(response.status).toBe(201);
  });

  test('should deny unauthorized user vendor creation', async () => {
    const employeeToken = await getAuthToken('employee@test.com');
    const response = await api.post('/api/vendors', {
      name: 'Test Vendor',
      email: 'test@vendor.com'
    }, { headers: { Authorization: `Bearer ${employeeToken}` } });

    expect(response.status).toBe(403);
  });
});
```

### E2E Testing
```typescript
describe('Vendor Management Permissions', () => {
  test('should show Add Vendor button for Admin', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/app/vendors');

    await expect(page.locator('text=Add Vendor')).toBeVisible();
  });

  test('should hide Add Vendor button for Employee', async ({ page }) => {
    await loginAsEmployee(page);
    await page.goto('/app/vendors');

    await expect(page.locator('text=Add Vendor')).not.toBeVisible();
  });
});
```

## Monitoring & Alerting

### Permission Violation Alerts
- **Threshold**: > 5 permission violations per hour per user
- **Alert**: Security team notification
- **Action**: Review user access patterns and permissions

### Financial Operation Monitoring
- **High-Value Transactions**: Payments > $10,000 flagged
- **Bulk Operations**: Large bulk operations monitored
- **Failed Payments**: Payment processing failures tracked

## Conclusion

The Vendors page implements a comprehensive RBAC system critical for financial operations security. The permission matrix ensures proper segregation of duties while maintaining operational efficiency. SuperAdmin and Admin roles have complete access, while specialized roles like Accountant have focused permissions for payment processing.

Key security features include:
- Granular permissions for different financial operations
- Company-scoped data isolation
- Comprehensive audit logging
- Real-time permission validation
- Business rule enforcement

The system balances security requirements with usability, ensuring authorized users can efficiently manage vendor relationships and process payments while preventing unauthorized access to sensitive financial operations.
