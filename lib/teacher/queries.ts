import type {
  DisciplineCategory,
  DisciplineSeverity,
  DisciplineStatus,
  NoteVisibility,
  Prisma,
  ResidenceType,
  RiskLevel,
  Role,
  TaskStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canViewStudent, PermissionError, type SessionUser } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import {
  computeOverallAttendance,
  computeSubjectAttendance,
  deriveStandingGrade,
  type OverallAttendanceSummary,
  type SubjectAttendanceSummary,
} from "@/lib/attendance";

export function getTeacherStudentScopeWhere(
  user: SessionUser
): Prisma.UserWhereInput {
  const scopeBranches: Prisma.UserWhereInput[] = [
    {
      enrollments: {
        some: {
          subject: {
            teacherAssignments: {
              some: { teacherId: user.id },
            },
          },
        },
      },
    },
  ];

  if (user.department && user.department.trim()) {
    scopeBranches.push({ department: user.department });
  }

  return {
    role: "STUDENT",
    active: true,
    OR: scopeBranches,
  };
}

export interface TeacherOverviewData {
  assignedSubjects: Array<{
    assignmentId: string;
    subjectId: string;
    code: string;
    name: string;
    department: string;
    semester: string | null;
    section: string | null;
    enrolledCount: number;
  }>;
  totalStudentsInScope: number;
  highRiskStudentsCount: number;
  activeDisciplineCount: number;
  pendingTasksCount: number;
  recentTasks: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    dueDate: string;
    studentId: string;
    studentName: string;
    subjectCode: string | null;
  }>;
  recentDiscipline: Array<{
    id: string;
    title: string;
    category: DisciplineCategory;
    severity: DisciplineSeverity;
    status: DisciplineStatus;
    incidentDate: string;
    studentId: string;
    studentName: string;
  }>;
  recentNotes: Array<{
    id: string;
    title: string;
    visibility: NoteVisibility;
    createdAt: string;
    studentId: string;
    studentName: string;
    subjectCode: string | null;
  }>;
}

export async function getTeacherOverviewData(
  user: SessionUser
): Promise<TeacherOverviewData> {
  const scopeWhere = getTeacherStudentScopeWhere(user);

  const [
    assignments,
    studentsInScope,
    activeDisciplineCount,
    pendingTasksCount,
    recentTasks,
    recentDiscipline,
    recentNotes,
  ] = await Promise.all([
    prisma.teacherSubject.findMany({
      where: { teacherId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        semester: true,
        section: true,
        subject: {
          select: {
            id: true,
            code: true,
            name: true,
            department: true,
            _count: {
              select: {
                enrollments: {
                  where: { student: { role: "STUDENT", active: true } },
                },
              },
            },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: scopeWhere,
      select: {
        id: true,
        riskScores: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { level: true },
        },
      },
    }),
    prisma.disciplineRecord.count({
      where: {
        status: "ACTIVE",
        student: scopeWhere,
      },
    }),
    prisma.studentTask.count({
      where: {
        assignedById: user.id,
        status: { in: ["PENDING", "IN_PROGRESS"] },
      },
    }),
    prisma.studentTask.findMany({
      where: { assignedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        dueDate: true,
        student: { select: { id: true, name: true } },
        subject: { select: { code: true } },
      },
    }),
    prisma.disciplineRecord.findMany({
      where: { student: scopeWhere },
      orderBy: { incidentDate: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        category: true,
        severity: true,
        status: true,
        incidentDate: true,
        student: { select: { id: true, name: true } },
      },
    }),
    prisma.facultyNote.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        visibility: true,
        createdAt: true,
        student: { select: { id: true, name: true } },
        subject: { select: { code: true } },
      },
    }),
  ]);

  const highRiskStudentsCount = studentsInScope.filter(
    (s) => s.riskScores[0]?.level === "HIGH"
  ).length;

  return {
    assignedSubjects: assignments.map((a) => ({
      assignmentId: a.id,
      subjectId: a.subject.id,
      code: a.subject.code,
      name: a.subject.name,
      department: a.subject.department,
      semester: a.semester,
      section: a.section,
      enrolledCount: a.subject._count.enrollments,
    })),
    totalStudentsInScope: studentsInScope.length,
    highRiskStudentsCount,
    activeDisciplineCount,
    pendingTasksCount,
    recentTasks: recentTasks.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      dueDate: t.dueDate.toISOString(),
      studentId: t.student.id,
      studentName: t.student.name,
      subjectCode: t.subject?.code ?? null,
    })),
    recentDiscipline: recentDiscipline.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      severity: d.severity,
      status: d.status,
      incidentDate: d.incidentDate.toISOString(),
      studentId: d.student.id,
      studentName: d.student.name,
    })),
    recentNotes: recentNotes.map((n) => ({
      id: n.id,
      title: n.title,
      visibility: n.visibility,
      createdAt: n.createdAt.toISOString(),
      studentId: n.student.id,
      studentName: n.student.name,
      subjectCode: n.subject?.code ?? null,
    })),
  };
}

