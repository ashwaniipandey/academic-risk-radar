"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertCanViewStudent,
  requireRole,
  type SessionUser,
} from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { INTERVENTION_TYPES } from "@/lib/mentor/interventions";

const CreateInterventionSchema = z.object({
  studentId: z.string().min(1),
  type: z.enum(INTERVENTION_TYPES),
  meetingDate: z.string().min(1, "Meeting date is required"),
  notes: z.string().trim().min(1, "Private notes are required"),
  sharedNotes: z.string().trim().optional(),
  followUpDate: z.string().optional(),
});

const UpdateStatusSchema = z
  .object({
    interventionId: z.string().min(1),
    status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]),
    outcome: z.enum(["IMPROVED", "NO_CHANGE", "ESCALATED"]).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.status === "RESOLVED" && !val.outcome) {
      ctx.addIssue({
        code: "custom",
        path: ["outcome"],
        message: "Outcome is required when resolving an intervention",
      });
    }
  });

const ActionItemCreateSchema = z.object({
  interventionId: z.string().min(1),
  title: z.string().trim().min(1, "Task title is required"),
  dueDate: z.string().min(1, "Due date is required"),
});

const EscalateSchema = z.object({
  interventionId: z.string().min(1),
  target: z.enum(["HOD", "COUNSELLING"]),
  reason: z.string().trim().min(1, "Escalation reason is required"),
});

const BulkReminderSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1).max(50),
  message: z.string().trim().min(1, "Message is required").max(300),
});

export type MentorActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function createInterventionAction(
  raw: unknown
): Promise<MentorActionResult<{ id: string; baselineRisk: number }>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = CreateInterventionSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  try {
    await assertCanViewStudent(actor, parsed.data.studentId);
  } catch {
    return { ok: false, error: "Forbidden" };
  }

  const latestRisk = await prisma.riskScore.findFirst({
    where: { studentId: parsed.data.studentId },
    orderBy: { createdAt: "desc" },
    select: { score: true },
  });
  const baselineRisk = latestRisk?.score ?? 0;

  const created = await prisma.intervention.create({
    data: {
      studentId: parsed.data.studentId,
      mentorId: actor.id,
      type: parsed.data.type,
      meetingDate: new Date(parsed.data.meetingDate),
      notes: parsed.data.notes,
      sharedNotes: parsed.data.sharedNotes || null,
      status: "OPEN",
      followUpDate: parsed.data.followUpDate
        ? new Date(parsed.data.followUpDate)
        : null,
      baselineRisk,
    },
    select: { id: true, baselineRisk: true },
  });

  await logAudit({
    actorId: actor.id,
    action: "INTERVENTION_CREATED",
    entity: "Intervention",
    entityId: created.id,
    metadata: {
      studentId: parsed.data.studentId,
      type: parsed.data.type,
      baselineRisk,
    },
  });

  revalidatePath(`/mentor/students/${parsed.data.studentId}`);
  revalidatePath("/mentor");
  revalidatePath("/mentor/interventions");
  return { ok: true, data: created };
}

export async function updateInterventionStatusAction(
  raw: unknown
): Promise<MentorActionResult<void>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = UpdateStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const existing = await prisma.intervention.findUnique({
    where: { id: parsed.data.interventionId },
    select: { id: true, mentorId: true, studentId: true },
  });
  if (!existing || existing.mentorId !== actor.id) {
    return { ok: false, error: "Forbidden" };
  }

  await prisma.intervention.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status,
      ...(parsed.data.outcome ? { outcome: parsed.data.outcome } : {}),
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "INTERVENTION_STATUS_UPDATED",
    entity: "Intervention",
    entityId: existing.id,
    metadata: {
      fieldsChanged: parsed.data.outcome ? ["status", "outcome"] : ["status"],
    },
  });

  revalidatePath(`/mentor/students/${existing.studentId}`);
  revalidatePath("/mentor");
  revalidatePath("/mentor/interventions");
  return { ok: true, data: undefined };
}

export async function addActionItemAction(
  raw: unknown
): Promise<MentorActionResult<{ id: string }>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = ActionItemCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const intervention = await prisma.intervention.findUnique({
    where: { id: parsed.data.interventionId },
    select: { id: true, mentorId: true, studentId: true },
  });
  if (!intervention || intervention.mentorId !== actor.id) {
    return { ok: false, error: "Forbidden" };
  }

  const item = await prisma.actionItem.create({
    data: {
      interventionId: intervention.id,
      title: parsed.data.title,
      dueDate: new Date(parsed.data.dueDate),
      done: false,
    },
    select: { id: true },
  });

  await logAudit({
    actorId: actor.id,
    action: "ACTION_ITEM_ADDED",
    entity: "ActionItem",
    entityId: item.id,
    metadata: { interventionId: intervention.id, fieldsChanged: ["title", "dueDate"] },
  });

  revalidatePath(`/mentor/students/${intervention.studentId}`);
  return { ok: true, data: item };
}

