"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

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
