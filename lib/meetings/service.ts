import type { MeetingRequestStatus, RiskLevel } from "@prisma/client";
import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { MEETING_TOPICS } from "@/lib/meetings/constants";

export { MEETING_TOPICS };

export const MEETING_REQUEST_RATE_LIMIT = {
  maxAttempts: 10,
  windowMs: 60 * 60 * 1000, // 10 requests per hour per student
} as const;

function isValidDateString(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

export function parseOptionalDate(value?: string | null): Date | null {
  if (!value || !value.trim()) return null;
  const parsed = new Date(value.trim());
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export const createMeetingRequestSchema = z.object({
  targetRole: z.enum(["MENTOR", "HOD"]),
  topic: z
    .string()
    .trim()
    .min(3, "Topic must be at least 3 characters.")
    .max(120, "Topic cannot exceed 120 characters."),
  message: z
    .string()
    .trim()
    .min(5, "Please provide a brief message (at least 5 characters).")
    .max(1000, "Message cannot exceed 1000 characters."),
  preferredDate: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || isValidDateString(val), {
      message: "Preferred date/time must be a valid date.",
    }),
});

export type CreateMeetingRequestInput = z.infer<typeof createMeetingRequestSchema>;

export const respondMeetingRequestSchema = z
  .object({
    requestId: z.string().trim().min(1, "Request ID is required."),
    status: z.enum(["APPROVED", "RESCHEDULED", "DECLINED", "COMPLETED"]),
    scheduledDate: z
      .string()
      .trim()
      .optional()
      .refine((val) => !val || isValidDateString(val), {
        message: "Scheduled date/time must be a valid date.",
      }),
    venueOrLink: z
      .string()
      .trim()
      .max(200, "Venue or link cannot exceed 200 characters.")
      .optional(),
    responseNote: z
      .string()
      .trim()
      .max(500, "Response note cannot exceed 500 characters.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "APPROVED" || data.status === "RESCHEDULED") {
      if (!data.scheduledDate || !data.scheduledDate.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["scheduledDate"],
          message: `A scheduled date and time is required when ${
            data.status === "APPROVED" ? "approving" : "rescheduling"
          } a meeting.`,
        });
      }
    }
  });

export type RespondMeetingRequestInput = z.infer<typeof respondMeetingRequestSchema>;

export type ResolvedMeetingTarget =
  | {
      ok: true;
      student: { id: string; name: string; department: string | null };
      target: { id: string; name: string; role: "MENTOR" | "HOD" };
    }
  | { ok: false; error: string };

/**
 * Resolves the target recipient for a student meeting request:
 * - MENTOR -> student's assigned mentor (must be active)
 * - HOD -> active HOD matching the student's department
 */
export async function resolveMeetingTarget(
  studentId: string,
  targetRole: "MENTOR" | "HOD"
): Promise<ResolvedMeetingTarget> {
  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, name: true, mentorId: true, department: true },
  });

  if (!student) {
    return { ok: false, error: "Student account not found." };
  }

  if (targetRole === "MENTOR") {
    if (!student.mentorId) {
      return {
        ok: false,
        error: "You do not have an assigned mentor yet. Please contact admin.",
      };
    }

    const mentor = await prisma.user.findFirst({
      where: { id: student.mentorId, active: true },
      select: { id: true, name: true },
    });

    if (!mentor) {
      return {
        ok: false,
        error: "Your assigned mentor account is currently inactive or unavailable.",
      };
    }

    return {
      ok: true,
      student: { id: student.id, name: student.name, department: student.department },
      target: { id: mentor.id, name: mentor.name, role: "MENTOR" },
    };
  }

  if (!student.department || !student.department.trim()) {
    return {
      ok: false,
      error: "Your department is not configured, so a Department HOD cannot be matched.",
    };
  }

  const hod = await prisma.user.findFirst({
    where: {
      role: "HOD",
      active: true,
      department: student.department,
    },
    select: { id: true, name: true },
    orderBy: { createdAt: "asc" },
  });

  if (!hod) {
    return {
      ok: false,
      error: `No active HOD is currently available for department ${student.department}.`,
    };
  }

  return {
    ok: true,
    student: { id: student.id, name: student.name, department: student.department },
    target: { id: hod.id, name: hod.name, role: "HOD" },
  };
}

