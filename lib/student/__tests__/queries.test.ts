import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockUserFindUnique,
  mockAcademicRecordFindMany,
  mockRiskScoreFindMany,
  mockInterventionFindMany,
  mockEnrollmentFindMany,
} = vi.hoisted(() => ({
  mockUserFindUnique: vi.fn(),
  mockAcademicRecordFindMany: vi.fn(),
  mockRiskScoreFindMany: vi.fn(),
  mockInterventionFindMany: vi.fn(),
  mockEnrollmentFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mockUserFindUnique },
    academicRecord: { findMany: mockAcademicRecordFindMany },
    riskScore: { findMany: mockRiskScoreFindMany },
    intervention: { findMany: mockInterventionFindMany },
    enrollment: { findMany: mockEnrollmentFindMany },
  },
}));

import { getStudentMeetings, getStudentExportData } from "@/lib/student/queries";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("student queries privacy", () => {
  it("getStudentMeetings never selects private notes", async () => {
    mockInterventionFindMany.mockResolvedValueOnce([]);
    await getStudentMeetings("student-1");
    expect(mockInterventionFindMany).toHaveBeenCalledTimes(1);
    const callArg = mockInterventionFindMany.mock.calls[0][0];
    expect(callArg.where.studentId).toBe("student-1");
    expect(callArg.select.sharedNotes).toBe(true);
    expect(callArg.select.notes).toBeUndefined();
  });

  it("getStudentExportData never selects private notes", async () => {
    mockUserFindUnique.mockResolvedValueOnce({ id: "student-1", name: "Alice" });
    mockAcademicRecordFindMany.mockResolvedValueOnce([]);
    mockRiskScoreFindMany.mockResolvedValueOnce([]);
    mockInterventionFindMany.mockResolvedValueOnce([]);
    mockEnrollmentFindMany.mockResolvedValueOnce([]);

    const exported = await getStudentExportData("student-1");
    expect(mockInterventionFindMany).toHaveBeenCalledTimes(1);
    const callArg = mockInterventionFindMany.mock.calls[0][0];
    expect(callArg.where.studentId).toBe("student-1");
    expect(callArg.select.sharedNotes).toBe(true);
    expect(callArg.select.notes).toBeUndefined();
    expect(exported.interventions).toEqual([]);
  });
});
