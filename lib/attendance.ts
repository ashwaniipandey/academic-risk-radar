/**
 * Pure attendance calculator & aggregate analytics — no external dependencies.
 */

export type AttendanceBand = "SAFE" | "WARNING" | "CRITICAL";

export interface AttendanceCalcResult {
  /** Student is already at or above the target — no action needed. */
  already: boolean;
  /** It is mathematically impossible to reach the target with any finite future lectures. */
  impossible: boolean;
  /** Input lecture counts are invalid (e.g., attended > held or negative). */
  invalid?: boolean;
  /** Number of consecutive lectures student must attend to reach the target. */
  needed: number;
  /** Number of upcoming lectures student can safely miss while staying >= target. */
  canMiss: number;
  /** Current attendance percentage rounded to 1 decimal place. */
  currentPct: number;
  /** Projected percentage after taking the recommended action (attending X or skipping Y). */
  projectedPct: number;
  message: string;
}

export interface SubjectAttendanceInput {
  lecturesHeld?: number | null;
  lecturesAttended?: number | null;
  attendancePct: number;
}

export interface SubjectAttendanceSummary {
  lecturesHeld: number | null;
  lecturesAttended: number | null;
  attendancePct: number;
  isExact: boolean;
  band: AttendanceBand;
  neededForTarget: number | null;
  canMiss: number;
}

export interface OverallSubjectRecordInput extends SubjectAttendanceInput {
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  period: string;
}

export interface SubjectAttendanceEntry extends SubjectAttendanceSummary {
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  period: string;
}

export interface OverallAttendanceSummary {
  totalSubjects: number;
  totalLecturesHeld: number;
  totalLecturesAttended: number;
  exactSubjectCount: number;
  overallAttendancePct: number;
  isExact: boolean;
  band: AttendanceBand;
  neededForTarget: number | null;
  canMiss: number;
  subjectsBelowTargetCount: number;
  bySubject: SubjectAttendanceEntry[];
}

