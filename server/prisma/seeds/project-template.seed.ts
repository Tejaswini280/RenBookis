import { PrismaClient } from '@prisma/client';

export async function seedProjectTemplate(prisma: PrismaClient, companyId: string) {
  console.log('📋 Seeding project templates...');

  // Get a user to use as the creator
  const user = await prisma.user.findFirst({ where: { companyId } });
  if (!user) {
    console.log('⚠️ No users found, skipping project templates seeding');
    return;
  }

  const templates: any[] = [
    {
      name: 'Software Development Project',
      description: 'Standard template for software development projects',
      category: 'Technology',
      estimatedDuration: 90, // days
      isPublic: false,
      companyId,
      createdBy: user.id
    },
    {
      name: 'Marketing Campaign',
      description: 'Template for digital marketing campaigns',
      category: 'Marketing',
      estimatedDuration: 30,
      isPublic: false,
      companyId,
      createdBy: user.id
    },
    {
      name: 'Consulting Engagement',
      description: 'Template for client consulting projects',
      category: 'Consulting',
      estimatedDuration: 60,
      isPublic: false,
      companyId,
      createdBy: user.id
    },
    {
      name: 'Product Launch',
      description: 'Template for new product launches',
      category: 'Product',
      estimatedDuration: 120,
      isPublic: false,
      companyId,
      createdBy: user.id
    },
    {
      name: 'Infrastructure Upgrade',
      description: 'Template for IT infrastructure projects',
      category: 'IT',
      estimatedDuration: 45,
      isPublic: false,
      companyId,
      createdBy: user.id
    }
  ];

  await prisma.projectTemplate.createMany({
    data: templates,
    skipDuplicates: true
  });

  console.log(`✅ Project templates: created ${templates.length} template records`);
}
