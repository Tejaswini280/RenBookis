import { PrismaClient } from '@prisma/client';

export async function seedAIPlatform(prisma: PrismaClient) {
  console.log('🤖 Seeding AI Platform data...');

  // Seed threat indicators (sample data)
  await seedThreatIndicators(prisma);

  // Seed remediation rules
  await seedRemediationRules(prisma);

  // Seed competitor analysis
  await seedCompetitorAnalysis(prisma);

  // Seed user segments (initial)
  await seedUserSegments(prisma);

  // Seed sample security profiles
  await seedSecurityProfiles(prisma);

  console.log('✅ AI Platform seeding completed');
}

async function seedThreatIndicators(prisma: PrismaClient) {
  console.log('🛡️ Seeding threat indicators...');

  const threatIndicators = [
    {
      type: 'ip',
      value: '192.168.1.100',
      severity: 'medium',
      confidence: 0.7,
      source: 'pattern_analysis',
      metadata: { reason: 'unusual_login_pattern' },
      blocked: false
    },
    {
      type: 'user_agent',
      value: 'sqlmap/1.6.5#stable (http://sqlmap.org)',
      severity: 'critical',
      confidence: 0.95,
      source: 'pattern_analysis',
      metadata: { reason: 'sql_injection_tool' },
      blocked: true
    },
    {
      type: 'behavior',
      value: 'mass_data_export',
      severity: 'high',
      confidence: 0.8,
      source: 'user_report',
      metadata: { reason: 'unusual_bulk_operation' },
      blocked: false
    }
  ];

  for (const indicator of threatIndicators) {
    await prisma.threatIndicator.upsert({
      where: { id: `${indicator.type}_${indicator.value}` },
      update: {
        lastSeen: new Date(),
        occurrences: { increment: 1 }
      },
      create: {
        id: `${indicator.type}_${indicator.value}`,
        ...indicator,
        firstSeen: new Date(),
        lastSeen: new Date(),
        occurrences: 1
      }
    });
  }

  console.log('✅ Threat indicators seeded');
}

async function seedRemediationRules(prisma: PrismaClient) {
  console.log('🔧 Seeding remediation rules...');

  const remediationRules = [
    {
      id: 'high-error-rate-remediation',
      name: 'High Error Rate Auto-Remediation',
      description: 'Automatically handle elevated error rates',
      triggerCondition: {
        metric: 'error_rate',
        operator: '>',
        threshold: 0.05,
        timeWindow: 900 // 15 minutes
      },
      actions: [
        {
          id: 'error-log-analysis',
          type: 'notification',
          target: 'system',
          targetId: 'platform',
          description: 'Log error analysis for investigation',
          status: 'pending',
          priority: 'high',
          estimatedImpact: 0,
          riskLevel: 'low',
          rollbackPlan: 'No rollback needed for notifications'
        },
        {
          id: 'service-restart',
          type: 'auto_fix',
          target: 'system',
          targetId: 'services',
          description: 'Restart services with high error rates',
          status: 'pending',
          priority: 'medium',
          estimatedImpact: 0.7,
          riskLevel: 'medium',
          rollbackPlan: 'Service rollback to previous version'
        }
      ],
      enabled: true,
      successRate: 0.85,
      avgResolutionTime: 300
    },
    {
      id: 'account-security-breach',
      name: 'Account Security Breach Response',
      description: 'Automatic response to suspected account compromises',
      triggerCondition: {
        metric: 'unusual_login_locations',
        operator: '>',
        threshold: 1,
        timeWindow: 3600 // 1 hour
      },
      actions: [
        {
          id: 'force-password-reset',
          type: 'auto_fix',
          target: 'user',
          targetId: '', // Will be set dynamically
          description: 'Force password reset for compromised account',
          status: 'pending',
          priority: 'critical',
          estimatedImpact: 0.9,
          riskLevel: 'low',
          rollbackPlan: 'Restore previous password if false positive'
        },
        {
          id: 'security-alert-notification',
          type: 'notification',
          target: 'user',
          targetId: '', // Will be set dynamically
          description: 'Send security alert to user',
          status: 'pending',
          priority: 'critical',
          estimatedImpact: 0,
          riskLevel: 'low'
        }
      ],
      enabled: true,
      successRate: 0.95,
      avgResolutionTime: 60
    },
    {
      id: 'performance-degradation',
      name: 'Performance Degradation Auto-Fix',
      description: 'Automatically optimize performance issues',
      triggerCondition: {
        metric: 'api_response_time',
        operator: '>',
        threshold: 2000,
        timeWindow: 600 // 10 minutes
      },
      actions: [
        {
          id: 'cache-clear',
          type: 'auto_fix',
          target: 'system',
          targetId: 'cache',
          description: 'Clear application cache to improve performance',
          status: 'pending',
          priority: 'medium',
          estimatedImpact: 0.6,
          riskLevel: 'low',
          rollbackPlan: 'Cache will rebuild automatically'
        }
      ],
      enabled: true,
      successRate: 0.75,
      avgResolutionTime: 120
    }
  ];

  for (const rule of remediationRules) {
    await prisma.remediationRule.upsert({
      where: { id: rule.id },
      update: {
        successRate: rule.successRate,
        avgResolutionTime: rule.avgResolutionTime,
        updatedAt: new Date()
      },
      create: rule
    });
  }

  console.log('✅ Remediation rules seeded');
}