function clamp(min: number, max: number, value: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function classifyBand(pct: number, targetPct: number): AttendanceBand {
  if (pct < 50) return "CRITICAL";
  if (pct < targetPct) return "WARNING";
  return "SAFE";
}

function computeCanMiss(held: number, attended: number, targetPct: number): number {
  if (targetPct <= 0 || held <= 0) return 0;
  return Math.max(0, Math.floor((attended * 100) / targetPct - held));
}

/**
 * Calculate how many consecutive lectures (all attended) a student needs
 * to reach `target` percent attendance, given they have attended
 * `attended` out of `held` lectures so far.
 *
 * @param held      Total lectures held so far.
 * @param attended  Lectures attended so far (0 ≤ attended ≤ held).
 * @param target    Target attendance percentage (0–100).
 */
export function calcLecturesNeeded(
  held: number,
  attended: number,
  target: number
): AttendanceCalcResult {
  if (!Number.isFinite(held) || !Number.isFinite(attended) || held < 0 || attended < 0) {
    return {
      already: false,
      impossible: false,
      invalid: true,
      needed: 0,
      canMiss: 0,
      currentPct: 0,
      projectedPct: 0,
      message: "Invalid lecture count: Lectures held and attended cannot be negative.",
    };
  }

  const h = Math.round(held);
  const aRaw = Math.round(attended);

  if (aRaw > h) {
    return {
      already: false,
      impossible: false,
      invalid: true,
      needed: 0,
      canMiss: 0,
      currentPct: 0,
      projectedPct: 0,
      message: `Invalid lecture count: Lectures attended (${aRaw}) cannot be greater than total lectures held (${h}).`,
    };
  }

  const a = Math.max(0, aRaw);
  const t = Math.min(100, Math.max(0, target));

  const tFrac = t / 100;

  if (h === 0) {
    return {
      already: false,
      impossible: false,
      invalid: false,
      needed: 0,
      canMiss: 0,
      currentPct: 0,
      projectedPct: 0,
      message: "No lectures have been conducted yet for this selection.",
    };
  }

  const currentPct = round1((a / h) * 100);

  if ((a / h) * 100 >= t) {
    const canMiss = tFrac > 0 ? Math.max(0, Math.floor((a - tFrac * h) / tFrac)) : 0;
    const projectedPct =
      h + canMiss > 0 ? round1((a / (h + canMiss)) * 100) : currentPct;
    return {
      already: true,
      impossible: false,
      needed: 0,
      canMiss,
      currentPct,
      projectedPct,
      message: `Safe to skip: You can safely miss up to ${canMiss} upcoming lecture${canMiss === 1 ? "" : "s"} and your attendance will remain above ${t}% (projected attendance: ${projectedPct.toFixed(1)}%).`,
    };
  }

  if (tFrac >= 1) {
    if (a < h) {
      return {
        already: false,
        impossible: true,
        needed: 0,
        canMiss: 0,
        currentPct,
        projectedPct: currentPct,
        message: "A 100% target is not reachable once you have missed a lecture.",
      };
    }
    return {
      already: true,
      impossible: false,
      needed: 0,
      canMiss: 0,
      currentPct: 100,
      projectedPct: 100,
      message: "You have perfect attendance!",
    };
  }

  const needed = Math.ceil((tFrac * h - a) / (1 - tFrac));

  if (needed <= 0) {
    const canMiss = tFrac > 0 ? Math.max(0, Math.floor((a - tFrac * h) / tFrac)) : 0;
    const projectedPct =
      h + canMiss > 0 ? round1((a / (h + canMiss)) * 100) : currentPct;
    return {
      already: true,
      impossible: false,
      needed: 0,
      canMiss,
      currentPct,
      projectedPct,
      message: `Safe to skip: You can safely miss up to ${canMiss} upcoming lecture${canMiss === 1 ? "" : "s"} and your attendance will remain above ${t}% (projected attendance: ${projectedPct.toFixed(1)}%).`,
    };
  }

  const projectedPct = h + needed > 0 ? round1(((a + needed) / (h + needed)) * 100) : currentPct;

  return {
    already: false,
    impossible: false,
    needed,
    canMiss: 0,
    currentPct,
    projectedPct,
    message: `Attend the next ${needed} lecture${needed === 1 ? "" : "s"} without missing any to reach ${t}%.`,
  };
}

/**
 * Compute exact lecture-wise attendance for one subject when `lecturesHeld` and
 * `lecturesAttended` exist; otherwise fall back cleanly to `attendancePct`.
 */
export function computeSubjectAttendance(
  record: SubjectAttendanceInput,
  targetPct = 75
): SubjectAttendanceSummary {
  const target = clamp(0, 100, targetPct);

  if (
    record.lecturesHeld != null &&
    record.lecturesHeld > 0 &&
    record.lecturesAttended != null
  ) {
    const held = Math.round(record.lecturesHeld);
    const attended = Math.min(held, Math.max(0, Math.round(record.lecturesAttended)));
    const attendancePct = round1((attended / held) * 100);
    const band = classifyBand(attendancePct, target);
    const neededForTarget = calcLecturesNeeded(held, attended, target).needed;
    const canMiss =
      attendancePct >= target ? computeCanMiss(held, attended, target) : 0;

    return {
      lecturesHeld: held,
      lecturesAttended: attended,
      attendancePct,
      isExact: true,
      band,
      neededForTarget,
      canMiss,
    };
  }

  const held =
    record.lecturesHeld != null ? Math.max(0, Math.round(record.lecturesHeld)) : null;
  const attended =
    record.lecturesAttended != null
      ? Math.max(0, Math.round(record.lecturesAttended))
      : null;
  const attendancePct = round1(clamp(0, 100, record.attendancePct));

  return {
    lecturesHeld: held,
    lecturesAttended: attended,
    attendancePct,
    isExact: false,
    band: classifyBand(attendancePct, target),
    neededForTarget: null,
    canMiss: 0,
  };
}

/**
 * Compute weighted overall attendance across all unique subjects (using the latest
 * period per `subjectId` so multi-month history is never double-counted).
 */
export function computeOverallAttendance(
  records: OverallSubjectRecordInput[],
  targetPct = 75
): OverallAttendanceSummary {
  const target = clamp(0, 100, targetPct);

  const latestBySubject = new Map<string, OverallSubjectRecordInput>();
  for (const r of records) {
    const prev = latestBySubject.get(r.subjectId);
    if (!prev || r.period.localeCompare(prev.period) > 0) {
      latestBySubject.set(r.subjectId, r);
    }
  }

  const bySubject: SubjectAttendanceEntry[] = [];
  let totalLecturesHeld = 0;
  let totalLecturesAttended = 0;
  let exactSubjectCount = 0;

  for (const r of latestBySubject.values()) {
    const summary = computeSubjectAttendance(r, target);
    bySubject.push({
      ...summary,
      subjectId: r.subjectId,
      subjectCode: r.subjectCode,
      subjectName: r.subjectName,
      period: r.period,
    });

    if (summary.isExact && summary.lecturesHeld !== null && summary.lecturesAttended !== null) {
      exactSubjectCount++;
      totalLecturesHeld += summary.lecturesHeld;
      totalLecturesAttended += summary.lecturesAttended;
    }
  }

  bySubject.sort((a, b) => a.attendancePct - b.attendancePct);

  const totalSubjects = bySubject.length;
  const subjectsBelowTargetCount = bySubject.filter(
    (s) => s.attendancePct < target
  ).length;

  let overallAttendancePct = 0;
  let isExact = false;

  if (totalLecturesHeld > 0) {
    overallAttendancePct = round1((totalLecturesAttended / totalLecturesHeld) * 100);
    isExact = true;
  } else if (totalSubjects > 0) {
    const avg =
      bySubject.reduce((sum, s) => sum + s.attendancePct, 0) / totalSubjects;
    overallAttendancePct = round1(avg);
  }

  const band: AttendanceBand =
    totalSubjects === 0 ? "SAFE" : classifyBand(overallAttendancePct, target);

  const neededForTarget =
    isExact && totalLecturesHeld > 0
      ? calcLecturesNeeded(totalLecturesHeld, totalLecturesAttended, target).needed
      : null;

  const canMiss =
    isExact && totalLecturesHeld > 0 && overallAttendancePct >= target
      ? computeCanMiss(totalLecturesHeld, totalLecturesAttended, target)
      : 0;

  return {
    totalSubjects,
    totalLecturesHeld,
    totalLecturesAttended,
    exactSubjectCount,
    overallAttendancePct,
    isExact,
    band,
    neededForTarget,
    canMiss,
    subjectsBelowTargetCount,
    bySubject,
  };
}

export interface DisplayLectureCounts {
  lecturesHeld: number;
  lecturesAttended: number;
  isDerived: boolean;
}

/**
 * Guarantees numeric display values for classes held and attended (never null/`—`).
 * Uses exact counts when available; otherwise derives on a 40-lecture scale or 0 when 0%.
 */
export function deriveDisplayLectureCounts(
  record: SubjectAttendanceInput,
  defaultScale = 40
): DisplayLectureCounts {
  if (
    record.lecturesHeld != null &&
    record.lecturesHeld > 0 &&
    record.lecturesAttended != null
  ) {
    const held = Math.max(0, Math.round(record.lecturesHeld));
    const attended = Math.min(held, Math.max(0, Math.round(record.lecturesAttended)));
    return { lecturesHeld: held, lecturesAttended: attended, isDerived: false };
  }

  const pct = clamp(0, 100, record.attendancePct);
  if (pct <= 0) {
    return { lecturesHeld: 0, lecturesAttended: 0, isDerived: true };
  }

  const scale = Math.max(1, Math.round(defaultScale));
  return {
    lecturesHeld: scale,
    lecturesAttended: Math.round((pct / 100) * scale),
    isDerived: true,
  };
}

export interface TermAttendanceEntry {
  period: string;
  totalSubjects: number;
  totalLecturesHeld: number;
  totalLecturesAttended: number;
  overallAttendancePct: number;
  band: AttendanceBand;
  isExact: boolean;
}

/**
 * Computes historical aggregate attendance grouped by period (descending).
 */
export function computeTermAttendanceHistory(
  records: OverallSubjectRecordInput[],
  targetPct = 75
): TermAttendanceEntry[] {
  const byPeriod = new Map<string, OverallSubjectRecordInput[]>();
  for (const r of records) {
    const list = byPeriod.get(r.period) ?? [];
    list.push(r);
    byPeriod.set(r.period, list);
  }

  return [...byPeriod.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([period, list]) => {
      const summary = computeOverallAttendance(list, targetPct);
      let heldSum = summary.totalLecturesHeld;
      let attendedSum = summary.totalLecturesAttended;
      if (!summary.isExact) {
        heldSum = 0;
        attendedSum = 0;
        for (const item of list) {
          const derived = deriveDisplayLectureCounts(item);
          heldSum += derived.lecturesHeld;
          attendedSum += derived.lecturesAttended;
        }
      }

      return {
        period,
        totalSubjects: summary.totalSubjects,
        totalLecturesHeld: heldSum,
        totalLecturesAttended: attendedSum,
        overallAttendancePct: summary.overallAttendancePct,
        band: summary.band,
        isExact: summary.isExact,
      };
    });
}

export function deriveStandingGrade(
  internalMarks: number,
  maxMarks?: number | null,
  explicitGrade?: string | null
): string {
  if (explicitGrade && explicitGrade.trim()) {
    return explicitGrade.trim().toUpperCase();
  }
  const max = maxMarks && maxMarks > 0 ? maxMarks : 100;
  const pct = (internalMarks / max) * 100;
  if (pct >= 90) return "O";
  if (pct >= 80) return "A+";
  if (pct >= 70) return "A";
  if (pct >= 60) return "B+";
  if (pct >= 50) return "B";
  if (pct >= 40) return "C";
  return "F";
}

export interface BacklogSummary {
  hasBacklog: boolean;
  pendingSubjectCodes: string[];
  totalSemesterBacklogs: number;
  flaggedSubjects: Array<{
    subjectCode: string;
    subjectName: string;
    reason: string;
  }>;
}

export function detectStudentBacklogs(
  records: Array<{
    subjectCode: string;
    subjectName: string;
    internalMarks: number;
    maxMarks?: number | null;
    grade?: string | null;
  }>,
  semesterResults: Array<{ semester: string; backlogs: number }> = [],
  passMarkPct = 40
): BacklogSummary {
  const flaggedSubjects: BacklogSummary["flaggedSubjects"] = [];
  const pendingCodes = new Set<string>();

  for (const r of records) {
    const max = r.maxMarks && r.maxMarks > 0 ? r.maxMarks : 100;
    const pct = (r.internalMarks / max) * 100;
    const isGradeF = r.grade?.trim().toUpperCase() === "F";
    const isLowMarks = pct < passMarkPct;

    if (isGradeF || isLowMarks) {
      pendingCodes.add(r.subjectCode);
      flaggedSubjects.push({
        subjectCode: r.subjectCode,
        subjectName: r.subjectName,
        reason: isGradeF
          ? "Grade F"
          : `Marks ${pct.toFixed(1)}% (< ${passMarkPct}%)`,
      });
    }
  }

  const totalSemesterBacklogs = semesterResults.reduce(
    (sum, s) => sum + Math.max(0, s.backlogs),
    0
  );

  return {
    hasBacklog: flaggedSubjects.length > 0 || totalSemesterBacklogs > 0,
    pendingSubjectCodes: [...pendingCodes],
    totalSemesterBacklogs,
    flaggedSubjects,
  };
}

export interface ApprovedExemptionCredit {
  subjectCode: string;
  missedLecturesCount: number;
}

export interface CompensatedAttendanceSummary {
  rawHeld: number;
  rawAttended: number;
  rawPct: number;
  compensatedLectures: number;
  effectiveAttended: number;
  compensatedPct: number;
  band: AttendanceBand;
}

/**
 * Computes subject-level attendance after crediting approved subject-specific
 * OD / Medical exemptions without mutating raw imported AcademicRecord rows.
 */
export function computeSubjectCompensatedAttendance(
  record: SubjectAttendanceInput & { subjectCode?: string },
  approvedExemptions: ApprovedExemptionCredit[],
  targetPct = 75
): CompensatedAttendanceSummary {
  const target = clamp(0, 100, targetPct);
  const counts = deriveDisplayLectureCounts(record);
  const rawHeld = counts.lecturesHeld;
  const rawAttended = counts.lecturesAttended;
  const rawPct =
    rawHeld > 0
      ? round1((rawAttended / rawHeld) * 100)
      : round1(clamp(0, 100, record.attendancePct));

  const code = record.subjectCode?.trim().toUpperCase();
  const compensatedLectures = code
    ? approvedExemptions
        .filter((e) => e.subjectCode.trim().toUpperCase() === code)
        .reduce((sum, e) => sum + Math.max(0, Math.round(e.missedLecturesCount)), 0)
    : 0;

  const effectiveAttended =
    rawHeld > 0
      ? Math.min(rawHeld, rawAttended + compensatedLectures)
      : rawAttended;
  const compensatedPct =
    rawHeld > 0 ? round1((effectiveAttended / rawHeld) * 100) : rawPct;

  return {
    rawHeld,
    rawAttended,
    rawPct,
    compensatedLectures,
    effectiveAttended,
    compensatedPct,
    band: classifyBand(compensatedPct, target),
  };
}

/**
 * Computes overall aggregate attendance after applying all approved OD / Medical
 * lecture credits (both specific subject exemptions and "ALL" full-day ODs).
 */
export function computeOverallCompensatedAttendance(
  records: OverallSubjectRecordInput[],
  approvedExemptions: ApprovedExemptionCredit[],
  targetPct = 75
): CompensatedAttendanceSummary {
  const target = clamp(0, 100, targetPct);
  const base = computeOverallAttendance(records, target);

  let rawHeld = base.totalLecturesHeld;
  let rawAttended = base.totalLecturesAttended;

  if (!base.isExact && base.bySubject.length > 0) {
    rawHeld = 0;
    rawAttended = 0;
    for (const s of base.bySubject) {
      const counts = deriveDisplayLectureCounts(s);
      rawHeld += counts.lecturesHeld;
      rawAttended += counts.lecturesAttended;
    }
  }

  const rawPct =
    rawHeld > 0
      ? round1((rawAttended / rawHeld) * 100)
      : base.overallAttendancePct;

  const subjectCodes = new Set(
    base.bySubject
      .map((s) => s.subjectCode?.trim().toUpperCase())
      .filter((c): c is string => Boolean(c))
  );

  const compensatedLectures = approvedExemptions.reduce((sum, e) => {
    const code = e.subjectCode.trim().toUpperCase();
    if (code === "ALL" || subjectCodes.size === 0 || subjectCodes.has(code)) {
      return sum + Math.max(0, Math.round(e.missedLecturesCount));
    }
    return sum;
  }, 0);

  const effectiveAttended =
    rawHeld > 0
      ? Math.min(rawHeld, rawAttended + compensatedLectures)
      : rawAttended;
  const compensatedPct =
    rawHeld > 0 ? round1((effectiveAttended / rawHeld) * 100) : rawPct;

  return {
    rawHeld,
    rawAttended,
    rawPct,
    compensatedLectures,
    effectiveAttended,
    compensatedPct,
    band: base.totalSubjects === 0 ? "SAFE" : classifyBand(compensatedPct, target),
  };
}
