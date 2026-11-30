import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { computeRisk } from "@/lib/risk/engine";
import {
  getOrCreateNotificationSettings,
  sendTemplatedEmail,
} from "@/lib/email";
import {
  DEFAULT_RISK_SETTINGS,
  type RiskModelSettings,
} from "@/lib/risk/types";

export const RISK_SETTING_KEY = "risk.model";
const STUDENT_BATCH_SIZE = 100;

export async function getOrCreateRiskSettings(): Promise<RiskModelSettings> {
  const existing = await prisma.setting.findUnique({
    where: { key: RISK_SETTING_KEY },
  });

  if (existing && existing.value) {
    let val: unknown = existing.value;
    if (typeof val === "string") {
      try {
        val = JSON.parse(val);
      } catch {
        val = null;
      }
    }
    if (val && typeof val === "object") {
      return val as unknown as RiskModelSettings;
    }
  }

  // Defaults must only be written on create, never overwrite an existing row
  try {
    const created = await prisma.setting.create({
      data: {
        key: RISK_SETTING_KEY,
        value: DEFAULT_RISK_SETTINGS as unknown as Prisma.InputJsonValue,
      },
    });
    return (created.value && typeof created.value === "object"
      ? created.value
      : DEFAULT_RISK_SETTINGS) as RiskModelSettings;
  } catch {
    const recheck = await prisma.setting.findUnique({
      where: { key: RISK_SETTING_KEY },
    });
    if (recheck && recheck.value) {
      let val: unknown = recheck.value;
      if (typeof val === "string") {
        try {
          val = JSON.parse(val);
        } catch {
          val = null;
        }
      }
      if (val && typeof val === "object") {
        return val as unknown as RiskModelSettings;
      }
    }
    return DEFAULT_RISK_SETTINGS;
  }
}

export async function recalculateStudent(
  studentId: string,
  providedSettings?: RiskModelSettings
): Promise<{
  score: number;
  level: "LOW" | "MEDIUM" | "HIGH";
  alertCreated: boolean;
} | null> {
  const settings = providedSettings ?? (await getOrCreateRiskSettings());

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      name: true,
      role: true,
      active: true,
      mentorId: true,
      academicRecords: {
        select: {
          period: true,
          attendancePct: true,
          lecturesHeld: true,
          lecturesAttended: true,
          internalMarks: true,
          assignmentsSubmitted: true,
          assignmentsTotal: true,
          subject: { select: { name: true, code: true } },
        },
      },
      riskScores: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { level: true },
      },
    },
  });

  if (!student || student.role !== "STUDENT" || !student.active) {
    return null;
  }

  const inputRecords = student.academicRecords.map((r) => {
    const effectiveAttendancePct =
      r.lecturesHeld != null &&
      r.lecturesHeld > 0 &&
      r.lecturesAttended != null
        ? Math.round(
            (Math.min(r.lecturesHeld, Math.max(0, r.lecturesAttended)) /
              r.lecturesHeld) *
              1000
          ) / 10
        : r.attendancePct;

    return {
      subjectName: r.subject.name,
      subjectCode: r.subject.code,
      period: r.period,
      attendancePct: effectiveAttendancePct,
      internalMarks: r.internalMarks,
      assignmentsSubmitted: r.assignmentsSubmitted,
      assignmentsTotal: r.assignmentsTotal,
    };
  });

  const result = computeRisk(inputRecords, settings);
  const previousLevel = student.riskScores[0]?.level ?? null;

  await prisma.riskScore.create({
    data: {
      studentId: student.id,
      score: result.score,
      level: result.level,
      reasons: result.reasons as unknown as Prisma.InputJsonValue,
      modelVersion: String(settings.version),
    },
  });

  let alertCreated = false;
  if (
    result.level === "HIGH" &&
    previousLevel !== "HIGH" &&
    student.mentorId
  ) {
    await prisma.alert.create({
      data: {
        userId: student.mentorId,
        studentId: student.id,
        message: `${student.name} moved to HIGH risk (${result.score}): ${result.reasons.slice(0, 2).join("; ")}`,
        read: false,
      },
    });
    alertCreated = true;

    try {
      const notifSettings = await getOrCreateNotificationSettings();
      if (notifSettings.highRiskAlertEnabled) {
        const mentor = await prisma.user.findUnique({
          where: { id: student.mentorId },
          select: { id: true, name: true, email: true },
        });
        if (mentor?.email) {
          await sendTemplatedEmail({
            to: mentor.email,
            toUserId: mentor.id,
            templateKey: "high_risk_alert",
            variables: {
              mentorName: mentor.name,
              studentName: student.name,
              score: Math.round(result.score),
              reason: result.reasons[0] ?? "High risk threshold exceeded",
            },
          });
        }
      }
    } catch {
      // Email failure must never fail risk recalculation
    }
  }

  return {
    score: result.score,
    level: result.level,
    alertCreated,
  };
}

export async function recalculateAll(actorId?: string): Promise<{
  status: "COMPLETED" | "SKIPPED" | "FAILED";
  processed: number;
  failed: number;
  jobRunId: string;
  reason?: string;
}> {
  const now = new Date();
  const calendars = await prisma.academicCalendar.findMany({
    select: { startDate: true, endDate: true },
  });

  if (calendars.length > 0) {
    const insideWindow = calendars.some(
      (c) => now >= c.startDate && now <= c.endDate
    );
    if (!insideWindow) {
      const skipped = await prisma.jobRun.create({
        data: {
          name: "risk-recalculation",
          status: "SKIPPED",
          startedAt: now,
          finishedAt: new Date(),
          processed: 0,
          failed: 0,
          error: "Outside active AcademicCalendar window",
        },
        select: { id: true },
      });
      if (actorId) {
        await logAudit({
          actorId,
          action: "RISK_RECALC_SKIPPED",
          entity: "JobRun",
          entityId: skipped.id,
          metadata: { reason: "Outside active AcademicCalendar window" },
        });
      }
      return {
        status: "SKIPPED",
        processed: 0,
        failed: 0,
        jobRunId: skipped.id,
        reason: "Outside active AcademicCalendar window",
      };
    }
  }

  const jobRun = await prisma.jobRun.create({
    data: {
      name: "risk-recalculation",
      status: "RUNNING",
      startedAt: now,
    },
    select: { id: true },
  });

  let processed = 0;
  let failed = 0;

  try {
    const settings = await getOrCreateRiskSettings();
    const students = await prisma.user.findMany({
      where: {
        role: "STUDENT",
        active: true,
        academicRecords: { some: {} },
      },
      select: { id: true },
    });

    for (let i = 0; i < students.length; i += STUDENT_BATCH_SIZE) {
      const batch = students.slice(i, i + STUDENT_BATCH_SIZE);
      for (const s of batch) {
        try {
          await recalculateStudent(s.id, settings);
          processed++;
        } catch {
          failed++;
        }
      }
    }

    await prisma.jobRun.update({
      where: { id: jobRun.id },
      data: {
        status: "COMPLETED",
        finishedAt: new Date(),
        processed,
        failed,
      },
    });

    if (actorId) {
      await logAudit({
        actorId,
        action: "RISK_RECALCULATED",
        entity: "JobRun",
        entityId: jobRun.id,
        metadata: { processed, failed, modelVersion: settings.version },
      });
    }

    return { status: "COMPLETED", processed, failed, jobRunId: jobRun.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await prisma.jobRun.update({
      where: { id: jobRun.id },
      data: {
        status: "FAILED",
        finishedAt: new Date(),
        processed,
        failed,
        error: message,
      },
    });
    throw err;
  }
}