export interface TeacherClassStudentRow {
  studentId: string;
  name: string;
  email: string;
  regNo: string | null;
  section: string | null;
  semester: string;
  riskLevel: RiskLevel;
  latestRecord: {
    period: string;
    lecturesHeld: number | null;
    lecturesAttended: number | null;
    attendancePct: number;
    internalMarks: number;
    maxMarks: number;
    grade: string | null;
    assignmentsSubmitted: number;
    assignmentsTotal: number;
    computedAttendance: SubjectAttendanceSummary;
  } | null;
}

export interface TeacherClassSubject {
  subjectId: string;
  code: string;
  name: string;
  department: string;
  semester: string | null;
  section: string | null;
  isAssigned: boolean;
  students: TeacherClassStudentRow[];
}

export interface TeacherClassesData {
  assignedClasses: TeacherClassSubject[];
  departmentClasses: TeacherClassSubject[];
}

async function hydrateSubjectsWithStudents(
  subjects: Array<{
    subjectId: string;
    code: string;
    name: string;
    department: string;
    semester: string | null;
    section: string | null;
    isAssigned: boolean;
  }>,
  scopeWhere: Prisma.UserWhereInput
): Promise<TeacherClassSubject[]> {
  if (subjects.length === 0) return [];
  const subjectIds = subjects.map((s) => s.subjectId);

  const [enrollments, records] = await Promise.all([
    prisma.enrollment.findMany({
      where: {
        subjectId: { in: subjectIds },
        student: scopeWhere,
      },
      select: {
        subjectId: true,
        semester: true,
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            studentProfile: { select: { regNo: true, section: true } },
            riskScores: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { level: true },
            },
          },
        },
      },
      orderBy: [{ student: { name: "asc" } }],
    }),
    prisma.academicRecord.findMany({
      where: {
        subjectId: { in: subjectIds },
        student: scopeWhere,
      },
      orderBy: { period: "desc" },
      select: {
        studentId: true,
        subjectId: true,
        period: true,
        lecturesHeld: true,
        lecturesAttended: true,
        attendancePct: true,
        internalMarks: true,
        maxMarks: true,
        grade: true,
        assignmentsSubmitted: true,
        assignmentsTotal: true,
      },
    }),
  ]);

  const latestRecordMap = new Map<string, (typeof records)[number]>();
  for (const r of records) {
    const key = `${r.subjectId}:${r.studentId}`;
    if (!latestRecordMap.has(key)) {
      latestRecordMap.set(key, r);
    }
  }

  return subjects.map((subj) => {
    const seenStudents = new Set<string>();
    const students: TeacherClassStudentRow[] = [];

    for (const enr of enrollments) {
      if (enr.subjectId !== subj.subjectId) continue;
      if (seenStudents.has(enr.student.id)) continue;
      seenStudents.add(enr.student.id);

      const rec = latestRecordMap.get(`${subj.subjectId}:${enr.student.id}`);
      students.push({
        studentId: enr.student.id,
        name: enr.student.name,
        email: enr.student.email,
        regNo: enr.student.studentProfile?.regNo ?? null,
        section: enr.student.studentProfile?.section ?? null,
        semester: enr.semester,
        riskLevel: enr.student.riskScores[0]?.level ?? "LOW",
        latestRecord: rec
          ? {
              period: rec.period,
              lecturesHeld: rec.lecturesHeld,
              lecturesAttended: rec.lecturesAttended,
              attendancePct: rec.attendancePct,
              internalMarks: rec.internalMarks,
              maxMarks: rec.maxMarks ?? 100,
              grade: rec.grade,
              assignmentsSubmitted: rec.assignmentsSubmitted,
              assignmentsTotal: rec.assignmentsTotal,
              computedAttendance: computeSubjectAttendance({
                lecturesHeld: rec.lecturesHeld,
                lecturesAttended: rec.lecturesAttended,
                attendancePct: rec.attendancePct,
              }),
            }
          : null,
      });
    }

    return { ...subj, students };
  });
}

