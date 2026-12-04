import type { CondonationStatus, RiskLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  assertCanViewStudent,
  PermissionError,
  type SessionUser,
} from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { computeOverallAttendance } from "@/lib/attendance";
import { resolveExamTerm } from "@/lib/admit-card";
import { getOrCreateRiskSettings } from "@/lib/risk/service";
import {
  computeAttendanceHeatmap,
  computeMonthOverMonthCounts,
  daysSinceDate,
  isUnattended14Days,
} from "@/lib/hod/calculations";

function requireDepartment(user: SessionUser): string {
  if (!user.department) {
    throw new PermissionError("HOD account has no department assigned", 403);
  }
  return user.department;
}

export async function getHodOverviewData(user: SessionUser) {
  const department = requireDepartment(user);
  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const students = await prisma.user.findMany({
    where: { role: "STUDENT", active: true, department },
    select: {
      id: true,
      riskScores: {
        orderBy: { createdAt: "desc" },
        select: { level: true, createdAt: true },
      },
    },
  });

  const monthOverMonth = computeMonthOverMonthCounts(students, startOfThisMonth);

  // 6-month trend of High-risk count (latest RiskScore per student as of end of each month)
  const monthlyHighTrend: Array<{ month: string; highCount: number }> = [];
  for (let offset = 5; offset >= 0; offset--) {
    const targetMonthStart = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const cutoff =
      offset === 0
        ? now
        : new Date(now.getFullYear(), now.getMonth() - offset + 1, 0, 23, 59, 59, 999);
    const label = `${targetMonthStart.getFullYear()}-${String(
      targetMonthStart.getMonth() + 1
    ).padStart(2, "0")}`;

    let highCount = 0;
    for (const s of students) {
      const latestAtCutoff = s.riskScores.find(
        (rs) => rs.createdAt.getTime() <= cutoff.getTime()
      );
      if (latestAtCutoff?.level === "HIGH") {
        highCount += 1;
      }
    }
    monthlyHighTrend.push({ month: label, highCount });
  }

  return {
    department,
    monthOverMonth,
    monthlyHighTrend,
  };
}

export async function getHodHeatmapData(user: SessionUser) {
  const department = requireDepartment(user);
  const settings = await getOrCreateRiskSettings();
  const attendanceLimit = settings.limits.attendancePct;

  const [enrollments, records] = await Promise.all([
    prisma.enrollment.findMany({
      where: {
        student: { role: "STUDENT", active: true, department },
      },
      select: {
        semester: true,
        student: { select: { id: true, name: true } },
        subject: { select: { id: true, code: true, name: true } },
      },
    }),
    prisma.academicRecord.findMany({
      where: {
        student: { role: "STUDENT", active: true, department },
      },
      orderBy: { period: "desc" },
      select: {
        studentId: true,
        subjectId: true,
        attendancePct: true,
      },
    }),
  ]);

  const latestAttendance = new Map<string, number>();
  for (const r of records) {
    const key = `${r.studentId}::${r.subjectId}`;
    if (!latestAttendance.has(key)) {
      latestAttendance.set(key, r.attendancePct);
    }
  }

  const heatmap = computeAttendanceHeatmap(
    enrollments.map((e) => ({
      semester: e.semester,
      studentId: e.student.id,
      studentName: e.student.name,
      subjectId: e.subject.id,
      subjectCode: e.subject.code,
      subjectName: e.subject.name,
    })),
    latestAttendance,
    attendanceLimit
  );

  await logAudit({
    actorId: user.id,
    action: "HOD_HEATMAP_VIEWED",
    entity: "Department",
    entityId: department,
    metadata: { attendanceLimit, cellCount: Object.keys(heatmap.cells).length },
  });

  return { department, attendanceLimit, heatmap };
}

export interface MentorWorkloadRow {
  mentorId: string;
  mentorName: string;
  mentorEmail: string;
  assignedStudents: number;
  highRiskCount: number;
  openInterventions: number;
  unattended14DaysCount: number;
}

