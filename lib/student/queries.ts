import { prisma } from "@/lib/prisma";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface StudentAlertItem {
  id: string;
  message: string;
  createdAt: string;
}

export interface StudentActionItem {
  id: string;
  title: string;
  dueDate: string;
  done: boolean;
  interventionType: string;
}

export interface StudentSubjectRecord {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  period: string;
  attendancePct: number;
  lecturesHeld?: number | null;
  lecturesAttended?: number | null;
  internalMarks: number;
  maxMarks?: number | null;
  grade?: string | null;
  assignmentsSubmitted: number;
  assignmentsTotal: number;
}

export interface StudentMeeting {
  id: string;
  type: string;
  meetingDate: string;
  sharedNotes: string | null;
  mentorName: string;
  status: string;
}

export interface StudentViewerEntry {
  actorName: string;
  actorRole: string;
  action: string;
  createdAt: string;
}

// ─── Queries ─────────────────────────────────────────────────────────────────

/**
 * Home dashboard data: latest risk, 6-month history, subject records, unread alerts, action items.
 * ALWAYS pass the session user id — never accept it from a URL param.
 */
export async function getStudentHomeData(studentId: string) {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const [user, riskHistory, academicRecords, unreadAlerts, interventions] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: studentId },
        select: { id: true, name: true, email: true, department: true, mentorId: true },
      }),

      prisma.riskScore.findMany({
        where: { studentId, createdAt: { gte: sixMonthsAgo } },
        orderBy: { createdAt: "asc" },
        select: { score: true, level: true, reasons: true, createdAt: true },
      }),

      prisma.academicRecord.findMany({
        where: { studentId },
        orderBy: { period: "desc" },
        select: {
          subjectId: true,
          period: true,
          attendancePct: true,
          lecturesHeld: true,
          lecturesAttended: true,
          internalMarks: true,
          maxMarks: true,
          grade: true,
          assignmentsSubmitted: true,
          assignmentsTotal: true,
          subject: { select: { code: true, name: true } },
        },
      }),

      // Alerts sent TO the student (userId = studentId)
      prisma.alert.findMany({
        where: { userId: studentId, read: false },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, message: true, createdAt: true },
      }),

      // Open action items via student's own interventions — NEVER select notes
      prisma.intervention.findMany({
        where: { studentId },
        select: {
          id: true,
          type: true,
          actionItems: {
            where: { done: false },
            select: { id: true, title: true, dueDate: true, done: true },
          },
        },
      }),
    ]);

  const latestRisk = riskHistory.length > 0 ? riskHistory[riskHistory.length - 1] : null;

  // Latest record per subject
  const latestPerSubject = new Map<string, (typeof academicRecords)[number]>();
  for (const rec of academicRecords) {
    if (!latestPerSubject.has(rec.subjectId)) {
      latestPerSubject.set(rec.subjectId, rec);
    }
  }

  const subjectRecords: StudentSubjectRecord[] = [...latestPerSubject.values()].map((r) => ({
    subjectId: r.subjectId,
    subjectCode: r.subject.code,
    subjectName: r.subject.name,
    period: r.period,
    attendancePct: r.attendancePct,
    lecturesHeld: r.lecturesHeld,
    lecturesAttended: r.lecturesAttended,
    internalMarks: r.internalMarks,
    maxMarks: r.maxMarks,
    grade: r.grade,
    assignmentsSubmitted: r.assignmentsSubmitted,
    assignmentsTotal: r.assignmentsTotal,
  }));

  const alerts: StudentAlertItem[] = unreadAlerts.map((a) => ({
    id: a.id,
    message: a.message,
    createdAt: a.createdAt.toISOString(),
  }));

  const openActionItems: StudentActionItem[] = interventions.flatMap((iv) =>
    iv.actionItems.map((ai) => ({
      id: ai.id,
      title: ai.title,
      dueDate: ai.dueDate.toISOString(),
      done: ai.done,
      interventionType: iv.type,
    }))
  );

  return {
    user,
    latestRisk,
    riskHistory: riskHistory.map((r) => ({
      date: r.createdAt.toISOString().slice(0, 10),
      score: r.score,
      level: r.level,
    })),
    subjectRecords,
    alerts,
    openActionItems,
  };
}

/**
 * Upcoming meetings (meetingDate in the future) — sharedNotes only, NEVER notes.
 */
export async function getStudentMeetings(studentId: string): Promise<StudentMeeting[]> {
  const now = new Date();
  const meetings = await prisma.intervention.findMany({
    where: { studentId, meetingDate: { gte: now } },
    orderBy: { meetingDate: "asc" },
    select: {
      id: true,
      type: true,
      meetingDate: true,
      sharedNotes: true,
      status: true,
      mentor: { select: { name: true } },
      // Explicitly DO NOT select: notes
    },
  });

  return meetings.map((m) => ({
    id: m.id,
    type: m.type,
    meetingDate: m.meetingDate.toISOString(),
    sharedNotes: m.sharedNotes ?? null,
    mentorName: m.mentor.name,
    status: m.status,
  }));
}

/**
 * Data export — profile + records + risk scores + interventions (sharedNotes only).
 * NEVER includes Intervention.notes.
 */
