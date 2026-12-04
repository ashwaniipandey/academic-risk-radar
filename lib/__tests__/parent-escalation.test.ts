import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockPrisma } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockPrisma: {
    user: { findUnique: vi.fn() },
    studentProfile: { upsert: vi.fn() },
    parentEscalationToken: {
      findFirst: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    parentCallLog: {
      create: vi.fn(),
    },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock("@/auth", () => ({ auth: () => mockAuth() }));
vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import {
  formatWhatsAppMessage,
  getOrCreateActiveParentToken,
  resolvePublicParentReport,
  sanitizeWhatsAppPhone,
} from "@/lib/parent-escalation";
import { generateParentLink, logParentCall } from "@/app/mentor/actions";
import { PermissionError } from "@/lib/permissions";

describe("Parent Escalation Tokens, Public Report & Call Log Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.auditLog.create.mockResolvedValue({});
  });

  it("formats EN & HI WhatsApp messages and sanitizes 10-digit guardian phone", () => {
    expect(sanitizeWhatsAppPhone("9876543210")).toBe("919876543210");
    expect(sanitizeWhatsAppPhone("+91 98765-43210")).toBe("919876543210");

    const en = formatWhatsAppMessage({
      language: "EN",
      studentName: "Aarav Sharma",
      regNo: "2024CS001",
      department: "Computer Science",
      attendancePct: 68.5,
      activeBacklogs: 1,
      parentLink: "https://radar.edu/parent/abc123",
      mentorName: "Prof. Verma",
    });
    expect(en).toContain("Aarav Sharma");
    expect(en).toContain("68.5%");
    expect(en).toContain("https://radar.edu/parent/abc123");

    const hi = formatWhatsAppMessage({
      language: "HI",
      studentName: "Aarav Sharma",
      regNo: "2024CS001",
      department: "Computer Science",
      attendancePct: 68.5,
      activeBacklogs: 1,
      parentLink: "https://radar.edu/parent/abc123",
      mentorName: "Prof. Verma",
    });
    expect(hi).toContain("प्रिय अभिभावक");
    expect(hi).toContain("https://radar.edu/parent/abc123");
  });

  it("creates a 90-day secure hex token when none active exists", async () => {
    mockPrisma.studentProfile.upsert.mockResolvedValueOnce({ id: "sp-1" });
    mockPrisma.parentEscalationToken.findFirst.mockResolvedValueOnce(null);
    mockPrisma.parentEscalationToken.create.mockImplementationOnce(
      async ({ data }: { data: { token: string; expiresAt: Date } }) => ({
        id: "tok-1",
        token: data.token,
        expiresAt: data.expiresAt,
        viewCount: 0,
        lastViewedAt: null,
      })
    );

    const created = await getOrCreateActiveParentToken("stu-1");
    expect(created.token).toMatch(/^[a-f0-9]{48}$/);
    const daysValid =
      (created.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(daysValid).toBeGreaterThan(89);
    expect(daysValid).toBeLessThanOrEqual(90.1);
  });

  it("rejects expired or unknown parent tokens and resolves valid tokens while incrementing viewCount", async () => {
    mockPrisma.parentEscalationToken.findUnique.mockResolvedValueOnce({
      id: "tok-old",
      studentId: "stu-1",
      expiresAt: new Date(Date.now() - 60_000),
      viewCount: 2,
      studentProfile: {
        student: { active: true },
      },
    });

    const expired = await resolvePublicParentReport("expired_tok");
    expect(expired.ok).toBe(false);
    expect(mockPrisma.parentEscalationToken.update).not.toHaveBeenCalled();

    mockPrisma.parentEscalationToken.findUnique.mockResolvedValueOnce({
      id: "tok-valid",
      studentId: "stu-1",
      expiresAt: new Date(Date.now() + 86_400_000),
      viewCount: 0,
      studentProfile: {
        regNo: "2024CS001",
        section: "A",
        batch: "2024-28",
        currentSemester: "Sem 5",
        avatarUrl: null,
        student: {
          id: "stu-1",
          name: "Aarav Sharma",
          active: true,
          department: "CSE",
          mentor: { name: "Prof. Verma", email: "verma@uni.edu", department: "CSE" },
          academicRecords: [
            {
              subjectId: "sub-1",
              period: "2026-11",
              attendancePct: 68,
              lecturesHeld: 50,
              lecturesAttended: 34,
              internalMarks: 32,
              maxMarks: 100,
              grade: "F",
              subject: { code: "CS301", name: "Operating Systems" },
            },
          ],
          semesterResults: [{ semester: "Sem 4", backlogs: 1 }],
          disciplineRecords: [],
        },
      },
    });
    mockPrisma.parentEscalationToken.update.mockResolvedValueOnce({
      viewCount: 1,
      lastViewedAt: new Date(),
    });

    const valid = await resolvePublicParentReport("valid_tok");
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.overallAttendancePct).toBe(68);
      expect(valid.data.attendanceStatus).toBe("At-Risk");
      expect(valid.data.activeBacklogsCount).toBe(1);
      expect(valid.data.tokenMeta.viewCount).toBe(1);
      expect(valid.data.mentor?.email).toBe("verma@uni.edu");
    }
  });

  it("enforces Mentor assignment scope on generateParentLink and logParentCall", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "mentor-1", name: "Prof. Verma", role: "MENTOR", department: "CSE" },
    });

    // Unassigned student -> 403
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "other-mentor",
      department: "CSE",
    });

    await expect(generateParentLink("stu-other")).rejects.toBeInstanceOf(
      PermissionError
    );

    // Assigned student -> generates link + logs ParentCallLog
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-1",
      department: "CSE",
    });
    mockPrisma.studentProfile.upsert.mockResolvedValueOnce({ id: "sp-1" });
    mockPrisma.parentEscalationToken.findFirst.mockResolvedValueOnce({
      id: "tok-existing",
      token: "a".repeat(48),
      expiresAt: new Date(Date.now() + 86_400_000),
      viewCount: 0,
      lastViewedAt: null,
    });

    const linkRes = await generateParentLink("stu-1");
    expect(linkRes).toMatchObject({
      ok: true,
      urlPath: `/parent/${"a".repeat(48)}`,
    });

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-1",
      department: "CSE",
    });
    mockPrisma.studentProfile.upsert.mockResolvedValueOnce({ id: "sp-1" });
    mockPrisma.parentCallLog.create.mockResolvedValueOnce({ id: "call-1" });

    const callRes = await logParentCall({
      studentId: "stu-1",
      callOutcome: "MEETING_AGREED",
      guardianName: "Rajesh Sharma",
      guardianPhone: "9876543210",
      remarks: "Parent agreed to visit campus on Monday 11 AM.",
    });

    expect(callRes).toEqual({ ok: true, id: "call-1" });
    expect(mockPrisma.parentCallLog.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledTimes(2);
  });
});
