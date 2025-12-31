import { PrismaClient } from '@prisma/client';

export async function seedEmployeeProfessional(prisma: PrismaClient, companyId: string) {
  console.log('💼 Seeding employee professional experience records...');

  const professionalEmployees = await prisma.employee.findMany({ where: { companyId } });
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  const isTesseractAI = company?.name === 'Tesseract AI';

  // Create professional experience for all employees (more for Tesseract AI)
  const employeeCount = isTesseractAI ? professionalEmployees.length : Math.min(5, professionalEmployees.length);

  const companies = [
    'Tech Startup Inc.', 'Global Solutions Ltd.', 'Innovation Labs', 'Digital Dynamics',
    'Future Systems Corp.', 'Agile Technologies', 'Cloud Computing Inc.', 'Data Insights LLC',
    'Smart Solutions GmbH', 'NextGen Software', 'AI Research Institute', 'Tech Innovators'
  ];

  const positions = [
    'Software Engineer', 'Senior Software Engineer', 'Full Stack Developer', 'Frontend Developer',
    'Backend Developer', 'DevOps Engineer', 'Data Scientist', 'Product Manager',
    'Business Analyst', 'QA Engineer', 'Technical Lead', 'Engineering Manager'
  ];

  const skillsByPosition = {
    'Software Engineer': ['JavaScript', 'React', 'Node.js', 'Python', 'SQL'],
    'Senior Software Engineer': ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS', 'Docker'],
    'Full Stack Developer': ['React', 'Node.js', 'MongoDB', 'Express', 'GraphQL'],
    'Frontend Developer': ['React', 'Vue.js', 'Angular', 'CSS', 'JavaScript', 'TypeScript'],
    'Backend Developer': ['Node.js', 'Python', 'Java', 'PostgreSQL', 'Redis', 'GraphQL'],
    'DevOps Engineer': ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'Jenkins', 'GitLab CI'],
    'Data Scientist': ['Python', 'R', 'Machine Learning', 'TensorFlow', 'Pandas', 'SQL'],
    'Product Manager': ['Product Strategy', 'Agile', 'User Research', 'Analytics', 'SQL'],
    'Business Analyst': ['Requirements Analysis', 'SQL', 'Excel', 'Tableau', 'Process Modeling'],
    'QA Engineer': ['Selenium', 'Cypress', 'Jest', 'Test Automation', 'API Testing'],
    'Technical Lead': ['Leadership', 'Architecture', 'Mentoring', 'React', 'Node.js', 'TypeScript'],
    'Engineering Manager': ['Team Leadership', 'Project Management', 'Agile', 'Technical Strategy']
  };

  for (let i = 0; i < employeeCount; i++) {
    const employee = professionalEmployees[i];

    // Create 1-3 professional experience records per employee
    const numRecords = Math.floor(Math.random() * 3) + 1;

    for (let j = 0; j < numRecords; j++) {
      const companyName = companies[(i + j) % companies.length];
      const position = positions[(i + j) % positions.length];
      const skills = skillsByPosition[position as keyof typeof skillsByPosition] || ['General Skills'];

      const startYear = 2018 + Math.floor(Math.random() * 5) - j * 2;
      const endYear = j === 0 ? null : startYear + 1 + Math.floor(Math.random() * 3); // Current job has no end date

      const achievements = [
        `Led development of ${['customer portal', 'mobile app', 'dashboard', 'API', 'database system'][Math.floor(Math.random() * 5)]}`,
        `Improved ${['performance', 'user experience', 'code quality', 'deployment process', 'team productivity'][Math.floor(Math.random() * 5)]} by ${20 + Math.floor(Math.random() * 50)}%`,
        `Mentored ${Math.floor(Math.random() * 5) + 1} junior developers`,
        `Implemented ${['CI/CD pipeline', 'testing framework', 'monitoring system', 'security measures', 'scalability improvements'][Math.floor(Math.random() * 5)]}`,
        `Collaborated with cross-functional teams on ${['product launches', 'feature releases', 'system migrations', 'process improvements'][Math.floor(Math.random() * 4)]}`
      ].slice(0, Math.floor(Math.random() * 3) + 2);

      await (prisma as any)['employeeProfessional'].create({
        data: {
          employeeId: employee.id,
          companyName: companyName,
          position: position,
          startDate: new Date(startYear, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
          endDate: endYear ? new Date(endYear, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1) : null,
          description: `Worked as ${position} at ${companyName}, focusing on ${position.toLowerCase().includes('engineer') ? 'software development' : position.toLowerCase().includes('manager') ? 'team leadership' : 'technical delivery'} and delivery.`,
          achievements: achievements,
          skills: skills.slice(0, Math.floor(Math.random() * 3) + 3),
          companyId
        }
      });
    }
  }

  console.log(`✅ Professional experience records created for ${employeeCount} employees`);
}
