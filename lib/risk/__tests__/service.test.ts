import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockSettingFindUnique,
  mockUserFindUnique,
  mockRiskScoreCreate,
  mockAlertCreate,
} = vi.hoisted(() => ({
  mockSettingFindUnique: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockRiskScoreCreate: vi.fn(),
  mockAlertCreate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    setting: { findUnique: mockSettingFindUnique, create: vi.fn() },
    user: { findUnique: mockUserFindUnique },
    riskScore: { create: mockRiskScoreCreate },
    alert: { create: mockAlertCreate },
  },
}));

import { recalculateStudent } from "@/lib/risk/service";
import { DEFAULT_RISK_SETTINGS } from "@/lib/risk/types";

const STRUGGLING_RECORDS = [
  {
    period: "2026-03",
    attendancePct: 30,
    internalMarks: 20,
    assignmentsSubmitted: 0,
    assignmentsTotal: 5,
    subject: { name: "Maths", code: "M101" },
  },
];

describe("lib/risk/service mentor alerts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingFindUnique.mockResolvedValue({
      key: "risk.model",
      value: DEFAULT_RISK_SETTINGS,
    });
  });

  it("creates a mentor alert when moving up from MEDIUM to HIGH", async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: "s1",
      name: "Aarav",
      role: "STUDENT",
      active: true,
      mentorId: "mentor-1",
      academicRecords: STRUGGLING_RECORDS,
      riskScores: [{ level: "MEDIUM" }],
    });

    const res = await recalculateStudent("s1", DEFAULT_RISK_SETTINGS);
    expect(res?.level).toBe("HIGH");
    expect(res?.alertCreated).toBe(true);
    expect(mockAlertCreate).toHaveBeenCalledTimes(1);
    expect(mockAlertCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "mentor-1",
          studentId: "s1",
        }),
      })
    );
  });

  it("does NOT create a mentor alert if student was already HIGH", async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: "s1",
      name: "Aarav",
      role: "STUDENT",
      active: true,
      mentorId: "mentor-1",
      academicRecords: STRUGGLING_RECORDS,
      riskScores: [{ level: "HIGH" }],
    });

    const res = await recalculateStudent("s1", DEFAULT_RISK_SETTINGS);
    expect(res?.level).toBe("HIGH");
    expect(res?.alertCreated).toBe(false);
    expect(mockAlertCreate).not.toHaveBeenCalled();
  });
});
