import { PrismaClient } from '@prisma/client';

export async function seedEmployeeEducation(prisma: PrismaClient, companyId: string) {
  console.log('🎓 Seeding employee education records...');

  const educationEmployees = await prisma.employee.findMany({ where: { companyId } });
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  const isTesseractAI = company?.name === 'Tesseract AI';

  // Create education records for all employees (more for Tesseract AI)
  const employeeCount = isTesseractAI ? educationEmployees.length : Math.min(5, educationEmployees.length);

  const institutions = [
    'University of California, Berkeley', 'Stanford University', 'MIT', 'Harvard University',
    'University of Cambridge', 'University of Oxford', 'Imperial College London', 'UCL',
    'Carnegie Mellon University', 'University of Toronto', 'McGill University', 'University of British Columbia'
  ];

  const degrees = ['Bachelor of Science', 'Master of Science', 'Bachelor of Arts', 'Master of Business Administration', 'PhD'];
  const fields = ['Computer Science', 'Software Engineering', 'Business Administration', 'Finance', 'Engineering', 'Data Science', 'Mathematics'];

  for (let i = 0; i < employeeCount; i++) {
    const employee = educationEmployees[i];
    const institution = institutions[i % institutions.length];
    const degree = degrees[i % degrees.length];
    const field = fields[i % fields.length];

    // Create 1-2 education records per employee
    const numRecords = Math.floor(Math.random() * 2) + 1;

    for (let j = 0; j < numRecords; j++) {
      const startYear = 2015 + Math.floor(Math.random() * 8);
      const endYear = startYear + (degree.includes('Master') ? 2 : degree.includes('PhD') ? 4 : 4);

      await (prisma as any)['employeeEducation'].create({
        data: {
          employeeId: employee.id,
          institution: j === 0 ? institution : institutions[(i + j) % institutions.length],
          degree: j === 0 ? degree : degrees[(i + j) % degrees.length],
          field: j === 0 ? field : fields[(i + j) % fields.length],
          startDate: new Date(startYear, 8, 1), // September 1st
          endDate: new Date(endYear, 4, 15), // May 15th
          gpa: Math.random() > 0.3 ? `${(3.0 + Math.random() * 1.0).toFixed(1)}` : null,
          honors: Math.random() > 0.7 ? ['Summa Cum Laude', 'Magna Cum Laude', 'Cum Laude', 'Dean\'s List'][Math.floor(Math.random() * 4)] : null,
          description: `Focused on ${field.toLowerCase()} with emphasis on ${['programming', 'analysis', 'design', 'research', 'management'][Math.floor(Math.random() * 5)]}`,
          companyId
        }
      });
    }
  }

  console.log(`✅ Education records created for ${employeeCount} employees`);
}
