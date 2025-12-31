import { PrismaClient } from '@prisma/client';

export async function seedTemplateRole(prisma: PrismaClient, companyId: string) {
  console.log('👥 Seeding template roles...');

  const templates = await prisma.projectTemplate.findMany({ where: { companyId } });
  if (templates.length === 0) {
    console.log('⚠️ No project templates found, skipping template roles seeding');
    return;
  }

  const roles: any[] = [];
  const roleTemplates = [
    {
      name: 'Project Manager',
      description: 'Overall project coordination and delivery',
      responsibilities: ['Project planning', 'Team coordination', 'Stakeholder management', 'Risk management'],
      requiredSkills: ['Project management', 'Communication', 'Leadership'],
      allocation: 100 // Full time
    },
    {
      name: 'Technical Lead',
      description: 'Technical leadership and architecture decisions',
      responsibilities: ['Technical design', 'Code reviews', 'Technology decisions', 'Mentoring'],
      requiredSkills: ['Software architecture', 'Programming', 'System design'],
      allocation: 100
    },
    {
      name: 'Senior Developer',
      description: 'Senior-level development work',
      responsibilities: ['Feature development', 'Code quality', 'Problem solving', 'Technical documentation'],
      requiredSkills: ['Programming', 'Algorithms', 'Design patterns'],
      allocation: 100
    },
    {
      name: 'Developer',
      description: 'Core development work',
      responsibilities: ['Feature implementation', 'Bug fixing', 'Testing', 'Collaboration'],
      requiredSkills: ['Programming', 'Version control', 'Testing'],
      allocation: 100
    },
    {
      name: 'QA Engineer',
      description: 'Quality assurance and testing',
      responsibilities: ['Test planning', 'Test execution', 'Bug reporting', 'Quality assurance'],
      requiredSkills: ['Testing methodologies', 'Bug tracking', 'Quality assurance'],
      allocation: 80
    },
    {
      name: 'UI/UX Designer',
      description: 'User interface and experience design',
      responsibilities: ['UI design', 'UX research', 'Prototyping', 'Design systems'],
      requiredSkills: ['UI/UX design', 'Prototyping tools', 'User research'],
      allocation: 60
    },
    {
      name: 'Business Analyst',
      description: 'Requirements analysis and documentation',
      responsibilities: ['Requirements gathering', 'Process analysis', 'Documentation', 'Stakeholder coordination'],
      requiredSkills: ['Business analysis', 'Requirements engineering', 'Communication'],
      allocation: 40
    }
  ];

  templates.forEach(template => {
    roleTemplates.forEach(role => {
      roles.push({
        templateId: template.id,
        roleName: role.name,
        required: role.name === 'Project Manager' || role.name === 'Technical Lead', // Core roles are required
        allocation: role.allocation.toString(),
        skills: role.requiredSkills,
        hourlyRate: (role.name === 'Project Manager' ? 75 :
                    role.name === 'Technical Lead' ? 85 :
                    role.name === 'Senior Developer' ? 65 :
                    role.name === 'Developer' ? 50 :
                    role.name === 'QA Engineer' ? 45 :
                    role.name === 'UI/UX Designer' ? 55 : 40).toString()
      });
    });
  });

  await prisma.templateRole.createMany({
    data: roles,
    skipDuplicates: true
  });

  console.log(`✅ Template roles: created ${roles.length} role templates`);
}
