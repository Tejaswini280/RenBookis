import { PrismaClient } from '@prisma/client';

export async function seedTaxRules(prisma: PrismaClient, companyId: string) {
  console.log('💼 Seeding tax rules...');

  const countryConfigs = await prisma.countryConfig.findMany();
  if (countryConfigs.length === 0) {
    console.log('⚠️ No country configs found, skipping tax rule seeding');
    return;
  }

  const taxRules: any[] = [];
  const taxTypes = ['sales_tax', 'income_tax', 'vat', 'property_tax', 'payroll_tax'];
  const jurisdictions = ['federal', 'state', 'local', 'international'];

  countryConfigs.forEach(countryConfig => {
    const taxTypes = ['income', 'sales', 'payroll', 'corporate'];

    taxTypes.forEach(taxType => {
      // Create tax brackets
      const brackets = [];
      if (taxType === 'income') {
        brackets.push(
          { min: 0, max: 10000, rate: 10 },
          { min: 10000, max: 50000, rate: 15 },
          { min: 50000, max: 100000, rate: 20 },
          { min: 100000, max: null, rate: 25 }
        );
      } else {
        brackets.push({ min: 0, max: null, rate: Math.floor(Math.random() * 10) + 5 });
      }

      taxRules.push({
        countryId: countryConfig.id,
        taxType,
        taxYear: 2024,
        brackets,
        deductions: taxType === 'income' ? {
          standardDeduction: 12950,
          personalExemption: 0
        } : null,
        credits: taxType === 'payroll' ? {
          earnedIncomeCredit: { maxAmount: 6984, phaseOutStart: 17010 }
        } : null,
        isActive: Math.random() > 0.1 // 90% active
      });
    });
  });

  if (taxRules.length > 0) {
    await prisma.taxRule.createMany({
      data: taxRules,
      skipDuplicates: true
    });
  }

  console.log(`✅ Tax rules: created ${taxRules.length} tax rule records`);
}