export async function getHodMentorWorkload(user: SessionUser): Promise<{
  department: string;
  rows: MentorWorkloadRow[];
}> {
  const department = requireDepartment(user);
  const now = new Date();

  const [mentors, students, openInterventions] = await Promise.all([
    prisma.user.findMany({
      where: { role: "MENTOR", active: true, department },
      select: { id: true, name: true, email: true },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT", active: true, department, mentorId: { not: null } },
      select: {
        id: true,
        mentorId: true,
        riskScores: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { level: true },
        },
        studentInterventions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true },
        },
      },
    }),
    prisma.intervention.findMany({
      where: {
        status: { in: ["OPEN", "IN_PROGRESS"] },
        mentor: { role: "MENTOR", department },
      },
      select: { mentorId: true },
    }),
  ]);

  const openCountByMentor = new Map<string, number>();
  for (const iv of openInterventions) {
    openCountByMentor.set(iv.mentorId, (openCountByMentor.get(iv.mentorId) ?? 0) + 1);
  }

  const statsByMentor = new Map<
    string,
    { assigned: number; high: number; unattended: number }
  >();

  for (const s of students) {
    if (!s.mentorId) continue;
    const entry = statsByMentor.get(s.mentorId) ?? {
      assigned: 0,
      high: 0,
      unattended: 0,
    };
    entry.assigned += 1;
    const latestLevel = s.riskScores[0]?.level ?? null;
    if (latestLevel === "HIGH") {
      entry.high += 1;
    }
    if (isUnattended14Days(latestLevel, s.studentInterventions[0]?.createdAt ?? null, now)) {
      entry.unattended += 1;
    }
    statsByMentor.set(s.mentorId, entry);
  }

  const rows: MentorWorkloadRow[] = mentors.map((m) => {
    const st = statsByMentor.get(m.id) ?? { assigned: 0, high: 0, unattended: 0 };
    return {
      mentorId: m.id,
      mentorName: m.name,
      mentorEmail: m.email,
      assignedStudents: st.assigned,
      highRiskCount: st.high,
      openInterventions: openCountByMentor.get(m.id) ?? 0,
      unattended14DaysCount: st.unattended,
    };
  });

  rows.sort(
    (a, b) =>
      b.unattended14DaysCount - a.unattended14DaysCount ||
      b.highRiskCount - a.highRiskCount
  );

  return { department, rows };
}

export interface UnattendedCaseRow {
  studentId: string;
  studentName: string;
  studentEmail: string;
  mentorId: string | null;
  mentorName: string | null;
  riskScore: number;
  topReason: string;
  daysSinceLastAction: number | null;
  lastInterventionDate: string | null;
}

export async function getHodUnattendedCases(user: SessionUser): Promise<{
  department: string;
  cases: UnattendedCaseRow[];
}> {
  const department = requireDepartment(user);
  const now = new Date();

  const students = await prisma.user.findMany({
    where: { role: "STUDENT", active: true, department },
    select: {
      id: true,
      name: true,
      email: true,
      mentor: { select: { id: true, name: true } },
      riskScores: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { score: true, level: true, reasons: true },
      },
      studentInterventions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { createdAt: true },
      },
    },
  });

  const cases: UnattendedCaseRow[] = [];
  for (const s of students) {
    const latestRisk = s.riskScores[0];
    const latestIv = s.studentInterventions[0] ?? null;
    if (!isUnattended14Days(latestRisk?.level ?? null, latestIv?.createdAt ?? null, now)) {
      continue;
    }

    const reasons = Array.isArray(latestRisk?.reasons)
      ? (latestRisk.reasons as string[])
      : [];

    cases.push({
      studentId: s.id,
      studentName: s.name,
      studentEmail: s.email,
      mentorId: s.mentor?.id ?? null,
      mentorName: s.mentor?.name ?? null,
      riskScore: latestRisk?.score ?? 0,
      topReason: reasons[0] ?? "High risk score",
      daysSinceLastAction: daysSinceDate(latestIv?.createdAt ?? null, now),
      lastInterventionDate: latestIv ? latestIv.createdAt.toISOString() : null,
    });
  }

  cases.sort((a, b) => b.riskScore - a.riskScore);

  await logAudit({
    actorId: user.id,
    action: "HOD_UNATTENDED_VIEWED",
    entity: "Department",
    entityId: department,
    metadata: { count: cases.length },
  });

  return { department, cases };
}

