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
