import { PrismaClient } from '@prisma/client';

export async function seedAuditLogs(prisma: PrismaClient, companyId: string) {
  console.log('📋 Seeding audit logs...');

  const users = await prisma.user.findMany({ where: { companyId } });
  if (users.length === 0) {
    console.log('⚠️ No users found, skipping audit log seeding');
    return;
  }

  const auditLogs: any[] = [];
  const actions = [
    'user_login', 'user_logout', 'password_change', 'profile_update',
    'permission_change', 'role_assignment', 'data_export', 'settings_change',
    'company_create', 'employee_add', 'project_create', 'report_generate'
  ];

  const severities = ['low', 'medium', 'high', 'critical'];

  // Create 100-200 audit logs across all users
  const totalLogs = Math.floor(Math.random() * 101) + 100;

  for (let i = 0; i < totalLogs; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];
    const severity = severities[Math.floor(Math.random() * severities.length)];
    
    auditLogs.push({
      userId: user.id,
      companyId,
      action,
      resource: action.includes('project') ? 'project' :
                action.includes('employee') ? 'employee' :
                action.includes('company') ? 'company' : 'user',
      severity: severity.toUpperCase() as any,
      details: {
        resourceId: Math.random().toString(36).substr(2, 9),
        oldValues: action.includes('change') || action.includes('update') ?
          { status: 'active', role: 'user' } : null,
        newValues: action.includes('change') || action.includes('update') ?
          { status: 'active', role: 'admin' } : null,
        ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        location: `${['New York', 'London', 'Berlin', 'Paris', 'Toronto'][Math.floor(Math.random() * 5)]}, ${['US', 'UK', 'DE', 'FR', 'CA'][Math.floor(Math.random() * 5)]}`,
        sessionId: Math.random().toString(36).substr(2, 16),
        deviceType: ['desktop', 'mobile', 'tablet'][Math.floor(Math.random() * 3)],
        browser: ['Chrome', 'Firefox', 'Safari', 'Edge'][Math.floor(Math.random() * 4)]
      },
      ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    });
  }

  if (auditLogs.length > 0) {
    await prisma.auditLog.createMany({
      data: auditLogs,
      skipDuplicates: true
    });
  }

  console.log(`✅ Audit logs: created ${auditLogs.length} audit log records`);
}