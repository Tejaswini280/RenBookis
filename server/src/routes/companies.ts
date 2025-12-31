import { Router, type Request, type Response } from 'express';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { isValidTaxId } from '../utils/validation.js';

const router = Router();

// Validation schemas
const updateCompanySchema = z.object({
  name: z.string().min(1, 'Company name is required').max(100, 'Company name too long'),
  taxId: z.string()
    .max(20, 'Tax ID too long')
    .refine((val: string) => {
      if (!val || val.trim() === '') return true; // Allow empty values
      return isValidTaxId(val);
    }, 'Invalid Tax ID format (EIN: XX-XXXXXXX, SSN: XXX-XX-XXXX, or VAT ID)')
    .optional(),
  address: z.string().max(255, 'Address too long').optional(),
  industry: z.string().max(100, 'Industry name too long').optional(),
  foundedYear: z.number().int().min(1800).max(new Date().getFullYear()).optional(),
  currency: z.string().length(3, 'Currency must be 3 characters').optional(),
  fiscalYearStart: z.string().optional(),
  timezone: z.string().optional(),
  requireApproval: z.boolean().optional(),
  autoApproveUnder: z.boolean().optional(),
  autoApproveThreshold: z.coerce.number().min(0).max(999999.99).optional(),
  requireReceipts: z.boolean().optional(),
  rbac: z.object({}).optional(),
  notifications: z.object({}).optional(),
  security: z.object({}).optional(),
});

// Get current company including settings
router.get('/me', authMiddleware(), async (req: any, res: Response) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return res.status(404).json({ error: 'Company not found' });
  res.json(company);
});

// Update current company settings (Admin or higher)
router.patch('/me', authMiddleware(['Admin','Accountant','Manager']), async (req: any, res: Response) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const payload = req.body || {};

  // Validate payload
  try {
    updateCompanySchema.parse(payload);
  } catch (error: any) {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.errors
    });
  }

  const allowed: any = {
    name: payload.name,
    taxId: payload.taxId,
    address: payload.address,
    industry: payload.industry,
    foundedYear: payload.foundedYear != null ? Number(payload.foundedYear) : undefined,
    currency: payload.currency,
    fiscalYearStart: payload.fiscalYearStart,
    timezone: payload.timezone,
    requireApproval: payload.requireApproval,
    autoApproveUnder: payload.autoApproveUnder,
    autoApproveThreshold: payload.autoApproveThreshold != null ? Number(payload.autoApproveThreshold) : undefined,
    requireReceipts: payload.requireReceipts,
    rbac: payload.rbac,
    notifications: payload.notifications,
    security: payload.security,
  };
  Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k]);
  const updated = await prisma.company.update({ where: { id: companyId }, data: allowed });
  res.json(updated);
});

// SuperAdmin: list all companies
router.get('/', authMiddleware(['SuperAdmin']), async (req: any, res: Response) => {
  const {prisma} = req;
  const companies = await prisma.company.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(companies);
});

// SuperAdmin: create company
router.post('/', authMiddleware(['SuperAdmin']), async (req: any, res: Response) => {
  const {prisma} = req;
  const payload = req.body || {};
  const data: any = {
    name: payload.name,
    taxId: payload.taxId,
    address: payload.address,
    industry: payload.industry,
    foundedYear: payload.foundedYear != null ? Number(payload.foundedYear) : undefined,
    currency: payload.currency || 'USD',
    fiscalYearStart: payload.fiscalYearStart || 'January',
    timezone: payload.timezone || 'America/Los_Angeles',
    requireApproval: payload.requireApproval ?? true,
    autoApproveUnder: payload.autoApproveUnder ?? false,
    autoApproveThreshold: payload.autoApproveThreshold != null ? Number(payload.autoApproveThreshold) : undefined,
    requireReceipts: payload.requireReceipts ?? true,
  };
  Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
  const company = await prisma.company.create({ data });
  res.json(company);
});

export default router;

// RBAC CRUD for current company
const rbacSchema = z.object({
  roles: z.record(
    z.string(),
    z.object({
      actions: z.array(z.string()).optional(),
      pages: z.array(z.string()).optional(),
    })
  ).optional(),
  actions: z.record(z.string(), z.array(z.string())).optional(),
  pages: z.record(z.string(), z.array(z.string())).optional(),
}).passthrough();

router.get('/me/rbac', authMiddleware(), async (req: any, res: Response) => {
  const { prisma } = req;
  const { companyId } = req.user;
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { rbac: true } });
  res.json(company?.rbac || {});
});

