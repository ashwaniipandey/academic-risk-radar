import type {
  RiskInputRecord,
  RiskModelSettings,
  RiskResult,
} from "@/lib/risk/types";

interface ReasonEntry {
  impact: number;
  text: string;
}

function clamp(min: number, max: number, value: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function computeRisk(
  records: RiskInputRecord[],
  settings: RiskModelSettings
): RiskResult {
  if (!records || records.length === 0) {
    return {
      score: 0,
      level: "LOW",
      reasons: ["Not enough data"],
    };
  }

  const { weights, thresholds, limits } = settings;
  const reasons: ReasonEntry[] = [];

  // Group by period (sorted ascending) and identify latest period records
  const periods = [...new Set(records.map((r) => r.period).filter(Boolean))].sort();
  const latestPeriod = periods[periods.length - 1];
  const latestRecords = latestPeriod
    ? records.filter((r) => r.period === latestPeriod)
    : records;

  // 1. Attendance factor (0..100)
  const attLimit = Math.max(1, safeNum(limits.attendancePct, 75));
  let attRiskSum = 0;
  for (const r of latestRecords) {
    const att = clamp(0, 100, safeNum(r.attendancePct, 100));
    const subjectLabel = r.subjectName || r.subjectCode || "Subject";
    if (att < attLimit) {
      // Scale deficit: 0% attendance -> 100 risk, at limit -> 30 risk
      const deficitRatio = (attLimit - att) / attLimit;
      const itemRisk = clamp(0, 100, 30 + deficitRatio * 70);
      attRiskSum += itemRisk;
      reasons.push({
        impact: itemRisk * weights.attendance,
        text: `${subjectLabel} attendance is ${Math.round(att)}%, below the ${attLimit}% limit`,
      });
    }
  }
  const attSubScore = clamp(0, 100, attRiskSum / latestRecords.length);

  // 2. Internal marks factor (0..100)
  const passMark = Math.max(1, safeNum(limits.passMarksPct, 40));
  let marksRiskSum = 0;
  for (const r of latestRecords) {
    const marks = clamp(0, 100, safeNum(r.internalMarks, 100));
    const subjectLabel = r.subjectName || r.subjectCode || "Subject";
    if (marks < passMark) {
      const deficitRatio = (passMark - marks) / passMark;
      const itemRisk = clamp(0, 100, 50 + deficitRatio * 50);
      marksRiskSum += itemRisk;
      reasons.push({
        impact: itemRisk * weights.marks,
        text: `${subjectLabel} internal marks are ${Math.round(marks)}%, below the ${passMark}% pass mark`,
      });
    } else if (marks < 60) {
      const mildRisk = ((60 - marks) / (60 - passMark || 1)) * 35;
      marksRiskSum += mildRisk;
    }
  }
  const marksSubScore = clamp(0, 100, marksRiskSum / latestRecords.length);

  // 3. Assignment submission rate (0..100)
  let totalSubmitted = 0;
  let totalAssigned = 0;
  for (const r of latestRecords) {
    const tot = Math.max(0, safeNum(r.assignmentsTotal, 0));
    const sub = clamp(0, tot, safeNum(r.assignmentsSubmitted, 0));
    totalSubmitted += sub;
    totalAssigned += tot;
  }
  let assignSubScore = 0;
  if (totalAssigned > 0) {
    const ratePct = (totalSubmitted / totalAssigned) * 100;
    assignSubScore = clamp(0, 100, 100 - ratePct);
    if (ratePct < 75) {
      reasons.push({
        impact: assignSubScore * weights.assignments,
        text: `Assignment submission rate is ${Math.round(ratePct)}% (${totalSubmitted}/${totalAssigned} submitted)`,
      });
    }
  }

  // 4. Trend factor (0..100) — skipped if only 1 period
  let trendSubScore = 0;
  if (periods.length >= 2) {
    const prevPeriod = periods[periods.length - 2];
    const prevRecords = records.filter((r) => r.period === prevPeriod);

    const avg = (arr: RiskInputRecord[], fn: (r: RiskInputRecord) => number) =>
      arr.length ? arr.reduce((s, r) => s + fn(r), 0) / arr.length : 0;

    const prevMarks = avg(prevRecords, (r) => safeNum(r.internalMarks, 0));
    const currMarks = avg(latestRecords, (r) => safeNum(r.internalMarks, 0));
    const marksDrop = prevMarks - currMarks;

    const prevAtt = avg(prevRecords, (r) => safeNum(r.attendancePct, 0));
    const currAtt = avg(latestRecords, (r) => safeNum(r.attendancePct, 0));
    const attDrop = prevAtt - currAtt;

    if (marksDrop > 5) {
      const r = clamp(0, 100, marksDrop * 3);
      trendSubScore = Math.max(trendSubScore, r);
      reasons.push({
        impact: r * weights.trend,
        text: `Marks dropped from ${Math.round(prevMarks)} to ${Math.round(currMarks)} since ${prevPeriod}`,
      });
    }
    if (attDrop > 5) {
      const r = clamp(0, 100, attDrop * 3);
      trendSubScore = Math.max(trendSubScore, r);
      reasons.push({
        impact: r * weights.trend,
        text: `Attendance dropped from ${Math.round(prevAtt)}% to ${Math.round(currAtt)}% since ${prevPeriod}`,
      });
    }
  }

  const weighted =
    attSubScore * safeNum(weights.attendance, 0) +
    marksSubScore * safeNum(weights.marks, 0) +
    assignSubScore * safeNum(weights.assignments, 0) +
    trendSubScore * safeNum(weights.trend, 0);

  const score = Math.round(clamp(0, 100, weighted));
  const level =
    score < thresholds.lowMax
      ? "LOW"
      : score <= thresholds.mediumMax
        ? "MEDIUM"
        : "HIGH";

  reasons.sort((a, b) => b.impact - a.impact);
  const sortedReasons = reasons.map((r) => r.text);
  if (sortedReasons.length === 0) {
    sortedReasons.push("All academic indicators are within target thresholds");
  }

  return {
    score,
    level,
    reasons: sortedReasons,
  };
}
