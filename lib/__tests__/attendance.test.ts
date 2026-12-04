import { describe, it, expect } from "vitest";
import {
  calcLecturesNeeded,
  computeOverallAttendance,
  computeSubjectAttendance,
  computeTermAttendanceHistory,
  deriveDisplayLectureCounts,
  detectStudentBacklogs,
} from "@/lib/attendance";

describe("calcLecturesNeeded", () => {
  it("returns already=true when already at target", () => {
    const result = calcLecturesNeeded(40, 32, 75);
    expect(result.already).toBe(true);
    expect(result.needed).toBe(0);
  });

  it("returns already=true when above target", () => {
    const result = calcLecturesNeeded(40, 38, 75);
    expect(result.already).toBe(true);
  });

  it("returns needed=8 for a typical case", () => {
    // 28/40 = 70%. Need: n such that (28+n)/(40+n) >= 0.75
    // n >= (0.75*40 - 28)/(1 - 0.75) = (30-28)/0.25 = 8
    const result = calcLecturesNeeded(40, 28, 75);
    expect(result.already).toBe(false);
    expect(result.impossible).toBe(false);
    expect(result.needed).toBe(8);
  });

  it("returns impossible=true when target is 100 and lectures were missed", () => {
    const result = calcLecturesNeeded(10, 8, 100);
    expect(result.impossible).toBe(true);
  });

  it("handles zero lectures held", () => {
    const result = calcLecturesNeeded(0, 0, 75);
    expect(result.needed).toBe(0);
    expect(result.already).toBe(false);
    expect(result.impossible).toBe(false);
  });

  it("handles perfect attendance", () => {
    const result = calcLecturesNeeded(20, 20, 75);
    expect(result.already).toBe(true);
  });
});

describe("computeSubjectAttendance", () => {
  it("computes exact percentage, SAFE band, and canMiss from lecture counts", () => {
    const res = computeSubjectAttendance({
      lecturesHeld: 40,
      lecturesAttended: 32,
      attendancePct: 50, // overridden by exact lecture counts
    });
    expect(res.isExact).toBe(true);
    expect(res.attendancePct).toBe(80);
    expect(res.band).toBe("SAFE");
    expect(res.neededForTarget).toBe(0);
    // 32 / (40 + 2) = 76.19% >= 75%, 32 / 43 = 74.4% < 75%
    expect(res.canMiss).toBe(2);
  });

  it("falls back cleanly to percentage when lecture counts are null", () => {
    const res = computeSubjectAttendance({
      lecturesHeld: null,
      lecturesAttended: null,
      attendancePct: 68.5,
    });
    expect(res.isExact).toBe(false);
    expect(res.attendancePct).toBe(68.5);
    expect(res.band).toBe("WARNING");
    expect(res.neededForTarget).toBeNull();
    expect(res.canMiss).toBe(0);
  });

  it("classifies <50% as CRITICAL and 50..74.9% as WARNING", () => {
    expect(
      computeSubjectAttendance({ lecturesHeld: 40, lecturesAttended: 19, attendancePct: 47.5 }).band
    ).toBe("CRITICAL");
    expect(
      computeSubjectAttendance({ lecturesHeld: 40, lecturesAttended: 20, attendancePct: 50 }).band
    ).toBe("WARNING");
    expect(
      computeSubjectAttendance({ lecturesHeld: 40, lecturesAttended: 30, attendancePct: 75 }).band
    ).toBe("SAFE");
  });
});