export async function getTeacherClassesData(
  user: SessionUser
): Promise<TeacherClassesData> {
  const scopeWhere = getTeacherStudentScopeWhere(user);

  const [assignments, departmentSubjects] = await Promise.all([
    prisma.teacherSubject.findMany({
      where: { teacherId: user.id },
      orderBy: { subject: { code: "asc" } },
      select: {
        semester: true,
        section: true,
        subject: {
          select: { id: true, code: true, name: true, department: true },
        },
      },
    }),
    user.department
      ? prisma.subject.findMany({
          where: { department: user.department },
          orderBy: { code: "asc" },
          select: { id: true, code: true, name: true, department: true },
        })
      : Promise.resolve([]),
  ]);

  const assignedIds = new Set(assignments.map((a) => a.subject.id));

  const assignedMeta = assignments.map((a) => ({
    subjectId: a.subject.id,
    code: a.subject.code,
    name: a.subject.name,
    department: a.subject.department,
    semester: a.semester,
    section: a.section,
    isAssigned: true,
  }));

  // Provide department subjects as fallback view when teacher has no explicit assignments yet
  const deptMeta =
    assignments.length === 0
      ? departmentSubjects
          .filter((s) => !assignedIds.has(s.id))
          .map((s) => ({
            subjectId: s.id,
            code: s.code,
            name: s.name,
            department: s.department,
            semester: null,
            section: null,
            isAssigned: false,
          }))
      : [];

  const [assignedClasses, departmentClasses] = await Promise.all([
    hydrateSubjectsWithStudents(assignedMeta, scopeWhere),
    hydrateSubjectsWithStudents(deptMeta, scopeWhere),
  ]);

  return { assignedClasses, departmentClasses };
}

export interface TeacherStudentListItem {
  id: string;
  name: string;
  email: string;
  department: string | null;
  regNo: string | null;
  section: string | null;
  currentSemester: string | null;
  cgpa: number | null;
  residenceType: ResidenceType;
  riskLevel: RiskLevel;
  riskScore: number | null;
  overallAttendance: OverallAttendanceSummary;
  activeDisciplineCount: number;
  activeUmcCount: number;
  mentorName: string | null;
}

export async function getTeacherStudentsList(
  user: SessionUser,
  filters: { search?: string; risk?: string; umcOnly?: boolean } = {}
): Promise<TeacherStudentListItem[]> {
  const scopeWhere = getTeacherStudentScopeWhere(user);
  const query = filters.search?.trim().toLowerCase();

  const students = await prisma.user.findMany({
    where: scopeWhere,
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      department: true,
      mentor: { select: { name: true } },
      studentProfile: {
        select: {
          regNo: true,
          section: true,
          currentSemester: true,
          cgpa: true,
          residenceType: true,
        },
      },
      riskScores: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { score: true, level: true },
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
    },
  });

  const rows: TeacherStudentListItem[] = students.map((s) => {
    const overallAttendance = computeOverallAttendance(s.academicRecords);
    const activeUmcCount = s.disciplineRecords.filter(
      (d) => d.category === "UMC"
    ).length;

    return {
      id: s.id,
      name: s.name,
      email: s.email,
      department: s.department,
      regNo: s.studentProfile?.regNo ?? null,
      section: s.studentProfile?.section ?? null,
      currentSemester: s.studentProfile?.currentSemester ?? null,
      cgpa: s.studentProfile?.cgpa ?? null,
      residenceType: s.studentProfile?.residenceType ?? "DAY_SCHOLAR",
      riskLevel: s.riskScores[0]?.level ?? "LOW",
      riskScore: s.riskScores[0]?.score ?? null,
      overallAttendance,
      activeDisciplineCount: s.disciplineRecords.length,
      activeUmcCount,
      mentorName: s.mentor?.name ?? null,
    };
  });

  return rows.filter((row) => {
    if (query) {
      const hay = [row.name, row.email, row.regNo ?? "", row.section ?? ""]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }

    if (
      filters.risk &&
      filters.risk !== "ALL" &&
      row.riskLevel !== filters.risk
    ) {
      return false;
    }

    if (filters.umcOnly && row.activeDisciplineCount === 0) {
      return false;
    }

    return true;
  });
}

