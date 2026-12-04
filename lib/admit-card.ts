import type { CondonationStatus, DisciplineSeverity } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  computeOverallAttendance,
  computeSubjectAttendance,
  deriveDisplayLectureCounts,
  type AttendanceBand,
} from "@/lib/attendance";

export type AdmitCardEligibilityStatus =
  | "ELIGIBLE"
  | "CONDONATION_REQUIRED"
  | "APPROVED_CONDONATION"
  | "DETAINED";

export interface AdmitCardSubjectItem {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  period: string;
  lecturesHeld: number;
  lecturesAttended: number;
  attendancePct: number;
  band: AttendanceBand;
  examEligible: boolean;
  examDate: string;
  reportingTime: string;
  examHall: string;
}

export interface StudentAdmitCardResult {
  student: {
    id: string;
    name: string;
    email: string;
    department: string | null;
    regNo: string | null;
    rollNo: string | null;
    section: string | null;
    batch: string | null;
    currentSemester: string | null;
    avatarUrl: string | null;
  };
  term: string;
  academicYear: string;
  overallAttendancePct: number;
  totalClassesHeld: number;
  totalClassesAttended: number;
  activeUmcCount: number;
  activeHighUmcCount: number;
  status: AdmitCardEligibilityStatus;
  message: string;
  verificationCode: string;
  condonation: {
    id: string;
    term: string;
    status: CondonationStatus;
    reason: string;
    reviewRemarks: string | null;
    reviewedAt: string | null;
  } | null;
  subjects: AdmitCardSubjectItem[];
}

export function resolveExamTerm(currentSemester?: string | null): string {
  const clean = currentSemester?.trim();
  return clean ? `${clean} - Fall 2026` : "End-Term Fall 2026";
}

function formatDeterministicExamSlot(
  subjectCode: string,
  department: string | null,
  index: number
): { examDate: string; reportingTime: string; examHall: string } {
  const day = 14 + (index * 2);
  const examDate = `2026-12-${String(Math.min(30, day)).padStart(2, "0")}`;
  const isMorning = index % 2 === 0;
  const reportingTime = isMorning ? "09:00 AM (Shift I)" : "01:30 PM (Shift II)";
  const deptPrefix = (department ?? "GEN").slice(0, 3).toUpperCase();
  const blockNum = (index % 3) + 1;
  const roomNum = 101 + ((subjectCode.charCodeAt(0) + index * 7) % 18);
  return {
    examDate,
    reportingTime,
    examHall: `${deptPrefix} Block ${blockNum} · Hall ${roomNum}`,
  };
}

export function evaluateAdmitCardEligibility(params: {
  overallAttendancePct: number;
  totalSubjects: number;
  activeUmcCases: Array<{
    id: string;
    title: string;
    severity: DisciplineSeverity;
  }>;
  condonation: {
    id: string;
    term: string;
    status: CondonationStatus;
    reason: string;
    reviewRemarks: string | null;
    reviewedAt: Date | string | null;
  } | null;
}): {
  status: AdmitCardEligibilityStatus;
  message: string;
  activeUmcCount: number;
  activeHighUmcCount: number;
} {
  const pct = Number.isFinite(params.overallAttendancePct)
    ? params.overallAttendancePct
    : 0;
  const activeUmcCount = params.activeUmcCases.length;
  const activeHighUmcCount = params.activeUmcCases.filter(
    (u) => u.severity === "HIGH" || u.severity === "CRITICAL"
  ).length;

  const hasAnyActiveUmc = activeUmcCount > 0;
  const attendanceBelow65 = params.totalSubjects === 0 || pct < 65;

  if (
    attendanceBelow65 ||
    params.condonation?.status === "REJECTED" ||
    activeHighUmcCount > 0 ||
    hasAnyActiveUmc
  ) {
    let message = "Detained due to attendance below 65%.";
    if (hasAnyActiveUmc && attendanceBelow65) {
      message = "Detained due to attendance below 65% / Active UMC.";
    } else if (hasAnyActiveUmc) {
      message = "Detained due to active UMC disciplinary action.";
    } else if (params.condonation?.status === "REJECTED") {
      message = "Detained: Condonation request rejected by HOD.";
    } else if (params.totalSubjects === 0) {
      message = "Detained due to attendance below 65% (no subject records found).";
    }

    return {
      status: "DETAINED",
      message,
      activeUmcCount,
      activeHighUmcCount,
    };
  }

  if (pct >= 75) {
    return {
      status: "ELIGIBLE",
      message: "Eligible for End-Term Examination",
      activeUmcCount,
      activeHighUmcCount,
    };
  }

  if (params.condonation?.status === "APPROVED") {
    return {
      status: "APPROVED_CONDONATION",
      message: "Eligible via HOD Approved Condonation for End-Term Examination",
      activeUmcCount,
      activeHighUmcCount,
    };
  }

  return {
    status: "CONDONATION_REQUIRED",
    message: "Attendance between 65%-75% requires HOD condonation",
    activeUmcCount,
    activeHighUmcCount,
  };
}

/**
 * Computes real-time End-Term Exam Hall Ticket eligibility for a student.
 */
