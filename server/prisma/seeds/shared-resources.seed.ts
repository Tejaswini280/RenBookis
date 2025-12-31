import { PrismaClient } from '@prisma/client';

export async function seedSharedResources(prisma: PrismaClient) {
  console.log('📤 Seeding shared resources...');

  const relationships = await prisma.companyRelationship.findMany({
    where: { status: 'active' },
    include: { company: true, relatedCompany: true }
  });

  if (relationships.length === 0) {
    console.log('⚠️ No active company relationships found, skipping shared resources seeding');
    return;
  }

  const resources: any[] = [];
  const resourceTypes = ['project', 'employee', 'vendor', 'template', 'document'];
  const accessLevels = ['read', 'write', 'admin'];

  for (const relationship of relationships) {
    // Create 1-3 shared resources per relationship
    const numResources = Math.floor(Math.random() * 3) + 1;

    for (let i = 0; i < numResources; i++) {
      const resourceType = resourceTypes[Math.floor(Math.random() * resourceTypes.length)];
      const accessLevel = accessLevels[Math.floor(Math.random() * accessLevels.length)];

      // Generate resource details based on type
      let resourceId = '';
      let permissions = {};

      switch (resourceType) {
        case 'project': {
          const projects = await prisma.project.findMany({
            where: { companyId: relationship.companyId },
            take: 1
          });
          if (projects.length > 0) {
            resourceId = projects[0].id;
            permissions = {
              viewTasks: accessLevel !== 'read',
              editTasks: accessLevel === 'admin',
              viewTimeEntries: true,
              viewExpenses: accessLevel !== 'read'
            };
          }
          break;
        }
        case 'employee': {
          const employees = await prisma.employee.findMany({
            where: { companyId: relationship.companyId },
            take: 1
          });
          if (employees.length > 0) {
            resourceId = employees[0].id;
            permissions = {
              viewProfile: true,
              viewTimeEntries: accessLevel !== 'read',
              viewExpenses: accessLevel === 'admin'
            };
          }
          break;
        }
        case 'vendor': {
          const vendors = await prisma.vendor.findMany({
            where: { companyId: relationship.companyId },
            take: 1
          });
          if (vendors.length > 0) {
            resourceId = vendors[0].id;
            permissions = {
              viewDetails: true,
              viewPaymentHistory: accessLevel !== 'read',
              initiatePayments: accessLevel === 'admin'
            };
          }
          break;
        }
        case 'template':
          resourceId = `template_${relationship.companyId.slice(-8)}_${i + 1}`;
          permissions = {
            useTemplate: true,
            modifyTemplate: accessLevel !== 'read',
            shareTemplate: accessLevel === 'admin'
          };
          break;
        case 'document': {
          const files = await prisma.file.findMany({
            where: { companyId: relationship.companyId },
            take: 1
          });
          if (files.length > 0) {
            resourceId = files[0].id;
            permissions = {
              download: true,
              edit: accessLevel !== 'read',
              delete: accessLevel === 'admin'
            };
          }
          break;
        }
      }

      if (resourceId) {
        const expiresAt = Math.random() > 0.8 ?
                         new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000) :
                         null; // 20% have expiration

        resources.push({
          companyId: relationship.companyId,
          resourceType: resourceType as any,
          resourceId,
          sharedWithCompanyId: relationship.relatedCompanyId,
          accessLevel: accessLevel as any,
          permissions,
          expiresAt
        });
      }
    }
  }

  if (resources.length > 0) {
    await prisma.sharedResource.createMany({ data: resources });
    console.log(`✅ Shared resources: created ${resources.length} shared resources`);
  } else {
    console.log('ℹ️ No shared resources created');
  }
}