export interface StudentPickerItem {
  id: string;
  name: string;
  department: string | null;
  regNo: string | null;
  section: string | null;
  mentorName?: string | null;
  mentorEmail?: string | null;
}

export interface TeacherDisciplineItem {
  id: string;
  studentId: string;
  studentName: string;
  studentDepartment: string | null;
  studentRegNo: string | null;
  reportedById: string;
  reportedByName: string;
  reportedByRole: Role;
  canEdit: boolean;
  category: DisciplineCategory;
  severity: DisciplineSeverity;
  status: DisciplineStatus;
  title: string;
  description: string;
  actionTaken: string | null;
  incidentDate: string;
  createdAt: string;
}

export async function getTeacherDisciplineData(
  user: SessionUser,
  filters: { category?: string; status?: string } = {}
): Promise<{
  records: TeacherDisciplineItem[];
  students: StudentPickerItem[];
}> {
  const scopeWhere = getTeacherStudentScopeWhere(user);

  const where: Prisma.DisciplineRecordWhereInput = {
    student: scopeWhere,
  };

  if (
    filters.category &&
    filters.category !== "ALL" &&
    ["UMC", "DISCIPLINE", "ATTENDANCE_WARNING", "MISCONDUCT"].includes(
      filters.category
    )
  ) {
    where.category = filters.category as DisciplineCategory;
  }

  if (
    filters.status &&
    filters.status !== "ALL" &&
    ["ACTIVE", "UNDER_REVIEW", "RESOLVED"].includes(filters.status)
  ) {
    where.status = filters.status as DisciplineStatus;
  }

  const [records, students] = await Promise.all([
    prisma.disciplineRecord.findMany({
      where,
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
            studentProfile: { select: { regNo: true } },
          },
        },
        reportedBy: {
          select: { id: true, name: true, role: true },
        },
      },
    }),
    prisma.user.findMany({
      where: scopeWhere,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        department: true,
        mentor: { select: { name: true, email: true } },
        studentProfile: { select: { regNo: true, section: true } },
      },
    }),
  ]);

  return {
    records: records.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      studentName: r.student.name,
      studentDepartment: r.student.department,
      studentRegNo: r.student.studentProfile?.regNo ?? null,
      reportedById: r.reportedById,
      reportedByName: r.reportedBy.name,
      reportedByRole: r.reportedBy.role,
      canEdit: r.reportedById === user.id,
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
      mentorName: s.mentor?.name ?? null,
      mentorEmail: s.mentor?.email ?? null,
    })),
  };
}

export interface SubjectPickerItem {
  id: string;
  code: string;
  name: string;
}

export interface TeacherTaskItem {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate: string;
  createdAt: string;
  studentId: string;
  studentName: string;
  studentRegNo: string | null;
  subjectId: string | null;
  subjectCode: string | null;
  subjectName: string | null;
  assignedById: string;
  assignedByName: string;
}

export interface TeacherNoteItem {
  id: string;
  title: string;
  content: string;
  visibility: NoteVisibility;
  createdAt: string;
  studentId: string;
  studentName: string;
  studentRegNo: string | null;
  subjectId: string | null;
  subjectCode: string | null;
  subjectName: string | null;
  authorId: string;
  authorName: string;
  authorRole: Role;
}

