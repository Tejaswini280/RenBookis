import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';
import { validateRequest } from '../middleware/security.js';
import { z } from 'zod';
import pricingRouter from './superadmin/pricing.js';
import jwt from 'jsonwebtoken';
import type { Server as SocketServer } from 'socket.io';
import { AnomalyDetectionService } from '../services/anomalyDetectionService.js';
import { PredictiveChurnService } from '../services/predictiveChurnService.js';
import { AutoRemediationService } from '../services/autoRemediationService.js';
import { AdvancedSecurityService } from '../services/advancedSecurityService.js';
import { BusinessIntelligenceService } from '../services/businessIntelligenceService.js';

// JWT configuration to match auth.ts
const JWT_CONFIG = {
  expiresIn: '7d',
  issuer: 'renbooks',
  audience: 'renbooks-users',
};

const router = Router();

// Initialize AI services (will be set when router is created)
let anomalyDetectionService: AnomalyDetectionService;
let predictiveChurnService: PredictiveChurnService;
let autoRemediationService: AutoRemediationService;
let advancedSecurityService: AdvancedSecurityService;
let businessIntelligenceService: BusinessIntelligenceService;

// Initialize AI services with Prisma
export function initializeAIServices(prisma: PrismaClient, io: SocketServer) {
  anomalyDetectionService = new AnomalyDetectionService(prisma);
  predictiveChurnService = new PredictiveChurnService(prisma);
  autoRemediationService = new AutoRemediationService(prisma);
  advancedSecurityService = new AdvancedSecurityService(prisma);
  businessIntelligenceService = new BusinessIntelligenceService(prisma);
}

import { Request, Response, NextFunction } from 'express';

// Superadmin middleware
const superAdminMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const anyUser = (req as any).user || {};

    if (!anyUser) {
      console.error('Superadmin middleware error: user not found in request');
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Use the isSuperAdmin flag that was already determined by authMiddleware
    if (!anyUser.isSuperAdmin) {
      return res.status(403).json({ error: 'Superadmin access required' });
    }

    next();
  } catch (error) {
    // Log error in production-safe way
    console.error('Superadmin middleware error:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Authentication error' });
  }
};

// Platform event broadcasting function
const broadcastPlatformEvent = (io: SocketServer, eventType: string, data: any) => {
  try {
    io.to('superadmin').emit('platform:event', {
      type: eventType,
      data,
      timestamp: new Date().toISOString()
    });
    console.log(`📡 Broadcasted platform event: ${eventType}`, data);
  } catch (error) {
    console.error('Failed to broadcast platform event:', error);
  }
};

// Validation schemas
const createCompanySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Company name is required'),
    taxId: z.string().optional(),
    address: z.string().optional(),
    currency: z.string().default('USD'),
    timezone: z.string().default('America/Los_Angeles'),
    industry: z.string().optional(),
  }),
});

const updateCompanySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Company name is required').optional(),
    taxId: z.string().optional(),
    address: z.string().optional(),
    currency: z.string().optional(),
    timezone: z.string().optional(),
    industry: z.string().optional(),
    requireApproval: z.boolean().optional(),
    requireReceipts: z.boolean().optional(),
    autoApproveUnder: z.boolean().optional(),
  }),
  params: z.object({
    id: z.string().cuid('Invalid company ID'),
  }),
});

const promoteUserSchema = z.object({
  body: z.object({
    userId: z.string().cuid('Valid user ID is required'),
  }),
});

// GET /api/superadmin/dashboard - Get platform overview
router.get('/dashboard', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;

    // Get platform statistics
    const [
      totalCompanies,
      activeCompanies,
      totalUsers,
      activeUsers,
      totalSuperAdmins,
      recentCompanies,
      recentUsers,
      companyGrowth,
      userGrowth,
    ] = await Promise.all([
      prisma.company.count(),
      prisma.company.count(), // All companies are considered active for now
      prisma.user.count(),
      prisma.user.count({ where: { roleId: { not: null } } }), // Users with roles are considered active
      prisma.user.count({ where: { isSuperAdmin: true } }),
      prisma.company.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          createdAt: true,
          industry: true,
        },
      }),
      prisma.user.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          company: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      // Company growth over last 30 days
      prisma.company.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      }),
      // User growth over last 30 days
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    res.json({
      overview: {
        totalCompanies,
        activeCompanies,
        totalUsers,
        activeUsers,
        totalSuperAdmins,
        companyGrowth,
        userGrowth,
      },
      recentCompanies,
      recentUsers,
    });
  } catch (error) {
    console.error('Error fetching superadmin dashboard:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// GET /api/superadmin/companies - List all companies
router.get('/companies', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const {
      page = 1,
      limit = 20,
      search,
      industry,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query as any;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { taxId: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (industry) {
      where.industry = industry;
    }

    // Get companies with pagination
    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        orderBy: { [sortBy as string]: sortOrder },
        skip,
        take: limitNum,
        include: {
          _count: {
            select: {
              users: true,
              employees: true,
              expenses: true,
              invoices: true,
            },
          },
        },
      }),
      prisma.company.count({ where }),
    ]);

    res.json({
      companies,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Error fetching companies:', error);
    res.status(500).json({ error: 'Failed to fetch companies' });
  }
});

