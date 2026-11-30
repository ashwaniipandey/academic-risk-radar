import { Resend } from "resend";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const NOTIFICATION_TEMPLATE_KEYS = [
  "invite",
  "password_reset",
  "high_risk_alert",
  "weekly_digest",
  "meeting_reminder",
] as const;

export type NotificationTemplateKey =
  (typeof NOTIFICATION_TEMPLATE_KEYS)[number];

export interface NotificationSettings {
  highRiskAlertEnabled: boolean;
  digestDay: string; // e.g. "Monday"
  digestTime: string; // e.g. "08:00"
  reminderHoursBefore: number;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  highRiskAlertEnabled: true,
  digestDay: "Monday",
  digestTime: "08:00",
  reminderHoursBefore: 24,
};

export const NOTIFICATION_SETTINGS_KEY = "notifications.config";

export const DEFAULT_NOTIFICATION_TEMPLATES: Record<
  NotificationTemplateKey,
  { subject: string; body: string }
> = {
  invite: {
    subject: "Welcome to Academic Risk Radar — Set your password",
    body: "Hello {{name}},\n\nYour Academic Risk Radar account is ready. Please set your password within 1 hour using the link below:\n{{link}}\n\nRegards,\nAcademic Support Portal",
  },
  password_reset: {
    subject: "Academic Risk Radar — Password reset request",
    body: "Hello {{name}},\n\nWe received a request to reset your password. Use the link below within 1 hour:\n{{link}}\n\nIf you did not request this, you can safely ignore this email.",
  },
  high_risk_alert: {
    subject: "High-risk alert: {{studentName}}",
    body: "Hello {{mentorName}},\n\n{{studentName}} has moved into the High Risk band (score: {{score}}). Please review their profile and plan an intervention.\n\nTop indicator: {{reason}}",
  },
  weekly_digest: {
    subject: "Weekly Mentor Digest — {{date}}",
    body: "Hello {{mentorName}},\n\nWeekly summary of your mentees:\n- High-risk students: {{highRiskCount}}\n- Overdue follow-ups: {{overdueCount}}\n\nStudents needing attention: {{studentNames}}\n\nPlease log in to the Mentor Portal to follow up.",
  },
  meeting_reminder: {
    subject: "Upcoming mentoring meeting reminder",
    body: "Hello {{name}},\n\nThis is a reminder of your upcoming mentoring session scheduled for {{meetingDate}}.",
  },
};

export function renderTemplate(
  template: string,
  variables: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const val = variables[key];
    return val !== undefined ? String(val) : "";
  });
}

export async function getOrCreateNotificationSettings(): Promise<NotificationSettings> {
  const existing = await prisma.setting.findUnique({
    where: { key: NOTIFICATION_SETTINGS_KEY },
  });
  if (existing && existing.value && typeof existing.value === "object") {
    return {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...(existing.value as Partial<NotificationSettings>),
    };
  }
  await prisma.setting.create({
    data: {
      key: NOTIFICATION_SETTINGS_KEY,
      value: DEFAULT_NOTIFICATION_SETTINGS as unknown as Prisma.InputJsonValue,
    },
  });
  return DEFAULT_NOTIFICATION_SETTINGS;
}

export async function getOrCreateNotificationTemplates(): Promise<
  Array<{ key: NotificationTemplateKey; subject: string; body: string }>
> {
  const existing = await prisma.notificationTemplate.findMany();
  const byKey = new Map(existing.map((t) => [t.key, t]));

  const results: Array<{
    key: NotificationTemplateKey;
    subject: string;
    body: string;
  }> = [];

  for (const key of NOTIFICATION_TEMPLATE_KEYS) {
    const found = byKey.get(key);
    if (found) {
      results.push({ key, subject: found.subject, body: found.body });
    } else {
      const def = DEFAULT_NOTIFICATION_TEMPLATES[key];
      await prisma.notificationTemplate.create({
        data: { key, subject: def.subject, body: def.body },
      });
      results.push({ key, subject: def.subject, body: def.body });
    }
  }

  return results;
}

export async function sendTemplatedEmail(params: {
  to: string;
  toUserId?: string | null;
  templateKey: NotificationTemplateKey | string;
  variables?: Record<string, string | number>;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Academic Risk Radar <noreply@example.com>";

  let subject = `Academic Risk Radar (${params.templateKey})`;
  let body = "";

  try {
    const dbTemplate = await prisma.notificationTemplate.findUnique({
      where: { key: params.templateKey },
    });
    const fallback =
      DEFAULT_NOTIFICATION_TEMPLATES[
        params.templateKey as NotificationTemplateKey
      ];
    const rawSubject = dbTemplate?.subject ?? fallback?.subject ?? subject;
    const rawBody = dbTemplate?.body ?? fallback?.body ?? "";
    subject = renderTemplate(rawSubject, params.variables ?? {});
    body = renderTemplate(rawBody, params.variables ?? {});

    if (!apiKey) {
      await prisma.emailLog.create({
        data: {
          toUserId: params.toUserId ?? null,
          template: params.templateKey,
          status: "FAILED",
          error: "RESEND_API_KEY is not configured",
        },
      });
      return { ok: false, error: "RESEND_API_KEY is not configured" };
    }

    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject,
      text: body,
    });

    if (error) {
      await prisma.emailLog.create({
        data: {
          toUserId: params.toUserId ?? null,
          template: params.templateKey,
          status: "FAILED",
          error: error.message ?? "Resend delivery failed",
        },
      });
      return { ok: false, error: error.message };
    }

    await prisma.emailLog.create({
      data: {
        toUserId: params.toUserId ?? null,
        template: params.templateKey,
        status: "SENT",
      },
    });
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Email send error";
    try {
      await prisma.emailLog.create({
        data: {
          toUserId: params.toUserId ?? null,
          template: params.templateKey,
          status: "FAILED",
          error: message,
        },
      });
    } catch {
      // Ignore secondary logging failure
    }
    return { ok: false, error: message };
  }
}