export async function getStudentAdmitCardStatus(
  studentId: string
): Promise<StudentAdmitCardResult | null> {
  const [student, latestCondonation] = await Promise.all([
    prisma.user.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        studentProfile: {
          select: {
            regNo: true,
            section: true,
            batch: true,
            currentSemester: true,
            avatarUrl: true,
          },
        },
        enrollments: {
          orderBy: { semester: "desc" },
          select: {
            semester: true,
            subject: { select: { id: true, code: true, name: true } },
          },
        },
        academicRecords: {
          orderBy: { period: "desc" },
          select: {
            subjectId: true,
            period: true,
            attendancePct: true,
            lecturesHeld: true,
            lecturesAttended: true,
            subject: { select: { code: true, name: true } },
          },
        },
        disciplineRecords: {
          where: {
            category: "UMC",
            status: { in: ["ACTIVE", "UNDER_REVIEW"] },
          },
          select: {
            id: true,
            title: true,
            severity: true,
            status: true,
          },
        },
      },
    }),
    prisma.admitCardCondonation.findFirst({
      where: { studentId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        term: true,
        attendancePct: true,
        status: true,
        reason: true,
        reviewRemarks: true,
        reviewedAt: true,
      },
    }),
  ]);

  if (!student) return null;

  const overall = computeOverallAttendance(
    student.academicRecords.map((r) => ({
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

  // Merge latest academic records with enrollments so every enrolled subject appears on the timetable
  const latestRecordBySubject = new Map<
    string,
    (typeof student.academicRecords)[number]
  >();
  for (const r of student.academicRecords) {
    if (!latestRecordBySubject.has(r.subjectId)) {
      latestRecordBySubject.set(r.subjectId, r);
    }
  }

  const subjectMap = new Map<
    string,
    {
      subjectId: string;
      code: string;
      name: string;
      period: string;
      lecturesHeld: number | null;
      lecturesAttended: number | null;
      attendancePct: number;
    }
  >();

  for (const rec of latestRecordBySubject.values()) {
    subjectMap.set(rec.subjectId, {
      subjectId: rec.subjectId,
      code: rec.subject.code,
      name: rec.subject.name,
      period: rec.period,
      lecturesHeld: rec.lecturesHeld,
      lecturesAttended: rec.lecturesAttended,
      attendancePct: rec.attendancePct,
    });
  }

  for (const enr of student.enrollments) {
    if (!subjectMap.has(enr.subject.id)) {
      subjectMap.set(enr.subject.id, {
        subjectId: enr.subject.id,
        code: enr.subject.code,
        name: enr.subject.name,
        period: enr.semester,
        lecturesHeld: 0,
        lecturesAttended: 0,
        attendancePct: 0,
      });
    }
  }

  const evaluation = evaluateAdmitCardEligibility({
    overallAttendancePct: overall.overallAttendancePct,
    totalSubjects: overall.totalSubjects,
    activeUmcCases: student.disciplineRecords,
    condonation: latestCondonation,
  });

  const sortedSubjects = Array.from(subjectMap.values()).sort((a, b) =>
    a.code.localeCompare(b.code)
  );

  let totalClassesHeld = 0;
  let totalClassesAttended = 0;

  const subjects: AdmitCardSubjectItem[] = sortedSubjects.map((sub, idx) => {
    const att = computeSubjectAttendance(
      {
        lecturesHeld: sub.lecturesHeld,
        lecturesAttended: sub.lecturesAttended,
        attendancePct: sub.attendancePct,
      },
      75
    );
    const display = deriveDisplayLectureCounts({
      lecturesHeld: sub.lecturesHeld,
      lecturesAttended: sub.lecturesAttended,
      attendancePct: sub.attendancePct,
    });
    totalClassesHeld += display.lecturesHeld;
    totalClassesAttended += display.lecturesAttended;

    const slot = formatDeterministicExamSlot(sub.code, student.department, idx);
    const examEligible =
      evaluation.status === "ELIGIBLE" ||
      evaluation.status === "APPROVED_CONDONATION";

    return {
      subjectId: sub.subjectId,
      subjectCode: sub.code,
      subjectName: sub.name,
      period: sub.period,
      lecturesHeld: display.lecturesHeld,
      lecturesAttended: display.lecturesAttended,
      attendancePct: att.attendancePct,
      band: att.band,
      examEligible,
      examDate: slot.examDate,
      reportingTime: slot.reportingTime,
      examHall: slot.examHall,
    };
  });

  const term =
    latestCondonation?.term ??
    resolveExamTerm(student.studentProfile?.currentSemester);

  const regCode = student.studentProfile?.regNo
    ? student.studentProfile.regNo.toUpperCase()
    : student.id.slice(-6).toUpperCase();

  return {
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
      department: student.department,
      regNo: student.studentProfile?.regNo ?? null,
      rollNo: student.studentProfile?.section
        ? `${student.studentProfile.section}-${student.id.slice(-4).toUpperCase()}`
        : student.id.slice(-6).toUpperCase(),
      section: student.studentProfile?.section ?? null,
      batch: student.studentProfile?.batch ?? null,
      currentSemester: student.studentProfile?.currentSemester ?? null,
      avatarUrl: student.studentProfile?.avatarUrl ?? null,
    },
    term,
    academicYear: "Academic Year 2026-27",
    overallAttendancePct: overall.overallAttendancePct,
    totalClassesHeld,
    totalClassesAttended,
    activeUmcCount: evaluation.activeUmcCount,
    activeHighUmcCount: evaluation.activeHighUmcCount,
    status: evaluation.status,
    message: evaluation.message,
    verificationCode: `ARR-2026-${regCode}`,
    condonation: latestCondonation
      ? {
          id: latestCondonation.id,
          term: latestCondonation.term,
          status: latestCondonation.status,
          reason: latestCondonation.reason,
          reviewRemarks: latestCondonation.reviewRemarks,
          reviewedAt: latestCondonation.reviewedAt
            ? latestCondonation.reviewedAt.toISOString()
            : null,
        }
      : null,
    subjects,
  };
}
