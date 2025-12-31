import { PrismaClient } from '@prisma/client';

export async function seedLeaveRequests(prisma: PrismaClient, companyId: string) {
  console.log('🏖️ Seeding leave requests...');

  const employees = await prisma.employee.findMany({ where: { companyId } });
  const existingLeaves = await prisma.leaveRequest.findMany({
    where: {
      employeeId: {
        in: employees.map(e => e.id)
      }
    }
  });
  if (existingLeaves.length === 0) {
    const leaveData: any[] = [];

    employees.slice(0, 3).forEach((emp, idx) => {
      const start = new Date();
      start.setDate(start.getDate() + (idx + 1));
      const end = new Date(start);
      end.setDate(start.getDate() + 2);

      leaveData.push({
        employeeId: emp.id,
        employeeName: emp.name,
        type: ['Vacation', 'Sick Leave', 'Personal'][idx],
        startDate: start,
        endDate: end,
        days: 3,
        reason: ['Family trip', 'Medical appointment', 'Personal matters'][idx],
        status: ['Pending', 'Approved', 'Rejected'][idx],
        companyId
      });
    });

    await prisma.leaveRequest.createMany({ data: leaveData });
  }
  console.log(`✅ Leave Requests: ${existingLeaves.length} existing, created ${3 - existingLeaves.length} new`);
}
