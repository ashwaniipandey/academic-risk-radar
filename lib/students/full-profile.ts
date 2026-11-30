import type {
  DataSource,
  DisciplineCategory,
  DisciplineSeverity,
  DisciplineStatus,
  NoteVisibility,
  ResidenceType,
  RiskLevel,
  Role,
  TaskStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertCanViewStudent, type SessionUser } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getOrCreateRiskSettings } from "@/lib/risk/service";
import { filterNotesForRole } from "@/lib/students/note-visibility";
export { filterNotesForRole };
import {
  computeOverallAttendance,
  type OverallAttendanceSummary,
} from "@/lib/attendance";

export interface StudentFullProfileNote {
  id: string;
  title: string;
  content: string;
  visibility: NoteVisibility;
  authorId: string;
  authorName: string;
  authorRole: Role;
  subjectCode: string | null;
  subjectName: string | null;
  createdAt: string;
}

export interface StudentFullProfile {
  student: {
    id: string;
    name: string;
    email: string;
    department: string | null;
    active: boolean;
    source: DataSource;
    createdAt: string;
    mentor: { id: string; name: string; email: string } | null;
  };
  studentProfile: {
    regNo: string | null;
    section: string | null;
    batch: string | null;
    currentSemester: string | null;
    cgpa: number | null;
    residenceType: ResidenceType;
    hostelName: string | null;
    roomNumber: string | null;
    phone: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
    updatedAt: string;
  } | null;
  semesterResults: Array<{
    id: string;
    semester: string;
    tgpa: number;
    creditsEarned: number | null;
    backlogs: number;
    source: DataSource;
  }>;
  enrollments: Array<{
    id: string;
    semester: string;
    subjectId: string;
    subjectCode: string;
    subjectName: string;
  }>;
  academicRecords: Array<{
    id: string;
    subjectId: string;
    subjectCode: string;
    subjectName: string;
    period: string;
    attendancePct: number;
    lecturesHeld: number | null;
    lecturesAttended: number | null;
    internalMarks: number;
    maxMarks: number;
    grade: string | null;
    assignmentsSubmitted: number;
    assignmentsTotal: number;
  }>;
  riskHistory: Array<{
    id: string;
    score: number;
    level: RiskLevel;
    reasons: string[];
    modelVersion: string;
    createdAt: string;
  }>;
  latestRisk: {
    id: string;
    score: number;
    level: RiskLevel;
    reasons: string[];
    modelVersion: string;
    createdAt: string;
  } | null;
  targetAttendancePct: number;
  passMarksPct: number;
  overallAttendance: OverallAttendanceSummary;
  disciplineRecords: Array<{
    id: string;
    category: DisciplineCategory;
    severity: DisciplineSeverity;
    title: string;
    description: string;
    actionTaken: string | null;
    status: DisciplineStatus;
    incidentDate: string;
    createdAt: string;
    reportedById: string;
    reportedByName: string;
    reportedByRole: Role;
  }>;
  studentTasks: Array<{
    id: string;
    title: string;
    description: string | null;
    dueDate: string;
    status: TaskStatus;
    assignedById: string;
    assignedByName: string;
    assignedByRole: Role;
    subjectCode: string | null;
    subjectName: string | null;
  }>;
  facultyNotes: StudentFullProfileNote[];
}