export async function getHodStudentDetail(user: SessionUser, studentId: string) {
  await assertCanViewStudent(user, studentId);

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      department: true,
      mentor: { select: { id: true, name: true, email: true } },
      riskScores: {
        orderBy: { createdAt: "asc" },
        select: { id: true, score: true, level: true, reasons: true, createdAt: true },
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

  if (!student || student.role !== "STUDENT") {
    return null;
  }

  await logAudit({
    actorId: user.id,
    action: "STUDENT_360_VIEWED",
    entity: "User",
    entityId: studentId,
    metadata: { viewedByRole: user.role, department: student.department },
  });

  return student;
}

export async function getHodEscalations(user: SessionUser, statusFilter?: string) {
  const department = requireDepartment(user);

  const whereStatus =
    statusFilter && ["PENDING", "ACKNOWLEDGED", "RESOLVED"].includes(statusFilter)
      ? statusFilter
      : undefined;

  const escalations = await prisma.escalation.findMany({
    where: {
      toRole: "HOD",
      ...(whereStatus ? { status: whereStatus } : {}),
      intervention: {
        student: { department },
      },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      createdAt: true,
      from: { select: { id: true, name: true, email: true } },
      intervention: {
        select: {
          id: true,
          type: true,
          status: true,
          outcome: true,
          meetingDate: true,
          notes: true,
          sharedNotes: true,
          mentorId: true,
          student: { select: { id: true, name: true, email: true, department: true } },
        },
      },
    },
  });

  await logAudit({
    actorId: user.id,
    action: "HOD_ESCALATIONS_VIEWED",
    entity: "Department",
    entityId: department,
    metadata: { statusFilter: whereStatus ?? "ALL", count: escalations.length },
  });

  return { department, escalations };
}

export interface WeakSubjectSummary {
  subjectCode: string;
  subjectName: string;
  totalStudents: number;
  belowAttendanceCount: number;
  belowAttendancePct: number;
}

export interface HodReportData {
  department: string;
  monthLabel: string;
  riskCounts: { totalStudents: number; high: number; medium: number; low: number };
  delta: { high: number; medium: number; low: number };
  topWeakSubjects: WeakSubjectSummary[];
  mentorWorkload: MentorWorkloadRow[];
  unattendedCasesCount: number;
}

export async function getHodReportData(user: SessionUser): Promise<HodReportData> {
  const department = requireDepartment(user);
  const now = new Date();
  const monthLabel = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [overview, workload, unattended, settings, records] = await Promise.all([
    getHodOverviewData(user),
    getHodMentorWorkload(user),
    getHodUnattendedCases(user),
    getOrCreateRiskSettings(),
    prisma.academicRecord.findMany({
      where: { student: { role: "STUDENT", active: true, department } },
      orderBy: { period: "desc" },
      select: {
        studentId: true,
        subjectId: true,
        attendancePct: true,
        subject: { select: { code: true, name: true } },
      },
    }),
  ]);

  const attendanceLimit = settings.limits.attendancePct;
  const latestByStudentSubject = new Map<
    string,
    { subjectId: string; code: string; name: string; attendancePct: number }
  >();

  for (const r of records) {
    const key = `${r.studentId}::${r.subjectId}`;
    if (!latestByStudentSubject.has(key)) {
      latestByStudentSubject.set(key, {
        subjectId: r.subjectId,
        code: r.subject.code,
        name: r.subject.name,
        attendancePct: r.attendancePct,
      });
    }
  }

  const bySubject = new Map<
    string,
    { code: string; name: string; total: number; below: number }
  >();

  for (const entry of latestByStudentSubject.values()) {
    const cur = bySubject.get(entry.subjectId) ?? {
      code: entry.code,
      name: entry.name,
      total: 0,
      below: 0,
    };
    cur.total += 1;
    if (entry.attendancePct < attendanceLimit) cur.below += 1;
    bySubject.set(entry.subjectId, cur);
  }

  const topWeakSubjects: WeakSubjectSummary[] = [...bySubject.values()]
    .map((s) => ({
      subjectCode: s.code,
      subjectName: s.name,
      totalStudents: s.total,
      belowAttendanceCount: s.below,
      belowAttendancePct: s.total > 0 ? Math.round((s.below / s.total) * 100) : 0,
    }))
    .sort((a, b) => b.belowAttendancePct - a.belowAttendancePct)
    .slice(0, 5);

  return {
    department,
    monthLabel,
    riskCounts: overview.monthOverMonth.current,
    delta: overview.monthOverMonth.delta,
    topWeakSubjects,
    mentorWorkload: workload.rows,
    unattendedCasesCount: unattended.cases.length,
  };
}

export async function getHodDisciplineData(user: SessionUser) {
  const department = requireDepartment(user);

  const [records, students] = await Promise.all([
    prisma.disciplineRecord.findMany({
      where: {
        student: { role: "STUDENT", active: true, department },
      },
      orderBy: { incidentDate: "desc" },
      select: {
        id: true,
        studentId: true,
        reportedById: true,
        category: true,
        severity: true,
        status: true,
        title: true,
        description: true,
        actionTaken: true,
        incidentDate: true,
        createdAt: true,
        student: {
          select: {
            id: true,
            name: true,
            department: true,
            studentProfile: { select: { regNo: true, section: true } },
          },
        },
        reportedBy: {
          select: { id: true, name: true, role: true },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT", active: true, department },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        department: true,
        studentProfile: { select: { regNo: true, section: true } },
      },
    }),
  ]);

  return {
    department,
    records: records.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      studentName: r.student.name,
      studentDepartment: r.student.department,
      studentRegNo: r.student.studentProfile?.regNo ?? null,
      studentSection: r.student.studentProfile?.section ?? null,
      reportedById: r.reportedById,
      reportedByName: r.reportedBy.name,
      reportedByRole: r.reportedBy.role,
      category: r.category,
      severity: r.severity,
      status: r.status,
      title: r.title,
      description: r.description,
      actionTaken: r.actionTaken,
      incidentDate: r.incidentDate.toISOString(),
      createdAt: r.createdAt.toISOString(),
    })),
    students: students.map((s) => ({
      id: s.id,
      name: s.name,
      department: s.department,
      regNo: s.studentProfile?.regNo ?? null,
      section: s.studentProfile?.section ?? null,
    })),
  };
}