export async function getTeacherTasksAndNotesData(user: SessionUser): Promise<{
  tasks: TeacherTaskItem[];
  notes: TeacherNoteItem[];
  students: StudentPickerItem[];
  subjects: SubjectPickerItem[];
}> {
  const scopeWhere = getTeacherStudentScopeWhere(user);

  const [tasks, notes, students, assignedSubjects, deptSubjects] =
    await Promise.all([
      prisma.studentTask.findMany({
        where: {
          OR: [{ assignedById: user.id }, { student: scopeWhere }],
        },
        orderBy: { dueDate: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          status: true,
          dueDate: true,
          createdAt: true,
          assignedById: true,
          student: {
            select: {
              id: true,
              name: true,
              studentProfile: { select: { regNo: true } },
            },
          },
          subject: { select: { id: true, code: true, name: true } },
          assignedBy: { select: { id: true, name: true } },
        },
      }),
      prisma.facultyNote.findMany({
        where: {
          student: scopeWhere,
          OR: [
            { authorId: user.id },
            { visibility: "FACULTY_ONLY" },
            { visibility: "SHARED_WITH_STUDENT" },
          ],
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          content: true,
          visibility: true,
          createdAt: true,
          authorId: true,
          student: {
            select: {
              id: true,
              name: true,
              studentProfile: { select: { regNo: true } },
            },
          },
          subject: { select: { id: true, code: true, name: true } },
          author: { select: { id: true, name: true, role: true } },
        },
      }),
      prisma.user.findMany({
        where: scopeWhere,
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          department: true,
          studentProfile: { select: { regNo: true, section: true } },
        },
      }),
      prisma.teacherSubject.findMany({
        where: { teacherId: user.id },
        select: { subject: { select: { id: true, code: true, name: true } } },
      }),
      user.department
        ? prisma.subject.findMany({
            where: { department: user.department },
            orderBy: { code: "asc" },
            select: { id: true, code: true, name: true },
          })
        : Promise.resolve([]),
    ]);

  const subjectMap = new Map<string, SubjectPickerItem>();
  for (const a of assignedSubjects) {
    subjectMap.set(a.subject.id, a.subject);
  }
  for (const s of deptSubjects) {
    if (!subjectMap.has(s.id)) {
      subjectMap.set(s.id, s);
    }
  }

  return {
    tasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      status: t.status,
      dueDate: t.dueDate.toISOString(),
      createdAt: t.createdAt.toISOString(),
      studentId: t.student.id,
      studentName: t.student.name,
      studentRegNo: t.student.studentProfile?.regNo ?? null,
      subjectId: t.subject?.id ?? null,
      subjectCode: t.subject?.code ?? null,
      subjectName: t.subject?.name ?? null,
      assignedById: t.assignedById,
      assignedByName: t.assignedBy.name,
    })),
    notes: notes.map((n) => ({
      id: n.id,
      title: n.title,
      content: n.content,
      visibility: n.visibility,
      createdAt: n.createdAt.toISOString(),
      studentId: n.student.id,
      studentName: n.student.name,
      studentRegNo: n.student.studentProfile?.regNo ?? null,
      subjectId: n.subject?.id ?? null,
      subjectCode: n.subject?.code ?? null,
      subjectName: n.subject?.name ?? null,
      authorId: n.authorId,
      authorName: n.author.name,
      authorRole: n.author.role,
    })),
    students: students.map((s) => ({
      id: s.id,
      name: s.name,
      department: s.department,
      regNo: s.studentProfile?.regNo ?? null,
      section: s.studentProfile?.section ?? null,
    })),
    subjects: Array.from(subjectMap.values()).sort((a, b) =>
      a.code.localeCompare(b.code)
    ),
  };
}

export interface RegNoStudentLookupResult {
  id: string;
  name: string;
  email: string;
  department: string | null;
  regNo: string | null;
  section: string | null;
  batch: string | null;
  currentSemester: string | null;
  cgpa: number | null;
  residenceType: ResidenceType;
  hostelName: string | null;
  roomNumber: string | null;
  mentor: { name: string; email: string } | null;
  riskLevel: RiskLevel;
  riskScore: number | null;
  overallAttendance: OverallAttendanceSummary;
  activeDisciplineCount: number;
  inTeacherScope: boolean;
  latestSubjects: Array<{
    subjectId: string;
    subjectCode: string;
    subjectName: string;
    period: string;
    lecturesHeld: number | null;
    lecturesAttended: number | null;
    attendancePct: number;
    internalMarks: number;
    maxMarks: number;
    grade: string;
  }>;
}

