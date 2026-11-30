import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockUserFindUnique,
  mockUserFindMany,
  mockRiskScoreFindFirst,
  mockInterventionCreate,
  mockInterventionFindUnique,
  mockInterventionFindMany,
  mockInterventionUpdate,
  mockEscalationCreate,
  mockAlertCreate,
  mockTransaction,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockUserFindMany: vi.fn(),
  mockRiskScoreFindFirst: vi.fn(),
  mockInterventionCreate: vi.fn(),
  mockInterventionFindUnique: vi.fn(),
  mockInterventionFindMany: vi.fn(),
  mockInterventionUpdate: vi.fn(),
  mockEscalationCreate: vi.fn(),
  mockAlertCreate: vi.fn(),
  mockTransaction: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mockUserFindUnique,
      findMany: mockUserFindMany,
    },
    riskScore: { findFirst: mockRiskScoreFindFirst },
    intervention: {
      create: mockInterventionCreate,
      findUnique: mockInterventionFindUnique,
      findMany: mockInterventionFindMany,
      update: mockInterventionUpdate,
    },
    escalation: { create: mockEscalationCreate },
    alert: { create: mockAlertCreate },
    auditLog: { create: vi.fn() },
    $transaction: mockTransaction,
  },
}));

import {
  createInterventionAction,
  escalateInterventionAction,
  updateInterventionStatusAction,
} from "@/app/mentor/interventions/actions";
import { getStudentVisibleInterventions } from "@/lib/mentor/queries";

const MENTOR_SESSION = {
  user: { id: "mentor-1", role: "MENTOR", department: "CSE" },
};

describe("mentor intervention workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(MENTOR_SESSION);
  });

  it("saves baselineRisk from latest RiskScore at creation", async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-1",
      department: "CSE",
    });
    mockRiskScoreFindFirst.mockResolvedValueOnce({ score: 74 });
    mockInterventionCreate.mockResolvedValueOnce({ id: "iv-1", baselineRisk: 74 });

    const res = await createInterventionAction({
      studentId: "student-1",
      type: "ATTENDANCE_COUNSELLING",
      meetingDate: "2026-11-29T10:00",
      notes: "Private observation",
    });

    expect(res).toEqual({ ok: true, data: { id: "iv-1", baselineRisk: 74 } });
    expect(mockInterventionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          baselineRisk: 74,
          status: "OPEN",
        }),
      })
    );
  });

  it("cannot resolve an intervention without an outcome", async () => {
    const res = await updateInterventionStatusAction({
      interventionId: "iv-1",
      status: "RESOLVED",
    });
    expect(res.ok).toBe(false);
    expect(mockInterventionUpdate).not.toHaveBeenCalled();
  });

  it("blocks a mentor from editing another mentor's intervention", async () => {
    mockInterventionFindUnique.mockResolvedValueOnce({
      id: "iv-2",
      mentorId: "mentor-2",
      studentId: "student-9",
    });

    const res = await updateInterventionStatusAction({
      interventionId: "iv-2",
      status: "IN_PROGRESS",
    });
    expect(res).toEqual({ ok: false, error: "Forbidden" });
    expect(mockInterventionUpdate).not.toHaveBeenCalled();
  });

  it("escalation creates an Alert and sets intervention outcome to ESCALATED", async () => {
    mockInterventionFindUnique.mockResolvedValueOnce({
      id: "iv-1",
      mentorId: "mentor-1",
      studentId: "student-1",
      student: { name: "Aarav", department: "CSE" },
    });
    mockUserFindMany.mockResolvedValueOnce([{ id: "hod-cse" }]);
    mockTransaction.mockResolvedValueOnce([]);

    const res = await escalateInterventionAction({
      interventionId: "iv-1",
      target: "HOD",
      reason: "Persistent absence",
    });

    expect(res).toEqual({ ok: true, data: undefined });
    expect(mockInterventionUpdate).toHaveBeenCalledWith({
      where: { id: "iv-1" },
      data: { outcome: "ESCALATED" },
    });
    expect(mockAlertCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "hod-cse",
          studentId: "student-1",
        }),
      })
    );
  });

  it("student-facing intervention query never selects private notes", async () => {
    mockInterventionFindMany.mockResolvedValueOnce([]);
    await getStudentVisibleInterventions("student-1");

    const callArg = mockInterventionFindMany.mock.calls[0][0];
    expect(callArg.select.sharedNotes).toBe(true);
    expect(callArg.select.notes).toBeUndefined();
  });
});
