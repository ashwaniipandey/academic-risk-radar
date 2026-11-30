import { z } from "zod/v4";
import type { RiskLevel } from "@prisma/client";
import { computeRisk } from "@/lib/risk/engine";
import type { RiskInputRecord, RiskModelSettings } from "@/lib/risk/types";

export const RiskSettingsFormSchema = z
  .object({
    attendancePct: z.coerce.number().min(0).max(100),
    marksPct: z.coerce.number().min(0).max(100),
    assignmentsPct: z.coerce.number().min(0).max(100),
    trendPct: z.coerce.number().min(0).max(100),
    mediumStart: z.coerce.number().min(1).max(98),
    highStart: z.coerce.number().min(2).max(99),
    attendanceLimit: z.coerce.number().min(1).max(100),
    passMark: z.coerce.number().min(1).max(100),
  })
  .refine(
    (d) =>
      Math.abs(
        d.attendancePct + d.marksPct + d.assignmentsPct + d.trendPct - 100
      ) < 0.001,
    {
      message: "The four weights must sum to 100%.",
      path: ["attendancePct"],
    }
  )
  .refine((d) => d.highStart > d.mediumStart, {
    message: "HIGH threshold must be greater than MEDIUM threshold.",
    path: ["highStart"],
  });

export type RiskSettingsFormInput = z.infer<typeof RiskSettingsFormSchema>;

export function toRiskModelSettings(
  form: RiskSettingsFormInput,
  version: number
): RiskModelSettings {
  return {
    version,
    weights: {
      attendance: Number((form.attendancePct / 100).toFixed(4)),
      marks: Number((form.marksPct / 100).toFixed(4)),
      assignments: Number((form.assignmentsPct / 100).toFixed(4)),
      trend: Number((form.trendPct / 100).toFixed(4)),
    },
    thresholds: {
      lowMax: form.mediumStart,
      mediumMax: form.highStart,
    },
    limits: {
      attendancePct: form.attendanceLimit,
      passMarksPct: form.passMark,
    },
  };
}

export interface SimulationStudentInput {
  id: string;
  name: string;
  currentLevel: RiskLevel | null;
  currentScore: number | null;
  records: RiskInputRecord[];
}

export interface SimulationTransition {
  from: RiskLevel | "NONE";
  to: RiskLevel;
  count: number;
}

export interface SimulationSampleStudent {
  id: string;
  name: string;
  fromLevel: RiskLevel | "NONE";
  toLevel: RiskLevel;
  oldScore: number | null;
  newScore: number;
}

export interface WhatIfSimulationResult {
  totalStudents: number;
  changedCount: number;
  newlyHighCount: number;
  transitions: SimulationTransition[];
  sampleChanged: SimulationSampleStudent[];
}

/**
 * Pure in-memory what-if simulation using computeRisk.
 * Performs NO database writes.
 */
export function simulateRiskSettings(
  students: SimulationStudentInput[],
  proposedSettings: RiskModelSettings
): WhatIfSimulationResult {
  const transitionMap = new Map<string, SimulationTransition>();
  const changed: SimulationSampleStudent[] = [];
  let changedCount = 0;
  let newlyHighCount = 0;

  for (const student of students) {
    const simulated = computeRisk(student.records, proposedSettings);
    const fromLevel: RiskLevel | "NONE" = student.currentLevel ?? "NONE";
    const toLevel = simulated.level;

    if (fromLevel !== toLevel) {
      changedCount += 1;
      if (fromLevel !== "HIGH" && toLevel === "HIGH") {
        newlyHighCount += 1;
      }

      const key = `${fromLevel}->${toLevel}`;
      const existing = transitionMap.get(key) ?? {
        from: fromLevel,
        to: toLevel,
        count: 0,
      };
      existing.count += 1;
      transitionMap.set(key, existing);

      if (changed.length < 10) {
        changed.push({
          id: student.id,
          name: student.name,
          fromLevel,
          toLevel,
          oldScore: student.currentScore,
          newScore: simulated.score,
        });
      }
    }
  }

  return {
    totalStudents: students.length,
    changedCount,
    newlyHighCount,
    transitions: [...transitionMap.values()].sort((a, b) => b.count - a.count),
    sampleChanged: changed,
  };
}
