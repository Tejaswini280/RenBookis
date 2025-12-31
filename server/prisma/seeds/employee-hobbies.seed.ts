import { PrismaClient } from '@prisma/client';

export async function seedEmployeeHobbies(prisma: PrismaClient, companyId: string) {
  console.log('🎨 Seeding employee hobby records...');

  const hobbyEmployees = await prisma.employee.findMany({ where: { companyId } });
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  const isTesseractAI = company?.name === 'Tesseract AI';

  // Create hobby records for all employees (more for Tesseract AI)
  const employeeCount = isTesseractAI ? hobbyEmployees.length : Math.min(5, hobbyEmployees.length);

  const hobbies = [
    { name: 'Photography', category: 'Arts & Creative', description: 'Landscape and street photography' },
    { name: 'Cooking', category: 'Culinary', description: 'Italian and Asian cuisine' },
    { name: 'Hiking', category: 'Outdoor Activities', description: 'Mountain trails and nature exploration' },
    { name: 'Reading', category: 'Literature', description: 'Science fiction and technical books' },
    { name: 'Gaming', category: 'Entertainment', description: 'Strategy and RPG games' },
    { name: 'Cycling', category: 'Sports', description: 'Road cycling and mountain biking' },
    { name: 'Painting', category: 'Arts & Creative', description: 'Oil painting and digital art' },
    { name: 'Music', category: 'Arts & Creative', description: 'Playing guitar and composing' },
    { name: 'Gardening', category: 'Home & Garden', description: 'Vegetable gardening and landscaping' },
    { name: 'Travel', category: 'Adventure', description: 'Exploring new cultures and destinations' },
    { name: 'Programming', category: 'Technology', description: 'Personal projects and open source' },
    { name: 'Yoga', category: 'Wellness', description: 'Vinyasa and meditation practice' },
    { name: 'Writing', category: 'Literature', description: 'Blog posts and creative writing' },
    { name: 'Chess', category: 'Strategy Games', description: 'Competitive online and tournament play' },
    { name: 'Swimming', category: 'Sports', description: 'Freestyle and open water swimming' }
  ];

  const skillLevels = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

  for (let i = 0; i < employeeCount; i++) {
    const employee = hobbyEmployees[i];

    // Create 1-3 hobby records per employee
    const numRecords = Math.floor(Math.random() * 3) + 1;

    for (let j = 0; j < numRecords; j++) {
      const hobby = hobbies[(i + j) % hobbies.length];
      const skillLevel = skillLevels[Math.floor(Math.random() * skillLevels.length)];

      await (prisma as any)['employeeHobby'].create({
        data: {
          employeeId: employee.id,
          name: hobby.name,
          category: hobby.category,
          description: hobby.description,
          skillLevel: skillLevel as 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert',
          companyId
        }
      });
    }
  }

  console.log(`✅ Hobby records created for ${employeeCount} employees`);
}
