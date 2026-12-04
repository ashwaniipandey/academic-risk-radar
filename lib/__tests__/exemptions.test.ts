import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockPrisma } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockPrisma: {
    user: { findUnique: vi.fn(), findMany: vi.fn() },
    enrollment: { findFirst: vi.fn() },
    studentProfile: { upsert: vi.fn() },
    attendanceExemption: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    alert: { create: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock("@/auth", () => ({ auth: () => mockAuth() }));
vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import {
  computeOverallCompensatedAttendance,
  computeSubjectCompensatedAttendance,
} from "@/lib/attendance";
import { applyExemptionSchema, reviewExemptionSchema } from "@/lib/exemptions";
import { applyExemption } from "@/app/student/actions";
import { reviewExemption as hodReviewExemption } from "@/app/hod/actions";
import { reviewExemption as teacherReviewExemption } from "@/app/teacher/actions";
import { PermissionError } from "@/lib/permissions";

describe("AttendanceExemption validation, engine compensation & RBAC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.auditLog.create.mockResolvedValue({});
    mockPrisma.alert.create.mockResolvedValue({});
  });

  it("validates applyExemptionSchema and rejects endDate < startDate or unsafe URLs", () => {
    const valid = applyExemptionSchema.safeParse({
      type: "HACKATHON_OD",
      subjectCode: "CS301",
      startDate: "2026-12-01",
      endDate: "2026-12-02",
      missedLecturesCount: 4,
      reason: "Smart India Hackathon grand finale representation.",
      documentUrl: "https://example.edu/od-letter.pdf",
    });
    expect(valid.success).toBe(true);

    const badDate = applyExemptionSchema.safeParse({
      type: "MEDICAL",
      subjectCode: "ALL",
      startDate: "2026-12-05",
      endDate: "2026-12-03",
      missedLecturesCount: 2,
      reason: "Viral fever recovery.",
    });
    expect(badDate.success).toBe(false);

    const badUrl = applyExemptionSchema.safeParse({
      type: "MEDICAL",
      subjectCode: "ALL",
      startDate: "2026-12-01",
      endDate: "2026-12-01",
      missedLecturesCount: 2,
      reason: "Doctor rest prescription.",
      documentUrl: "javascript:alert(1)",
    });
    expect(badUrl.success).toBe(false);

    const badRemarks = reviewExemptionSchema.safeParse({
      exemptionId: "ex_1",
      decision: "APPROVE",
      remarks: "ok",
    });
    expect(badRemarks.success).toBe(false);
  });

  it("computes compensated subject and overall attendance without double-counting ALL", () => {
    const subj = computeSubjectCompensatedAttendance(
      {
        subjectCode: "CS301",
        lecturesHeld: 40,
        lecturesAttended: 28, // 70%
        attendancePct: 70,
      },
      [
        { subjectCode: "CS301", missedLecturesCount: 2 },
        { subjectCode: "CS302", missedLecturesCount: 3 },
        { subjectCode: "ALL", missedLecturesCount: 4 },
      ],
      75
    );

    expect(subj.rawPct).toBe(70);
    expect(subj.compensatedLectures).toBe(2);
    expect(subj.effectiveAttended).toBe(30);
    expect(subj.compensatedPct).toBe(75);
    expect(subj.band).toBe("SAFE");

    const overall = computeOverallCompensatedAttendance(
      [
        {
          subjectId: "s1",
          subjectCode: "CS301",
          period: "2026-11",
          lecturesHeld: 40,
          lecturesAttended: 26,
          attendancePct: 65,
        },
        {
          subjectId: "s2",
          subjectCode: "CS302",
          period: "2026-11",
          lecturesHeld: 40,
          lecturesAttended: 30,
          attendancePct: 75,
        },
      ],
      [
        { subjectCode: "CS301", missedLecturesCount: 2 },
        { subjectCode: "ALL", missedLecturesCount: 4 },
      ],
      75
    );

    // 56 / 80 = 70.0% raw -> +6 compensated = 62 / 80 = 77.5%
    expect(overall.rawHeld).toBe(80);
    expect(overall.rawAttended).toBe(56);
    expect(overall.rawPct).toBe(70);
    expect(overall.compensatedLectures).toBe(6);
    expect(overall.effectiveAttended).toBe(62);
    expect(overall.compensatedPct).toBe(77.5);
    expect(overall.band).toBe("SAFE");
  });

  it("allows STUDENT to submit exemption and notifies mentor + department HOD", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "stu-1", name: "Aarav", role: "STUDENT", department: "CSE" },
    });
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: "stu-1",
      name: "Aarav",
      department: "CSE",
      mentorId: "mentor-1",
    });
    mockPrisma.studentProfile.upsert.mockResolvedValueOnce({ id: "sp-1" });
    mockPrisma.attendanceExemption.create.mockResolvedValueOnce({ id: "ex-1" });
    mockPrisma.user.findMany.mockResolvedValueOnce([{ id: "hod-cse" }]);

    const res = await applyExemption({
      type: "SPORTS_OD",
      subjectCode: "cs301",
      startDate: "2026-12-01",
      endDate: "2026-12-02",
      missedLecturesCount: 3,
      reason: "Inter-university athletics meet at Delhi.",
      documentUrl: "data:image/png;base64,iVBORw0KGgo=",
    });

    expect(res).toEqual({ ok: true, id: "ex-1" });
    expect(mockPrisma.attendanceExemption.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          studentId: "stu-1",
          subjectCode: "CS301",
          missedLecturesCount: 3,
          status: "PENDING",
        }),
      })
    );
    expect(mockPrisma.alert.create).toHaveBeenCalledTimes(2);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it("enforces Teacher scope and updates status on reviewExemption", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "teach-1", name: "Prof. Rao", role: "TEACHER", department: "CSE" },
    });
    mockPrisma.attendanceExemption.findUnique.mockResolvedValueOnce({
      id: "ex-2",
      studentId: "stu-1",
      subjectCode: "CS301",
      missedLecturesCount: 2,
      status: "PENDING",
    });
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-1",
      department: "CSE",
    });
    mockPrisma.attendanceExemption.update.mockResolvedValueOnce({ id: "ex-2" });

    const res = await teacherReviewExemption({
      exemptionId: "ex-2",
      decision: "APPROVE",
      remarks: "Verified medical prescription and lab slip.",
    });

    expect(res).toEqual({ ok: true, id: "ex-2" });
    expect(mockPrisma.attendanceExemption.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "APPROVED",
          reviewedBy: "teach-1",
        }),
      })
    );
  });

  it("blocks HOD from reviewing exemptions for students outside their department", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "hod-cse", name: "HOD CSE", role: "HOD", department: "CSE" },
    });
    mockPrisma.attendanceExemption.findUnique.mockResolvedValueOnce({
      id: "ex-ece",
      studentId: "stu-ece",
      subjectCode: "EC101",
      missedLecturesCount: 2,
      status: "PENDING",
      studentProfile: { student: { department: "ECE" } },
    });
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-ece",
      department: "ECE",
    });

    await expect(
      hodReviewExemption({
        exemptionId: "ex-ece",
        decision: "REJECT",
        remarks: "Cross department check.",
      })
    ).rejects.toBeInstanceOf(PermissionError);
  });
});
