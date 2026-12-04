import { z } from "zod/v4";
import type { ExemptionStatus, ExemptionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PermissionError, type SessionUser } from "@/lib/permissions";
import { getTeacherStudentScopeWhere } from "@/lib/teacher/queries";
import { computeOverallCompensatedAttendance } from "@/lib/attendance";

export const EXEMPTION_TYPE_LABELS: Record<ExemptionType, string> = {
  MEDICAL: "Medical Leave",
  SPORTS_OD: "Sports OD",
  HACKATHON_OD: "Hackathon / Tech Fest",
  COLLEGE_EVENT: "College Event",
  OTHER: "Other OD",
};

export const applyExemptionSchema = z
  .object({
    type: z.enum([
      "MEDICAL",
      "SPORTS_OD",
      "HACKATHON_OD",
      "COLLEGE_EVENT",
      "OTHER",
    ]),
    subjectCode: z
      .string()
      .trim()
      .min(1, "Please select a subject or All Subjects / Full Day.")
      .max(32),
    startDate: z
      .string()
      .trim()
      .min(1, "Start date is required.")
      .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid start date."),
    endDate: z
      .string()
      .trim()
      .min(1, "End date is required.")
      .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid end date."),
    missedLecturesCount: z.coerce
      .number()
      .int("Missed lectures must be a whole number.")
      .min(1, "At least 1 missed lecture is required.")
      .max(60, "Maximum 60 lectures per single exemption request."),
    reason: z
      .string()
      .trim()
      .min(5, "Please explain the reason (at least 5 characters).")
      .max(1000, "Reason must be under 1000 characters."),
    documentUrl: z
      .string()
      .trim()
      .max(2_000_000, "Uploaded proof exceeds 1.5 MB limit.")
      .optional()
      .nullable()
      .refine((val) => {
        if (!val) return true;
        return (
          val.startsWith("https://") ||
          val.startsWith("http://") ||
          /^data:(image\/(png|jpeg|jpg|webp)|application\/pdf);base64,/i.test(
            val
          )
        );
      }, "Proof must be an HTTP(S) URL, image (PNG/JPG/WEBP), or PDF upload."),
  })
  .refine((d) => new Date(d.endDate).getTime() >= new Date(d.startDate).getTime(), {
    message: "End date cannot be earlier than start date.",
    path: ["endDate"],
  });

export type ApplyExemptionInput = z.infer<typeof applyExemptionSchema>;

export const reviewExemptionSchema = z.object({
  exemptionId: z.string().trim().min(1, "Exemption ID is required."),
  decision: z.enum(["APPROVE", "REJECT"]),
  remarks: z
    .string()
    .trim()
    .min(3, "Mandatory review remarks (at least 3 characters).")
    .max(500, "Remarks must be under 500 characters."),
});

export type ReviewExemptionInput = z.infer<typeof reviewExemptionSchema>;

export interface ExemptionItem {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  regNo: string | null;
  department: string | null;
  type: ExemptionType;
  subjectCode: string;
  startDate: string;
  endDate: string;
  missedLecturesCount: number;
  reason: string;
  documentUrl: string | null;
  status: ExemptionStatus;
  reviewRemarks: string | null;
  reviewedAt: string | null;
  reviewerName: string | null;
  reviewerRole: string | null;
  createdAt: string;
}

