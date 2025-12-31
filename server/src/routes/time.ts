import { Router } from 'express';
import { authMiddleware } from './auth.js';
import { authorizeAction } from '../middleware/security.js';
import type { PrismaClient } from '@prisma/client';

// Type definitions for TimeEntry
interface TimeEntryWithRelations {
  id: string;
  employeeId: string;
  projectId?: string;
  companyId: string;
  date: Date;
  startTime: Date;
  endTime?: Date;
  hours: number;
  description?: string;
  category?: string;
  billable: boolean;
  approved: boolean;
  approvedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  employee?: any;
  project?: any;
}

const router = Router();

// Get time entries for company
router.get('/', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId, sub: userId } = req.user;
  const { employeeId, projectId, startDate, endDate } = req.query;
  
  try {
    const where: any = { companyId };
    
    // Filter by employee if specified and user has permission
    if (employeeId && (req.user.role === 'Admin' || req.user.role === 'Manager')) {
      where.employeeId = employeeId;
    } else if (req.user.role === 'Employee') {
      // Employees can only see their own time entries
      where.employeeId = userId;
    }
    
    if (projectId) {
      where.projectId = projectId;
    }
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    const timeEntries = await (prisma as any).timeEntry.findMany({
      where,
      include: {
        employee: true,
        project: true
      },
      orderBy: { date: 'desc' }
    });

    // Convert Decimal hours to number for frontend compatibility
    const formattedTimeEntries = timeEntries.map((entry: any) => ({
      ...entry,
      hours: entry.hours ? Number(entry.hours) : 0,
      date: entry.date.toISOString().split('T')[0], // Format date as string
      startTime: entry.startTime.toISOString(),
      endTime: entry.endTime ? entry.endTime.toISOString() : null,
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString()
    }));

    res.json(formattedTimeEntries);
  } catch (error) {
    console.error('Error fetching time entries:', error);
    res.status(500).json({ error: 'Failed to fetch time entries' });
  }
});

// Create time entry
router.post('/', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId, sub: userId } = req.user;
  const body = req.body || {};
  
  try {
    // Employees can only create entries for themselves
    const employeeId = req.user.role === 'Employee' ? userId : body.employeeId;
    
    const timeEntry = await (prisma as any).timeEntry.create({
      data: {
        employeeId,
        projectId: body.projectId || null,
        companyId,
        date: new Date(body.date),
        startTime: new Date(body.startTime),
        endTime: body.endTime ? new Date(body.endTime) : null,
        hours: Number(body.hours),
        description: body.description,
        category: body.category,
        billable: body.billable !== false,
        approved: false,
        // Location and device tracking for manual entries
        geoLocation: body.location ? { city: body.location, source: 'manual' } : null,
        deviceInfo: {
          device: body.deviceType || 'Desktop',
          browser: 'Manual Entry',
          os: 'Unknown',
          userAgent: 'Manual Entry',
          screenResolution: 'Unknown'
        },
        ipAddress: req.ip || req.connection?.remoteAddress || 'unknown'
      },
      include: {
        employee: true,
        project: true
      }
    });

    // Format the response for frontend compatibility
    const formattedTimeEntry = {
      ...timeEntry,
      hours: Number(timeEntry.hours),
      date: timeEntry.date.toISOString().split('T')[0],
      startTime: timeEntry.startTime.toISOString(),
      endTime: timeEntry.endTime ? timeEntry.endTime.toISOString() : null,
      createdAt: timeEntry.createdAt.toISOString(),
      updatedAt: timeEntry.updatedAt.toISOString()
    };

    try { req.io.to(`company:${companyId}`).emit('time:created', formattedTimeEntry); } catch {}
    res.json(formattedTimeEntry);
  } catch (error) {
    console.error('Error creating time entry:', error);
    res.status(500).json({ error: 'Failed to create time entry' });
  }
});

// Update time entry
router.patch('/:id', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId, sub: userId } = req.user;
  const { id } = req.params;
  const body = req.body || {};
  
  try {
    // Check if user can edit this entry
    const existingEntry = await (prisma as any).timeEntry.findFirst({
      where: { id, companyId }
    });
    
    if (!existingEntry) {
      return res.status(404).json({ error: 'Time entry not found' });
    }
    
    // Employees can only edit their own entries
    if (req.user.role === 'Employee' && existingEntry.employeeId !== userId) {
      return res.status(403).json({ error: 'Not authorized to edit this time entry' });
    }
    
    const timeEntry = await (prisma as any).timeEntry.update({
      where: { id, companyId },
      data: {
        projectId: body.projectId,
        date: body.date ? new Date(body.date) : undefined,
        startTime: body.startTime ? new Date(body.startTime) : undefined,
        endTime: body.endTime ? new Date(body.endTime) : undefined,
        hours: body.hours ? Number(body.hours) : undefined,
        description: body.description,
        category: body.category,
        billable: body.billable,
        // Location and device tracking for manual entries
        geoLocation: body.location ? { city: body.location, source: 'manual' } : undefined,
        deviceInfo: body.deviceType ? {
          device: body.deviceType,
          browser: 'Manual Entry',
          os: 'Unknown',
          userAgent: 'Manual Entry',
          screenResolution: 'Unknown'
        } : undefined
      },
      include: {
        employee: true,
        project: true
      }
    });

    // Format the response for frontend compatibility
    const formattedTimeEntry = {
      ...timeEntry,
      hours: Number(timeEntry.hours),
      date: timeEntry.date.toISOString().split('T')[0],
      startTime: timeEntry.startTime.toISOString(),
      endTime: timeEntry.endTime ? timeEntry.endTime.toISOString() : null,
      createdAt: timeEntry.createdAt.toISOString(),
      updatedAt: timeEntry.updatedAt.toISOString()
    };

    try { req.io.to(`company:${companyId}`).emit('time:updated', formattedTimeEntry); } catch {}
    res.json(formattedTimeEntry);
  } catch (error) {
    console.error('Error updating time entry:', error);
    res.status(500).json({ error: 'Failed to update time entry' });
  }
});

