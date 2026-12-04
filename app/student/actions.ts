"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { PermissionError, requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  createMeetingRequestSchema,
  MEETING_REQUEST_RATE_LIMIT,
  parseOptionalDate,
  resolveMeetingTarget,
  type CreateMeetingRequestInput,
} from "@/lib/meetings/service";
import {
  normalizePhoneDigits,
  updateStudentSelfProfileSchema,
  type UpdateStudentSelfProfileInput,
} from "@/lib/student/profile-validation";
import { computeOverallAttendance } from "@/lib/attendance";
import { resolveExamTerm } from "@/lib/admit-card";
import {
  applyExemptionSchema,
  type ApplyExemptionInput,
} from "@/lib/exemptions";

// ─── Toggle my own ActionItem ─────────────────────────────────────────────────

const ToggleSchema = z.object({
  actionItemId: z.string().min(1),
  done: z.boolean(),
});

export async function toggleMyActionItemAction(
  actionItemId: string,
  done: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const parsed = ToggleSchema.safeParse({ actionItemId, done });
  if (!parsed.success) return { ok: false, error: "Invalid input." };

  // Verify this action item belongs to an intervention for this student
  const item = await prisma.actionItem.findUnique({
    where: { id: actionItemId },
    select: {
      id: true,
      intervention: { select: { studentId: true } },
    },
  });

  if (!item) return { ok: false, error: "Action item not found." };
  if (item.intervention.studentId !== user.id) {
    return { ok: false, error: "You can only update your own action items." };
  }

  await prisma.actionItem.update({
    where: { id: actionItemId },
    data: { done },
  });

  await logAudit({
    actorId: user.id,
    action: done ? "ACTION_ITEM_COMPLETED" : "ACTION_ITEM_REOPENED",
    entity: "ActionItem",
    entityId: actionItemId,
    metadata: { done },
  });

  return { ok: true };
}

// ─── Request a meeting (creates Alert for mentor) ─────────────────────────────

const RequestMeetingSchema = z.object({
  message: z.string().min(5, "Please provide a brief message (at least 5 characters).").max(500),
});

export async function requestMeetingAction(
  message: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const parsed = RequestMeetingSchema.safeParse({ message });
  if (!parsed.success) {
    const errs = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      error: Array.isArray(errs.message) && errs.message.length > 0
        ? errs.message[0]
        : "Invalid input.",
    };
  }

  // mentorId is not stored in JWT session — fetch from DB
  const studentRow = await prisma.user.findUnique({
    where: { id: user.id },
    select: { mentorId: true, name: true },
  });

  if (!studentRow?.mentorId) {
    return { ok: false, error: "You do not have an assigned mentor yet. Please contact admin." };
  }

  await prisma.alert.create({
    data: {
      userId: studentRow.mentorId,
      studentId: user.id,
      message: `Meeting request from ${studentRow.name}: ${message}`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "STUDENT_MEETING_REQUEST",
    entity: "User",
    entityId: user.id,
    metadata: { mentorId: studentRow.mentorId, messageLength: message.length },
  });

  return { ok: true };
}

// ─── Structured Meeting Request (Mentor or Department HOD) ───────────────────

export async function createMeetingRequestAction(
  input: CreateMeetingRequestInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const parsed = createMeetingRequestSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue?.message ?? "Invalid meeting request input.",
    };
  }

  const rate = await consumeRateLimit({
    key: `meeting-req:${user.id}`,
    maxAttempts: MEETING_REQUEST_RATE_LIMIT.maxAttempts,
    windowMs: MEETING_REQUEST_RATE_LIMIT.windowMs,
  });

  if (!rate.allowed) {
    const mins = Math.max(1, Math.ceil(rate.retryAfterSeconds / 60));
    return {
      ok: false,
      error: `Too many meeting requests. Please wait about ${mins} minute${mins === 1 ? "" : "s"} and try again.`,
    };
  }

  const resolved = await resolveMeetingTarget(user.id, parsed.data.targetRole);
  if (!resolved.ok) {
    return { ok: false, error: resolved.error };
  }

  const preferredDate = parseOptionalDate(parsed.data.preferredDate);

  const created = await prisma.meetingRequest.create({
    data: {
      studentId: user.id,
      targetUserId: resolved.target.id,
      targetRole: resolved.target.role,
      topic: parsed.data.topic,
      message: parsed.data.message,
      preferredDate,
      status: "PENDING",
    },
    select: { id: true },
  });

  await prisma.alert.create({
    data: {
      userId: resolved.target.id,
      studentId: user.id,
      message: `Meeting request (${parsed.data.topic}) from ${resolved.student.name}: ${parsed.data.message.slice(0, 140)}`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "MEETING_REQUEST_CREATED",
    entity: "MeetingRequest",
    entityId: created.id,
    metadata: {
      targetUserId: resolved.target.id,
      targetRole: resolved.target.role,
      topic: parsed.data.topic,
      hasPreferredDate: Boolean(preferredDate),
    },
  });

  revalidatePath("/student/meetings");
  revalidatePath("/mentor");
  revalidatePath("/mentor/meetings");
  revalidatePath("/hod");
  revalidatePath("/hod/meetings");

  return { ok: true, id: created.id };
}

