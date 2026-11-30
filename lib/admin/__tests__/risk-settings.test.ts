import { describe, expect, it } from "vitest";
import {
  RiskSettingsFormSchema,
  simulateRiskSettings,
  toRiskModelSettings,
} from "@/lib/admin/risk-settings";

describe("RiskSettingsFormSchema", () => {
  it("rejects weights that do not sum to 100", () => {
    const res = RiskSettingsFormSchema.safeParse({
      attendancePct: 40,
      marksPct: 30,
      assignmentsPct: 20,
      trendPct: 20, // sum = 110
      mediumStart: 35,
      highStart: 65,
      attendanceLimit: 75,
      passMark: 40,
    });
    expect(res.success).toBe(false);
  });

  it("rejects highStart <= mediumStart", () => {
    const res = RiskSettingsFormSchema.safeParse({
      attendancePct: 35,
      marksPct: 30,
      assignmentsPct: 20,
      trendPct: 15,
      mediumStart: 60,
      highStart: 60,
      attendanceLimit: 75,
      passMark: 40,
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid weights summing to 100", () => {
    const res = RiskSettingsFormSchema.safeParse({
      attendancePct: 35,
      marksPct: 30,
      assignmentsPct: 20,
      trendPct: 15,
      mediumStart: 35,
      highStart: 65,
      attendanceLimit: 75,
      passMark: 40,
    });
    expect(res.success).toBe(true);
  });
});

describe("simulateRiskSettings", () => {
  it("computes level transitions and newlyHighCount in memory", () => {
    const proposed = toRiskModelSettings(
      {
        attendancePct: 50,
        marksPct: 30,
        assignmentsPct: 10,
        trendPct: 10,
        mediumStart: 30,
        highStart: 50,
        attendanceLimit: 75,
        passMark: 40,
      },
      2
    );

    const sim = simulateRiskSettings(
      [
        {
          id: "s1",
          name: "Alice",
          currentLevel: "MEDIUM",
          currentScore: 45,
          records: [
            {
              subjectName: "Maths",
              period: "2026-10",
              attendancePct: 40,
              internalMarks: 30,
              assignmentsSubmitted: 2,
              assignmentsTotal: 5,
            },
          ],
        },
        {
          id: "s2",
          name: "Bob",
          currentLevel: "LOW",
          currentScore: 10,
          records: [
            {
              subjectName: "Maths",
              period: "2026-10",
              attendancePct: 95,
              internalMarks: 90,
              assignmentsSubmitted: 5,
              assignmentsTotal: 5,
            },
          ],
        },
      ],
      proposed
    );

    expect(sim.totalStudents).toBe(2);
    expect(sim.changedCount).toBe(1);
    expect(sim.newlyHighCount).toBe(1);
    expect(sim.sampleChanged[0].id).toBe("s1");
    expect(sim.sampleChanged[0].toLevel).toBe("HIGH");
  });
});
