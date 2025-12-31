import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

export async function seedProjects(prisma: PrismaClient, companyId: string) {
  console.log('📋 Seeding projects...');

  const existingProjects = await prisma.project.findMany({ where: { companyId } });
  const company = await prisma.company.findUnique({ where: { id: companyId } });

  if (!company) {
    throw new Error(`Company ${companyId} not found`);
  }

  // For Tesseract AI (test company), create 25 projects instead of 3
  const isTesseractAI = company.name === 'Tesseract AI';
  const projectCount = isTesseractAI ? 25 : 3;

  if (existingProjects.length < projectCount) {
    const clients = await prisma.client.findMany({ where: { companyId } });
    const employees = await prisma.employee.findMany({ where: { companyId } });

    const projectTemplates = [
      { name: 'AI Model Training Platform', description: 'Machine learning platform for training and deploying AI models', budget: 150000 },
      { name: 'Data Analytics Dashboard', description: 'Real-time analytics dashboard with predictive insights', budget: 85000 },
      { name: 'API Gateway Service', description: 'Microservices API gateway with authentication and rate limiting', budget: 120000 },
      { name: 'Mobile App Redesign', description: 'Complete redesign of mobile application with new UX', budget: 95000 },
      { name: 'Cloud Migration Project', description: 'Migration of legacy systems to cloud infrastructure', budget: 200000 },
      { name: 'Security Audit System', description: 'Automated security auditing and compliance monitoring', budget: 75000 },
      { name: 'IoT Device Management', description: 'Platform for managing and monitoring IoT devices', budget: 110000 },
      { name: 'Blockchain Integration', description: 'Integration of blockchain technology for secure transactions', budget: 180000 },
      { name: 'Voice Assistant Development', description: 'AI-powered voice assistant for customer service', budget: 135000 },
      { name: 'Computer Vision System', description: 'Image recognition and analysis platform', budget: 165000 },
      { name: 'DevOps Automation', description: 'CI/CD pipeline automation and infrastructure as code', budget: 90000 },
      { name: 'E-commerce Platform', description: 'Full-featured e-commerce platform with payment processing', budget: 140000 },
      { name: 'CRM System Enhancement', description: 'Customer relationship management system improvements', budget: 78000 },
      { name: 'Data Warehouse Implementation', description: 'Enterprise data warehouse for analytics', budget: 250000 },
      { name: 'Mobile Payment Solution', description: 'Secure mobile payment processing system', budget: 105000 },
      { name: 'Healthcare Analytics', description: 'Analytics platform for healthcare data', budget: 195000 },
      { name: 'Supply Chain Optimization', description: 'AI-powered supply chain management system', budget: 170000 },
      { name: 'Financial Forecasting Tool', description: 'Predictive financial modeling and forecasting', budget: 125000 },
      { name: 'Remote Collaboration Platform', description: 'Virtual office and collaboration tools', budget: 88000 },
      { name: 'Quality Assurance Framework', description: 'Automated testing and quality assurance platform', budget: 65000 },
      { name: 'Customer Support Chatbot', description: 'AI chatbot for customer support automation', budget: 72000 },
      { name: 'Inventory Management System', description: 'Real-time inventory tracking and management', budget: 95000 },
      { name: 'Business Intelligence Portal', description: 'Executive dashboard with business intelligence', budget: 115000 },
      { name: 'Compliance Monitoring Tool', description: 'Regulatory compliance monitoring and reporting', budget: 98000 },
      { name: 'Performance Optimization', description: 'System performance monitoring and optimization', budget: 80000 }
    ];

    const projectData: any[] = [];
    const statuses = ['Planning', 'Active', 'On Hold', 'Completed'];

    for (let i = 0; i < projectCount; i++) {
      const template = projectTemplates[i % projectTemplates.length];
      const startDate = new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1);
      const duration = Math.floor(Math.random() * 180) + 30; // 30-210 days
      const endDate = new Date(startDate.getTime() + duration * 24 * 60 * 60 * 1000);

      const client = clients[i % clients.length];
      const manager = employees[Math.floor(Math.random() * employees.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];

      projectData.push({
        name: isTesseractAI ? `${template.name} ${Math.floor(i / projectTemplates.length) + 1}` : template.name,
        description: template.description,
        startDate,
        endDate,
        status,
        budget: new Decimal(template.budget + (Math.random() - 0.5) * 20000), // +/- $10k variation
        clientId: client?.id as string,
        managerId: manager?.id as string,
        companyId
      });
    }

    await prisma.project.createMany({
      data: projectData
    });
  }

  console.log(`✅ Projects: ${existingProjects.length} existing, created ${projectCount - existingProjects.length} new`);
}
