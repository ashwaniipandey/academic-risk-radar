export const RETENTION_SETTINGS_KEY = "privacy.retention";

export interface RetentionSettings {
  auditLogMonths: number;
  emailLogMonths: number;
  academicRecordMonths: number;
}

export const DEFAULT_RETENTION_SETTINGS: RetentionSettings = {
  auditLogMonths: 24,
  emailLogMonths: 12,
  academicRecordMonths: 36,
};

export function monthsAgoDate(months: number, now: Date = new Date()): Date {
  const d = new Date(now);
  d.setMonth(d.getMonth() - months);
  return d;
}

export function monthsAgoPeriodString(months: number, now: Date = new Date()): string {
  const d = monthsAgoDate(months, now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