// ─── Update my assigned StudentTask status ───────────────────────────────────

const UpdateMyTaskStatusSchema = z.object({
  taskId: z.string().trim().min(1, "Task ID is required."),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]),
});

export async function updateMyTaskStatusAction(input: {
  taskId: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const parsed = UpdateMyTaskStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid task update.",
    };
  }

  const { taskId, status } = parsed.data;

  const task = await prisma.studentTask.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      studentId: true,
      assignedById: true,
      title: true,
      status: true,
      student: { select: { name: true } },
    },
  });

  if (!task) {
    return { ok: false, error: "Task not found." };
  }

  if (task.studentId !== user.id) {
    throw new PermissionError("You can only update your own tasks.", 403);
  }

  await prisma.studentTask.update({
    where: { id: task.id },
    data: { status },
  });

  await logAudit({
    actorId: user.id,
    action: "STUDENT_TASK_STATUS_UPDATED",
    entity: "StudentTask",
    entityId: task.id,
    metadata: {
      fromStatus: task.status,
      toStatus: status,
    },
  });

  if (status === "COMPLETED" && task.assignedById) {
    const studentName = task.student?.name ?? user.name ?? "Student";
    await prisma.alert.create({
      data: {
        userId: task.assignedById,
        studentId: user.id,
        message: `${studentName} completed task: ${task.title}`,
        read: false,
      },
    });
  }

  revalidatePath("/student");
  revalidatePath("/student/action-plan");
  revalidatePath("/teacher/tasks-notes");
  revalidatePath("/mentor");
  revalidatePath("/hod");

  return { ok: true };
}

// ─── Mark my own alert as read ────────────────────────────────────────────────

export async function markMyAlertReadAction(
  alertId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const alert = await prisma.alert.findUnique({
    where: { id: alertId },
    select: { userId: true },
  });

  if (!alert) return { ok: false, error: "Alert not found." };
  if (alert.userId !== user.id) {
    return { ok: false, error: "You can only dismiss your own alerts." };
  }

  await prisma.alert.update({ where: { id: alertId }, data: { read: true } });
  revalidatePath("/student", "layout");

  return { ok: true };
}

// ─── Request data deletion / anonymisation ───────────────────────────────────

export async function requestAccountDeletionAction(
  note?: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const existing = await prisma.deletionRequest.findFirst({
    where: { studentId: user.id, status: "PENDING" },
    select: { id: true },
  });

  if (existing) {
    return {
      ok: false,
      error: "You already have a pending deletion request.",
    };
  }

  const created = await prisma.deletionRequest.create({
    data: {
      studentId: user.id,
      status: "PENDING",
      note: note?.trim() ? note.trim().slice(0, 500) : null,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "STUDENT_DELETION_REQUESTED",
    entity: "DeletionRequest",
    entityId: created.id,
    metadata: {},
  });

  return { ok: true };
}

// ─── Self-Service Profile Update ─────────────────────────────────────────────

export async function updateStudentSelfProfile(
  input: UpdateStudentSelfProfileInput
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const parsed = updateStudentSelfProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid profile input.",
    };
  }

  const data = parsed.data;
  const phone = data.phone.trim() ? normalizePhoneDigits(data.phone) : null;
  const address = data.address?.trim() || null;
  const permanentAddress = data.permanentAddress?.trim() || null;
  const avatarUrl = data.avatarUrl?.trim() || null;

  const emPerson = data.emergencyContactPerson?.trim() ?? "";
  const emPhone = data.emergencyContactPhone?.trim()
    ? normalizePhoneDigits(data.emergencyContactPhone)
    : "";

  let emergencyContact: string | null = null;
  if (emPerson && emPhone) {
    emergencyContact = `${emPerson} (${emPhone})`;
  } else if (emPerson) {
    emergencyContact = emPerson;
  } else if (emPhone) {
    emergencyContact = emPhone;
  } else if (data.emergencyContact?.trim()) {
    emergencyContact = data.emergencyContact.trim();
  }

  await prisma.studentProfile.upsert({
    where: { studentId: user.id },
    create: {
      studentId: user.id,
      phone,
      address,
      permanentAddress,
      avatarUrl,
      emergencyContact,
    },
    update: {
      phone,
      address,
      permanentAddress,
      avatarUrl,
      emergencyContact,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "STUDENT_SELF_PROFILE_UPDATED",
    entity: "User",
    entityId: user.id,
    metadata: {
      hasPhone: Boolean(phone),
      hasAddress: Boolean(address),
      hasPermanentAddress: Boolean(permanentAddress),
      hasAvatar: Boolean(avatarUrl),
      hasEmergencyContact: Boolean(emergencyContact),
    },
  });

  revalidatePath("/student");
  revalidatePath("/student/profile");
  revalidatePath(`/mentor/students/${user.id}`);
  revalidatePath(`/teacher/students/${user.id}`);
  revalidatePath(`/hod/students/${user.id}`);
  revalidatePath(`/admin/students/${user.id}`);

  return { ok: true, message: "Profile updated successfully." };
}

