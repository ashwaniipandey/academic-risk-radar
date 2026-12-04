import crypto from "node:crypto";
import { z } from "zod/v4";
import type {
  DisciplineSeverity,
  DisciplineStatus,
  ParentCallOutcome,
  RiskLevel,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  computeOverallAttendance,
  deriveDisplayLectureCounts,
  deriveStandingGrade,
  detectStudentBacklogs,
} from "@/lib/attendance";

export const PARENT_CALL_OUTCOME_LABELS: Record<ParentCallOutcome, string> = {
  CONNECTED_INFORMED: "Connected & Informed",
  CALL_UNANSWERED: "Call Unanswered",
  NUMBER_INVALID: "Number Invalid / Unreachable",
  MEETING_AGREED: "Meeting Agreed",
  PARENT_DISPUTED: "Parent Disputed / Clarifying",
};

export const generateParentTokenSchema = z.object({
  studentId: z.string().trim().min(1, "Student ID is required."),
});

export const logParentCallSchema = z.object({
  studentId: z.string().trim().min(1, "Student ID is required."),
  callOutcome: z.enum([
    "CONNECTED_INFORMED",
    "CALL_UNANSWERED",
    "NUMBER_INVALID",
    "MEETING_AGREED",
    "PARENT_DISPUTED",
  ]),
  guardianName: z.string().trim().max(120).optional().nullable(),
  guardianPhone: z.string().trim().max(32).optional().nullable(),
  remarks: z
    .string()
    .trim()
    .min(3, "Please enter call notes or remarks (at least 3 characters).")
    .max(1000, "Remarks must be under 1000 characters."),
});

export type LogParentCallInput = z.infer<typeof logParentCallSchema>;