// GET /api/superadmin/companies/:id - Get single company
router.get('/companies/:id', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id } = req.params;

    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            isSuperAdmin: true,
            createdAt: true,
          },
        },
        employees: {
          take: 10,
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
          },
        },
        _count: {
          select: {
            users: true,
            employees: true,
            expenses: true,
            invoices: true,
            bills: true,
            vendors: true,
          },
        },
      },
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    res.json({ company });
  } catch (error) {
    console.error('Error fetching company:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch company' });
  }
});

// POST /api/superadmin/companies - Create new company
router.post('/companies', authMiddleware(), superAdminMiddleware, validateRequest(createCompanySchema), async (req: Request, res: Response) => {
  try {
    const { prisma, io } = req as any;
    const companyData = req.body;

    const company = await prisma.company.create({
      data: companyData,
      include: {
        _count: {
          select: {
            users: true,
            employees: true,
          },
        },
      },
    });

    // Broadcast platform event for real-time updates
    broadcastPlatformEvent(io, 'company:created', { company });

    res.status(201).json({ company });
  } catch (error) {
    console.error('Error creating company:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to create company' });
  }
});

// PATCH /api/superadmin/companies/:id - Update company
router.patch('/companies/:id', authMiddleware(), superAdminMiddleware, validateRequest(updateCompanySchema), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id } = req.params;
    const updateData = req.body;

    const company = await prisma.company.update({
      where: { id },
      data: {
        ...updateData,
        updatedAt: new Date(),
      },
      include: {
        _count: {
          select: {
            users: true,
            employees: true,
          },
        },
      },
    });

    res.json({ company });
  } catch (error) {
    console.error('Error updating company:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to update company' });
  }
});

// DELETE /api/superadmin/companies/:id - Delete company
router.delete('/companies/:id', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id } = req.params;

    // Check if company exists
    const company = await prisma.company.findUnique({
      where: { id },
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    // Delete company (this will cascade delete all related data)
    await prisma.company.delete({
      where: { id },
    });

    // Broadcast platform event for real-time updates
    broadcastPlatformEvent(req.io as any, 'company:deleted', { companyId: id });

    res.json({ message: 'Company deleted successfully' });
  } catch (error) {
    console.error('Error deleting company:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to delete company' });
  }
});

// GET /api/superadmin/users - List all users across companies
router.get('/users', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const {
      page = 1,
      limit = 20,
      search,
      companyId,
      isSuperAdmin,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query as any;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (companyId) {
      where.companyId = companyId;
    }

    if (isSuperAdmin !== undefined) {
      where.isSuperAdmin = isSuperAdmin === 'true';
    }

    // Get users with pagination
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { [sortBy as string]: sortOrder },
        skip,
        take: limitNum,
        include: {
          company: {
            select: {
              id: true,
              name: true,
            },
          },
          role: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Error fetching users:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST /api/superadmin/users/:id/promote - Promote user to superadmin
router.post('/users/:id/promote', authMiddleware(), superAdminMiddleware, async (req: any, res: any) => {
  try {
    const { prisma } = req as any;
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.isSuperAdmin) {
      return res.status(400).json({ error: 'User is already a superadmin' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isSuperAdmin: true },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Broadcast platform event for real-time updates
    broadcastPlatformEvent(req.io, 'user:promoted', { user: updatedUser });

    res.json({ user: updatedUser });
  } catch (error) {
    console.error('Error promoting user:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to promote user' });
  }
});

// POST /api/superadmin/users/:id/demote - Demote superadmin to regular user
router.post('/users/:id/demote', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.isSuperAdmin) {
      return res.status(400).json({ error: 'User is not a superadmin' });
    }

    // Prevent demoting yourself
    if (id === (req.user as any).userId) {
      return res.status(400).json({ error: 'Cannot demote yourself' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isSuperAdmin: false },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Broadcast platform event for real-time updates
    broadcastPlatformEvent(req.io as any, 'user:demoted', { user: updatedUser });

    res.json({ user: updatedUser });
  } catch (error) {
    console.error('Error demoting user:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to demote user' });
  }
});

// PATCH /api/superadmin/companies/bulk-update - Bulk update companies
router.patch('/companies/bulk-update', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyIds, updates } = req.body;

    if (!companyIds || !Array.isArray(companyIds) || companyIds.length === 0) {
      return res.status(400).json({ error: 'companyIds array is required' });
    }

    const result = await prisma.company.updateMany({
      where: { id: { in: companyIds } },
      data: updates
    });

    // Broadcast platform event for real-time updates
    broadcastPlatformEvent(req.io as any, 'companies:bulk-updated', { companyIds, updates, updated: result.count });

    res.json({ updated: result.count });
  } catch (error) {
    console.error('Error bulk updating companies:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to bulk update companies' });
  }
});

