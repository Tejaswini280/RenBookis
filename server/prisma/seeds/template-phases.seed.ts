import { PrismaClient } from '@prisma/client';

export async function seedTemplatePhase(prisma: PrismaClient, companyId: string) {
  console.log('📊 Seeding template phases...');

  const templates = await prisma.projectTemplate.findMany({ where: { companyId } });
  if (templates.length === 0) {
    console.log('⚠️ No project templates found, skipping template phases seeding');
    return;
  }

  const phases: any[] = [];
  const phaseTemplates = [
    {
      name: 'Planning & Analysis',
      description: 'Project planning, requirements gathering, and initial analysis',
      order: 1,
      duration: 14, // 2 weeks in days
      color: '#3B82F6'
    },
    {
      name: 'Design',
      description: 'System design, architecture, and technical specifications',
      order: 2,
      duration: 21, // 3 weeks in days
      color: '#10B981'
    },
    {
      name: 'Development',
      description: 'Core development and implementation phase',
      order: 3,
      duration: 56, // 8 weeks in days
      color: '#F59E0B'
    },
    {
      name: 'Testing & QA',
      description: 'Quality assurance, testing, and bug fixing',
      order: 4,
      duration: 21, // 3 weeks in days
      color: '#EF4444'
    },
    {
      name: 'Deployment & Launch',
      description: 'Production deployment and project launch',
      order: 5,
      duration: 14, // 2 weeks in days
      color: '#8B5CF6'
    }
  ];

  templates.forEach(template => {
    phaseTemplates.forEach(phase => {
      phases.push({
        templateId: template.id,
        name: phase.name,
        description: phase.description,
        order: phase.order,
        duration: phase.duration,
        color: phase.color
      });
    });
  });

  await prisma.templatePhase.createMany({
    data: phases,
    skipDuplicates: true
  });

  console.log(`✅ Template phases: created ${phases.length} phase templates`);
}
