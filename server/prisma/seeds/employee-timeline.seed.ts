import { PrismaClient } from '@prisma/client';

export async function seedEmployeeTimeline(prisma: PrismaClient, companyId: string) {
  console.log('📅 Seeding employee timelines...');

  const employees = await prisma.employee.findMany({ where: { companyId } });
  if (employees.length === 0) {
    console.log('⚠️ No employees found, skipping employee timeline seeding');
    return;
  }

  const timelines: any[] = [];
  const eventTypes = [
    'hired', 'promoted', 'salary_change', 'department_change', 'performance_review',
    'training_completed', 'award_received', 'leave_taken', 'project_assigned', 'resignation'
  ];

  employees.forEach(employee => {
    // Create 3-8 timeline events per employee
    const numEvents = Math.floor(Math.random() * 6) + 3;

    for (let i = 0; i < numEvents; i++) {
      const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
      const eventDate = new Date(employee.hireDate.getTime() + Math.random() * (Date.now() - employee.hireDate.getTime()));

      let title = '';
      let description = '';
      let metadata: any = {};

      switch (eventType) {
        case 'hired':
          title = 'Joined Company';
          description = `Started employment as ${employee.position}`;
          metadata = { department: employee.department, salary: employee.salary };
          break;
        case 'promoted':
          title = 'Promotion';
          description = `Promoted to ${employee.position}`;
          metadata = { oldPosition: 'Associate', newPosition: employee.position };
          break;
        case 'salary_change':
          title = 'Salary Adjustment';
          description = 'Annual salary review and adjustment';
          metadata = { oldSalary: employee.salary.toNumber() * 0.9, newSalary: employee.salary.toNumber() };
          break;
        case 'department_change':
          title = 'Department Transfer';
          description = `Moved to ${employee.department} department`;
          metadata = { oldDepartment: 'General', newDepartment: employee.department };
          break;
        case 'performance_review':
          title = 'Performance Review';
          description = 'Annual performance evaluation completed';
          metadata = { rating: ['Excellent', 'Good', 'Satisfactory'][Math.floor(Math.random() * 3)] };
          break;
        case 'training_completed':
          title = 'Training Completed';
          description = 'Professional development training finished';
          metadata = { courseName: 'Leadership Skills Workshop', hours: 16 };
          break;
        case 'award_received':
          title = 'Employee Recognition';
          description = 'Received employee of the month award';
          metadata = { awardType: 'Employee of the Month', month: eventDate.toLocaleString('default', { month: 'long' }) };
          break;
        case 'leave_taken':
          title = 'Leave of Absence';
          description = 'Annual leave taken';
          metadata = { leaveType: 'Vacation', days: Math.floor(Math.random() * 14) + 1 };
          break;
        case 'project_assigned':
          title = 'Project Assignment';
          description = 'Assigned to new project';
          metadata = { projectName: 'New Initiative', role: 'Team Member' };
          break;
        case 'resignation':
          title = 'Resignation';
          description = 'Employee resigned from position';
          metadata = { reason: 'Career advancement', lastDay: eventDate.toISOString().split('T')[0] };
          break;
      }

      let category: string;
      let mappedEventType: string;

      // Map our custom event types to schema enum values
      switch (eventType) {
        case 'hired':
          mappedEventType = 'HIRED';
          category = 'EMPLOYMENT';
          break;
        case 'promoted':
          mappedEventType = 'PROMOTED';
          category = 'EMPLOYMENT';
          break;
        case 'resignation':
          mappedEventType = 'RESIGNED';
          category = 'EMPLOYMENT';
          break;
        case 'salary_change':
          mappedEventType = 'ROLE_CHANGE'; // Closest match
          category = 'COMPENSATION';
          break;
        case 'department_change':
          mappedEventType = 'TRANSFERRED';
          category = 'EMPLOYMENT';
          break;
        case 'performance_review':
          mappedEventType = 'ROLE_CHANGE'; // Closest match
          category = 'PERFORMANCE';
          break;
        case 'training_completed':
          mappedEventType = 'ROLE_CHANGE'; // Closest match
          category = 'TRAINING';
          break;
        case 'award_received':
          mappedEventType = 'ROLE_CHANGE'; // Closest match
          category = 'PERFORMANCE';
          break;
        case 'leave_taken':
          mappedEventType = 'ROLE_CHANGE'; // Closest match
          category = 'LEAVE';
          break;
        case 'project_assigned':
          mappedEventType = 'ROLE_CHANGE'; // Closest match
          category = 'PROJECTS';
          break;
        default:
          mappedEventType = 'ROLE_CHANGE';
          category = 'ADMINISTRATIVE';
      }

      timelines.push({
        employeeId: employee.id,
        eventType: mappedEventType,
        title,
        description,
        category,
        eventData: metadata,
        eventDate,
        isVisible: Math.random() > 0.1, // 90% visible
        companyId
      });
    }
  });

  await prisma.employeeTimeline.createMany({
    data: timelines,
    skipDuplicates: true
  });

  console.log(`✅ Employee timelines: created ${timelines.length} timeline events`);
}