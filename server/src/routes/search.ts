import { Router } from 'express';
import { cache, CACHE_TTL } from '../middleware/cache.js';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';
import { authorizeAction } from '../middleware/security.js';
import { validateRequest } from '../middleware/security.js';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import { S3Client, ListObjectsV2Command } from '@aws-sdk/client-s3';

const router = Router();

// Search validation schema
const searchSchema = z.object({
  query: z.object({
    q: z.string().min(1).max(100),
    types: z.string().optional(),
    dateStart: z.string().optional(),
    dateEnd: z.string().optional(),
    amountMin: z.string().optional(),
    amountMax: z.string().optional(),
    limit: z.string().optional(),
    sortBy: z.enum(['relevance', 'date', 'amount']).optional(),
  }),
});

// Search suggestions schema
const suggestionsSchema = z.object({
  query: z.object({
    q: z.string().min(1).max(50),
    limit: z.string().optional(),
  }),
});

// Search analytics schema
const analyticsSchema = z.object({
  query: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    userId: z.string().optional(),
  }),
});

interface SearchResult {
  id: string;
  type: 'expense' | 'employee' | 'document' | 'project' | 'invoice';
  title: string;
  description: string;
  url: string;
  metadata: Record<string, any>;
  score: number;
}

// Simple text search function
const calculateSearchScore = (text: string, query: string): number => {
  const textLower = text.toLowerCase();
  const queryLower = query.toLowerCase();
  
  if (textLower.includes(queryLower)) {
    return 1.0;
  }
  
  // Partial word matching
  const queryWords = queryLower.split(' ').filter(word => word.length > 2);
  const textWords = textLower.split(' ');
  
  let matches = 0;
  for (const queryWord of queryWords) {
    for (const textWord of textWords) {
      if (textWord.includes(queryWord) || queryWord.includes(textWord)) {
        matches++;
        break;
      }
    }
  }
  
  return matches / queryWords.length;
};

// Search expenses
const searchExpenses = async (prisma: PrismaClient, query: string, companyId: string, filters: any): Promise<SearchResult[]> => {
  const where: any = {
    companyId,
    OR: [
      { description: { contains: query, mode: 'insensitive' } },
      { category: { contains: query, mode: 'insensitive' } },
      { merchant: { contains: query, mode: 'insensitive' } },
    ]
  };

  if (filters.dateStart || filters.dateEnd) {
    where.date = {};
    if (filters.dateStart) where.date.gte = new Date(filters.dateStart);
    if (filters.dateEnd) where.date.lte = new Date(filters.dateEnd);
  }

  if (filters.amountMin || filters.amountMax) {
    where.amount = {};
    if (filters.amountMin) where.amount.gte = parseFloat(filters.amountMin);
    if (filters.amountMax) where.amount.lte = parseFloat(filters.amountMax);
  }

  const expenses = await prisma.expense.findMany({
    where,
    take: 10,
  });

  return expenses.map(expense => {
    const searchText = `${expense.description} ${expense.category || ''}`;
    const score = calculateSearchScore(searchText, query);
    
    return {
      id: expense.id,
      type: 'expense' as const,
      title: expense.description,
      description: `${expense.category || 'Uncategorized'}`,
      url: `/expenses/${expense.id}`,
      metadata: {
        amount: expense.amount,
        date: expense.date,
        status: expense.status,
      },
      score,
    };
  }).filter((result: SearchResult) => result.score > 0.1);
};

// Search employees
const searchEmployees = async (prisma: PrismaClient, query: string, companyId: string): Promise<SearchResult[]> => {
  const employees = await prisma.employee.findMany({
    where: {
      companyId,
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
        { position: { contains: query, mode: 'insensitive' } },
        { department: { contains: query, mode: 'insensitive' } },
      ]
    },
    take: 10,
  });

  return employees.map((employee: any) => {
    const searchText = `${employee.name} ${employee.email} ${employee.position} ${employee.department}`;
    const score = calculateSearchScore(searchText, query);
    
    return {
      id: employee.id,
      type: 'employee' as const,
      title: employee.name,
      description: `${employee.position} • ${employee.department}`,
      url: `/employees/${employee.id}`,
      metadata: {
        email: employee.email,
        status: employee.status,
        hireDate: employee.hireDate,
      },
      score,
    };
  }).filter((result: SearchResult) => result.score > 0.1);
};