export async function getStudentExportData(studentId: string) {
  const [profile, records, riskScores, interventions, enrollments] = await Promise.all([
    prisma.user.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        source: true,
        createdAt: true,
      },
    }),

    prisma.academicRecord.findMany({
      where: { studentId },
      orderBy: [{ period: "asc" }],
      select: {
        period: true,
        attendancePct: true,
        internalMarks: true,
        assignmentsSubmitted: true,
        assignmentsTotal: true,
        subject: { select: { code: true, name: true } },
      },
    }),

    prisma.riskScore.findMany({
      where: { studentId },
      orderBy: { createdAt: "asc" },
      select: { score: true, level: true, reasons: true, createdAt: true },
    }),

    // sharedNotes only — Intervention.notes is NEVER selected
    prisma.intervention.findMany({
      where: { studentId },
      orderBy: { createdAt: "asc" },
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
          select: { title: true, dueDate: true, done: true },
        },
      },
    }),

    prisma.enrollment.findMany({
      where: { studentId },
      select: {
        semester: true,
        subject: { select: { code: true, name: true } },
      },
    }),
  ]);

  return { profile, records, riskScores, interventions, enrollments };
}

/**
 * Who viewed my data — from AuditLog.
 */
export async function getStudentViewers(studentId: string): Promise<StudentViewerEntry[]> {
  const logs = await prisma.auditLog.findMany({
    where: {
      entity: "User",
      entityId: studentId,
      action: {
        in: [
          "STUDENT_360_VIEWED",
          "STUDENT_PROFILE_VIEW",
          "STUDENT_DATA_EXPORT",
          "STUDENT_REPORT_DOWNLOAD",
        ],
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      action: true,
      createdAt: true,
      actor: { select: { name: true, role: true } },
    },
  });

  return logs.map((l) => ({
    actorName: l.actor.name,
    actorRole: l.actor.role,
    action: l.action,
    createdAt: l.createdAt.toISOString(),
  }));
}

/**
 * All subject records for a student (for the subjects page).
 */
export async function getStudentSubjectRecords(studentId: string) {
  const records = await prisma.academicRecord.findMany({
    where: { studentId },
    orderBy: [{ period: "desc" }, { subjectId: "asc" }],
    select: {
      subjectId: true,
      period: true,
      attendancePct: true,
      lecturesHeld: true,
      lecturesAttended: true,
      internalMarks: true,
      maxMarks: true,
      grade: true,
      assignmentsSubmitted: true,
      assignmentsTotal: true,
      subject: { select: { code: true, name: true } },
    },
  });

  // Latest per subject for calculator pre-fill
  const latestPerSubject = new Map<string, (typeof records)[number]>();
  for (const rec of records) {
    if (!latestPerSubject.has(rec.subjectId)) {
      latestPerSubject.set(rec.subjectId, rec);
    }
  }

  return {
    allRecords: records,
    latestPerSubject: [...latestPerSubject.values()],
  };
}

/**
 * All action items for a student (open + closed).
 */
export async function getStudentAllActionItems(studentId: string) {
  const interventions = await prisma.intervention.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      status: true,
      actionItems: {
        orderBy: { dueDate: "asc" },
        select: { id: true, title: true, dueDate: true, done: true },
      },
    },
  });

  return interventions;
}

export interface StudentAssignedTaskItem {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  subjectCode: string | null;
  subjectName: string | null;
  assignedByName: string;
  assignedByRole: string;
}

export interface StudentSharedNoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  subjectCode: string | null;
  subjectName: string | null;
  authorName: string;
  authorRole: string;
}

/**
 * Assigned StudentTasks and FacultyNotes explicitly shared with this student.
 * Strictly filters FacultyNote to visibility === "SHARED_WITH_STUDENT".
 */
export async function getStudentTasksAndSharedNotes(studentId: string): Promise<{
  tasks: StudentAssignedTaskItem[];
  sharedNotes: StudentSharedNoteItem[];
}> {
  const [tasks, notes] = await Promise.all([
    prisma.studentTask.findMany({
      where: { studentId },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      select: {
        id: true,
        title: true,
        description: true,
        dueDate: true,
        status: true,
        subject: { select: { code: true, name: true } },
        assignedBy: { select: { name: true, role: true } },
      },
    }),
    prisma.facultyNote.findMany({
      where: { studentId, visibility: "SHARED_WITH_STUDENT" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        visibility: true,
        createdAt: true,
        subject: { select: { code: true, name: true } },
        author: { select: { name: true, role: true } },
      },
    }),
  ]);

  const sharedNotes = notes
    .filter((n) => n.visibility === "SHARED_WITH_STUDENT")
    .map((n) => ({
      id: n.id,
      title: n.title,
      content: n.content,
      createdAt: n.createdAt.toISOString(),
      subjectCode: n.subject?.code ?? null,
      subjectName: n.subject?.name ?? null,
      authorName: n.author.name,
      authorRole: n.author.role,
    }));

  return {
    tasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      dueDate: t.dueDate.toISOString(),
      status: t.status,
      subjectCode: t.subject?.code ?? null,
      subjectName: t.subject?.name ?? null,
      assignedByName: t.assignedBy.name,
      assignedByRole: t.assignedBy.role,
    })),
    sharedNotes,
  };
}
