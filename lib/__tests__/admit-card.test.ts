import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockUserFindUnique, mockCondonationFindFirst } = vi.hoisted(() => ({
  mockUserFindUnique: vi.fn(),
  mockCondonationFindFirst: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mockUserFindUnique,
    },
    admitCardCondonation: {
      findFirst: mockCondonationFindFirst,
    },
  },
}));

import {
  evaluateAdmitCardEligibility,
  getStudentAdmitCardStatus,
  resolveExamTerm,
} from "../admit-card";

function buildMockStudent(params: {
  lecturesHeld: number;
  lecturesAttended: number;
  activeUmcCases?: Array<{
    id: string;
    title: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    status: "ACTIVE" | "UNDER_REVIEW";
  }>;
}) {
  const pct =
    params.lecturesHeld > 0
      ? Number(((params.lecturesAttended / params.lecturesHeld) * 100).toFixed(2))
      : 0;

  return {
    id: "stu_1",
    name: "Aarav Sharma",
    email: "aarav@university.edu",
    department: "Computer Science",
    studentProfile: {
      regNo: "2024CS001",
      section: "A",
      batch: "2024-2028",
      currentSemester: "Sem 5",
      avatarUrl: null,
    },
    enrollments: [
      {
        semester: "Sem 5",
        subject: { id: "sub_1", code: "CS301", name: "Operating Systems" },
      },
    ],
    academicRecords: [
      {
        subjectId: "sub_1",
        period: "Sem 5",
        attendancePct: pct,
        lecturesHeld: params.lecturesHeld,
        lecturesAttended: params.lecturesAttended,
        subject: { code: "CS301", name: "Operating Systems" },
      },
    ],
    disciplineRecords: params.activeUmcCases ?? [],
  };
}

