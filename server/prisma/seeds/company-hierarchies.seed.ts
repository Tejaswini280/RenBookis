import { PrismaClient } from '@prisma/client';

export async function seedCompanyHierarchies(prisma: PrismaClient) {
  console.log('🏢 Seeding company hierarchies...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping company hierarchy seeding');
    return;
  }

  const hierarchies: any[] = [];
  const relationshipTypes = ['parent', 'subsidiary', 'division', 'department', 'branch'];

  companies.forEach(company => {
    // Create 0-3 hierarchy relationships per company
    const numRelationships = Math.floor(Math.random() * 4);

    for (let i = 0; i < numRelationships; i++) {
      // Find another company to relate to (excluding self)
      const otherCompanies = companies.filter(c => c.id !== company.id);
      if (otherCompanies.length === 0) break;

      const relatedCompany = otherCompanies[Math.floor(Math.random() * otherCompanies.length)];
      const relationshipType = relationshipTypes[Math.floor(Math.random() * relationshipTypes.length)];

      hierarchies.push({
        parentCompanyId: company.id,
        childCompanyId: relatedCompany.id,
        relationshipType,
        ownershipPercentage: relationshipType === 'subsidiary' || relationshipType === 'parent' ?
                             Math.floor(Math.random() * 100) + 1 : null,
        isActive: Math.random() > 0.1, // 90% active
        effectiveFrom: new Date(company.createdAt.getTime() - Math.random() * 365 * 24 * 60 * 60 * 1000), // Up to 1 year before
        effectiveUntil: Math.random() > 0.8 ? new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000) : null,
        metadata: {
          legalEntity: relationshipType === 'subsidiary',
          sharedResources: Math.random() > 0.5,
          consolidatedReporting: relationshipType === 'parent' || relationshipType === 'subsidiary'
        },
        createdAt: new Date(company.createdAt.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000) // Within 30 days of company creation
      });
    }
  });

  if (hierarchies.length > 0) {
    await prisma.companyHierarchy.createMany({
      data: hierarchies,
      skipDuplicates: true
    });
  }

  console.log(`✅ Company hierarchies: created ${hierarchies.length} hierarchy records`);
}