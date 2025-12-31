import { Router } from 'express';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';

// Type definitions for the new models
interface ProjectWithRelations {
  id: string;
  name: string;
  description?: string;
  startDate: Date;
  endDate?: Date;
  status: string;
  budget?: number;
  clientId?: string;
  managerId?: string;
  companyId: string;
  createdAt: Date;
  updatedAt: Date;
  client?: any;
  manager?: any;
  assignments: any[];
  _count?: {
    expenses: number;
    timeEntries: number;
  };
}

interface ProjectAssignmentWithRelations {
  id: string;
  projectId: string;
  employeeId: string;
  role: string;
  startDate: Date;
  endDate?: Date;
  allocation: number;
  hourlyRate?: number;
  createdAt: Date;
  employee?: any;
}

const router = Router();

// Get all projects for company
router.get('/', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  
  try {
    const projects = await (prisma as any).project.findMany({
      where: { companyId },
      include: {
        client: true,
        manager: true,
        assignments: {
          include: {
            employee: true
          }
        },
        _count: {
          select: {
            expenses: true,
            timeEntries: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// Create new project
router.post('/', authMiddleware(['Admin', 'Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const body = req.body || {};
  
  try {
    const project = await (prisma as any).project.create({
      data: {
        name: body.name,
        description: body.description,
        startDate: new Date(body.startDate),
        endDate: body.endDate ? new Date(body.endDate) : null,
        status: body.status || 'Active',
        budget: body.budget ? Number(body.budget) : null,
        clientId: body.clientId || null,
        managerId: body.managerId || null,
        companyId
      },
      include: {
        client: true,
        manager: true
      }
    });
    
    try { req.io.to(`company:${companyId}`).emit('project:created', project); } catch {}
    res.json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// Update project
router.patch('/:id', authMiddleware(['Admin', 'Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  const body = req.body || {};
  
  try {
    const project = await (prisma as any).project.update({
      where: { id, companyId },
      data: {
        name: body.name,
        description: body.description,
        startDate: body.startDate ? new Date(body.startDate) : undefined,
        endDate: body.endDate ? new Date(body.endDate) : undefined,
        status: body.status,
        budget: body.budget ? Number(body.budget) : undefined,
        clientId: body.clientId,
        managerId: body.managerId
      },
      include: {
        client: true,
        manager: true
      }
    });
    
    try { req.io.to(`company:${companyId}`).emit('project:updated', project); } catch {}
    res.json(project);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// Delete project
router.delete('/:id', authMiddleware(['Admin']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  
  try {
    await (prisma as any).project.delete({
      where: { id, companyId }
    });
    
    try { req.io.to(`company:${companyId}`).emit('project:deleted', { id }); } catch {}
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// Get project assignments
router.get('/:id/assignments', authMiddleware(), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  
  try {
    const assignments = await (prisma as any).projectAssignment.findMany({
      where: { 
        projectId: id,
        project: { companyId }
      },
      include: {
        employee: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json(assignments);
  } catch (error) {
    console.error('Error fetching project assignments:', error);
    res.status(500).json({ error: 'Failed to fetch project assignments' });
  }
});

// Add employee to project
router.post('/:id/assignments', authMiddleware(['Admin', 'Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id } = req.params;
  const body = req.body || {};
  
  try {
    const assignment = await (prisma as any).projectAssignment.create({
      data: {
        projectId: id,
        employeeId: body.employeeId,
        role: body.role,
        startDate: new Date(body.startDate),
        endDate: body.endDate ? new Date(body.endDate) : null,
        allocation: body.allocation ? Number(body.allocation) : 100,
        hourlyRate: body.hourlyRate ? Number(body.hourlyRate) : null
      },
      include: {
        employee: true
      }
    });
    
    try { req.io.to(`company:${companyId}`).emit('project:assignment:created', assignment); } catch {}
    res.json(assignment);
  } catch (error) {
    console.error('Error creating project assignment:', error);
    res.status(500).json({ error: 'Failed to create project assignment' });
  }
});

// Remove employee from project
router.delete('/:id/assignments/:assignmentId', authMiddleware(['Admin', 'Manager']), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { id, assignmentId } = req.params;
  
  try {
    await (prisma as any).projectAssignment.delete({
      where: { 
        id: assignmentId,
        projectId: id,
        project: { companyId }
      }
    });
    
    try { req.io.to(`company:${companyId}`).emit('project:assignment:deleted', { id: assignmentId }); } catch {}
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting project assignment:', error);
    res.status(500).json({ error: 'Failed to delete project assignment' });
  }
});

export default router;
