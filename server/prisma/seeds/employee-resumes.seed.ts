import { PrismaClient } from '@prisma/client';

export async function seedEmployeeResumes(prisma: PrismaClient) {
  console.log('📄 Seeding employee resumes...');

  const employees = await prisma.employee.findMany({
    include: {
      user: {
        include: {
          userRoles: {
            include: {
              role: true
            }
          }
        }
      }
    }
  });

  // Filter for managers and admins
  const managersAndAdmins = employees.filter(emp =>
    emp.user?.userRoles?.some(userRole =>
      ['Super Administrator', 'Administrator', 'Manager', 'HR Manager', 'Finance Manager', 'Project Manager'].includes(userRole.role.name)
    )
  );

  if (managersAndAdmins.length === 0) {
    console.log('⚠️ No managers/admins found, skipping employee resumes seeding');
    return;
  }

  const resumes: any[] = [];
  const jobTitles = [
    'Software Engineer', 'Project Manager', 'Accountant', 'Marketing Manager',
    'Sales Representative', 'HR Specialist', 'Operations Manager', 'Data Analyst'
  ];

  const skills = [
    'JavaScript', 'Python', 'Project Management', 'Accounting', 'Marketing',
    'Sales', 'HR Management', 'Data Analysis', 'Leadership', 'Communication'
  ];

  managersAndAdmins.forEach(employee => {
    // Create 1-2 resume versions per manager/admin
    const numResumes = Math.floor(Math.random() * 2) + 1;

    for (let i = 0; i < numResumes; i++) {
      const selectedSkills = skills
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.floor(Math.random() * 5) + 3); // 3-7 skills

      resumes.push({
        employeeId: employee.id,
        version: i + 1,
        content: {
          personalInfo: {
            name: employee.user?.name || 'Unknown',
            email: employee.user?.email || 'unknown@example.com',
            phone: `+1-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`,
            location: ['New York, NY', 'Los Angeles, CA', 'Chicago, IL', 'Houston, TX', 'Phoenix, AZ'][Math.floor(Math.random() * 5)]
          },
          summary: `Experienced ${jobTitles[Math.floor(Math.random() * jobTitles.length)]} with ${Math.floor(Math.random() * 10) + 5} years of experience in various industries.`,
          experience: [
            {
              company: 'Previous Company Inc.',
              position: jobTitles[Math.floor(Math.random() * jobTitles.length)],
              startDate: '2020-01-01',
              endDate: '2023-12-31',
              description: 'Led team of 5-10 members, managed projects, improved efficiency by 25%'
            }
          ],
          education: [
            {
              institution: 'University of Example',
              degree: 'Bachelor of Science',
              field: 'Business Administration',
              graduationYear: 2015
            }
          ],
          skills: selectedSkills,
          certifications: selectedSkills.slice(0, 2).map(skill => `${skill} Certification`)
        },
        fileUrl: `/uploads/resumes/${employee.id}_v${i + 1}.pdf`,
        fileSize: Math.floor(Math.random() * 2000000) + 500000, // 500KB - 2.5MB
        mimeType: 'application/pdf',
        isCurrent: i === 0, // First version is current
        uploadedBy: employee.user?.id,
        uploadedAt: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000), // Within 1 year
        metadata: {
          parsedBy: 'OCR Service v1.2',
          confidence: Math.random() * 0.3 + 0.7, // 0.7 to 1.0
          lastReviewed: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
        }
      });
    }
  });

  if (resumes.length > 0) {
    await prisma.employeeResume.createMany({
      data: resumes,
      skipDuplicates: true
    });
  }

  console.log(`✅ Employee resumes: created ${resumes.length} resume records`);
}