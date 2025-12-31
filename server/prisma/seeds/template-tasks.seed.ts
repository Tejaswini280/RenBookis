import { PrismaClient } from '@prisma/client';

export async function seedTemplateTask(prisma: PrismaClient, companyId: string) {
  console.log('📋 Seeding template tasks...');

  const templates = await prisma.projectTemplate.findMany({ where: { companyId } });
  const templateRoles = await prisma.templateRole.findMany({ where: { templateId: { in: templates.map(t => t.id) } } });

  if (templates.length === 0) {
    console.log('⚠️ No project templates found, skipping template tasks seeding');
    return;
  }

  const tasks: any[] = [];
  const taskTemplates = [
    // Planning Phase Tasks
    {
      name: 'Kickoff Meeting',
      description: 'Conduct project kickoff meeting with stakeholders',
      phase: 'Planning & Analysis',
      estimatedHours: 4,
      priority: 'high',
      category: 'planning'
    },
    {
      name: 'Requirements Document',
      description: 'Create detailed requirements specification',
      phase: 'Planning & Analysis',
      estimatedHours: 16,
      priority: 'high',
      category: 'documentation'
    },
    {
      name: 'Stakeholder Interviews',
      description: 'Conduct interviews with key stakeholders',
      phase: 'Planning & Analysis',
      estimatedHours: 12,
      priority: 'medium',
      category: 'analysis'
    },
    // Design Phase Tasks
    {
      name: 'System Architecture Design',
      description: 'Design overall system architecture',
      phase: 'Design',
      estimatedHours: 24,
      priority: 'high',
      category: 'design'
    },
    {
      name: 'UI Wireframes',
      description: 'Create user interface wireframes',
      phase: 'Design',
      estimatedHours: 20,
      priority: 'medium',
      category: 'design'
    },
    {
      name: 'Database Schema Design',
      description: 'Design database schema and relationships',
      phase: 'Design',
      estimatedHours: 16,
      priority: 'high',
      category: 'design'
    },
    // Development Phase Tasks
    {
      name: 'User Authentication',
      description: 'Implement user authentication system',
      phase: 'Development',
      estimatedHours: 32,
      priority: 'high',
      category: 'development'
    },
    {
      name: 'API Development',
      description: 'Develop REST API endpoints',
      phase: 'Development',
      estimatedHours: 80,
      priority: 'high',
      category: 'development'
    },
    {
      name: 'Frontend Components',
      description: 'Build reusable frontend components',
      phase: 'Development',
      estimatedHours: 64,
      priority: 'medium',
      category: 'development'
    },
    // Testing Phase Tasks
    {
      name: 'Unit Tests',
      description: 'Write and execute unit tests',
      phase: 'Testing & QA',
      estimatedHours: 24,
      priority: 'high',
      category: 'testing'
    },
    {
      name: 'Integration Testing',
      description: 'Perform integration testing',
      phase: 'Testing & QA',
      estimatedHours: 16,
      priority: 'high',
      category: 'testing'
    },
    // Deployment Phase Tasks
    {
      name: 'Production Deployment',
      description: 'Deploy application to production',
      phase: 'Deployment & Launch',
      estimatedHours: 8,
      priority: 'high',
      category: 'deployment'
    },
    {
      name: 'User Training',
      description: 'Conduct user training sessions',
      phase: 'Deployment & Launch',
      estimatedHours: 12,
      priority: 'medium',
      category: 'training'
    }
  ];

  for (const template of templates) {
    const templatePhases = await prisma.templatePhase.findMany({
      where: { templateId: template.id }
    });

    for (const taskTemplate of taskTemplates) {
      const phase = templatePhases.find(p => p.name === taskTemplate.phase);

      // Find appropriate role for this task
      let assignedRole = templateRoles.find(role =>
        role.templateId === template.id && role.required &&
        ((taskTemplate.category === 'planning' && role.roleName === 'Project Manager') ||
         (taskTemplate.category === 'design' && role.roleName === 'UI/UX Designer') ||
         (taskTemplate.category === 'development' && role.roleName === 'Developer') ||
         (taskTemplate.category === 'testing' && role.roleName === 'QA Engineer'))
      );

      if (!assignedRole) {
        assignedRole = templateRoles.find(role => role.templateId === template.id && role.required);
      }

      tasks.push({
        templateId: template.id,
        phaseId: phase?.id || null,
        name: taskTemplate.name,
        description: taskTemplate.description,
        order: taskTemplates.indexOf(taskTemplate) + 1,
        duration: taskTemplate.estimatedHours,
        priority: taskTemplate.priority,
        category: taskTemplate.category,
        requiredSkills: [
          taskTemplate.category === 'planning' ? 'Project Management' :
          taskTemplate.category === 'design' ? 'UI/UX Design' :
          taskTemplate.category === 'development' ? 'Programming' :
          taskTemplate.category === 'testing' ? 'Quality Assurance' :
          taskTemplate.category === 'deployment' ? 'DevOps' :
          'General Skills'
        ],
        estimatedCost: (taskTemplate.estimatedHours * (taskTemplate.category === 'planning' ? 75 :
                                                       taskTemplate.category === 'design' ? 55 :
                                                       taskTemplate.category === 'development' ? 50 :
                                                       taskTemplate.category === 'testing' ? 45 : 40)).toString(),
        autoAssign: taskTemplate.priority === 'high',
        autoAssignRole: assignedRole?.roleName || null
      });
    }
  }

  await prisma.templateTask.createMany({
    data: tasks,
    skipDuplicates: true
  });

  console.log(`✅ Template tasks: created ${tasks.length} task templates`);
}