// ─── Submit Exam Admit Card Condonation Request ──────────────────────────────

const CondonationRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please explain your reason (at least 5 characters).")
    .max(500, "Reason cannot exceed 500 characters."),
});

export async function submitCondonationRequestAction(
  reason: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const parsed = CondonationRequestSchema.safeParse({ reason });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid condonation reason.",
    };
  }

  const student = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      department: true,
      studentProfile: { select: { currentSemester: true } },
      academicRecords: {
        select: {
          subjectId: true,
          period: true,
          lecturesHeld: true,
          lecturesAttended: true,
          attendancePct: true,
        },
      },
    },
  });

  if (!student) {
    return { ok: false, error: "Student account not found." };
  }

  const overall = computeOverallAttendance(student.academicRecords, 75);
  const pct = overall.totalSubjects > 0 ? overall.overallAttendancePct : 0;

  if (pct < 65 || pct >= 75) {
    return {
      ok: false,
      error:
        pct >= 75
          ? "Your attendance is already 75% or above — no condonation is needed."
          : "Condonation requests are only available for attendance between 65% and 74.9%.",
    };
  }

  const term = resolveExamTerm(student.studentProfile?.currentSemester);

  await prisma.studentProfile.upsert({
    where: { studentId: student.id },
    create: { studentId: student.id },
    update: {},
  });

  const saved = await prisma.admitCardCondonation.upsert({
    where: { studentId_term: { studentId: student.id, term } },
    create: {
      studentId: student.id,
      term,
      attendancePct: pct,
      status: "PENDING",
      reason: parsed.data.reason,
    },
    update: {
      attendancePct: pct,
      status: "PENDING",
      reason: parsed.data.reason,
    },
    select: { id: true },
  });

  if (student.department) {
    const hods = await prisma.user.findMany({
      where: { role: "HOD", active: true, department: student.department },
      select: { id: true },
    });
    for (const h of hods) {
      await prisma.alert.create({
        data: {
          userId: h.id,
          studentId: student.id,
          message: `Exam condonation request (${pct.toFixed(1)}%) submitted by ${student.name}: ${parsed.data.reason}`,
          read: false,
        },
      });
    }
  }

  await logAudit({
    actorId: user.id,
    action: "ADMIT_CARD_CONDONATION_SUBMITTED",
    entity: "AdmitCardCondonation",
    entityId: saved.id,
    metadata: { term, attendancePct: pct },
  });

  revalidatePath("/student/admit-card");
  revalidatePath("/hod/condonation");
  revalidatePath("/hod");

  return { ok: true };
}

// ─── Apply for Official Duty (OD) / Medical Exemption ────────────────────────

export async function applyExemption(
  input: ApplyExemptionInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("STUDENT");

  const parsed = applyExemptionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid exemption request.",
    };
  }

  const data = parsed.data;

  const student = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, name: true, department: true, mentorId: true },
  });

  if (!student) {
    return { ok: false, error: "Student account not found." };
  }

  await prisma.studentProfile.upsert({
    where: { studentId: student.id },
    create: { studentId: student.id },
    update: {},
  });

  const created = await prisma.attendanceExemption.create({
    data: {
      studentId: student.id,
      type: data.type,
      subjectCode: data.subjectCode.toUpperCase(),
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      missedLecturesCount: data.missedLecturesCount,
      reason: data.reason,
      documentUrl: data.documentUrl?.trim() || null,
      status: "PENDING",
    },
    select: { id: true },
  });

  const notifyIds = new Set<string>();
  if (student.mentorId) {
    notifyIds.add(student.mentorId);
  }
  if (student.department) {
    const hods = await prisma.user.findMany({
      where: { role: "HOD", active: true, department: student.department },
      select: { id: true },
    });
    for (const h of hods) {
      notifyIds.add(h.id);
    }
  }

  for (const recipientId of notifyIds) {
    await prisma.alert.create({
      data: {
        userId: recipientId,
        studentId: student.id,
        message: `OD/Medical exemption request (${data.subjectCode.toUpperCase()}, ${data.missedLecturesCount} lectures) submitted by ${student.name}.`,
        read: false,
      },
    });
  }

  await logAudit({
    actorId: user.id,
    action: "ATTENDANCE_EXEMPTION_APPLIED",
    entity: "AttendanceExemption",
    entityId: created.id,
    metadata: {
      type: data.type,
      subjectCode: data.subjectCode.toUpperCase(),
      missedLecturesCount: data.missedLecturesCount,
      hasDocumentProof: Boolean(data.documentUrl?.trim()),
    },
  });

  revalidatePath("/student/exemptions");
  revalidatePath("/student/subjects");
  revalidatePath("/teacher/exemptions");
  revalidatePath("/hod/exemptions");
  revalidatePath("/teacher");
  revalidatePath("/hod");

  return { ok: true, id: created.id };
}
