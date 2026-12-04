"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  assertCanViewStudent,
  requireRole,
  type SessionUser,
} from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import {
  generateParentTokenSchema,
  getOrCreateActiveParentToken,
  logParentCallSchema,
  type LogParentCallInput,
} from "@/lib/parent-escalation";

export async function markAlertReadAction(
  alertId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const alert = await prisma.alert.findUnique({
    where: { id: alertId },
    select: { id: true, userId: true },
  });

  if (!alert || alert.userId !== actor.id) {
    return { ok: false, error: "Alert not found" };
  }

  await prisma.alert.update({
    where: { id: alertId },
    data: { read: true },
  });

  await logAudit({
    actorId: actor.id,
    action: "ALERT_READ",
    entity: "Alert",
    entityId: alertId,
    metadata: {},
  });

  revalidatePath("/mentor", "layout");
  revalidatePath("/mentor");
  revalidatePath("/mentor/students");
  return { ok: true };
}

export async function generateParentLink(studentId: string): Promise<
  | { ok: true; token: string; urlPath: string; expiresAt: string }
  | { ok: false; error: string }
> {
  const actor = await requireRole("MENTOR");

  const parsed = generateParentTokenSchema.safeParse({ studentId });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid student ID.",
    };
  }

  await assertCanViewStudent(actor, parsed.data.studentId);

  const tokenRecord = await getOrCreateActiveParentToken(
    parsed.data.studentId
  );

  await logAudit({
    actorId: actor.id,
    action: "PARENT_ESCALATION_LINK_GENERATED",
    entity: "ParentEscalationToken",
    entityId: tokenRecord.id,
    metadata: {
      studentId: parsed.data.studentId,
      expiresAt: tokenRecord.expiresAt.toISOString(),
    },
  });

  revalidatePath("/mentor/escalations");

  return {
    ok: true,
    token: tokenRecord.token,
    urlPath: `/parent/${tokenRecord.token}`,
    expiresAt: tokenRecord.expiresAt.toISOString(),
  };
}

export async function logParentCall(
  input: LogParentCallInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const actor = await requireRole("MENTOR");

  const parsed = logParentCallSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid call log details.",
    };
  }

  const data = parsed.data;
  await assertCanViewStudent(actor, data.studentId);

  await prisma.studentProfile.upsert({
    where: { studentId: data.studentId },
    create: { studentId: data.studentId },
    update: {},
  });

  const created = await prisma.parentCallLog.create({
    data: {
      studentId: data.studentId,
      mentorId: actor.id,
      callOutcome: data.callOutcome,
      guardianName: data.guardianName?.trim() || null,
      guardianPhone: data.guardianPhone?.trim() || null,
      remarks: data.remarks,
    },
    select: { id: true },
  });

  await logAudit({
    actorId: actor.id,
    action: "PARENT_CALL_LOGGED",
    entity: "ParentCallLog",
    entityId: created.id,
    metadata: {
      studentId: data.studentId,
      callOutcome: data.callOutcome,
    },
  });

  revalidatePath("/mentor/escalations");
  revalidatePath("/mentor");

  return { ok: true, id: created.id };
}
