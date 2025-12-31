# 🚨 P0 CRITICAL: Missing Employee Leave Management Endpoint

## Issue Summary
Frontend attempts to update leave requests via `PATCH /api/employees/leave/:id` but this endpoint doesn't exist in the backend, causing leave management to fail silently.

## Priority & Impact
- **Priority**: P0 (Business Critical)
- **Severity**: High (Data Loss Risk)
- **Business Impact**: HR managers cannot update leave request status
- **User Impact**: Broken leave approval workflow

## Technical Details

### Current Broken Code
**Location**: `src/hooks/useEmployees.ts` and `src/pages/Employees.tsx`
```typescript
// src/hooks/useEmployees.ts:XXX
const updateLeaveRequest = async (leaveId: string, updates: any) => {
  const response = await api.patch(`/api/employees/leave/${leaveId}`, updates);
  // This endpoint doesn't exist!
};
```

### Root Cause Analysis
1. Frontend implements leave request UI components
2. Leave request creation works (employee side)
3. Leave request viewing works (manager side)
4. **Missing**: Leave request update/approval endpoint
5. Frontend calls non-existent API, causing silent failures

### Evidence from Codebase
- `implemented_vs_documented.md` explicitly calls this out: "*PATCH /employees/leave/:id route missing but used by useEmployees.updateLeaveRequest*"
- Leave request components exist in UI but backend persistence incomplete
- Real-time events for leave changes not emitted by backend

## Remediation Steps

### Phase 1: Implement Missing Endpoint (2-3 days)
1. **Add leave update endpoint**
   ```typescript
   // server/src/routes/employees.ts - Add new route
   router.patch('/leave/:id', authMiddleware(), authorizeAction('employees:leave:approve'), async (req: any, res) => {
     const { id } = req.params;
     const updates = req.body;
     const { companyId, userId } = req.user;

     // Verify leave request belongs to company
     const leaveRequest = await prisma.leaveRequest.findFirst({
       where: { id, companyId },
       include: { employee: true }
     });

     if (!leaveRequest) {
       return res.status(404).json({ error: 'Leave request not found' });
     }

     // Update leave request
     const updatedLeave = await prisma.leaveRequest.update({
       where: { id },
       data: {
         ...updates,
         updatedAt: new Date()
       }
     });

     // Audit log
     await prisma.auditLog.create({
       data: {
         companyId,
         userId,
         action: 'leave:updated',
         resource: 'leave_request',
         resourceId: id,
         details: updates
       }
     });

     // Emit real-time event
     req.io?.to(`company-${companyId}`).emit('leave:updated', {
       leaveId: id,
       updates,
       approvedBy: userId
     });

     res.json(updatedLeave);
   });
   ```

2. **Add validation schema**
   ```typescript
   // server/src/routes/employees.ts
   const updateLeaveSchema = z.object({
     body: z.object({
       status: z.enum(['Pending', 'Approved', 'Rejected']).optional(),
       approvedBy: z.string().optional(),
       comments: z.string().optional()
     }),
     params: z.object({
       id: z.string().cuid('Invalid leave request ID')
     })
   });
   ```

### Phase 2: Add Real-time Updates (1 day)
1. **Emit WebSocket events**
   ```typescript
   // server/src/routes/employees.ts - Add to leave creation too
   req.io?.to(`company-${companyId}`).emit('leave:created', {
     leaveId: newLeave.id,
     employeeId: newLeave.employeeId,
     employeeName: newLeave.employeeName
   });
   ```

2. **Update frontend subscriptions**
   ```typescript
   // src/hooks/useEmployees.ts
   useEffect(() => {
     const handleLeaveUpdate = (data) => {
       // Update local state with real-time changes
       queryClient.invalidateQueries(['leave-requests']);
     };

     socket?.on('leave:updated', handleLeaveUpdate);
     socket?.on('leave:created', handleLeaveUpdate);

     return () => {
       socket?.off('leave:updated', handleLeaveUpdate);
       socket?.off('leave:created', handleLeaveUpdate);
     };
   }, [socket]);
   ```

### Phase 3: Testing & Validation (2 days)
1. **Add API tests for leave endpoints**
2. **Add E2E tests for leave approval workflow**
3. **Test real-time updates**

## Files to Modify
- `server/src/routes/employees.ts` (add PATCH /leave/:id endpoint)
- `src/hooks/useEmployees.ts` (validation and error handling)
- `src/pages/Employees.tsx` (error feedback)
- `tests/api/employee-crud.test.ts` (add leave tests)
- `tests/e2e/leave-workflow.e2e.test.ts` (new E2E test)

## Acceptance Criteria
- [ ] `PATCH /api/employees/leave/:id` endpoint exists and works
- [ ] Leave request approval/rejection works from UI
- [ ] Real-time updates when leave requests change
- [ ] Proper error handling for failed updates
- [ ] Audit logs created for leave changes
- [ ] E2E tests pass for complete leave workflow

## Rollback Plan
- Keep existing leave creation working
- Add feature flag for leave updates
- Gradual rollout to avoid breaking existing functionality

## Timeline
- **Week 1**: Implement leave update endpoint
- **Week 2**: Add real-time updates and testing
- **Week 3**: E2E validation and deployment

## Related Issues
- LEAVE-001: Complete leave request management
- REALTIME-002: Add WebSocket events for leave changes
- TEST-003: Add leave workflow E2E tests
