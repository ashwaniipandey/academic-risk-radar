"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import {
  assertCanViewStudent,
  PermissionError,
  requireRole,
} from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

export async function sendMentorReminderAction(
  studentId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("HOD");
  await assertCanViewStudent(user, studentId);

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, name: true, mentorId: true, department: true },
  });

  if (!student || student.department !== user.department) {
    throw new PermissionError("Access denied to student record", 403);
  }

  if (!student.mentorId) {
    return { ok: false, error: "This student does not have an assigned mentor." };
  }

  await prisma.alert.create({
    data: {
      userId: student.mentorId,
      studentId: student.id,
      message: `HOD reminder: High-risk student ${student.name} has had no intervention in the last 14 days.`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "HOD_MENTOR_REMINDER",
    entity: "User",
    entityId: student.id,
    metadata: { mentorId: student.mentorId, department: user.department },
  });

  revalidatePath("/hod/unattended");
  revalidatePath("/hod");
  return { ok: true };
}

const UpdateEscalationSchema = z.object({
  escalationId: z.string().min(1),
  status: z.enum(["ACKNOWLEDGED", "RESOLVED"]),
  responseNote: z
    .string()
    .trim()
    .min(2, "Please enter a brief response note.")
    .max(1000),
});

export async function updateEscalationStatusAction(input: {
  escalationId: string;
  status: "ACKNOWLEDGED" | "RESOLVED";
  responseNote: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

  const parsed = UpdateEscalationSchema.safeParse(input);
  if (!parsed.success) {
    const errs = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      error:
        (Array.isArray(errs.responseNote) && errs.responseNote[0]) ||
        "Invalid escalation update.",
    };
  }

  const { escalationId, status, responseNote } = parsed.data;

  const escalation = await prisma.escalation.findUnique({
    where: { id: escalationId },
    select: {
      id: true,
      status: true,
      toRole: true,
      intervention: {
        select: {
          id: true,
          mentorId: true,
          student: { select: { id: true, name: true, department: true } },
        },
      },
    },
  });

  if (!escalation) {
    return { ok: false, error: "Escalation not found." };
  }

  if (
    escalation.toRole !== "HOD" ||
    !user.department ||
    escalation.intervention.student.department !== user.department
  ) {
    throw new PermissionError("Access denied to escalation", 403);
  }

  await prisma.escalation.update({
    where: { id: escalationId },
    data: { status },
  });

  await prisma.alert.create({
    data: {
      userId: escalation.intervention.mentorId,
      studentId: escalation.intervention.student.id,
      message: `HOD updated escalation for ${escalation.intervention.student.name} to ${status}: ${responseNote}`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "ESCALATION_STATUS_UPDATED",
    entity: "Escalation",
    entityId: escalation.id,
    metadata: {
      fromStatus: escalation.status,
      toStatus: status,
      responseNote,
      studentId: escalation.intervention.student.id,
    },
  });

  revalidatePath("/hod/escalations");
  revalidatePath("/hod");
  return { ok: true };
}