// Search documents (files) via S3 or local uploads listing
const searchDocuments = async (_prisma: PrismaClient, query: string, _companyId: string): Promise<SearchResult[]> => {
  const results: SearchResult[] = [];
  const q = query.toLowerCase();

  const bucket = process.env.S3_BUCKET as string | undefined;
  const region = process.env.S3_REGION || 'ap-south-1';

  if (bucket) {
    try {
      const s3 = new S3Client({
        region,
        endpoint: process.env.S3_ENDPOINT || undefined,
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
        credentials: process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY ? {
          accessKeyId: process.env.S3_ACCESS_KEY_ID,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
        } : undefined,
      });
      const out = await s3.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: 'receipts/' }));
      const entries = out.Contents || [];
      for (const obj of entries) {
        const key = obj.Key as string;
        const name = key.split('/').pop() || key;
        if (name.toLowerCase().includes(q)) {
          results.push({
            id: key,
            type: 'document',
            title: name,
            description: 'Receipt document',
            url: `https://${bucket}.s3-${region}.amazonaws.com/${key}`,
            metadata: { uploadedAt: obj.LastModified?.toISOString() },
            score: 1.0,
          });
        }
      }
      return results;
    } catch {
      // fall through to local
    }
  }

  // Local fallback: search filenames
  try {
    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const receiptsDir = path.join(uploadsRoot, 'receipts');
    if (!fs.existsSync(receiptsDir)) return results;
    const files = fs.readdirSync(receiptsDir);
    for (const fname of files) {
      if (fname.toLowerCase().includes(q)) {
        results.push({
          id: fname,
          type: 'document',
          title: fname,
          description: 'Receipt document',
          url: `/uploads/receipts/${fname}`,
          metadata: {},
          score: 1.0,
        });
      }
    }
  } catch {}

  return results;
};

// Search projects
const searchProjects = async (prisma: PrismaClient, query: string, companyId: string): Promise<SearchResult[]> => {
  const projects = await prisma.project.findMany({
    where: {
      companyId,
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { client: { name: { contains: query, mode: 'insensitive' } } },
      ]
    },
    include: {
      client: true,
    },
    take: 10,
  });

  return projects.map(project => {
    const searchText = `${project.name} ${project.description || ''} ${project.client?.name || ''}`;
    const score = calculateSearchScore(searchText, query);
    
    return {
      id: project.id,
      type: 'project' as const,
      title: project.name,
      description: `${project.client?.name || 'No Client'} • ${project.status}`,
      url: `/projects/${project.id}`,
      metadata: {
        status: project.status,
        startDate: project.startDate,
        endDate: project.endDate,
        budget: project.budget,
      },
      score,
    };
  }).filter((result: SearchResult) => result.score > 0.1);
};