describe("getStudentAdmitCardStatus & evaluateAdmitCardEligibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null when student does not exist", async () => {
    mockUserFindUnique.mockResolvedValue(null);
    mockCondonationFindFirst.mockResolvedValue(null);

    const res = await getStudentAdmitCardStatus("missing_id");
    expect(res).toBeNull();
  });

  it("returns ELIGIBLE when overall attendance >= 75% and no active UMC exists", async () => {
    mockUserFindUnique.mockResolvedValue(
      buildMockStudent({ lecturesHeld: 40, lecturesAttended: 34 }) // 85%
    );
    mockCondonationFindFirst.mockResolvedValue(null);

    const res = await getStudentAdmitCardStatus("stu_1");
    expect(res).not.toBeNull();
    expect(res?.status).toBe("ELIGIBLE");
    expect(res?.overallAttendancePct).toBe(85);
    expect(res?.message).toBe("Eligible for End-Term Examination");
    expect(res?.subjects).toHaveLength(1);
    expect(res?.subjects[0]?.examEligible).toBe(true);
    expect(res?.term).toBe(resolveExamTerm("Sem 5"));
  });

  it("returns CONDONATION_REQUIRED when attendance is between 65% and 75% with no approved condonation", async () => {
    mockUserFindUnique.mockResolvedValue(
      buildMockStudent({ lecturesHeld: 40, lecturesAttended: 28 }) // 70%
    );
    mockCondonationFindFirst.mockResolvedValue(null);

    const res = await getStudentAdmitCardStatus("stu_1");
    expect(res?.status).toBe("CONDONATION_REQUIRED");
    expect(res?.overallAttendancePct).toBe(70);
    expect(res?.message).toBe("Attendance between 65%-75% requires HOD condonation");
    expect(res?.subjects[0]?.examEligible).toBe(false);
  });

  it("keeps CONDONATION_REQUIRED when condonation request is PENDING", async () => {
    mockUserFindUnique.mockResolvedValue(
      buildMockStudent({ lecturesHeld: 40, lecturesAttended: 27 }) // 67.5%
    );
    mockCondonationFindFirst.mockResolvedValue({
      id: "cond_1",
      term: "Sem 5 - Fall 2026",
      attendancePct: 67.5,
      status: "PENDING",
      reason: "Medical recovery after surgery with hospital certificate.",
      reviewRemarks: null,
      reviewedAt: null,
    });

    const res = await getStudentAdmitCardStatus("stu_1");
    expect(res?.status).toBe("CONDONATION_REQUIRED");
    expect(res?.condonation?.status).toBe("PENDING");
  });

  it("returns APPROVED_CONDONATION when attendance is 65%-75% and HOD approved condonation", async () => {
    mockUserFindUnique.mockResolvedValue(
      buildMockStudent({ lecturesHeld: 40, lecturesAttended: 28 }) // 70%
    );
    mockCondonationFindFirst.mockResolvedValue({
      id: "cond_2",
      term: "Sem 5 - Fall 2026",
      attendancePct: 70,
      status: "APPROVED",
      reason: "Represented university in inter-college nationals.",
      reviewRemarks: "Verified sports OD certificate.",
      reviewedAt: new Date("2026-12-01T10:00:00.000Z"),
    });

    const res = await getStudentAdmitCardStatus("stu_1");
    expect(res?.status).toBe("APPROVED_CONDONATION");
    expect(res?.message).toBe(
      "Eligible via HOD Approved Condonation for End-Term Examination"
    );
    expect(res?.subjects[0]?.examEligible).toBe(true);
    expect(res?.condonation?.reviewRemarks).toBe("Verified sports OD certificate.");
  });

  it("returns DETAINED when overall attendance is below 65%", async () => {
    mockUserFindUnique.mockResolvedValue(
      buildMockStudent({ lecturesHeld: 40, lecturesAttended: 24 }) // 60%
    );
    mockCondonationFindFirst.mockResolvedValue(null);

    const res = await getStudentAdmitCardStatus("stu_1");
    expect(res?.status).toBe("DETAINED");
    expect(res?.overallAttendancePct).toBe(60);
    expect(res?.message).toBe("Detained due to attendance below 65%.");
    expect(res?.subjects[0]?.examEligible).toBe(false);
  });

  it("returns DETAINED when condonation request was REJECTED by HOD", async () => {
    mockUserFindUnique.mockResolvedValue(
      buildMockStudent({ lecturesHeld: 40, lecturesAttended: 28 }) // 70%
    );
    mockCondonationFindFirst.mockResolvedValue({
      id: "cond_3",
      term: "Sem 5 - Fall 2026",
      attendancePct: 70,
      status: "REJECTED",
      reason: "Personal travel.",
      reviewRemarks: "Insufficient supporting documentation.",
      reviewedAt: new Date("2026-12-02T12:00:00.000Z"),
    });

    const res = await getStudentAdmitCardStatus("stu_1");
    expect(res?.status).toBe("DETAINED");
    expect(res?.message).toBe("Detained: Condonation request rejected by HOD.");
  });

  it("returns DETAINED when an active UMC case exists even with 85% attendance", async () => {
    mockUserFindUnique.mockResolvedValue(
      buildMockStudent({
        lecturesHeld: 40,
        lecturesAttended: 34, // 85%
        activeUmcCases: [
          {
            id: "umc_1",
            title: "Mid-term unauthorized notes possession",
            severity: "HIGH",
            status: "ACTIVE",
          },
        ],
      })
    );
    mockCondonationFindFirst.mockResolvedValue(null);

    const res = await getStudentAdmitCardStatus("stu_1");
    expect(res?.status).toBe("DETAINED");
    expect(res?.activeUmcCount).toBe(1);
    expect(res?.activeHighUmcCount).toBe(1);
    expect(res?.message).toBe("Detained due to active UMC disciplinary action.");
    expect(res?.subjects[0]?.examEligible).toBe(false);
  });

  it("detains on exact boundary 64.99% and evaluates 75.00% as ELIGIBLE", () => {
    const below65 = evaluateAdmitCardEligibility({
      overallAttendancePct: 64.99,
      totalSubjects: 4,
      activeUmcCases: [],
      condonation: null,
    });
    expect(below65.status).toBe("DETAINED");

    const exact65 = evaluateAdmitCardEligibility({
      overallAttendancePct: 65,
      totalSubjects: 4,
      activeUmcCases: [],
      condonation: null,
    });
    expect(exact65.status).toBe("CONDONATION_REQUIRED");

    const exact75 = evaluateAdmitCardEligibility({
      overallAttendancePct: 75,
      totalSubjects: 4,
      activeUmcCases: [],
      condonation: null,
    });
    expect(exact75.status).toBe("ELIGIBLE");
  });
});
