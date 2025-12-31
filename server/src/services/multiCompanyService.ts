import { PrismaClient } from '@prisma/client';

export class MultiCompanyService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async createCompanyRelationship(
    companyId: string,
    relatedCompanyId: string,
    relationshipType: 'partner' | 'client' | 'vendor' | 'parent',
    permissions?: Record<string, any>,
    metadata?: Record<string, any>
  ) {
    if (!companyId || !relatedCompanyId) throw new Error('Invalid company');
    if (!['partner', 'client', 'vendor', 'parent'].includes(relationshipType)) throw new Error('Invalid relationship type');

    // Ensure companies exist
    const [a, b] = await Promise.all([
      this.prisma.company.findUnique({ where: { id: companyId } }),
      this.prisma.company.findUnique({ where: { id: relatedCompanyId } })
    ]);
    if (!a || !b) throw new Error('Company not found');

    // Unique constraint guard
    const existing = await this.prisma.companyRelationship.findFirst({
      where: { companyId, relatedCompanyId, relationshipType }
    });
    if (existing) throw new Error('Relationship already exists');

    return this.prisma.companyRelationship.create({
      data: {
        companyId,
        relatedCompanyId,
        relationshipType,
        status: 'active',
        permissions: permissions ?? undefined,
        metadata: metadata ?? undefined,
      }
    });
  }

  async getCompanyRelationships(companyId: string, type?: string) {
    // Input validation to prevent SQL injection
    if (!companyId || typeof companyId !== 'string' || companyId.length > 100) {
      throw new Error('Invalid company ID');
    }

    // Basic SQL injection prevention - reject suspicious patterns
    if (/['";\\]/.test(companyId)) {
      throw new Error('Invalid company ID format');
    }

    if (type && (typeof type !== 'string' || !['partner', 'client', 'vendor', 'parent'].includes(type))) {
      throw new Error('Invalid relationship type');
    }

    return this.prisma.companyRelationship.findMany({
      where: {
        OR: [{ companyId }, { relatedCompanyId: companyId }],
        ...(type ? { relationshipType: type } : {})
      },
      include: {
        company: { select: { id: true, name: true, industry: true } },
        relatedCompany: { select: { id: true, name: true, industry: true } }
      }
    });
  }

  async shareResource(
    companyId: string,
    resourceType: 'project' | 'document' | 'template',
    resourceId: string,
    sharedWithCompanyId: string,
    accessLevel: 'read' | 'write' | 'admin',
    permissions?: Record<string, any>,
    expiresAt?: Date
  ) {
    // Input validation to prevent SQL injection
    if (!companyId || !resourceId || !sharedWithCompanyId) {
      throw new Error('Missing required parameters');
    }

    if (!['project', 'document', 'template'].includes(resourceType)) throw new Error('Invalid resource type');
    if (!['read', 'write', 'admin'].includes(accessLevel)) throw new Error('Invalid access level');

    // Basic SQL injection prevention
    const inputs = [companyId, resourceId, sharedWithCompanyId];
    for (const input of inputs) {
      if (typeof input !== 'string' || input.length > 100 || /['";\\]/.test(input)) {
        throw new Error('Invalid input format');
      }
    }

    // Must have active relationship
    const rel = await this.prisma.companyRelationship.findFirst({
      where: {
        OR: [
          { companyId, relatedCompanyId: sharedWithCompanyId },
          { companyId: sharedWithCompanyId, relatedCompanyId: companyId }
        ],
        status: 'active'
      }
    });
    if (!rel) throw new Error('Companies must have an active relationship');

    return this.prisma.sharedResource.create({
      data: {
        companyId,
        resourceType,
        resourceId,
        sharedWithCompanyId,
        accessLevel,
        permissions: permissions ?? undefined,
        expiresAt: expiresAt ?? undefined,
      }
    });
  }

  async getAccessibleResources(companyId: string, resourceType?: string) {
    return this.prisma.sharedResource.findMany({
      where: {
        sharedWithCompanyId: companyId,
        ...(resourceType ? { resourceType: resourceType as any } : {})
      }
    });
  }

  async createInterCompanyTransaction(
    fromCompanyId: string,
    toCompanyId: string,
    transactionType: 'invoice' | 'payment' | 'expense' | 'transfer',
    amount: number,
    description: string,
    referenceId?: string,
    date?: Date,
    metadata?: Record<string, any>
  ) {
    if (!['invoice', 'payment', 'expense', 'transfer'].includes(transactionType)) throw new Error('Invalid transaction type');
    if (typeof amount !== 'number' || amount <= 0) throw new Error('Invalid amount');
    if (!description || description.length < 1) throw new Error('Invalid description');

    // Ensure relationship exists in either direction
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
        transactionType,
        amount,
        description,
        status: 'pending',
        referenceId: referenceId ?? undefined,
        dueDate: date ?? undefined,
        currency: 'USD',
        metadata: metadata ?? undefined,
      }
    });
  }

  async createCompanyHierarchy(companyId: string, parentCompanyId?: string) {
    let level = 0;
    let path = companyId;
    let parentHierarchyId: string | null = null;

    if (parentCompanyId) {
      // Find the parent company hierarchy by company ID
      const parentHierarchy = await this.prisma.companyHierarchy.findFirst({
        where: { companyId: parentCompanyId }
      });

      if (!parentHierarchy) {
        throw new Error('Parent company hierarchy not found');
      }

      level = parentHierarchy.level + 1;
      path = `${parentHierarchy.path}.${companyId}`;
      parentHierarchyId = parentHierarchy.id;
    }

    return this.prisma.companyHierarchy.create({
      data: {
        companyId,
        parentCompanyId: parentHierarchyId,
        level,
        path,
      }
    });
  }
}


