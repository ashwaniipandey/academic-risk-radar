"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import {
  NOTIFICATION_SETTINGS_KEY,
  NOTIFICATION_TEMPLATE_KEYS,
  sendTemplatedEmail,
  type NotificationTemplateKey,
} from "@/lib/email";

const TemplateSchema = z.object({
  key: z.enum(NOTIFICATION_TEMPLATE_KEYS),
  subject: z.string().trim().min(1, "Subject is required.").max(200),
  body: z.string().trim().min(1, "Body is required.").max(5000),
});

export async function saveNotificationTemplateAction(input: {
  key: NotificationTemplateKey;
  subject: string;
  body: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");
  const parsed = TemplateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid template.",
    };
  }

  await prisma.notificationTemplate.upsert({
    where: { key: parsed.data.key },
    update: { subject: parsed.data.subject, body: parsed.data.body },
    create: {
      key: parsed.data.key,
      subject: parsed.data.subject,
      body: parsed.data.body,
    },
  });

  // Never log email body in AuditLog
  await logAudit({
    actorId: actor.id,
    action: "NOTIFICATION_TEMPLATE_UPDATED",
    entity: "NotificationTemplate",
    entityId: parsed.data.key,
    metadata: { key: parsed.data.key },
  });

  revalidatePath("/admin/notifications");
  return { ok: true };
}

const SettingsSchema = z.object({
  highRiskAlertEnabled: z.boolean(),
  digestDay: z.string().trim().min(1),
  digestTime: z.string().trim().min(1),
  reminderHoursBefore: z.coerce.number().int().min(1).max(168),
});

export async function saveNotificationSettingsAction(input: {
  highRiskAlertEnabled: boolean;
  digestDay: string;
  digestTime: string;
  reminderHoursBefore: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");
  const parsed = SettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid notification settings.",
    };
  }

  await prisma.setting.upsert({
    where: { key: NOTIFICATION_SETTINGS_KEY },
    update: { value: parsed.data as unknown as Prisma.InputJsonValue },
    create: {
      key: NOTIFICATION_SETTINGS_KEY,
      value: parsed.data as unknown as Prisma.InputJsonValue,
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "NOTIFICATION_SETTINGS_UPDATED",
    entity: "Setting",
    entityId: NOTIFICATION_SETTINGS_KEY,
    metadata: parsed.data,
  });

  revalidatePath("/admin/notifications");
  return { ok: true };
}

export async function sendTestEmailToMeAction(
  templateKey: NotificationTemplateKey
): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");

  const user = await prisma.user.findUnique({
    where: { id: actor.id },
    select: { id: true, name: true, email: true },
  });
  if (!user?.email) {
    return { ok: false, error: "Your admin account has no email address." };
  }

  const res = await sendTemplatedEmail({
    to: user.email,
    toUserId: user.id,
    templateKey,
    variables: {
      name: user.name,
      mentorName: user.name,
      studentName: "Sample Student",
      score: 78,
      reason: "Attendance below 75%",
      date: new Date().toISOString().slice(0, 10),
      highRiskCount: 3,
      overdueCount: 1,
      studentNames: "Sample Student",
      meetingDate: new Date().toLocaleString(),
      link: "https://example.edu/set-password/sample-token",
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "TEST_EMAIL_SENT",
    entity: "NotificationTemplate",
    entityId: templateKey,
    metadata: { ok: res.ok },
  });

  revalidatePath("/admin/notifications");
  if (!res.ok) {
    return { ok: false, error: res.error ?? "Test email failed." };
  }
  return { ok: true };
}
