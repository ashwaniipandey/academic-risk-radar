/**
 * Pure intervention impact analysis functions.
 * No database calls inside this module.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
export const HORIZONS = [30, 60, 90] as const;
export type HorizonDays = (typeof HORIZONS)[number];

export const INTERVENTION_TYPE_LIST = [
  "ATTENDANCE_COUNSELLING",
  "MARKS_IMPROVEMENT",
  "TUTORING",
  "PERSONAL_ISSUE",
  "OTHER",
] as const;

export interface ScorePoint {
  score: number;
  createdAt: Date;
}

export interface TreatedInterventionInput {
  id: string;
  studentId: string;
  mentorId: string;
  mentorName: string;
  department: string | null;
  type: string;
  outcome: "IMPROVED" | "NO_CHANGE" | "ESCALATED" | null;
  meetingDate: Date;
  baselineRisk: number;
}

export interface StudentPoolInput {
  id: string;
  department: string | null;
  riskScores: ScorePoint[];
  interventionDates: Date[];
}

export interface HorizonResult {
  horizonDays: HorizonDays;
  insufficient: boolean;
  treatedCount: number;
  comparisonCount: number;
  meanTreated: number | null;
  meanComparison: number | null;
  difference: number | null;
  ciLow: number | null;
  ciHigh: number | null;
  cohensD: number | null;
}

export interface TypeBreakdownRow {
  type: string;
  cases: number;
  insufficient: boolean;
  meanChange60d: number | null;
  outcomes: {
    IMPROVED: number;
    NO_CHANGE: number;
    ESCALATED: number;
  };
}

export interface MentorImpactRow {
  mentorId: string;
  mentorName: string;
  cases: number;
  insufficient: boolean;
  meanTreatedChange: number | null;
  meanComparisonChange: number | null;
  difference: number | null;
}

export interface ImpactAnalysisResult {
  totalInterventions: number;
  horizons: Record<HorizonDays, HorizonResult>;
  byType: TypeBreakdownRow[];
  byMentor: MentorImpactRow[];
}

/**
 * Find the RiskScore nearest to `targetDate` within `+/- maxDays` days.
 * Returns null if no score falls inside the window.
 */
