import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';
import { validateRequest } from '../middleware/security.js';
import { authorizeAction } from '../middleware/security.js';
import { z } from 'zod';

const router = Router();

// Validation schemas
const createRoleSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Role name is required'),
    description: z.string().optional(),
    level: z.number().int().min(1).max(100).optional(),
    permissions: z.array(z.string()).optional(),
  }),
});

const updateRoleSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Role name is required').optional(),
    description: z.string().optional(),
    level: z.number().int().min(1).max(100).optional(),
    permissions: z.array(z.string()).optional(),
  }),
  params: z.object({
    id: z.string().cuid('Invalid role ID'),
  }),
});

const assignRoleSchema = z.object({
  body: z.object({
    roleId: z.string().cuid('Invalid role ID'),
  }),
  params: z.object({
    userId: z.string().cuid('Invalid user ID'),
  }),
});

const updatePermissionsSchema = z.object({
  body: z.object({
    permissions: z.array(z.string()),
  }),
  params: z.object({
    roleId: z.string().cuid('Invalid role ID'),
  }),
});

// ===========================================
// ROLE MANAGEMENT ENDPOINTS
// ===========================================

// GET /api/rbac/roles - List all roles
router.get('/roles', authMiddleware(), authorizeAction('rbac:view'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const {
      page = 1,
      limit = 20,
      search,
      includeUsers = 'false',
      includePermissions = 'false'
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { companyId };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [roles, total] = await Promise.all([
      prisma.rbacRole.findMany({
        where,
        include: {
          ...(includeUsers === 'true' && {
            users: {
              select: { id: true, name: true, email: true }
            }
          }),
          ...(includePermissions === 'true' && {
            rolePermissions: {
              include: {
                permission: true
              }
            }
          })
        },
        orderBy: { level: 'asc' },
        skip,
        take: limitNum
      }),
      prisma.rbacRole.count({ where })
    ]);

    // Add user count and permissions to each role
    const rolesWithCount = await Promise.all(
      roles.map(async (role: any) => {
        const userCount = await prisma.userRole.count({
          where: { roleId: role.id }
        });

        const roleWithExtras = { ...role, userCount };

        // Include permissions if requested
        if (includePermissions === 'true' && role.rolePermissions) {
          roleWithExtras.permissions = role.rolePermissions.map((rp: any) => ({
            id: rp.permission.id,
            name: rp.permission.name,
            resource: rp.permission.resource,
            action: rp.permission.action
          }));
        }

        return roleWithExtras;
      })
    );

    res.json({
      roles: rolesWithCount,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching roles:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
});

// GET /api/rbac/roles/hierarchy - Get roles in hierarchical structure
router.get('/roles/hierarchy', authMiddleware(), authorizeAction('rbac:view'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const roles = await prisma.rbacRole.findMany({
      where: { companyId },
      include: {
        users: {
          select: { id: true, name: true, email: true }
        }
      },
      orderBy: { level: 'asc' }
    });

    // Build hierarchical structure
    const roleMap = new Map();
    const roots: any[] = [];

    // First pass: create role map
    roles.forEach((role: any) => {
      roleMap.set(role.id, {
        ...role,
        userCount: role.users.length,
        children: []
      });
    });

    // Second pass: build hierarchy
    roles.forEach((role: any) => {
      const roleWithChildren = roleMap.get(role.id);

      if (role.parentId && roleMap.has(role.parentId)) {
        // Add as child to parent
        const parent = roleMap.get(role.parentId);
        parent.children.push(roleWithChildren);
      } else {
        // Add as root
        roots.push(roleWithChildren);
      }
    });

    res.json({ roles: roots });
  } catch (error) {
    console.error('Error fetching role hierarchy:', error);
    res.status(500).json({ error: 'Failed to fetch role hierarchy' });
  }
});

// POST /api/rbac/roles - Create a new role
router.post('/roles', authMiddleware(), authorizeAction('rbac:manage'), validateRequest(createRoleSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const roleData = req.body;

    // Check if role name already exists
    const existingRole = await prisma.rbacRole.findFirst({
      where: {
        companyId,
        name: roleData.name
      }
    });

    if (existingRole) {
      return res.status(400).json({ error: 'Role name already exists' });
    }

    const role = await prisma.rbacRole.create({
      data: {
        ...roleData,
        companyId,
        level: roleData.level || 1,
        permissions: roleData.permissions || []
      }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'rbac:role:create',
        resource: 'role',
        resourceId: role.id,
        details: { name: role.name, level: role.level },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json(role);
  } catch (error) {
    console.error('Error creating role:', error);
    res.status(500).json({ error: 'Failed to create role' });
  }
});

// PUT /api/rbac/roles/:id - Update a role
router.put('/roles/:id', authMiddleware(), authorizeAction('rbac:manage'), validateRequest(updateRoleSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const { id } = req.params;
    const updateData = req.body;

    // Verify role belongs to company
    const existingRole = await prisma.rbacRole.findFirst({
      where: { id, companyId }
    });

    if (!existingRole) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const updatedRole = await prisma.rbacRole.update({
      where: { id },
      data: updateData
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'rbac:role:update',
        resource: 'role',
        resourceId: id,
        details: updateData,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json(updatedRole);
  } catch (error) {
    console.error('Error updating role:', error);
    res.status(500).json({ error: 'Failed to update role' });
  }
});

// DELETE /api/rbac/roles/:id - Delete a role
router.delete('/roles/:id', authMiddleware(), authorizeAction('rbac:manage'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const { id } = req.params;

    // Verify role belongs to company
    const role = await prisma.rbacRole.findFirst({
      where: { id, companyId }
    });

    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // Check if role has users assigned
    const userCount = await prisma.userRole.count({
      where: { roleId: id }
    });

    if (userCount > 0) {
      return res.status(400).json({ error: 'Cannot delete role with assigned users' });
    }

    await prisma.rbacRole.delete({
      where: { id }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'rbac:role:delete',
        resource: 'role',
        resourceId: id,
        details: { name: role.name },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting role:', error);
    res.status(500).json({ error: 'Failed to delete role' });
  }
});

// PUT /api/rbac/roles/:id/permissions - Update role permissions
router.put('/roles/:roleId/permissions', authMiddleware(), authorizeAction('rbac:manage'), validateRequest(updatePermissionsSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const { roleId } = req.params;
    const { permissions } = req.body;

    // Verify role belongs to company
    const role = await prisma.rbacRole.findFirst({
      where: { id: roleId, companyId }
    });

    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const updatedRole = await prisma.rbacRole.update({
      where: { id: roleId },
      data: { permissions }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'rbac:role:permissions:update',
        resource: 'role_permissions',
        resourceId: roleId,
        details: { permissions, roleName: role.name },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json(updatedRole);
  } catch (error) {
    console.error('Error updating role permissions:', error);
    res.status(500).json({ error: 'Failed to update role permissions' });
  }
});

// ===========================================
// USER ROLE MANAGEMENT ENDPOINTS
// ===========================================

// GET /api/rbac/users - List users with their roles
router.get('/users', authMiddleware(), authorizeAction('rbac:view'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const {
      page = 1,
      limit = 20,
      search,
      roleId
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { companyId };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          role: {
            select: { id: true, name: true, description: true, level: true }
          }
        },
        orderBy: { name: 'asc' },
        skip,
        take: limitNum
      }),
      prisma.user.count({ where })
    ]);

    res.json({
      users: users.map((user: any) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        currentRole: user.role
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST /api/rbac/users/:userId/assign-role - Assign role to user
router.post('/users/:userId/assign-role', authMiddleware(), authorizeAction('rbac:manage'), validateRequest(assignRoleSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId: currentUserId } = req.user;
    const { userId } = req.params;
    const { roleId } = req.body;

    // Verify user belongs to company
    const user = await prisma.user.findFirst({
      where: { id: userId, companyId }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify role belongs to company
    const role = await prisma.rbacRole.findFirst({
      where: { id: roleId, companyId }
    });

    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    // Update user role
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { roleId },
      include: {
        role: {
          select: { id: true, name: true, description: true, level: true }
        }
      }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId: currentUserId,
        action: 'rbac:user:role:assign',
        resource: 'user_role',
        resourceId: userId,
        details: {
          userName: user.name,
          roleName: role.name,
          roleId
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json({
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      currentRole: updatedUser.role
    });
  } catch (error) {
    console.error('Error assigning role:', error);
    res.status(500).json({ error: 'Failed to assign role' });
  }
});

// DELETE /api/rbac/users/:userId/role - Remove role from user
router.delete('/users/:userId/role', authMiddleware(), authorizeAction('rbac:manage'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId: currentUserId } = req.user;
    const { userId } = req.params;

    // Verify user belongs to company
    const user = await prisma.user.findFirst({
      where: { id: userId, companyId },
      include: { role: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const oldRole = user.role;

    // Remove role assignment
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { roleId: null },
      include: {
        role: {
          select: { id: true, name: true, description: true, level: true }
        }
      }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId: currentUserId,
        action: 'rbac:user:role:remove',
        resource: 'user_role',
        resourceId: userId,
        details: {
          userName: user.name,
          oldRoleName: oldRole?.name
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json({
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      currentRole: null
    });
  } catch (error) {
    console.error('Error removing role:', error);
    res.status(500).json({ error: 'Failed to remove role' });
  }
});

// ===========================================
// PERMISSION MANAGEMENT ENDPOINTS
// ===========================================

// GET /api/rbac/permissions - List all permissions
router.get('/permissions', authMiddleware(), authorizeAction('rbac:view'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const permissions = await prisma.permission.findMany({
      where: { companyId },
      orderBy: [
        { resource: 'asc' },
        { action: 'asc' }
      ]
    });

    res.json({ permissions });
  } catch (error) {
    console.error('Error fetching permissions:', error);
    res.status(500).json({ error: 'Failed to fetch permissions' });
  }
});

// PUT /api/rbac/permissions - Bulk update role permissions
router.put('/permissions', authMiddleware(), authorizeAction('rbac:manage'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId, userId } = req.user;
    const { rolePermissions } = req.body;

    // Validate input
    if (!rolePermissions || typeof rolePermissions !== 'object') {
      return res.status(400).json({ error: 'Invalid rolePermissions data' });
    }

    // Update permissions for each role
    const updatePromises = Object.entries(rolePermissions).map(async ([roleId, permissions]) => {
      // Verify role belongs to company
      const role = await prisma.rbacRole.findFirst({
        where: { id: roleId, companyId }
      });

      if (!role) {
        throw new Error(`Role ${roleId} not found`);
      }

      return prisma.rbacRole.update({
        where: { id: roleId },
        data: { permissions: permissions as string[] }
      });
    });

    await Promise.all(updatePromises);

    // Audit log
    await prisma.auditLog.create({
      data: {
        companyId,
        userId,
        action: 'rbac:permissions:bulk_update',
        resource: 'role_permissions',
        resourceId: 'bulk',
        details: { rolePermissions },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating permissions:', error);
    res.status(500).json({ error: 'Failed to update permissions' });
  }
});

// ===========================================
// AUDIT LOG ENDPOINTS
// ===========================================

// GET /api/rbac/audit - Get audit logs
router.get('/audit', authMiddleware(), authorizeAction('rbac:view'), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;
    const {
      page = 1,
      limit = 20,
      resource,
      user,
      action,
      dateFrom,
      dateTo
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { companyId };

    if (resource && resource !== 'all') where.resource = resource;
    if (action && action !== 'all') where.action = { contains: action };
    if (dateFrom) where.timestamp = { gte: new Date(dateFrom as string) };
    if (dateTo) {
      where.timestamp = where.timestamp || {};
      where.timestamp.lte = new Date(dateTo as string);
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: { name: true }
          }
        },
        orderBy: { timestamp: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.auditLog.count({ where })
    ]);

    const formattedLogs = logs.map((log: any) => ({
      id: log.id,
      timestamp: log.timestamp.toISOString(),
      userId: log.userId,
      userName: log.user?.name || 'Unknown User',
      action: log.action,
      resource: log.resource,
      resourceId: log.resourceId,
      details: log.details as Record<string, any>,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent
    }));

    res.json({
      logs: formattedLogs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

export default router;