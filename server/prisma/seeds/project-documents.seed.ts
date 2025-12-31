import { PrismaClient } from '@prisma/client';

export async function seedProjectDocuments(prisma: PrismaClient, companyId: string) {
  console.log('📁 Seeding project documents...');

  const projects = await prisma.project.findMany({ where: { companyId } });
  for (const project of projects) {
    await (prisma as any)['projectDocument'].create({
      data: {
        projectId: project.id,
        fileName: `${project.name}_Specification.pdf`,
        fileUrl: `/uploads/projects/${project.id}_spec.pdf`,
        documentType: 'specification',
        fileSize: 2048000, // 2MB
        contentType: 'application/pdf',
        companyId
      }
    });
  }
  console.log(`✅ Project documents created for ${projects.length} projects`);
}
