import { PrismaClient } from '@prisma/client';

export async function seedFiles(prisma: PrismaClient, companyId: string) {
  console.log('📁 Seeding files...');

  const existingFiles = await (prisma as any)['file'].findMany({ where: { companyId } });
  if (existingFiles.length === 0) {
    const fileEmployees = await prisma.employee.findMany({ where: { companyId } });
    const fileData: any[] = [];

    // Employee documents
    fileEmployees.forEach((employee, index) => {
      fileData.push({
        name: `${employee.name}_Contract.pdf`,
        url: `/uploads/employee-contracts/${employee.id}_contract.pdf`,
        contentType: 'application/pdf',
        uploadedAt: new Date(),
        version: 1,
        ownerId: employee.id,
        entityType: 'Employee',
        entityId: employee.id,
        companyId
      });

      if (index < 3) {
        fileData.push({
          name: `${employee.name}_Tax_Document.pdf`,
          url: `/uploads/tax-documents/${employee.id}_tax_doc.pdf`,
          contentType: 'application/pdf',
          uploadedAt: new Date(),
          version: 1,
          ownerId: employee.id,
          entityType: 'Employee',
          entityId: employee.id,
          companyId
        });
      }
    });

    // Company documents
    fileData.push({
      name: 'Company_Policy_Manual.pdf',
      url: '/uploads/company-policies/policy_manual.pdf',
      contentType: 'application/pdf',
      uploadedAt: new Date(),
      version: 1,
      ownerId: null,
      entityType: 'Company',
      entityId: companyId,
      companyId
    });

    await (prisma as any)['file'].createMany({ data: fileData });
  }
  console.log(`✅ Files: ${existingFiles.length} existing, created ${10 - existingFiles.length} new`);
}
