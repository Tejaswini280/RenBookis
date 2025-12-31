import { Router, Request, Response } from 'express';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';
import { RBACService } from '../services/rbacService.js';
import { prisma } from '../config/prisma.js';
import multer from 'multer';
import vision from '@google-cloud/vision';
import { asyncHandler, AppError, convertPrismaError } from '../utils/errors.js';
import PayrollCalculationService, { TaxCalculationService } from '../services/payrollCalculationService.js';
import { GlobalizationService } from '../services/globalizationService.js';
import { TimelineService } from '../services/timelineService.js';
import { CurrencyExchangeService } from '../services/currencyExchangeService.js';
import { format, parseISO, endOfMonth, subMonths } from 'date-fns';

const router = Router();
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

// ===========================================
// PAYROLL LISTING ENDPOINTS (missing in FE)
// ===========================================

// GET /api/employees/payroll - List payroll records (admin/manager)
router.get('/payroll',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { page = 1, limit = 20, employeeId, period, status } = req.query as any;

      const where: any = { companyId };
      if (employeeId) where.employeeId = String(employeeId);
      if (period) where.period = String(period);
      if (status) where.status = String(status);

      const pageNum = Math.max(parseInt(String(page), 10) || 1, 1);
      const limitNum = Math.min(Math.max(parseInt(String(limit), 10) || 20, 1), 100);

      const [records, total] = await Promise.all([
        prisma.payroll.findMany({
          where,
          orderBy: [{ period: 'desc' }, { createdAt: 'desc' }],
          skip: (pageNum - 1) * limitNum,
          take: limitNum,
        }),
        prisma.payroll.count({ where })
      ]);

      return res.json({
        payroll: records,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      });
    } catch (error) {
      console.error('Failed to list payroll:', error);
      return res.status(500).json({ error: 'Failed to list payroll' });
    }
  }
);

// GET /api/employees/payroll/me - List payroll for current user
router.get('/payroll/me',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId, id: userId } = req.user as { companyId: string; id: string };

      // Lookup employeeId for current user
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { employeeId: true }
      });

      if (!user?.employeeId) {
        return res.json({ payroll: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } });
      }

      const { page = 1, limit = 20, period, status } = req.query as any;
      const pageNum = Math.max(parseInt(String(page), 10) || 1, 1);
      const limitNum = Math.min(Math.max(parseInt(String(limit), 10) || 20, 1), 100);

      const where: any = { companyId, employeeId: user.employeeId };
      if (period) where.period = String(period);
      if (status) where.status = String(status);

      const [records, total] = await Promise.all([
        prisma.payroll.findMany({
          where,
          orderBy: [{ period: 'desc' }, { createdAt: 'desc' }],
          skip: (pageNum - 1) * limitNum,
          take: limitNum,
        }),
        prisma.payroll.count({ where })
      ]);

      return res.json({
        payroll: records,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      });
    } catch (error) {
      console.error('Failed to list current user payroll:', error);
      return res.status(500).json({ error: 'Failed to list current user payroll' });
    }
  }
);

// Update leave request (approve/reject/modify)
router.patch('/leave/:id', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId, id: userId, permissions } = req.user as { companyId: string; id: string; permissions: string[] };
    const { id } = req.params;
    const { status, approvedBy, notes, startDate, endDate, leaveType, reason } = req.body;

    const existing = await prisma.leaveRequest.findFirst({
      where: { id },
      include: { employee: true }
    });

    if (!existing || existing.employee.companyId !== companyId) {
      return res.status(404).json({ error: 'Leave request not found' });
    }

    // Check permissions
    const canUpdateOwn = permissions.includes('leave:update');
    const canApprove = permissions.includes('leave:approve');
    const isOwner = existing.employeeId === userId;

    // Users can only update their own requests (not status), managers can approve/reject
    if (status !== undefined && !canApprove) {
      return res.status(403).json({ error: 'Insufficient permissions to approve leave requests' });
    }

    if (isOwner && !canUpdateOwn) {
      return res.status(403).json({ error: 'Insufficient permissions to update leave requests' });
    }

    // Non-owners can only approve/reject (change status), not modify other fields
    if (!isOwner && status === undefined) {
      return res.status(403).json({ error: 'Only the request owner can modify leave request details' });
    }

    // Build update data
    const updateData: any = {};
    if (status !== undefined) updateData.status = status;
    if (approvedBy !== undefined) updateData.approvedBy = approvedBy;
    if (notes !== undefined) updateData.notes = notes;
    if (startDate !== undefined) updateData.startDate = new Date(startDate);
    if (endDate !== undefined) updateData.endDate = new Date(endDate);
    if (leaveType !== undefined) updateData.leaveType = leaveType;
    if (reason !== undefined) updateData.reason = reason;

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: updateData,
      include: {
        employee: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    // Create timeline events for leave status changes
    try {
      if (status !== undefined && status !== existing.status) {
        const eventType = status === 'Approved' ? 'LEAVE_APPROVED' : status === 'Rejected' ? 'LEAVE_REJECTED' : 'LEAVE_REQUESTED';
        const title = status === 'Approved' ? 'Leave Approved' : status === 'Rejected' ? 'Leave Rejected' : 'Leave Updated';
        const description = `${existing.type} leave ${status.toLowerCase()} for ${existing.days} days`;

        const timelineEvent = await prisma.employeeTimeline.create({
          data: {
            employeeId: existing.employeeId,
            companyId,
            eventType,
            title,
            description,
            category: 'LEAVE',
            eventData: {
              leaveRequestId: id,
              type: existing.type,
              days: existing.days,
              status: status,
              approvedBy: req.user?.name || 'System',
              notes: notes,
            },
            eventDate: new Date(),
            tags: ['leave', existing.type.toLowerCase(), status.toLowerCase()],
          },
        });

        // Emit real-time timeline event
        try {
          (req as any).io.to(`company:${companyId}`).emit('timeline:event:created', timelineEvent);
        } catch (ioError) {
          console.warn('Failed to emit leave status timeline event:', ioError);
        }
      }
    } catch (timelineError) {
      console.warn('Failed to create leave status timeline event:', timelineError);
    }

    // Emit real-time update
    try {
      (req as any).io.to(`company:${companyId}`).emit('leave:updated', updated);
    } catch {}

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user?.id,
        companyId,
        action: 'leave:updated',
        resource: 'leave_request',
        severity: 'LOW',
        details: {
          leaveRequestId: id,
          changes: updateData,
          employeeId: existing.employeeId
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent') || ''
      }
    });

    return res.json(updated);
  } catch (error) {
    console.error('Failed to update leave request:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(500).json({ error: 'Failed to update leave request' });
  }
});

// Delete leave request
router.delete('/leave/:id', enhancedAuthMiddleware(undefined, ['leave:delete']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { id } = req.params;

    const existing = await prisma.leaveRequest.findFirst({
      where: { id },
      include: { employee: true }
    });

    if (!existing || existing.employee.companyId !== companyId) {
      return res.status(404).json({ error: 'Leave request not found' });
    }

    await prisma.leaveRequest.delete({ where: { id } });
    try { (req as any).io.to(`company:${companyId}`).emit('leave:deleted', { id }); } catch {}
    return res.json({ ok: true });
  } catch (error) {
    console.error('Failed to delete leave request:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(500).json({ error: 'Failed to delete leave request' });
  }
});

// Validation helper functions
const validateEmployeeData = (payload: any) => {
  const errors: string[] = [];
  
  // Validate name
  if (!payload.name || typeof payload.name !== 'string' || payload.name.trim().length === 0) {
    errors.push('Name is required and cannot be empty');
  }
  
  // Validate email
  if (!payload.email || typeof payload.email !== 'string') {
    errors.push('Email is required');
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(payload.email)) {
      errors.push('Email must be a valid email address');
    }
  }
  
  // Validate role
  if (!payload.role || typeof payload.role !== 'string') {
    errors.push('Role is required');
  } else {
    const validRoles = ['Admin', 'Manager', 'Employee', 'Accountant'];
    if (!validRoles.includes(payload.role)) {
      errors.push('Role must be one of: Admin, Manager, Employee, Accountant');
    }
  }
  
  // Validate department
  if (!payload.department || typeof payload.department !== 'string' || payload.department.trim().length === 0) {
    errors.push('Department is required and cannot be empty');
  }
  
  // Validate position
  if (!payload.position || typeof payload.position !== 'string' || payload.position.trim().length === 0) {
    errors.push('Position is required and cannot be empty');
  }
  
  // Validate salary
  if (payload.salary !== undefined) {
    const salary = Number(payload.salary);
    if (isNaN(salary) || salary < 0) {
      errors.push('Salary must be a non-negative number');
    }
  }
  
  // Validate hire date
  if (payload.hireDate) {
    const hireDate = new Date(payload.hireDate);
    if (isNaN(hireDate.getTime())) {
      errors.push('Invalid hire date format');
    }
  }
  
  // Validate phone (optional)
  if (payload.phone && typeof payload.phone !== 'string') {
    errors.push('Phone must be a string');
  }
  
  // Validate address (optional)
  if (payload.address && typeof payload.address !== 'string') {
    errors.push('Address must be a string');
  }
  
  return errors;
};

const validateLeaveRequestData = (payload: any) => {
  const errors: string[] = [];
  
  // Validate employee ID
  if (!payload.employeeId || typeof payload.employeeId !== 'string') {
    errors.push('Employee ID is required');
  }
  
  // Validate type
  if (!payload.type || typeof payload.type !== 'string') {
    errors.push('Leave type is required');
  }
  
  // Validate start date
  if (!payload.startDate) {
    errors.push('Start date is required');
  } else {
    const startDate = new Date(payload.startDate);
    if (isNaN(startDate.getTime())) {
      errors.push('Invalid start date format');
    } else {
      // Validate start date is not in the past
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (startDate < today) {
        errors.push('Start date cannot be in the past');
      }
    }
  }
  
  // Validate end date
  if (!payload.endDate) {
    errors.push('End date is required');
  } else {
    const endDate = new Date(payload.endDate);
    if (isNaN(endDate.getTime())) {
      errors.push('Invalid end date format');
    } else {
      // Validate end date is after start date
      if (payload.startDate) {
        const startDate = new Date(payload.startDate);
        if (endDate < startDate) {
          errors.push('End date must be after start date');
        }
        
        // Validate date range is reasonable (not more than 1 year)
        const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays > 365) {
          errors.push('Leave request cannot exceed 1 year');
        }
      }
    }
  }
  
  // Validate reason
  if (!payload.reason || typeof payload.reason !== 'string' || payload.reason.trim().length === 0) {
    errors.push('Reason is required and cannot be empty');
  }
  
  return errors;
};

const validatePayrollData = (payload: any) => {
  const errors: string[] = [];
  
  // Validate employee ID
  if (!payload.employeeId || typeof payload.employeeId !== 'string') {
    errors.push('Employee ID is required');
  }
  
  // Validate period
  if (!payload.period || typeof payload.period !== 'string') {
    errors.push('Payroll period is required');
  }
  
  // Validate gross pay
  if (payload.grossPay !== undefined) {
    const grossPay = Number(payload.grossPay);
    if (isNaN(grossPay) || grossPay < 0) {
      errors.push('Gross pay must be a non-negative number');
    }
  }
  
  // Validate net pay
  if (payload.netPay !== undefined) {
    const netPay = Number(payload.netPay);
    if (isNaN(netPay) || netPay < 0) {
      errors.push('Net pay must be a non-negative number');
    }
  }
  
  // Validate pay date
  if (payload.payDate) {
    const payDate = new Date(payload.payDate);
    if (isNaN(payDate.getTime())) {
      errors.push('Invalid pay date format');
    }
  }
  
  // Validate mathematical consistency
  if (payload.grossPay !== undefined && payload.netPay !== undefined && 
      payload.taxes !== undefined && payload.insurance !== undefined && 
      payload.retirement !== undefined && payload.other !== undefined) {
    
    const grossPay = Number(payload.grossPay);
    const netPay = Number(payload.netPay);
    const taxes = Number(payload.taxes);
    const insurance = Number(payload.insurance);
    const retirement = Number(payload.retirement);
    const other = Number(payload.other);
    
    const totalDeductions = taxes + insurance + retirement + other;
    const calculatedNetPay = grossPay - totalDeductions;
    
    // Allow for small rounding differences (within $0.01)
    if (Math.abs(calculatedNetPay - netPay) > 0.01) {
      errors.push(`Net pay calculation mismatch. Expected: $${calculatedNetPay.toFixed(2)}, Provided: $${netPay.toFixed(2)}`);
    }
    
    // Validate that net pay doesn't exceed gross pay
    if (netPay > grossPay) {
      errors.push('Net pay cannot exceed gross pay');
    }
  }
  
  return errors;
};