export interface HodCondonationRow {
  studentId: string;
  studentName: string;
  studentEmail: string;
  regNo: string | null;
  section: string | null;
  term: string;
  overallAttendancePct: number;
  activeUmcCount: number;
  condonationId: string | null;
  condonationStatus: CondonationStatus | null;
  reason: string | null;
  reviewRemarks: string | null;
  reviewedAt: string | null;
  isDetainedCritical: boolean;
}

export async function getHodCondonationDeskData(user: SessionUser): Promise<{
  department: string;
  metrics: {
    totalDefaulters: number;
    pendingRequests: number;
    detainedCount: number;
    approvedCount: number;
  };
  rows: HodCondonationRow[];
}> {
  const department = requireDepartment(user);

  const students = await prisma.user.findMany({
    where: { role: "STUDENT", active: true, department },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      studentProfile: {
        select: {
          regNo: true,
          section: true,
          currentSemester: true,
          admitCardCondonations: {
            orderBy: { updatedAt: "desc" },
            take: 1,
            select: {
              id: true,
              term: true,
              status: true,
              reason: true,
              reviewRemarks: true,
              reviewedAt: true,
            },
          },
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
        where: {
          category: "UMC",
          status: { in: ["ACTIVE", "UNDER_REVIEW"] },
        },
        select: { id: true },
      },
    },
  });

  const rows: HodCondonationRow[] = [];
  let totalDefaulters = 0;
  let pendingRequests = 0;
  let detainedCount = 0;
  let approvedCount = 0;

  for (const s of students) {
    const overall = computeOverallAttendance(s.academicRecords, 75);
    const pct = overall.totalSubjects > 0 ? overall.overallAttendancePct : 0;
    const latestCond = s.studentProfile?.admitCardCondonations[0] ?? null;
    const activeUmcCount = s.disciplineRecords.length;
    const isDefaulter = overall.totalSubjects > 0 && pct < 75;

    if (isDefaulter) {
      totalDefaulters += 1;
    }

    const isDetainedCritical =
      (overall.totalSubjects > 0 && pct < 65) ||
      activeUmcCount > 0 ||
      latestCond?.status === "REJECTED";

    if (latestCond?.status === "APPROVED") {
      approvedCount += 1;
    } else if (isDetainedCritical && (isDefaulter || activeUmcCount > 0 || latestCond?.status === "REJECTED")) {
      detainedCount += 1;
    } else if (pct >= 65 && pct < 75) {
      pendingRequests += 1;
    }

    if (isDefaulter || latestCond || activeUmcCount > 0) {
      rows.push({
        studentId: s.id,
        studentName: s.name,
        studentEmail: s.email,
        regNo: s.studentProfile?.regNo ?? null,
        section: s.studentProfile?.section ?? null,
        term:
          latestCond?.term ??
          resolveExamTerm(s.studentProfile?.currentSemester),
        overallAttendancePct: pct,
        activeUmcCount,
        condonationId: latestCond?.id ?? null,
        condonationStatus: latestCond?.status ?? null,
        reason: latestCond?.reason ?? null,
        reviewRemarks: latestCond?.reviewRemarks ?? null,
        reviewedAt: latestCond?.reviewedAt
          ? latestCond.reviewedAt.toISOString()
          : null,
        isDetainedCritical,
      });
    }
  }

  rows.sort((a, b) => a.overallAttendancePct - b.overallAttendancePct);

  return {
    department,
    metrics: {
      totalDefaulters,
      pendingRequests,
      detainedCount,
      approvedCount,
    },
    rows,
  };
}