// Approve/reject time entry
router.patch('/:id/approve', authMiddleware(['Admin', 'Manager']), authorizeAction(['time:approve']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId, sub: userId } = req.user;
  const { id } = req.params;
  const { approved } = req.body;
  
  try {
    const timeEntry = await (prisma as any).timeEntry.update({
      where: { id, companyId },
      data: {
        approved: Boolean(approved),
        approvedBy: approved ? userId : null
      },
      include: {
        employee: true,
        project: true
      }
    });
    
    try { req.io.to(`company:${companyId}`).emit('time:approved', timeEntry); } catch {}
    res.json(timeEntry);
  } catch (error) {
    console.error('Error approving time entry:', error);
    res.status(500).json({ error: 'Failed to approve time entry' });
  }
});

// Delete time entry
router.delete('/:id', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId, sub: userId } = req.user;
  const { id } = req.params;
  
  try {
    // Check if user can delete this entry
    const existingEntry = await (prisma as any).timeEntry.findFirst({
      where: { id, companyId }
    });
    
    if (!existingEntry) {
      return res.status(404).json({ error: 'Time entry not found' });
    }
    
    // Employees can only delete their own entries
    if (req.user.role === 'Employee' && existingEntry.employeeId !== userId) {
      return res.status(403).json({ error: 'Not authorized to delete this time entry' });
    }
    
    await (prisma as any).timeEntry.delete({
      where: { id, companyId }
    });
    
    try { req.io.to(`company:${companyId}`).emit('time:deleted', { id }); } catch {}
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting time entry:', error);
    res.status(500).json({ error: 'Failed to delete time entry' });
  }
});

// Get time summary for employee
router.get('/summary/:employeeId', authMiddleware(['Admin', 'Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { employeeId } = req.params;
  const { startDate, endDate } = req.query;
  
  try {
    const where: any = { 
      employeeId,
      companyId
    };
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }
    
    const summary = await (prisma as any).timeEntry.aggregate({
      where,
      _sum: {
        hours: true
      },
      _count: {
        id: true
      }
    });
    
    const billableHours = await (prisma as any).timeEntry.aggregate({
      where: { ...where, billable: true },
      _sum: {
        hours: true
      }
    });
    
    res.json({
      totalHours: summary._sum.hours || 0,
      billableHours: billableHours._sum.hours || 0,
      entryCount: summary._count.id
    });
  } catch (error) {
    console.error('Error fetching time summary:', error);
    res.status(500).json({ error: 'Failed to fetch time summary' });
  }
});

export default router;

// Time suggestions
router.get('/suggestions', authMiddleware(), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId, sub: userId, role } = req.user || {};
  const where: any = { companyId };
  if (role === 'Employee') where.employeeId = userId;
  const items = await (prisma as any).timeSuggestion.findMany({ where, orderBy: { date: 'desc' } });
  res.json(items);
});

router.post('/suggestions/:id/accept', authMiddleware(), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId, sub: userId } = req.user || {};
  const { id } = req.params as { id: string };
  const sug = await (prisma as any).timeSuggestion.findFirst({ where: { id, companyId } });
  if (!sug) return res.status(404).json({ error: 'Suggestion not found' });
  // Only the employee can accept
  if (sug.employeeId !== userId && req.user.role === 'Employee') return res.status(403).json({ error: 'Not authorized' });
  // Create time entry
  const entry = await (prisma as any).timeEntry.create({ data: {
    employeeId: sug.employeeId,
    companyId,
    date: new Date(sug.date),
    startTime: new Date(sug.date),
    endTime: null,
    hours: Number(sug.hours),
    description: sug.description,
    category: 'Development',
    billable: true,
    approved: false,
  }});
  await (prisma as any).timeSuggestion.update({ where: { id }, data: { status: 'Accepted' } });

  // Format the response for frontend compatibility
  const formattedEntry = {
    ...entry,
    hours: Number(entry.hours),
    date: entry.date.toISOString().split('T')[0],
    startTime: entry.startTime.toISOString(),
    endTime: entry.endTime ? entry.endTime.toISOString() : null,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString()
  };

  res.json(formattedEntry);
});

router.post('/suggestions/:id/reject', authMiddleware(), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId, sub: userId } = req.user || {};
  const { id } = req.params as { id: string };
  const sug = await (prisma as any).timeSuggestion.findFirst({ where: { id, companyId } });
  if (!sug) return res.status(404).json({ error: 'Suggestion not found' });
  if (sug.employeeId !== userId && req.user.role === 'Employee') return res.status(403).json({ error: 'Not authorized' });
  const updated = await (prisma as any).timeSuggestion.update({ where: { id }, data: { status: 'Rejected' } });
  res.json(updated);
});