router.put('/me/rbac', authMiddleware(['SuperAdmin', 'Admin', 'FinanceManager', 'HRManager']), async (req: any, res: Response) => {
  const { prisma } = req;
  const { companyId, id: userId } = req.user;
  
  try {
    const parsed = rbacSchema.parse(req.body);
    
    // Get current RBAC configuration for audit
    const currentCompany = await prisma.company.findUnique({ 
      where: { id: companyId }, 
      select: { rbac: true } 
    });
    
    const oldRbac = currentCompany?.rbac || {};
    
    // Update company RBAC
    const updated = await prisma.company.update({ 
      where: { id: companyId }, 
      data: { rbac: parsed } 
    });
    
    // Log permission changes for audit
    if (parsed.actions || parsed.pages) {
      const changes: any[] = [];
      
      // Log changes for each role
      if (parsed.actions) {
        Object.entries(parsed.actions).forEach(([roleId, newActions]) => {
          const oldActions = (oldRbac as any)?.actions?.[roleId] || [];
          const newActionsArray = newActions as string[];
          if (JSON.stringify(oldActions.sort()) !== JSON.stringify(newActionsArray.sort())) {
            changes.push({
              roleId,
              oldPermissions: { actions: oldActions },
              newPermissions: { actions: newActionsArray },
              changeType: 'updated'
            });
          }
        });
      }

      if (parsed.pages) {
        Object.entries(parsed.pages).forEach(([roleId, newPages]) => {
          const oldPages = (oldRbac as any)?.pages?.[roleId] || [];
          const newPagesArray = newPages as string[];
          if (JSON.stringify(oldPages.sort()) !== JSON.stringify(newPagesArray.sort())) {
            changes.push({
              roleId,
              oldPermissions: { pages: oldPages },
              newPermissions: { pages: newPagesArray },
              changeType: 'updated'
            });
          }
        });
      }
      
      // Create audit records
      for (const change of changes) {
        await prisma.permissionAudit.create({
          data: {
            companyId,
            changedById: userId,
            roleId: change.roleId,
            oldPermissions: change.oldPermissions,
            newPermissions: change.newPermissions,
            changeType: change.changeType,
            reason: 'RBAC configuration updated via API'
          }
        });
      }
    }
    
    res.json(updated.rbac || {});
  } catch (e: any) {
    if (e?.errors) return res.status(400).json({ error: 'Validation failed', details: e.errors });
    res.status(500).json({ error: 'Failed to update RBAC' });
  }
});

// Get permission audit logs
router.get('/me/rbac/audit', authMiddleware(['SuperAdmin', 'Admin', 'FinanceManager', 'HRManager']), async (req: any, res: Response) => {
  const { prisma } = req;
  const { companyId } = req.user;
  
  try {
    const { page = 1, limit = 50, roleId, changeType } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    
    const where: any = { companyId };
    if (roleId) where.roleId = roleId;
    if (changeType) where.changeType = changeType;
    
    const [auditLogs, total] = await Promise.all([
      prisma.permissionAudit.findMany({
        where,
        include: {
          changedBy: {
            select: { name: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit)
      }),
      prisma.permissionAudit.count({ where })
    ]);
    
    res.json({
      logs: auditLogs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Failed to fetch audit logs:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

// Shared Resources Management
router.get('/shared-resources', authMiddleware(), async (req: any, res: Response) => {
  const { prisma } = req;
  const { companyId } = req.user;
  
  try {
    // For now, return empty array as this feature may not be fully implemented
    // This prevents 404 errors while the feature is being developed
    res.json({
      resources: [],
      message: 'Shared resources feature is under development'
    });
  } catch (error) {
    console.error('Failed to fetch shared resources:', error);
    res.status(500).json({ error: 'Failed to fetch shared resources' });
  }
});

// Inter-Company Transactions
router.get('/inter-company-transactions', authMiddleware(), async (req: any, res: Response) => {
  const { prisma } = req;
  const { companyId } = req.user;
  
  try {
    // For now, return empty array as this feature may not be fully implemented
    // This prevents 404 errors while the feature is being developed
    res.json({
      transactions: [],
      message: 'Inter-company transactions feature is under development'
    });
  } catch (error) {
    console.error('Failed to fetch inter-company transactions:', error);
    res.status(500).json({ error: 'Failed to fetch inter-company transactions' });
  }
});

// Company Groups Management
router.get('/groups', authMiddleware(), async (req: any, res: Response) => {
  const { prisma } = req;
  const { companyId } = req.user;
  
  try {
    // For now, return empty array as this feature may not be fully implemented
    // This prevents 404 errors while the feature is being developed
    res.json({
      groups: [],
      message: 'Company groups feature is under development'
    });
  } catch (error) {
    console.error('Failed to fetch company groups:', error);
    res.status(500).json({ error: 'Failed to fetch company groups' });
  }
});

// Create Company Group
router.post('/groups', authMiddleware(['SuperAdmin', 'Admin']), async (req: any, res: Response) => {
  const { prisma } = req;
  const { companyId } = req.user;
  
  try {
    const { name, description, companyIds } = req.body;
    
    // For now, return a placeholder response
    // This prevents 404 errors while the feature is being developed
    res.json({
      id: 'temp-group-id',
      name: name || 'New Group',
      description: description || '',
      companyIds: companyIds || [],
      message: 'Company groups feature is under development'
    });
  } catch (error) {
    console.error('Failed to create company group:', error);
    res.status(500).json({ error: 'Failed to create company group' });
  }
});