export function sanitizeWhatsAppPhone(phone?: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function formatWhatsAppMessage(params: {
  language: "EN" | "HI";
  studentName: string;
  regNo: string;
  department: string;
  attendancePct: number;
  activeBacklogs: number;
  parentLink: string;
  mentorName: string;
}): string {
  const deptLabel = params.department || "Computer Science";
  const pctStr = params.attendancePct.toFixed(1);

  if (params.language === "HI") {
    return `प्रिय अभिभावक, यह आपके पाल्य ${params.studentName} (पंजीकरण: ${params.regNo}, विभाग: ${deptLabel}) के संबंध में आधिकारिक शैक्षणिक सूचना है। वर्तमान उपस्थिति: ${pctStr}%, सक्रिय बैकलॉग: ${params.activeBacklogs}। कृपया सत्यापित शैक्षणिक रिपोर्ट यहाँ देखें: ${params.parentLink} । - संकाय मेंटर: ${params.mentorName}`;
  }

  return `Dear Parent/Guardian, This is an official academic update regarding your ward ${params.studentName} (Reg: ${params.regNo}) from the Department of ${deptLabel}. Current Attendance: ${pctStr}%, Active Backlogs: ${params.activeBacklogs}. Please review the verified academic report here: ${parentLinkOrFallback(params.parentLink)}. - Faculty Mentor: ${params.mentorName}`;
}

function parentLinkOrFallback(url: string): string {
  return url.trim() || "/parent/token";
}

export async function getOrCreateActiveParentToken(studentId: string) {
  const now = new Date();

  await prisma.studentProfile.upsert({
    where: { studentId },
    create: { studentId },
    update: {},
  });

  const existing = await prisma.parentEscalationToken.findFirst({
    where: {
      studentId,
      expiresAt: { gt: now },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      token: true,
      expiresAt: true,
      viewCount: true,
      lastViewedAt: true,
    },
  });

  if (existing) {
    return existing;
  }

  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  return prisma.parentEscalationToken.create({
    data: {
      studentId,
      token,
      expiresAt,
    },
    select: {
      id: true,
      token: true,
      expiresAt: true,
      viewCount: true,
      lastViewedAt: true,
    },
  });
}

export interface PublicParentReportData {
  student: {
    id: string;
    name: string;
    regNo: string | null;
    rollNo: string | null;
    department: string | null;
    section: string | null;
    batch: string | null;
    currentSemester: string | null;
    avatarUrl: string | null;
  };
  mentor: {
    name: string;
    email: string;
    department: string | null;
  } | null;
  overallAttendancePct: number;
  attendanceStatus: "Safe" | "At-Risk" | "Detained";
  totalClassesHeld: number;
  totalClassesAttended: number;
  activeBacklogsCount: number;
  activeUmcCases: Array<{
    id: string;
    title: string;
    severity: DisciplineSeverity;
    status: DisciplineStatus;
    incidentDate: string;
  }>;
  subjects: Array<{
    code: string;
    name: string;
    held: number;
    attended: number;
    attendancePct: number;
    grade: string;
    status: string;
  }>;
  tokenMeta: {
    expiresAt: string;
    viewCount: number;
    lastViewedAt: string;
  };
}

export async function resolvePublicParentReport(
  rawToken: string
): Promise<
  { ok: true; data: PublicParentReportData } | { ok: false; reason: string }
> {
  const cleanToken = rawToken.trim();
  if (!cleanToken) {
    return { ok: false, reason: "Missing token" };
  }

  const now = new Date();
  const tokenRow = await prisma.parentEscalationToken.findUnique({
    where: { token: cleanToken },
    select: {
      id: true,
      studentId: true,
      expiresAt: true,
      viewCount: true,
      studentProfile: {
        select: {
          regNo: true,
          section: true,
          batch: true,
          currentSemester: true,
          avatarUrl: true,
          student: {
            select: {
              id: true,
              name: true,
              active: true,
              department: true,
              mentor: {
                select: { name: true, email: true, department: true },
              },
              academicRecords: {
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
                  subject: { select: { code: true, name: true } },
                },
              },
              semesterResults: {
                select: { semester: true, backlogs: true },
              },
              disciplineRecords: {
                where: {
                  status: { in: ["ACTIVE", "UNDER_REVIEW"] },
                },
                orderBy: { incidentDate: "desc" },
                select: {
                  id: true,
                  title: true,
                  severity: true,
                  status: true,
                  incidentDate: true,
                  category: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (
    !tokenRow ||
    tokenRow.expiresAt.getTime() <= now.getTime() ||
    !tokenRow.studentProfile.student.active
  ) {
    return { ok: false, reason: "INVALID_OR_EXPIRED" };
  }

  const updatedToken = await prisma.parentEscalationToken.update({
    where: { id: tokenRow.id },
    data: {
      viewCount: { increment: 1 },
      lastViewedAt: now,
    },
    select: { viewCount: true, lastViewedAt: true },
  });

  const stu = tokenRow.studentProfile.student;

  const latestPerSubject = new Map<
    string,
    (typeof stu.academicRecords)[number]
  >();
  for (const r of stu.academicRecords) {
    if (!latestPerSubject.has(r.subjectId)) {
      latestPerSubject.set(r.subjectId, r);
    }
  }

  const latestList = [...latestPerSubject.values()];
  const overall = computeOverallAttendance(
    latestList.map((r) => ({
      subjectId: r.subjectId,
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      period: r.period,
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      attendancePct: r.attendancePct,
    })),
    75
  );

  const subjects = latestList.map((r) => {
    const counts = deriveDisplayLectureCounts({
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      attendancePct: r.attendancePct,
    });
    const pct =
      counts.lecturesHeld > 0
        ? Math.round((counts.lecturesAttended / counts.lecturesHeld) * 1000) / 10
        : Math.round(r.attendancePct * 10) / 10;
    const grade = deriveStandingGrade(r.internalMarks, r.maxMarks, r.grade);
    const status =
      pct < 65 ? "Detained Zone" : pct < 75 ? "Below 75%" : "On Track";

    return {
      code: r.subject.code,
      name: r.subject.name,
      held: counts.lecturesHeld,
      attended: counts.lecturesAttended,
      attendancePct: pct,
      grade,
      status,
    };
  });

  const totalClassesHeld = subjects.reduce((s, item) => s + item.held, 0);
  const totalClassesAttended = subjects.reduce(
    (s, item) => s + item.attended,
    0
  );

  const backlogSummary = detectStudentBacklogs(
    latestList.map((r) => ({
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      internalMarks: r.internalMarks,
      maxMarks: r.maxMarks,
      grade: r.grade,
    })),
    stu.semesterResults,
    40
  );

  const activeBacklogsCount = Math.max(
    backlogSummary.flaggedSubjects.length,
    backlogSummary.totalSemesterBacklogs
  );

  const activeUmcCases = stu.disciplineRecords.map((d) => ({
    id: d.id,
    title: d.title,
    severity: d.severity,
    status: d.status,
    incidentDate: d.incidentDate.toISOString(),
  }));

  const hasActiveUmc = stu.disciplineRecords.some((d) => d.category === "UMC");
  const attendanceStatus: "Safe" | "At-Risk" | "Detained" =
    overall.overallAttendancePct < 65 || hasActiveUmc
      ? "Detained"
      : overall.overallAttendancePct < 75
        ? "At-Risk"
        : "Safe";

  return {
    ok: true,
    data: {
      student: {
        id: stu.id,
        name: stu.name,
        regNo: tokenRow.studentProfile.regNo,
        rollNo: tokenRow.studentProfile.regNo,
        department: stu.department,
        section: tokenRow.studentProfile.section,
        batch: tokenRow.studentProfile.batch,
        currentSemester: tokenRow.studentProfile.currentSemester,
        avatarUrl: tokenRow.studentProfile.avatarUrl,
      },
      mentor: stu.mentor
        ? {
            name: stu.mentor.name,
            email: stu.mentor.email,
            department: stu.mentor.department,
          }
        : null,
      overallAttendancePct: overall.overallAttendancePct,
      attendanceStatus,
      totalClassesHeld,
      totalClassesAttended,
      activeBacklogsCount,
      activeUmcCases,
      subjects,
      tokenMeta: {
        expiresAt: tokenRow.expiresAt.toISOString(),
        viewCount: updatedToken.viewCount,
        lastViewedAt: (updatedToken.lastViewedAt ?? now).toISOString(),
      },
    },
  };
}

export interface MentorEscalationRow {
  studentId: string;
  studentName: string;
  studentEmail: string;
  regNo: string | null;
  department: string | null;
  riskLevel: RiskLevel | null;
  riskScore: number | null;
  overallAttendancePct: number;
  activeBacklogs: number;
  guardianName: string | null;
  guardianPhone: string | null;
  activeToken: string | null;
  tokenExpiresAt: string | null;
  tokenViewCount: number;
  lastViewedAt: string | null;
  lastCallDate: string | null;
  lastCallOutcome: ParentCallOutcome | null;
}

export interface MentorCallLogEntry {
  id: string;
  studentId: string;
  studentName: string;
  regNo: string | null;
  callDate: string;
  callOutcome: ParentCallOutcome;
  guardianName: string | null;
  guardianPhone: string | null;
  remarks: string;
}

export async function getMentorEscalationDeskData(mentorId: string) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [mentor, mentees, callLogs, callsThisMonth] = await Promise.all([
    prisma.user.findUnique({
      where: { id: mentorId },
      select: { id: true, name: true, department: true },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT", active: true, mentorId },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        studentProfile: {
          select: {
            regNo: true,
            guardianName: true,
            guardianPhone: true,
            emergencyContact: true,
            parentEscalationTokens: {
              where: { expiresAt: { gt: now } },
              orderBy: { createdAt: "desc" },
              take: 1,
              select: {
                token: true,
                expiresAt: true,
                viewCount: true,
                lastViewedAt: true,
              },
            },
            parentCallLogs: {
              orderBy: { callDate: "desc" },
              take: 1,
              select: { callDate: true, callOutcome: true },
            },
          },
        },
        riskScores: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { score: true, level: true },
        },
        academicRecords: {
          orderBy: { period: "desc" },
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
        semesterResults: {
          select: { semester: true, backlogs: true },
        },
      },
    }),
    prisma.parentCallLog.findMany({
      where: { mentorId },
      orderBy: { callDate: "desc" },
      take: 40,
      select: {
        id: true,
        studentId: true,
        callDate: true,
        callOutcome: true,
        guardianName: true,
        guardianPhone: true,
        remarks: true,
        studentProfile: {
          select: {
            regNo: true,
            student: { select: { name: true } },
          },
        },
      },
    }),
    prisma.parentCallLog.count({
      where: { mentorId, callDate: { gte: monthStart } },
    }),
  ]);

  let menteesAtRisk = 0;
  let activeLinksCount = 0;

  const rows: MentorEscalationRow[] = mentees.map((m) => {
    const latestRisk = m.riskScores[0] ?? null;

    const latestPerSubj = new Map<
      string,
      (typeof m.academicRecords)[number]
    >();
    for (const r of m.academicRecords) {
      if (!latestPerSubj.has(r.subjectId)) {
        latestPerSubj.set(r.subjectId, r);
      }
    }
    const latestList = [...latestPerSubj.values()];

    const overall = computeOverallAttendance(
      latestList.map((r) => ({
        subjectId: r.subjectId,
        subjectCode: r.subject.code,
        subjectName: r.subject.name,
        period: r.period,
        lecturesHeld: r.lecturesHeld,
        lecturesAttended: r.lecturesAttended,
        attendancePct: r.attendancePct,
      })),
      75
    );

    const backlogSummary = detectStudentBacklogs(
      latestList.map((r) => ({
        subjectCode: r.subject.code,
        subjectName: r.subject.name,
        internalMarks: r.internalMarks,
        maxMarks: r.maxMarks,
        grade: r.grade,
      })),
      m.semesterResults,
      40
    );

    const activeBacklogs = Math.max(
      backlogSummary.flaggedSubjects.length,
      backlogSummary.totalSemesterBacklogs
    );

    const isAtRisk =
      latestRisk?.level === "HIGH" ||
      latestRisk?.level === "MEDIUM" ||
      overall.overallAttendancePct < 75 ||
      activeBacklogs > 0;

    if (isAtRisk) menteesAtRisk++;

    const activeTok = m.studentProfile?.parentEscalationTokens[0] ?? null;
    if (activeTok) activeLinksCount++;

    const lastCall = m.studentProfile?.parentCallLogs[0] ?? null;

    return {
      studentId: m.id,
      studentName: m.name,
      studentEmail: m.email,
      regNo: m.studentProfile?.regNo ?? null,
      department: m.department,
      riskLevel: latestRisk?.level ?? null,
      riskScore: latestRisk?.score ?? null,
      overallAttendancePct: overall.overallAttendancePct,
      activeBacklogs,
      guardianName: m.studentProfile?.guardianName ?? null,
      guardianPhone:
        m.studentProfile?.guardianPhone ??
        m.studentProfile?.emergencyContact ??
        null,
      activeToken: activeTok?.token ?? null,
      tokenExpiresAt: activeTok ? activeTok.expiresAt.toISOString() : null,
      tokenViewCount: activeTok?.viewCount ?? 0,
      lastViewedAt: activeTok?.lastViewedAt
        ? activeTok.lastViewedAt.toISOString()
        : null,
      lastCallDate: lastCall ? lastCall.callDate.toISOString() : null,
      lastCallOutcome: lastCall?.callOutcome ?? null,
    };
  });

  // Sort high-risk / lowest attendance mentees to the top
  rows.sort((a, b) => {
    const scoreA = a.riskScore ?? 0;
    const scoreB = b.riskScore ?? 0;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.overallAttendancePct - b.overallAttendancePct;
  });

  const logs: MentorCallLogEntry[] = callLogs.map((c) => ({
    id: c.id,
    studentId: c.studentId,
    studentName: c.studentProfile.student.name,
    regNo: c.studentProfile.regNo,
    callDate: c.callDate.toISOString(),
    callOutcome: c.callOutcome,
    guardianName: c.guardianName,
    guardianPhone: c.guardianPhone,
    remarks: c.remarks,
  }));

  return {
    mentorName: mentor?.name ?? "Faculty Mentor",
    metrics: {
      menteesAtRisk,
      activeLinksCount,
      callsThisMonth,
    },
    rows,
    callLogs: logs,
  };
}
