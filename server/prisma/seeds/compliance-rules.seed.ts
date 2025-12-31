import { PrismaClient } from '@prisma/client';

export async function seedComplianceRules(prisma: PrismaClient, companyId: string) {
  console.log('⚖️ Seeding compliance rules...');

  const complianceRules = [
    {
      name: 'Expense Amount Limits',
      description: 'Ensure expense amounts are within reasonable limits based on category',
      industry: 'technology',
      category: 'expense_limits',
      ruleType: 'automated_check',
      conditions: [
        {
          field: 'amount',
          operator: 'greater_than',
          value: 1000,
          entityType: 'expense'
        },
        {
          field: 'category',
          operator: 'equals',
          value: 'Office Supplies',
          entityType: 'expense'
        }
      ],
      actions: [
        {
          type: 'flag',
          message: 'Expense amount exceeds typical limit for this category'
        },
        {
          type: 'notify',
          recipients: ['finance@company.com'],
          priority: 'medium'
        }
      ],
      severity: 'medium',
      regulation: 'Internal Policy',
      frequency: 'continuous',
      deadline: new Date('2024-12-31'),
      isActive: true
    },
    {
      name: 'Receipt Requirement',
      description: 'Ensure receipts are provided for expenses over $25',
      industry: 'general',
      category: 'documentation',
      ruleType: 'blocking',
      conditions: [
        {
          field: 'amount',
          operator: 'greater_than',
          value: 25,
          entityType: 'expense'
        },
        {
          field: 'receipt_url',
          operator: 'equals',
          value: null,
          entityType: 'expense'
        }
      ],
      actions: [
        {
          type: 'block',
          message: 'Receipt required for expenses over $25'
        }
      ],
      severity: 'high',
      regulation: 'Company Policy',
      frequency: 'continuous',
      isActive: true
    },
    {
      name: 'Travel Expense Policy',
      description: 'Check travel expenses against company travel policy',
      industry: 'general',
      category: 'travel',
      ruleType: 'manual_review',
      conditions: [
        {
          field: 'category',
          operator: 'equals',
          value: 'Travel',
          entityType: 'expense'
        },
        {
          field: 'amount',
          operator: 'greater_than',
          value: 500,
          entityType: 'expense'
        }
      ],
      actions: [
        {
          type: 'notify',
          recipients: ['travel@company.com', 'manager@company.com'],
          priority: 'high',
          message: 'Travel expense requires manager approval'
        }
      ],
      severity: 'medium',
      regulation: 'Travel Policy',
      frequency: 'continuous',
      deadline: new Date('2024-06-30'),
      isActive: true
    },
    {
      name: 'Duplicate Expense Detection',
      description: 'Flag potential duplicate expenses',
      industry: 'general',
      category: 'fraud_prevention',
      ruleType: 'automated_check',
      conditions: [
        {
          field: 'merchant',
          operator: 'equals',
          value: 'similar_merchant',
          entityType: 'expense'
        },
        {
          field: 'amount',
          operator: 'equals',
          value: 'similar_amount',
          entityType: 'expense'
        },
        {
          field: 'date',
          operator: 'within_days',
          value: 7,
          entityType: 'expense'
        }
      ],
      actions: [
        {
          type: 'flag',
          message: 'Potential duplicate expense detected'
        },
        {
          type: 'notify',
          recipients: ['compliance@company.com'],
          priority: 'low'
        }
      ],
      severity: 'low',
      regulation: 'Fraud Prevention',
      frequency: 'daily',
      isActive: true
    }
  ];

  for (const rule of complianceRules) {
    await prisma.complianceRule.create({
      data: {
        ...rule,
        companyId
      }
    });
  }

  console.log(`✅ Compliance rules seeded: ${complianceRules.length} rules`);
}
