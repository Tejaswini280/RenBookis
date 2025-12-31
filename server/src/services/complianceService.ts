import { PrismaClient } from '@prisma/client';

export interface ComplianceRuleConfig {
  industry: string;
  category: string;
  ruleType: 'automated_check' | 'manual_review' | 'notification' | 'blocking';
  conditions: ComplianceCondition[];
  actions: ComplianceAction[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  frequency?: 'continuous' | 'daily' | 'weekly' | 'monthly';
  regulation?: string;
}

export interface ComplianceCondition {
  type: 'field_value' | 'date_comparison' | 'calculation' | 'relationship' | 'pattern_match';
  field?: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'matches' | 'before' | 'after';
  value: any;
  entityType?: 'project' | 'employee' | 'transaction' | 'document';
}

export interface ComplianceAction {
  type: 'notify' | 'block' | 'flag' | 'auto_correct' | 'escalate' | 'log';
  message?: string;
  recipients?: string[];
  field?: string;
  value?: any;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
}

export interface ComplianceCheck {
  ruleId: string;
  entityType: string;
  entityId: string;
  passed: boolean;
  violations: string[];
  recommendations: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  checkedAt: Date;
}

export interface ComplianceReport {
  companyId: string;
  period: {
    start: Date;
    end: Date;
  };
  summary: {
    totalChecks: number;
    passedChecks: number;
    failedChecks: number;
    criticalViolations: number;
    complianceScore: number;
  };
  violations: Array<{
    ruleId: string;
    ruleName: string;
    entityType: string;
    entityId: string;
    violations: string[];
    severity: string;
    detectedAt: Date;
  }>;
  recommendations: string[];
}

export class ComplianceService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a compliance rule
   */
  async createComplianceRule(
    companyId: string,
    ruleConfig: ComplianceRuleConfig
  ): Promise<string> {
    const rule = await this.prisma.complianceRule.create({
      data: {
        companyId,
        name: `${ruleConfig.industry} - ${ruleConfig.category} Rule`,
        description: `Automated compliance rule for ${ruleConfig.category}`,
        industry: ruleConfig.industry,
        category: ruleConfig.category,
        ruleType: ruleConfig.ruleType,
        conditions: ruleConfig.conditions as any,
        actions: ruleConfig.actions as any,
        severity: ruleConfig.severity,
        frequency: ruleConfig.frequency || 'continuous',
        regulation: ruleConfig.regulation,
      },
    });

    return rule.id;
  }

  /**
   * Run compliance checks for a company
   */
  async runComplianceChecks(companyId: string): Promise<ComplianceCheck[]> {
    const rules = await this.prisma.complianceRule.findMany({
      where: { companyId, isActive: true },
    });

    const allChecks: ComplianceCheck[] = [];

    for (const rule of rules) {
      const checks = await this.runRuleChecks(rule);
      allChecks.push(...checks);
    }

    // Store violations
    for (const check of allChecks) {
      if (!check.passed && check.violations.length > 0) {
        await this.prisma.complianceViolation.create({
          data: {
            ruleId: check.ruleId,
            title: `${check.entityType} Compliance Violation`,
            description: check.violations.join('; '),
            severity: check.severity,
            entityType: check.entityType,
            entityId: check.entityId,
            violationData: {},
          },
        });
      }
    }

    // Update rule last checked time
    await this.prisma.complianceRule.updateMany({
      where: { companyId },
      data: { lastChecked: new Date() },
    });

    return allChecks;
  }

