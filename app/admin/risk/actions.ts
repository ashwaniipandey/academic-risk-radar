"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole, type SessionUser } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import {
  getOrCreateRiskSettings,
  recalculateAll,
  RISK_SETTING_KEY,
} from "@/lib/risk/service";
import type { RiskModelSettings } from "@/lib/risk/types";
import {
  RiskSettingsFormSchema,
  simulateRiskSettings,
  toRiskModelSettings,
  type RiskSettingsFormInput,
  type WhatIfSimulationResult,
} from "@/lib/admin/risk-settings";

export async function recalculateNowAction(): Promise<
  | { ok: true; status: string; processed: number; failed: number; reason?: string }
  | { ok: false; error: string }
> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  try {
    const res = await recalculateAll(actor.id);
    revalidatePath("/admin/risk");
    revalidatePath("/admin/jobs");
    return {
      ok: true,
      status: res.status,
      processed: res.processed,
      failed: res.failed,
      reason: res.reason,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Recalculation failed",
    };
  }
}

export async function simulateRiskAction(
  form: RiskSettingsFormInput
): Promise<
  | { ok: true; result: WhatIfSimulationResult }
  | { ok: false; error: string }
> {
  const actor = await requireRole("ADMIN");

  const parsed = RiskSettingsFormSchema.safeParse(form);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid settings.";
    return { ok: false, error: firstIssue };
  }

  const current = await getOrCreateRiskSettings();
  const proposed = toRiskModelSettings(parsed.data, current.version + 1);

  const students = await prisma.user.findMany({
    where: { role: "STUDENT", active: true },
    select: {
      id: true,
      name: true,
      riskScores: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { level: true, score: true },
      },
      academicRecords: {
        select: {
          period: true,
          attendancePct: true,
          internalMarks: true,
          assignmentsSubmitted: true,
          assignmentsTotal: true,
          subject: { select: { name: true, code: true } },
        },
      },
    },
  });

  const simInput = students.map((s) => ({
    id: s.id,
    name: s.name,
    currentLevel: s.riskScores[0]?.level ?? null,
    currentScore: s.riskScores[0]?.score ?? null,
    records: s.academicRecords.map((r) => ({
      subjectName: r.subject.name,
      subjectCode: r.subject.code,
      period: r.period,
      attendancePct: r.attendancePct,
      internalMarks: r.internalMarks,
      assignmentsSubmitted: r.assignmentsSubmitted,
      assignmentsTotal: r.assignmentsTotal,
    })),
  }));

  // Pure in-memory simulation — NO DB writes to Setting, SettingHistory, or RiskScore
  const result = simulateRiskSettings(simInput, proposed);

  await logAudit({
    actorId: actor.id,
    action: "RISK_WHATIF_SIMULATED",
    entity: "Setting",
    entityId: RISK_SETTING_KEY,
    metadata: {
      totalStudents: result.totalStudents,
      changedCount: result.changedCount,
      newlyHighCount: result.newlyHighCount,
    },
  });

  return { ok: true, result };
}

export async function saveRiskSettingsAction(
  form: RiskSettingsFormInput
): Promise<{ ok: true; newVersion: number } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");

  const parsed = RiskSettingsFormSchema.safeParse(form);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid settings.";
    return { ok: false, error: firstIssue };
  }

  const oldSettings = await getOrCreateRiskSettings();
  const nextVersion = oldSettings.version + 1;
  const nextSettings = toRiskModelSettings(parsed.data, nextVersion);

  await prisma.settingHistory.create({
    data: {
      key: RISK_SETTING_KEY,
      value: oldSettings as unknown as Prisma.InputJsonValue,
      changedById: actor.id,
    },
  });

  await prisma.setting.upsert({
    where: { key: RISK_SETTING_KEY },
    update: { value: nextSettings as unknown as Prisma.InputJsonValue },
    create: {
      key: RISK_SETTING_KEY,
      value: nextSettings as unknown as Prisma.InputJsonValue,
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "RISK_SETTINGS_UPDATED",
    entity: "Setting",
    entityId: RISK_SETTING_KEY,
    metadata: {
      oldVersion: oldSettings.version,
      newVersion: nextVersion,
      weights: nextSettings.weights,
      thresholds: nextSettings.thresholds,
      limits: nextSettings.limits,
    },
  });

  revalidatePath("/admin/risk");
  return { ok: true, newVersion: nextVersion };
}

export async function restoreRiskSettingsAction(
  historyId: string
): Promise<{ ok: true; newVersion: number } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");

  const history = await prisma.settingHistory.findUnique({
    where: { id: historyId },
    select: { id: true, key: true, value: true },
  });

  if (!history || history.key !== RISK_SETTING_KEY) {
    return { ok: false, error: "Settings history entry not found." };
  }

  const oldSettings = await getOrCreateRiskSettings();
  const restoredBody = history.value as unknown as RiskModelSettings;
  const nextVersion = oldSettings.version + 1;

  const restoredSettings: RiskModelSettings = {
    version: nextVersion,
    weights: restoredBody.weights,
    thresholds: restoredBody.thresholds,
    limits: restoredBody.limits,
  };

  await prisma.settingHistory.create({
    data: {
      key: RISK_SETTING_KEY,
      value: oldSettings as unknown as Prisma.InputJsonValue,
      changedById: actor.id,
    },
  });

  await prisma.setting.upsert({
    where: { key: RISK_SETTING_KEY },
    update: { value: restoredSettings as unknown as Prisma.InputJsonValue },
    create: {
      key: RISK_SETTING_KEY,
      value: restoredSettings as unknown as Prisma.InputJsonValue,
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "RISK_SETTINGS_RESTORED",
    entity: "Setting",
    entityId: RISK_SETTING_KEY,
    metadata: {
      restoredFromHistoryId: history.id,
      restoredVersion: restoredBody.version,
      newVersion: nextVersion,
    },
  });

  revalidatePath("/admin/risk");
  return { ok: true, newVersion: nextVersion };
}