// Search invoices
const searchInvoices = async (prisma: PrismaClient, query: string, companyId: string, filters: any): Promise<SearchResult[]> => {
  const where: any = {
    companyId,
    OR: [
      { invoiceNumber: { contains: query, mode: 'insensitive' } },
      { client: { name: { contains: query, mode: 'insensitive' } } },
    ]
  };

  if (filters.dateStart || filters.dateEnd) {
    where.dueDate = {};
    if (filters.dateStart) where.dueDate.gte = new Date(filters.dateStart);
    if (filters.dateEnd) where.dueDate.lte = new Date(filters.dateEnd);
  }

  if (filters.amountMin || filters.amountMax) {
    where.totalAmount = {};
    if (filters.amountMin) where.totalAmount.gte = parseFloat(filters.amountMin);
    if (filters.amountMax) where.totalAmount.lte = parseFloat(filters.amountMax);
  }

  const invoices = await prisma.invoice.findMany({
    where,
    include: {
      client: true,
    },
    take: 10,
  });

  return invoices.map(invoice => {
    const searchText = `${invoice.invoiceNumber} ${invoice.client?.name || ''}`;
    const score = calculateSearchScore(searchText, query);
    
    return {
      id: invoice.id,
      type: 'invoice' as const,
      title: `Invoice ${invoice.invoiceNumber}`,
      description: `${invoice.client?.name || 'No Client'} • ${invoice.status}`,
      url: `/billing/invoices/${invoice.id}`,
      metadata: {
        amount: invoice.total,
        dueDate: invoice.dueDate,
        status: invoice.status,
        client: invoice.client?.name,
      },
      score,
    };
  }).filter((result: SearchResult) => result.score > 0.1);
};

// Main search endpoint
router.get('/', authMiddleware(), authorizeAction(['expense:view', 'employee:view', 'project:view', 'invoice:view', 'document:view']), cache({ ttl: CACHE_TTL.SHORT }), validateRequest(searchSchema), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { q: query, types, dateStart, dateEnd, amountMin, amountMax } = req.query as any;
  const page = parseInt((req.query as any).page || '1', 10) || 1;
  const pageSize = Math.min(100, Math.max(1, parseInt((req.query as any).pageSize || '20', 10)));

  try {
    const searchTypes = types ? types.split(',').filter(Boolean) : ['expense', 'employee', 'document', 'project', 'invoice'];
    const filters = { dateStart, dateEnd, amountMin, amountMax };

    const allResults: SearchResult[] = [];

    // Search based on selected types
    if (searchTypes.includes('expense')) {
      const expenseResults = await searchExpenses(prisma, query, companyId, filters);
      allResults.push(...expenseResults);
    }

    if (searchTypes.includes('employee')) {
      const employeeResults = await searchEmployees(prisma, query, companyId);
      allResults.push(...employeeResults);
    }

    if (searchTypes.includes('document')) {
      const documentResults = await searchDocuments(prisma, query, companyId);
      allResults.push(...documentResults);
    }

    if (searchTypes.includes('project')) {
      const projectResults = await searchProjects(prisma, query, companyId);
      allResults.push(...projectResults);
    }

    if (searchTypes.includes('invoice')) {
      const invoiceResults = await searchInvoices(prisma, query, companyId, filters);
      allResults.push(...invoiceResults);
    }

    // Sort by relevance score and paginate
    const sortedResults = allResults.sort((a, b) => b.score - a.score);
    const total = sortedResults.length;
    const start = (page - 1) * pageSize;
    const pageItems = sortedResults.slice(start, start + pageSize);

    res.setHeader('X-Total-Count', String(total));
    res.setHeader('X-Page-Count', String(Math.ceil(total / pageSize)));
    res.json(pageItems);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Quick search endpoint for recent items
router.get('/quick', authMiddleware(), authorizeAction(['expense:view', 'employee:view', 'project:view']), cache({ ttl: CACHE_TTL.SHORT }), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;

  try {
    const [recentExpenses, recentEmployees, recentProjects] = await Promise.all([
      prisma.expense.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.employee.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.project.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { client: true },
      }),
    ]);

    const quickResults: SearchResult[] = [
      ...recentExpenses.map((expense: any) => ({
        id: expense.id,
        type: 'expense' as const,
        title: expense.description,
        description: `${expense.category || 'Uncategorized'}`,
        url: `/expenses/${expense.id}`,
        metadata: {
          amount: expense.amount,
          date: expense.date,
          status: expense.status,
        },
        score: 1.0,
      })),
      ...recentEmployees.map((employee: any) => ({
        id: employee.id,
        type: 'employee' as const,
        title: employee.name,
        description: `${employee.position} • ${employee.department}`,
        url: `/employees/${employee.id}`,
        metadata: {
          email: employee.email,
          status: employee.status,
        },
        score: 1.0,
      })),
      ...recentProjects.map((project: any) => ({
        id: project.id,
        type: 'project' as const,
        title: project.name,
        description: `${project.client?.name || 'No Client'} • ${project.status}`,
        url: `/projects/${project.id}`,
        metadata: {
          status: project.status,
          budget: project.budget,
        },
        score: 1.0,
      })),
    ];

    res.json(quickResults);
  } catch (error) {
    console.error('Quick search error:', error);
    res.status(500).json({ error: 'Quick search failed' });
  }
});

