/**
 * Pure attendance calculator & aggregate analytics — no external dependencies.
 */

export type AttendanceBand = "SAFE" | "WARNING" | "CRITICAL";

export interface AttendanceCalcResult {
  /** Student is already at or above the target — no action needed. */
  already: boolean;
  /** It is mathematically impossible to reach the target with any finite future lectures. */
  impossible: boolean;
  /** Number of consecutive lectures student must attend to reach the target. */
  needed: number;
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
  const h = Math.max(0, Math.round(held));
  const a = Math.min(h, Math.max(0, Math.round(attended)));
  const t = Math.min(100, Math.max(0, target));

  const tFrac = t / 100;

  if (h === 0) {
    return {
      already: false,
      impossible: false,
      needed: 0,
      message: "No lectures have been held yet — nothing to calculate.",
    };
  }

  const currentPct = (a / h) * 100;

  if (currentPct >= t) {
    return {
      already: true,
      impossible: false,
      needed: 0,
      message: `You're already at ${currentPct.toFixed(1)}% — above the ${t}% target. Keep it up!`,
    };
  }

  if (tFrac >= 1) {
    if (a < h) {
      return {
        already: false,
        impossible: true,
        needed: 0,
        message: "A 100% target is not reachable once you have missed a lecture.",
      };
    }
    return {
      already: true,
      impossible: false,
      needed: 0,
      message: "You have perfect attendance!",
    };
  }

  const needed = Math.ceil((tFrac * h - a) / (1 - tFrac));

  if (needed <= 0) {
    return {
      already: true,
      impossible: false,
      needed: 0,
      message: `You're already at ${currentPct.toFixed(1)}% — above the ${t}% target. Keep it up!`,
    };
  }

  return {
    already: false,
    impossible: false,
    needed,
    message: `Attend the next ${needed} lecture${needed === 1 ? "" : "s"} without missing any to reach ${t}% attendance.`,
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
