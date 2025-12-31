import { PrismaClient } from '@prisma/client';

export async function seedCompanyRelationships(prisma: PrismaClient) {
  console.log('🤝 Seeding company relationships...');

  const companies = await prisma.company.findMany();
  if (companies.length < 2) {
    console.log('⚠️ Need at least 2 companies for relationships, skipping seeding');
    return;
  }

  const relationships: any[] = [];

  // Create relationships between companies
  for (let i = 0; i < companies.length; i++) {
    for (let j = i + 1; j < companies.length; j++) {
      const company1 = companies[i];
      const company2 = companies[j];

      // Randomly decide relationship type and if relationship exists
      if (Math.random() > 0.6) { // 40% chance of relationship
        const relationshipTypes = ['partner', 'client', 'vendor', 'competitor', 'subsidiary'];
        const relationshipType = relationshipTypes[Math.floor(Math.random() * relationshipTypes.length)];

        // Create bidirectional relationships
        relationships.push({
          companyId: company1.id,
          relatedCompanyId: company2.id,
          relationshipType: relationshipType as any,
          status: Math.random() > 0.1 ? 'active' : 'pending', // 90% active
          permissions: relationshipType === 'partner' ? {
            sharedProjects: true,
            sharedResources: true,
            crossCompanyReporting: false
          } : relationshipType === 'subsidiary' ? {
            parentControls: true,
            sharedResources: true,
            financialReporting: true
          } : {
            basicAccess: true
          },
          metadata: {
            established: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
            contactPerson: `${company1.name === 'Tesseract AI' ? 'John' : 'Jane'} Doe`,
            notes: `Business relationship between ${company1.name} and ${company2.name}`
          }
        });

        // Reverse relationship (not always reciprocal)
        if (Math.random() > 0.3) {
          relationships.push({
            companyId: company2.id,
            relatedCompanyId: company1.id,
            relationshipType: relationshipType === 'client' ? 'vendor' as any :
                             relationshipType === 'vendor' ? 'client' :
                             relationshipType as any,
            status: Math.random() > 0.1 ? 'active' : 'pending',
            permissions: {
              reciprocalAccess: true
            },
            metadata: {
              established: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
              contactPerson: `${company2.name === 'Tesseract AI' ? 'John' : 'Jane'} Smith`,
              notes: `Reciprocal relationship with ${company1.name}`
            }
          });
        }
      }
    }
  }

  if (relationships.length > 0) {
    await prisma.companyRelationship.createMany({ data: relationships });
    console.log(`✅ Company relationships: created ${relationships.length} relationships between companies`);
  } else {
    console.log('ℹ️ No company relationships created');
  }
}