function mapExemptionRow(row: {
  id: string;
  studentId: string;
  type: ExemptionType;
  subjectCode: string;
  startDate: Date;
  endDate: Date;
  missedLecturesCount: number;
  reason: string;
  documentUrl: string | null;
  status: ExemptionStatus;
  reviewRemarks: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  reviewer: { name: string; role: string } | null;
  studentProfile: {
    regNo: string | null;
    student: {
      name: string;
      email: string;
      department: string | null;
    };
  };
}): ExemptionItem {
  return {
    id: row.id,
    studentId: row.studentId,
    studentName: row.studentProfile.student.name,
    studentEmail: row.studentProfile.student.email,
    regNo: row.studentProfile.regNo ?? null,
    department: row.studentProfile.student.department ?? null,
    type: row.type,
    subjectCode: row.subjectCode,
    startDate: row.startDate.toISOString(),
    endDate: row.endDate.toISOString(),
    missedLecturesCount: row.missedLecturesCount,
    reason: row.reason,
    documentUrl: row.documentUrl,
    status: row.status,
    reviewRemarks: row.reviewRemarks,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    reviewerName: row.reviewer?.name ?? null,
    reviewerRole: row.reviewer?.role ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

const exemptionSelect = {
  id: true,
  studentId: true,
  type: true,
  subjectCode: true,
  startDate: true,
  endDate: true,
  missedLecturesCount: true,
  reason: true,
  documentUrl: true,
  status: true,
  reviewRemarks: true,
  reviewedAt: true,
  createdAt: true,
  reviewer: { select: { name: true, role: true } },
  studentProfile: {
    select: {
      regNo: true,
      student: {
        select: { name: true, email: true, department: true },
      },
    },
  },
} as const;

export async function getStudentExemptionsData(studentId: string) {
  const [exemptions, enrollments, academicRecords] = await Promise.all([
    prisma.attendanceExemption.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      select: exemptionSelect,
    }),
    prisma.enrollment.findMany({
      where: { studentId },
      select: {
        subject: { select: { id: true, code: true, name: true } },
      },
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
        subject: { select: { code: true, name: true } },
      },
    }),
  ]);

  const subjectMap = new Map<string, { code: string; name: string }>();
  for (const e of enrollments) {
    subjectMap.set(e.subject.code, {
      code: e.subject.code,
      name: e.subject.name,
    });
  }
  for (const r of academicRecords) {
    if (!subjectMap.has(r.subject.code)) {
      subjectMap.set(r.subject.code, {
        code: r.subject.code,
        name: r.subject.name,
      });
    }
  }

  const items = exemptions.map(mapExemptionRow);
  const approved = items.filter((i) => i.status === "APPROVED");
  const pending = items.filter((i) => i.status === "PENDING");
  const lecturesCompensated = approved.reduce(
    (sum, i) => sum + i.missedLecturesCount,
    0
  );

  const attendanceComparison = computeOverallCompensatedAttendance(
    academicRecords.map((r) => ({
      subjectId: r.subjectId,
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      period: r.period,
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      attendancePct: r.attendancePct,
    })),
    approved.map((a) => ({
      subjectCode: a.subjectCode,
      missedLecturesCount: a.missedLecturesCount,
    })),
    75
  );

  return {
    items,
    subjects: [...subjectMap.values()].sort((a, b) =>
      a.code.localeCompare(b.code)
    ),
    metrics: {
      totalApplied: items.length,
      approvedCount: approved.length,
      pendingCount: pending.length,
      lecturesCompensated,
    },
    attendanceComparison,
  };
}

export async function getApprovedExemptionCredits(studentId: string) {
  const rows = await prisma.attendanceExemption.findMany({
    where: { studentId, status: "APPROVED" },
    select: { subjectCode: true, missedLecturesCount: true },
  });
  return rows;
}

export async function getTeacherExemptionsQueue(user: SessionUser) {
  const scopeWhere = getTeacherStudentScopeWhere(user);
  const rows = await prisma.attendanceExemption.findMany({
    where: {
      studentProfile: {
        student: scopeWhere,
      },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    select: exemptionSelect,
  });

  const items = rows.map(mapExemptionRow);
  return {
    items,
    metrics: {
      total: items.length,
      pending: items.filter((i) => i.status === "PENDING").length,
      approved: items.filter((i) => i.status === "APPROVED").length,
      rejected: items.filter((i) => i.status === "REJECTED").length,
      lecturesCompensated: items
        .filter((i) => i.status === "APPROVED")
        .reduce((sum, i) => sum + i.missedLecturesCount, 0),
    },
  };
}

export async function getHodExemptionsQueue(user: SessionUser) {
  if (!user.department || !user.department.trim()) {
    throw new PermissionError(
      "Department is not configured for this HOD account.",
      403
    );
  }

  const rows = await prisma.attendanceExemption.findMany({
    where: {
      studentProfile: {
        student: {
          role: "STUDENT",
          active: true,
          department: user.department,
        },
      },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    select: exemptionSelect,
  });

  const items = rows.map(mapExemptionRow);
  return {
    department: user.department,
    items,
    metrics: {
      total: items.length,
      pending: items.filter((i) => i.status === "PENDING").length,
      approved: items.filter((i) => i.status === "APPROVED").length,
      rejected: items.filter((i) => i.status === "REJECTED").length,
      lecturesCompensated: items
        .filter((i) => i.status === "APPROVED")
        .reduce((sum, i) => sum + i.missedLecturesCount, 0),
    },
  };
}