export async function getStudentFullProfile(
  actor: SessionUser,
  studentId: string,
  options?: { skipAudit?: boolean }
): Promise<StudentFullProfile | null> {
  await assertCanViewStudent(actor, studentId);

  const noteWhere =
    actor.role === "STUDENT"
      ? { studentId, visibility: "SHARED_WITH_STUDENT" as NoteVisibility }
      : actor.role === "TEACHER"
        ? {
            studentId,
            OR: [
              {
                visibility: {
                  in: ["FACULTY_ONLY", "SHARED_WITH_STUDENT"] as NoteVisibility[],
                },
              },
              { authorId: actor.id },
            ],
          }
        : { studentId };

  const [
    userRow,
    semesterResults,
    enrollments,
    academicRecords,
    latestRiskRows,
    disciplineRecords,
    studentTasks,
    rawFacultyNotes,
    settings,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        active: true,
        source: true,
        createdAt: true,
        mentor: { select: { id: true, name: true, email: true } },
        studentProfile: {
          select: {
            regNo: true,
            section: true,
            batch: true,
            currentSemester: true,
            cgpa: true,
            residenceType: true,
            hostelName: true,
            roomNumber: true,
            phone: true,
            guardianName: true,
            guardianPhone: true,
            updatedAt: true,
          },
        },
      },
    }),

    prisma.semesterResult.findMany({
      where: { studentId },
      orderBy: { semester: "asc" },
      select: {
        id: true,
        semester: true,
        tgpa: true,
        creditsEarned: true,
        backlogs: true,
        source: true,
      },
    }),

    prisma.enrollment.findMany({
      where: { studentId },
      orderBy: { semester: "desc" },
      select: {
        id: true,
        semester: true,
        subject: { select: { id: true, code: true, name: true } },
      },
    }),

    prisma.academicRecord.findMany({
      where: { studentId },
      orderBy: [{ period: "desc" }, { subjectId: "asc" }],
      select: {
        id: true,
        period: true,
        attendancePct: true,
        lecturesHeld: true,
        lecturesAttended: true,
        internalMarks: true,
        maxMarks: true,
        grade: true,
        assignmentsSubmitted: true,
        assignmentsTotal: true,
        subject: { select: { id: true, code: true, name: true } },
      },
    }),

    prisma.riskScore.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        score: true,
        level: true,
        reasons: true,
        modelVersion: true,
        createdAt: true,
      },
    }),

    prisma.disciplineRecord.findMany({
      where: { studentId },
      orderBy: { incidentDate: "desc" },
      select: {
        id: true,
        category: true,
        severity: true,
        title: true,
        description: true,
        actionTaken: true,
        status: true,
        incidentDate: true,
        createdAt: true,
        reportedBy: { select: { id: true, name: true, role: true } },
      },
    }),

    prisma.studentTask.findMany({
      where: { studentId },
      orderBy: { dueDate: "asc" },
      select: {
        id: true,
        title: true,
        description: true,
        dueDate: true,
        status: true,
        assignedBy: { select: { id: true, name: true, role: true } },
        subject: { select: { code: true, name: true } },
      },
    }),

    prisma.facultyNote.findMany({
      where: noteWhere,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        visibility: true,
        authorId: true,
        createdAt: true,
        author: { select: { name: true, role: true } },
        subject: { select: { code: true, name: true } },
      },
    }),

    getOrCreateRiskSettings(),
  ]);

  if (!userRow || userRow.role !== "STUDENT") {
    return null;
  }

  if (!options?.skipAudit && actor.role !== "STUDENT") {
    await logAudit({
      actorId: actor.id,
      action: "STUDENT_PROFILE_VIEW",
      entity: "User",
      entityId: studentId,
      metadata: { viewerRole: actor.role },
    });
  }

  const targetAttendancePct = settings.limits.attendancePct ?? 75;
  const passMarksPct = settings.limits.passMarksPct ?? 40;

  const overallAttendance = computeOverallAttendance(
    academicRecords.map((r) => ({
      subjectId: r.subject.id,
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      period: r.period,
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      attendancePct: r.attendancePct,
    })),
    targetAttendancePct
  );

  const riskHistory = [...latestRiskRows]
    .reverse()
    .map((r) => ({
      id: r.id,
      score: r.score,
      level: r.level,
      reasons: Array.isArray(r.reasons) ? (r.reasons as string[]) : [],
      modelVersion: r.modelVersion,
      createdAt: r.createdAt.toISOString(),
    }));

  const latestRisk =
    riskHistory.length > 0 ? riskHistory[riskHistory.length - 1] : null;

  const mappedNotes: StudentFullProfileNote[] = filterNotesForRole(
    rawFacultyNotes.map((n) => ({
      id: n.id,
      title: n.title,
      content: n.content,
      visibility: n.visibility,
      authorId: n.authorId,
      authorName: n.author.name,
      authorRole: n.author.role,
      subjectCode: n.subject?.code ?? null,
      subjectName: n.subject?.name ?? null,
      createdAt: n.createdAt.toISOString(),
    })),
    actor.role,
    actor.id
  );

  return {
    student: {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      department: userRow.department,
      active: userRow.active,
      source: userRow.source,
      createdAt: userRow.createdAt.toISOString(),
      mentor: userRow.mentor,
    },
    studentProfile: userRow.studentProfile
      ? {
          regNo: userRow.studentProfile.regNo,
          section: userRow.studentProfile.section,
          batch: userRow.studentProfile.batch,
          currentSemester: userRow.studentProfile.currentSemester,
          cgpa: userRow.studentProfile.cgpa,
          residenceType: userRow.studentProfile.residenceType,
          hostelName: userRow.studentProfile.hostelName,
          roomNumber: userRow.studentProfile.roomNumber,
          phone: userRow.studentProfile.phone,
          guardianName: userRow.studentProfile.guardianName,
          guardianPhone: userRow.studentProfile.guardianPhone,
          updatedAt: userRow.studentProfile.updatedAt.toISOString(),
        }
      : null,
    semesterResults,
    enrollments: enrollments.map((e) => ({
      id: e.id,
      semester: e.semester,
      subjectId: e.subject.id,
      subjectCode: e.subject.code,
      subjectName: e.subject.name,
    })),
    academicRecords: academicRecords.map((r) => ({
      id: r.id,
      subjectId: r.subject.id,
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      period: r.period,
      attendancePct: r.attendancePct,
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      internalMarks: r.internalMarks,
      maxMarks: r.maxMarks ?? 100,
      grade: r.grade,
      assignmentsSubmitted: r.assignmentsSubmitted,
      assignmentsTotal: r.assignmentsTotal,
    })),
    riskHistory,
    latestRisk,
    targetAttendancePct,
    passMarksPct,
    overallAttendance,
    disciplineRecords: disciplineRecords.map((d) => ({
      id: d.id,
      category: d.category,
      severity: d.severity,
      title: d.title,
      description: d.description,
      actionTaken: d.actionTaken,
      status: d.status,
      incidentDate: d.incidentDate.toISOString(),
      createdAt: d.createdAt.toISOString(),
      reportedById: d.reportedBy.id,
      reportedByName: d.reportedBy.name,
      reportedByRole: d.reportedBy.role,
    })),
    studentTasks: studentTasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      dueDate: t.dueDate.toISOString(),
      status: t.status,
      assignedById: t.assignedBy.id,
      assignedByName: t.assignedBy.name,
      assignedByRole: t.assignedBy.role,
      subjectCode: t.subject?.code ?? null,
      subjectName: t.subject?.name ?? null,
    })),
    facultyNotes: mappedNotes,
  };
}
