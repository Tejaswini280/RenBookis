const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAuditLogs() {
  try {
    const auditCount = await prisma.auditLog.count();
    console.log(`📊 Total audit log entries: ${auditCount}`);

    const recentLogs = await prisma.auditLog.findMany({
      take: 3,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { email: true, name: true } } }
    });

    console.log('\n📋 Recent audit log entries:');
    recentLogs.forEach((log, index) => {
      console.log(`${index + 1}. ${log.action} - ${log.resource} - ${log.severity}`);
      console.log(`   User: ${log.user?.email}`);
      console.log(`   Time: ${log.createdAt}`);
      console.log('');
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkAuditLogs();
