import type { RiskLevel } from "@prisma/client";

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export interface RiskCountSummary {
  totalStudents: number;
  high: number;
  medium: number;
  low: number;
}

export interface MonthOverMonthResult {
  current: RiskCountSummary;
  previous: { high: number; medium: number; low: number };
  delta: { high: number; medium: number; low: number };
}

export interface StudentRiskInput {
  id: string;
  riskScores: Array<{ level: RiskLevel; createdAt: Date }>;
}

/**
 * Compute current risk counts (latest RiskScore per student) vs previous calendar month
 * (latest RiskScore strictly before `startOfThisMonth`).
 */
export function computeMonthOverMonthCounts(
  students: StudentRiskInput[],
  startOfThisMonth: Date
): MonthOverMonthResult {
  const current: RiskCountSummary = {
    totalStudents: students.length,
    high: 0,
    medium: 0,
    low: 0,
  };
  const previous = { high: 0, medium: 0, low: 0 };

  const cutoffMs = startOfThisMonth.getTime();

  for (const student of students) {
    if (student.riskScores.length === 0) continue;

    // Sort descending by createdAt to be independent of caller ordering
    const sorted = [...student.riskScores].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );

    const latestNow = sorted[0];
    if (latestNow.level === "HIGH") current.high += 1;
    else if (latestNow.level === "MEDIUM") current.medium += 1;
    else current.low += 1;

    const latestBeforeMonth = sorted.find(
      (rs) => rs.createdAt.getTime() < cutoffMs
    );
    if (latestBeforeMonth) {
      if (latestBeforeMonth.level === "HIGH") previous.high += 1;
      else if (latestBeforeMonth.level === "MEDIUM") previous.medium += 1;
      else previous.low += 1;
    }
  }

  return {
    current,
    previous,
    delta: {
      high: current.high - previous.high,
      medium: current.medium - previous.medium,
      low: current.low - previous.low,
    },
  };
}

/**
 * True if student's latest risk level is HIGH and no Intervention was created in the last 14 days.
 */
export function isUnattended14Days(
  latestRiskLevel: RiskLevel | null | undefined,
  latestInterventionCreatedAt: Date | null | undefined,
  now: Date = new Date()
): boolean {
  if (latestRiskLevel !== "HIGH") return false;
  if (!latestInterventionCreatedAt) return true;
  return now.getTime() - latestInterventionCreatedAt.getTime() > FOURTEEN_DAYS_MS;
}

export function daysSinceDate(
  date: Date | null | undefined,
  now: Date = new Date()
): number | null {
  if (!date) return null;
  const diff = now.getTime() - date.getTime();
  return Math.max(0, Math.floor(diff / (24 * 60 * 60 * 1000)));
}

export interface HeatmapEnrollmentInput {
  semester: string;
  studentId: string;
  studentName: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
}

export interface HeatmapCellStudent {
  id: string;
  name: string;
  attendancePct: number;
}

export interface HeatmapCell {
  semester: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  totalStudents: number;
  belowCount: number;
  belowPct: number | null;
  belowStudents: HeatmapCellStudent[];
}

export interface AttendanceHeatmapData {
  semesters: string[];
  subjects: Array<{ id: string; code: string; name: string }>;
  cells: Record<string, HeatmapCell>; // key: `${semester}::${subjectId}`
}

/**
 * Build semester x subject attendance heatmap.
 * Each cell shows % of enrolled students (with a record) below `attendanceLimit`.
 */
export function computeAttendanceHeatmap(
  enrollments: HeatmapEnrollmentInput[],
  latestAttendanceByStudentSubject: Map<string, number>,
  attendanceLimit: number
): AttendanceHeatmapData {
  const semesterSet = new Set<string>();
  const subjectMap = new Map<string, { id: string; code: string; name: string }>();
  const cellGroups = new Map<
    string,
    {
      semester: string;
      subjectId: string;
      subjectCode: string;
      subjectName: string;
      students: Map<string, string>;
    }
  >();

  for (const e of enrollments) {
    semesterSet.add(e.semester);
    if (!subjectMap.has(e.subjectId)) {
      subjectMap.set(e.subjectId, {
        id: e.subjectId,
        code: e.subjectCode,
        name: e.subjectName,
      });
    }

    const key = `${e.semester}::${e.subjectId}`;
    let group = cellGroups.get(key);
    if (!group) {
      group = {
        semester: e.semester,
        subjectId: e.subjectId,
        subjectCode: e.subjectCode,
        subjectName: e.subjectName,
        students: new Map(),
      };
      cellGroups.set(key, group);
    }
    group.students.set(e.studentId, e.studentName);
  }

  const semesters = [...semesterSet].sort();
  const subjects = [...subjectMap.values()].sort((a, b) =>
    a.code.localeCompare(b.code)
  );

  const cells: Record<string, HeatmapCell> = {};
  for (const [key, group] of cellGroups.entries()) {
    let withRecord = 0;
    const belowStudents: HeatmapCellStudent[] = [];

    for (const [studentId, studentName] of group.students.entries()) {
      const att = latestAttendanceByStudentSubject.get(`${studentId}::${group.subjectId}`);
      if (att === undefined) continue;
      withRecord += 1;
      if (att < attendanceLimit) {
        belowStudents.push({ id: studentId, name: studentName, attendancePct: att });
      }
    }

    belowStudents.sort((a, b) => a.attendancePct - b.attendancePct);

    cells[key] = {
      semester: group.semester,
      subjectId: group.subjectId,
      subjectCode: group.subjectCode,
      subjectName: group.subjectName,
      totalStudents: withRecord,
      belowCount: belowStudents.length,
      belowPct:
        withRecord > 0 ? Math.round((belowStudents.length / withRecord) * 100) : null,
      belowStudents,
    };
  }

  return { semesters, subjects, cells };
}