  /**
   * Generate compliance report
   */
  async generateComplianceReport(
    companyId: string,
    startDate: Date,
    endDate: Date
  ): Promise<ComplianceReport> {
    // Get violations in the period
    const violations = await this.prisma.complianceViolation.findMany({
      where: {
        rule: { companyId },
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        rule: true,
      },
    });

    // Calculate compliance score
    const totalChecks = violations.length;
    const criticalViolations = violations.filter(v => v.severity === 'critical').length;
    const highViolations = violations.filter(v => v.severity === 'high').length;
    const mediumViolations = violations.filter(v => v.severity === 'medium').length;

    // Simple scoring algorithm
    const complianceScore = Math.max(0, 100 - (criticalViolations * 20 + highViolations * 10 + mediumViolations * 5));

    // Generate recommendations
    const recommendations = this.generateComplianceRecommendations(violations);

    return {
      companyId,
      period: { start: startDate, end: endDate },
      summary: {
        totalChecks,
        passedChecks: Math.max(0, totalChecks - violations.length),
        failedChecks: violations.length,
        criticalViolations,
        complianceScore,
      },
      violations: violations.map(v => ({
        ruleId: v.ruleId,
        ruleName: v.rule.name,
        entityType: v.entityType,
        entityId: v.entityId,
        violations: [v.description],
        severity: v.severity,
        detectedAt: v.createdAt,
      })),
      recommendations,
    };
  }

  /**
   * Get pre-built compliance rule templates
   */
  getComplianceRuleTemplates(): ComplianceRuleConfig[] {
    return [
      // GDPR Compliance
      {
        industry: 'technology',
        category: 'data_privacy',
        ruleType: 'automated_check',
        conditions: [
          {
            type: 'field_value',
            field: 'data_processing',
            operator: 'equals',
            value: true,
            entityType: 'project',
          },
        ],
        actions: [
          {
            type: 'notify',
            message: 'GDPR compliance check required for data processing project',
            recipients: ['privacy_officer'],
            priority: 'high',
          },
        ],
        severity: 'high',
        regulation: 'GDPR',
      },

      // Financial Reporting
      {
        industry: 'finance',
        category: 'financial_reporting',
        ruleType: 'automated_check',
        conditions: [
          {
            type: 'calculation',
            field: 'expense_amount',
            operator: 'greater_than',
            value: 10000,
            entityType: 'transaction',
          },
        ],
        actions: [
          {
            type: 'flag',
            message: 'High-value transaction requires additional approval',
          },
          {
            type: 'notify',
            message: 'Large expense requires CFO approval',
            recipients: ['cfo'],
            priority: 'urgent',
          },
        ],
        severity: 'high',
        regulation: 'SOX',
      },

      // Workplace Safety
      {
        industry: 'construction',
        category: 'safety',
        ruleType: 'blocking',
        conditions: [
          {
            type: 'field_value',
            field: 'safety_training_completed',
            operator: 'equals',
            value: false,
            entityType: 'employee',
          },
        ],
        actions: [
          {
            type: 'block',
            message: 'Employee must complete safety training before project assignment',
          },
        ],
        severity: 'critical',
        regulation: 'OSHA',
      },

      // Healthcare Compliance
      {
        industry: 'healthcare',
        category: 'data_privacy',
        ruleType: 'automated_check',
        conditions: [
          {
            type: 'field_value',
            field: 'contains_phi',
            operator: 'equals',
            value: true,
            entityType: 'project',
          },
        ],
        actions: [
          {
            type: 'notify',
            message: 'PHI data handling requires HIPAA compliance review',
            recipients: ['compliance_officer'],
            priority: 'high',
          },
        ],
        severity: 'critical',
        regulation: 'HIPAA',
      },

      // Labor Law Compliance
      {
        industry: 'all',
        category: 'labor_law',
        ruleType: 'notification',
        conditions: [
          {
            type: 'calculation',
            field: 'overtime_hours',
            operator: 'greater_than',
            value: 40,
            entityType: 'employee',
          },
        ],
        actions: [
          {
            type: 'notify',
            message: 'Employee has exceeded 40 hours this week',
            recipients: ['hr_manager'],
            priority: 'medium',
          },
        ],
        severity: 'medium',
        regulation: 'FLSA',
      },
    ];
  }

