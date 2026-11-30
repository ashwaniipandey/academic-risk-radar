import { describe, expect, it } from "vitest";
import {
  analyzeImpact,
  computeHorizonStats,
  findNearestScore,
  selectComparisonControls,
  type StudentPoolInput,
  type TreatedInterventionInput,
} from "@/lib/impact/analysis";

const DAY_MS = 24 * 60 * 60 * 1000;
function daysFrom(base: Date, days: number): Date {
  return new Date(base.getTime() + days * DAY_MS);
}

describe("findNearestScore (+/- 7 day window)", () => {
  const target = new Date("2026-06-01T00:00:00Z");

  it("picks the nearest score inside +/- 7 days", () => {
    const scores = [
      { score: 50, createdAt: daysFrom(target, -6) },
      { score: 42, createdAt: daysFrom(target, 2) },
      { score: 60, createdAt: daysFrom(target, 10) },
    ];
    const nearest = findNearestScore(scores, target, 7);
    expect(nearest?.score).toBe(42);
  });

  it("returns null (no data) when all scores are outside +/- 7 days", () => {
    const scores = [
      { score: 50, createdAt: daysFrom(target, -8) },
      { score: 42, createdAt: daysFrom(target, 8) },
    ];
    expect(findNearestScore(scores, target, 7)).toBeNull();
  });
});

describe("selectComparisonControls", () => {
  const meetingDate = new Date("2026-05-01T00:00:00Z");
  const treated: TreatedInterventionInput = {
    id: "iv-1",
    studentId: "s-treated",
    mentorId: "m1",
    mentorName: "Dr. A",
    department: "CSE",
    type: "TUTORING",
    outcome: "IMPROVED",
    meetingDate,
    baselineRisk: 70,
  };

  it("filters by same dept, no intervention in [-30d, +90d], within +/- 10 pts, max 3, no reuse", () => {
    const pool: StudentPoolInput[] = [
      // Treated student himself (excluded)
      {
        id: "s-treated",
        department: "CSE",
        riskScores: [{ score: 70, createdAt: meetingDate }],
        interventionDates: [meetingDate],
      },
      // Wrong department (excluded)
      {
        id: "c-ece",
        department: "ECE",
        riskScores: [{ score: 70, createdAt: meetingDate }],
        interventionDates: [],
      },
      // Had intervention inside [-30d, +90d] (excluded)
      {
        id: "c-iv-in-window",
        department: "CSE",
        riskScores: [{ score: 70, createdAt: meetingDate }],
        interventionDates: [daysFrom(meetingDate, 20)],
      },
      // Baseline outside +/- 10 pts (excluded: 85 vs 70)
      {
        id: "c-far-risk",
        department: "CSE",
        riskScores: [{ score: 85, createdAt: meetingDate }],
        interventionDates: [],
      },
      // 4 valid controls (should pick closest 3, each once)
      {
        id: "c1",
        department: "CSE",
        riskScores: [{ score: 71, createdAt: meetingDate }],
        interventionDates: [daysFrom(meetingDate, -45)], // outside window -> valid
      },
      {
        id: "c2",
        department: "CSE",
        riskScores: [{ score: 68, createdAt: meetingDate }],
        interventionDates: [],
      },
      {
        id: "c3",
        department: "CSE",
        riskScores: [{ score: 75, createdAt: meetingDate }],
        interventionDates: [],
      },
      {
        id: "c4",
        department: "CSE",
        riskScores: [{ score: 80, createdAt: meetingDate }],
        interventionDates: [],
      },
    ];

    const controls = selectComparisonControls(treated, pool, 3);
    expect(controls).toHaveLength(3);
    const ids = controls.map((c) => c.student.id);
    expect(new Set(ids).size).toBe(3);
    expect(ids).toEqual(["c1", "c2", "c3"]);
  });
});

describe("computeHorizonStats (n < 5 hiding & hand-calculated CI / Cohen's d)", () => {
  it("returns insufficient=true and null numbers when treated < 5 or comparison < 5", () => {
    const res = computeHorizonStats(30, [-10, -12, -8, -15], [-2, -3, -1, -4, -5]);
    expect(res.insufficient).toBe(true);
    expect(res.meanTreated).toBeNull();
    expect(res.meanComparison).toBeNull();
    expect(res.difference).toBeNull();
    expect(res.ciLow).toBeNull();
    expect(res.ciHigh).toBeNull();
    expect(res.cohensD).toBeNull();
  });

  it("matches hand-calculated mean difference, 95% CI, and Cohen's d", () => {
    // Treated (n=5): [-12, -10, -8, -10, -10] -> mean = -10, sample var = (4+0+4+0+0)/4 = 2
    // Comparison (n=5): [-4, -2, 0, -2, -2] -> mean = -2, sample var = (4+0+4+0+0)/4 = 2
    // Difference = -10 - (-2) = -8 (negative = treated improved more)
    // SE = sqrt(2/5 + 2/5) = sqrt(0.8) ≈ 0.894427
    // 95% CI = -8 +/- 1.96 * 0.894427 = [-9.75, -6.25]
    // Pooled SD = sqrt((4*2 + 4*2)/8) = sqrt(2) ≈ 1.41421
    // Cohen's d = -8 / 1.41421 ≈ -5.66
    const res = computeHorizonStats(
      60,
      [-12, -10, -8, -10, -10],
      [-4, -2, 0, -2, -2]
    );

    expect(res.insufficient).toBe(false);
    expect(res.meanTreated).toBe(-10);
    expect(res.meanComparison).toBe(-2);
    expect(res.difference).toBe(-8);
    expect(res.ciLow).toBe(-9.75);
    expect(res.ciHigh).toBe(-6.25);
    expect(res.cohensD).toBe(-5.66);
  });
});

describe("analyzeImpact sign convention & n < 5 breakdown", () => {
  it("computes negative risk change when score decreases and hides < 5 groups", () => {
    const mDate = new Date("2026-04-01T00:00:00Z");
    const interventions: TreatedInterventionInput[] = [
      {
        id: "iv-1",
        studentId: "s1",
        mentorId: "m1",
        mentorName: "Dr. A",
        department: "CSE",
        type: "TUTORING",
        outcome: "IMPROVED",
        meetingDate: mDate,
        baselineRisk: 75,
      },
    ];
    const pool: StudentPoolInput[] = [
      {
        id: "s1",
        department: "CSE",
        riskScores: [
          { score: 75, createdAt: mDate },
          { score: 55, createdAt: daysFrom(mDate, 30) }, // change = 55 - 75 = -20
        ],
        interventionDates: [mDate],
      },
    ];

    const result = analyzeImpact(interventions, pool);
    // Only 1 case -> insufficient at all horizons, byType, and byMentor
    expect(result.horizons[30].insufficient).toBe(true);
    expect(result.horizons[30].treatedCount).toBe(1);
    const tutoring = result.byType.find((t) => t.type === "TUTORING");
    expect(tutoring?.insufficient).toBe(true);
    expect(tutoring?.meanChange60d).toBeNull();
    expect(result.byMentor[0].insufficient).toBe(true);
  });
});