export function findNearestScore(
  scores: ScorePoint[],
  targetDate: Date,
  maxDays: number = 7
): ScorePoint | null {
  const maxDiffMs = maxDays * DAY_MS;
  const targetMs = targetDate.getTime();
  let best: ScorePoint | null = null;
  let bestDiff = Infinity;

  for (const s of scores) {
    const diff = Math.abs(s.createdAt.getTime() - targetMs);
    if (diff <= maxDiffMs && diff < bestDiff) {
      bestDiff = diff;
      best = s;
    }
  }
  return best;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function mean(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function sampleVariance(values: number[], avg: number): number {
  if (values.length < 2) return 0;
  let sumSq = 0;
  for (const v of values) {
    const d = v - avg;
    sumSq += d * d;
  }
  return sumSq / (values.length - 1);
}

/**
 * Compute mean difference, 95% confidence interval, and Cohen's d.
 *
 * 95% CI uses the normal approximation with Welch's unpooled standard error:
 *   SE = sqrt(var_treated / n_treated + var_comparison / n_comparison)
 *   CI = difference +/- 1.96 * SE
 *
 * Cohen's d uses the pooled standard deviation:
 *   s_pooled = sqrt(((n_t - 1)*var_t + (n_c - 1)*var_c) / (n_t + n_c - 2))
 *   d = (mean_treated - mean_comparison) / s_pooled
 *
 * Privacy/reliability rule: if n_treated < 5 or n_comparison < 5,
 * returns `insufficient: true` with all numeric statistics set to null.
 */
export function computeHorizonStats(
  horizonDays: HorizonDays,
  treatedChanges: number[],
  comparisonChanges: number[]
): HorizonResult {
  const treatedCount = treatedChanges.length;
  const comparisonCount = comparisonChanges.length;

  if (treatedCount < 5 || comparisonCount < 5) {
    return {
      horizonDays,
      insufficient: true,
      treatedCount,
      comparisonCount,
      meanTreated: null,
      meanComparison: null,
      difference: null,
      ciLow: null,
      ciHigh: null,
      cohensD: null,
    };
  }

  const meanT = mean(treatedChanges);
  const meanC = mean(comparisonChanges);
  const varT = sampleVariance(treatedChanges, meanT);
  const varC = sampleVariance(comparisonChanges, meanC);

  const difference = meanT - meanC;
  const se = Math.sqrt(varT / treatedCount + varC / comparisonCount);
  const margin = 1.96 * se;

  const df = treatedCount + comparisonCount - 2;
  const pooledVar =
    df > 0 ? ((treatedCount - 1) * varT + (comparisonCount - 1) * varC) / df : 0;
  const pooledSd = Math.sqrt(pooledVar);
  const cohensD = pooledSd > 0 ? difference / pooledSd : 0;

  return {
    horizonDays,
    insufficient: false,
    treatedCount,
    comparisonCount,
    meanTreated: Number(meanT.toFixed(2)),
    meanComparison: Number(meanC.toFixed(2)),
    difference: Number(difference.toFixed(2)),
    ciLow: Number((difference - margin).toFixed(2)),
    ciHigh: Number((difference + margin).toFixed(2)),
    cohensD: Number(cohensD.toFixed(2)),
  };
}

/**
 * Select up to 3 comparison students from the same department who:
 * - are not the treated student
 * - had NO intervention in [meetingDate - 30d, meetingDate + 90d]
 * - have a RiskScore within +/- 7 days of meetingDate that is within +/- 10 points of baselineRisk
 * - are not reused twice for the same treated case
 */
export function selectComparisonControls(
  treated: TreatedInterventionInput,
  studentPool: StudentPoolInput[],
  maxControls: number = 3
): Array<{ student: StudentPoolInput; baselineScore: number }> {
  if (!treated.department) return [];

  const windowStartMs = treated.meetingDate.getTime() - 30 * DAY_MS;
  const windowEndMs = treated.meetingDate.getTime() + 90 * DAY_MS;

  const candidates: Array<{
    student: StudentPoolInput;
    baselineScore: number;
    riskDiff: number;
  }> = [];

  for (const candidate of studentPool) {
    if (candidate.id === treated.studentId) continue;
    if (candidate.department !== treated.department) continue;

    const hasInterventionInWindow = candidate.interventionDates.some((d) => {
      const t = d.getTime();
      return t >= windowStartMs && t <= windowEndMs;
    });
    if (hasInterventionInWindow) continue;

    const nearestBaseline = findNearestScore(
      candidate.riskScores,
      treated.meetingDate,
      7
    );
    if (!nearestBaseline) continue;

    const riskDiff = Math.abs(nearestBaseline.score - treated.baselineRisk);
    if (riskDiff > 10) continue;

    candidates.push({
      student: candidate,
      baselineScore: nearestBaseline.score,
      riskDiff,
    });
  }

  candidates.sort((a, b) => a.riskDiff - b.riskDiff);
  return candidates.slice(0, maxControls).map((c) => ({
    student: c.student,
    baselineScore: c.baselineScore,
  }));
}

export function analyzeImpact(
  interventions: TreatedInterventionInput[],
  studentPool: StudentPoolInput[]
): ImpactAnalysisResult {
  const scoresByStudent = new Map<string, ScorePoint[]>();
  for (const s of studentPool) {
    scoresByStudent.set(s.id, s.riskScores);
  }

  const treatedChangesByHorizon: Record<HorizonDays, number[]> = {
    30: [],
    60: [],
    90: [],
  };
  const comparisonChangesByHorizon: Record<HorizonDays, number[]> = {
    30: [],
    60: [],
    90: [],
  };

  // For breakdown by type (at 60 days)
  const typeMap = new Map<
    string,
    {
      cases: number;
      changes60d: number[];
      outcomes: { IMPROVED: number; NO_CHANGE: number; ESCALATED: number };
    }
  >();
  for (const t of INTERVENTION_TYPE_LIST) {
    typeMap.set(t, {
      cases: 0,
      changes60d: [],
      outcomes: { IMPROVED: 0, NO_CHANGE: 0, ESCALATED: 0 },
    });
  }

  // For mentor-wise table (at 60 days)
  const mentorMap = new Map<
    string,
    {
      mentorName: string;
      cases: number;
      treatedChanges60d: number[];
      comparisonChanges60d: number[];
    }
  >();

  for (const iv of interventions) {
    const studentScores = scoresByStudent.get(iv.studentId) ?? [];
    const controls = selectComparisonControls(iv, studentPool, 3);

    // Type tracking
    const typeEntry = typeMap.get(iv.type) ?? {
      cases: 0,
      changes60d: [],
      outcomes: { IMPROVED: 0, NO_CHANGE: 0, ESCALATED: 0 },
    };
    typeEntry.cases += 1;
    if (iv.outcome) {
      typeEntry.outcomes[iv.outcome] += 1;
    }
    typeMap.set(iv.type, typeEntry);

    // Mentor tracking
    const mentorEntry = mentorMap.get(iv.mentorId) ?? {
      mentorName: iv.mentorName,
      cases: 0,
      treatedChanges60d: [],
      comparisonChanges60d: [],
    };
    mentorEntry.cases += 1;
    mentorMap.set(iv.mentorId, mentorEntry);

    for (const h of HORIZONS) {
      const targetDate = addDays(iv.meetingDate, h);
      const laterScore = findNearestScore(studentScores, targetDate, 7);
      if (laterScore) {
        const change = laterScore.score - iv.baselineRisk;
        treatedChangesByHorizon[h].push(change);
        if (h === 60) {
          typeEntry.changes60d.push(change);
          mentorEntry.treatedChanges60d.push(change);
        }
      }

      for (const ctrl of controls) {
        const ctrlLater = findNearestScore(ctrl.student.riskScores, targetDate, 7);
        if (ctrlLater) {
          const ctrlChange = ctrlLater.score - ctrl.baselineScore;
          comparisonChangesByHorizon[h].push(ctrlChange);
          if (h === 60) {
            mentorEntry.comparisonChanges60d.push(ctrlChange);
          }
        }
      }
    }
  }

  const horizons: Record<HorizonDays, HorizonResult> = {
    30: computeHorizonStats(30, treatedChangesByHorizon[30], comparisonChangesByHorizon[30]),
    60: computeHorizonStats(60, treatedChangesByHorizon[60], comparisonChangesByHorizon[60]),
    90: computeHorizonStats(90, treatedChangesByHorizon[90], comparisonChangesByHorizon[90]),
  };

  const byType: TypeBreakdownRow[] = [...typeMap.entries()].map(([type, entry]) => {
    const insufficient = entry.cases < 5;
    const meanChange60d =
      !insufficient && entry.changes60d.length >= 5
        ? Number(mean(entry.changes60d).toFixed(2))
        : null;
    return {
      type,
      cases: entry.cases,
      insufficient,
      meanChange60d,
      outcomes: entry.outcomes,
    };
  });

  const byMentor: MentorImpactRow[] = [...mentorMap.entries()]
    .map(([mentorId, entry]) => {
      const insufficient =
        entry.cases < 5 ||
        entry.treatedChanges60d.length < 5 ||
        entry.comparisonChanges60d.length < 5;
      if (insufficient) {
        return {
          mentorId,
          mentorName: entry.mentorName,
          cases: entry.cases,
          insufficient: true,
          meanTreatedChange: null,
          meanComparisonChange: null,
          difference: null,
        };
      }
      const meanT = mean(entry.treatedChanges60d);
      const meanC = mean(entry.comparisonChanges60d);
      return {
        mentorId,
        mentorName: entry.mentorName,
        cases: entry.cases,
        insufficient: false,
        meanTreatedChange: Number(meanT.toFixed(2)),
        meanComparisonChange: Number(meanC.toFixed(2)),
        difference: Number((meanT - meanC).toFixed(2)),
      };
    })
    .sort((a, b) => b.cases - a.cases);

  return {
    totalInterventions: interventions.length,
    horizons,
    byType,
    byMentor,
  };
}
