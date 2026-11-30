"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import {
  DEFAULT_RETENTION_SETTINGS,
  monthsAgoDate,
  monthsAgoPeriodString,
  RETENTION_SETTINGS_KEY,
  type RetentionSettings,
} from "@/lib/admin/privacy";

const DecideSchema = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: z.string().trim().max(500).optional(),
});

export async function decideDeletionRequestAction(input: {
  requestId: string;
  decision: "APPROVED" | "REJECTED";
  note?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");
  const parsed = DecideSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid deletion decision input." };
  }

  const reqRow = await prisma.deletionRequest.findUnique({
    where: { id: parsed.data.requestId },
    select: { id: true, studentId: true, status: true },
  });

  if (!reqRow) {
    return { ok: false, error: "Deletion request not found." };
  }
  if (reqRow.status !== "PENDING") {
    return { ok: false, error: "This request has already been processed." };
  }

  if (parsed.data.decision === "REJECTED") {
    await prisma.deletionRequest.update({
      where: { id: reqRow.id },
      data: {
        status: "REJECTED",
        decidedById: actor.id,
        note: parsed.data.note ?? null,
      },
    });
  } else {
    const shortId = reqRow.studentId.slice(-6);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: reqRow.studentId },
        data: {
          name: `Anonymised Student ${shortId}`,
          email: `anon-${reqRow.studentId}@deleted.local`,
          active: false,
          mentorId: null,
        },
      }),
      prisma.intervention.updateMany({
        where: { studentId: reqRow.studentId },
        data: {
          notes: "[redacted]",
          sharedNotes: null,
        },
      }),
      prisma.deletionRequest.update({
        where: { id: reqRow.id },
        data: {
          status: "DONE",
          decidedById: actor.id,
          note: parsed.data.note ?? "Anonymised and notes removed",
        },
      }),
    ]);
  }

  await logAudit({
    actorId: actor.id,
    action: "DELETION_REQUEST_DECIDED",
    entity: "DeletionRequest",
    entityId: reqRow.id,
    metadata: {
      studentId: reqRow.studentId,
      decision: parsed.data.decision,
    },
  });

  revalidatePath("/admin/privacy");
  return { ok: true };
}

const RetentionSchema = z.object({
  auditLogMonths: z.coerce.number().int().min(1).max(120),
  emailLogMonths: z.coerce.number().int().min(1).max(120),
  academicRecordMonths: z.coerce.number().int().min(1).max(120),
});

export async function saveRetentionSettingsAction(
  input: RetentionSettings
): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");
  const parsed = RetentionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid retention settings.",
    };
  }

  await prisma.setting.upsert({
    where: { key: RETENTION_SETTINGS_KEY },
    update: { value: parsed.data as unknown as Prisma.InputJsonValue },
    create: {
      key: RETENTION_SETTINGS_KEY,
      value: parsed.data as unknown as Prisma.InputJsonValue,
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "RETENTION_SETTINGS_UPDATED",
    entity: "Setting",
    entityId: RETENTION_SETTINGS_KEY,
    metadata: parsed.data,
  });

  revalidatePath("/admin/privacy");
  return { ok: true };
}

export async function runRetentionCleanupAction(dryRun: boolean): Promise<{
  ok: true;
  dryRun: boolean;
  auditLogsCount: number;
  emailLogsCount: number;
  academicRecordsCount: number;
}> {
  const actor = await requireRole("ADMIN");

  const existing = await prisma.setting.findUnique({
    where: { key: RETENTION_SETTINGS_KEY },
  });
  const settings: RetentionSettings =
    existing && existing.value && typeof existing.value === "object"
      ? {
          ...DEFAULT_RETENTION_SETTINGS,
          ...(existing.value as Partial<RetentionSettings>),
        }
      : DEFAULT_RETENTION_SETTINGS;

  const auditCutoff = monthsAgoDate(settings.auditLogMonths);
  const emailCutoff = monthsAgoDate(settings.emailLogMonths);
  const periodCutoff = monthsAgoPeriodString(settings.academicRecordMonths);

  if (dryRun) {
    const [auditLogsCount, emailLogsCount, academicRecordsCount] =
      await Promise.all([
        prisma.auditLog.count({ where: { createdAt: { lt: auditCutoff } } }),
        prisma.emailLog.count({ where: { createdAt: { lt: emailCutoff } } }),
        prisma.academicRecord.count({ where: { period: { lt: periodCutoff } } }),
      ]);
    return {
      ok: true,
      dryRun: true,
      auditLogsCount,
      emailLogsCount,
      academicRecordsCount,
    };
  }

  const [auditRes, emailRes, recordRes] = await prisma.$transaction([
    prisma.auditLog.deleteMany({ where: { createdAt: { lt: auditCutoff } } }),
    prisma.emailLog.deleteMany({ where: { createdAt: { lt: emailCutoff } } }),
    prisma.academicRecord.deleteMany({ where: { period: { lt: periodCutoff } } }),
  ]);

  await logAudit({
    actorId: actor.id,
    action: "RETENTION_CLEANUP_EXECUTED",
    entity: "System",
    entityId: "retention",
    metadata: {
      auditLogsDeleted: auditRes.count,
      emailLogsDeleted: emailRes.count,
      academicRecordsDeleted: recordRes.count,
    },
  });

  revalidatePath("/admin/privacy");
  return {
    ok: true,
    dryRun: false,
    auditLogsCount: auditRes.count,
    emailLogsCount: emailRes.count,
    academicRecordsCount: recordRes.count,
  };
}