  /**
   * Install compliance rules for an industry
   */
  async installIndustryComplianceRules(companyId: string, industry: string): Promise<number> {
    const templates = this.getComplianceRuleTemplates().filter(
      template => template.industry === industry || template.industry === 'all'
    );

    let installedCount = 0;

    for (const template of templates) {
      try {
        await this.createComplianceRule(companyId, template);
        installedCount++;
      } catch (error) {
        console.error(`Failed to install compliance rule ${template.category}:`, error);
      }
    }

    return installedCount;
  }

  /**
   * Check specific entity compliance
   */
  async checkEntityCompliance(
    entityType: string,
    entityId: string
  ): Promise<ComplianceCheck[]> {
    const rules = await this.prisma.complianceRule.findMany({
      where: { isActive: true },
    });

    const checks: ComplianceCheck[] = [];

    for (const rule of rules) {
      const check = await this.checkEntityAgainstRule(entityType, entityId, rule);
      if (check) {
        checks.push(check);
      }
    }

    return checks;
  }

  /**
   * Resolve compliance violation
   */
  async resolveComplianceViolation(
    violationId: string,
    resolution: string,
    resolvedBy: string
  ): Promise<void> {
    await this.prisma.complianceViolation.update({
      where: { id: violationId },
      data: {
        status: 'resolved',
        resolution,
        resolvedBy,
        resolvedAt: new Date(),
      },
    });
  }

  private async runRuleChecks(rule: any): Promise<ComplianceCheck[]> {
    const checks: ComplianceCheck[] = [];

    // Get entities to check based on rule conditions
    const entities = await this.getEntitiesForRule(rule);

    for (const entity of entities) {
      const check = await this.checkEntityAgainstRule(entity.type, entity.id, rule);
      if (check) {
        checks.push(check);
      }
    }

    return checks;
  }

  private async getEntitiesForRule(rule: any): Promise<Array<{ type: string; id: string }>> {
    const entities: Array<{ type: string; id: string }> = [];

    // Based on rule conditions, determine which entities to check
    for (const condition of rule.conditions) {
      switch (condition.entityType) {
        case 'project':
          const projects = await this.prisma.project.findMany({
            where: { companyId: rule.companyId },
            select: { id: true },
          });
          entities.push(...projects.map(p => ({ type: 'project', id: p.id })));
          break;

        case 'employee':
          const employees = await this.prisma.employee.findMany({
            where: { companyId: rule.companyId },
            select: { id: true },
          });
          entities.push(...employees.map(e => ({ type: 'employee', id: e.id })));
          break;

        case 'transaction':
          const expenses = await this.prisma.expense.findMany({
            where: { companyId: rule.companyId },
            select: { id: true },
          });
          entities.push(...expenses.map(e => ({ type: 'transaction', id: e.id })));
          break;
      }
    }

    // Remove duplicates
    return entities.filter((entity, index, self) =>
      index === self.findIndex(e => e.type === entity.type && e.id === entity.id)
    );
  }

  private async checkEntityAgainstRule(
    entityType: string,
    entityId: string,
    rule: any
  ): Promise<ComplianceCheck | null> {
    const violations: string[] = [];
    const recommendations: string[] = [];

    for (const condition of rule.conditions) {
      if (condition.entityType === entityType) {
        const result = await this.evaluateCondition(condition, entityType, entityId);
        if (!result.passed) {
          violations.push(result.message);
          recommendations.push(...result.recommendations);
        }
      }
    }

    if (violations.length > 0) {
      // Execute actions
      await this.executeActions(rule.actions, {
        entityType,
        entityId,
        violations,
        ruleId: rule.id,
      });

      return {
        ruleId: rule.id,
        entityType,
        entityId,
        passed: false,
        violations,
        recommendations,
        severity: rule.severity,
        checkedAt: new Date(),
      };
    }

    return {
      ruleId: rule.id,
      entityType,
      entityId,
      passed: true,
      violations: [],
      recommendations: [],
      severity: rule.severity,
      checkedAt: new Date(),
    };
  }

