import { PrismaClient } from '@prisma/client';
import { format } from 'date-fns';
import { NotificationService } from './notificationService.js';

const prisma = new PrismaClient();

export class TimelineService {
  // Create timeline event when employee is hired
  static async createHireEvent(employeeId: string, companyId: string, hireData: any) {
    const timelineEvent = await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'HIRED',
        title: `Joined ${hireData.companyName || 'the company'}`,
        description: `Started as ${hireData.position} in ${hireData.department}`,
        category: 'EMPLOYMENT',
        eventData: {
          position: hireData.position,
          department: hireData.department,
          salary: hireData.salary,
          manager: hireData.managerName,
        },
        eventDate: hireData.hireDate || new Date(),
        tags: ['onboarding', 'employment'],
        isImportant: true,
      },
    });

    // Send notification for new hire
    try {
      await NotificationService.notifyTimelineEvent(
        companyId,
        employeeId,
        'HIRED',
        timelineEvent.title,
        timelineEvent.description || 'Employee hired',
        true
      );
    } catch (notificationError) {
      console.warn('Failed to send hire notification:', notificationError);
    }

    return timelineEvent;
  }

  // Create timeline event for salary changes
  static async createSalaryChangeEvent(employeeId: string, companyId: string, salaryData: any) {
    const changeType = salaryData.newSalary > salaryData.oldSalary ? 'increase' : 'decrease';
    const percentage = Math.abs(((salaryData.newSalary - salaryData.oldSalary) / salaryData.oldSalary) * 100);

    const timelineEvent = await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'SALARY_CHANGE',
        title: `Salary ${changeType}`,
        description: `${changeType === 'increase' ? '+' : '-'}${percentage.toFixed(1)}% adjustment to $${salaryData.newSalary.toLocaleString()}`,
        category: 'COMPENSATION',
        eventData: {
          oldSalary: salaryData.oldSalary,
          newSalary: salaryData.newSalary,
          percentage: percentage,
          effectiveDate: salaryData.effectiveDate,
        },
        eventDate: salaryData.effectiveDate || new Date(),
        tags: ['compensation', 'salary', changeType],
        isImportant: true,
      },
    });

    // Send notification for salary changes
    try {
      await NotificationService.notifyTimelineEvent(
        companyId,
        employeeId,
        'SALARY_CHANGE',
        timelineEvent.title,
        timelineEvent.description || 'Salary changed',
        true
      );
    } catch (notificationError) {
      console.warn('Failed to send salary change notification:', notificationError);
    }

    return timelineEvent;
  }

  // Create timeline event for promotions
  static async createPromotionEvent(employeeId: string, companyId: string, promotionData: any) {
    const timelineEvent = await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'PROMOTED',
        title: `Promoted to ${promotionData.newPosition}`,
        description: `Advanced from ${promotionData.oldPosition} with ${promotionData.salaryIncrease ? `$${promotionData.salaryIncrease.toLocaleString()} salary increase` : 'new responsibilities'}`,
        category: 'EMPLOYMENT',
        eventData: {
          oldPosition: promotionData.oldPosition,
          newPosition: promotionData.newPosition,
          oldDepartment: promotionData.oldDepartment,
          newDepartment: promotionData.newDepartment,
          salaryIncrease: promotionData.salaryIncrease,
          effectiveDate: promotionData.effectiveDate,
        },
        eventDate: promotionData.effectiveDate || new Date(),
        isImportant: true,
        tags: ['promotion', 'career', 'advancement'],
      },
    });

    // Send notification for promotions
    try {
      await NotificationService.notifyTimelineEvent(
        companyId,
        employeeId,
        'PROMOTED',
        timelineEvent.title,
        timelineEvent.description || 'Employee promoted',
        true
      );
    } catch (notificationError) {
      console.warn('Failed to send promotion notification:', notificationError);
    }

    return timelineEvent;
  }

  // Create timeline event for leave requests
  static async createLeaveEvent(employeeId: string, companyId: string, leaveData: any) {
    const leaveTypeMap = {
      vacation: 'VACATION',
      sick: 'SICK_LEAVE',
      maternity: 'MATERNITY_LEAVE',
      paternity: 'PATERNITY_LEAVE',
    };

    const eventType = leaveTypeMap[leaveData.type as keyof typeof leaveTypeMap] || 'LEAVE_STARTED';

    return await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: eventType as any,
        title: `${leaveData.type.charAt(0).toUpperCase() + leaveData.type.slice(1)} Leave`,
        description: `${leaveData.days} days from ${format(new Date(leaveData.startDate), 'MMM d')} to ${format(new Date(leaveData.endDate), 'MMM d, yyyy')}`,
        category: 'LEAVE',
        eventData: {
          type: leaveData.type,
          startDate: leaveData.startDate,
          endDate: leaveData.endDate,
          days: leaveData.days,
          reason: leaveData.reason,
        },
        eventDate: new Date(leaveData.startDate),
        tags: ['leave', leaveData.type],
      },
    });
  }

  // Create timeline event for performance reviews
  static async createPerformanceReviewEvent(employeeId: string, companyId: string, reviewData: any) {
    return await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'PERFORMANCE_REVIEW',
        title: `Performance Review: ${reviewData.rating}`,
        description: reviewData.feedback || 'Performance evaluation completed',
        category: 'PERFORMANCE',
        eventData: {
          rating: reviewData.rating,
          feedback: reviewData.feedback,
          goals: reviewData.goals,
          reviewPeriod: reviewData.reviewPeriod,
          reviewer: reviewData.reviewerName,
        },
        eventDate: reviewData.reviewDate || new Date(),
        isImportant: true,
        tags: ['performance', 'review', reviewData.rating],
      },
    });
  }

  // Create timeline event for training completion
  static async createTrainingEvent(employeeId: string, companyId: string, trainingData: any) {
    return await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'TRAINING_COMPLETED',
        title: `Completed: ${trainingData.courseName}`,
        description: `${trainingData.hours} hours of training in ${trainingData.category}`,
        category: 'TRAINING',
        eventData: {
          courseName: trainingData.courseName,
          category: trainingData.category,
          hours: trainingData.hours,
          instructor: trainingData.instructor,
          certificate: trainingData.certificate,
        },
        eventDate: trainingData.completionDate || new Date(),
        tags: ['training', trainingData.category, 'learning'],
      },
    });
  }

  // Create timeline event for certifications
  static async createCertificationEvent(employeeId: string, companyId: string, certData: any) {
    return await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'CERTIFICATION_EARNED',
        title: `Earned: ${certData.certificationName}`,
        description: `${certData.issuingOrganization} certification ${certData.expiryDate ? `(expires ${format(new Date(certData.expiryDate), 'MMM yyyy')})` : '(no expiration)'}`,
        category: 'TRAINING',
        eventData: {
          certificationName: certData.certificationName,
          issuingOrganization: certData.issuingOrganization,
          issueDate: certData.issueDate,
          expiryDate: certData.expiryDate,
          credentialId: certData.credentialId,
        },
        eventDate: certData.issueDate || new Date(),
        isImportant: true,
        tags: ['certification', 'credential', certData.certificationName],
      },
    });
  }

  // Create timeline event for bonuses
  static async createBonusEvent(employeeId: string, companyId: string, bonusData: any) {
    return await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'BONUS',
        title: `${bonusData.type} Bonus`,
        description: `$${bonusData.amount.toLocaleString()} ${bonusData.type.toLowerCase()} bonus ${bonusData.reason ? `for ${bonusData.reason}` : ''}`,
        category: 'COMPENSATION',
        eventData: {
          type: bonusData.type,
          amount: bonusData.amount,
          reason: bonusData.reason,
          payoutDate: bonusData.payoutDate,
        },
        eventDate: bonusData.payoutDate || new Date(),
        tags: ['bonus', 'compensation', bonusData.type],
      },
    });
  }

  // Create timeline event for document uploads
  static async createDocumentEvent(employeeId: string, companyId: string, docData: any) {
    await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'DOCUMENT_UPLOADED',
        title: `Document Added: ${docData.documentName}`,
        description: `${docData.documentType} document uploaded and processed`,
        category: 'DOCUMENTS',
        eventData: {
          documentName: docData.documentName,
          documentType: docData.documentType,
          fileSize: docData.fileSize,
          uploadedBy: docData.uploadedBy,
        },
        eventDate: docData.uploadDate || new Date(),
        tags: ['document', docData.documentType],
      },
    });
  }

  // Create timeline event for profile updates
  static async createProfileUpdateEvent(employeeId: string, companyId: string, updateData: any) {
    return await prisma.employeeTimeline.create({
      data: {
        employeeId,
        companyId,
        eventType: 'PROFILE_UPDATED',
        title: 'Profile Information Updated',
        description: `Updated ${updateData.fields.join(', ')}`,
        category: 'ADMINISTRATIVE',
        eventData: {
          fields: updateData.fields,
          updatedBy: updateData.updatedBy,
        },
        eventDate: updateData.updateDate || new Date(),
        tags: ['profile', 'update', ...updateData.fields],
      },
    });
  }

  // Get recent timeline events for dashboard
  static async getRecentEvents(employeeId: string, companyId: string, limit = 10) {
    return await prisma.employeeTimeline.findMany({
      where: {
        employeeId,
        companyId,
        isVisible: true,
      },
      orderBy: {
        eventDate: 'desc',
      },
      take: limit,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  // Get timeline statistics
  static async getTimelineStats(employeeId: string, companyId: string) {
    const [totalEvents, categoryStats, recentActivity] = await Promise.all([
      prisma.employeeTimeline.count({
        where: { employeeId, companyId, isVisible: true },
      }),
      prisma.employeeTimeline.groupBy({
        by: ['category'],
        where: { employeeId, companyId, isVisible: true },
        _count: true,
      }),
      prisma.employeeTimeline.findMany({
        where: { employeeId, companyId, isVisible: true },
        orderBy: { eventDate: 'desc' },
        take: 5,
        select: {
          eventType: true,
          eventDate: true,
        },
      }),
    ]);

    return {
      totalEvents,
      categoryBreakdown: categoryStats,
      recentActivity,
    };
  }

  // Bulk create events from historical data
  static async backfillTimelineEvents(employeeId: string, companyId: string) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        leaveRequests: true,
        payrolls: true,
      },
    });

    if (!employee) return;

    const events = [];

    // Add hire event
    if (employee.hireDate) {
      events.push({
        employeeId,
        companyId,
        eventType: 'HIRED' as const,
        title: `Joined the company`,
        description: `Started as ${employee.position} in ${employee.department}`,
        category: 'EMPLOYMENT' as const,
        eventData: {
          position: employee.position,
          department: employee.department,
          salary: employee.salary,
        },
        eventDate: employee.hireDate,
        tags: ['onboarding', 'employment'],
      });
    }

    // Add leave events
    for (const leave of employee.leaveRequests) {
      events.push({
        employeeId,
        companyId,
        eventType: 'LEAVE_REQUESTED' as const,
        title: `${leave.type} Leave Requested`,
        description: `${leave.days} days requested`,
        category: 'LEAVE' as const,
        eventData: {
          type: leave.type,
          days: leave.days,
          status: leave.status,
        },
        eventDate: leave.startDate,
        tags: ['leave', leave.type],
      });
    }

    // Add payroll events (simplified)
    for (const payroll of employee.payrolls.slice(0, 12)) { // Last 12 payrolls
      events.push({
        employeeId,
        companyId,
        eventType: 'PAYROLL' as const, // This would need to be added to enum
        title: `Payroll Processed`,
        description: `Period: ${payroll.period}`,
        category: 'COMPENSATION' as const,
        eventData: {
          period: payroll.period,
          grossPay: payroll.grossPay,
          netPay: payroll.netPay,
        },
        eventDate: payroll.payDate,
        tags: ['payroll', 'compensation'],
      });
    }

    // Insert events in batches
    for (const event of events) {
      try {
        await prisma.employeeTimeline.upsert({
          where: {
            id: `${event.employeeId}-${event.eventType}-${event.eventDate.toISOString()}`,
          },
          update: event,
          create: {
            id: `${event.employeeId}-${event.eventType}-${event.eventDate.toISOString()}`,
            ...event,
          },
        });
      } catch (error) {
        console.warn('Failed to create timeline event:', error);
      }
    }

    return events.length;
  }
}