/**
 * Universal Registration / Roll Number lookup for faculty on /teacher/students.
 * Audits every lookup and marks whether the student falls within the teacher's write scope.
 */
export async function lookupStudentByRegNo(
  user: SessionUser,
  regNoQuery: string
): Promise<RegNoStudentLookupResult | null> {
  if (user.role !== "TEACHER") {
    throw new PermissionError("Only faculty can use teacher student lookup.", 403);
  }

  const trimmed = regNoQuery.trim();
  if (!trimmed) return null;

  const selectStudent = {
    id: true,
    name: true,
    email: true,
    department: true,
    mentor: { select: { name: true, email: true } },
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
      },
    },
    riskScores: {
      orderBy: { createdAt: "desc" as const },
      take: 1,
      select: { score: true, level: true },
    },
    academicRecords: {
      orderBy: { period: "desc" as const },
      select: {
        subjectId: true,
        period: true,
        lecturesHeld: true,
        lecturesAttended: true,
        attendancePct: true,
        internalMarks: true,
        maxMarks: true,
        grade: true,
        subject: { select: { code: true, name: true } },
      },
    },
    disciplineRecords: {
      where: { status: { in: ["ACTIVE" as const, "UNDER_REVIEW" as const] } },
      select: { id: true },
    },
  };

  let student = await prisma.user.findFirst({
    where: {
      role: "STUDENT",
      active: true,
      studentProfile: { is: { regNo: { equals: trimmed, mode: "insensitive" } } },
    },
    select: selectStudent,
  });

  if (!student) {
    student = await prisma.user.findFirst({
      where: {
        role: "STUDENT",
        active: true,
        studentProfile: { is: { regNo: { contains: trimmed, mode: "insensitive" } } },
      },
      select: selectStudent,
    });
  }

  if (!student) return null;

  const inTeacherScope = await canViewStudent(user, student.id);

  await logAudit({
    actorId: user.id,
    action: "TEACHER_REGNO_LOOKUP",
    entity: "User",
    entityId: student.id,
    metadata: {
      regNoQuery: trimmed,
      resolvedRegNo: student.studentProfile?.regNo ?? null,
      inTeacherScope,
    },
  });

  const latestBySubject = new Map<string, (typeof student.academicRecords)[number]>();
  for (const r of student.academicRecords) {
    if (!latestBySubject.has(r.subjectId)) {
      latestBySubject.set(r.subjectId, r);
    }
  }

  return {
    id: student.id,
    name: student.name,
    email: student.email,
    department: student.department,
    regNo: student.studentProfile?.regNo ?? null,
    section: student.studentProfile?.section ?? null,
    batch: student.studentProfile?.batch ?? null,
    currentSemester: student.studentProfile?.currentSemester ?? null,
    cgpa: student.studentProfile?.cgpa ?? null,
    residenceType: student.studentProfile?.residenceType ?? "DAY_SCHOLAR",
    hostelName: student.studentProfile?.hostelName ?? null,
    roomNumber: student.studentProfile?.roomNumber ?? null,
    mentor: student.mentor,
    riskLevel: student.riskScores[0]?.level ?? "LOW",
    riskScore: student.riskScores[0]?.score ?? null,
    overallAttendance: computeOverallAttendance(student.academicRecords),
    activeDisciplineCount: student.disciplineRecords.length,
    inTeacherScope,
    latestSubjects: [...latestBySubject.values()].map((r) => ({
      subjectId: r.subjectId,
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      period: r.period,
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      attendancePct: r.attendancePct,
      internalMarks: r.internalMarks,
      maxMarks: r.maxMarks ?? 100,
      grade: deriveStandingGrade(r.internalMarks, r.maxMarks, r.grade),
    })),
  };
}
