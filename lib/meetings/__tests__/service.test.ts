import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    meetingRequest: {
      update: vi.fn(),
      findMany: vi.fn(),
    },
    alert: {
      create: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  createMeetingRequestSchema,
  respondMeetingRequestSchema,
  resolveMeetingTarget,
} from "@/lib/meetings/service";

describe("createMeetingRequestSchema", () => {
  it("accepts a valid mentor request without preferredDate", () => {
    const parsed = createMeetingRequestSchema.safeParse({
      targetRole: "MENTOR",
      topic: "Attendance Recovery",
      message: "Need help planning lab attendance for next week.",
    });
    expect(parsed.success).toBe(true);
  });

  it("accepts a valid HOD request with ISO preferredDate", () => {
    const parsed = createMeetingRequestSchema.safeParse({
      targetRole: "HOD",
      topic: "UMC / Discipline Clarification",
      message: "Would like to clarify attendance condonation steps.",
      preferredDate: "2026-12-05T10:30",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects too-short topic or message and invalid preferredDate", () => {
    const shortTopic = createMeetingRequestSchema.safeParse({
      targetRole: "MENTOR",
      topic: "Hi",
      message: "Valid message body",
    });
    expect(shortTopic.success).toBe(false);

    const shortMsg = createMeetingRequestSchema.safeParse({
      targetRole: "HOD",
      topic: "Exam Plan",
      message: "Hey",
    });
    expect(shortMsg.success).toBe(false);

    const badDate = createMeetingRequestSchema.safeParse({
      targetRole: "MENTOR",
      topic: "Attendance Recovery",
      message: "Need assistance urgently.",
      preferredDate: "not-a-date",
    });
    expect(badDate.success).toBe(false);
  });
});

describe("respondMeetingRequestSchema", () => {
  it("requires scheduledDate when approving or rescheduling", () => {
    const approveWithoutDate = respondMeetingRequestSchema.safeParse({
      requestId: "req-1",
      status: "APPROVED",
      venueOrLink: "Room 204",
    });
    expect(approveWithoutDate.success).toBe(false);

    const rescheduleWithoutDate = respondMeetingRequestSchema.safeParse({
      requestId: "req-1",
      status: "RESCHEDULED",
      responseNote: "Let's meet tomorrow instead.",
    });
    expect(rescheduleWithoutDate.success).toBe(false);
  });

  it("accepts APPROVED and RESCHEDULED when valid scheduledDate is provided", () => {
    const approveWithDate = respondMeetingRequestSchema.safeParse({
      requestId: "req-1",
      status: "APPROVED",
      scheduledDate: "2026-12-06T14:00",
      venueOrLink: "Block 2 Cabin 12",
      responseNote: "Bring your lab notebook.",
    });
    expect(approveWithDate.success).toBe(true);

    const rescheduleWithDate = respondMeetingRequestSchema.safeParse({
      requestId: "req-2",
      status: "RESCHEDULED",
      scheduledDate: "2026-12-07T11:00",
    });
    expect(rescheduleWithDate.success).toBe(true);
  });

  it("allows DECLINED and COMPLETED without scheduledDate", () => {
    const declined = respondMeetingRequestSchema.safeParse({
      requestId: "req-1",
      status: "DECLINED",
      responseNote: "Please submit lab forms first.",
    });
    expect(declined.success).toBe(true);

    const completed = respondMeetingRequestSchema.safeParse({
      requestId: "req-1",
      status: "COMPLETED",
    });
    expect(completed.success).toBe(true);
  });
});

describe("resolveMeetingTarget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resolves assigned active mentor for MENTOR target", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "stu-1",
      name: "Aarav",
      mentorId: "mentor-1",
      department: "CSE",
    });
    mockPrisma.user.findFirst.mockResolvedValue({
      id: "mentor-1",
      name: "Dr. Meera",
    });

    const res = await resolveMeetingTarget("stu-1", "MENTOR");
    expect(res).toEqual({
      ok: true,
      student: { id: "stu-1", name: "Aarav", department: "CSE" },
      target: { id: "mentor-1", name: "Dr. Meera", role: "MENTOR" },
    });
  });

  it("resolves matching department active HOD for HOD target", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "stu-1",
      name: "Aarav",
      mentorId: "mentor-1",
      department: "CSE",
    });
    mockPrisma.user.findFirst.mockResolvedValue({
      id: "hod-cse",
      name: "Prof. Rao",
    });

    const res = await resolveMeetingTarget("stu-1", "HOD");
    expect(mockPrisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { role: "HOD", active: true, department: "CSE" },
      })
    );
    expect(res).toEqual({
      ok: true,
      student: { id: "stu-1", name: "Aarav", department: "CSE" },
      target: { id: "hod-cse", name: "Prof. Rao", role: "HOD" },
    });
  });

  it("returns error when student lacks mentor or active department HOD", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "stu-2",
      name: "Diya",
      mentorId: null,
      department: "ECE",
    });

    const noMentor = await resolveMeetingTarget("stu-2", "MENTOR");
    expect(noMentor.ok).toBe(false);

    mockPrisma.user.findFirst.mockResolvedValue(null);
    const noHod = await resolveMeetingTarget("stu-2", "HOD");
    expect(noHod.ok).toBe(false);
  });
});
