import { PrismaClient } from '@prisma/client';

export async function seedTemplateMilestone(prisma: PrismaClient, companyId: string) {
  console.log('🏁 Seeding template milestones...');

  const templates = await prisma.projectTemplate.findMany({ where: { companyId } });
  if (templates.length === 0) {
    console.log('⚠️ No project templates found, skipping template milestones seeding');
    return;
  }

  const milestones: any[] = [];
  const milestoneTemplates = [
    { name: 'Project Kickoff', description: 'Initial project setup and planning complete', dueOffset: 5 },
    { name: 'Requirements Gathering', description: 'All project requirements documented and approved', dueOffset: 15 },
    { name: 'Design Phase Complete', description: 'System design and architecture finalized', dueOffset: 30 },
    { name: 'Development Started', description: 'Active development phase begins', dueOffset: 35 },
    { name: 'MVP Ready', description: 'Minimum viable product completed', dueOffset: 60 },
    { name: 'Testing Phase', description: 'Quality assurance and testing in progress', dueOffset: 75 },
    { name: 'User Acceptance', description: 'Client/user acceptance testing complete', dueOffset: 85 },
    { name: 'Deployment Ready', description: 'Ready for production deployment', dueOffset: 95 },
    { name: 'Project Complete', description: 'Final delivery and project closure', dueOffset: 100 }
  ];

  templates.forEach(template => {
    milestoneTemplates.forEach((milestone, index) => {
      milestones.push({
        templateId: template.id,
        name: milestone.name,
        description: milestone.description,
        dueOffset: milestone.dueOffset,
        criteria: `Complete all ${milestone.name.toLowerCase()} activities and meet quality standards`,
        priority: milestone.name === 'Project Complete' ? 'critical' :
                 milestone.name === 'Project Kickoff' ? 'high' :
                 milestone.name === 'Deployment Ready' ? 'high' : 'medium'
      });
    });
  });

  await prisma.templateMilestone.createMany({
    data: milestones,
    skipDuplicates: true
  });

  console.log(`✅ Template milestones: created ${milestones.length} milestone templates`);
}