export interface StaffMeetingRequestItem {
  id: string;
  targetRole: "MENTOR" | "HOD";
  topic: string;
  message: string;
  preferredDate: string | null;
  status: MeetingRequestStatus;
  scheduledDate: string | null;
  venueOrLink: string | null;
  responseNote: string | null;
  createdAt: string;
  updatedAt: string;
  student: {
    id: string;
    name: string;
    email: string;
    department: string | null;
    regNo: string | null;
    section: string | null;
    riskLevel: RiskLevel;
  };
}

export async function getStaffMeetingRequests(
  targetUserId: string,
  targetRole: "MENTOR" | "HOD"
): Promise<StaffMeetingRequestItem[]> {
  const rows = await prisma.meetingRequest.findMany({
    where: { targetUserId, targetRole },
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      targetRole: true,
      topic: true,
      message: true,
      preferredDate: true,
      status: true,
      scheduledDate: true,
      venueOrLink: true,
      responseNote: true,
      createdAt: true,
      updatedAt: true,
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          department: true,
          studentProfile: {
            select: { regNo: true, section: true },
          },
          riskScores: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { level: true },
          },
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    targetRole: row.targetRole as "MENTOR" | "HOD",
    topic: row.topic,
    message: row.message,
    preferredDate: row.preferredDate ? row.preferredDate.toISOString() : null,
    status: row.status,
    scheduledDate: row.scheduledDate ? row.scheduledDate.toISOString() : null,
    venueOrLink: row.venueOrLink,
    responseNote: row.responseNote,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    student: {
      id: row.student.id,
      name: row.student.name,
      email: row.student.email,
      department: row.student.department,
      regNo: row.student.studentProfile?.regNo ?? null,
      section: row.student.studentProfile?.section ?? null,
      riskLevel: row.student.riskScores[0]?.level ?? "LOW",
    },
  }));
}

function buildStudentNotificationMessage(params: {
  responderLabel: string;
  topic: string;
  status: "APPROVED" | "RESCHEDULED" | "DECLINED" | "COMPLETED";
  scheduledDate: Date | null;
  venueOrLink: string | null;
}): string {
  const statusVerb: Record<typeof params.status, string> = {
    APPROVED: "approved",
    RESCHEDULED: "rescheduled",
    DECLINED: "declined",
    COMPLETED: "marked completed",
  };

  const parts = [
    `${params.responderLabel} ${statusVerb[params.status]} your meeting request (${params.topic})`,
  ];

  if (params.scheduledDate) {
    parts.push(
      `for ${params.scheduledDate.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })}`
    );
  }

  if (params.venueOrLink) {
    parts.push(`at ${params.venueOrLink}`);
  }

  return `${parts.join(" ")}.`;
}

export async function persistMeetingRequestResponse(params: {
  actorId: string;
  actorRole: "MENTOR" | "HOD";
  responderLabel: string;
  studentId: string;
  topic: string;
  parsed: RespondMeetingRequestInput;
}): Promise<void> {
  const scheduledDate =
    params.parsed.status === "APPROVED" || params.parsed.status === "RESCHEDULED"
      ? parseOptionalDate(params.parsed.scheduledDate)
      : undefined;
  const venueOrLink = params.parsed.venueOrLink?.trim() || null;
  const responseNote = params.parsed.responseNote?.trim() || null;

  const updated = await prisma.meetingRequest.update({
    where: { id: params.parsed.requestId },
    data: {
      status: params.parsed.status,
      ...(scheduledDate !== undefined ? { scheduledDate } : {}),
      ...(params.parsed.venueOrLink !== undefined ? { venueOrLink } : {}),
      ...(params.parsed.responseNote !== undefined ? { responseNote } : {}),
    },
    select: {
      id: true,
      scheduledDate: true,
      venueOrLink: true,
    },
  });

  await prisma.alert.create({
    data: {
      userId: params.studentId,
      studentId: params.studentId,
      message: buildStudentNotificationMessage({
        responderLabel: params.responderLabel,
        topic: params.topic,
        status: params.parsed.status,
        scheduledDate: updated.scheduledDate,
        venueOrLink: updated.venueOrLink,
      }),
      read: false,
    },
  });

  await logAudit({
    actorId: params.actorId,
    action: "MEETING_REQUEST_UPDATED",
    entity: "MeetingRequest",
    entityId: updated.id,
    metadata: {
      actorRole: params.actorRole,
      status: params.parsed.status,
      hasScheduledDate: Boolean(updated.scheduledDate),
    },
  });
}