router.get('/', enhancedAuthMiddleware(undefined, ['employees:view']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };

    const employees = await prisma.employee.findMany({
      where: { companyId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        position: true,
        salary: true,
        hireDate: true,
        status: true,
        avatar: true,
        phone: true,
        address: true,
        managerId: true,
        departmentId: true,
        teamId: true,
        createdAt: true,
        // Include related data using joins instead of separate queries
        manager: {
          select: { id: true, name: true, email: true }
        },
        user: {
          select: { id: true, name: true, email: true }
        },
        departmentEntity: {
          select: { id: true, name: true }
        },
        teamEntity: {
          select: { id: true, name: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const leaveRequests = await prisma.leaveRequest.findMany({
      where: { employee: { companyId } },
      include: {
        employee: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    const payroll = await prisma.payroll.findMany({
      where: { employee: { companyId } },
      include: {
        employee: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    res.json({ employees, leaveRequests, payroll });
  } catch (error) {
    console.error('Failed to fetch employees:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

// Get employee hierarchy
router.get('/hierarchy', enhancedAuthMiddleware(undefined, ['employees:view']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };

    // Get all employees with their manager relationships
    const employees = await prisma.employee.findMany({
      where: { companyId },
      include: {
        manager: {
          select: { id: true, name: true, email: true, role: true, department: true }
        },
        directReports: {
          select: { id: true, name: true, email: true, role: true, department: true, position: true }
        },
        departmentEntity: {
          select: { id: true, name: true }
        },
        teamEntity: {
          select: { id: true, name: true }
        }
      },
      orderBy: { name: 'asc' }
    });

    // Build hierarchy structure
    const hierarchy = employees
      .filter((emp: any) => !emp.managerId) // Top-level employees (no manager)
      .map((emp: any) => ({
        id: emp.id,
        name: emp.name,
        email: emp.email,
        role: emp.role,
        department: emp.department,
        position: emp.position,
        departmentName: emp.departmentEntity?.name,
        teamName: emp.teamEntity?.name,
        children: emp.directReports.map((report: any) => ({
          id: report.id,
          name: report.name,
          email: report.email,
          role: report.role,
          department: report.department,
          position: report.position,
          children: [] // For now, we don't go deeper than 2 levels
        }))
      }));

    res.json(hierarchy);
  } catch (error) {
    console.error('Failed to fetch employee hierarchy:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch employee hierarchy' });
  }
});

router.post('/', enhancedAuthMiddleware(undefined, ['employees:create']), asyncHandler(async (req: Request, res: Response) => {
  const { companyId } = req.user as { companyId: string };
  const payload = req.body || {};

  // Validate input data
  const validationErrors = validateEmployeeData(payload);
  if (validationErrors.length > 0) {
    throw AppError.validation('Validation failed', { fields: validationErrors });
  }

  // Check for duplicate email within company
  const existingEmployee = await prisma.employee.findFirst({
    where: { email: payload.email, companyId }
  });

  if (existingEmployee) {
    throw AppError.conflict('Employee with this email already exists', {
      field: 'email',
      value: payload.email
    });
  }

  // Get company name for timeline event
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { name: true }
  });

  const data = {
    name: String(payload.name).trim(),
    email: String(payload.email).toLowerCase().trim(),
    role: payload.role,
    department: String(payload.department).trim(),
    position: String(payload.position).trim(),
    salary: payload.salary != null ? Number(payload.salary) : 0,
    hireDate: payload.hireDate ? new Date(payload.hireDate) : new Date(),
    status: payload.status || 'Active',
    avatar: payload.avatar || null,
    phone: payload.phone || null,
    address: payload.address || null,
    managerId: payload.managerId || null,
    emergencyContact: payload.emergencyContact ? JSON.parse(JSON.stringify(payload.emergencyContact)) : null,
    benefits: payload.benefits ? JSON.parse(JSON.stringify(payload.benefits)) : null,
    companyId,
  };

  // Validate manager belongs to same company if provided
  if (data.managerId) {
    const manager = await prisma.employee.findFirst({
      where: { id: data.managerId, companyId }
    });
    if (!manager) {
      throw AppError.notFound('Manager not found in your company', {
        managerId: data.managerId,
        companyId
      });
    }
  }

  const created = await prisma.employee.create({
    data,
    include: {
      manager: {
        select: { id: true, name: true, email: true }
      },
      departmentEntity: {
        select: { id: true, name: true }
      },
      teamEntity: {
        select: { id: true, name: true }
      }
    }
  });

  // Create timeline event for new hire
  try {
    const timelineEvent = await TimelineService.createHireEvent(created.id, companyId, {
      position: data.position,
      department: data.department,
      salary: data.salary,
      hireDate: data.hireDate,
      companyName: company?.name || 'the company', // Could be enhanced to get actual company name
    });

    // Emit real-time timeline event
    try {
      (req as any).io.to(`company:${companyId}`).emit('timeline:event:created', timelineEvent);
    } catch (ioError) {
      console.warn('Failed to emit hire timeline event:', ioError);
    }
  } catch (timelineError) {
    console.warn('Failed to create hire timeline event:', timelineError);
  }

  try { (req as any).io.to(`company:${companyId}`).emit('employee:created', created); } catch {}
  res.status(201).json(created);
}));

router.patch('/:id', enhancedAuthMiddleware(undefined, ['employees:update']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { id } = req.params;
    const payload = req.body || {};

    // First, verify the employee belongs to the user's company
    const existingEmployee = await prisma.employee.findFirst({
      where: { id, companyId }
    });

    if (!existingEmployee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    // Validate updates if provided
    if (Object.keys(payload).length > 0) {
      const validationErrors = validateEmployeeData(payload);
      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: 'Validation failed',
          details: validationErrors
        });
      }
    }

    const data: any = {};

    // Only update provided fields
    if (payload?.name !== undefined) data.name = String(payload.name).trim();
    if (payload?.email !== undefined) data.email = String(payload.email).toLowerCase().trim();
    if (payload?.role !== undefined) data.role = payload.role;
    if (payload?.department !== undefined) data.department = String(payload.department).trim();
    if (payload?.position !== undefined) data.position = String(payload.position).trim();
    if (payload?.salary !== undefined) data.salary = Number(payload.salary);
    if (payload?.hireDate !== undefined) data.hireDate = new Date(payload.hireDate);
    if (payload?.status !== undefined) data.status = payload.status;
    if (payload?.avatar !== undefined) data.avatar = payload.avatar;
    if (payload?.phone !== undefined) data.phone = payload.phone;
    if (payload?.address !== undefined) data.address = payload.address;
    if (payload?.managerId !== undefined) data.managerId = payload.managerId;
    if (payload?.emergencyContact !== undefined) data.emergencyContact = payload.emergencyContact ? JSON.parse(JSON.stringify(payload.emergencyContact)) : null;
    if (payload?.benefits !== undefined) data.benefits = payload.benefits ? JSON.parse(JSON.stringify(payload.benefits)) : null;

    // Check for duplicate email if email is being updated
    if (data.email) {
      const existingEmployee = await prisma.employee.findFirst({
        where: { email: data.email, companyId, NOT: { id } }
      });

      if (existingEmployee) {
        return res.status(400).json({ error: 'Employee with this email already exists in your company' });
      }
    }

    // Validate manager belongs to same company if provided
    if (data.managerId) {
      const manager = await prisma.employee.findFirst({
        where: { id: data.managerId, companyId }
      });
      if (!manager) {
        return res.status(400).json({ error: 'Manager not found in your company' });
      }
    }

      const updated = await prisma.employee.update({
      where: { id, companyId },
      data,
      include: {
        manager: {
          select: { id: true, name: true, email: true }
        },
        departmentEntity: {
          select: { id: true, name: true }
        },
        teamEntity: {
          select: { id: true, name: true }
        }
      }
    });

    // Create timeline events for significant updates
    try {
      // Salary change event
      if (data.salary !== undefined && existingEmployee.salary !== data.salary) {
        const timelineEvent = await TimelineService.createSalaryChangeEvent(id, companyId, {
          oldSalary: existingEmployee.salary || 0,
          newSalary: data.salary,
          effectiveDate: new Date(),
        });

        // Emit real-time timeline event
        try {
          (req as any).io.to(`company:${companyId}`).emit('timeline:event:created', timelineEvent);
        } catch (ioError) {
          console.warn('Failed to emit salary change timeline event:', ioError);
        }
      }

      // Promotion/demotion event
      if ((data.position !== undefined && existingEmployee.position !== data.position) ||
          (data.department !== undefined && existingEmployee.department !== data.department)) {
        const isPromotion = data.salary && data.salary > (existingEmployee.salary || 0);
        const timelineEvent = await TimelineService.createPromotionEvent(id, companyId, {
          oldPosition: existingEmployee.position,
          newPosition: data.position || existingEmployee.position,
          oldDepartment: existingEmployee.department,
          newDepartment: data.department || existingEmployee.department,
          salaryIncrease: isPromotion ? (Number(data.salary) - Number(existingEmployee.salary || 0)) : undefined,
          effectiveDate: new Date(),
        });

        // Emit real-time timeline event
        try {
          (req as any).io.to(`company:${companyId}`).emit('timeline:event:created', timelineEvent);
        } catch (ioError) {
          console.warn('Failed to emit promotion timeline event:', ioError);
        }
      }

      // Profile update event for other changes
      const updatedFields = Object.keys(data);
      if (updatedFields.length > 0 && !updatedFields.includes('salary') && !updatedFields.includes('position') && !updatedFields.includes('department')) {
        const timelineEvent = await TimelineService.createProfileUpdateEvent(id, companyId, {
          fields: updatedFields,
          updatedBy: req.user?.name || 'System',
          updateDate: new Date(),
        });

        // Emit real-time timeline event
        try {
          (req as any).io.to(`company:${companyId}`).emit('timeline:event:created', timelineEvent);
        } catch (ioError) {
          console.warn('Failed to emit profile update timeline event:', ioError);
        }
      }
    } catch (timelineError) {
      console.warn('Failed to create timeline event:', timelineError);
    }

    try { (req as any).io.to(`company:${companyId}`).emit('employee:updated', updated); } catch {}
    res.json(updated);
  } catch (error) {
    console.error('Failed to update employee:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to update employee' });
  }
});

router.delete('/:id', enhancedAuthMiddleware(undefined, ['employees:delete']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { id } = req.params;

    // Verify the employee belongs to the user's company
    const existingEmployee = await prisma.employee.findFirst({
      where: { id, companyId }
    });

    if (!existingEmployee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    await prisma.employee.delete({ where: { id, companyId } });
    try { (req as any).io.to(`company:${companyId}`).emit('employee:updated', { id, deleted: true }); } catch {}
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to delete employee:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to delete employee' });
  }
});

// Leave requests
router.post('/leave', enhancedAuthMiddleware(undefined, ['leave:create']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const payload = req.body || {};

    // Validate input data
    const validationErrors = validateLeaveRequestData(payload);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validationErrors
      });
    }

    // Verify employee belongs to company
    const employee = await prisma.employee.findFirst({
      where: { id: payload.employeeId, companyId }
    });

    if (!employee) {
      return res.status(400).json({ error: 'Employee not found in your company' });
    }

    const startDate = new Date(payload.startDate);
    const endDate = new Date(payload.endDate);
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Enforce leave quotas from company settings.rbac or security JSON blob
    try {
      const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: { security: true }
      });
      const sec = (company?.security || {});
      const quotas = (typeof sec === 'object' && sec !== null && 'leaveQuotas' in sec ? sec.leaveQuotas : {}) || {}; // { "Annual": 20, ... }
      const typeKey = String(payload.type || '').trim();
      const limit = (quotas as any)?.[typeKey];
      if (limit != null && (req.user as any).role !== 'Admin') {
        const approvedDaysAgg = await prisma.leaveRequest.aggregate({
          where: { employeeId: payload.employeeId, status: 'Approved', type: typeKey },
          _sum: { days: true }
        });
        const used = Number(approvedDaysAgg._sum.days || 0);
        if (used + days > limit) {
          return res.status(400).json({ error: 'Over quota', message: `Quota for ${typeKey} is ${limit} days, used ${used}, requested ${days}` });
        }
      }
    } catch {}

    const data = {
      employeeId: payload.employeeId,
      employeeName: employee.name,
      companyId,
      type: payload.type,
      startDate,
      endDate,
      days,
      reason: String(payload.reason).trim(),
      status: 'Pending',
      company: { connect: { id: companyId } },
      employee: { connect: { id: payload.employeeId } }
    };

    const created = await prisma.leaveRequest.create({ data: data as any });

    // Create timeline event for leave request
    try {
      const timelineEvent = await TimelineService.createLeaveEvent(payload.employeeId, companyId, {
        type: payload.type,
        startDate: payload.startDate,
        endDate: payload.endDate,
        days: days,
        reason: payload.reason,
      });

      // Emit real-time timeline event
      try {
        (req as any).io.to(`company:${companyId}`).emit('timeline:event:created', timelineEvent);
      } catch (ioError) {
        console.warn('Failed to emit leave timeline event:', ioError);
      }
    } catch (timelineError) {
      console.warn('Failed to create leave timeline event:', timelineError);
    }

    try { (req as any).io.to(`company:${companyId}`).emit('leave:created', created); } catch {}
    res.json(created);
  } catch (error) {
    console.error('Failed to create leave request:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to create leave request' });
  }
});