export async function toggleActionItemAction(
  actionItemId: string,
  done: boolean
): Promise<MentorActionResult<void>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const item = await prisma.actionItem.findUnique({
    where: { id: actionItemId },
    select: {
      id: true,
      intervention: { select: { mentorId: true, studentId: true } },
    },
  });
  if (!item || item.intervention.mentorId !== actor.id) {
    return { ok: false, error: "Forbidden" };
  }

  await prisma.actionItem.update({
    where: { id: item.id },
    data: { done },
  });

  await logAudit({
    actorId: actor.id,
    action: "ACTION_ITEM_UPDATED",
    entity: "ActionItem",
    entityId: item.id,
    metadata: { fieldsChanged: ["done"] },
  });

  revalidatePath(`/mentor/students/${item.intervention.studentId}`);
  return { ok: true, data: undefined };
}

export async function editActionItemAction(raw: {
  id: string;
  title: string;
  dueDate: string;
}): Promise<MentorActionResult<void>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const title = raw.title?.trim();
  if (!title || !raw.dueDate) {
    return { ok: false, error: "Title and due date are required" };
  }

  const item = await prisma.actionItem.findUnique({
    where: { id: raw.id },
    select: {
      id: true,
      intervention: { select: { mentorId: true, studentId: true } },
    },
  });
  if (!item || item.intervention.mentorId !== actor.id) {
    return { ok: false, error: "Forbidden" };
  }

  await prisma.actionItem.update({
    where: { id: item.id },
    data: { title, dueDate: new Date(raw.dueDate) },
  });

  await logAudit({
    actorId: actor.id,
    action: "ACTION_ITEM_UPDATED",
    entity: "ActionItem",
    entityId: item.id,
    metadata: { fieldsChanged: ["title", "dueDate"] },
  });

  revalidatePath(`/mentor/students/${item.intervention.studentId}`);
  return { ok: true, data: undefined };
}

export async function deleteActionItemAction(
  actionItemId: string
): Promise<MentorActionResult<void>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const item = await prisma.actionItem.findUnique({
    where: { id: actionItemId },
    select: {
      id: true,
      intervention: { select: { mentorId: true, studentId: true } },
    },
  });
  if (!item || item.intervention.mentorId !== actor.id) {
    return { ok: false, error: "Forbidden" };
  }

  await prisma.actionItem.delete({ where: { id: item.id } });

  await logAudit({
    actorId: actor.id,
    action: "ACTION_ITEM_DELETED",
    entity: "ActionItem",
    entityId: item.id,
    metadata: {},
  });

  revalidatePath(`/mentor/students/${item.intervention.studentId}`);
  return { ok: true, data: undefined };
}

export async function escalateInterventionAction(
  raw: unknown
): Promise<MentorActionResult<void>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = EscalateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const intervention = await prisma.intervention.findUnique({
    where: { id: parsed.data.interventionId },
    select: {
      id: true,
      mentorId: true,
      studentId: true,
      student: { select: { name: true, department: true } },
    },
  });
  if (!intervention || intervention.mentorId !== actor.id) {
    return { ok: false, error: "Forbidden" };
  }

  const toRole = parsed.data.target === "HOD" ? "HOD" : "ADMIN";

  // Find HOD of student's department; fallback to ADMINs if none or COUNSELLING
  let recipients =
    parsed.data.target === "HOD" && intervention.student.department
      ? await prisma.user.findMany({
          where: {
            role: "HOD",
            active: true,
            department: intervention.student.department,
          },
          select: { id: true },
        })
      : [];

  if (recipients.length === 0) {
    recipients = await prisma.user.findMany({
      where: { role: "ADMIN", active: true },
      select: { id: true },
    });
  }

  const alertMessage = `Escalation (${parsed.data.target}) for ${intervention.student.name}: ${parsed.data.reason}`;

  await prisma.$transaction([
    prisma.escalation.create({
      data: {
        interventionId: intervention.id,
        fromId: actor.id,
        toRole,
        status: "PENDING",
      },
    }),
    prisma.intervention.update({
      where: { id: intervention.id },
      data: { outcome: "ESCALATED" },
    }),
    ...recipients.map((r) =>
      prisma.alert.create({
        data: {
          userId: r.id,
          studentId: intervention.studentId,
          message: alertMessage,
          read: false,
        },
      })
    ),
  ]);

  await logAudit({
    actorId: actor.id,
    action: "INTERVENTION_ESCALATED",
    entity: "Intervention",
    entityId: intervention.id,
    metadata: {
      target: parsed.data.target,
      recipientCount: recipients.length,
    },
  });

  revalidatePath(`/mentor/students/${intervention.studentId}`);
  revalidatePath("/mentor/interventions");
  return { ok: true, data: undefined };
}

export async function sendBulkReminderAction(
  raw: unknown
): Promise<MentorActionResult<{ count: number }>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = BulkReminderSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const ownedStudents = await prisma.user.findMany({
    where: {
      id: { in: parsed.data.studentIds },
      role: "STUDENT",
      active: true,
      mentorId: actor.id,
    },
    select: { id: true },
  });

  if (ownedStudents.length === 0) {
    return { ok: false, error: "No eligible assigned students selected" };
  }

  await prisma.alert.createMany({
    data: ownedStudents.map((s) => ({
      userId: s.id,
      studentId: s.id,
      message: parsed.data.message,
      read: false,
    })),
  });

  await logAudit({
    actorId: actor.id,
    action: "BULK_REMINDER_SENT",
    entity: "Alert",
    entityId: actor.id,
    metadata: { count: ownedStudents.length },
  });

  revalidatePath("/mentor/students");
  return { ok: true, data: { count: ownedStudents.length } };
}
