import { describe, expect, it } from "vitest";
import { computeRisk } from "@/lib/risk/engine";
import { DEFAULT_RISK_SETTINGS } from "@/lib/risk/types";

describe("lib/risk/engine", () => {
  it("returns LOW with 'Not enough data' when there are no records", () => {
    const res = computeRisk([], DEFAULT_RISK_SETTINGS);
    expect(res.score).toBe(0);
    expect(res.level).toBe("LOW");
    expect(res.reasons).toEqual(["Not enough data"]);
  });

  it("scores a healthy student as LOW", () => {
    const res = computeRisk(
      [
        {
          subjectName: "Maths",
          period: "2026-02",
          attendancePct: 92,
          internalMarks: 82,
          assignmentsSubmitted: 5,
          assignmentsTotal: 5,
        },
        {
          subjectName: "Maths",
          period: "2026-03",
          attendancePct: 94,
          internalMarks: 85,
          assignmentsSubmitted: 5,
          assignmentsTotal: 5,
        },
      ],
      DEFAULT_RISK_SETTINGS
    );
    expect(res.level).toBe("LOW");
    expect(res.score).toBeLessThan(35);
  });

  it("scores a struggling student as HIGH with specific sorted reasons", () => {
    const res = computeRisk(
      [
        {
          subjectName: "Maths",
          period: "2026-02",
          attendancePct: 80,
          internalMarks: 68,
          assignmentsSubmitted: 4,
          assignmentsTotal: 5,
        },
        {
          subjectName: "Maths",
          period: "2026-03",
          attendancePct: 40,
          internalMarks: 22,
          assignmentsSubmitted: 1,
          assignmentsTotal: 5,
        },
      ],
      DEFAULT_RISK_SETTINGS
    );
    expect(res.level).toBe("HIGH");
    expect(res.score).toBeGreaterThan(65);
    expect(res.reasons.some((r) => r.includes("Maths attendance is 40%"))).toBe(true);
    expect(res.reasons.some((r) => r.includes("Maths internal marks are 22%"))).toBe(true);
    expect(res.reasons.some((r) => r.includes("Marks dropped from 68 to 22"))).toBe(true);
  });

  it("handles a single period and division by zero safely", () => {
    const res = computeRisk(
      [
        {
          subjectName: "Physics",
          period: "2026-03",
          attendancePct: 62,
          internalMarks: 50,
          assignmentsSubmitted: 0,
          assignmentsTotal: 0,
        },
      ],
      DEFAULT_RISK_SETTINGS
    );
    expect(res.score).toBeGreaterThanOrEqual(0);
    expect(res.reasons.some((r) => r.includes("Physics attendance is 62%"))).toBe(true);
    expect(res.reasons.some((r) => r.includes("dropped"))).toBe(false);
  });

  it("changes result when custom weights are provided", () => {
    const records = [
      {
        subjectName: "CS101",
        period: "2026-03",
        attendancePct: 50,
        internalMarks: 80,
        assignmentsSubmitted: 5,
        assignmentsTotal: 5,
      },
    ];
    const attHeavy = {
      ...DEFAULT_RISK_SETTINGS,
      weights: { attendance: 0.9, marks: 0.05, assignments: 0.05, trend: 0 },
    };
    const marksHeavy = {
      ...DEFAULT_RISK_SETTINGS,
      weights: { attendance: 0.05, marks: 0.9, assignments: 0.05, trend: 0 },
    };

    const r1 = computeRisk(records, attHeavy);
    const r2 = computeRisk(records, marksHeavy);
    expect(r1.score).toBeGreaterThan(r2.score);
  });
});