// Search suggestions endpoint
router.get('/suggestions', authMiddleware(), authorizeAction(['expense:view', 'employee:view', 'project:view']), cache({ ttl: CACHE_TTL.SHORT }), validateRequest(suggestionsSchema), async (req: any, res) => {
  const { prisma } = req;
  const { companyId } = req.user;
  const { q: query, limit = '10' } = req.query as any;
  const limitNum = Math.min(parseInt(limit, 10), 20);

  try {
    const suggestions = [];

    // Get popular search terms from recent searches (if we had a search log table)
    // For now, we'll generate suggestions based on existing data

    // Employee name suggestions
    const employeeSuggestions = await prisma.employee.findMany({
      where: {
        companyId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { position: { contains: query, mode: 'insensitive' } },
        ]
      },
      select: { name: true, position: true },
      take: 5,
    });

    for (const emp of employeeSuggestions) {
      suggestions.push({
        text: emp.name,
        type: 'employee',
        category: 'People',
        count: 1,
      });
      if (emp.position) {
        suggestions.push({
          text: emp.position,
          type: 'position',
          category: 'Roles',
          count: 1,
        });
      }
    }

    // Project name suggestions
    const projectSuggestions = await prisma.project.findMany({
      where: {
        companyId,
        name: { contains: query, mode: 'insensitive' }
      },
      select: { name: true },
      take: 3,
    });

    for (const proj of projectSuggestions) {
      suggestions.push({
        text: proj.name,
        type: 'project',
        category: 'Projects',
        count: 1,
      });
    }

    // Category suggestions from expenses
    const categorySuggestions = await prisma.expense.findMany({
      where: {
        companyId,
        category: { contains: query, mode: 'insensitive' }
      },
      select: { category: true },
      distinct: ['category'],
      take: 3,
    });

    for (const cat of categorySuggestions) {
      suggestions.push({
        text: cat.category,
        type: 'category',
        category: 'Categories',
        count: 1,
      });
    }

    // Remove duplicates and limit results
    const uniqueSuggestions = suggestions
      .filter((suggestion, index, self) =>
        index === self.findIndex(s => s.text === suggestion.text)
      )
      .slice(0, limitNum);

    res.json({
      suggestions: uniqueSuggestions,
      total: uniqueSuggestions.length,
    });
  } catch (error) {
    console.error('Search suggestions error:', error);
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

// Search analytics endpoint
router.get('/analytics', authMiddleware(), authorizeAction(['expense:view', 'employee:view', 'project:view', 'invoice:view']), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  const { prisma } = req;
  const { companyId } = req.user;
  const { startDate, endDate, userId } = req.query as any;

  try {
    const whereClause: any = { companyId };

    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt.gte = new Date(startDate);
      if (endDate) whereClause.createdAt.lte = new Date(endDate);
    }

    if (userId) {
      whereClause.id = userId; // Assuming we had a search log table
    }

    // For now, return basic analytics based on available data
    const [
      totalExpenses,
      totalEmployees,
      totalProjects,
      totalInvoices,
      recentExpenses,
      recentProjects,
    ] = await Promise.all([
      prisma.expense.count({ where: { companyId } }),
      prisma.employee.count({ where: { companyId } }),
      prisma.project.count({ where: { companyId } }),
      prisma.invoice.count({ where: { companyId } }),
      prisma.expense.count({
        where: {
          companyId,
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
      }),
      prisma.project.count({
        where: {
          companyId,
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
      }),
    ]);

    res.json({
      analytics: {
        searchableItems: {
          expenses: totalExpenses,
          employees: totalEmployees,
          projects: totalProjects,
          invoices: totalInvoices,
          documents: 0, // Would need to implement document counting
        },
        recentActivity: {
          newExpenses: recentExpenses,
          newProjects: recentProjects,
        },
        searchTrends: {
          popularTerms: [], // Would need search log table
          popularCategories: [], // Would need search log table
        },
      },
    });
  } catch (error) {
    console.error('Search analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Advanced search with enhanced sorting and filtering
router.get('/advanced', authMiddleware(), authorizeAction(['expense:view', 'employee:view', 'project:view', 'invoice:view', 'document:view']), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  const { prisma } = req;
  const { companyId } = req.user;
  const {
    q: query,
    types,
    dateStart,
    dateEnd,
    amountMin,
    amountMax,
    limit = '20',
    sortBy = 'relevance',
    page = '1',
  } = req.query as any;

  try {
    const pageNum = parseInt(page, 10);
    const limitNum = Math.min(parseInt(limit, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const searchTypes = types ? types.split(',').filter(Boolean) : ['expense', 'employee', 'document', 'project', 'invoice'];
    const filters = { dateStart, dateEnd, amountMin, amountMax };

    const allResults: SearchResult[] = [];

    // Enhanced search with better scoring and metadata
    if (searchTypes.includes('expense')) {
      const expenseResults = await searchExpenses(prisma, query, companyId, filters);
      allResults.push(...expenseResults);
    }

    if (searchTypes.includes('employee')) {
      const employeeResults = await searchEmployees(prisma, query, companyId);
      allResults.push(...employeeResults);
    }

    if (searchTypes.includes('project')) {
      const projectResults = await searchProjects(prisma, query, companyId);
      allResults.push(...projectResults);
    }

    if (searchTypes.includes('invoice')) {
      const invoiceResults = await searchInvoices(prisma, query, companyId, filters);
      allResults.push(...invoiceResults);
    }

    // Enhanced sorting
    let sortedResults = allResults;
    switch (sortBy) {
      case 'date':
        sortedResults = allResults.sort((a, b) => {
          const aDate = a.metadata?.date || a.metadata?.createdAt || '1970-01-01';
          const bDate = b.metadata?.date || b.metadata?.createdAt || '1970-01-01';
          return new Date(bDate).getTime() - new Date(aDate).getTime();
        });
        break;
      case 'amount':
        sortedResults = allResults.sort((a, b) => {
          const aAmount = a.metadata?.amount || 0;
          const bAmount = b.metadata?.amount || 0;
          return bAmount - aAmount;
        });
        break;
      case 'relevance':
      default:
        sortedResults = allResults.sort((a, b) => b.score - a.score);
        break;
    }

    const total = sortedResults.length;
    const pageItems = sortedResults.slice(skip, skip + limitNum);

    res.setHeader('X-Total-Count', String(total));
    res.setHeader('X-Page-Count', String(Math.ceil(total / limitNum)));
    res.json({
      results: pageItems,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
      metadata: {
        query,
        types: searchTypes,
        sortBy,
        filters,
      },
    });
  } catch (error) {
    console.error('Advanced search error:', error);
    console.error('Query params:', { query, types, dateStart, dateEnd, amountMin, amountMax, limit, sortBy, page });
    console.error('Company ID:', companyId);
    res.status(500).json({
      error: 'Advanced search failed',
      details: process.env.NODE_ENV === 'development' ? error instanceof Error ? error.message : 'Unknown error' : undefined
    });
  }
});

export default router;