// REMOVED: Duplicate PATCH endpoint - using the comprehensive one above (lines 111-193)

// Payroll
router.post('/payroll', enhancedAuthMiddleware(undefined, ['payroll:create']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const payload = req.body || {};

    // Validate input data
    const validationErrors = validatePayrollData(payload);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validationErrors
      });
    }

    // Verify employee belongs to company
    const employee = await prisma.employee.findFirst({
      where: { id: payload.employeeId, companyId }
    });

    if (!employee) {
      return res.status(400).json({ error: 'Employee not found in your company' });
    }

    const data = {
      employeeId: payload.employeeId,
      employeeName: employee.name,
      companyId,
      period: payload.period,
      grossPay: Number(payload.grossPay || 0),
      taxes: Number(payload.taxes || 0),
      insurance: Number(payload.insurance || 0),
      retirement: Number(payload.retirement || 0),
      other: Number(payload.other || 0),
      netPay: Number(payload.netPay || 0),
      status: payload.status || 'Pending',
      payDate: payload.payDate ? new Date(payload.payDate) : new Date(),
      company: { connect: { id: companyId } },
      employee: { connect: { id: payload.employeeId } }
    };

    const created = await prisma.payroll.create({ data: data as any });
    res.json(created);
  } catch (error) {
    console.error('Failed to create payroll:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to create payroll' });
  }
});

