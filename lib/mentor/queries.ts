import type {
  InterventionOutcome,
  InterventionStatus,
  ResidenceType,
  RiskLevel,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertCanViewStudent, type SessionUser } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { computeOverallAttendance } from "@/lib/attendance";
import {
  hasNoRecentContact,
  isFollowUpOverdue,
  isRiskRising,
} from "@/lib/mentor/flags";

export interface MentorAlertItem {
  id: string;
  studentId: string;
  studentName: string;
  message: string;
  createdAt: string;
}

export async function getMentorUnreadAlerts(
  mentorId: string
): Promise<MentorAlertItem[]> {
  const alerts = await prisma.alert.findMany({
    where: { userId: mentorId, read: false },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      studentId: true,
      message: true,
      createdAt: true,
      student: { select: { name: true } },
    },
  });

  return alerts.map((a) => ({
    id: a.id,
    studentId: a.studentId,
    studentName: a.student.name,
    message: a.message,
    createdAt: a.createdAt.toISOString(),
  }));
}

export async function getMentorTodayData(mentorId: string) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  );

  const [students, unreadAlerts, overdueFollowUps, meetingsToday] =
    await Promise.all([
      prisma.user.findMany({
        where: { role: "STUDENT", active: true, mentorId },
        select: {
          id: true,
          name: true,
          email: true,
          department: true,
          riskScores: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { score: true, level: true, reasons: true },
          },
          studentInterventions: {
            orderBy: { meetingDate: "desc" },
            take: 1,
            select: { meetingDate: true },
          },
        },
      }),
      getMentorUnreadAlerts(mentorId),
      prisma.intervention.findMany({
        where: {
          mentorId,
          status: { not: "RESOLVED" },
          followUpDate: { lt: startOfToday },
        },
        orderBy: { followUpDate: "asc" },
        take: 20,
        select: {
          id: true,
          type: true,
          followUpDate: true,
          student: { select: { id: true, name: true } },
        },
      }),
      prisma.intervention.findMany({
        where: {
          mentorId,
          meetingDate: { gte: startOfToday, lte: endOfToday },
        },
        orderBy: { meetingDate: "asc" },
        take: 20,
        select: {
          id: true,
          type: true,
          meetingDate: true,
          status: true,
          student: { select: { id: true, name: true } },
        },
      }),
    ]);

  let highCount = 0;
  let mediumCount = 0;
  let lowCount = 0;

  const needsAttention: Array<{
    id: string;
    name: string;
    department: string | null;
    score: number;
    topReason: string;
    lastContact: Date | null;
  }> = [];

  for (const s of students) {
    const latest = s.riskScores[0];
    if (latest?.level === "HIGH") {
      highCount++;
      const lastContact = s.studentInterventions[0]?.meetingDate ?? null;
      if (hasNoRecentContact(lastContact)) {
        const reasons = Array.isArray(latest.reasons)
          ? (latest.reasons as string[])
          : [];
        needsAttention.push({
          id: s.id,
          name: s.name,
          department: s.department,
          score: latest.score,
          topReason: reasons[0] ?? "High risk threshold exceeded",
          lastContact,
        });
      }
    } else if (latest?.level === "MEDIUM") {
      mediumCount++;
    } else if (latest?.level === "LOW") {
      lowCount++;
    }
  }

  needsAttention.sort((a, b) => b.score - a.score);

  return {
    totalStudents: students.length,
    highCount,
    mediumCount,
    lowCount,
    unreadAlerts,
    needsAttention,
    overdueFollowUps,
    meetingsToday,
  };
}

export interface MentorQueueRow {
  id: string;
  name: string;
  email: string;
  department: string | null;
  semester: string | null;
  regNo: string | null;
  cgpa: number | null;
  residenceType: ResidenceType;
  hostelName: string | null;
  overallAttendancePct: number | null;
  attendanceExact: boolean;
  totalLecturesAttended: number;
  totalLecturesHeld: number;
  activeDisciplineCount: number;
  activeUmcCount: number;
  score: number | null;
  level: RiskLevel | null;
  topReason: string;
  lastContact: Date | null;
  noContact7Days: boolean;
  riskRising: boolean;
  followUpOverdue: boolean;
}

