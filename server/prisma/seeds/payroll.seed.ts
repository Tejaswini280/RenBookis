import { PrismaClient } from '@prisma/client';

export async function seedPayroll(prisma: PrismaClient, companyId: string) {
  console.log('💰 Seeding payroll entries...');

  const payrollEmployees = await prisma.employee.findMany({ where: { companyId } });
  const existingPayroll = await prisma.payroll.findMany({ where: { employeeId: { in: payrollEmployees.map(e => e.id) } } });
  if (existingPayroll.length === 0) {
    const payrollData: any[] = [];

    payrollEmployees.forEach((emp, idx) => {
      // Convert Decimal to number for calculations
      const baseSalary = Number(emp.salary);
      const grossPay = baseSalary / 12; // Monthly
      const taxRate = 0.25; // 25% tax rate
      const taxAmount = grossPay * taxRate;
      const insurance = grossPay * 0.05; // 5% insurance
      const retirement = grossPay * 0.06; // 6% retirement
      const other = grossPay * 0.02; // 2% other deductions
      const netPay = grossPay - taxAmount - insurance - retirement - other;

      payrollData.push({
        employeeId: emp.id,
        employeeName: emp.name,
        period: '2024-12',
        grossPay,
        taxes: taxAmount,
        insurance,
        retirement,
        other,
        netPay,
        status: 'Paid',
        payDate: new Date(),
        companyId
      });
    });

    await prisma.payroll.createMany({ data: payrollData as any });
  }
  console.log(`✅ Payroll: ${existingPayroll.length} existing, created ${payrollEmployees.length - existingPayroll.length} new`);
}