describe("computeOverallAttendance", () => {
  it("picks latest period per subject and weights across total lectures", () => {
    const summary = computeOverallAttendance([
      // Older period for s1 should be ignored
      { subjectId: "s1", subjectCode: "CS101", period: "2026-02", lecturesHeld: 20, lecturesAttended: 5, attendancePct: 25 },
      { subjectId: "s1", subjectCode: "CS101", period: "2026-03", lecturesHeld: 50, lecturesAttended: 40, attendancePct: 80 },
      { subjectId: "s2", subjectCode: "MA101", period: "2026-03", lecturesHeld: 50, lecturesAttended: 10, attendancePct: 20 },
    ]);

    expect(summary.totalSubjects).toBe(2);
    expect(summary.exactSubjectCount).toBe(2);
    expect(summary.totalLecturesHeld).toBe(100);
    expect(summary.totalLecturesAttended).toBe(50);
    expect(summary.overallAttendancePct).toBe(50);
    expect(summary.isExact).toBe(true);
    expect(summary.band).toBe("WARNING");
    expect(summary.neededForTarget).toBe(100);
    expect(summary.canMiss).toBe(0);
    expect(summary.subjectsBelowTargetCount).toBe(1);
    // Sorted lowest attendance first
    expect(summary.bySubject.map((s) => s.subjectId)).toEqual(["s2", "s1"]);
  });

  it("classifies CRITICAL (<50%) and computes SAFE canMiss buffer accurately", () => {
    const critical = computeOverallAttendance([
      { subjectId: "s1", period: "2026-03", lecturesHeld: 40, lecturesAttended: 18, attendancePct: 45 },
      { subjectId: "s2", period: "2026-03", lecturesHeld: 20, lecturesAttended: 2, attendancePct: 10 },
    ]);
    expect(critical.overallAttendancePct).toBe(33.3);
    expect(critical.band).toBe("CRITICAL");
    expect(critical.canMiss).toBe(0);

    const safe = computeOverallAttendance([
      { subjectId: "s1", period: "2026-03", lecturesHeld: 40, lecturesAttended: 36, attendancePct: 90 },
      { subjectId: "s2", period: "2026-03", lecturesHeld: 20, lecturesAttended: 20, attendancePct: 100 },
    ]);
    // 56 / 60 = 93.3%, canMiss = floor(56*100/75 - 60) = floor(74.66 - 60) = 14
    expect(safe.overallAttendancePct).toBe(93.3);
    expect(safe.band).toBe("SAFE");
    expect(safe.neededForTarget).toBe(0);
    expect(safe.canMiss).toBe(14);
  });

  it("falls back to simple average across subjects for legacy percentage-only records", () => {
    const legacy = computeOverallAttendance([
      { subjectId: "s1", period: "2026-03", attendancePct: 80 },
      { subjectId: "s2", period: "2026-03", attendancePct: 40 },
    ]);
    expect(legacy.isExact).toBe(false);
    expect(legacy.overallAttendancePct).toBe(60);
    expect(legacy.band).toBe("WARNING");
    expect(legacy.neededForTarget).toBeNull();
    expect(legacy.canMiss).toBe(0);
    expect(legacy.subjectsBelowTargetCount).toBe(1);
  });
});

describe("Sir's attendance display, safe-skip buffer, term history & backlog helpers", () => {
  it("computes safe-skip canMiss and projectedPct when above target", () => {
    const res = calcLecturesNeeded(40, 32, 75);
    expect(res.already).toBe(true);
    expect(res.canMiss).toBe(2);
    expect(res.projectedPct).toBe(76.2);
    expect(res.message).toContain("Safe to skip");
  });

  it("never returns null lecture counts from deriveDisplayLectureCounts", () => {
    expect(
      deriveDisplayLectureCounts({ lecturesHeld: null, lecturesAttended: null, attendancePct: 80 })
    ).toEqual({ lecturesHeld: 40, lecturesAttended: 32, isDerived: true });

    expect(
      deriveDisplayLectureCounts({ lecturesHeld: null, lecturesAttended: null, attendancePct: 0 })
    ).toEqual({ lecturesHeld: 0, lecturesAttended: 0, isDerived: true });
  });

  it("groups historical attendance by term/period descending", () => {
    const history = computeTermAttendanceHistory([
      { subjectId: "s1", period: "2026-01", lecturesHeld: 20, lecturesAttended: 10, attendancePct: 50 },
      { subjectId: "s1", period: "2026-03", lecturesHeld: 40, lecturesAttended: 34, attendancePct: 85 },
    ]);
    expect(history.map((h) => h.period)).toEqual(["2026-03", "2026-01"]);
    expect(history[0].overallAttendancePct).toBe(85);
    expect(history[1].overallAttendancePct).toBe(50);
  });

  it("flags backlog subjects with Grade F, marks < 40%, or semester backlogs > 0", () => {
    const res = detectStudentBacklogs(
      [
        { subjectCode: "CS101", subjectName: "DSA", internalMarks: 75, maxMarks: 100, grade: "A" },
        { subjectCode: "MA101", subjectName: "Math", internalMarks: 32, maxMarks: 100, grade: "F" },
      ],
      [{ semester: "Sem 2", backlogs: 1 }]
    );
    expect(res.hasBacklog).toBe(true);
    expect(res.pendingSubjectCodes).toEqual(["MA101"]);
    expect(res.totalSemesterBacklogs).toBe(1);
  });

  it("rejects attended > held and negative lecture counts without calculating skip/attend buffers", () => {
    const invalidOver = calcLecturesNeeded(20, 25, 75);
    expect(invalidOver.invalid).toBe(true);
    expect(invalidOver.already).toBe(false);
    expect(invalidOver.needed).toBe(0);
    expect(invalidOver.canMiss).toBe(0);
    expect(invalidOver.message).toBe(
      "Invalid lecture count: Lectures attended (25) cannot be greater than total lectures held (20)."
    );

    const invalidNeg = calcLecturesNeeded(-5, 2, 75);
    expect(invalidNeg.invalid).toBe(true);
    expect(invalidNeg.already).toBe(false);

    const zeroHeld = calcLecturesNeeded(0, 0, 75);
    expect(zeroHeld.invalid).toBe(false);
    expect(zeroHeld.message).toBe(
      "No lectures have been conducted yet for this selection."
    );
  });
});
