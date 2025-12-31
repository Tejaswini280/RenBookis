import { PrismaClient } from '@prisma/client';

export async function seedSecurityEvents(prisma: PrismaClient) {
  console.log('🚨 Seeding security events...');

  const users = await prisma.user.findMany();
  if (users.length === 0) {
    console.log('⚠️ No users found, skipping security event seeding');
    return;
  }

  const securityEvents: any[] = [];
  const eventTypes = [
    'failed_login', 'suspicious_login', 'password_reset', 'mfa_enabled',
    'mfa_disabled', 'account_locked', 'account_unlocked', 'privilege_escalation',
    'data_export', 'bulk_delete', 'admin_action', 'security_policy_violation'
  ];

  const severities = ['low', 'medium', 'high', 'critical'];
  const statuses = ['open', 'investigating', 'resolved', 'false_positive'];

  // Create 30-60 security events
  const totalEvents = Math.floor(Math.random() * 31) + 30;

  for (let i = 0; i < totalEvents; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
    const severity = severities[Math.floor(Math.random() * severities.length)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];

    securityEvents.push({
      userId: user.id,
      eventType,
      severity,
      status,
      description: `${eventType.replace('_', ' ')} detected for user ${user.email}`,
      ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      location: `${['New York', 'London', 'Berlin', 'Paris', 'Toronto'][Math.floor(Math.random() * 5)]}, ${['US', 'UK', 'DE', 'FR', 'CA'][Math.floor(Math.random() * 5)]}`,
      deviceFingerprint: Math.random().toString(36).substr(2, 16),
      sessionId: Math.random().toString(36).substr(2, 16),
      metadata: {
        attemptCount: eventType.includes('failed') ? Math.floor(Math.random() * 5) + 1 : 1,
        timeWindow: Math.floor(Math.random() * 3600) + 60, // 1-3600 seconds
        riskScore: Math.random() * 100,
        geolocation: {
          country: ['US', 'UK', 'DE', 'FR', 'CA'][Math.floor(Math.random() * 5)],
          city: ['New York', 'London', 'Berlin', 'Paris', 'Toronto'][Math.floor(Math.random() * 5)],
          coordinates: {
            lat: (Math.random() * 180 - 90).toFixed(6),
            lng: (Math.random() * 360 - 180).toFixed(6)
          }
        }
      },
      detectedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Within 30 days
      resolvedAt: status === 'resolved' || status === 'false_positive' ?
                  new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) : null,
      resolvedBy: (status === 'resolved' || status === 'false_positive') ?
                  users[Math.floor(Math.random() * users.length)].id : null
    });
  }

  if (securityEvents.length > 0) {
    await prisma.securityEvent.createMany({
      data: securityEvents,
      skipDuplicates: true
    });
  }

  console.log(`✅ Security events: created ${securityEvents.length} security event records`);
}