// POST /api/superadmin/companies/bulk-delete - Bulk delete companies
router.post('/companies/bulk-delete', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyIds } = req.body;

    if (!companyIds || !Array.isArray(companyIds) || companyIds.length === 0) {
      return res.status(400).json({ error: 'companyIds array is required' });
    }

    // Check if companies have active users
    const companiesWithUsers = await prisma.company.findMany({
      where: { id: { in: companyIds } },
      include: {
        _count: {
          select: { users: true }
        }
      }
    });

    const companiesToDelete = companiesWithUsers.filter((c: any) => c._count.users === 0);
    const companiesWithActiveUsers = companiesWithUsers.filter((c: any) => c._count.users > 0);

    if (companiesWithActiveUsers.length > 0) {
      return res.status(400).json({
        error: 'Cannot delete companies with active users',
        companiesWithUsers: companiesWithActiveUsers.map((c: any) => ({ id: c.id, name: c.name, userCount: c._count.users }))
      });
    }

    const result = await prisma.company.deleteMany({
      where: { id: { in: companiesToDelete.map((c: any) => c.id) } }
    });

    // Broadcast platform event for real-time updates
    broadcastPlatformEvent(req.io as any, 'companies:bulk-deleted', { companyIds: companiesToDelete.map((c: any) => c.id), deleted: result.count });

    res.json({ deleted: result.count });
  } catch (error) {
    console.error('Error bulk deleting companies:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to bulk delete companies' });
  }
});

// PATCH /api/superadmin/users/bulk-update - Bulk update users
router.patch('/users/bulk-update', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { userIds, updates } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'userIds array is required' });
    }

    // Prevent bulk demoting yourself
    const currentUserId = (req.user as any).userId;
    if (updates.isSuperAdmin === false && userIds.includes(currentUserId)) {
      return res.status(400).json({ error: 'Cannot demote yourself' });
    }

    const result = await prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: updates
    });

    // Broadcast platform event for real-time updates
    broadcastPlatformEvent(req.io as any, 'users:bulk-updated', { userIds, updates, updated: result.count });

    res.json({ updated: result.count });
  } catch (error) {
    console.error('Error bulk updating users:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to bulk update users' });
  }
});