async function seedCompetitorAnalysis(prisma: PrismaClient) {
  console.log('🏢 Seeding competitor analysis...');

  const competitors = [
    {
      competitorId: 'expensify',
      name: 'Expensify',
      marketShare: 15.2,
      growthRate: 8.5,
      strengths: ['Mobile app', 'Receipt scanning', 'Large user base'],
      weaknesses: ['Limited integrations', 'Basic reporting'],
      threatLevel: 'high',
      source: 'market_research'
    },
    {
      competitorId: 'zoho_expense',
      name: 'Zoho Expense',
      marketShare: 12.8,
      growthRate: 12.3,
      strengths: ['Affordable pricing', 'Zoho ecosystem integration'],
      weaknesses: ['Limited AI features', 'Smaller user base'],
      threatLevel: 'medium',
      source: 'market_research'
    },
    {
      competitorId: 'quickbooks_online',
      name: 'QuickBooks Online',
      marketShare: 22.1,
      growthRate: 6.7,
      strengths: ['Accounting integration', 'Established brand'],
      weaknesses: ['Complex interface', 'Higher pricing'],
      threatLevel: 'high',
      source: 'market_research'
    },
    {
      competitorId: 'sap_concur',
      name: 'SAP Concur',
      marketShare: 18.5,
      growthRate: 4.2,
      strengths: ['Enterprise features', 'Global presence'],
      weaknesses: ['High cost', 'Steep learning curve'],
      threatLevel: 'medium',
      source: 'market_research'
    }
  ];

  for (const competitor of competitors) {
    await prisma.competitorAnalysis.upsert({
      where: { competitorId: competitor.competitorId },
      update: {
        marketShare: competitor.marketShare,
        growthRate: competitor.growthRate,
        lastUpdated: new Date()
      },
      create: competitor
    });
  }

  console.log('✅ Competitor analysis seeded');
}

async function seedUserSegments(prisma: PrismaClient) {
  console.log('👥 Seeding user segments...');

  const segments = [
    {
      id: 'power_users',
      name: 'Power Users',
      size: 0, // Will be calculated
      percentage: 0, // Will be calculated
      characteristics: {
        usageFrequency: 'daily',
        featureAdoption: ['advanced_reporting', 'bulk_operations', 'integrations']
      },
      valueScore: 5000,
      retentionRisk: 'low',
      growthPotential: 'medium',
      segmentType: 'usage'
    },
    {
      id: 'smb_users',
      name: 'SMB Users',
      size: 0,
      percentage: 0,
      characteristics: {
        companySize: 'small_medium',
        featureAdoption: ['basic_features', 'mobile_app']
      },
      valueScore: 1500,
      retentionRisk: 'medium',
      growthPotential: 'high',
      segmentType: 'company_size'
    },
    {
      id: 'enterprise_users',
      name: 'Enterprise Users',
      size: 0,
      percentage: 0,
      characteristics: {
        companySize: 'enterprise',
        featureAdoption: ['advanced_analytics', 'api_integrations', 'custom_workflows']
      },
      valueScore: 10000,
      retentionRisk: 'low',
      growthPotential: 'low',
      segmentType: 'company_size'
    }
  ];

  // Calculate segment sizes based on existing users
  const totalUsers = await prisma.user.count();

  for (const segment of segments) {
    // Simple logic to estimate segment sizes (in production, this would use ML clustering)
    switch (segment.id) {
      case 'power_users':
        segment.size = Math.floor(totalUsers * 0.15); // 15% power users
        break;
      case 'enterprise_users':
        segment.size = Math.floor(totalUsers * 0.25); // 25% enterprise
        break;
      case 'smb_users':
        segment.size = Math.floor(totalUsers * 0.6); // 60% SMB
        break;
    }
    segment.percentage = (segment.size / totalUsers) * 100;

    await prisma.userSegment.upsert({
      where: { id: segment.id },
      update: {
        size: segment.size,
        percentage: segment.percentage,
        updatedAt: new Date()
      },
      create: segment
    });
  }

  console.log('✅ User segments seeded');
}

async function seedSecurityProfiles(prisma: PrismaClient) {
  console.log('🔐 Seeding security profiles...');

  const users = await prisma.user.findMany({
    take: 10, // Seed for first 10 users
    select: { id: true }
  });

  for (const user of users) {
    const existingProfile = await prisma.securityProfile.findUnique({
      where: { userId: user.id }
    });

    if (!existingProfile) {
      await prisma.securityProfile.create({
        data: {
          userId: user.id,
          trustScore: 75 + Math.random() * 25, // 75-100
          riskFactors: [],
          behavioralPatterns: {
            loginTimes: [9, 10, 11, 14, 15, 16], // Business hours
            locations: ['37.7749,-122.4194', '40.7128,-74.0060'], // SF and NYC
            devices: ['Chrome on Windows', 'Safari on macOS'],
            actions: ['expense:create', 'expense:view', 'report:generate']
          },
          flags: {
            suspicious: false,
            highRisk: false,
            requiresMFA: false,
            restricted: false
          }
        }
      });
    }
  }

  console.log('✅ Security profiles seeded');
}
