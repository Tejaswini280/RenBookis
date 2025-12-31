import { PrismaClient } from '@prisma/client';

export async function seedUserSegments(prisma: PrismaClient) {
  console.log('👥 Seeding user segments...');

  const companies = await prisma.company.findMany();
  if (companies.length === 0) {
    console.log('⚠️ No companies found, skipping user segment seeding');
    return;
  }

  const segments: any[] = [];
  const segmentTypes = [
    'power_users',
    'casual_users',
    'administrators',
    'project_managers',
    'finance_users',
    'executives',
    'new_users',
    'inactive_users'
  ];

  companies.forEach(company => {
    segmentTypes.forEach(segmentType => {
      const userCount = Math.floor(Math.random() * 20) + 5; // 5-25 users per segment
      const engagementScore = Math.random() * 100;
      const retentionRate = Math.random() * 40 + 60; // 60-100%

      segments.push({
        companyId: company.id,
        segmentName: segmentType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
        segmentType,
        criteria: {
          userCount,
          activityLevel: segmentType.includes('power') ? 'high' :
                        segmentType.includes('casual') ? 'medium' :
                        segmentType.includes('inactive') ? 'low' : 'medium',
          roleTypes: segmentType.includes('admin') ? ['admin', 'super_admin'] :
                     segmentType.includes('manager') ? ['manager', 'project_manager'] :
                     segmentType.includes('executive') ? ['executive', 'ceo'] :
                     segmentType.includes('finance') ? ['accountant', 'finance_manager'] : ['user'],
          departmentFilter: segmentType.includes('finance') ? ['Finance', 'Accounting'] : null
        },
        metrics: {
          engagementScore,
          retentionRate,
          avgSessionDuration: Math.random() * 120 + 30, // 30-150 minutes
          featureUsage: {
            projects: Math.random() * 100,
            reports: Math.random() * 100,
            integrations: Math.random() * 100,
            timeTracking: Math.random() * 100
          }
        },
        insights: [
          `${segmentType.replace('_', ' ')} show ${engagementScore > 70 ? 'high' : engagementScore > 40 ? 'medium' : 'low'} engagement`,
          `Retention rate of ${retentionRate.toFixed(1)}% in this segment`,
          `${segmentType.includes('power') ? 'Key contributors to system usage' : segmentType.includes('inactive') ? 'May need re-engagement campaigns' : 'Standard user behavior patterns'}`
        ],
        aiModelVersion: 'segmentation-v1.2.0',
        lastUpdated: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Within a week
        isActive: Math.random() > 0.1 // 90% active
      });
    });
  });

  if (segments.length > 0) {
    await prisma.userSegment.createMany({
      data: segments,
      skipDuplicates: true
    });
  }

  console.log(`✅ User segments: created ${segments.length} segment records`);
}