// GET /api/superadmin/export/companies - Export companies data
router.get('/export/companies', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { format = 'csv' } = req.query as any;

    const companies = await prisma.company.findMany({
      include: {
        _count: {
          select: { users: true, employees: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (format === 'csv') {
      const csvData = [
        ['ID', 'Name', 'Tax ID', 'Address', 'Currency', 'Timezone', 'Industry', 'User Count', 'Employee Count', 'Created At'],
        ...companies.map((c: any) => [
          c.id,
          c.name,
          c.taxId || '',
          c.address || '',
          c.currency,
          c.timezone,
          c.industry || '',
          c._count.users,
          c._count.employees,
          c.createdAt.toISOString()
        ])
      ];

      const csvContent = csvData.map((row: any) => row.map((cell: any) => `"${cell}"`).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="companies_export.csv"');
      res.send(csvContent);
    } else {
      res.json({ companies });
    }
  } catch (error) {
    console.error('Error exporting companies:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to export companies' });
  }
});

// GET /api/superadmin/export/analytics - Export analytics data
router.get('/export/analytics', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { format = 'csv', timeframe = '30d' } = req.query as any;

    // Calculate date range
    const now = new Date();
    const startDate = new Date();
    switch (timeframe) {
      case '7d': startDate.setDate(now.getDate() - 7); break;
      case '30d': startDate.setDate(now.getDate() - 30); break;
      case '90d': startDate.setDate(now.getDate() - 90); break;
      case '1y': startDate.setFullYear(now.getFullYear() - 1); break;
      default: startDate.setDate(now.getDate() - 30);
    }

    // Get analytics data
    const [
      companiesByIndustry,
      usersByMonth,
      companiesByMonth,
      topCompaniesByUsers,
      systemHealth
    ] = await Promise.all([
      prisma.$queryRaw`
        SELECT industry, COUNT(*) as count
        FROM "Company"
        WHERE industry IS NOT NULL
        GROUP BY industry
        ORDER BY count DESC
      `,
      prisma.$queryRaw`
        SELECT DATE_TRUNC('month', "createdAt") as month, COUNT(*) as count
        FROM "User"
        WHERE "createdAt" >= ${startDate}
        GROUP BY DATE_TRUNC('month', "createdAt")
        ORDER BY month ASC
      `,
      prisma.$queryRaw`
        SELECT DATE_TRUNC('month', "createdAt") as month, COUNT(*) as count
        FROM "Company"
        WHERE "createdAt" >= ${startDate}
        GROUP BY DATE_TRUNC('month', "createdAt")
        ORDER BY month ASC
      `,
      prisma.company.findMany({
        take: 10,
        include: { _count: { select: { users: true } } },
        orderBy: { users: { _count: 'desc' } }
      }),
      Promise.resolve({ uptime: process.uptime(), memoryUsage: process.memoryUsage() })
    ]);

    if (format === 'csv') {
      let csvContent = '';

      // Companies by Industry
      csvContent += 'Companies by Industry\nIndustry,Count\n';
      (companiesByIndustry as any[]).forEach((item: any) => {
        csvContent += `${item.industry || 'Other'},${item.count}\n`;
      });
      csvContent += '\n';

      // Users by Month
      csvContent += 'Users by Month\nMonth,Count\n';
      (usersByMonth as any[]).forEach((item: any) => {
        csvContent += `${item.month},${item.count}\n`;
      });
      csvContent += '\n';

      // Companies by Month
      csvContent += 'Companies by Month\nMonth,Count\n';
      (companiesByMonth as any[]).forEach((item: any) => {
        csvContent += `${item.month},${item.count}\n`;
      });
      csvContent += '\n';

      // Top Companies
      csvContent += 'Top Companies by Users\nName,Users\n';
      topCompaniesByUsers.forEach((company: any) => {
        csvContent += `${company.name},${company._count.users}\n`;
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="analytics_export_${timeframe}.csv"`);
      res.send(csvContent);
    } else {
      res.json({
        companiesByIndustry,
        usersByMonth,
        companiesByMonth,
        topCompaniesByUsers,
        systemHealth,
        timeframe
      });
    }
  } catch (error) {
    console.error('Error exporting analytics:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to export analytics' });
  }
});

// GET /api/superadmin/export/dashboard - Export dashboard data
router.get('/export/dashboard', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { format = 'csv' } = req.query as any;

    // Get dashboard data
    const [
      totalCompanies,
      activeCompanies,
      totalUsers,
      activeUsers,
      totalSuperAdmins,
      recentCompanies,
      recentUsers,
      companyGrowth,
      userGrowth
    ] = await Promise.all([
      prisma.company.count(),
      prisma.company.count(),
      prisma.user.count(),
      prisma.user.count({ where: { roleId: { not: null } } }),
      prisma.user.count({ where: { isSuperAdmin: true } }),
      prisma.company.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, createdAt: true, industry: true }
      }),
      prisma.user.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, createdAt: true }
      }),
      prisma.company.count({ where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } }),
      prisma.user.count({ where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } })
    ]);

    if (format === 'csv') {
      let csvContent = 'Dashboard Overview\n';
      csvContent += `Metric,Value\n`;
      csvContent += `Total Companies,${totalCompanies}\n`;
      csvContent += `Active Companies,${activeCompanies}\n`;
      csvContent += `Total Users,${totalUsers}\n`;
      csvContent += `Active Users,${activeUsers}\n`;
      csvContent += `Total SuperAdmins,${totalSuperAdmins}\n`;
      csvContent += `Company Growth (30d),${companyGrowth}\n`;
      csvContent += `User Growth (30d),${userGrowth}\n\n`;

      csvContent += 'Recent Companies\nID,Name,Industry,Created At\n';
      recentCompanies.forEach((company: any) => {
        csvContent += `${company.id},${company.name},${company.industry || ''},${company.createdAt.toISOString()}\n`;
      });
      csvContent += '\n';

      csvContent += 'Recent Users\nID,Name,Email,Created At\n';
      recentUsers.forEach((user: any) => {
        csvContent += `${user.id},${user.name},${user.email},${user.createdAt.toISOString()}\n`;
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="dashboard_export.csv"');
      res.send(csvContent);
    } else {
      res.json({
        overview: { totalCompanies, activeCompanies, totalUsers, activeUsers, totalSuperAdmins, companyGrowth, userGrowth },
        recentCompanies,
        recentUsers
      });
    }
  } catch (error) {
    console.error('Error exporting dashboard:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to export dashboard' });
  }
});

// GET /api/superadmin/export/users - Export users data
router.get('/export/users', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { format = 'csv' } = req.query as any;

    const users = await prisma.user.findMany({
      include: {
        company: {
          select: { id: true, name: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (format === 'csv') {
      const csvData = [
        ['ID', 'Name', 'Email', 'Company', 'Role', 'SuperAdmin', 'Active', 'Created At'],
        ...users.map((u: any) => [
          u.id,
          u.name,
          u.email,
          u.company?.name || '',
          u.role,
          u.isSuperAdmin ? 'Yes' : 'No',
          u.isActive ? 'Yes' : 'No',
          u.createdAt.toISOString()
        ])
      ];

      const csvContent = csvData.map((row: any) => row.map((cell: any) => `"${cell}"`).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="users_export.csv"');
      res.send(csvContent);
    } else {
      res.json({ users });
    }
  } catch (error) {
    console.error('Error exporting users:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to export users' });
  }
});

// GET /api/superadmin/companies/search - Advanced search for companies
router.get('/companies/search', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const {
      term = '',
      status,
      industry,
      createdAfter,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20
    } = req.query as any;

    const where: any = {};

    // Text search across multiple fields
    if (term) {
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { taxId: { contains: term } },
        { address: { contains: term, mode: 'insensitive' } },
        { industry: { contains: term, mode: 'insensitive' } }
      ];
    }

    // Filters
    if (status) where.status = status;
    if (industry) where.industry = { contains: industry, mode: 'insensitive' };
    if (createdAfter) where.createdAt = { gte: new Date(createdAfter) };

    // Sorting
    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        include: {
          _count: {
            select: { users: true, employees: true }
          }
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.company.count({ where })
    ]);

    res.json({
      companies,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error searching companies:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to search companies' });
  }
});

// GET /api/superadmin/users/search - Advanced search for users
router.get('/users/search', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const {
      term = '',
      role,
      isSuperAdmin,
      isActive,
      companyId,
      createdAfter,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20
    } = req.query as any;

    const where: any = {};

    // Text search across multiple fields
    if (term) {
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { email: { contains: term, mode: 'insensitive' } }
      ];
    }

    // Filters
    if (role) where.role = role;
    if (isSuperAdmin !== undefined) where.isSuperAdmin = isSuperAdmin === 'true';
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (companyId) where.companyId = companyId;
    if (createdAfter) where.createdAt = { gte: new Date(createdAfter) };

    // Sorting
    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          company: {
            select: { id: true, name: true }
          }
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.user.count({ where })
    ]);

    res.json({
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error searching users:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to search users' });
  }
});

// GET /api/superadmin/analytics - Get platform analytics
// GET /api/superadmin/analytics/advanced - Advanced platform analytics
router.get('/analytics/advanced', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { timeframe = '30d' } = req.query as any;

    // Calculate date range
    const now = new Date();
    const startDate = new Date();
    switch (timeframe) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Advanced analytics calculations
    const [
      userEngagement,
      companyHealth,
      systemPerformance,
      predictiveMetrics
    ] = await Promise.all([
      // User engagement analytics
      calculateUserEngagement(prisma, startDate, now),

      // Company health scoring
      calculateCompanyHealth(prisma),

      // System performance metrics
      calculateSystemPerformance(prisma, startDate, now),

      // Predictive analytics
      calculatePredictiveMetrics(prisma, startDate, now)
    ]);

    res.json({
      userEngagement,
      companyHealth,
      systemPerformance,
      predictiveMetrics,
      timeframe,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching advanced analytics:', error);
    res.status(500).json({ error: 'Failed to fetch advanced analytics' });
  }
});

// Helper functions for advanced analytics
async function calculateUserEngagement(prisma: any, startDate: Date, endDate: Date) {
  const [
    dailyActiveUsers,
    weeklyActiveUsers,
    monthlyActiveUsers,
    userRetention,
    featureUsage
  ] = await Promise.all([
    // Daily active users
    prisma.$queryRaw`
      SELECT COUNT(DISTINCT "userId") as count
      FROM "UserSession"
      WHERE "lastActivity" >= NOW() - INTERVAL '24 hours'
    `,

    // Weekly active users
    prisma.$queryRaw`
      SELECT COUNT(DISTINCT "userId") as count
      FROM "UserSession"
      WHERE "lastActivity" >= NOW() - INTERVAL '7 days'
    `,

    // Monthly active users
    prisma.$queryRaw`
      SELECT COUNT(DISTINCT "userId") as count
      FROM "UserSession"
      WHERE "lastActivity" >= NOW() - INTERVAL '30 days'
    `,

    // User retention (users active in last 30 days who were also active 30-60 days ago)
    prisma.$queryRaw`
      SELECT
        COUNT(DISTINCT recent.userId) as retained,
        COUNT(DISTINCT older.userId) as total_previous
      FROM "UserSession" recent
      LEFT JOIN "UserSession" older ON recent."userId" = older."userId"
        AND older."lastActivity" BETWEEN NOW() - INTERVAL '60 days' AND NOW() - INTERVAL '30 days'
      WHERE recent."lastActivity" >= NOW() - INTERVAL '30 days'
    `,

    // Feature usage patterns (simplified - would need audit logs)
    prisma.$queryRaw`
      SELECT
        COUNT(*) as total_actions,
        COUNT(DISTINCT "userId") as active_users
      FROM "AuditLog"
      WHERE "createdAt" >= ${startDate}
    `
  ]);

  return {
    dailyActiveUsers: Number(dailyActiveUsers[0]?.count || 0),
    weeklyActiveUsers: Number(weeklyActiveUsers[0]?.count || 0),
    monthlyActiveUsers: Number(monthlyActiveUsers[0]?.count || 0),
    userRetention: calculateRetentionRate(userRetention[0]),
    featureUsage: {
      totalActions: Number(featureUsage[0]?.total_actions || 0),
      activeUsers: Number(featureUsage[0]?.active_users || 0)
    }
  };
}

async function calculateCompanyHealth(prisma: any) {
  const companies = await prisma.company.findMany({
    include: {
      _count: {
        select: {
          users: true,
          employees: true,
          expenses: true
        }
      },
      users: {
        select: {
          lastLogin: true,
          isActive: true
        }
      }
    }
  });

  const companyHealthScores = companies.map((company: any) => {
    const userCount = company._count.users;
    const employeeCount = company._count.employees;
    const expenseCount = company._count.expenses;

    // Calculate activity score based on recent logins
    const recentLogins = company.users.filter((user: any) =>
      user.lastLogin && new Date(user.lastLogin) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    ).length;

    const activityScore = userCount > 0 ? (recentLogins / userCount) * 100 : 0;
    const growthScore = Math.min((employeeCount + expenseCount) / 10, 100); // Simplified growth metric

    const healthScore = (activityScore + growthScore) / 2;

    return {
      id: company.id,
      name: company.name,
      healthScore: Math.round(healthScore),
      userCount,
      employeeCount,
      expenseCount,
      recentActivity: recentLogins,
      riskLevel: healthScore < 30 ? 'High' : healthScore < 70 ? 'Medium' : 'Low'
    };
  });

  return {
    scores: companyHealthScores.sort((a: any, b: any) => b.healthScore - a.healthScore),
    summary: {
      healthy: companyHealthScores.filter((c: any) => c.healthScore >= 70).length,
      atRisk: companyHealthScores.filter((c: any) => c.healthScore < 70 && c.healthScore >= 30).length,
      critical: companyHealthScores.filter((c: any) => c.healthScore < 30).length
    }
  };
}

async function calculateSystemPerformance(prisma: any, startDate: Date, endDate: Date) {
  const [
    apiResponseTimes,
    errorRates,
    databasePerformance
  ] = await Promise.all([
    // API response time metrics (simplified - would need actual metrics)
    prisma.$queryRaw`
      SELECT
        AVG(EXTRACT(EPOCH FROM ("updatedAt" - "createdAt"))) * 1000 as avg_response_time,
        COUNT(*) as total_requests
      FROM "AuditLog"
      WHERE "createdAt" >= ${startDate}
    `,

    // Error rates from audit logs
    prisma.$queryRaw`
      SELECT
        COUNT(CASE WHEN action LIKE '%error%' OR action LIKE '%fail%' THEN 1 END) as errors,
        COUNT(*) as total_actions
      FROM "AuditLog"
      WHERE "createdAt" >= ${startDate}
    `,

    // Database performance indicators
    prisma.$queryRaw`
      SELECT
        COUNT(*) as total_queries,
        AVG(EXTRACT(EPOCH FROM ("updatedAt" - "createdAt"))) as avg_query_time
      FROM "AuditLog"
      WHERE "createdAt" >= ${startDate}
    `
  ]);

  return {
    apiResponseTime: Number(apiResponseTimes[0]?.avg_response_time || 0),
    totalRequests: Number(apiResponseTimes[0]?.total_requests || 0),
    errorRate: calculateErrorRate(errorRates[0]),
    databaseMetrics: {
      totalQueries: Number(databasePerformance[0]?.total_queries || 0),
      avgQueryTime: Number(databasePerformance[0]?.avg_query_time || 0)
    }
  };
}

async function calculatePredictiveMetrics(prisma: any, startDate: Date, endDate: Date) {
  // Simplified predictive analytics - in real implementation would use ML models
  const [
    userGrowthTrend,
    companyGrowthTrend,
    revenueProjections
  ] = await Promise.all([
    // User growth trend (last 3 months)
    prisma.$queryRaw`
      SELECT
        DATE_TRUNC('month', "createdAt") as month,
        COUNT(*) as new_users
      FROM "User"
      WHERE "createdAt" >= NOW() - INTERVAL '3 months'
      GROUP BY DATE_TRUNC('month', "createdAt")
      ORDER BY month DESC
      LIMIT 3
    `,

    // Company growth trend
    prisma.$queryRaw`
      SELECT
        DATE_TRUNC('month', "createdAt") as month,
        COUNT(*) as new_companies
      FROM "Company"
      WHERE "createdAt" >= NOW() - INTERVAL '3 months'
      GROUP BY DATE_TRUNC('month', "createdAt")
      ORDER BY month DESC
      LIMIT 3
    `,

    // Revenue projections (simplified)
    prisma.$queryRaw`
      SELECT
        COALESCE(SUM(amount), 0) as total_revenue,
        COUNT(*) as total_expenses
      FROM "Expense"
      WHERE "createdAt" >= ${startDate}
    `
  ]);

  const userGrowthRate = calculateGrowthRate(userGrowthTrend);
  const companyGrowthRate = calculateGrowthRate(companyGrowthTrend);

  return {
    userGrowthPrediction: {
      currentRate: userGrowthRate,
      projectedUsers: Math.round((await prisma.user.count()) * (1 + userGrowthRate / 100)),
      confidence: 0.75 // Simplified confidence score
    },
    companyGrowthPrediction: {
      currentRate: companyGrowthRate,
      projectedCompanies: Math.round((await prisma.company.count()) * (1 + companyGrowthRate / 100)),
      confidence: 0.70
    },
    revenueProjection: {
      currentRevenue: Number(revenueProjections[0]?.total_revenue || 0),
      projectedRevenue: Number(revenueProjections[0]?.total_revenue || 0) * 1.15, // 15% growth projection
      expenseCount: Number(revenueProjections[0]?.total_expenses || 0)
    }
  };
}

function calculateRetentionRate(retentionData: any) {
  const { retained, total_previous } = retentionData;
  return total_previous > 0 ? Math.round((retained / total_previous) * 100) : 0;
}

function calculateErrorRate(errorData: any) {
  const { errors, total_actions } = errorData;
  return total_actions > 0 ? Math.round((errors / total_actions) * 100) : 0;
}

function calculateGrowthRate(trendData: any[]) {
  if (trendData.length < 2) return 0;

  const current = Number(trendData[0]?.new_users || trendData[0]?.new_companies || 0);
  const previous = Number(trendData[1]?.new_users || trendData[1]?.new_companies || 0);

  if (previous === 0) return current > 0 ? 100 : 0;

  return Math.round(((current - previous) / previous) * 100);
}

router.get('/analytics', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;

    // Get various analytics data
    const [
      companiesByIndustry,
      usersByMonth,
      companiesByMonth,
      topCompaniesByUsers,
      systemHealth,
    ] = await Promise.all([
      // Companies by industry
      prisma.$queryRaw`
        SELECT industry, COUNT(*) as count
        FROM "Company"
        WHERE industry IS NOT NULL
        GROUP BY industry
        ORDER BY count DESC
        LIMIT 10
      `,

      // User registrations by month (last 12 months)
      prisma.$queryRaw`
        SELECT
          DATE_TRUNC('month', "createdAt") as month,
          COUNT(*) as count
        FROM "User"
        WHERE "createdAt" >= NOW() - INTERVAL '12 months'
        GROUP BY DATE_TRUNC('month', "createdAt")
        ORDER BY month ASC
      `,

      // Company registrations by month (last 12 months)
      prisma.$queryRaw`
        SELECT
          DATE_TRUNC('month', "createdAt") as month,
          COUNT(*) as count
        FROM "Company"
        WHERE "createdAt" >= NOW() - INTERVAL '12 months'
        GROUP BY DATE_TRUNC('month', "createdAt")
        ORDER BY month ASC
      `,

      // Top companies by user count
      prisma.company.findMany({
        take: 10,
        include: {
          _count: {
            select: {
              users: true,
              employees: true,
            },
          },
        },
        orderBy: {
          users: {
            _count: 'desc',
          },
        },
      }),

      // Basic system health metrics
      Promise.resolve({
        databaseStatus: 'healthy',
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
      }),
    ]);

    res.json({
      companiesByIndustry,
      usersByMonth,
      companiesByMonth,
      topCompaniesByUsers,
      systemHealth,
    });
  } catch (error) {
    console.error('Error fetching analytics:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch analytics data' });
  }
});

// GET /api/superadmin/current-token - Debug endpoint to check current JWT token
router.get('/current-token', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const jwt = require('jsonwebtoken');
    const token = req.cookies?.rb_token;

    let decodedToken = null;
    if (token) {
      try {
        decodedToken = jwt.decode(token);
      } catch (decodeError) {
        console.log('Could not decode token:', decodeError);
      }
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        companyId: user.companyId,
        role: user.role,
        isSuperAdmin: user.isSuperAdmin
      },
      tokenInfo: {
        hasToken: !!token,
        decodedToken: decodedToken,
        tokenLength: token ? token.length : 0
      }
    });
  } catch (error) {
    console.error('Error getting current token:', error);
    res.status(500).json({ error: 'Failed to get current token' });
  }
});

// POST /api/superadmin/switch-company - Switch SuperAdmin to a different company context
router.post('/switch-company', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.body || {};

    console.log('🔄 Company switch request:', { companyId, currentUser: (req as any).user });

    if (!companyId) {
      return res.status(400).json({ error: 'Company ID is required' });
    }

    // Verify the company exists
    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { id: true, name: true }
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    const user = (req as any).user;
    console.log('🔄 Switching from company', user.companyId, 'to company', companyId);

    // Generate new JWT token with the new company context

    const token = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        companyId: companyId, // Updated company context
        isSuperAdmin: user.isSuperAdmin,
        role: user.role || 'SuperAdmin',
      },
      process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
      JWT_CONFIG as any
    );

    // Set the new token as an httpOnly cookie
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('rb_token', token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      domain: isProduction ? undefined : 'localhost', // Set domain for development
      maxAge: sevenDaysMs,
    });

    console.log('🔄 Token generated and cookie set for company switch');

    res.json({
      success: true,
      message: `Switched to company: ${company.name}`,
      token: token, // Include token in response for debugging
      company: {
        id: company.id,
        name: company.name
      },
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        companyId: companyId,
        isSuperAdmin: user.isSuperAdmin
      }
    });

  } catch (error) {
    console.error('Error switching company:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to switch company' });
  }
});

// ===========================================
// AI-POWERED FEATURES
// ===========================================

// GET /api/superadmin/ai/anomalies - Get anomaly detection report
router.get('/ai/anomalies', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { timeWindow = 24 } = req.query as any;
    const report = await anomalyDetectionService.getAnomalyReport(Number(timeWindow));
    res.json(report);
  } catch (error) {
    console.error('Error getting anomaly report:', error);
    res.status(500).json({ error: 'Failed to generate anomaly report' });
  }
});

// GET /api/superadmin/ai/churn-predictions - Get churn predictions
router.get('/ai/churn-predictions', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.query as any;
    const predictions = await predictiveChurnService.getChurnPredictions(Number(limit));
    res.json({ predictions });
  } catch (error) {
    console.error('Error getting churn predictions:', error);
    res.status(500).json({ error: 'Failed to generate churn predictions' });
  }
});

// GET /api/superadmin/ai/churn-insights - Get churn insights and recommendations
router.get('/ai/churn-insights', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const insights = await predictiveChurnService.getChurnInsights();
    res.json(insights);
  } catch (error) {
    console.error('Error getting churn insights:', error);
    res.status(500).json({ error: 'Failed to generate churn insights' });
  }
});

// GET /api/superadmin/ai/user-churn/:userId - Analyze specific user churn risk
router.get('/ai/user-churn/:userId', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const risk = await predictiveChurnService.analyzeUserChurnRisk(userId);
    res.json(risk);
  } catch (error) {
    console.error('Error analyzing user churn risk:', error);
    res.status(500).json({ error: 'Failed to analyze user churn risk' });
  }
});

// GET /api/superadmin/ai/remediation-status - Get auto-remediation status
router.get('/ai/remediation-status', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const status = await autoRemediationService.getRemediationStatus();
    res.json(status);
  } catch (error) {
    console.error('Error getting remediation status:', error);
    res.status(500).json({ error: 'Failed to get remediation status' });
  }
});

// POST /api/superadmin/ai/remediation/trigger/:ruleId - Manually trigger remediation rule
router.post('/ai/remediation/trigger/:ruleId', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const success = await autoRemediationService.triggerRemediationRule(ruleId);
    res.json({ success, ruleId });
  } catch (error) {
    console.error('Error triggering remediation rule:', error);
    res.status(500).json({ error: 'Failed to trigger remediation rule' });
  }
});

// PATCH /api/superadmin/ai/remediation/rules/:ruleId - Enable/disable remediation rule
router.patch('/ai/remediation/rules/:ruleId', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const { enabled } = req.body;
    const success = autoRemediationService.setRuleEnabled(ruleId, enabled);
    res.json({ success, ruleId, enabled });
  } catch (error) {
    console.error('Error updating remediation rule:', error);
    res.status(500).json({ error: 'Failed to update remediation rule' });
  }
});

// GET /api/superadmin/ai/security-dashboard - Get security dashboard data
router.get('/ai/security-dashboard', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const dashboard = await advancedSecurityService.getSecurityDashboard();
    res.json(dashboard);
  } catch (error) {
    console.error('Error getting security dashboard:', error);
    res.status(500).json({ error: 'Failed to get security dashboard' });
  }
});

// GET /api/superadmin/ai/market-analysis - Generate market analysis
router.get('/ai/market-analysis', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const { timeframe = '1y' } = req.query as any;
    const analysis = await businessIntelligenceService.generateMarketAnalysis(timeframe);
    res.json(analysis);
  } catch (error) {
    console.error('Error generating market analysis:', error);
    res.status(500).json({ error: 'Failed to generate market analysis' });
  }
});

// GET /api/superadmin/ai/user-segmentation - Perform user segmentation
router.get('/ai/user-segmentation', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const segmentation = await businessIntelligenceService.performUserSegmentation();
    res.json(segmentation);
  } catch (error) {
    console.error('Error performing user segmentation:', error);
    res.status(500).json({ error: 'Failed to perform user segmentation' });
  }
});

// GET /api/superadmin/ai/revenue-optimization - Generate revenue optimization recommendations
router.get('/ai/revenue-optimization', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const optimization = await businessIntelligenceService.generateRevenueOptimization();
    res.json(optimization);
  } catch (error) {
    console.error('Error generating revenue optimization:', error);
    res.status(500).json({ error: 'Failed to generate revenue optimization' });
  }
});

// GET /api/superadmin/ai/business-intelligence - Get comprehensive BI dashboard
router.get('/ai/business-intelligence', authMiddleware(), superAdminMiddleware, async (req: Request, res: Response) => {
  try {
    const [marketAnalysis, userSegmentation, revenueOptimization, churnInsights] = await Promise.all([
      businessIntelligenceService.generateMarketAnalysis('1y'),
      businessIntelligenceService.performUserSegmentation(),
      businessIntelligenceService.generateRevenueOptimization(),
      predictiveChurnService.getChurnInsights()
    ]);

    res.json({
      marketAnalysis,
      userSegmentation,
      revenueOptimization,
      churnInsights,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error generating business intelligence dashboard:', error);
    res.status(500).json({ error: 'Failed to generate business intelligence dashboard' });
  }
});

// Mount pricing routes
router.use('/pricing', pricingRouter);

export default router;
