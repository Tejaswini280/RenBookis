import { PrismaClient } from '@prisma/client';

export async function seedUserSessions(prisma: PrismaClient, companyId: string) {
  console.log('🔑 Seeding user sessions...');

  const users = await prisma.user.findMany({ where: { companyId } });
  if (users.length === 0) {
    console.log('⚠️ No users found, skipping user session seeding');
    return;
  }

  const userSessions: any[] = [];
  const deviceTypes = ['desktop', 'mobile', 'tablet'];
  const browsers = ['Chrome', 'Firefox', 'Safari', 'Edge', 'Opera'];

  users.forEach(user => {
    // Create 1-5 active sessions per user
    const numSessions = Math.floor(Math.random() * 5) + 1;

    for (let i = 0; i < numSessions; i++) {
      const isActive = Math.random() > 0.3; // 70% chance of being active
      const createdAt = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000); // Within a week
      const expiresAt = isActive ?
        new Date(createdAt.getTime() + 24 * 60 * 60 * 1000) : // 24 hours from creation
        new Date(createdAt.getTime() + Math.random() * 2 * 60 * 60 * 1000); // Up to 2 hours

      userSessions.push({
        userId: user.id,
        companyId,
        loginTime: createdAt,
        logoutTime: isActive ? null : expiresAt,
        ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        userAgent: `${browsers[Math.floor(Math.random() * browsers.length)]}/${Math.floor(Math.random() * 100) + 1}.0`,
        geoLocation: {
          country: ['US', 'UK', 'DE', 'FR', 'CA'][Math.floor(Math.random() * 5)],
          city: ['New York', 'London', 'Berlin', 'Paris', 'Toronto'][Math.floor(Math.random() * 5)],
          timezone: ['America/New_York', 'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'America/Toronto'][Math.floor(Math.random() * 5)]
        },
        deviceInfo: {
          browser: browsers[Math.floor(Math.random() * browsers.length)],
          deviceType: deviceTypes[Math.floor(Math.random() * deviceTypes.length)]
        },
        duration: isActive ? null : Math.floor((expiresAt.getTime() - createdAt.getTime()) / (1000 * 60)), // Duration in minutes
        isActive
      });
    }
  });

  if (userSessions.length > 0) {
    await prisma.userSession.createMany({
      data: userSessions,
      skipDuplicates: true
    });
  }

  console.log(`✅ User sessions: created ${userSessions.length} session records`);
}