// Calculate payroll based on work tracking data
router.post('/payroll/calculate',
  enhancedAuthMiddleware(undefined, ['payroll:create']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { employeeId, period, hourlyRate, overtimeRate } = req.body;

      if (!employeeId || !period) {
        return res.status(400).json({ error: 'employeeId and period are required' });
      }

      const payrollService = new PayrollCalculationService(prisma);
      const calculation = await payrollService.calculatePayrollFromWorkTracking({
        employeeId,
        companyId,
        period,
        hourlyRate: hourlyRate ? Number(hourlyRate) : undefined,
        overtimeRate: overtimeRate ? Number(overtimeRate) : 1.5,
      });

      res.json(calculation);
    } catch (error) {
      console.error('Failed to calculate payroll:', error);
      res.status(500).json({
        error: 'Failed to calculate payroll',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Auto-generate payroll for all employees
router.post('/payroll/auto-generate',
  enhancedAuthMiddleware(undefined, ['payroll:create']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { period, defaultHourlyRate, overtimeRate, includeInactive } = req.body;

      if (!period) {
        return res.status(400).json({ error: 'period is required' });
      }

      const payrollService = new PayrollCalculationService(prisma);
      const results = await payrollService.autoGeneratePayrollForCompany(companyId, period, {
        defaultHourlyRate: defaultHourlyRate ? Number(defaultHourlyRate) : undefined,
        overtimeRate: overtimeRate ? Number(overtimeRate) : 1.5,
        includeInactive: includeInactive || false,
      });

      res.json({
        message: 'Payroll generation completed',
        results,
        successCount: results.filter(r => !r.error).length,
        errorCount: results.filter(r => r.error).length,
      });
    } catch (error) {
      console.error('Failed to auto-generate payroll:', error);
      res.status(500).json({
        error: 'Failed to auto-generate payroll',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Get work tracking summary for payroll calculation
router.get('/work-tracking-summary/:employeeId',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { employeeId } = req.params;
      const { period } = req.query;

      if (!period || typeof period !== 'string') {
        return res.status(400).json({ error: 'period query parameter is required' });
      }

      const payrollService = new PayrollCalculationService(prisma);
      const summary = await payrollService.getWorkTrackingSummary(employeeId, companyId, period);

      res.json(summary);
    } catch (error) {
      console.error('Failed to get work tracking summary:', error);
      res.status(500).json({
        error: 'Failed to get work tracking summary',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Approve or reject payroll
router.patch('/payroll/:payrollId/status',
  enhancedAuthMiddleware(undefined, ['payroll:approve']),
  async (req: Request, res: Response) => {
    try {
      const { companyId, id: userId } = req.user as { companyId: string; id: string };
      const { payrollId } = req.params;
      const { status, notes } = req.body;

      if (!['Approved', 'Rejected'].includes(status)) {
        return res.status(400).json({ error: 'Status must be Approved or Rejected' });
      }

      // Find and update the payroll record
      const payroll = await prisma.payroll.findFirst({
        where: { id: payrollId, companyId },
        include: { employee: true },
      });

      if (!payroll) {
        return res.status(404).json({ error: 'Payroll record not found' });
      }

      const updatedPayroll = await prisma.payroll.update({
        where: { id: payrollId },
        data: {
          status,
          ...(notes && { notes }),
        },
      });

      // Audit log the approval/rejection
      await prisma.auditLog.create({
        data: {
          userId,
          companyId,
          action: `payroll:${status.toLowerCase()}`,
          resource: 'payroll',
          severity: 'MEDIUM',
          details: {
            payrollId,
            employeeId: payroll.employeeId,
            employeeName: payroll.employeeName,
            period: payroll.period,
            amount: payroll.netPay,
            status,
            notes,
          },
          ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || '',
        },
      });

      res.json(updatedPayroll);
    } catch (error) {
      console.error('Failed to update payroll status:', error);
      res.status(500).json({
        error: 'Failed to update payroll status',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Get payroll for approval (managers)
router.get('/payroll/pending-approval',
  enhancedAuthMiddleware(undefined, ['payroll:approve']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { page = 1, limit = 20 } = req.query;

      const [payrollRecords, total] = await Promise.all([
        prisma.payroll.findMany({
          where: {
            companyId,
            status: { in: ['Pending', 'Draft'] },
          },
          include: {
            employee: {
              select: {
                name: true,
                email: true,
                department: true,
                position: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip: (parseInt(page as string) - 1) * parseInt(limit as string),
          take: parseInt(limit as string),
        }),
        prisma.payroll.count({
          where: {
            companyId,
            status: { in: ['Pending', 'Draft'] },
          },
        }),
      ]);

      res.json({
        payroll: payrollRecords,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          pages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error) {
      console.error('Failed to get pending payroll:', error);
      res.status(500).json({
        error: 'Failed to get pending payroll',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Get payroll reports
router.get('/payroll/reports',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { period, department, status, groupBy = 'employee' } = req.query;

      let where: any = { companyId };

      if (period) where.period = period;
      if (status) where.status = status;

      if (department) {
        where.employee = {
          department: department,
        };
      }

      const payrollRecords = await prisma.payroll.findMany({
        where,
        include: {
          employee: {
            select: {
              name: true,
              email: true,
              department: true,
              position: true,
            },
          },
        },
        orderBy: [
          { period: 'desc' },
          { employee: { name: 'asc' } },
        ],
      });

      // Group and aggregate data
      const report: any = {
        summary: {
          totalRecords: payrollRecords.length,
          totalGrossPay: payrollRecords.reduce((sum: any, p: any) => sum + Number(p.grossPay || 0), 0),
          totalNetPay: payrollRecords.reduce((sum: any, p: any) => sum + Number(p.netPay || 0), 0),
          totalDeductions: payrollRecords.reduce((sum, p) => sum + (Number(p.taxes || 0) + Number(p.insurance || 0) + Number(p.retirement || 0) + Number(p.other || 0)), 0),
          averageGrossPay: payrollRecords.length > 0 ?
            payrollRecords.reduce((sum: any, p: any) => sum + Number(p.grossPay || 0), 0) / payrollRecords.length : 0,
        },
        records: payrollRecords,
      };

      // Add grouping if requested
      if (groupBy === 'department') {
        const groupedByDept = payrollRecords.reduce((acc: any, record: any) => {
          const dept = record.employee?.department || 'Unknown';
          if (!acc[dept]) {
            acc[dept] = {
              department: dept,
              count: 0,
              totalGrossPay: 0,
              totalNetPay: 0,
              averageGrossPay: 0,
            };
          }
          acc[dept].count++;
          acc[dept].totalGrossPay += Number(record.grossPay || 0);
          acc[dept].totalNetPay += Number(record.netPay || 0);
          acc[dept].averageGrossPay = acc[dept].totalGrossPay / acc[dept].count;
          return acc;
        }, {} as Record<string, any>);

        report.departmentBreakdown = Object.values(groupedByDept);
      } else if (groupBy === 'period') {
        const groupedByPeriod = payrollRecords.reduce((acc, record) => {
          const period = record.period;
          if (!acc[period]) {
            acc[period] = {
              period,
              count: 0,
              totalGrossPay: 0,
              totalNetPay: 0,
              averageGrossPay: 0,
            };
          }
          acc[period].count++;
          acc[period].totalGrossPay += Number(record.grossPay || 0);
          acc[period].totalNetPay += Number(record.netPay || 0);
          acc[period].averageGrossPay = acc[period].totalGrossPay / acc[period].count;
          return acc;
        }, {} as Record<string, any>);

        report.periodBreakdown = Object.values(groupedByPeriod);
      }

      res.json(report);
    } catch (error) {
      console.error('Failed to generate payroll report:', error);
      res.status(500).json({
        error: 'Failed to generate payroll report',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Get payroll analytics
router.get('/payroll/analytics',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { months = 12 } = req.query;

      // Get payroll data for the last N months
      const monthsAgo = new Date();
      monthsAgo.setMonth(monthsAgo.getMonth() - parseInt(months as string));

      const payrollRecords = await prisma.payroll.findMany({
        where: {
          companyId,
          payDate: {
            gte: monthsAgo,
          },
          status: 'Paid', // Only include paid payrolls for analytics
        },
        include: {
          employee: {
            select: {
              department: true,
              position: true,
            },
          },
        },
        orderBy: { payDate: 'asc' },
      });

      // Calculate analytics
      const analytics: any = {
        monthlyTrends: [],
        departmentComparison: {},
        positionComparison: {},
        topEarners: [],
      };

      // Monthly trends
      const monthlyData = payrollRecords.reduce((acc, record) => {
        const monthKey = record.period;
        if (!acc[monthKey]) {
          acc[monthKey] = {
            period: monthKey,
            totalGrossPay: 0,
            totalNetPay: 0,
            recordCount: 0,
            averageGrossPay: 0,
          };
        }
        acc[monthKey].totalGrossPay += Number(record.grossPay || 0);
        acc[monthKey].totalNetPay += Number(record.netPay || 0);
        acc[monthKey].recordCount++;
        acc[monthKey].averageGrossPay = acc[monthKey].totalGrossPay / acc[monthKey].recordCount;
        return acc;
      }, {} as Record<string, any>);

      analytics.monthlyTrends = Object.values(monthlyData).sort((a: any, b: any) => a.period.localeCompare(b.period));

      // Department comparison
      analytics.departmentComparison = payrollRecords.reduce((acc, record) => {
        const dept = record.employee?.department || 'Unknown';
        if (!acc[dept]) {
          acc[dept] = {
            department: dept,
            totalGrossPay: 0,
            averageGrossPay: 0,
            employeeCount: 0,
          };
        }
        acc[dept].totalGrossPay += Number(record.grossPay || 0);
        acc[dept].employeeCount++;
        acc[dept].averageGrossPay = acc[dept].totalGrossPay / acc[dept].employeeCount;
        return acc;
      }, {} as Record<string, any>);

      // Top earners (last period)
      const latestPeriod = Math.max(...payrollRecords.map(r => parseInt(r.period.replace('-', ''))));
      const latestPeriodStr = latestPeriod.toString().padStart(6, '0').replace(/(\d{4})(\d{2})/, '$1-$2');

      analytics.topEarners = payrollRecords
        .filter(r => r.period === latestPeriodStr)
        .sort((a, b) => Number(b.grossPay || 0) - Number(a.grossPay || 0))
        .slice(0, 10)
        .map(r => ({
          employeeName: r.employeeName,
          grossPay: Number(r.grossPay || 0),
          netPay: Number(r.netPay || 0),
          department: r.employee?.department,
          position: r.employee?.position,
        }));

      res.json(analytics);
    } catch (error) {
      console.error('Failed to get payroll analytics:', error);
      res.status(500).json({
        error: 'Failed to get payroll analytics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Export payroll data to CSV/Excel
router.get('/payroll/ytd/:employeeId?',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { employeeId } = req.params;
      const { year = new Date().getFullYear() } = req.query;

      const startDate = new Date(`${year}-01-01`);
      const endDate = new Date(`${year}-12-31`);

      let where: any = {
        companyId,
        payDate: {
          gte: startDate,
          lte: endDate,
        },
        status: 'Paid', // Only include paid payrolls for YTD
      };

      if (employeeId && employeeId !== 'all') {
        where.employeeId = employeeId;
      }

      const ytdPayrolls = await prisma.payroll.findMany({
        where,
        include: {
          employee: {
            select: {
              name: true,
              email: true,
              department: true,
            },
          },
        },
        orderBy: { payDate: 'asc' },
      });

      // Aggregate YTD data
      const ytdData = {
        year: parseInt(year as string),
        totalGrossPay: ytdPayrolls.reduce((sum, p) => sum + Number(p.grossPay || 0), 0),
        totalNetPay: ytdPayrolls.reduce((sum, p) => sum + Number(p.netPay || 0), 0),
        totalTaxes: ytdPayrolls.reduce((sum, p) => sum + Number(p.taxes || 0), 0),
        totalInsurance: ytdPayrolls.reduce((sum, p) => sum + Number(p.insurance || 0), 0),
        totalRetirement: ytdPayrolls.reduce((sum, p) => sum + Number(p.retirement || 0), 0),
        payPeriodCount: ytdPayrolls.length,
        monthlyBreakdown: [] as any[],
        payrolls: ytdPayrolls,
      };

      // Group by month
      const monthlyData: { [key: string]: any } = {};
      ytdPayrolls.forEach(payroll => {
        const month = format(payroll.payDate, 'yyyy-MM');
        if (!monthlyData[month]) {
          monthlyData[month] = {
            period: month,
            grossPay: 0,
            netPay: 0,
            payPeriodCount: 0,
            payrolls: [],
          };
        }
        monthlyData[month].grossPay += Number(payroll.grossPay || 0);
        monthlyData[month].netPay += Number(payroll.netPay || 0);
        monthlyData[month].payPeriodCount += 1;
        monthlyData[month].payrolls.push(payroll);
      });

      ytdData.monthlyBreakdown = Object.values(monthlyData).sort((a, b) => a.period.localeCompare(b.period));

      res.json(ytdData);
    } catch (error) {
      console.error('Failed to get YTD payroll data:', error);
      res.status(500).json({
        error: 'Failed to get YTD payroll data',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

// Direct Deposit Account Management
router.get('/direct-deposit',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { employeeId } = req.query;

      let where: any = { companyId, isActive: true };

      // If employeeId is provided, get accounts for that employee
      // Otherwise, get all accounts (for admin/manager view)
      if (employeeId && employeeId !== 'all') {
        where.employeeId = employeeId;
      }

      const accounts = await prisma.bankAccount.findMany({
        where,
        include: {
          employee: {
            select: {
              name: true,
              email: true,
              department: true,
            },
          },
        },
        orderBy: [
          { employeeId: 'asc' },
          { isPrimary: 'desc' },
          { createdAt: 'desc' },
        ],
      });

      // Mask sensitive information for non-admin users
      const maskedAccounts = accounts.map((account: any) => ({
        ...account,
        routingNumber: account.routingNumber ? `****${account.routingNumber.slice(-4)}` : null,
        accountNumber: account.accountNumber ? `****${account.accountNumber.slice(-4)}` : null,
      }));

      res.json(maskedAccounts);
    } catch (error) {
      console.error('Failed to get direct deposit accounts:', error);
      res.status(500).json({
        error: 'Failed to get direct deposit accounts',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/direct-deposit',
  enhancedAuthMiddleware(undefined, ['payroll:create']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const {
        employeeId,
        bankName,
        routingNumber,
        accountNumber,
        accountType,
        accountHolderName,
        isPrimary = false,
      } = req.body;

      if (!employeeId || !bankName || !routingNumber || !accountNumber || !accountType || !accountHolderName) {
        return res.status(400).json({
          error: 'Missing required fields: employeeId, bankName, routingNumber, accountNumber, accountType, accountHolderName'
        });
      }

      // If setting as primary, unset other primary accounts for this employee
      if (isPrimary) {
        await prisma.bankAccount.updateMany({
          where: { employeeId: employeeId, companyId },
          data: { isPrimary: false },
        });
      }

      const account = await prisma.bankAccount.create({
        data: {
          employeeId,
          companyId,
          name: `${bankName} - ${accountType}`,
          institutionName: bankName,
          routingNumber, // In production, this should be encrypted
          accountNumber, // In production, this should be encrypted
          accountType,
          accountHolderName,
          isPrimary,
        },
        include: {
          employee: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      });

      // Mask sensitive data in response
      const maskedAccount = {
        ...account,
        routingNumber: account.routingNumber ? `****${account.routingNumber.slice(-4)}` : null,
        accountNumber: account.accountNumber ? `****${account.accountNumber.slice(-4)}` : null,
      } as any;

      res.status(201).json(maskedAccount);
    } catch (error) {
      console.error('Failed to create direct deposit account:', error);
      res.status(500).json({
        error: 'Failed to create direct deposit account',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.patch('/direct-deposit/:accountId',
  enhancedAuthMiddleware(undefined, ['payroll:create']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { accountId } = req.params;
      const updateData = req.body;

      // If setting as primary, unset other primary accounts
      if (updateData.isPrimary) {
        const account = await prisma.bankAccount.findFirst({
          where: { id: accountId, companyId },
        });

        if (account) {
          await prisma.bankAccount.updateMany({
            where: { employeeId: account.employeeId, companyId },
            data: { isPrimary: false },
          });
        }
      }

      const account = await prisma.bankAccount.update({
        where: { id: accountId, companyId },
        data: updateData,
        include: {
          employee: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      });

      // Mask sensitive data in response
      const maskedAccount = {
        ...account,
        routingNumber: account.routingNumber ? `****${account.routingNumber.slice(-4)}` : null,
        accountNumber: account.accountNumber ? `****${account.accountNumber.slice(-4)}` : null,
      } as any;

      res.json(maskedAccount);
    } catch (error) {
      console.error('Failed to update direct deposit account:', error);
      res.status(500).json({
        error: 'Failed to update direct deposit account',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.delete('/direct-deposit/:accountId',
  enhancedAuthMiddleware(undefined, ['payroll:create']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { accountId } = req.params;

      await prisma.bankAccount.update({
        where: { id: accountId, companyId },
        data: { isActive: false },
      });

      res.status(204).send();
    } catch (error) {
      console.error('Failed to delete direct deposit account:', error);
      res.status(500).json({
        error: 'Failed to delete direct deposit account',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

// Bulk Payroll Operations
router.post('/payroll/bulk-generate',
  enhancedAuthMiddleware(undefined, ['payroll:create']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { period, employeeIds, options = {} } = req.body;

      if (!period) {
        return res.status(400).json({
          error: 'Period is required'
        });
      }

      const payrollService = new PayrollCalculationService(prisma);

      // Get employees to process
      let where: any = {
        companyId,
        status: 'Active',
      };

      if (employeeIds && employeeIds.length > 0) {
        where.id = { in: employeeIds };
      }

      const employees = await prisma.employee.findMany({
        where,
        select: {
          id: true,
          name: true,
          salary: true,
          hireDate: true,
          status: true,
        },
      });

      const results = [];
      let successCount = 0;
      let errorCount = 0;

      // Process each employee
      for (const employee of employees) {
        try {
          // Check if payroll already exists for this period
          const existingPayroll = await prisma.payroll.findFirst({
            where: {
              employeeId: employee.id,
              period,
              companyId,
            },
          });

          if (existingPayroll) {
            results.push({
              employeeId: employee.id,
              employeeName: employee.name,
              status: 'skipped',
              reason: 'Payroll already exists for this period',
            });
            continue;
          }

          // Calculate payroll from work tracking
          const calculation = await payrollService.calculatePayrollFromWorkTracking({
            employeeId: employee.id,
            companyId,
            period,
            hourlyRate: options.defaultHourlyRate,
            overtimeRate: options.overtimeRate || 1.5,
            maxRegularHours: options.maxRegularHours || 40,
          });

          // Create payroll record
          const payrollData = {
            employeeId: employee.id,
            employeeName: employee.name,
            period,
            grossPay: calculation.totalEarnings,
            taxes: options.includeTaxes ? Math.round(calculation.totalEarnings * 0.25 * 100) / 100 : 0,
            insurance: options.includeInsurance ? Math.round(calculation.totalEarnings * 0.08 * 100) / 100 : 0,
            retirement: options.includeRetirement ? Math.round(calculation.totalEarnings * 0.05 * 100) / 100 : 0,
            other: 0,
            netPay: calculation.totalEarnings,
            status: options.autoApprove ? 'Approved' : 'Draft',
            payDate: endOfMonth(parseISO(`${period}-01`)),
            companyId,
          };

          const payroll = await prisma.payroll.create({
            data: payrollData,
          });

          results.push({
            employeeId: employee.id,
            employeeName: employee.name,
            status: 'success',
            payrollId: payroll.id,
            grossPay: payroll.grossPay,
            netPay: payroll.netPay,
          });

          successCount++;
        } catch (error) {
          console.error(`Failed to generate payroll for employee ${employee.id}:`, error);
          results.push({
            employeeId: employee.id,
            employeeName: employee.name,
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          errorCount++;
        }
      }

      res.json({
        success: true,
        summary: {
          total: employees.length,
          success: successCount,
          errors: errorCount,
          skipped: employees.length - successCount - errorCount,
        },
        results,
        period,
      });
    } catch (error) {
      console.error('Failed to bulk generate payroll:', error);
      res.status(500).json({
        error: 'Failed to bulk generate payroll',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/payroll/bulk-approve',
  enhancedAuthMiddleware(undefined, ['payroll:approve']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { payrollIds, status = 'Approved', notes } = req.body;

      if (!payrollIds || !Array.isArray(payrollIds) || payrollIds.length === 0) {
        return res.status(400).json({
          error: 'payrollIds array is required'
        });
      }

      const results = [];
      let successCount = 0;
      let errorCount = 0;

      // Process each payroll
      for (const payrollId of payrollIds) {
        try {
          const payroll = await prisma.payroll.findFirst({
            where: { id: payrollId, companyId },
          });

          if (!payroll) {
            results.push({
              payrollId,
              status: 'error',
              error: 'Payroll record not found',
            });
            errorCount++;
            continue;
          }

          if (payroll.status !== 'Draft' && payroll.status !== 'Pending') {
            results.push({
              payrollId,
              status: 'skipped',
              reason: `Payroll is already ${payroll.status}`,
            });
            continue;
          }

          // Update payroll status
          await prisma.payroll.update({
            where: { id: payrollId },
            data: {
              status,
            },
          });

          results.push({
            payrollId,
            employeeName: payroll.employeeName,
            status: 'success',
            newStatus: status,
          });

          successCount++;
        } catch (error) {
          console.error(`Failed to update payroll ${payrollId}:`, error);
          results.push({
            payrollId,
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          errorCount++;
        }
      }

      res.json({
        success: true,
        summary: {
          total: payrollIds.length,
          success: successCount,
          errors: errorCount,
          skipped: payrollIds.length - successCount - errorCount,
        },
        results,
        status,
      });
    } catch (error) {
      console.error('Failed to bulk approve payroll:', error);
      res.status(500).json({
        error: 'Failed to bulk approve payroll',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/payroll/bulk-status',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { period } = req.query;

      let where: any = { companyId };
      if (period) {
        where.period = period;
      }

      const payrolls = await prisma.payroll.findMany({
        where,
        select: {
          id: true,
          employeeId: true,
          employeeName: true,
          period: true,
          grossPay: true,
          netPay: true,
          status: true,
          payDate: true,
        },
        orderBy: [
          { period: 'desc' },
          { employeeName: 'asc' },
        ],
      });

      // Group by status
      const statusSummary = payrolls.reduce((acc: any, payroll: any) => {
        acc[payroll.status] = (acc[payroll.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Group by period
      const periodSummary = payrolls.reduce((acc: any, payrollRecord: any) => {
        if (!acc[payrollRecord.period]) {
          acc[payrollRecord.period] = {
            period: payrollRecord.period,
            total: 0,
            draft: 0,
            pending: 0,
            approved: 0,
            paid: 0,
            rejected: 0,
            totalGross: 0,
            totalNet: 0,
          };
        }

        acc[payrollRecord.period].total++; // eslint-disable-line
        const statusKey = payrollRecord.status.toLowerCase();
        if (statusKey in acc[payrollRecord.period]) {
          (acc[payrollRecord.period] as any)[statusKey]++; // eslint-disable-line
        }
        acc[payrollRecord.period].totalGross += Number(payrollRecord.grossPay); // eslint-disable-line
        acc[payrollRecord.period].totalNet += Number(payrollRecord.netPay); // eslint-disable-line

        return acc;
      }, {} as Record<string, any>);

      res.json({
        summary: {
          total: payrolls.length,
          ...statusSummary,
        },
        periods: Object.values(periodSummary),
        recentPayrolls: payrolls.slice(0, 50), // Last 50 for quick view
      });
    } catch (error) {
      console.error('Failed to get bulk payroll status:', error);
      res.status(500).json({
        error: 'Failed to get bulk payroll status',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

// Employee Timeline Endpoints
router.get('/timeline/:employeeId',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { employeeId } = req.params;
      const {
        category,
        eventType,
        limit = 50,
        offset = 0,
        startDate,
        endDate
      } = req.query;

      // Verify employee belongs to company
      const employee = await prisma.employee.findFirst({
        where: {
          id: employeeId,
          companyId
        }
      });

      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      // Build filter conditions
      const where: any = {
        employeeId,
        companyId,
        isVisible: true
      };

      if (category) {
        where.category = category;
      }

      if (eventType) {
        where.eventType = eventType;
      }

      if (startDate || endDate) {
        where.eventDate = {};
        if (startDate) where.eventDate.gte = new Date(startDate as string);
        if (endDate) where.eventDate.lte = new Date(endDate as string);
      }

      const timelineEvents = await prisma.employeeTimeline.findMany({
        where,
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: {
          eventDate: 'desc'
        },
        take: Number(limit),
        skip: Number(offset)
      });

      const total = await prisma.employeeTimeline.count({ where });

      res.json({
        events: timelineEvents,
        pagination: {
          total,
          limit: Number(limit),
          offset: Number(offset),
          hasMore: Number(offset) + Number(limit) < total
        }
      });
    } catch (error) {
      console.error('Failed to get employee timeline:', error);
      res.status(500).json({
        error: 'Failed to get employee timeline',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/timeline/:employeeId',
  enhancedAuthMiddleware(undefined, ['employees:write']),
  async (req: Request, res: Response) => {
    try {
      const { companyId, id: userId } = req.user as { companyId: string; id: string };
      const { employeeId } = req.params;
      const {
        eventType,
        title,
        description,
        category,
        eventData,
        eventDate,
        isImportant = false,
        tags = []
      } = req.body;

      // Verify employee belongs to company
      const employee = await prisma.employee.findFirst({
        where: {
          id: employeeId,
          companyId
        }
      });

      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      const timelineEvent = await prisma.employeeTimeline.create({
        data: {
          employeeId,
          companyId,
          eventType,
          title,
          description,
          category,
          eventData,
          eventDate: eventDate ? new Date(eventDate) : new Date(),
          isImportant,
          tags,
          createdById: userId
        },
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });

      // Emit real-time timeline event
      try {
        (req as any).io.to(`company:${companyId}`).emit('timeline:event:created', timelineEvent);
      } catch (ioError) {
        console.warn('Failed to emit timeline event:', ioError);
      }

      res.json(timelineEvent);
    } catch (error) {
      console.error('Failed to create timeline event:', error);
      res.status(500).json({
        error: 'Failed to create timeline event',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

// ===========================================
// ANALYTICS ENDPOINTS
// ===========================================

router.get('/analytics/timeline',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { range = '12months', department = 'all' } = req.query as any;

      // Calculate date range
      const now = new Date();
      let startDate: Date;
      switch (range) {
        case '3months': startDate = subMonths(now, 3); break;
        case '6months': startDate = subMonths(now, 6); break;
        case '24months': startDate = subMonths(now, 24); break;
        default: startDate = subMonths(now, 12);
      }

      // Build where clause
      const where: any = {
        companyId,
        isVisible: true,
        eventDate: { gte: startDate }
      };

      if (department !== 'all') {
        // Get employees in the selected department
        const employeesInDept = await prisma.employee.findMany({
          where: { companyId, department },
          select: { id: true }
        });
        where.employeeId = { in: employeesInDept.map(e => e.id) };
      }

      // Get total events
      const totalEvents = await prisma.employeeTimeline.count({ where });

      // Events by category
      const eventsByCategory = await prisma.employeeTimeline.groupBy({
        by: ['category'],
        where,
        _count: true,
        orderBy: { _count: { category: 'desc' } }
      });

      const categoryStats = eventsByCategory.map(cat => ({
        category: cat.category,
        count: cat._count,
        percentage: Math.round((cat._count / totalEvents) * 100)
      }));

      // Events by month
      const eventsByMonth = await prisma.$queryRaw`
        SELECT
          DATE_TRUNC('month', "eventDate") as month,
          COUNT(*) as count
        FROM "EmployeeTimeline"
        WHERE "companyId" = ${companyId}
          AND "isVisible" = true
          AND "eventDate" >= ${startDate}
          ${department !== 'all' ? 'AND "employeeId" IN (SELECT id FROM "Employee" WHERE "companyId" = ' + companyId + ' AND department = ' + department + ')' : ''}
        GROUP BY DATE_TRUNC('month', "eventDate")
        ORDER BY month
      ` as Array<{ month: Date; count: number }>;

      const monthLabels = eventsByMonth.map(item =>
        format(new Date(item.month), 'MMM yyyy')
      );

      // Top event types
      const topEventTypes = await prisma.employeeTimeline.groupBy({
        by: ['eventType'],
        where,
        _count: true,
        orderBy: { _count: { eventType: 'desc' } },
        take: 10
      });

      // Employee activity
      const employeeActivity = await prisma.employeeTimeline.groupBy({
        by: ['employeeId'],
        where,
        _count: true,
        _max: { eventDate: true },
        orderBy: { _count: { employeeId: 'desc' } },
        take: 10
      });

      // Get employee names
      const employeeIds = employeeActivity.map((e: any) => e.employeeId);
      const employees = await prisma.employee.findMany({
        where: { id: { in: employeeIds } },
        select: { id: true, name: true }
      });

      const employeeMap = employees.reduce((acc: any, emp: any) => {
        acc[emp.id] = emp.name;
        return acc;
      }, {} as Record<string, string>);

      const employeeStats = employeeActivity.map((stat: any) => ({
        employeeId: stat.employeeId,
        employeeName: employeeMap[stat.employeeId] || 'Unknown',
        eventCount: stat._count,
        lastActivity: stat._max.eventDate?.toISOString() || ''
      }));

      // Timeline growth (cumulative)
      const timelineGrowth = await prisma.$queryRaw`
        SELECT
          DATE_TRUNC('month', "eventDate") as date,
          COUNT(*) as monthly_count,
          SUM(COUNT(*)) OVER (ORDER BY DATE_TRUNC('month', "eventDate")) as cumulative
        FROM "EmployeeTimeline"
        WHERE "companyId" = ${companyId}
          AND "isVisible" = true
          AND "eventDate" >= ${startDate}
        GROUP BY DATE_TRUNC('month', "eventDate")
        ORDER BY date
      ` as Array<{ date: Date; monthly_count: number; cumulative: number }>;

      const growthData = timelineGrowth.map((item: any) => ({
        date: format(new Date(item.date), 'MMM yyyy'),
        cumulativeEvents: Number(item.cumulative)
      }));

      res.json({
        totalEvents,
        eventsByCategory: categoryStats,
        eventsByMonth: eventsByMonth.map((item, index) => ({
          month: monthLabels[index],
          count: Number(item.count)
        })),
        topEventTypes: topEventTypes.map((type: any) => ({
          type: type.eventType,
          count: type._count
        })),
        employeeActivity: employeeStats,
        timelineGrowth: growthData
      });
    } catch (error) {
      console.error('Failed to get timeline analytics:', error);
      res.status(500).json({ error: 'Failed to get timeline analytics' });
    }
  }
);

router.get('/analytics/workforce',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { range = '12months', country = 'all' } = req.query as any;

      // Calculate date range for trends
      const now = new Date();
      let startDate: Date;
      switch (range) {
        case '3months': startDate = subMonths(now, 3); break;
        case '6months': startDate = subMonths(now, 6); break;
        case '24months': startDate = subMonths(now, 24); break;
        default: startDate = subMonths(now, 12);
      }

      // Build employee where clause
      const employeeWhere: any = { companyId, status: 'Active' };
      if (country !== 'all') {
        // This would need to be enhanced with country mapping
        // For now, we'll skip country filtering
      }

      // Total employees
      const totalEmployees = await prisma.employee.count({ where: employeeWhere });

      // Department distribution
      const departmentStats = await prisma.employee.groupBy({
        by: ['department'],
        where: employeeWhere,
        _count: true,
        orderBy: { _count: { department: 'desc' } }
      });

      const departmentDistribution = departmentStats.map((dept: any) => ({
        department: dept.department,
        count: dept._count,
        percentage: Math.round((dept._count / totalEmployees) * 100)
      }));

      // Role distribution
      const roleStats = await prisma.employee.groupBy({
        by: ['roleId'],
        where: employeeWhere,
        _count: true,
        orderBy: { _count: { roleId: 'desc' } }
      });

      const roleDistribution = roleStats.map((role: any) => ({
        roleId: role.roleId,
        count: role._count,
        percentage: Math.round(((role._count || 0) / totalEmployees) * 100)
      }));

      // Country distribution (simplified - would need proper country mapping)
      const countryDistribution = [{
        country: 'United States',
        count: totalEmployees,
        percentage: 100
      }];

      // Hire trends (monthly)
      const hireTrends = await prisma.$queryRaw`
        SELECT
          DATE_TRUNC('month', "hireDate") as month,
          COUNT(*) as hires
        FROM "Employee"
        WHERE "companyId" = ${companyId}
          AND "hireDate" >= ${startDate}
        GROUP BY DATE_TRUNC('month', "hireDate")
        ORDER BY month
      ` as Array<{ month: Date; hires: number }>;

      // For departures, we'd need termination dates - using placeholder for now
      const hireTrendsData = hireTrends.map((item: any) => ({
        month: format(new Date(item.month), 'MMM yyyy'),
        hires: Number(item.hires),
        departures: 0 // Placeholder
      }));

      // Tenure distribution
      const tenureStats = await prisma.$queryRaw`
        SELECT
          CASE
            WHEN hire_date_months <= 6 THEN '0-6 months'
            WHEN hire_date_months <= 12 THEN '6-12 months'
            WHEN hire_date_months <= 24 THEN '1-2 years'
            WHEN hire_date_months <= 60 THEN '2-5 years'
            ELSE '5+ years'
          END as range,
          COUNT(*) as count
        FROM (
          SELECT
            EXTRACT(EPOCH FROM (CURRENT_DATE - "hireDate")) / (30.44 * 24 * 60 * 60) as hire_date_months
          FROM "Employee"
          WHERE "companyId" = ${companyId}
            AND "status" = 'Active'
        ) t
        GROUP BY
          CASE
            WHEN hire_date_months <= 6 THEN '0-6 months'
            WHEN hire_date_months <= 12 THEN '6-12 months'
            WHEN hire_date_months <= 24 THEN '1-2 years'
            WHEN hire_date_months <= 60 THEN '2-5 years'
            ELSE '5+ years'
          END
        ORDER BY MIN(hire_date_months)
      ` as Array<{ range: string; count: number }>;

      const tenureDistribution = tenureStats.map((stat: any) => ({
        range: stat.range,
        count: Number(stat.count),
        percentage: Math.round((Number(stat.count) / totalEmployees) * 100)
      }));

      // Salary ranges
      const salaryRanges = await prisma.$queryRaw`
        SELECT
          CASE
            WHEN "salary" < 30000 THEN '< $30K'
            WHEN "salary" < 50000 THEN '$30K-$50K'
            WHEN "salary" < 75000 THEN '$50K-$75K'
            WHEN "salary" < 100000 THEN '$75K-$100K'
            WHEN "salary" < 150000 THEN '$100K-$150K'
            ELSE '$150K+'
          END as range,
          COUNT(*) as count,
          AVG("salary") as avg_salary
        FROM "Employee"
        WHERE "companyId" = ${companyId}
          AND "status" = 'Active'
          AND "salary" IS NOT NULL
        GROUP BY
          CASE
            WHEN "salary" < 30000 THEN '< $30K'
            WHEN "salary" < 50000 THEN '$30K-$50K'
            WHEN "salary" < 75000 THEN '$50K-$75K'
            WHEN "salary" < 100000 THEN '$75K-$100K'
            WHEN "salary" < 150000 THEN '$100K-$150K'
            ELSE '$150K+'
          END
        ORDER BY MIN("salary")
      ` as Array<{ range: string; count: number; avg_salary: number }>;

      const salaryRangesData = salaryRanges.map(stat => ({
        range: stat.range,
        count: Number(stat.count),
        avgSalary: Math.round(Number(stat.avg_salary))
      }));

      res.json({
        totalEmployees,
        departmentDistribution,
        roleDistribution,
        countryDistribution,
        hireTrends: hireTrendsData,
        tenureDistribution,
        salaryRanges: salaryRangesData
      });
    } catch (error) {
      console.error('Failed to get workforce analytics:', error);
      res.status(500).json({ error: 'Failed to get workforce analytics' });
    }
  }
);

router.get('/analytics/global',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };

      // Countries data (simplified - would need proper globalization data)
      const countries = [
        { code: 'US', name: 'United States', employees: 150, avgSalary: 75000, currency: 'USD' },
        { code: 'GB', name: 'United Kingdom', employees: 45, avgSalary: 55000, currency: 'GBP' },
        { code: 'DE', name: 'Germany', employees: 32, avgSalary: 65000, currency: 'EUR' },
        { code: 'FR', name: 'France', employees: 28, avgSalary: 60000, currency: 'EUR' },
        { code: 'IN', name: 'India', employees: 67, avgSalary: 25000, currency: 'INR' }
      ];

      // Currency exchange rates (mock data)
      const currencyExchange = [
        { from: 'USD', to: 'EUR', rate: 0.85, date: '2024-01-15' },
        { from: 'USD', to: 'GBP', rate: 0.73, date: '2024-01-15' },
        { from: 'USD', to: 'INR', rate: 83.0, date: '2024-01-15' },
        { from: 'EUR', to: 'GBP', rate: 0.86, date: '2024-01-15' }
      ];

      // Compliance status (mock data)
      const complianceStatus = [
        { country: 'United States', complianceScore: 95, issues: [] },
        { country: 'United Kingdom', complianceScore: 88, issues: ['GDPR compliance review needed'] },
        { country: 'Germany', complianceScore: 92, issues: [] },
        { country: 'France', complianceScore: 85, issues: ['Labor law updates required'] },
        { country: 'India', complianceScore: 78, issues: ['Tax compliance', 'Employment regulations'] }
      ];

      // Tax burden (mock data)
      const taxBurden = [
        { country: 'United States', avgTaxRate: 22.5, totalTaxPaid: 450000 },
        { country: 'United Kingdom', avgTaxRate: 25.0, totalTaxPaid: 180000 },
        { country: 'Germany', avgTaxRate: 28.0, totalTaxPaid: 145000 },
        { country: 'France', avgTaxRate: 30.0, totalTaxPaid: 120000 },
        { country: 'India', avgTaxRate: 15.0, totalTaxPaid: 85000 }
      ];

      res.json({
        countries,
        currencyExchange,
        complianceStatus,
        taxBurden
      });
    } catch (error) {
      console.error('Failed to get global analytics:', error);
      res.status(500).json({ error: 'Failed to get global analytics' });
    }
  }
);

// ===========================================
// CURRENCY EXCHANGE ENDPOINTS
// ===========================================

router.get('/currency/rates',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { base = 'USD' } = req.query as any;

      const rates = await CurrencyExchangeService.getCurrencyRates(base);

      res.json({
        base,
        rates,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to get currency rates:', error);
      res.status(500).json({ error: 'Failed to get currency rates' });
    }
  }
);

router.post('/currency/convert',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { amount, from, to } = req.body;

      if (!amount || !from || !to) {
        return res.status(400).json({ error: 'Amount, from currency, and to currency are required' });
      }

      const convertedAmount = await CurrencyExchangeService.convertCurrency(
        parseFloat(amount),
        from.toUpperCase(),
        to.toUpperCase()
      );

      const exchangeRate = await CurrencyExchangeService.getExchangeRate(
        from.toUpperCase(),
        to.toUpperCase()
      );

      res.json({
        originalAmount: parseFloat(amount),
        convertedAmount,
        exchangeRate,
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to convert currency:', error);
      res.status(500).json({ error: 'Failed to convert currency' });
    }
  }
);

router.get('/currency/history',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { from, to, days = 30 } = req.query as any;

      if (!from || !to) {
        return res.status(400).json({ error: 'From and to currencies are required' });
      }

      const history = await CurrencyExchangeService.getHistoricalRates(
        from.toUpperCase(),
        to.toUpperCase(),
        parseInt(days)
      );

      res.json({
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        history,
        days: parseInt(days)
      });
    } catch (error) {
      console.error('Failed to get currency history:', error);
      res.status(500).json({ error: 'Failed to get currency history' });
    }
  }
);

router.post('/currency/cola',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { baseSalary, homeCurrency, assignmentCurrency, assignmentLocation } = req.body;

      if (!baseSalary || !homeCurrency || !assignmentCurrency || !assignmentLocation) {
        return res.status(400).json({ error: 'All fields are required' });
      }

      const colaResult = await CurrencyExchangeService.calculateCOLA(
        parseFloat(baseSalary),
        homeCurrency.toUpperCase(),
        assignmentCurrency.toUpperCase(),
        assignmentLocation
      );

      res.json(colaResult);
    } catch (error) {
      console.error('Failed to calculate COLA:', error);
      res.status(500).json({ error: 'Failed to calculate cost of living adjustment' });
    }
  }
);

router.post('/currency/update-rates',
  enhancedAuthMiddleware(undefined, ['employees:update']),
  async (req: Request, res: Response) => {
    try {
      // This endpoint would typically be called by a cron job or admin
      await CurrencyExchangeService.updateExchangeRates();

      res.json({
        message: 'Exchange rates updated successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to update exchange rates:', error);
      res.status(500).json({ error: 'Failed to update exchange rates' });
    }
  }
);

router.get('/timeline/categories',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      // Return available categories and event types
      res.json({
        categories: [
          { value: 'EMPLOYMENT', label: 'Employment', icon: 'Briefcase', color: 'blue' },
          { value: 'COMPENSATION', label: 'Compensation', icon: 'DollarSign', color: 'green' },
          { value: 'LEAVE', label: 'Leave & Time Off', icon: 'Calendar', color: 'orange' },
          { value: 'PERFORMANCE', label: 'Performance', icon: 'Target', color: 'purple' },
          { value: 'TRAINING', label: 'Training & Development', icon: 'GraduationCap', color: 'indigo' },
          { value: 'DOCUMENTS', label: 'Documents', icon: 'FileText', color: 'gray' },
          { value: 'PROJECTS', label: 'Projects & Tasks', icon: 'FolderOpen', color: 'cyan' },
          { value: 'PERSONAL', label: 'Personal', icon: 'User', color: 'pink' },
          { value: 'ADMINISTRATIVE', label: 'Administrative', icon: 'Settings', color: 'slate' },
          { value: 'SYSTEM', label: 'System Events', icon: 'Zap', color: 'amber' }
        ],
        eventTypes: [
          // Employment
          { value: 'HIRED', label: 'Hired', category: 'EMPLOYMENT' },
          { value: 'TERMINATED', label: 'Terminated', category: 'EMPLOYMENT' },
          { value: 'RESIGNED', label: 'Resigned', category: 'EMPLOYMENT' },
          { value: 'PROMOTED', label: 'Promoted', category: 'EMPLOYMENT' },
          { value: 'DEMOTED', label: 'Demoted', category: 'EMPLOYMENT' },
          { value: 'TRANSFERRED', label: 'Transferred', category: 'EMPLOYMENT' },
          { value: 'ROLE_CHANGE', label: 'Role Changed', category: 'EMPLOYMENT' },

          // Compensation
          { value: 'SALARY_CHANGE', label: 'Salary Change', category: 'COMPENSATION' },
          { value: 'BONUS', label: 'Bonus Awarded', category: 'COMPENSATION' },
          { value: 'RAISE', label: 'Raise', category: 'COMPENSATION' },
          { value: 'PAY_CUT', label: 'Pay Cut', category: 'COMPENSATION' },
          { value: 'BENEFIT_CHANGE', label: 'Benefit Change', category: 'COMPENSATION' },

          // Leave
          { value: 'LEAVE_REQUESTED', label: 'Leave Requested', category: 'LEAVE' },
          { value: 'LEAVE_APPROVED', label: 'Leave Approved', category: 'LEAVE' },
          { value: 'LEAVE_STARTED', label: 'Leave Started', category: 'LEAVE' },
          { value: 'LEAVE_ENDED', label: 'Leave Ended', category: 'LEAVE' },
          { value: 'SICK_LEAVE', label: 'Sick Leave', category: 'LEAVE' },
          { value: 'VACATION', label: 'Vacation', category: 'LEAVE' },

          // Performance
          { value: 'PERFORMANCE_REVIEW', label: 'Performance Review', category: 'PERFORMANCE' },
          { value: 'GOAL_SET', label: 'Goal Set', category: 'PERFORMANCE' },
          { value: 'GOAL_ACHIEVED', label: 'Goal Achieved', category: 'PERFORMANCE' },
          { value: 'AWARD_RECEIVED', label: 'Award Received', category: 'PERFORMANCE' },

          // Training
          { value: 'TRAINING_COMPLETED', label: 'Training Completed', category: 'TRAINING' },
          { value: 'CERTIFICATION_EARNED', label: 'Certification Earned', category: 'TRAINING' },

          // Documents
          { value: 'DOCUMENT_UPLOADED', label: 'Document Uploaded', category: 'DOCUMENTS' },
          { value: 'CONTRACT_SIGNED', label: 'Contract Signed', category: 'DOCUMENTS' },

          // Projects
          { value: 'PROJECT_ASSIGNED', label: 'Project Assigned', category: 'PROJECTS' },
          { value: 'PROJECT_COMPLETED', label: 'Project Completed', category: 'PROJECTS' },
          { value: 'TASK_COMPLETED', label: 'Task Completed', category: 'PROJECTS' },

          // Personal
          { value: 'ADDRESS_CHANGE', label: 'Address Changed', category: 'PERSONAL' },
          { value: 'EMERGENCY_CONTACT_UPDATE', label: 'Emergency Contact Updated', category: 'PERSONAL' },

          // Administrative
          { value: 'PROFILE_UPDATED', label: 'Profile Updated', category: 'ADMINISTRATIVE' },
          { value: 'NOTE_ADDED', label: 'Note Added', category: 'ADMINISTRATIVE' }
        ]
      });
    } catch (error) {
      console.error('Failed to get timeline categories:', error);
      res.status(500).json({
        error: 'Failed to get timeline categories',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

// Globalization Endpoints
router.get('/countries',
  async (req: Request, res: Response) => {
    try {
      const countries = await GlobalizationService.getAllCountries();
      res.json({ countries });
    } catch (error) {
      console.error('Failed to get countries:', error);
      res.status(500).json({
        error: 'Failed to get countries',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/countries/:countryCode',
  async (req: Request, res: Response) => {
    try {
      const { countryCode } = req.params;
      const country = await GlobalizationService.getCountryConfig(countryCode);
      if (!country) {
        return res.status(404).json({ error: 'Country not found' });
      }
      res.json({ country });
    } catch (error) {
      console.error('Failed to get country config:', error);
      res.status(500).json({
        error: 'Failed to get country config',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/countries/:countryCode/tax-calculate',
  async (req: Request, res: Response) => {
    try {
      const { countryCode } = req.params;
      const { income, taxYear } = req.body;

      if (!income || income < 0) {
        return res.status(400).json({ error: 'Valid income amount required' });
      }

      const taxCalculation = await GlobalizationService.calculateTax(income, countryCode, taxYear);
      res.json(taxCalculation);
    } catch (error) {
      console.error('Failed to calculate tax:', error);
      res.status(500).json({
        error: 'Failed to calculate tax',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/countries/:countryCode/holidays',
  async (req: Request, res: Response) => {
    try {
      const { countryCode } = req.params;
      const { year = new Date().getFullYear() } = req.query;

      const holidays = await GlobalizationService.getHolidays(countryCode, Number(year));
      res.json({ holidays, year });
    } catch (error) {
      console.error('Failed to get holidays:', error);
      res.status(500).json({
        error: 'Failed to get holidays',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/countries/:countryCode/regulations',
  async (req: Request, res: Response) => {
    try {
      const { countryCode } = req.params;
      const { type } = req.query;

      const regulations = await GlobalizationService.getWorkRegulations(countryCode, type as string);
      res.json({ regulations });
    } catch (error) {
      console.error('Failed to get regulations:', error);
      res.status(500).json({
        error: 'Failed to get regulations',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/countries/:countryCode/compliance-check',
  async (req: Request, res: Response) => {
    try {
      const { countryCode } = req.params;
      const complianceData = req.body;

      const compliance = await GlobalizationService.validateCompliance(countryCode, complianceData);
      res.json(compliance);
    } catch (error) {
      console.error('Failed to check compliance:', error);
      res.status(500).json({
        error: 'Failed to check compliance',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/currency/convert',
  async (req: Request, res: Response) => {
    try {
      const { amount, fromCurrency, toCurrency, date } = req.body;

      if (!amount || !fromCurrency || !toCurrency) {
        return res.status(400).json({ error: 'Amount, fromCurrency, and toCurrency are required' });
      }

      const convertedAmount = await GlobalizationService.convertCurrency(
        amount,
        fromCurrency,
        toCurrency,
        date ? new Date(date) : undefined
      );

      res.json({
        originalAmount: amount,
        convertedAmount,
        fromCurrency,
        toCurrency,
        exchangeRate: convertedAmount / amount
      });
    } catch (error) {
      console.error('Failed to convert currency:', error);
      res.status(500).json({
        error: 'Failed to convert currency',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/company/countries',
  enhancedAuthMiddleware(undefined, ['companies:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };

      const companyCountries = await GlobalizationService.getCompanyCountrySettings(companyId);
      res.json({ companyCountries });
    } catch (error) {
      console.error('Failed to get company countries:', error);
      res.status(500).json({
        error: 'Failed to get company countries',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/company/countries',
  enhancedAuthMiddleware(undefined, ['companies:write']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { countryCode, overrides } = req.body;

      if (!countryCode) {
        return res.status(400).json({ error: 'Country code is required' });
      }

      const companyCountry = await GlobalizationService.setCompanyCountry(companyId, countryCode, overrides);
      res.json({ companyCountry });
    } catch (error) {
      console.error('Failed to set company country:', error);
      res.status(500).json({
        error: 'Failed to set company country',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

// Advanced Globalization Features
router.post('/countries/multi-state-tax',
  async (req: Request, res: Response) => {
    try {
      const { income, countryCode, stateCode, taxYear } = req.body;

      if (!income || !countryCode) {
        return res.status(400).json({ error: 'Income and country code are required' });
      }

      const multiStateTax = await GlobalizationService.calculateMultiStateTax(
        income,
        countryCode,
        stateCode,
        taxYear
      );

      res.json(multiStateTax);
    } catch (error) {
      console.error('Failed to calculate multi-state tax:', error);
      res.status(500).json({
        error: 'Failed to calculate multi-state tax',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/assignment/costs',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { baseSalary, assignmentCountry, homeCountry, durationMonths, familySize } = req.body;

      if (!baseSalary || !assignmentCountry || !homeCountry || !durationMonths) {
        return res.status(400).json({
          error: 'Base salary, assignment country, home country, and duration are required'
        });
      }

      const assignmentCosts = await GlobalizationService.calculateAssignmentCosts(
        baseSalary,
        assignmentCountry,
        homeCountry,
        durationMonths,
        familySize
      );

      res.json(assignmentCosts);
    } catch (error) {
      console.error('Failed to calculate assignment costs:', error);
      res.status(500).json({
        error: 'Failed to calculate assignment costs',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/expatriate/benefits',
  enhancedAuthMiddleware(undefined, ['employees:read']),
  async (req: Request, res: Response) => {
    try {
      const { baseSalary, assignmentCountry, familyStatus, assignmentType } = req.body;

      if (!baseSalary || !assignmentCountry || !familyStatus || !assignmentType) {
        return res.status(400).json({
          error: 'Base salary, assignment country, family status, and assignment type are required'
        });
      }

      const expatriateBenefits = await GlobalizationService.calculateExpatriateBenefits(
        baseSalary,
        assignmentCountry,
        familyStatus,
        assignmentType
      );

      res.json(expatriateBenefits);
    } catch (error) {
      console.error('Failed to calculate expatriate benefits:', error);
      res.status(500).json({
        error: 'Failed to calculate expatriate benefits',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.post('/tax-treaty/benefits',
  async (req: Request, res: Response) => {
    try {
      const { income, homeCountry, hostCountry, daysInHostCountry } = req.body;

      if (!income || !homeCountry || !hostCountry || daysInHostCountry === undefined) {
        return res.status(400).json({
          error: 'Income, home country, host country, and days in host country are required'
        });
      }

      const treatyBenefits = await GlobalizationService.calculateTaxTreatyBenefits(
        income,
        homeCountry,
        hostCountry,
        daysInHostCountry
      );

      res.json(treatyBenefits);
    } catch (error) {
      console.error('Failed to calculate tax treaty benefits:', error);
      res.status(500).json({
        error: 'Failed to calculate tax treaty benefits',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/immigration/:countryCode',
  async (req: Request, res: Response) => {
    try {
      const { countryCode } = req.params;
      const { employeeType = 'expatriate' } = req.query;

      const immigrationRequirements = await GlobalizationService.getImmigrationRequirements(
        countryCode,
        employeeType as 'expatriate' | 'local' | 'contractor'
      );

      res.json(immigrationRequirements);
    } catch (error) {
      console.error('Failed to get immigration requirements:', error);
      res.status(500).json({
        error: 'Failed to get immigration requirements',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

// Employee Self-Service Endpoints
router.get('/payroll/my-dashboard',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId, id: userId } = req.user as { companyId: string; id: string };

      // Get current user/employee
      const user = await prisma.user.findFirst({
        where: { id: userId },
        include: {
          employee: true,
        },
      });

      if (!user?.employee) {
        return res.status(404).json({ error: 'Employee profile not found' });
      }

      const employee = user.employee;
      const employeeId = employee.id;

      // Get current period (next pay period)
      const now = new Date();
      const currentPeriod = format(now, 'yyyy-MM');
      const nextPayDate = new Date(now);
      nextPayDate.setDate(nextPayDate.getDate() + 14); // Assume bi-weekly

      // Get latest payroll
      const latestPayroll = await prisma.payroll.findFirst({
        where: {
          employeeId,
          companyId,
          status: 'Paid',
        },
        orderBy: { payDate: 'desc' },
      });

      // Calculate estimated current pay period
      const currentPeriodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const currentPeriodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      // Get work sessions for current period
      const workSessions = await prisma.userSession.findMany({
        where: {
          user: { employeeId },
          loginTime: {
            gte: currentPeriodStart,
            lte: currentPeriodEnd,
          },
          logoutTime: { not: null },
          duration: { not: null },
        },
      });

      const totalHours = workSessions.reduce((sum, session) => sum + (Number(session.duration) || 0), 0) / 3600;
      const hourlyRate = employee.salary ? (Number(employee.salary) / (40 * 52)) : 25; // Default fallback
      const estimatedGross = totalHours * hourlyRate;

      // YTD calculations
      const ytdStart = new Date(now.getFullYear(), 0, 1);
      const ytdPayrolls = await prisma.payroll.findMany({
        where: {
          employeeId,
          companyId,
          payDate: { gte: ytdStart },
          status: 'Paid',
        },
      });

      const ytdGross = ytdPayrolls.reduce((sum, p) => sum + Number(p.grossPay), 0);
      const ytdTaxes = ytdPayrolls.reduce((sum, p) => sum + Number(p.taxes), 0);
      const ytdInsurance = ytdPayrolls.reduce((sum, p) => sum + Number(p.insurance), 0);
      const ytdRetirement = ytdPayrolls.reduce((sum, p) => sum + Number(p.retirement), 0);

      res.json({
        employee: {
          id: employee.id,
          name: employee.name,
          email: employee.email,
          department: employee.department,
          position: employee.position,
        },
        currentPeriod: {
          period: currentPeriod,
          estimatedGross,
          totalHours: Math.round(totalHours * 100) / 100,
          nextPayDate: nextPayDate.toISOString(),
          daysUntilPay: Math.ceil((nextPayDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
        },
        ytdSummary: {
          grossPay: ytdGross,
          taxesWithheld: ytdTaxes,
          insuranceWithheld: ytdInsurance,
          retirementWithheld: ytdRetirement,
          netPay: ytdGross - ytdTaxes - ytdInsurance - ytdRetirement,
          payPeriods: ytdPayrolls.length,
        },
        latestPayroll: latestPayroll ? {
          period: latestPayroll.period,
          grossPay: Number(latestPayroll.grossPay),
          netPay: Number(latestPayroll.netPay),
          payDate: latestPayroll.payDate,
          status: latestPayroll.status,
        } : null,
      });
    } catch (error) {
      console.error('Failed to get employee dashboard:', error);
      res.status(500).json({
        error: 'Failed to get employee dashboard',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/payroll/my-payslips',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId, id: userId } = req.user as { companyId: string; id: string };
      const { limit = 12 } = req.query;

      const user = await prisma.user.findFirst({
        where: { id: userId },
        include: { employee: true },
      });

      if (!user?.employee) {
        return res.status(404).json({ error: 'Employee profile not found' });
      }

      const employeeId = user.employee.id;

      const payslips = await prisma.payroll.findMany({
        where: {
          employeeId,
          companyId,
          status: 'Paid',
        },
        orderBy: { payDate: 'desc' },
        take: Number(limit),
        select: {
          id: true,
          period: true,
          grossPay: true,
          netPay: true,
          taxes: true,
          insurance: true,
          retirement: true,
          payDate: true,
          status: true,
        },
      });

      res.json({
        payslips: payslips.map(p => ({
          id: p.id,
          period: p.period,
          grossPay: Number(p.grossPay),
          netPay: Number(p.netPay),
          deductions: Number(p.taxes) + Number(p.insurance) + Number(p.retirement),
          payDate: p.payDate,
          status: p.status,
        })),
      });
    } catch (error) {
      console.error('Failed to get employee payslips:', error);
      res.status(500).json({
        error: 'Failed to get employee payslips',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/payroll/my-tax-info',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId, id: userId } = req.user as { companyId: string; id: string };

      const user = await prisma.user.findFirst({
        where: { id: userId },
        include: { employee: true },
      });

      if (!user?.employee) {
        return res.status(404).json({ error: 'Employee profile not found' });
      }

      const employee = user.employee;
      const currentYear = new Date().getFullYear();

      // YTD tax calculations
      const ytdStart = new Date(currentYear, 0, 1);
      const ytdPayrolls = await prisma.payroll.findMany({
        where: {
          employeeId: employee.id,
          companyId,
          payDate: { gte: ytdStart },
          status: 'Paid',
        },
      });

      const ytdGross = ytdPayrolls.reduce((sum, p) => sum + Number(p.grossPay), 0);
      const ytdTaxes = ytdPayrolls.reduce((sum, p) => sum + Number(p.taxes), 0);
      const ytdInsurance = ytdPayrolls.reduce((sum, p) => sum + Number(p.insurance), 0);
      const ytdRetirement = ytdPayrolls.reduce((sum, p) => sum + Number(p.retirement), 0);

      res.json({
        employee: {
          name: employee.name,
          ssn: '***-**-****', // Masked for security
          filingStatus: employee.maritalStatus === 'Married' ? 'married-joint' : 'single',
          dependents: 0, // This would come from employee profile
        },
        ytdTaxInfo: {
          year: currentYear,
          grossPay: ytdGross,
          federalIncomeTax: ytdTaxes,
          socialSecurity: Math.min(ytdGross * 0.062, 168600 * 0.062), // 2024 wage base
          medicare: ytdGross * 0.0145,
          insurance: ytdInsurance,
          retirement: ytdRetirement,
          totalWithheld: ytdTaxes + ytdInsurance + ytdRetirement,
        },
        taxDocuments: [
          { type: 'W-2', year: currentYear - 1, available: true },
          { type: 'W-2', year: currentYear - 2, available: true },
        ],
      });
    } catch (error) {
      console.error('Failed to get employee tax info:', error);
      res.status(500).json({
        error: 'Failed to get employee tax info',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/payroll/my-direct-deposit',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId, id: userId } = req.user as { companyId: string; id: string };

      const user = await prisma.user.findFirst({
        where: { id: userId },
        include: { employee: true },
      });

      if (!user?.employee) {
        return res.status(404).json({ error: 'Employee profile not found' });
      }

      const employeeId = user.employee.id;

      const directDepositAccounts = await prisma.bankAccount.findMany({
        where: {
            employeeId,
            companyId,
            isActive: true,
          },
        include: {
          employee: true,
        },
        orderBy: [
          { isPrimary: 'desc' },
          { createdAt: 'desc' },
        ],
      });

      // Mask sensitive data for employee view
      const maskedAccounts = directDepositAccounts.map((account: any) => ({
        id: account.id,
        bankName: account.institutionName,
        accountType: account.accountType,
        accountNumber: account.accountNumber ? `****${account.accountNumber.slice(-4)}` : null,
        routingNumber: account.routingNumber ? `****${account.routingNumber.slice(-4)}` : null,
        accountHolderName: account.accountHolderName,
        isPrimary: account.isPrimary,
        createdAt: account.createdAt,
      }));

      res.json({
        accounts: maskedAccounts,
        primaryAccount: maskedAccounts.find((acc: any) => acc.isPrimary) || null,
      });
    } catch (error) {
      console.error('Failed to get employee direct deposit:', error);
      res.status(500).json({
        error: 'Failed to get employee direct deposit',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

// Calculate taxes
router.post('/payroll/calculate-taxes',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { annualIncome, filingStatus, dependents, state, ytdWithheld } = req.body;

      if (!annualIncome || !filingStatus || dependents === undefined) {
        return res.status(400).json({
          error: 'Missing required fields: annualIncome, filingStatus, dependents'
        });
      }

      const taxService = new TaxCalculationService();
      const result = taxService.calculateTaxes({
        annualIncome: Number(annualIncome),
        filingStatus,
        dependents: Number(dependents),
        state,
        ytdWithheld: ytdWithheld ? Number(ytdWithheld) : 0,
      });

      res.json(result);
    } catch (error) {
      console.error('Failed to calculate taxes:', error);
      res.status(500).json({
        error: 'Failed to calculate taxes',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

router.get('/payroll/export',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { period, department, status, format = 'csv' } = req.query;

      let where: any = { companyId };

      if (period) where.period = period;
      if (status) where.status = status;

      if (department) {
        where.employee = {
          department: department,
        };
      }

      const payrollRecords = await prisma.payroll.findMany({
        where,
        include: {
          employee: {
            select: {
              name: true,
              email: true,
              department: true,
              position: true,
            },
          },
        },
        orderBy: [
          { period: 'desc' },
          { employee: { name: 'asc' } },
        ],
      });

      // Generate CSV content
      const csvHeaders = [
        'Employee Name',
        'Email',
        'Department',
        'Position',
        'Period',
        'Gross Pay',
        'Taxes',
        'Insurance',
        'Retirement',
        'Other Deductions',
        'Net Pay',
        'Status',
        'Pay Date'
      ];

      const csvRows = payrollRecords.map(record => [
        record.employeeName,
        record.employee?.email || '',
        record.employee?.department || '',
        record.employee?.position || '',
        record.period,
        record.grossPay.toString(),
        record.taxes.toString(),
        record.insurance.toString(),
        record.retirement.toString(),
        record.other.toString(),
        record.netPay.toString(),
        record.status,
        record.payDate
      ]);

      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');

      // Set headers for download
      const filename = `payroll-export-${period || 'all'}-${new Date().toISOString().split('T')[0]}.${format}`;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csvContent);
    } catch (error) {
      console.error('Failed to export payroll data:', error);
      res.status(500).json({
        error: 'Failed to export payroll data',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Generate individual payslip PDF
router.get('/payroll/payslip/:payrollId',
  enhancedAuthMiddleware(undefined, ['payroll:read']),
  async (req: Request, res: Response) => {
    try {
      const { companyId } = req.user as { companyId: string };
      const { payrollId } = req.params;

      const payroll = await prisma.payroll.findFirst({
        where: { id: payrollId, companyId },
        include: {
          employee: true,
        },
      });

      if (!payroll) {
        return res.status(404).json({ error: 'Payroll record not found' });
      }

      // For now, return JSON data that can be used to generate PDF on frontend
      // In production, you would use a PDF library like puppeteer or pdfkit
      const payslipData = {
        employee: {
          name: payroll.employeeName,
          id: payroll.employeeId,
          department: payroll.employee.department,
          position: payroll.employee.position,
          email: payroll.employee.email,
        },
        period: payroll.period,
        earnings: {
          grossPay: payroll.grossPay,
          baseSalary: payroll.employee.salary || 0,
          overtime: 0, // Calculate if needed
        },
        deductions: {
          taxes: Number(payroll.taxes),
          insurance: Number(payroll.insurance),
          retirement: Number(payroll.retirement),
          other: Number(payroll.other),
          total: Number(payroll.taxes) + Number(payroll.insurance) + Number(payroll.retirement) + Number(payroll.other),
        },
        netPay: payroll.netPay,
        payDate: payroll.payDate,
        status: payroll.status,
      };

      res.json(payslipData);
    } catch (error) {
      console.error('Failed to generate payslip:', error);
      res.status(500).json({
        error: 'Failed to generate payslip',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

export default router;

// Resume parse endpoint: Upload -> OCR (Vision) -> naive field extraction
router.post('/resume/parse', enhancedAuthMiddleware(undefined, ['employees:create']), upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file' });
    const client = new vision.ImageAnnotatorClient();
    const [result] = await client.textDetection({ image: { content: req.file.buffer } });
    const text = result.fullTextAnnotation?.text || '';

    // Basic field extraction heuristics
    const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const phoneMatch = text.match(/(\+?\d[\d\s\-()]{7,}\d)/);
    const nameLine = (text.split(/\r?\n/).map(s => s.trim()).filter(Boolean)[0] || '').replace(/\d+/g, '');

    // Experience extraction: find up to last 3 roles by lines containing years or titles
    const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const roles = [];
    for (const ln of lines) {
      if (/\b(Engineer|Developer|Manager|Director|Designer|Consultant|Analyst|Lead|Architect)\b/i.test(ln)) {
        roles.push(ln);
        if (roles.length >= 3) break;
      }
    }

    // Skills extraction: naive list from a "Skills" section
    const skillsIdx = lines.findIndex(l => /\bSkills\b/i.test(l));
    let skills: string[] = [];
    if (skillsIdx !== -1) {
      const skillLine = lines.slice(skillsIdx + 1, skillsIdx + 4).join(', ');
      skills = skillLine.split(/[•,\u2022|-]/).map(s => s.trim()).filter(Boolean).slice(0, 15);
    }

    const payload = {
      text,
      fields: {
        name: nameLine || undefined,
        email: emailMatch?.[0],
        phone: phoneMatch?.[0],
        lastThreeRoles: roles,
        skills,
      },
      confidences: {
        name: nameLine ? 0.75 : 0.3,
        email: emailMatch ? 0.95 : 0.1,
        phone: phoneMatch ? 0.8 : 0.2,
      }
    };
    return res.json(payload);
  } catch (error) {
    console.error('Resume parse failed:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(500).json({ error: 'Failed to parse resume' });
  }
});


