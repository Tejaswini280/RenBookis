import { Router, type Request, type Response } from 'express';
import type { PrismaClient } from '@prisma/client';

export class MultiCompanyService {
  private prisma: PrismaClient;
  constructor(prisma: PrismaClient) { this.prisma = prisma; }
  async createCompanyRelationship(companyId: string, relatedCompanyId: string, relationshipType: 'partner' | 'client' | 'vendor' | 'parent') {
    if (!companyId || !relatedCompanyId) throw new Error('Invalid company');
    if (!['partner', 'client', 'vendor', 'parent'].includes(relationshipType)) throw new Error('Invalid relationship type');
    const existing = await this.prisma.companyRelationship.findFirst({ where: { companyId, relatedCompanyId, relationshipType } });
    if (existing) throw new Error('Relationship already exists');
    return this.prisma.companyRelationship.create({ data: { companyId, relatedCompanyId, relationshipType, status: 'active' } });
  }
  async shareResource(companyId: string, resourceType: 'project' | 'document' | 'template', resourceId: string, sharedWithCompanyId: string, accessLevel: 'read' | 'write' | 'admin') {
    const rel = await this.prisma.companyRelationship.findFirst({ where: { OR: [{ companyId, relatedCompanyId: sharedWithCompanyId }, { companyId: sharedWithCompanyId, relatedCompanyId: companyId }], status: 'active' } });
    if (!rel) throw new Error('Companies must have an active relationship');
    return this.prisma.sharedResource.create({ data: { companyId, resourceType, resourceId, sharedWithCompanyId, accessLevel } });
  }
  async getAccessibleResources(companyId: string) {
    return this.prisma.sharedResource.findMany({ where: { sharedWithCompanyId: companyId } });
  }

  async getCompanyRelationships(companyId: string) {
    return this.prisma.companyRelationship.findMany({
      where: {
        OR: [
          { companyId },
          { relatedCompanyId: companyId }
        ]
      },
      include: {
        company: true,
        relatedCompany: true
      }
    });
  }

  async createInterCompanyTransaction(fromCompanyId: string, toCompanyId: string, amount: number, description: string) {
    const rel = await this.prisma.companyRelationship.findFirst({
      where: {
        OR: [
          { companyId: fromCompanyId, relatedCompanyId: toCompanyId },
          { companyId: toCompanyId, relatedCompanyId: fromCompanyId }
        ],
        status: 'active'
      }
    });
    if (!rel) throw new Error('Companies must have an active relationship');

    return this.prisma.interCompanyTransaction.create({
      data: {
        fromCompanyId,
        toCompanyId,
        amount,
        description,
        transactionType: 'invoice',
        status: 'pending'
      }
    });
  }

  async createCompanyHierarchy(parentCompanyId: string, childCompanyId: string, hierarchyType: string = 'subsidiary') {
    return this.prisma.companyHierarchy.create({
      data: {
        parentCompanyId,
        companyId: childCompanyId
      }
    });
  }
}

const router = Router();

// Get company relationships
router.get('/relationships', async (req: any, res: any) => {
  try {
    const { companyId } = req.query;
    const currentCompanyId = companyId || req.user?.companyId;
    
    if (!currentCompanyId) {
      return res.status(400).json({ 
        error: 'Company ID is required',
        code: 'MISSING_COMPANY_ID'
      });
    }

    const service = new MultiCompanyService(req.prisma);
    const relationships = await service.getCompanyRelationships(currentCompanyId);
    
    res.json({
      success: true,
      relationships,
      count: relationships.length
    });
  } catch (error: any) {
    console.error('Error fetching company relationships:', error);
    res.status(500).json({
      error: 'Failed to fetch company relationships',
      message: error.message,
      code: 'FETCH_RELATIONSHIPS_ERROR'
    });
  }
});