  private async evaluateCondition(
    condition: ComplianceCondition,
    entityType: string,
    entityId: string
  ): Promise<{ passed: boolean; message: string; recommendations: string[] }> {
    try {
      switch (condition.type) {
        case 'field_value':
          return this.checkFieldValue(condition, entityType, entityId);

        case 'date_comparison':
          return this.checkDateComparison(condition, entityType, entityId);

        case 'calculation':
          return this.checkCalculation(condition, entityType, entityId);

        default:
          return {
            passed: true,
            message: '',
            recommendations: [],
          };
      }
    } catch (error) {
      return {
        passed: false,
        message: `Error evaluating condition: ${error}`,
        recommendations: ['Review condition configuration'],
      };
    }
  }

  private async checkFieldValue(
    condition: ComplianceCondition,
    entityType: string,
    entityId: string
  ): Promise<{ passed: boolean; message: string; recommendations: string[] }> {
    // Simplified field value checking - in reality would query the database
    const passed = Math.random() > 0.5; // Mock compliance check

    return {
      passed,
      message: passed ? '' : `${condition.field} does not meet compliance requirements`,
      recommendations: passed ? [] : [`Update ${condition.field} to comply with regulations`],
    };
  }

  private async checkDateComparison(
    condition: ComplianceCondition,
    entityType: string,
    entityId: string
  ): Promise<{ passed: boolean; message: string; recommendations: string[] }> {
    // Simplified date checking
    const passed = Math.random() > 0.7; // Mock compliance check

    return {
      passed,
      message: passed ? '' : 'Date-based compliance requirement not met',
      recommendations: passed ? [] : ['Review and update dates to meet compliance deadlines'],
    };
  }

  private async checkCalculation(
    condition: ComplianceCondition,
    entityType: string,
    entityId: string
  ): Promise<{ passed: boolean; message: string; recommendations: string[] }> {
    // Simplified calculation checking
    const passed = Math.random() > 0.6; // Mock compliance check

    return {
      passed,
      message: passed ? '' : `Calculation ${condition.field} exceeds compliance limits`,
      recommendations: passed ? [] : ['Review calculations and adjust to meet compliance requirements'],
    };
  }

  private async executeActions(actions: ComplianceAction[], context: any): Promise<void> {
    for (const action of actions) {
      switch (action.type) {
        case 'notify':
          // In reality, this would send notifications
          console.log(`Compliance notification: ${action.message}`);
          break;

        case 'flag':
          // Flag the entity for review
          console.log(`Compliance flag: ${action.message}`);
          break;

        case 'block':
          // Block the action/entity
          console.log(`Compliance block: ${action.message}`);
          break;

        case 'log':
          // Log the compliance event
          console.log(`Compliance log: ${action.message}`);
          break;
      }
    }
  }

  private generateComplianceRecommendations(violations: any[]): string[] {
    const recommendations: string[] = [];

    const criticalCount = violations.filter(v => v.severity === 'critical').length;
    const highCount = violations.filter(v => v.severity === 'high').length;

    if (criticalCount > 0) {
      recommendations.push('Immediate action required for critical compliance violations');
    }

    if (highCount > 0) {
      recommendations.push('Review and address high-priority compliance issues');
    }

    if (violations.length > 10) {
      recommendations.push('Consider implementing additional automated compliance checks');
    }

    // Industry-specific recommendations
    const industries = [...new Set(violations.map(v => v.rule.industry))];
    if (industries.includes('healthcare')) {
      recommendations.push('Ensure HIPAA compliance training for all staff handling PHI');
    }

    if (industries.includes('finance')) {
      recommendations.push('Review SOX compliance procedures and documentation');
    }

    return recommendations;
  }
}
