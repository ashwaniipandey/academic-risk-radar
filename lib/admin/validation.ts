import type { OutcomeResult, RiskLevel } from "@prisma/client";

export interface ValidationPair {
  studentId: string;
  predictedLevel: RiskLevel;
  actualResult: OutcomeResult;
}

export interface ValidationMetricsResult {
  insufficient: boolean;
  totalOutcomes: number;
  uniqueStudents: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  precision: number | null;
  recall: number | null;
  falseAlarmRate: number | null;
}

export const MIN_VALIDATION_OUTCOMES = 30;

export function periodStartDate(period: string): Date | null {
  const ym = period.match(/^(\d{4})-(\d{2})$/);
  if (ym) {
    return new Date(Number(ym[1]), Number(ym[2]) - 1, 1);
  }
  const d = new Date(period);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Pure model validation metrics.
 * Predicted "at risk" = HIGH. Actual "at risk" = FAIL or DROPOUT.
 * If fewer than 30 outcomes exist, returns insufficient=true with null metrics.
 */
export function computeValidationMetrics(
  pairs: ValidationPair[]
): ValidationMetricsResult {
  const totalOutcomes = pairs.length;
  const uniqueStudents = new Set(pairs.map((p) => p.studentId)).size;

  if (totalOutcomes < MIN_VALIDATION_OUTCOMES) {
    return {
      insufficient: true,
      totalOutcomes,
      uniqueStudents,
      tp: 0,
      fp: 0,
      tn: 0,
      fn: 0,
      precision: null,
      recall: null,
      falseAlarmRate: null,
    };
  }

  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const p of pairs) {
    const predictedAtRisk = p.predictedLevel === "HIGH";
    const actualAtRisk =
      p.actualResult === "FAIL" || p.actualResult === "DROPOUT";

    if (predictedAtRisk && actualAtRisk) tp += 1;
    else if (predictedAtRisk && !actualAtRisk) fp += 1;
    else if (!predictedAtRisk && actualAtRisk) fn += 1;
    else tn += 1;
  }

  const precision = tp + fp > 0 ? Number((tp / (tp + fp)).toFixed(4)) : 0;
  const recall = tp + fn > 0 ? Number((tp / (tp + fn)).toFixed(4)) : 0;
  const falseAlarmRate =
    fp + tn > 0 ? Number((fp / (fp + tn)).toFixed(4)) : 0;

  return {
    insufficient: false,
    totalOutcomes,
    uniqueStudents,
    tp,
    fp,
    tn,
    fn,
    precision,
    recall,
    falseAlarmRate,
  };
}