// Create company relationship
router.post('/relationships', async (req: any, res: any) => {
  try {
    const { relatedCompanyId, relationshipType, permissions, metadata } = req.body;
    const companyId = req.user?.companyId;
    
    if (!companyId) {
      return res.status(400).json({ 
        error: 'User must be associated with a company',
        code: 'MISSING_COMPANY_ID'
      });
    }

    if (!relatedCompanyId || !relationshipType) {
      return res.status(400).json({ 
        error: 'Related company ID and relationship type are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    const service = new MultiCompanyService(req.prisma);
    const relationship = await service.createCompanyRelationship(
      companyId, 
      relatedCompanyId, 
      relationshipType
    );
    
    res.status(201).json({
      success: true,
      relationship,
      message: 'Company relationship created successfully'
    });
  } catch (error: any) {
    console.error('Error creating company relationship:', error);
    res.status(500).json({
      error: 'Failed to create company relationship',
      message: error.message,
      code: 'CREATE_RELATIONSHIP_ERROR'
    });
  }
});

// Get shared resources
router.get('/resources/shared', async (req: any, res: any) => {
  try {
    const companyId = req.user?.companyId;
    
    if (!companyId) {
      return res.status(400).json({ 
        error: 'User must be associated with a company',
        code: 'MISSING_COMPANY_ID'
      });
    }

    const service = new MultiCompanyService(req.prisma);
    const sharedResources = await req.prisma.sharedResource.findMany({
      where: { companyId },
      include: {
        sharedWithCompany: true
      }
    });
    
    res.json({
      success: true,
      sharedResources,
      count: sharedResources.length
    });
  } catch (error: any) {
    console.error('Error fetching shared resources:', error);
    res.status(500).json({
      error: 'Failed to fetch shared resources',
      message: error.message,
      code: 'FETCH_SHARED_RESOURCES_ERROR'
    });
  }
});

// Get accessible resources
router.get('/resources/accessible', async (req: any, res: any) => {
  try {
    const companyId = req.user?.companyId;
    
    if (!companyId) {
      return res.status(400).json({ 
        error: 'User must be associated with a company',
        code: 'MISSING_COMPANY_ID'
      });
    }

    const service = new MultiCompanyService(req.prisma);
    const accessibleResources = await service.getAccessibleResources(companyId);
    
    res.json({
      success: true,
      resources: accessibleResources,
      count: accessibleResources.length
    });
  } catch (error: any) {
    console.error('Error fetching accessible resources:', error);
    res.status(500).json({
      error: 'Failed to fetch accessible resources',
      message: error.message,
      code: 'FETCH_ACCESSIBLE_RESOURCES_ERROR'
    });
  }
});

// Share resource
router.post('/resources/share', async (req: any, res: any) => {
  try {
    const { resourceType, resourceId, sharedWithCompanyId, accessLevel, permissions, expiresAt } = req.body;
    const companyId = req.user?.companyId;
    
    if (!companyId) {
      return res.status(400).json({ 
        error: 'User must be associated with a company',
        code: 'MISSING_COMPANY_ID'
      });
    }

    if (!resourceType || !resourceId || !sharedWithCompanyId || !accessLevel) {
      return res.status(400).json({ 
        error: 'Resource type, resource ID, shared company ID, and access level are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    const service = new MultiCompanyService(req.prisma);
    const sharedResource = await service.shareResource(
      companyId,
      resourceType,
      resourceId,
      sharedWithCompanyId,
      accessLevel
    );
    
    res.status(201).json({
      success: true,
      sharedResource,
      message: 'Resource shared successfully'
    });
  } catch (error: any) {
    console.error('Error sharing resource:', error);
    res.status(500).json({
      error: 'Failed to share resource',
      message: error.message,
      code: 'SHARE_RESOURCE_ERROR'
    });
  }
});

// Get inter-company transactions
router.get('/transactions', async (req: any, res: any) => {
  try {
    const companyId = req.user?.companyId;
    
    if (!companyId) {
      return res.status(400).json({ 
        error: 'User must be associated with a company',
        code: 'MISSING_COMPANY_ID'
      });
    }

    const transactions = await req.prisma.interCompanyTransaction.findMany({
      where: {
        OR: [
          { fromCompanyId: companyId },
          { toCompanyId: companyId }
        ]
      },
      include: {
        fromCompany: true,
        toCompany: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json({
      success: true,
      transactions,
      count: transactions.length
    });
  } catch (error: any) {
    console.error('Error fetching inter-company transactions:', error);
    res.status(500).json({
      error: 'Failed to fetch inter-company transactions',
      message: error.message,
      code: 'FETCH_TRANSACTIONS_ERROR'
    });
  }
});

// Create inter-company transaction
router.post('/transactions', async (req: any, res: any) => {
  try {
    const { toCompanyId, amount, description, transactionType, dueDate, metadata } = req.body;
    const fromCompanyId = req.user?.companyId;
    
    if (!fromCompanyId) {
      return res.status(400).json({ 
        error: 'User must be associated with a company',
        code: 'MISSING_COMPANY_ID'
      });
    }

    if (!toCompanyId || !amount || !description) {
      return res.status(400).json({ 
        error: 'To company ID, amount, and description are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    const service = new MultiCompanyService(req.prisma);
    const transaction = await service.createInterCompanyTransaction(
      fromCompanyId,
      toCompanyId,
      parseFloat(amount),
      description
    );
    
    res.status(201).json({
      success: true,
      transaction,
      message: 'Inter-company transaction created successfully'
    });
  } catch (error: any) {
    console.error('Error creating inter-company transaction:', error);
    res.status(500).json({
      error: 'Failed to create inter-company transaction',
      message: error.message,
      code: 'CREATE_TRANSACTION_ERROR'
    });
  }
});

// Get company hierarchy
router.get('/hierarchy', async (req: any, res: any) => {
  try {
    const companyId = req.user?.companyId;
    
    if (!companyId) {
      return res.status(400).json({ 
        error: 'User must be associated with a company',
        code: 'MISSING_COMPANY_ID'
      });
    }

    const hierarchy = await req.prisma.companyHierarchy.findMany({
      where: {
        OR: [
          { parentCompanyId: companyId },
          { companyId: companyId }
        ]
      },
      include: {
        parentCompany: true,
        company: true
      }
    });
    
    res.json({
      success: true,
      hierarchy,
      count: hierarchy.length
    });
  } catch (error: any) {
    console.error('Error fetching company hierarchy:', error);
    res.status(500).json({
      error: 'Failed to fetch company hierarchy',
      message: error.message,
      code: 'FETCH_HIERARCHY_ERROR'
    });
  }
});

// Create company hierarchy
router.post('/hierarchy', async (req: any, res: any) => {
  try {
    const { childCompanyId, hierarchyType } = req.body;
    const parentCompanyId = req.user?.companyId;
    
    if (!parentCompanyId) {
      return res.status(400).json({ 
        error: 'User must be associated with a company',
        code: 'MISSING_COMPANY_ID'
      });
    }

    if (!childCompanyId) {
      return res.status(400).json({ 
        error: 'Child company ID is required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    const service = new MultiCompanyService(req.prisma);
    const hierarchy = await service.createCompanyHierarchy(
      parentCompanyId,
      childCompanyId,
      hierarchyType || 'subsidiary'
    );
    
    res.status(201).json({
      success: true,
      hierarchy,
      message: 'Company hierarchy created successfully'
    });
  } catch (error: any) {
    console.error('Error creating company hierarchy:', error);
    res.status(500).json({
      error: 'Failed to create company hierarchy',
      message: error.message,
      code: 'CREATE_HIERARCHY_ERROR'
    });
  }
});

export default router;