export async function getMentorStudentsQueue(params: {
  mentorId: string;
  search?: string;
  riskLevel?: RiskLevel | "";
  page?: number;
}): Promise<{ rows: MentorQueueRow[]; total: number }> {
  const { mentorId, search, riskLevel, page = 1 } = params;
  const pageSize = 20;

  const students = await prisma.user.findMany({
    where: {
      role: "STUDENT",
      active: true,
      mentorId,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              {
                studentProfile: {
                  is: { regNo: { contains: search, mode: "insensitive" } },
                },
              },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      department: true,
      studentProfile: {
        select: {
          regNo: true,
          cgpa: true,
          residenceType: true,
          hostelName: true,
        },
      },
      academicRecords: {
        select: {
          subjectId: true,
          period: true,
          lecturesHeld: true,
          lecturesAttended: true,
          attendancePct: true,
        },
      },
      disciplineRecords: {
        where: { status: { in: ["ACTIVE", "UNDER_REVIEW"] } },
        select: { category: true },
      },
      enrollments: {
        orderBy: { semester: "desc" },
        take: 1,
        select: { semester: true },
      },
      riskScores: {
        orderBy: { createdAt: "desc" },
        take: 2,
        select: { score: true, level: true, reasons: true },
      },
      studentInterventions: {
        orderBy: { meetingDate: "desc" },
        take: 5,
        select: { meetingDate: true, followUpDate: true, status: true },
      },
    },
  });

  const mapped: MentorQueueRow[] = students.map((s) => {
    const latest = s.riskScores[0];
    const reasons = Array.isArray(latest?.reasons)
      ? (latest.reasons as string[])
      : [];
    const lastContact = s.studentInterventions[0]?.meetingDate ?? null;
    const attendance = computeOverallAttendance(s.academicRecords);
    const activeUmcCount = s.disciplineRecords.filter(
      (d) => d.category === "UMC"
    ).length;

    return {
      id: s.id,
      name: s.name,
      email: s.email,
      department: s.department,
      semester: s.enrollments[0]?.semester ?? null,
      regNo: s.studentProfile?.regNo ?? null,
      cgpa: s.studentProfile?.cgpa ?? null,
      residenceType: s.studentProfile?.residenceType ?? "DAY_SCHOLAR",
      hostelName: s.studentProfile?.hostelName ?? null,
      overallAttendancePct:
        attendance.totalSubjects > 0 ? attendance.overallAttendancePct : null,
      attendanceExact: attendance.isExact,
      totalLecturesAttended: attendance.totalLecturesAttended,
      totalLecturesHeld: attendance.totalLecturesHeld,
      activeDisciplineCount: s.disciplineRecords.length,
      activeUmcCount,
      score: latest?.score ?? null,
      level: latest?.level ?? null,
      topReason: reasons[0] ?? "No risk score yet",
      lastContact,
      noContact7Days: hasNoRecentContact(lastContact),
      riskRising: isRiskRising(s.riskScores),
      followUpOverdue: s.studentInterventions.some((iv) =>
        isFollowUpOverdue(iv.followUpDate, iv.status)
      ),
    };
  });

  const filtered = riskLevel
    ? mapped.filter((r) => r.level === riskLevel)
    : mapped;

  filtered.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  const start = (page - 1) * pageSize;
  return {
    total: filtered.length,
    rows: filtered.slice(start, start + pageSize),
  };
}

export async function getStudent360Data(
  actor: SessionUser,
  studentId: string
) {
  await assertCanViewStudent(actor, studentId);

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      name: true,
      email: true,
      department: true,
      source: true,
      enrollments: {
        orderBy: { semester: "desc" },
        take: 1,
        select: { semester: true },
      },
      riskScores: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          score: true,
          level: true,
          reasons: true,
          createdAt: true,
        },
      },
      academicRecords: {
        orderBy: { period: "asc" },
        select: {
          id: true,
          period: true,
          attendancePct: true,
          internalMarks: true,
          assignmentsSubmitted: true,
          assignmentsTotal: true,
          subject: { select: { id: true, code: true, name: true } },
        },
      },
      studentInterventions: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          meetingDate: true,
          notes: true,
          sharedNotes: true,
          status: true,
          outcome: true,
          followUpDate: true,
          baselineRisk: true,
          createdAt: true,
          mentor: { select: { id: true, name: true } },
          actionItems: {
            orderBy: { dueDate: "asc" },
            select: { id: true, title: true, dueDate: true, done: true },
          },
          escalations: {
            orderBy: { createdAt: "desc" },
            select: { id: true, toRole: true, status: true, createdAt: true },
          },
        },
      },
    },
  });

  if (!student) return null;

  await logAudit({
    actorId: actor.id,
    action: "STUDENT_360_VIEWED",
    entity: "User",
    entityId: studentId,
    metadata: { role: actor.role },
  });

  return student;
}

export async function getMentorInterventions(params: {
  mentorId: string;
  status?: InterventionStatus | "";
  type?: string;
  outcome?: InterventionOutcome | "";
}) {
  return prisma.intervention.findMany({
    where: {
      mentorId: params.mentorId,
      ...(params.status ? { status: params.status } : {}),
      ...(params.type ? { type: params.type } : {}),
      ...(params.outcome ? { outcome: params.outcome } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      type: true,
      meetingDate: true,
      status: true,
      outcome: true,
      followUpDate: true,
      baselineRisk: true,
      student: { select: { id: true, name: true, department: true } },
      actionItems: { select: { id: true, done: true } },
    },
  });
}

/**
 * Student-facing query: NEVER selects private `notes`.
 */
export async function getStudentVisibleInterventions(studentId: string) {
  return prisma.intervention.findMany({
    where: { studentId },
    orderBy: { meetingDate: "desc" },
    select: {
      id: true,
      type: true,
      meetingDate: true,
      sharedNotes: true,
      status: true,
      outcome: true,
      followUpDate: true,
      createdAt: true,
      mentor: { select: { name: true } },
      actionItems: {
        orderBy: { dueDate: "asc" },
        select: { id: true, title: true, dueDate: true, done: true },
      },
    },
  });
}
